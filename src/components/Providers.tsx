'use client'
/** App-wide state that must outlive any single page: settings, the user's work-in-progress, the "open in workbench" action
 *  (with protection for unsaved edits), the search palette and the settings dialog. */
import { demoName } from '@/lib/filename'
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Dialog, RadioGroup } from './ui'
import { listProjects } from '@/lib/library'
import { DEFAULTS, loadSettings, resolveDark, saveSettings, type Settings } from '@/lib/settings'
import { isDirty, type Loaded, type Session } from '@/lib/session'
import { BY_ID } from '@/lib/examples'
import { EXERCISES, PROJECTS } from '@/content/practice'
import { clearDraft, getProject, loadDraft, type Draft } from '@/lib/library'
import { search } from '@/lib/search'
import { runner } from '@/lib/runtime'

export const STARTER = '# Write Python here, open a file, or choose an example.\nprint("Hello, PyLens!")\n'
export type OpenSpec = { kind: 'example' | 'exercise' | 'project' | 'saved'; id: string } | { kind: 'new' } | { kind: 'draft' } | { kind: 'code'; code: string; name: string }
interface App {
  settings: Settings; setSettings: (p: Partial<Settings>) => void; dark: boolean; toggleTheme: () => void
  session: MutableRefObject<Session | null>; loaded: Loaded; open: (s: OpenSpec) => void; hasWork: () => boolean; workName: () => string | null
  draft: Draft | null; discardDraft: () => void
  palette: boolean; setPalette: (b: boolean) => void; settingsOpen: boolean; setSettingsOpen: (b: boolean) => void
  pres: boolean; setPres: (b: boolean) => void
}
const Ctx = createContext<App | null>(null)
export const useApp = () => { const c = useContext(Ctx); if (!c) throw new Error('useApp outside Providers'); return c }

export function makeLoaded(spec: OpenSpec, nonce: number): Loaded | null {
  if (spec.kind === 'new') return { code: STARTER, name: 'untitled.py', nonce }
  if (spec.kind === 'code') return { code: spec.code, name: spec.name, nonce }
  if (spec.kind === 'example') { const e = BY_ID.get(spec.id); return e ? { code: e.code, name: demoName(e.id), example: e, nonce } : null }
  if (spec.kind === 'exercise') { const x = EXERCISES.find(e => e.id === spec.id); return x ? { code: x.starter, name: 'solution.py', exercise: x, nonce } : null }
  if (spec.kind === 'project') { const p = PROJECTS.find(e => e.id === spec.id); if (!p) return null; const main = p.files.find(f => f.name === p.main)!; return { code: main.text, name: main.name, project: p, modules: p.files.filter(f => f !== main).map(f => ({ ...f })), nonce } }
  if (spec.kind === 'saved') { const p = getProject(spec.id); if (!p) return null; const main = p.files.find(f => f.name === p.main) ?? p.files[0]; return { code: main.text, name: main.name, modules: p.files.filter(f => f !== main), userFiles: p.data, savedId: p.id, nonce } }
  const d = loadDraft(); return d ? { code: d.code, name: d.name, modules: d.modules, userFiles: d.data, savedId: d.savedId, restored: true, nonce } : null
}

