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
import { isDirty, type Session, type SFile, type Loaded } from '@/lib/session'
import type { CheckResult } from '@/lib/runtime'
import { Dialog, Menu, MenuItem, Tabs, TabPanel, CodeBlock } from './ui'
import { useApp, STARTER } from './Providers'
import { saveProject, newId, saveDraft, getProject } from '@/lib/library'
import { mark } from '@/lib/progress'
import { useRouter } from 'next/navigation'
import { isShortcut } from '@/lib/keys'
import type { Example } from '@/lib/examples'
import { BY_ID } from '@/lib/examples'
import { Console, DataView, ErrorInspector, ExecMap, Explanation, Scrubber, Stack, Timeline, Variables, eventTitle } from './Panels'
import Plots from './Plots'
import { recordRecent, readRecents } from '@/lib/recents'
import Memory from './Memory'
import Flowchart from './Flowchart'

const CodeEditor = dynamic(() => import('./CodeEditor'), { ssr: false, loading: () => <div className="p-4 text-muted">Loading editor…</div> })
export type { Loaded }
type RTab = 'flow' | 'list' | 'memory' | 'map'; type OTab = 'out' | 'err' | 'plots' | 'data'; type MTab = 'code' | RTab | OTab | 'explain' | 'vars'
const RESERVED = new Set('random json math os sys re csv time datetime collections itertools functools string typing pandas numpy scipy sklearn matplotlib unittest test io copy statistics logging pathlib dataclasses enum abc array heapq bisect queue types operator textwrap shutil subprocess threading asyncio sqlite3 decimal fractions secrets hashlib base64 struct pickle glob tempfile traceback warnings inspect dis gc weakref contextlib tkinter turtle js pyodide micropip numbers calendar html uuid platform locale token keyword ast importlib codecs ssl http urllib email xml zipfile tarfile gzip csv signal select errno site builtins requests seaborn PIL yaml bs4 sympy statsmodels plotly networkx'.split(' '))
export const DATASETS = ['orders.csv', 'employees.csv', 'departments.csv', 'customers.csv', 'housing.csv', 'monthly_sales.csv', 'docs.json', 'api_response.json']

