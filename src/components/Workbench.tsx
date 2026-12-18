'use client'
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import dynamic from 'next/dynamic'
import type { Analysis, Done, InputReq, Level, Step } from '@/lib/types'
import { indexGraph } from '@/lib/graph'
import { derive } from '@/lib/derive'
import { explainStep, diffVars } from '@/lib/explain'
import { explainError } from '@/lib/errors'
import { runner, type Fig } from '@/lib/runtime'
import { readLocal, safeName } from '@/lib/upload'
import { isDirty, type Session } from '@/lib/session'
import { isShortcut } from '@/lib/keys'
import type { Example } from '@/lib/examples'
import { BY_ID } from '@/lib/examples'
import { Console, DataView, ErrorInspector, ExecMap, Explanation, Scrubber, Stack, Timeline, Variables, eventTitle } from './Panels'
import Memory from './Memory'
import Flowchart from './Flowchart'

const CodeEditor = dynamic(() => import('./CodeEditor'), { ssr: false, loading: () => <div className="p-4 text-muted">Loading editor…</div> })
export interface Loaded { code: string; name: string; example?: Example; nonce: number }
const STARTER = '# Paste Python here, open a file, or choose an example.\nprint("Hello, PyLens!")\n'
type RTab = 'flow' | 'map' | 'memory' | 'data'; type BTab = 'explain' | 'vars' | 'stack' | 'timeline'
export const DATASETS = ['orders.csv', 'employees.csv', 'departments.csv', 'customers.csv', 'housing.csv', 'monthly_sales.csv', 'docs.json', 'api_response.json']

