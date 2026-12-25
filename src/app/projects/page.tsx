'use client'
import { useEffect, useState } from 'react'
import { PageHead, Dialog } from '@/components/ui'
import { useApp } from '@/components/Providers'
import { listProjects, removeProject, type SavedProject } from '@/lib/library'

function download(p: SavedProject) {
  for (const f of p.files) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([f.text], { type: 'text/x-python' })); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }
}

export default function Projects() {
  const { open, draft, discardDraft } = useApp()
  const [items, setItems] = useState<SavedProject[] | null>(null), [del, setDel] = useState<SavedProject | null>(null), [msg, setMsg] = useState('')
  useEffect(() => setItems(listProjects()), [])
  return (<div className="page">
    <PageHead eyebrow="Saved work" title="Your saved work" lede="Projects you save are kept in this browser only. Nothing is uploaded, and clearing site data removes them, so download anything you cannot lose." />
    <div role="status" aria-live="polite" className="sr-only">{msg}</div>
    {draft && <div className="callout" data-testid="draft-banner"><p><b>Autosaved draft.</b> <code>{draft.name}</code>, last edited {new Date(draft.updated).toLocaleString()}.</p>
      <p style={{ marginTop: 8, display: 'flex', gap: 8 }}><button className="btn-primary" onClick={() => open({ kind: 'draft' })}>Restore draft</button><button className="btn" onClick={discardDraft}>Discard draft</button></p></div>}
    {items === null ? <div className="skeleton" style={{ height: 80 }} /> : items.length === 0
      ? <div className="empty" data-testid="no-projects"><h2>Nothing saved yet</h2><p>In the workbench choose <b>Save</b> to keep a program and its files here. Or start from an example or a guided project.</p><p><button className="btn-primary" onClick={() => open({ kind: 'new' })}>Open the workbench</button></p></div>
      : <ul className="rows" data-testid="saved-list">{items.map(p => <li key={p.id} className="row" style={{ cursor: 'default' }}>
        <span className="t">{p.name}</span><span className="m">{p.files.length} file{p.files.length === 1 ? '' : 's'}{p.data.length ? ` · ${p.data.length} data` : ''}</span>
        <span className="d">Saved {new Date(p.updated).toLocaleString()}. Runs {p.main}.</span>
        <span style={{ display: 'flex', gap: 8, marginTop: 6 }}><button className="btn-primary" onClick={() => open({ kind: 'saved', id: p.id })} aria-label={`Open ${p.name}`}>Open</button>
          <button className="btn" onClick={() => download(p)} aria-label={`Download files of ${p.name}`}>Download</button>
          <button className="btn btn-danger" onClick={() => setDel(p)} aria-label={`Delete ${p.name}`}>Delete</button></span></li>)}</ul>}
    {del && <Dialog title={`Delete “${del.name}”?`} onClose={() => setDel(null)} footer={<><button className="btn" onClick={() => setDel(null)}>Keep it</button><button className="btn-primary" data-testid="confirm-delete" onClick={() => { const r = removeProject(del.id); setItems(listProjects()); setMsg(r.ok ? `Deleted ${del.name}.` : r.msg); setDel(null) }}>Delete</button></>}><p style={{ margin: 0 }}>This removes it from this browser. It cannot be undone.</p></Dialog>}
  </div>)
}