export default function Workbench({ loaded, session, dark, pres, setPres, level, setLevel, editorSize }: { loaded: Loaded; session: MutableRefObject<Session | null>; dark: boolean; pres: boolean; setPres: (b: boolean) => void; level: Level; setLevel: (l: Level) => void; editorSize: number }) {
  const router = useRouter(), app = useApp()
  /* returning to the same program restores it; a newly chosen program starts from what was loaded */
  const [kept] = useState(() => (session.current?.nonce === loaded.nonce ? session.current : null))
  const start: Pick<Session, 'code' | 'base' | 'name' | 'ex' | 'modules' | 'baseModules' | 'active' | 'exercise' | 'project' | 'savedId'> = kept ?? { code: loaded.code, base: loaded.restored ? STARTER : loaded.code, name: loaded.name, ex: loaded.example, modules: loaded.modules ?? [], baseModules: loaded.restored ? [] : loaded.modules ?? [], active: loaded.name, exercise: loaded.exercise, project: loaded.project, savedId: loaded.savedId }
  const [code, setCode] = useState(start.code), [base, setBase] = useState(start.base), [name, setName] = useState(start.name), [ex, setEx] = useState<Example | undefined>(start.ex)
  const [modules, setModules] = useState<SFile[]>(start.modules), [baseModules, setBaseModules] = useState<SFile[]>(start.baseModules), [active, setActive] = useState(start.active), [savedId, setSavedId] = useState(start.savedId)
  const [exercise, setExercise] = useState(start.exercise), [project, setProject] = useState(start.project)
  const [nameDlg, setNameDlg] = useState<null | { title: string; initial: string; label: string; ok: string; check: (n: string) => string; go: (n: string) => void }>(null), [saveDlg, setSaveDlg] = useState(false), [delDlg, setDelDlg] = useState<string | null>(null)
  const [chk, setChk] = useState<null | CheckResult>(null), [checking, setChecking] = useState(false), [hints, setHints] = useState(0), [showSol, setShowSol] = useState(false), [tries, setTries] = useState(0)
  const [an, setAn] = useState<Analysis | null>(null), [steps, setSteps] = useState<Step[]>([]), [done, setDone] = useState<Done | null>(null), [status, setStatus] = useState(''), [waiting, setWaiting] = useState<InputReq | null>(null)
  const [figs, setFigs] = useState<Fig[]>([]), [running, setRunning] = useState(false), [cur, setCur] = useState(0), [follow, setFollow] = useState(true), [play, setPlay] = useState(false), [speed, setSpeed] = useState(900)
  const [rtab, setRtab] = useState<RTab>('flow'), [otab, setOtab] = useState<OTab>('out'), [mtab, setMtab] = useState<MTab>('code')
  const [goto, setGoto] = useState<{ line: number; n: number } | null>(null), [ekey, setEkey] = useState(0), [fit, setFit] = useState(0), [msg, setMsg] = useState<string | null>(null), [confirm, setConfirm] = useState<null | (() => void)>(null), [drag, setDrag] = useState(false), [userFiles, setUserFiles] = useState<Session['userFiles']>(() => (kept ? kept.userFiles : loaded.userFiles ?? session.current?.userFiles ?? []))
  const [quiz, setQuiz] = useState(false), [answered, setAnswered] = useState<Record<number, 'true' | 'false'>>({}), [showFiles, setShowFiles] = useState(false), [undo, setUndo] = useState<string | null>(kept?.undo ?? null)
  const [split, setSplit] = useState(46), [vsplit, setVsplit] = useState(62), [vsplit2] = useState(36), [pp, setPp] = useState({ vars: true, out: true, map: true }), [wide, setWide] = useState(true)
  const stepMode = useRef(false), figN = useRef(0), inputs = useRef<string[]>([]), runId = useRef(0), fileIn = useRef<HTMLInputElement>(null), dataIn = useRef<HTMLInputElement>(null)

  useEffect(() => { const f = () => setWide(window.innerWidth >= 1024); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const reset = useCallback(() => { runId.current++; if (runner.isBusy) runner.stop(); setSteps([]); setDone(null); setWaiting(null); setFigs([]); setRunning(false); setCur(0); setPlay(false); setAnswered({}); setStatus('') }, [])
  /* load a program from the shell (example / navigator) */
  useEffect(() => { inputs.current = [...(start.ex?.inputs ?? [])]; reset(); setOtab('out'); setMtab('code')
    const f = start.ex?.focus; setRtab('flow'); if (f === 'data' || f === 'stats' || f === 'ml') setOtab('data') }, [loaded.nonce]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { session.current = { nonce: loaded.nonce, code, base, name, ex, undo, userFiles, modules, baseModules, active, exercise, project, savedId } }, [session, loaded.nonce, code, base, name, ex, undo, userFiles, modules, baseModules, active, exercise, project, savedId])
  useEffect(() => { if (active !== name && !modules.some(f => f.name === active)) setActive(name) }, [active, name, modules])
  /* an automatic draft, so a refresh or a crashed tab never loses work */
  useEffect(() => { if (!isDirty({ code, base, modules, baseModules }) && !savedId) return; const d = { name, code, modules, active, updated: Date.now(), savedId, data: userFiles }; const t = setTimeout(() => saveDraft(d), 800); return () => { clearTimeout(t); saveDraft(d) } /* flush on change and on leaving, so the last edit is never lost */ }, [code, base, modules, baseModules, name, active, savedId, userFiles])
  useEffect(() => () => { if (runner.isBusy) runner.stop() }, [])  // a run left behind would block analysis on return
  /* static analysis (flowchart + syntax + lint) whenever the code changes */
  useEffect(() => { if (running) return; const t = setTimeout(() => { runner.analyze(code).then(setAn).catch(() => {}) }, 350); return () => clearTimeout(t) }, [code, running])
  useEffect(() => { runner.onStatus = s => !running && setStatus(s) }, [running])
  useEffect(() => { runner.warm() }, [])
  useEffect(() => { if (ex) recordRecent({ kind: 'example', id: ex.id, title: ex.title }); else if (savedId) recordRecent({ kind: 'saved', id: savedId, title: getProject(savedId)?.name ?? name }) }, [ex?.id, savedId]) // eslint-disable-line react-hooks/exhaustive-deps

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
  figN.current = figs.length
  useEffect(() => { if ((done || synErr) && !stepMode.current) setMtab(m => (m === 'flow' ? (figN.current && !(done?.error || synErr) ? 'plots' : 'out') : m)) }, [done, synErr]) // on a phone, show the result of a run, not the diagram

  const pending = quiz && !!s && !!inf && gi?.node.get(inf.node)?.kind === 'if' && !!steps[c + 1] && !answered[c] && c === cur && !running
  const x = useMemo(() => (s && inf && d ? explainStep({ steps, info: d.info, gi, i: c, level, out: done?.out ?? liveOut(done, waiting), ins: done?.ins ?? [] }) : null), [s, inf, d, gi, c, level, steps, done, waiting])
  const outText = done?.out ?? waiting?.out ?? ''
  const announce = running ? 'Running' : steps.length && !play && x && s ? `Step ${c + 1} of ${steps.length}, line ${s.line}. ${[...x.happened, x.now].join(' ').replace(/`/g, '')}` : ''
  const isMap = (o: string | undefined) => o

  async function ensureFiles(e?: Example) { const all = code + '\n' + modules.map(f => f.text).join('\n'), need = new Set([...(e?.datasets ?? []), ...(project?.data ?? []), ...DATASETS.filter(n => all.includes(n))]); const files = [...userFiles, ...modules]
    for (const n of need) if (!files.some(f => f.name === n)) { const r = await fetch('/datasets/' + n); if (r.ok) files.push({ name: n, text: await r.text() }) }
    await runner.files(files) }   // always sent, even when empty: that is what deletes removed files
  async function run(mode: 'run' | 'step' = 'run') {
    reset(); const id = ++runId.current; stepMode.current = mode === 'step'; setRunning(true); setFollow(mode === 'run'); setStatus('Starting…'); setMtab('flow'); setOtab('out')
    try { setAn(await runner.analyze(code)) } catch { /* the run reports any problem itself */ }
    try { await ensureFiles(ex) } catch {
      /* The files could not be brought up to date. Restart Python rather than run it against removed or outdated data. */
      runner.stop() }
    try {
      inputs.current = inputs.current.length || !ex?.inputs ? inputs.current : [...ex.inputs]
      const r = await runner.run(code, { onStatus: setStatus, onSteps: b => id === runId.current && setSteps(p => [...p, ...b]), onFigure: f => { setFigs(p => [...p, f]); setOtab(o => (o === 'out' ? 'plots' : o)) }, onInput: q => { setWaiting(q); const pre = inputs.current.shift(); if (pre !== undefined && ex?.inputs) setTimeout(() => { setWaiting(null); runner.submit(pre) }, 250) } })
      if (id === runId.current) { setDone(r); setWaiting(null) }
    } catch (e) { if (id === runId.current && (e as Error).message !== 'cancelled') setDone({ out: '', ins: [], total: 0, error: { kind: /Timed out/.test((e as Error).message) ? 'timeout' : 'worker', type: 'Runtime stopped', msg: (e as Error).message, line: null } }) }
    finally { if (id === runId.current) { setRunning(false); setStatus('') } }
  }
  const submit = (v: string) => { setWaiting(null); runner.submit(v) }

  /* program loading, with protection for unsaved edits */
  const dirty = isDirty({ code, base, modules, baseModules })
  const guard = (fn: () => void) => (dirty ? setConfirm(() => fn) : fn())
  const loadText = (text: string, nm: string, e?: Example) => { setCode(text); setBase(text); setName(nm); setEx(e); setModules([]); setBaseModules([]); setActive(nm); setSavedId(undefined); setExercise(undefined); setProject(undefined); setUndo(null); setChk(null); setEkey(k => k + 1); reset(); setMsg(`Loaded ${nm} (${text.split('\n').length} lines)`); setMtab('code') }
  async function pickFile(f: File | undefined) { if (!f) return; const r = await readLocal(f, 'py'); if (!r.ok) return setMsg(r.msg); guard(() => loadText(r.text, r.name)) }
  async function pickData(fl: FileList | null) { if (!fl) return; for (const f of Array.from(fl)) { const r = await readLocal(f, 'data'); if (!r.ok) { setMsg(r.msg); continue } const nm = safeName(r.name); setUserFiles(p => [...p.filter(q => q.name !== nm), { name: nm, text: r.text }]); setMsg(`Dataset ${nm} is ready: open it with the file name "${nm}". It stays in your browser.`) } }
  /* a run in progress (for example paused at input()) could still open the file, so it is stopped */
  const removeFile = (nm: string) => { setUserFiles(p => p.filter(q => q.name !== nm)); const stopped = running; if (stopped) reset(); setMsg(`Removed ${nm}.${stopped ? ' The running program was stopped.' : ''}`) }

  /* ---- project files ---- */
  const checkName = (n: string, except?: string) => {
    if (!/^[A-Za-z_][A-Za-z0-9_]*\.py$/.test(n)) return 'Use letters, digits and underscores, ending in .py (for example helpers.py).'
    if (n === except) return ''
    if (n === name || modules.some(f => f.name === n)) return `There is already a file called ${n}.`
    if (userFiles.some(f => f.name === n)) return 'A data file already has that name.'
    if (RESERVED.has(n.slice(0, -3))) return `${n} would hide Python’s own “${n.slice(0, -3)}” module. Choose another name.`
    return ''
  }
  const askAdd = () => setNameDlg({ title: 'Add a Python file', initial: 'helpers.py', label: 'File name', ok: 'Add file', check: n => checkName(n), go: n => { setModules(ms => [...ms, { name: n, text: `# ${n}\n` }]); setActive(n); reset(); setMsg(`Added ${n}. Import it from your program with: import ${n.slice(0, -3)}`) } })
  const askRename = () => setNameDlg({ title: `Rename ${active}`, initial: active, label: 'New name', ok: 'Rename', check: n => checkName(n, active), go: n => { const old = active; if (old === name) setName(n); else setModules(ms => ms.map(f => (f.name === old ? { ...f, name: n } : f))); setActive(n); setEkey(k => k + 1); reset() } })
  const deleteFile = (n: string) => { setModules(ms => ms.filter(f => f.name !== n)); if (active === n) setActive(name); setDelDlg(null); setEkey(k => k + 1); reset(); setMsg(`Deleted ${n}.`) }
  const makeRunFile = (n: string) => { const m = modules.find(f => f.name === n); if (!m) return; const old = { name, text: code }, swapped = modules.map(f => (f.name === n ? old : f)), oldBase = { name, text: base }, newBase = baseModules.find(f => f.name === n)?.text ?? m.text; setModules(swapped); if (baseModules.some(f => f.name === n)) setBaseModules(baseModules.map(f => (f.name === n ? oldBase : f))) /* a file added since the last save has no saved text to swap, so the project stays marked as edited */; setName(m.name); setCode(m.text); setBase(newBase); setActive(m.name); setEkey(k => k + 1); reset(); setMsg(`${m.name} is now the file that runs.`) }
  const download = () => downloadFile(active, onMain ? code : modules.find(f => f.name === active)?.text ?? '')
  const doSave = (projName: string) => { const id = savedId ?? newId(), r = saveProject({ id, name: projName, updated: 0, main: name, files: [{ name, text: code }, ...modules], data: userFiles }); if (!r.ok) { setMsg(r.msg); return }
    setSavedId(id); setBase(code); setBaseModules(modules); setSaveDlg(false); setMsg(`Saved “${projName}” in this browser. Find it under Saved work.`) }
  const save = () => (savedId ? doSave(getProject(savedId)?.name ?? name.replace(/\.py$/, '')) : setSaveDlg(true))

  /* ---- practice: check the learner's code against the exercise's tests ---- */
  async function runCheck() {
    if (!exercise) return; setChecking(true); setChk(null); setTries(t => t + 1)
    try { await ensureFiles(); const r = await runner.check(code, exercise.check, exercise.inputs ?? []); setChk(r); if (r.passed) { mark('done', exercise.id); setMsg('All checks passed.') } }
    catch (e) { setChk({ passed: false, stage: 'run', kind: 'error', type: 'Runtime stopped', msg: (e as Error).message, line: null, out: '' }) }
    finally { setChecking(false) }
  }
  const applyFix = (line: number, text: string) => { setUndo(code); const L = code.split('\n'); L[line - 1] = text; setCode(L.join('\n')); reset(); setMsg('Change applied. Use “Undo change” to go back.') }
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 6000); return () => clearTimeout(t) }, [msg])
  useEffect(() => { document.querySelector('.wb.mobile [role=tab][aria-selected=true]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }) }, [mtab]) // keep the active tab visible in the scrolling strip
  const runRef = useRef(() => run()); runRef.current = () => run()
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key === 'Enter') { e.preventDefault(); void runRef.current() } }  // documented on /about; works inside the editor too
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }, [])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!isShortcut(e)) return
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1) } else if (e.key === ' ') { e.preventDefault(); setPlay(p => !p) } else if (e.key === 'Escape' && pres) setPres(false) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [cur, go, pres, setPres])

  const curLine = s ? s.line : null, prevLine = c > 0 && inf && inf.trans !== 'again' ? steps[c - 1].line : null, errLine = errStep != null ? steps[errStep].line : synErr?.line ?? null
  const onMain = active === name, activeText = onMain ? code : modules.find(f => f.name === active)?.text ?? ''
  const edProps = { value: activeText, path: active, onChange: (v: string) => (onMain ? setCode(v) : setModules(ms => ms.map(f => (f.name === active ? { ...f, text: v } : f)))), readOnly: running, dark, cur: onMain && (running || steps.length) ? curLine : null, prev: onMain ? prevLine : null, err: onMain ? errLine : (runErr?.file === active ? runErr.fileLine ?? null : null), goto, syntax: onMain ? synErr : null, lint: onMain && an && an.ok ? an.lint : [], fontSize: pres ? 20 : editorSize }
  const waitingNode = waiting && s ? s.node : null
  const nextDisabled = c >= last || pending

  /* ---- panels ---- */
  const fileList = [{ n: name, main: true }, ...modules.map(f => ({ n: f.name, main: false }))]
  const fileKey = (e: React.KeyboardEvent) => { const i = fileList.findIndex(f => f.n === active); let n = -1; if (e.key === 'ArrowRight') n = (i + 1) % fileList.length; else if (e.key === 'ArrowLeft') n = (i - 1 + fileList.length) % fileList.length; if (n >= 0) { e.preventDefault(); setActive(fileList[n].n); setTimeout(() => document.getElementById('ftab-' + fileList[n].n)?.focus(), 0) } }
  const fileTabs = (<div className="filetabs"><div className="ftabs" role="tablist" aria-label="Project files" onKeyDown={fileKey}>{fileList.map(f => <span key={f.n} className={`ftab ${active === f.n ? 'on' : ''}`}>
    <button id={'ftab-' + f.n} role="tab" className="tabbtn" aria-selected={active === f.n} tabIndex={active === f.n ? 0 : -1} onClick={() => setActive(f.n)} data-testid={`ftab-${f.n}`}>{f.n}{f.main && <span className="run-mark"> · runs</span>}</button>
    {!f.main && <button className="x" aria-label={`Delete ${f.n}`} onClick={() => setDelDlg(f.n)}><span aria-hidden="true">×</span></button>}</span>)}</div>
    <button className="ftab-add" onClick={askAdd} data-testid="add-file">+ Add file</button></div>)
  const editor = (<div className="flex h-full min-h-0 flex-col">{fileTabs}
    <div className={`relative min-h-0 flex-1 ${drag ? 'drop-on' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); pickFile(e.dataTransfer.files[0]) }}>
      <CodeEditor key={ekey} {...edProps} />{drag && <div className="drop-hint">Drop a .py file to open it</div>}</div>
    <p className="hint-bar" style={{ margin: 0 }}>Tab indents. To move focus out of the editor with Tab, press Ctrl+M first (Ctrl+Shift+M on a Mac).{!onMain && ' You are editing a module; Run always runs ' + name + '.'}</p></div>)
  const flow = !gi ? <Empty t={synErr ? 'The flowchart appears once the code has no syntax errors. See the Error Inspector.' : an && an.ok && !an.graph ? an.note ?? '' : 'Preparing the flowchart…'} /> : s && d ? (<Flowchart gi={gi} d={d} info={d.info} cur={c} follow={follow} fitNonce={fit} waitingNode={waitingNode} errNode={errNode} big={pres} onNode={id => { const v = d.visits.get(id); if (v?.length) go(v.find(i => i > c) ?? v[0]) }} />)
    : <Flowchart gi={gi} d={{ info: [], vedges: new Map(), visits: new Map(), edgeUse: new Map(), excSteps: [] }} info={[]} cur={0} follow={false} fitNonce={fit} waitingNode={null} errNode={null} big={pres} onNode={() => {}} />
  const rpanel: Record<RTab, React.ReactNode> = {
    flow: flow, list: d && gi ? <Timeline steps={steps} info={d.info} gi={gi} cur={c} onPick={go} /> : <Empty t="Run the program and every step it takes is listed here, in plain words. This is the text version of the flowchart." />,
    memory: s ? <Memory step={s} prev={steps[c - 1]} sel={null} setSel={() => {}} /> : <Empty t="Run the program to see variables and objects." />,
    map: s && d && gi ? <ExecMap steps={steps} info={d.info} gi={gi} cur={c} d={d} onPick={go} /> : <Empty t="Run the program to see the path it takes." /> }
  const dataPanel = s ? <DataView s={s} prev={steps[c - 1]} /> : <Empty t="Run a pandas or NumPy example to see tables and arrays here." />
  const quizCard = pending ? (<div className="card border-accent mb-2" data-testid="quiz"><b>Predict before you step:</b> which path will Python take at <code>{gi?.node.get(inf!.node)?.cond}</code>?<div className="mt-1 flex gap-2">{(['true', 'false'] as const).map(a => <button key={a} className="btn" onClick={() => setAnswered(p => ({ ...p, [c]: a }))}>{a === 'true' ? '✓ True' : '✗ False'}</button>)}</div></div>)
    : answered[c] && inf && d && gi?.node.get(inf.node)?.kind === 'if' && d.info[c + 1] ? (<div className={`card mb-2 ${answered[c] === d.info[c + 1].branch ? 'border-ok' : 'border-bad'}`} data-testid="quiz-result">{answered[c] === d.info[c + 1].branch ? '✓ Correct.' : '✗ Not quite.'} Python took the <b>{d.info[c + 1].branch === 'true' ? 'True' : 'False'}</b> path because the condition was {d.info[c + 1].branch === 'true' ? 'True' : 'False'}.</div>) : null
  const quizBar = quizCard ? <div className="px-2 pt-2">{quizCard}</div> : null
  /* the step's explanation, variables and call stack in one panel: they answer one question, "what is happening now?" */
  const explainPanel = x ? <Explanation x={x} level={level} setLevel={setLevel} line={s!.line} /> : (synErr || steps.length) ? <Empty t={synErr ? 'Fix the syntax error first. The Error Inspector explains it.' : ''} /> : null
  const varsPanel = s ? <Variables s={s} prev={steps[c - 1]} /> : <Empty t="No variables yet." />
  const nowPanel = (<div className="now" data-testid="now">{explainPanel}{s && <div className="now-state"><section aria-label="Variables"><h3 className="now-h">Variables</h3>{varsPanel}</section><section aria-label="Call stack"><h3 className="now-h">Call stack</h3><Stack s={s} /></section></div>}</div>)
  const shown = figs.filter(f => f.step <= c || (!!done && c === last))
  const consolePanel = <><Console out={outText} upto={waiting && c === last ? outText.length : s ? Math.min(s.out, outText.length || s.out) : 0} prevUpto={steps[c - 1]?.out ?? 0} ins={done?.ins ?? []} waiting={waiting && c === last ? waiting : null} onSubmit={submit} supported={runner.inputSupported} />
    {shown.length > 0 && <p className="small muted" style={{ margin: '8px 0 0' }}>{shown.length} chart{shown.length > 1 ? 's' : ''} drawn. <button className="linkbtn" onClick={() => (wide ? setOtab('plots') : setMtab('plots'))}>View in Plots</button></p>}</>
  const errPanel = <>{topErr?.file && modules.some(f => f.name === topErr.file) && <p className="p-2" style={{ margin: 0 }}><button className="btn" data-testid="goto-error-file" onClick={() => { setActive(topErr.file!); setMtab('code'); setGoto({ line: topErr.fileLine ?? 1, n: Date.now() }) }}>Open {topErr.file}, line {topErr.fileLine}</button></p>}<ErrorInspector r={report} lint={an && an.ok ? an.lint : []} code={code} onApply={applyFix} /></>
  const plotsPanel = <Plots figs={shown} running={running} />
  const outPanel = otab === 'out' ? consolePanel : otab === 'err' ? errPanel : otab === 'plots' ? plotsPanel : dataPanel
  const tabs = (base: string, label: string, items: [string, string, boolean?][], v: string, set: (x: never) => void) => <Tabs idBase={base} label={label} items={items.map(([id, l, b]) => ({ id, label: l, badge: b }))} value={v} onChange={set as never} />
  const panelOf = (base: string, id: string, cls: string, children: React.ReactNode) => <div role="tabpanel" id={`${base}-panel-${id}`} aria-labelledby={`${base}-tab-${id}`} className={cls} tabIndex={0}>{children}</div>

  const downloadFile = (nm: string, text: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/x-python' })); a.download = nm; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
  const downloadAll = () => [{ name, text: code }, ...modules].forEach((f, k) => setTimeout(() => downloadFile(f.name, f.text), k * 300))
  const recents = readRecents()
  /* the trace bar exists only once there is a trace to move through */
  const showTrace = steps.length > 0 || running
  const trace = !showTrace ? null : (<div className="controls trace" data-testid="trace-bar" role="group" aria-label="Step through the run">
    <button className="btn stepjump" onClick={() => go(0)} disabled={!steps.length} aria-label="First step"><span aria-hidden="true">⏮</span></button><button className="btn" onClick={() => go(cur - 1)} disabled={c <= 0} data-testid="prev"><span aria-hidden="true">◀ </span>Back</button>
    <button className="btn" onClick={() => setPlay(p => !p)} disabled={!steps.length} aria-label={play ? 'Pause' : 'Play'} data-testid="play">{play ? '⏸ Pause' : '⏵ Play'}</button>
    <button className="btn" onClick={() => go(cur + 1)} disabled={nextDisabled} data-testid="next">Next <span aria-hidden="true">▶</span></button><button className="btn stepjump" onClick={() => go(last)} disabled={!steps.length} aria-label="Last step"><span aria-hidden="true">⏭</span></button>
    <input type="range" min={0} max={Math.max(0, last)} value={c} onChange={e => go(+e.target.value)} disabled={!steps.length} aria-label="Step position" className="flex-1" style={{ minWidth: 80 }} />
    <span className="mono text-xs text-muted" data-testid="stepcount">{steps.length ? `step ${c + 1}/${steps.length}${running ? '+' : ''}` : '—'}</span>
    {!running && steps.length > 1 && c >= last && <button className="btn" onClick={() => go(0)} data-testid="step-from-start">Step <span className="lg">through </span>from the start</button>}
    <select value={speed} onChange={e => setSpeed(+e.target.value)} aria-label="Playback speed" className="sel"><option value={1600}>slow</option><option value={900}>normal</option><option value={350}>fast</option></select>
    {running && !follow && <button className="btn" onClick={() => { setFollow(true); setCur(last) }}>live ●</button>}
    <label className="chk"><input type="checkbox" checked={quiz} onChange={e => setQuiz(e.target.checked)} /> Predict each branch</label></div>)

  const toolbar = (<div className="toolbar" role="toolbar" aria-label="Run and project actions" data-testid="controls">
    <button className="btn-primary" onClick={() => run('run')} data-testid="run" aria-keyshortcuts="Control+Enter Meta+Enter" title="Run the whole program and show its result (Ctrl/⌘ Enter)"><span aria-hidden="true">{running ? '↻' : '▶'}</span> {running ? 'Restart' : 'Run'}</button>
    <button className="btn" onClick={() => run('step')} data-testid="step-through" title="Run, then pause on the first step so you can move through it one step at a time">Step through</button>
    <span className="mono truncate text-sm text-muted" data-testid="filename">{name}{dirty ? ' • edited' : savedId ? ' · saved in this browser' : ''}</span>
    <span className="ml-auto flex items-center gap-2 text-xs text-muted">{status ? <span className="status" role="status" data-testid="status">{status}</span> : <span className="runtime ok"><i aria-hidden="true" /> Python runs in your browser</span>}</span>
    <button className="btn dfbtn" onClick={() => setShowFiles(true)}><span aria-hidden="true">🗂</span> Data files{userFiles.length ? ` (${userFiles.length})` : ''}</button><input ref={dataIn} type="file" accept=".csv,.json,.txt" multiple hidden aria-hidden="true" tabIndex={-1} onChange={e => { pickData(e.target.files); e.target.value = '' }} />
    {undo !== null && <button className="btn" onClick={() => { setCode(undo); setUndo(null); reset() }}>Undo change</button>}
    <button className="btn" onClick={save} data-testid="save" title="Keep this program in this browser">{savedId ? 'Save' : 'Save…'}</button>
    <Menu label="Project" testid="file-menu" align="right">
      <MenuItem onClick={() => fileIn.current?.click()} data-testid="open-file">Open a .py file…</MenuItem><MenuItem onClick={() => setShowFiles(true)}>Data files{userFiles.length ? ` (${userFiles.length})` : ''}…</MenuItem><MenuItem onClick={askAdd}>Add a Python file…</MenuItem><MenuItem onClick={askRename}>Rename {active}…</MenuItem>
      <MenuItem onClick={() => makeRunFile(active)} disabled={onMain}>Make {onMain ? 'this' : active} the file that runs</MenuItem><MenuItem onClick={() => setDelDlg(active)} disabled={onMain}>Delete {onMain ? 'file' : active}…</MenuItem><hr />
      <MenuItem onClick={download}>Download {active}</MenuItem>{modules.length > 0 && <MenuItem onClick={downloadAll}>Download all {modules.length + 1} files</MenuItem>}<hr />
      <MenuItem onClick={() => guard(() => { setCode(base); setModules(baseModules); reset() })} disabled={!dirty}>Reset to original</MenuItem>
      <MenuItem onClick={() => guard(() => loadText(STARTER, 'untitled.py'))}>Clear everything</MenuItem><MenuItem onClick={() => app.open({ kind: 'new' })}>New program</MenuItem><hr />
      <MenuItem onClick={() => router.push('/projects')}>Saved work…</MenuItem><MenuItem onClick={() => router.push('/examples')}>Browse examples…</MenuItem>
      {recents.length > 0 && <><hr /><div className="menu-h" role="presentation">Recent</div>{recents.map(r => <MenuItem key={r.kind + r.id} onClick={() => app.open({ kind: r.kind, id: r.id })} data-testid="recent-item">{r.title}</MenuItem>)}</>}</Menu>
    <input ref={fileIn} type="file" accept=".py,text/x-python" hidden aria-hidden="true" tabIndex={-1} data-testid="file-input" onChange={e => { pickFile(e.target.files?.[0]); e.target.value = '' }} />
    <button className="btn presbtn" onClick={() => { setPres(!pres); setMtab('code') }} data-testid="present" aria-pressed={pres}>{pres ? 'Exit presentation' : 'Present'}</button></div>)
  const coach = exercise ? (<section className="coach" aria-labelledby="coach-h" data-testid="coach">
    <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}><h2 id="coach-h">{exercise.title}</h2><span className="tag neutral">{exercise.kind === 'debug' ? 'debugging task' : exercise.kind}</span><a className="small" href={`/practice/${exercise.id}`}>Open on its own page</a></div>
    {exercise.prompt.split('\n\n').map((t, i) => <p key={i}>{t.split(/(`[^`]+`)/).map((q, j) => (q.startsWith('`') ? <code key={j}>{q.slice(1, -1)}</code> : q))}</p>)}
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '8px 0' }}>
      <button className="btn-primary" onClick={runCheck} disabled={checking || running} data-testid="check">{checking ? 'Checking…' : 'Check my code'}</button>
      <button className="btn" onClick={() => setHints(h => Math.min(exercise.hints.length, h + 1))} disabled={hints >= exercise.hints.length} data-testid="hint">{hints ? `Another hint (${hints} of ${exercise.hints.length})` : 'Show a hint'}</button>
      <button className="btn" onClick={() => setShowSol(v => !v)} aria-expanded={showSol} disabled={!chk?.passed && tries < 2} data-testid="solution">{showSol ? 'Hide the solution' : 'Show a worked solution'}</button>
      {!chk?.passed && tries < 2 && <span className="small muted">The solution unlocks after two attempts.</span>}</div>
    {hints > 0 && <ol style={{ margin: '4px 0', paddingLeft: '1.3em' }} data-testid="hints">{exercise.hints.slice(0, hints).map((h, i) => <li key={i}>{h}</li>)}</ol>}
    <div role="status" aria-live="polite" data-testid="check-result">{chk && (chk.passed ? <p className="ok"><b>✓ All checks passed.</b> {exercise.explanation}</p>
      : chk.stage === 'run' ? <p className="bad"><b>Your program stopped with {chk.type}</b>{chk.file ? ` in ${chk.file}, line ${chk.fileLine}` : chk.line ? ` on line ${chk.line}` : ''}: {chk.msg}. Press Run to step through it and see where it went wrong.</p>
      : chk.kind === 'assert' ? <p className="bad"><b>Not yet.</b> {chk.msg}</p> : <p className="bad"><b>The check could not run your code</b> ({chk.type}: {chk.msg}).</p>)}</div>
    {showSol && <><CodeBlock code={exercise.solution} title="a worked solution" lines label="A worked solution" /><p>{exercise.explanation}</p></>}</section>)
    : project ? (<details className="coach" data-testid="project-steps"><summary><b>{project.title}</b>: {project.steps.length} things to try</summary><ol style={{ paddingLeft: '1.3em' }}>{project.steps.map((st, i) => <li key={i}><b>{st.title}.</b> {st.text}</li>)}</ol></details>) : null
  const modals = (<>
    {msg && <div className="toast" role="status" data-testid="toast">{msg}</div>}
    {ex && <div className="note-bar">{ex.title}: {ex.desc}{ex.note ? ` · ${ex.note}` : ''}</div>}
    {confirm && <Dialog title="Discard your changes?" onClose={() => setConfirm(null)} footer={<><button className="btn" onClick={() => setConfirm(null)}>Keep editing</button><button className="btn-primary" data-testid="confirm-discard" onClick={() => { const f = confirm; setConfirm(null); f() }}>Discard and continue</button></>}><p style={{ margin: 0 }}>Your edits to “{name}” will be replaced. This cannot be undone.</p></Dialog>}
    {showFiles && <Dialog title="Data files in the browser file system" onClose={() => setShowFiles(false)} footer={<button className="btn-primary" onClick={() => dataIn.current?.click()}>Add CSV or JSON from my computer</button>}>
      <p style={{ marginTop: 0 }}>Use the file name in your code, for example <code>pd.read_csv(&quot;orders.csv&quot;)</code>. Files are held in memory in your browser and are never uploaded.</p>
      <h3 className="h3">Sample datasets (synthetic)</h3><ul className="mono small" style={{ paddingLeft: '1.2em' }}>{DATASETS.map(n => <li key={n}>{n}</li>)}</ul>
      {userFiles.length > 0 && <><h3 className="h3">Your files</h3><ul className="mono small" style={{ paddingLeft: '1.2em' }}>{userFiles.map(f => <li key={f.name}>{f.name} <button className="btn btn-quiet btn-danger" aria-label={`Remove ${f.name}`} onClick={() => removeFile(f.name)}>remove</button></li>)}</ul></>}</Dialog>}
    {nameDlg && <NameDialog d={nameDlg} onClose={() => setNameDlg(null)} />}
    {delDlg && <Dialog title={`Delete ${delDlg}?`} onClose={() => setDelDlg(null)} footer={<><button className="btn" onClick={() => setDelDlg(null)}>Keep it</button><button className="btn-primary" onClick={() => deleteFile(delDlg)}>Delete</button></>}><p style={{ margin: 0 }}>The file and its contents are removed from this project. Save the project first if you may want it back.</p></Dialog>}
    {saveDlg && <NameDialog d={{ title: 'Save this project', initial: name.replace(/\.py$/, ''), label: 'Project name', ok: 'Save', check: n => (n.trim() ? '' : 'Give the project a name.'), go: n => doSave(n.trim()) }} onClose={() => setSaveDlg(false)} />}
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="announce">{announce}</div>
    <div hidden>{isMap(undefined)}</div></>)
  void diffVars; void eventTitle; void BY_ID

  /* ---- layouts ---- */
  const nextHint = !steps.length && !running && !synErr ? (<div className="guide" data-testid="guide"><p><b>Two ways to run this program</b></p><p><b>Run</b> finishes the program and shows its output, errors and charts. <b>Step through</b> pauses on the first line and lets you move one step at a time, with the flowchart, variables and explanation following along.</p></div>) : null
  const unsolved = <div className="understand-tools"><button className="btn" onClick={() => setFit(n => n + 1)} aria-label="Fit flowchart to view"><span aria-hidden="true">⤢</span> Fit</button></div>
  const resultItems: [string, string, boolean?][] = [['out', 'Output'], ['err', 'Error Inspector', !!report], ['plots', figs.length ? `Plots (${shown.length}${shown.length < figs.length ? '+' : ''})` : 'Plots'], ['data', 'Data']]
  if (!wide) {
    const items: [string, string, boolean?][] = [['code', 'Code'], ['out', 'Output', !!report], ['plots', shown.length ? `Plots (${shown.length})` : 'Plots'], ['flow', 'Flowchart'], ['explain', 'Explain'], ['vars', 'Variables'], ['list', 'Step list'], ['memory', 'Memory'], ['map', 'Path'], ['data', 'Data']]
    const body = mtab === 'code' ? editor : mtab === 'out' ? <div className="p-2"><div className="seg mb-2"><button className={otab !== 'err' ? 'on' : ''} onClick={() => setOtab('out')}>Console</button><button className={otab === 'err' ? 'on' : ''} onClick={() => setOtab('err')}>Error Inspector{report ? ' ●' : ''}</button></div>{otab === 'err' ? errPanel : consolePanel}</div>
      : mtab === 'plots' ? <div className="p-2">{plotsPanel}</div> : mtab === 'data' ? <div className="p-2">{dataPanel}</div>
      : mtab === 'explain' ? <div className="p-2">{nextHint}{explainPanel}</div> : mtab === 'vars' ? <div className="p-2">{varsPanel}{s && <><h3 className="now-h">Call stack</h3><Stack s={s} /></>}</div>
      : <div className={`h-full ${mtab === 'flow' ? '' : 'p-2'}`}>{rpanel[mtab as RTab]}</div>
    return (<div className="wb mobile">{toolbar}{coach}{trace}{quizBar}{tabs('m', 'Workbench sections', items, mtab, setMtab as never)}{panelOf('m', mtab, 'min-h-0 flex-1 overflow-auto', body)}{modals}</div>)
  }
  if (pres) return (<div className="wb pres">{toolbar}{coach}{trace}{quizBar}
    <div className="grid min-h-0 flex-1 gap-2 p-2" style={{ gridTemplateColumns: '38% 1fr', gridTemplateRows: pp.map || pp.vars || pp.out ? '1fr auto' : '1fr' }}>
      <div className="panel min-h-0 overflow-hidden">{editor}</div><div className="panel min-h-0 overflow-hidden">{flow}</div>
      <div className="panel col-span-2 max-h-[34vh] overflow-auto p-3 text-lg">{x ? <><div className="mb-1 flex flex-wrap gap-2 text-sm">{(['vars', 'out', 'map'] as const).map(k => <label key={k} className="chk"><input type="checkbox" checked={pp[k]} onChange={e => setPp(p => ({ ...p, [k]: e.target.checked }))} /> {k === 'vars' ? 'Variables' : k === 'out' ? 'Output' : 'Path'}</label>)}</div><div className="grid gap-3" style={{ gridTemplateColumns: pp.vars || pp.out ? '1.4fr 1fr' : '1fr' }}><div className="pres-expl"><Explanation x={x} level={level} setLevel={setLevel} line={s!.line} /></div><div className="space-y-2 text-base">{pp.vars && s && <Variables s={s} prev={steps[c - 1]} />}{pp.out && <Console out={outText} upto={s?.out ?? 0} prevUpto={steps[c - 1]?.out ?? 0} ins={done?.ins ?? []} waiting={waiting} onSubmit={submit} supported={runner.inputSupported} />}{pp.map && d && gi && <ExecMap steps={steps} info={d.info} gi={gi} cur={c} d={d} onPick={go} />}</div></div></> : <p className="text-muted">Choose Run, or Step through, then use Next ▶ to move through the program.</p>}</div></div>{modals}</div>)

  return (<div className="wb">{toolbar}{coach}{trace}{quizBar}{d && gi && <Scrubber steps={steps} info={d.info} gi={gi} cur={c} errAt={errStep} onPick={go} />}
    <div className="flex min-h-0 flex-1 gap-0 p-2" style={{ ['--split' as string]: split + '%' }}>
      <div className="col" style={{ width: split + '%' }}><div className="panel min-h-0 flex-1"><h3 className="ph">Write</h3><div className="min-h-0 flex-1">{editor}</div></div>
        <div className="panel mt-2" style={{ height: (otab === 'plots' ? 58 : vsplit2) + '%' }}>{tabs('out', 'Results', resultItems, otab, setOtab as never)}{panelOf('out', otab, 'min-h-0 flex-1 overflow-auto p-2', outPanel)}</div></div>
      <Splitter value={split} onDrag={dx => setSplit(p => Math.min(70, Math.max(25, p + dx)))} />
      <div className="col min-w-0 flex-1"><div className="panel" style={{ height: vsplit + '%' }}><div className="tabrow">{tabs('vis', 'Understand', [['flow', 'Flowchart'], ['list', 'Step list'], ['memory', 'Memory'], ['map', 'Path']], rtab, setRtab as never)}{rtab === 'flow' && unsolved}</div>{panelOf('vis', rtab, `min-h-0 flex-1 ${rtab === 'flow' ? '' : 'overflow-auto p-2'}`, rpanel[rtab])}</div>
        <div className="panel mt-2 min-h-0 flex-1"><h3 className="ph">Now</h3><section aria-label="What is happening now" className="min-h-0 flex-1 overflow-auto p-2" tabIndex={0}>{nextHint}{nowPanel}</section></div></div></div>{modals}</div>)
  void setVsplit
}
function NameDialog({ d, onClose }: { d: { title: string; initial: string; label: string; ok: string; check: (n: string) => string; go: (n: string) => void }; onClose: () => void }) {
  const [v, setV] = useState(d.initial), [touched, setTouched] = useState(false), err = d.check(v.trim()), shown = touched ? err : ''
  const submit = () => { setTouched(true); if (!err) { d.go(v.trim()); onClose() } }
  return (<Dialog title={d.title} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>{d.ok}</button></>}>
    <form onSubmit={e => { e.preventDefault(); submit() }}><div className="field"><label htmlFor="nm">{d.label}</label>
      <input id="nm" className="inp" value={v} onChange={e => { setV(e.target.value); setTouched(true) }} aria-invalid={!!shown} aria-describedby="nm-err" data-autofocus onFocus={e => e.currentTarget.select()} autoComplete="off" spellCheck={false} /><span id="nm-err" className="hint" role="alert" style={{ color: 'var(--bad)' }}>{shown}</span></div></form></Dialog>)
}
const Empty = ({ t }: { t: string }) => <div className="p-4 text-sm text-muted">{t}</div>
function liveOut(done: Done | null, w: InputReq | null) { return done?.out ?? w?.out ?? '' }
function Splitter({ onDrag, value }: { onDrag: (pct: number) => void; value: number }) {
  return <div className="splitter" role="separator" aria-orientation="vertical" aria-valuenow={Math.round(value)} aria-valuemin={25} aria-valuemax={70} aria-valuetext={`Code panel ${Math.round(value)} percent wide`} tabIndex={0} aria-label="Resize panels" onKeyDown={e => { if (e.key === 'ArrowLeft') onDrag(-3); if (e.key === 'ArrowRight') onDrag(3) }}
    onPointerDown={e => { const el = e.currentTarget, par = el.parentElement!, w = par.getBoundingClientRect().width; let lx = e.clientX; el.setPointerCapture(e.pointerId); const mv = (m: PointerEvent) => { onDrag((m.clientX - lx) / w * 100); lx = m.clientX }; const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up) }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up) }} />
}