export default function Workbench({ loaded, session, dark, pres, setPres, level, setLevel, onHome }: { loaded: Loaded; session: MutableRefObject<Session | null>; dark: boolean; pres: boolean; setPres: (b: boolean) => void; level: Level; setLevel: (l: Level) => void; onHome: () => void }) {
  /* returning to the same program restores it; a newly chosen program starts from what was loaded */
  const [kept] = useState(() => (session.current?.nonce === loaded.nonce ? session.current : null))
  const start: Pick<Session, 'code' | 'base' | 'name' | 'ex'> = kept ?? { code: loaded.code, base: loaded.code, name: loaded.name, ex: loaded.example }
  const [code, setCode] = useState(start.code), [base, setBase] = useState(start.base), [name, setName] = useState(start.name), [ex, setEx] = useState<Example | undefined>(start.ex)
  const [an, setAn] = useState<Analysis | null>(null), [steps, setSteps] = useState<Step[]>([]), [done, setDone] = useState<Done | null>(null), [status, setStatus] = useState(''), [waiting, setWaiting] = useState<InputReq | null>(null)
  const [figs, setFigs] = useState<Fig[]>([]), [running, setRunning] = useState(false), [cur, setCur] = useState(0), [follow, setFollow] = useState(true), [play, setPlay] = useState(false), [speed, setSpeed] = useState(900)
  const [rtab, setRtab] = useState<RTab>('flow'), [btab, setBtab] = useState<BTab>('explain'), [otab, setOtab] = useState<'out' | 'err'>('out'), [mtab, setMtab] = useState<'code' | RTab | BTab | 'out'>('code')
  const [fit, setFit] = useState(0), [msg, setMsg] = useState<string | null>(null), [confirm, setConfirm] = useState<null | (() => void)>(null), [drag, setDrag] = useState(false), [userFiles, setUserFiles] = useState<Session['userFiles']>(() => session.current?.userFiles ?? [])
  const [quiz, setQuiz] = useState(false), [answered, setAnswered] = useState<Record<number, 'true' | 'false'>>({}), [showFiles, setShowFiles] = useState(false), [undo, setUndo] = useState<string | null>(kept?.undo ?? null)
  const [split, setSplit] = useState(42), [vsplit, setVsplit] = useState(62), [pp, setPp] = useState({ vars: true, out: true, map: true }), [wide, setWide] = useState(true)
  const inputs = useRef<string[]>([]), runId = useRef(0), fileIn = useRef<HTMLInputElement>(null), dataIn = useRef<HTMLInputElement>(null)

  useEffect(() => { const f = () => setWide(window.innerWidth >= 1024); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const reset = useCallback(() => { runId.current++; if (runner.isBusy) runner.stop(); setSteps([]); setDone(null); setWaiting(null); setFigs([]); setRunning(false); setCur(0); setPlay(false); setAnswered({}); setStatus('') }, [])
  /* load a program from the shell (example / navigator) */
  useEffect(() => { inputs.current = [...(start.ex?.inputs ?? [])]; reset(); setOtab('out'); setMtab('code')
    const f = start.ex?.focus; setRtab(f === 'data' ? 'data' : f === 'stats' || f === 'ml' ? 'data' : 'flow'); setBtab('explain') }, [loaded.nonce]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { session.current = { nonce: loaded.nonce, code, base, name, ex, undo, userFiles } }, [session, loaded.nonce, code, base, name, ex, undo, userFiles])
  useEffect(() => () => { if (runner.isBusy) runner.stop() }, [])  // a run left behind would block analysis on return
  /* static analysis (flowchart + syntax + lint) whenever the code changes */
  useEffect(() => { if (running) return; const t = setTimeout(() => { runner.analyze(code).then(setAn).catch(() => {}) }, 350); return () => clearTimeout(t) }, [code, running])
  useEffect(() => { runner.onStatus = s => !running && setStatus(s) }, [running])
  useEffect(() => { runner.warm() }, [])

  const graph = an && an.ok ? an.graph : null, gi = useMemo(() => (graph ? indexGraph(graph) : null), [graph])
  const d = useMemo(() => (gi && steps.length ? derive(steps, gi) : null), [steps, gi])
  const last = steps.length - 1, c = Math.min(cur, Math.max(0, last)), s = steps[c], inf = d?.info[c]
  useEffect(() => { if (follow && steps.length) setCur(steps.length - 1) }, [steps.length, follow])
  useEffect(() => { if (!play) return; const t = setInterval(() => setCur(x => { if (x >= steps.length - 1) { if (done) setPlay(false); return x } return x + 1 }), speed); return () => clearInterval(t) }, [play, speed, steps.length, done])
  const go = useCallback((n: number, keepFollow = false) => { setCur(Math.max(0, Math.min(steps.length - 1, n))); if (!keepFollow) setFollow(false) }, [steps.length])

  const synErr = an && !an.ok ? an.error : null, runErr = done?.error ?? null, topErr = synErr ?? runErr
  const errStep = d && done?.error?.kind === 'runtime' ? [...d.excSteps].pop() ?? null : null
  const report = useMemo(() => (topErr ? explainError(topErr, code, steps, d?.info ?? [], gi) : null), [topErr, code, steps, d, gi])
  const errNode = errStep != null && d ? d.info[errStep].node : null
  useEffect(() => { if (report && (done || synErr)) setOtab('err') }, [report?.type, done, synErr]) // eslint-disable-line react-hooks/exhaustive-deps

  const pending = quiz && !!s && !!inf && gi?.node.get(inf.node)?.kind === 'if' && !!steps[c + 1] && !answered[c] && c === cur && !running
  const x = useMemo(() => (s && inf && d ? explainStep({ steps, info: d.info, gi, i: c, level, out: done?.out ?? liveOut(done, waiting), ins: done?.ins ?? [] }) : null), [s, inf, d, gi, c, level, steps, done, waiting])
  const outText = done?.out ?? waiting?.out ?? ''
  const isMap = (o: string | undefined) => o

  async function ensureFiles(e?: Example) { const need = new Set([...(e?.datasets ?? []), ...DATASETS.filter(n => code.includes(n))]); const files = [...userFiles]
    for (const n of need) if (!files.some(f => f.name === n)) { const r = await fetch('/datasets/' + n); if (r.ok) files.push({ name: n, text: await r.text() }) }
    await runner.files(files) }   // always sent, even when empty: that is what deletes removed files
  async function run() {
    reset(); const id = ++runId.current; setRunning(true); setFollow(true); setStatus('Starting…'); setMtab('flow')
    try { setAn(await runner.analyze(code)) } catch { /* the run reports any problem itself */ }
    try { await ensureFiles(ex) } catch {
      /* The files could not be brought up to date. Restart Python rather than run it against removed or outdated data. */
      runner.stop() }
    try {
      inputs.current = inputs.current.length || !ex?.inputs ? inputs.current : [...ex.inputs]
      const r = await runner.run(code, { onStatus: setStatus, onSteps: b => id === runId.current && setSteps(p => [...p, ...b]), onFigure: f => setFigs(p => [...p, f]), onInput: q => { setWaiting(q); const pre = inputs.current.shift(); if (pre !== undefined && ex?.inputs) setTimeout(() => { setWaiting(null); runner.submit(pre) }, 250) } })
      if (id === runId.current) { setDone(r); setWaiting(null) }
    } catch (e) { if (id === runId.current && (e as Error).message !== 'cancelled') setDone({ out: '', ins: [], total: 0, error: { kind: /Timed out/.test((e as Error).message) ? 'timeout' : 'worker', type: 'Runtime stopped', msg: (e as Error).message, line: null } }) }
    finally { if (id === runId.current) { setRunning(false); setStatus('') } }
  }
  const submit = (v: string) => { setWaiting(null); runner.submit(v) }

  /* program loading, with protection for unsaved edits */
  const dirty = isDirty({ code, base })
  const guard = (fn: () => void) => (dirty ? setConfirm(() => fn) : fn())
  const loadText = (text: string, nm: string, e?: Example) => { setCode(text); setBase(text); setName(nm); setEx(e); reset(); setMsg(`Loaded ${nm} (${text.split('\n').length} lines)`); setMtab('code') }
  async function pickFile(f: File | undefined) { if (!f) return; const r = await readLocal(f, 'py'); if (!r.ok) return setMsg(r.msg); guard(() => loadText(r.text, r.name)) }
  async function pickData(fl: FileList | null) { if (!fl) return; for (const f of Array.from(fl)) { const r = await readLocal(f, 'data'); if (!r.ok) { setMsg(r.msg); continue } const nm = safeName(r.name); setUserFiles(p => [...p.filter(q => q.name !== nm), { name: nm, text: r.text }]); setMsg(`Dataset ${nm} is ready: open it with the file name "${nm}". It stays in your browser.`) } }
  /* a run in progress (for example paused at input()) could still open the file, so it is stopped */
  const removeFile = (nm: string) => { setUserFiles(p => p.filter(q => q.name !== nm)); const stopped = running; if (stopped) reset(); setMsg(`Removed ${nm}.${stopped ? ' The running program was stopped.' : ''}`) }
  const applyFix = (line: number, text: string) => { setUndo(code); const L = code.split('\n'); L[line - 1] = text; setCode(L.join('\n')); reset(); setMsg('Change applied. Use “Undo change” to go back.') }
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 6000); return () => clearTimeout(t) }, [msg])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!isShortcut(e)) return
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1) } else if (e.key === ' ') { e.preventDefault(); setPlay(p => !p) } else if (e.key === 'Escape' && pres) setPres(false) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [cur, go, pres, setPres])

  const curLine = s ? s.line : null, prevLine = c > 0 && inf && inf.trans !== 'again' ? steps[c - 1].line : null, errLine = errStep != null ? steps[errStep].line : synErr?.line ?? null
  const edProps = { value: code, onChange: setCode, readOnly: running, dark, cur: running || steps.length ? curLine : null, prev: prevLine, err: errLine, syntax: synErr, lint: an && an.ok ? an.lint : [], fontSize: pres ? 20 : 14 }
  const waitingNode = waiting && s ? s.node : null
  const nextDisabled = c >= last || pending

  /* ---- panels ---- */
  const editor = (<div className={`relative h-full ${drag ? 'drop-on' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files[0]) }}>
    <CodeEditor {...edProps} />{drag && <div className="drop-hint">Drop a .py file to open it</div>}</div>)
  const flow = !gi ? <Empty t={synErr ? 'The flowchart appears once the code has no syntax errors. See the Error Inspector.' : an && an.ok && !an.graph ? an.note ?? '' : 'Preparing the flowchart…'} /> : s && d ? (<Flowchart gi={gi} d={d} info={d.info} cur={c} follow={follow} fitNonce={fit} waitingNode={waitingNode} errNode={errNode} big={pres} onNode={id => { const v = d.visits.get(id); if (v?.length) go(v.find(i => i > c) ?? v[0]) }} />)
    : <Flowchart gi={gi} d={{ info: [], vedges: new Map(), visits: new Map(), edgeUse: new Map(), excSteps: [] }} info={[]} cur={0} follow={false} fitNonce={fit} waitingNode={null} errNode={null} big={pres} onNode={() => {}} />
  const rpanel: Record<RTab, React.ReactNode> = {
    flow: flow, map: s && d && gi ? <ExecMap steps={steps} info={d.info} gi={gi} cur={c} d={d} onPick={go} /> : <Empty t="Run the program to see the path it takes." />,
    memory: s ? <Memory step={s} prev={steps[c - 1]} sel={null} setSel={() => {}} /> : <Empty t="Run the program to see variables and objects." />, data: s ? <DataView s={s} prev={steps[c - 1]} /> : <Empty t="Run a pandas/NumPy example to see tables and arrays here." />,
  }
  const quizCard = pending ? (<div className="card border-accent mb-2" data-testid="quiz"><b>Predict before you step:</b> which path will Python take at <code>{gi?.node.get(inf!.node)?.cond}</code>?<div className="mt-1 flex gap-2">{(['true', 'false'] as const).map(a => <button key={a} className="btn" onClick={() => setAnswered(p => ({ ...p, [c]: a }))}>{a === 'true' ? '✓ True' : '✗ False'}</button>)}</div></div>)
    : answered[c] && inf && d && gi?.node.get(inf.node)?.kind === 'if' && d.info[c + 1] ? (<div className={`card mb-2 ${answered[c] === d.info[c + 1].branch ? 'border-ok' : 'border-bad'}`} data-testid="quiz-result">{answered[c] === d.info[c + 1].branch ? '✓ Correct.' : '✗ Not quite.'} Python took the <b>{d.info[c + 1].branch === 'true' ? 'True' : 'False'}</b> path because the condition was {d.info[c + 1].branch === 'true' ? 'True' : 'False'}.</div>) : null
  const quizBar = quizCard ? <div className="px-2 pt-2">{quizCard}</div> : null
  const bpanel: Record<BTab, React.ReactNode> = {
    explain: x ? <Explanation x={x} level={level} setLevel={setLevel} line={s!.line} /> : <Empty t={synErr ? 'Fix the syntax error first. The Error Inspector explains it.' : 'Press Run, then step through the program. Each step is explained in plain language.'} />,
    vars: s ? <Variables s={s} prev={steps[c - 1]} /> : <Empty t="No variables yet." />, stack: s ? <Stack s={s} /> : <Empty t="No call stack yet." />,
    timeline: d && gi ? <Timeline steps={steps} info={d.info} gi={gi} cur={c} onPick={go} /> : <Empty t="The timeline fills in as the program runs." /> }
  const outPanel = otab === 'out' ? (<div><Console out={outText} upto={waiting && c === last ? outText.length : s ? Math.min(s.out, outText.length || s.out) : 0} prevUpto={steps[c - 1]?.out ?? 0} ins={done?.ins ?? []} waiting={waiting && c === last ? waiting : null} onSubmit={submit} supported={runner.inputSupported} />
    {figs.filter(f => f.step <= c || (!!done && c === last)).map((f, i) => <figure key={i} className="fig"><img src={'data:image/png;base64,' + f.png} alt={f.title || 'Matplotlib figure'} /><figcaption>Rendered by real Matplotlib{f.title ? ` · ${f.title}` : ''}</figcaption></figure>)}</div>)
    : <ErrorInspector r={report} lint={an && an.ok ? an.lint : []} code={code} onApply={applyFix} />
  const tabs = (items: [string, string, boolean?][], v: string, set: (x: never) => void) => <div className="tabs" role="tablist">{items.map(([id, l, badge]) => <button key={id} role="tab" aria-selected={v === id} onClick={() => set(id as never)} className={v === id ? 'on' : ''}>{l}{badge && <i className="dot" />}</button>)}</div>

  const controls = (<div className="controls" data-testid="controls">
    <button className="btn-primary" onClick={run} disabled={running && !waiting && false} data-testid="run">{running ? '↻ Restart' : '▶ Run'}</button>
    <button className="btn" onClick={() => go(0)} disabled={!steps.length} aria-label="First step">⏮</button><button className="btn" onClick={() => go(cur - 1)} disabled={c <= 0} aria-label="Previous step" data-testid="prev">◀ Back</button>
    <button className="btn" onClick={() => setPlay(p => !p)} disabled={!steps.length} aria-label={play ? 'Pause' : 'Play'} data-testid="play">{play ? '⏸ Pause' : '⏵ Play'}</button>
    <button className="btn" onClick={() => go(cur + 1)} disabled={nextDisabled} aria-label="Next step" data-testid="next">Next ▶</button><button className="btn" onClick={() => go(last)} disabled={!steps.length} aria-label="Last step">⏭</button>
    <input type="range" min={0} max={Math.max(0, last)} value={c} onChange={e => go(+e.target.value)} disabled={!steps.length} aria-label="Step position" className="flex-1" style={{ minWidth: 80 }} />
    <span className="mono text-xs text-muted" data-testid="stepcount">{steps.length ? `step ${c + 1}/${steps.length}${running ? '+' : ''}` : '—'}</span>
    <select value={speed} onChange={e => setSpeed(+e.target.value)} aria-label="Playback speed" className="sel"><option value={1600}>slow</option><option value={900}>normal</option><option value={350}>fast</option></select>
    {running && !follow && <button className="btn" onClick={() => { setFollow(true); setCur(last) }}>live ●</button>}
    <label className="chk"><input type="checkbox" checked={quiz} onChange={e => setQuiz(e.target.checked)} /> Quiz me</label></div>)

  const toolbar = (<div className="toolbar"><button className="btn" onClick={onHome}>← Curriculum</button>
    <button className="btn" onClick={() => fileIn.current?.click()} data-testid="open-file">⬆ Open .py file</button><input ref={fileIn} type="file" accept=".py,text/x-python" hidden data-testid="file-input" onChange={e => { pickFile(e.target.files?.[0]); e.target.value = '' }} />
    <button className="btn" onClick={() => setShowFiles(true)}>🗂 Data files{userFiles.length ? ` (${userFiles.length})` : ''}</button><input ref={dataIn} type="file" accept=".csv,.json,.txt" multiple hidden onChange={e => { pickData(e.target.files); e.target.value = '' }} />
    <button className="btn" onClick={() => guard(() => { setCode(base); reset() })} disabled={code === base}>Reset to original</button>
    {undo !== null && <button className="btn" onClick={() => { setCode(undo); setUndo(null); reset() }}>Undo change</button>}
    <button className="btn" onClick={() => guard(() => loadText(STARTER, 'untitled.py'))}>Clear</button>
    <span className="mono truncate text-sm text-muted" data-testid="filename">{name}{dirty ? ' • edited' : ''}</span>
    <span className="ml-auto flex items-center gap-2 text-xs text-muted">{status && <span className="status" data-testid="status">{status}</span>}<span title="Source code and data never leave your browser">🔒 runs in your browser</span>
      <button className="btn" onClick={() => setFit(n => n + 1)} aria-label="Fit flowchart">⤢ Fit</button><button className="btn" onClick={() => { setPres(!pres); setMtab('code') }} data-testid="present">{pres ? 'Exit presentation' : '🖥 Present'}</button></span></div>)
  const modals = (<>
    {msg && <div className="toast" role="status" data-testid="toast">{msg}</div>}
    {ex && <div className="note-bar">{ex.title}: {ex.desc}{ex.note ? ` · ${ex.note}` : ''}</div>}
    {confirm && <div className="modal" role="dialog" aria-modal="true"><div className="card"><h3 className="font-semibold">Discard your changes?</h3><p className="my-2 text-sm text-muted">Your edits to “{name}” will be replaced. This cannot be undone.</p><div className="flex justify-end gap-2"><button className="btn" onClick={() => setConfirm(null)}>Keep editing</button><button className="btn-primary" onClick={() => { const f = confirm; setConfirm(null); f() }} data-testid="confirm-discard">Discard and continue</button></div></div></div>}
    {showFiles && <div className="modal" role="dialog" aria-modal="true"><div className="card w-[min(32rem,92vw)]"><div className="flex justify-between"><h3 className="font-semibold">Data files in the browser file system</h3><button onClick={() => setShowFiles(false)} aria-label="Close">✕</button></div>
      <p className="my-2 text-sm text-muted">Use the file name in your code, e.g. <code>pd.read_csv(&quot;orders.csv&quot;)</code>. Files are held in memory in your browser and are never uploaded.</p>
      <div className="max-h-48 overflow-auto text-sm"><b>Sample datasets (synthetic)</b><ul className="mono">{DATASETS.map(n => <li key={n}>{n}</li>)}</ul>{userFiles.length > 0 && <><b>Your files</b><ul className="mono">{userFiles.map(f => <li key={f.name}>{f.name} <button className="text-bad" onClick={() => removeFile(f.name)}>remove</button></li>)}</ul></>}</div>
      <button className="btn-primary mt-2" onClick={() => dataIn.current?.click()}>⬆ Add CSV / JSON from my computer</button></div></div>}
    <div hidden>{isMap(undefined)}</div></>)
  void diffVars; void eventTitle; void BY_ID

  /* ---- layouts ---- */
  if (!wide) {
    const items: [string, string, boolean?][] = [['code', 'Code'], ['flow', 'Flowchart'], ['explain', 'Explain'], ['vars', 'Variables'], ['data', 'Data'], ['memory', 'Memory'], ['map', 'Path'], ['timeline', 'Timeline'], ['out', 'Output', !!report]]
    const body = mtab === 'code' ? editor : mtab === 'out' ? <div className="p-2"><div className="seg mb-2"><button className={otab === 'out' ? 'on' : ''} onClick={() => setOtab('out')}>Console</button><button className={otab === 'err' ? 'on' : ''} onClick={() => setOtab('err')}>Error Inspector{report ? ' ●' : ''}</button></div>{outPanel}</div>
      : (mtab === 'explain' || mtab === 'vars' || mtab === 'stack' || mtab === 'timeline') ? <div className="p-2">{bpanel[mtab]}</div> : <div className={`h-full ${mtab === 'flow' ? '' : 'p-2'}`}>{rpanel[mtab as RTab]}</div>
    return (<div className="wb mobile">{toolbar}{controls}{quizBar}{tabs(items, mtab, setMtab as never)}<div className="min-h-0 flex-1 overflow-auto">{body}</div>{modals}</div>)
  }
  if (pres) return (<div className="wb pres">{toolbar}{controls}{quizBar}
    <div className="grid min-h-0 flex-1 gap-2 p-2" style={{ gridTemplateColumns: '38% 1fr', gridTemplateRows: pp.map || pp.vars || pp.out ? '1fr auto' : '1fr' }}>
      <div className="panel min-h-0 overflow-hidden">{editor}</div><div className="panel min-h-0 overflow-hidden">{flow}</div>
      <div className="panel col-span-2 max-h-[34vh] overflow-auto p-3 text-lg">{x ? <><div className="mb-1 flex flex-wrap gap-2 text-sm">{(['vars', 'out', 'map'] as const).map(k => <label key={k} className="chk"><input type="checkbox" checked={pp[k]} onChange={e => setPp(p => ({ ...p, [k]: e.target.checked }))} /> {k === 'vars' ? 'Variables' : k === 'out' ? 'Output' : 'Path'}</label>)}</div><div className="grid gap-3" style={{ gridTemplateColumns: pp.vars || pp.out ? '1.4fr 1fr' : '1fr' }}><div className="pres-expl"><Explanation x={x} level={level} setLevel={setLevel} line={s!.line} /></div><div className="space-y-2 text-base">{pp.vars && s && <Variables s={s} prev={steps[c - 1]} />}{pp.out && <Console out={outText} upto={s?.out ?? 0} prevUpto={steps[c - 1]?.out ?? 0} ins={done?.ins ?? []} waiting={waiting} onSubmit={submit} supported={runner.inputSupported} />}{pp.map && d && gi && <ExecMap steps={steps} info={d.info} gi={gi} cur={c} d={d} onPick={go} />}</div></div></> : <p className="text-muted">Press Run, then use Next ▶ to step through the program.</p>}</div></div>{modals}</div>)

  return (<div className="wb">{toolbar}{controls}{quizBar}{d && gi && <Scrubber steps={steps} info={d.info} gi={gi} cur={c} errAt={errStep} onPick={go} />}
    <div className="flex min-h-0 flex-1 gap-0 p-2" style={{ ['--split' as string]: split + '%' }}>
      <div className="col" style={{ width: split + '%' }}><div className="panel min-h-0 flex-1"><h3 className="ph">Code Editor</h3><div className="min-h-0 flex-1">{editor}</div></div>
        <div className="panel mt-2" style={{ height: 38 + '%' }}>{tabs([['out', 'Output Console'], ['err', 'Error Inspector', !!report]], otab, setOtab as never)}<div className="min-h-0 flex-1 overflow-auto p-2">{outPanel}</div></div></div>
      <Splitter onDrag={dx => setSplit(p => Math.min(70, Math.max(25, p + dx)))} />
      <div className="col min-w-0 flex-1"><div className="panel" style={{ height: vsplit + '%' }}>{tabs([['flow', 'Flowchart'], ['map', 'Execution Map'], ['memory', 'Memory & Objects'], ['data', 'Data tables']], rtab, setRtab as never)}<div className={`min-h-0 flex-1 ${rtab === 'flow' ? '' : 'overflow-auto p-2'}`}>{rpanel[rtab]}</div></div>
        <div className="panel mt-2 min-h-0 flex-1">{tabs([['explain', 'Explanation'], ['vars', 'Variables'], ['stack', 'Call Stack'], ['timeline', 'Execution Timeline']], btab, setBtab as never)}<div className="min-h-0 flex-1 overflow-auto p-2">{bpanel[btab]}</div></div></div></div>{modals}</div>)
  void setVsplit
}
const Empty = ({ t }: { t: string }) => <div className="p-4 text-sm text-muted">{t}</div>
function liveOut(done: Done | null, w: InputReq | null) { return done?.out ?? w?.out ?? '' }
function Splitter({ onDrag }: { onDrag: (pct: number) => void }) {
  return <div className="splitter" role="separator" aria-orientation="vertical" tabIndex={0} aria-label="Resize panels" onKeyDown={e => { if (e.key === 'ArrowLeft') onDrag(-3); if (e.key === 'ArrowRight') onDrag(3) }}
    onPointerDown={e => { const el = e.currentTarget, par = el.parentElement!, w = par.getBoundingClientRect().width; let lx = e.clientX; el.setPointerCapture(e.pointerId); const mv = (m: PointerEvent) => { onDrag((m.clientX - lx) / w * 100); lx = m.clientX }; const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up) }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up) }} />
}
