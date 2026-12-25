'use client'
import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { useApp, type OpenSpec } from './Providers'
import { readProgress, mark, type Progress } from '@/lib/progress'
import { isDirty } from '@/lib/session'

/** A button that opens something in the workbench (asking first if that would discard unsaved edits). */
export function OpenBtn({ spec, children, className = 'btn', testid }: { spec: OpenSpec; children: ReactNode; className?: string; testid?: string }) {
  const { open } = useApp(); return <button type="button" className={className} onClick={() => open(spec)} data-testid={testid}>{children}</button>
}
export function useProgress(): Progress {
  const [p, setP] = useState<Progress>({ done: [], seen: [] })
  useEffect(() => { const f = () => setP(readProgress()); f(); window.addEventListener('pylens-progress', f); window.addEventListener('storage', f); return () => { window.removeEventListener('pylens-progress', f); window.removeEventListener('storage', f) } }, [])
  return p
}
/** Records that a lesson page was opened. */
export function MarkSeen({ id }: { id: string }) { useEffect(() => mark('seen', id), [id]); return null }
export const Done = ({ id }: { id: string }) => { const p = useProgress(); return p.done.includes(id) ? <span className="tag ready">Done</span> : null }

/** "Continue where you left off": the current program in this tab, or an automatic draft from an earlier visit. */
export function Resume({ wide }: { wide?: boolean }) {
  const { hasWork, workName, session, draft, open, discardDraft } = useApp(), [, tick] = useState(0)
  useEffect(() => tick(n => n + 1), [])
  const name = workName(), dirty = isDirty(session.current)
  if (name) return (<div className="callout" style={{ marginTop: wide ? 0 : 20 }}><p><b>Continue where you left off.</b> Your program <code>{name}</code>{dirty ? ' has unsaved changes and' : ''} is still open in the workbench.</p>
    <p style={{ marginTop: 8 }}><Link href="/workbench" className="btn-primary" data-testid="resume-code">Return to my code</Link></p></div>)
  if (draft && !hasWork()) return (<div className="callout" data-testid="draft-banner"><p><b>Unsaved work from an earlier visit.</b> <code>{draft.name}</code> was autosaved on {new Date(draft.updated).toLocaleString()}.</p>
    <p style={{ marginTop: 8, display: 'flex', gap: 8 }}><button className="btn-primary" onClick={() => open({ kind: 'draft' })} data-testid="restore-draft">Restore it</button><button className="btn" onClick={discardDraft}>Discard</button></p></div>)
  return null
}