export default function Providers({ children }: { children: ReactNode }) {
  const router = useRouter(), session = useRef<Session | null>(null), nonce = useRef(0)
  const [settings, setS] = useState<Settings>(DEFAULTS), [dark, setDark] = useState(false), [loaded, setLoaded] = useState<Loaded>({ code: STARTER, name: 'untitled.py', nonce: 0 })
  const [palette, setPalette] = useState(false), [settingsOpen, setSettingsOpen] = useState(false), [pres, setPres] = useState(false)
  const [confirm, setConfirm] = useState<null | (() => void)>(null), [draft, setDraft] = useState<Draft | null>(null)

  const [ready, setReady] = useState(false)
  useEffect(() => { const s = loadSettings(); setS(s); setDraft(loadDraft()); setReady(true) }, [])
  useEffect(() => {
    if (!ready) return // the inline script in <head> has already applied the saved theme; don't override it with defaults
    const apply = () => { const d = resolveDark(settings.theme); setDark(d); const h = document.documentElement; h.classList.toggle('dark', d); h.dataset.motion = settings.motion === 'reduce' ? 'reduce' : ''; h.dataset.text = settings.text === 'large' ? 'large' : '' }
    apply(); const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', apply); return () => mq.removeEventListener('change', apply)
  }, [ready, settings.theme, settings.motion, settings.text])
  const setSettings = useCallback((p: Partial<Settings>) => setS(prev => { const n = { ...prev, ...p }; saveSettings(n); return n }), [])
  const toggleTheme = useCallback(() => setSettings({ theme: dark ? 'light' : 'dark' }), [dark, setSettings])

  const open = useCallback((spec: OpenSpec) => {
    const go = () => { const l = makeLoaded(spec, ++nonce.current + 1000 * (Date.now() % 1000)); if (!l) return; if (runner.isBusy) runner.stop(); setLoaded(l); router.push('/workbench') }
    if (isDirty(session.current)) setConfirm(() => go); else go()
  }, [router])
  const hasWork = useCallback(() => !!session.current, [])
  const workName = useCallback(() => session.current?.name ?? null, [])
  const discardDraft = useCallback(() => { clearDraft(); setDraft(null) }, [])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p) }
      else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) { const t = e.target as HTMLElement; if (!t.closest('input,textarea,select,[contenteditable],.monaco-editor,[role=dialog]')) { e.preventDefault(); setPalette(true) } }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])

  const value = useMemo<App>(() => ({ settings, setSettings, dark, toggleTheme, session, loaded, open, hasWork, workName, draft, discardDraft, palette, setPalette, settingsOpen, setSettingsOpen, pres, setPres }),
    [settings, setSettings, dark, toggleTheme, loaded, open, hasWork, workName, draft, discardDraft, palette, settingsOpen, pres])
  return (<Ctx.Provider value={value}>{children}
    {confirm && <Dialog title="Discard your changes?" onClose={() => setConfirm(null)} footer={<><button className="btn" onClick={() => setConfirm(null)}>Keep editing</button><button className="btn-primary" data-testid="confirm-discard" onClick={() => { const f = confirm; setConfirm(null); f() }}>Discard and continue</button></>}>
      <p style={{ margin: 0 }}>Your edits to “{session.current?.name ?? 'your program'}” will be replaced. This cannot be undone.</p></Dialog>}
    {palette && <Palette onClose={() => setPalette(false)} />}
    {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
  </Ctx.Provider>)
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter(), [q, setQ] = useState(''), [i, setI] = useState(0), id = useId(), list = useRef<HTMLUListElement>(null)
  const results = useMemo(() => search(q, 10), [q])
  useEffect(() => setI(0), [q])
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }) }, [i])
  const go = (h: string) => { onClose(); router.push(h) }
  return (<Dialog title="Search PyLens" onClose={onClose} className="pal" testid="palette">
    <div style={{ margin: '-16px -18px' }}>
      <input className="pal-in" role="combobox" aria-expanded={results.length > 0} aria-controls={`${id}-l`} aria-activedescendant={results[i] ? `${id}-${i}` : undefined} aria-autocomplete="list" aria-label="Search topics, reference, examples, practice and libraries" placeholder="Search topics, built-ins, errors, libraries…" value={q} data-autofocus
        onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(results.length - 1, x + 1)) } else if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(0, x - 1)) } else if (e.key === 'Enter' && results[i]) { e.preventDefault(); go(results[i].href) } }} />
      <ul id={`${id}-l`} ref={list} className="pal-list" role="listbox" aria-label="Results">
        {results.map((r, n) => <li key={r.href} id={`${id}-${n}`} role="option" aria-selected={n === i} className="pal-item" onMouseMove={() => setI(n)} onClick={() => go(r.href)}><span className="pal-k">{r.kind}</span><span className="pal-t">{r.title}<span className="pal-s">{r.sub}</span></span></li>)}
      </ul>
      <div role="status" className="pal-foot">{q.trim() ? (results.length ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'No matches. Try a shorter word, or a library or error name.') : <><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></>}</div>
    </div></Dialog>)
}

