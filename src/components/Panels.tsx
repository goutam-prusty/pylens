'use client'
import { useEffect, useRef, useState } from 'react'
import type { Enc, Level, LintItem, PyError, Step } from '@/lib/types'
import type { GraphIndex } from '@/lib/graph'
import { countUpTo, type Derived, type StepInfo } from '@/lib/derive'
import type { Explained } from '@/lib/explain'
import { lintText, type ErrorReport } from '@/lib/errors'
import { defs, friendlyType, isMut, sameVal, txt, typeOf, dataVars } from '@/lib/values'

/* ---------- variables ---------- */
export function Variables({ s, prev }: { s: Step; prev?: Step }) {
  const frames = [...s.stack].reverse()
  return (<div className="space-y-3" data-testid="variables">
    {frames.map(f => { const pf = prev?.stack.find(x => x.fid === f.fid), rows = dataVars(f, s.heap), fns = defs(f, s.heap)
      return (<div key={f.fid + f.name} className="card">
        <div className="flex justify-between text-xs font-semibold uppercase tracking-wide text-muted"><span>{f.mod ? 'Global variables' : f.cls ? `class ${f.name} (being built)` : `Inside ${f.name}()`}</span><span className="mono normal-case">line {f.line}</span></div>
        {!rows.length && <p className="mt-1 text-sm text-muted">No variables yet.</p>}
        <table className="mt-1 w-full text-sm"><tbody>{rows.map(([k, v]) => { const old = pf?.vars[k], isNew = !!pf && !old, chg = !!pf && !!old && !sameVal(old, v, prev!.heap, s.heap), t = typeOf(v, s.heap)
          return (<tr key={k} className={`${isNew || chg ? 'flash' : ''}`} data-var={k}><td className="w-1/4 py-0.5 pr-2 font-semibold text-accent">{k}</td>
            <td className="mono break-all py-0.5">{chg && old && <span className="mr-1 text-muted line-through" title="previous value">{txt(old, prev!.heap).slice(0, 40)}</span>}{chg && <span aria-hidden>→ </span>}{txt(v, s.heap)}{v[0] === 'r' && <span className="ml-1 text-xs text-muted">#{v[1]}</span>}</td>
            <td className="whitespace-nowrap py-0.5 pl-2 text-right text-xs text-muted">{t}{v[0] === 'r' ? (isMut(v, s.heap) ? ' · mutable' : ' · immutable') : ''}{isNew && <b className="ml-1 text-ok">new</b>}{chg && <b className="ml-1 text-[#d99a2b]">changed</b>}</td></tr>) })}</tbody></table>
        {fns.length > 0 && <p className="mt-1 text-xs text-muted">Defined: {fns.map(([k]) => k + '()').join(', ')}</p>}
      </div>) })}</div>)
}

/* ---------- data viewer: DataFrames / Series / arrays, with before-and-after ---------- */
function Table({ head, rows, index, na, hl }: { head: string[]; rows: string[][]; index?: string[]; na?: number[]; hl?: boolean }) {
  return (<div className="overflow-x-auto"><table className={`dtable ${hl ? 'flash' : ''}`}><thead><tr>{index && <th />}{head.map((h, i) => <th key={i}>{h}{na?.[i] ? <span className="ml-1 rounded bg-[#c9604f33] px-1 text-[10px] text-bad" title="missing values">{na[i]} missing</span> : null}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{index && <th>{index[i]}</th>}{r.map((c, j) => <td key={j} className={c === '—' ? 'na' : ''}>{c}</td>)}</tr>)}</tbody></table></div>)
}
export function DataView({ s, prev }: { s: Step; prev?: Step }) {
  const items: { name: string; id: number; o: NonNullable<Step['heap'][string]>; changed: boolean; old?: NonNullable<Step['heap'][string]> }[] = []
  for (const f of [...s.stack].reverse()) for (const [k, v] of Object.entries(f.vars)) if (v[0] === 'r') { const o = s.heap[v[1]]; if (o && ['dataframe', 'series', 'ndarray'].includes(o.k) && !items.some(i => i.id === v[1])) {
    const po = prev?.heap[v[1]], pv = prev?.stack.find(x => x.fid === f.fid)?.vars[k]; const changed = !!prev && (!po || JSON.stringify(po) !== JSON.stringify(o)) ; items.push({ name: k, id: v[1], o, changed, old: po && po !== o ? po : (pv && pv[0] === 'r' ? prev?.heap[pv[1]] ?? undefined : undefined) }) } }
  if (!items.length) return <p className="text-sm text-muted">No DataFrame, Series or NumPy array exists yet. Run a pandas/NumPy example and step through it: every table shows up here and changes are highlighted.</p>
  items.sort((a, b) => +b.changed - +a.changed)
  return (<div className="space-y-3" data-testid="dataview">{items.map(({ name, o, changed, old }) => (
    <div key={name} className={`card ${changed ? 'border-accent' : ''}`}><div className="flex flex-wrap items-center gap-2 text-sm"><b className="text-accent">{name}</b><span className="text-muted">{o.k === 'dataframe' ? `DataFrame · ${o.shape![0]} rows × ${o.shape![1]} columns` : o.k === 'series' ? `Series · ${o.len} values · ${o.dtype}` : `array · shape (${o.shape!.join(', ')}) · ${o.dtype}`}</span>
      {changed && <b className="rounded bg-[#f2b01e33] px-1 text-xs text-[#b9850f]">{old && old.shape && o.shape && old.shape.join() !== o.shape.join() ? `shape ${old.shape.join('×')} → ${o.shape.join('×')}` : 'new or changed at this step'}</b>}</div>
      {o.k === 'dataframe' && <><Table head={o.cols!} rows={o.rows!} index={o.index} na={o.na} hl={changed} /><p className="mt-1 text-xs text-muted">{o.dtypes!.map((d, i) => `${o.cols![i]}: ${d}`).join(' · ')}{o.shape![0] > 12 ? ` · showing first 12 of ${o.shape![0]} rows` : ''}{o.moreCols ? ` · +${o.moreCols} more columns` : ''}</p></>}
      {o.k === 'series' && <Table head={[o.name ?? 'value']} rows={o.vals!.map(v => [v])} index={o.index} hl={changed} />}
      {o.k === 'ndarray' && (o.data ? <Table head={o.data[0].map((_, i) => String(i))} rows={o.data} index={o.data.map((_, i) => String(o.shape!.length > 1 ? i : ''))} hl={changed} /> : <p className="text-sm text-muted">Too many dimensions to draw; shape is shown above.</p>)}
      {old && changed && old.k === 'dataframe' && o.k === 'dataframe' && <details className="mt-1 text-xs"><summary className="cursor-pointer text-muted">Before this step ({old.shape!.join('×')})</summary><Table head={old.cols!} rows={old.rows!} index={old.index} na={old.na} /></details>}
    </div>))}</div>)
}

/* ---------- console ---------- */
export function Console({ out, upto, prevUpto, ins, waiting, onSubmit, supported }: { out: string; upto: number; prevUpto: number; ins: [number, number][]; waiting: { prompt: string } | null; onSubmit: (v: string) => void; supported: boolean }) {
  const [v, setV] = useState(''), ref = useRef<HTMLDivElement>(null), seg: { t: string; k: 'old' | 'new' | 'in' }[] = []
  let pos = 0; const cut = [...ins.filter(r => r[0] < upto).flatMap(([a, b]) => [[a, 'in'], [Math.min(b, upto), 'x']] as const)]
  const bounds = [...new Set([0, prevUpto, upto, ...cut.map(c => c[0])])].filter(b => b <= upto).sort((a, b) => a - b)
  for (let i = 0; i < bounds.length - 1; i++) { const a = bounds[i], b = bounds[i + 1]; if (b <= a) continue; const inp = ins.some(([x, y]) => a >= x && b <= y); seg.push({ t: out.slice(a, b), k: inp ? 'in' : a >= prevUpto ? 'new' : 'old' }); pos = b }
  void pos; useEffect(() => { ref.current?.scrollTo({ top: 1e9 }) }, [upto, waiting])
  return (<div className="console" ref={ref} data-testid="console" aria-live="polite">
    {seg.map((s, i) => <span key={i} className={s.k === 'new' ? 'c-new' : s.k === 'in' ? 'c-in' : ''}>{s.t}</span>)}
    {!out && !waiting && <span className="text-muted">Output appears here.</span>}
    {waiting && (supported ? <form className="mt-1 flex gap-2" onSubmit={e => { e.preventDefault(); onSubmit(v); setV('') }}><input autoFocus value={v} onChange={e => setV(e.target.value)} className="min-w-0 flex-1 rounded border border-line bg-panel px-2 py-1" aria-label={`Answer for: ${waiting.prompt}`} data-testid="input-box" placeholder="type here and press Enter" /><button className="btn-primary">Send</button></form>
      : <p className="text-bad">input() needs cross-origin isolation (COOP/COEP headers). Deploy with the supplied vercel.json or run npm run dev.</p>)}
  </div>)
}

/* ---------- call stack ---------- */
export function Stack({ s }: { s: Step }) {
  return (<ol className="flex flex-col-reverse gap-1.5" data-testid="stack">{s.stack.map((f, d) => <li key={f.fid + ':' + d} className={`card flex items-center justify-between ${d === s.stack.length - 1 ? 'border-accent' : ''}`}>
    <span className="font-semibold">{f.mod ? 'Global (the whole program)' : f.cls ? `class ${f.name}` : f.name + '()'}</span><span className="mono text-xs text-muted">{d === s.stack.length - 1 ? 'running · ' : 'waiting · '}line {f.line}</span></li>)}</ol>)
}

/* ---------- timeline ---------- */
const CAT: Record<string, [string, string]> = { start: ['▶', 'start'], decision: ['◆', 'decision'], loop: ['↻', 'loop'], call: ['⇢', 'function'], return: ['↩', 'function'], output: ['▤', 'output'], input: ['⌨', 'input'], error: ['⚠', 'error'], assign: ['=', 'assign'], end: ['■', 'end'], other: ['·', 'other'] }
export function catOf(i: StepInfo, s: Step, gi: GraphIndex | null): string {
  const n = gi?.node.get(i.node); if (s.event === 'exception') return 'error'; if (s.event === 'start') return 'start'; if (i.trans === 'end') return 'end'; if (i.trans === 'call' || i.trans === 'resume') return 'call'; if (i.trans === 'return' || i.trans === 'yield') return 'return'; if (i.trans === 'exit') return i.exitCaught ? 'error' : 'end'
  if (n?.kind === 'if') return 'decision'; if (n?.kind === 'for' || n?.kind === 'while') return 'loop'; return n?.kind === 'input' ? 'input' : n?.kind === 'output' ? 'output' : n?.kind === 'assign' ? 'assign' : 'other' }
export function eventTitle(k: number, steps: Step[], info: StepInfo[], gi: GraphIndex | null, cur: number): string {
  const s = steps[k], i = info[k], n = gi?.node.get(i.node)
  if (s.event === 'start') return 'Program starts'; if (s.event === 'call') return s.gen ? `Start generator ${i.fn}()` : `Enter ${i.fn}()`; if (s.event === 'yield') return `${i.fn}() yields ${s.ret ? txt(s.ret, s.heap) : 'None'} and pauses`; if (s.event === 'resume') return s.via ? `${i.fn}() is ${s.via === 'close' ? 'closed' : 'thrown into'}` : `${i.fn}() resumes`; if (s.event === 'exit') return i.exitCaught ? 'SystemExit raised (sys.exit)' : 'Program exits (sys.exit)'; if (s.gen && s.event === 'return') return `Generator ${i.fn}() ${s.closed ? 'is closed' : 'finishes'}`; if (s.event === 'return') return i.trans === 'end' ? 'Program finishes' : `Return from ${i.fn}()`
  if (s.event === 'exception') return `Error: ${s.exc}`
  let t = n?.title ?? `Line ${s.line}`; const nx = info[k + 1]
  if (k < cur && nx && n?.kind === 'if' && nx.decision === i.node && nx.branch) t += ` → ${nx.branch === 'true' ? 'True' : 'False'}`
  if (k < cur && nx && (n?.kind === 'for' || n?.kind === 'while') && nx.how) t += ' → done'
  return t
}
export function Scrubber({ steps, info, gi, cur, errAt, onPick }: { steps: Step[]; info: StepInfo[]; gi: GraphIndex | null; cur: number; errAt: number | null; onPick: (i: number) => void }) {
  const n = steps.length; if (!n) return null
  return (<div className="scrub" role="group" aria-label="Execution timeline overview"><svg viewBox={`0 0 ${n} 10`} preserveAspectRatio="none" height="14" width="100%">
    {steps.map((s, i) => { const c = catOf(info[i], s, gi); return <rect key={i} x={i} y={c === 'decision' || c === 'loop' ? 0 : 3} width={Math.max(.85, 1)} height={c === 'decision' || c === 'loop' ? 10 : 6} className={`sc-${c} ${i === cur ? 'sc-cur' : ''} ${i > cur ? 'sc-future' : ''}`} onClick={() => onPick(i)}><title>{`#${i + 1}`}</title></rect> })}
    {errAt != null && <rect x={errAt - 0.5} y={0} width={Math.max(2, n / 120)} height={10} className="sc-error" />}</svg></div>)
}
const FILTERS = [['all', 'All'], ['key', 'Key events'], ['error', 'Errors']] as const
export function Timeline({ steps, info, gi, cur, onPick }: { steps: Step[]; info: StepInfo[]; gi: GraphIndex | null; cur: number; onPick: (i: number) => void }) {
  const [f, setF] = useState<'all' | 'key' | 'error'>('all'), ref = useRef<HTMLLIElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest' }) }, [cur])
  const rows = steps.map((s, k) => ({ s, k, c: catOf(info[k], s, gi) })).filter(r => f === 'all' || (f === 'error' ? r.c === 'error' : !['assign', 'other', 'output'].includes(r.c) || r.k === cur))
  return (<div><div className="mb-1 flex gap-1" role="tablist">{FILTERS.map(([id, l]) => <button key={id} onClick={() => setF(id)} className={`chip ${f === id ? 'chip-sel' : ''}`}>{l}</button>)}</div>
    <ol className="max-h-[60vh] overflow-auto text-sm" data-testid="timeline">{rows.map(({ s, k, c }) => (<li key={k} ref={k === cur ? ref : undefined}><button onClick={() => onPick(k)} className={`tl-row ${k === cur ? 'tl-cur' : ''} ${k > cur ? 'opacity-50' : ''}`} style={{ paddingLeft: 6 + (info[k].depth - 1) * 12 }}>
      <span className={`tl-ico sc-${c}`} aria-hidden>{CAT[c][0]}</span><span className="min-w-0 flex-1 truncate">{eventTitle(k, steps, info, gi, cur)}</span><span className="mono text-xs text-muted">L{s.line}</span></button></li>))}</ol></div>)
}

/* ---------- execution map: the journey through the program ---------- */
export function ExecMap({ steps, info, gi, cur, d, onPick }: { steps: Step[]; info: StepInfo[]; gi: GraphIndex; cur: number; d: Derived; onPick: (i: number) => void }) {
  const path: number[] = []; for (let k = 0; k <= cur; k++) if (k === 0 || info[k].trans !== 'again') path.push(k)
  const show = path.slice(-14), hidden = path.length - show.length, inf = info[cur], n = gi.node.get(inf.node)!
  const prevN = cur > 0 ? gi.node.get(info[cur - 1].node) : null, nexts = (gi.out.get(inf.node) ?? []).filter(e => e.kind !== 'back' || true)
  const lbl = (k: number) => { const t = info[k].trans; return t === 'branch' ? (info[k].branch === 'true' ? '✓ True' : '✗ False') : t === 'loop-back' ? '↻ repeat' : t === 'loop-exit' ? 'done' : t === 'loop-enter' ? 'enter' : t === 'loop-repeat' ? '↻ again' : t === 'call' ? '⇢ call' : t === 'return' ? '↩ return' : t === 'yield' ? '⏸ yield' : t === 'resume' ? '⏵ resume' : t === 'exit' ? 'exit' : t === 'caught' ? '⚠ caught' : '' }
  const skipped = inf.skipped ? inf.skipped.lines.map(([a, b]) => a === b ? `line ${a}` : `lines ${a}–${b}`).join(', ') : null
  const loop = inf.loops[inf.loops.length - 1] ?? inf.self
  return (<div data-testid="execmap">
    <div className="map-strip" role="list" aria-label="Path taken so far">{hidden > 0 && <span className="map-more">… {hidden} earlier</span>}
      {show.map((k, j) => { const nn = gi.node.get(info[k].node)!; return (<span key={k} className="contents" role="listitem">{(j > 0 || hidden > 0) && <span className="map-arrow">{lbl(k) ? <em>{lbl(k)}</em> : null}→</span>}
        <button onClick={() => onPick(k)} className={`map-chip k-${nn.kind} ${k === cur ? 'map-cur' : ''}`} title={`line ${nn.line ?? ''}`}>{nn.title}</button></span>) })}</div>
    <dl className="map-facts">
      <dt>Now</dt><dd><b>{n.title}</b>{n.line != null && <span className="text-muted"> · line {n.line}</span>}</dd>
      <dt>Came from</dt><dd>{prevN ? <>{prevN.title}{prevN.line != null && <span className="text-muted"> · line {prevN.line}</span>}</> : <span className="text-muted">— (the start)</span>}</dd>
      <dt>Possible next</dt><dd>{nexts.length ? nexts.map(e => { const t = gi.node.get(e.target)!; return <span key={e.id} className="mr-2 inline-block">{e.label ? <em className="text-muted">{e.label}: </em> : null}{t.title}</span> }) : <span className="text-muted">nothing: this is the end</span>}</dd>
      {inf.branch && <><dt>Branch chosen</dt><dd>{inf.branch === 'true' ? '✓ True' : '✗ False'}{skipped && <span className="text-muted"> · not selected: {skipped}</span>}</dd></>}
      {loop && <><dt>Loop</dt><dd>{'n' in loop && loop.n > 0 ? `round ${loop.n}` : 'about to start round 1'}{loop.act.closedAt != null && loop.act.closedAt <= cur ? ` of ${loop.act.entries} (finished)` : (inf.loops.length === 0 && inf.self && inf.self.n > 0 ? ` completed so far` : '')}</dd></>}
      {inf.fn && <><dt>Function</dt><dd>{inf.fn}() · call depth {inf.depth}</dd></>}
      {inf.skipped && !inf.branch && <><dt>Skipped</dt><dd>{skipped}</dd></>}
    </dl></div>)
}

/* ---------- explanation ---------- */
export function Explanation({ x, level, setLevel, line }: { x: Explained; level: Level; setLevel: (l: Level) => void; line: number }) {
  return (<div data-testid="explanation" className="expl">
    <div className="mb-2 flex items-center justify-between gap-2"><div className="seg" role="radiogroup" aria-label="Explanation level">{(['beginner', 'student', 'teacher'] as Level[]).map(l => <button key={l} role="radio" aria-checked={level === l} onClick={() => setLevel(l)} className={level === l ? 'on' : ''}>{({ beginner: 'Plain', student: 'Standard', teacher: 'Technical' } as Record<string, string>)[l]}</button>)}</div><span className="mono text-xs text-muted">line {line}</span></div>
    {x.happened.length > 0 && <section><h4>Just happened</h4>{x.happened.map((h, i) => <p key={i} dangerouslySetInnerHTML={{ __html: md(h) }} />)}</section>}
    <section><h4>About to happen</h4><p dangerouslySetInnerHTML={{ __html: md(x.now) }} /></section>
    <section><h4>Why is this line running?</h4><p className="text-muted">{x.why}</p></section>
    {x.concepts.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{x.concepts.map(c => <span key={c} className="chip">{c}</span>)}</div>}
    {level === 'teacher' && x.teacher && <section className="teach"><h4>Notes</h4><p><b>Key idea.</b> {x.teacher.key}</p><p><b>Common misconception.</b> {x.teacher.mistake}</p><p><b>Questions to ask yourself.</b></p><ul>{x.teacher.ask.map(a => <li key={a}>{a}</li>)}</ul></section>}
  </div>)
}
/* escape first, then allow only `code` spans: program text can never inject HTML */
const md = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/`([^`]+)`/g, '<code>$1</code>')

/* ---------- error inspector ---------- */
export function ErrorInspector({ r, lint, code, onApply }: { r: ErrorReport | null; lint: LintItem[]; code: string; onApply: (line: number, text: string) => void }) {
  const lines = code.split('\n')
  return (<div className="space-y-3 text-sm" data-testid="errorinspector">
    {r && <div className="card border-bad"><div className="flex flex-wrap items-center gap-2"><span className="rounded bg-[#c9604f] px-2 py-0.5 text-xs font-bold text-white">{r.kind === 'syntax' ? 'Confirmed Python error · found before running' : r.kind === 'runtime' ? 'Confirmed Python error' : 'Stopped'}</span><b className="text-base">{r.type}</b>{r.line && <span className="mono text-muted">line {r.line}</span>}</div>
      <p className="mono mt-1 break-all text-muted">{r.msg}</p>
      {r.line && <pre className="mono mt-2 rounded bg-[#c9604f22] p-2">{r.line}  {r.codeLine}</pre>}
      <dl className="map-facts mt-2"><dt>What Python was trying</dt><dd>{r.trying}</dd><dt>Why it failed</dt><dd>{r.why}</dd><dt>In plain words</dt><dd><b>{r.plain}</b></dd><dt>Likely fix</dt><dd>{r.fix}</dd></dl>
      {r.fixLine && <div className="mt-2"><div className="text-xs font-semibold uppercase tracking-wide text-muted">Suggested change ({r.fixLine.confidence === 'reliable' ? 'reliable' : 'likely, please check'})</div>
        <div className="grid gap-1 sm:grid-cols-2"><pre className="mono diff-old">{lines[r.fixLine.line - 1]}</pre><pre className="mono diff-new">{r.fixLine.text}</pre></div><button className="btn mt-1" onClick={() => onApply(r.fixLine!.line, r.fixLine!.text)} data-testid="apply-fix">Apply this change to my code</button><span className="ml-2 text-xs text-muted">Nothing changes until you click.</span></div>}
      {r.example && <pre className="mono mt-2 rounded bg-panel p-2">{r.example}</pre>}
      <p className="mt-2 rounded bg-[#3f8f7b1a] p-2"><b>Remember:</b> {r.lesson}</p>
      {(r.completed.length > 0 || r.notDone.length > 0) && <div className="mt-2 grid gap-2 sm:grid-cols-2"><div><h4 className="text-xs font-semibold uppercase text-muted">Completed before the error</h4><ul className="list-disc pl-4">{r.completed.length ? r.completed.map(c => <li key={c}>{c}</li>) : <li>nothing</li>}</ul></div><div><h4 className="text-xs font-semibold uppercase text-muted">Could not complete</h4><ul className="list-disc pl-4">{r.notDone.map(c => <li key={c}>{c}</li>)}</ul></div></div>}
      {r.vars.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-muted">Variables when it failed</summary><ul className="mono">{r.vars.map(([k, v]) => <li key={k}>{k} = {v}</li>)}</ul></details>}
      {r.stack.length > 1 && <details className="mt-1"><summary className="cursor-pointer text-muted">Call chain</summary><ul className="mono">{r.stack.map((c, i) => <li key={i}>{c.func === '<module>' ? 'main program' : c.func + '()'} · line {c.line}</li>)}</ul></details>}</div>}
    <div><h4 className="text-xs font-semibold uppercase tracking-wide text-muted">Possible mistakes (hints, not Python errors)</h4>
      {!lint.length ? <p className="text-muted">No structural warnings found. (This is a heuristic check; it cannot find every logic mistake.)</p> : lint.map((l, i) => { const t = lintText(l); return <div key={i} className="card mt-1 border-[#d99a2b]"><b>Line {l.line}: {t.title}</b> <span className="rounded bg-[#f2b01e33] px-1 text-xs">possible mistake</span><p>{t.text}</p>{t.tip && <p className="text-muted">Tip: {t.tip}</p>}</div> })}</div>
    {!r && <p className="text-muted">Run the program: if Python raises an error, it is explained here, with the failing line highlighted in the editor and flowchart.</p>}
  </div>)
}
export type { PyError }; export { friendlyType }
