'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { Level } from '@/lib/types'
import type { Program } from '@/lib/curriculum'
import { BY_ID } from '@/lib/examples'
import { LAB_BY_ID } from '@/labs'
import { LabFrame } from '@/labs/ui'
import Navigator from './Navigator'
import { isDirty, type Session } from '@/lib/session'
import type { Loaded } from './Workbench'
const Workbench = dynamic(() => import('./Workbench'), { ssr: false })
type Mode = 'home' | 'code' | 'lab'
const get = (k: string, d: string) => { try { return localStorage.getItem('pylens.' + k) ?? d } catch { return d } }
const put = (k: string, v: string) => { try { localStorage.setItem('pylens.' + k, v) } catch { /* private mode */ } }

export default function PyLens() {
  const [mode, setMode] = useState<Mode>('home'), [view, setView] = useState<'curriculum' | 'labs' | 'examples'>('curriculum'), [profile, setProfile] = useState<Program | 'ALL'>('CDS'), [dark, setDark] = useState(true), [level, setLevel] = useState<Level>('beginner')
  const [pres, setPres] = useState(false), [lab, setLab] = useState('desc'), [nonce, setNonce] = useState(0), [labKey, setLabKey] = useState(0), [loaded, setLoaded] = useState<Loaded>({ code: 'print("Hello, PyLens!")\n', name: 'untitled.py', nonce: 0 })
  const session = useRef<Session | null>(null), [confirm, setConfirm] = useState<null | (() => void)>(null)
  /* replacing unsaved edits, or closing the page, would really lose work: ask first */
  const guard = useCallback((fn: () => void) => (isDirty(session.current) ? setConfirm(() => fn) : fn()), [])
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (isDirty(session.current)) { e.preventDefault(); e.returnValue = '' } }; window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f) }, [])
  useEffect(() => { setDark(get('theme', 'dark') === 'dark'); setProfile(get('profile', 'CDS') as Program); setLevel(get('level', 'beginner') as Level) }, [])
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); put('theme', dark ? 'dark' : 'light') }, [dark])
  useEffect(() => put('profile', profile), [profile]); useEffect(() => put('level', level), [level])
  const openExample = useCallback((id: string) => { const e = BY_ID.get(id); if (!e) return; guard(() => { setNonce(n => n + 1); setLoaded({ code: e.code, name: e.id + '.py', example: e, nonce: nonce + 1 }); setMode('code'); setPres(false) }) }, [nonce, guard])
  const openLab = useCallback((id: string) => { setLab(id); setLabKey(k => k + 1); setMode('lab'); setPres(false) }, [])
  const newProgram = () => guard(() => { setNonce(n => n + 1); setLoaded({ code: 'print("Hello, PyLens!")\n', name: 'untitled.py', nonce: nonce + 1 }); setMode('code') })
  const confirmBox = confirm && <div className="modal" role="dialog" aria-modal="true"><div className="card"><h3 className="font-semibold">Discard your changes?</h3><p className="my-2 text-sm text-muted">Your edits to “{session.current?.name}” will be replaced. This cannot be undone.</p><div className="flex justify-end gap-2"><button className="btn" onClick={() => setConfirm(null)}>Keep editing</button><button className="btn-primary" onClick={() => { const f = confirm; setConfirm(null); f() }} data-testid="confirm-discard">Discard and continue</button></div></div></div>
  const themeBtn = <button className="btn" onClick={() => setDark(d => !d)} aria-label="Toggle light/dark theme" data-testid="theme">{dark ? '☀ Light' : '☾ Dark'}</button>
  if (mode === 'code') return (<div className="relative"><Workbench loaded={loaded} session={session} dark={dark} pres={pres} setPres={setPres} level={level} setLevel={setLevel} onHome={() => { setMode('home'); setPres(false) }} /><div style={{ position: 'fixed', right: 10, bottom: 10, zIndex: 40 }}>{themeBtn}</div></div>)
  if (mode === 'lab') { const L = LAB_BY_ID.get(lab)!
    return (<div className={pres ? 'lab-pres' : ''} data-testid="lab-view"><div className="toolbar"><button className="btn" onClick={() => setMode('home')}>← Curriculum</button><select className="sel" value={lab} onChange={e => openLab(e.target.value)} aria-label="Choose a lab">{[...LAB_BY_ID.values()].map(l => <option key={l.id} value={l.id}>{l.group}: {l.title}</option>)}</select>
      <span className="ml-auto flex gap-2">{themeBtn}<button className="btn" onClick={() => { setPres(p => !p); if (!pres) document.documentElement.requestFullscreen?.().catch(() => {}); else document.fullscreenElement && document.exitFullscreen?.() }} data-testid="lab-present">{pres ? 'Exit presentation' : '🖥 Present'}</button></span></div>
      <LabFrame key={labKey + L.id} m={L} onReset={() => setLabKey(k => k + 1)} onOpenExample={openExample}><L.C open={openExample} /></LabFrame>{confirmBox}</div>) }
  return (<div><div className="toolbar"><b>PyLens</b><span className="text-xs text-muted">Teacher’s explanation level</span><div className="seg" role="radiogroup" aria-label="Explanation level">{(['beginner', 'student', 'teacher'] as Level[]).map(l => <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => setLevel(l)}>{l[0].toUpperCase() + l.slice(1)}</button>)}</div><span className="ml-auto flex gap-2">{session.current && <button className="btn" onClick={() => setMode('code')} data-testid="resume-code">Return to my code</button>}{themeBtn}</span></div>
    <Navigator profile={profile} setProfile={setProfile} openExample={openExample} openLab={openLab} newProgram={newProgram} view={view} setView={setView} />{confirmBox}</div>)
}