function SettingsDialog({ onClose }: { onClose: () => void }) {
  const { settings: s, setSettings } = useApp(), [cleared, setCleared] = useState(''), [confirmClear, setConfirmClear] = useState(false), nProj = typeof window === 'undefined' ? 0 : listProjects().length
  const isolated = typeof self !== 'undefined' && self.crossOriginIsolated
  return (<Dialog title="Settings" onClose={onClose} testid="settings" footer={<button className="btn-primary" onClick={onClose}>Done</button>}>
    <div className="field"><span className="lbl" id="s-theme">Theme</span><RadioGroup name="Theme" value={s.theme} opts={[['system', 'Match system'], ['light', 'Light'], ['dark', 'Dark']]} set={v => setSettings({ theme: v })} /></div>
    <div className="field"><span className="lbl">Explanation detail</span><RadioGroup name="Explanation detail" value={s.level} opts={[['beginner', 'Plain'], ['student', 'Standard'], ['teacher', 'Technical']]} set={v => setSettings({ level: v })} /><span className="hint">How step-by-step explanations in the workbench are worded. Plain avoids jargon; Technical names the mechanism.</span></div>
    <div className="field"><label htmlFor="s-size">Editor text size: {s.editorSize}px</label><input id="s-size" type="range" min={11} max={28} value={s.editorSize} onChange={e => setSettings({ editorSize: +e.target.value })} /></div>
    <div className="field"><label className="chk" style={{ color: 'var(--ink)' }}><input type="checkbox" checked={s.text === 'large'} onChange={e => setSettings({ text: e.target.checked ? 'large' : 'normal' })} /> Larger interface text</label></div>
    <div className="field"><label className="chk" style={{ color: 'var(--ink)' }}><input type="checkbox" checked={s.motion === 'reduce'} onChange={e => setSettings({ motion: e.target.checked ? 'reduce' : 'system' })} /> Reduce motion <span className="hint">(PyLens already follows your system setting)</span></label></div>
    <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '8px 0 14px' }} />
    <div className="field"><span className="lbl">Stored in this browser</span><span className="hint">Settings, saved projects and an automatic draft of your current program. Nothing is uploaded.</span>
      <div><button className="btn btn-danger" onClick={() => setConfirmClear(true)}>Clear saved data…</button></div><div role="status" className="hint">{cleared}</div></div>
    <div className="field"><span className="lbl">Runtime</span><span className="hint">Python 3.12 (Pyodide 0.26) running in a Web Worker in your browser. {isolated ? 'Cross-origin isolation is on, so input() can pause the program.' : 'Cross-origin isolation is OFF in this browser context, so input() is unavailable.'}</span></div>
  {confirmClear && <Dialog title="Clear everything stored in this browser?" onClose={() => setConfirmClear(false)} footer={<><button className="btn" onClick={() => setConfirmClear(false)}>Keep my data</button><button className="btn-primary" data-testid="confirm-clear" onClick={() => { try { for (const k of Object.keys(localStorage).filter(k => k.startsWith('pylens.'))) localStorage.removeItem(k) } catch { /* ignore */ } setConfirmClear(false); setCleared('Saved projects, draft and settings were cleared. Reload to see defaults.') }}>Delete everything</button></>}><p style={{ margin: 0 }}>This deletes your settings, the autosaved draft and <b>{nProj} saved project{nProj === 1 ? '' : 's'}</b>. It cannot be undone. Download projects you want to keep from Saved work first.</p></Dialog>}
  </Dialog>)
}
