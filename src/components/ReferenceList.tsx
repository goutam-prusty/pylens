'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { REFERENCE } from '@/content/reference'
import type { RefKind } from '@/content/types'
const KINDS: [RefKind | 'all', string][] = [['all', 'All'], ['concept', 'Concepts'], ['builtin', 'Built-ins'], ['stdlib', 'Standard library'], ['pattern', 'Patterns'], ['error', 'Errors']]
export default function ReferenceList() {
  const [kind, setKind] = useState<RefKind | 'all'>('all'), [q, setQ] = useState('')
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return REFERENCE.filter(r => (kind === 'all' || r.kind === kind) && (!t || (r.title + ' ' + r.summary + ' ' + (r.keywords ?? []).join(' ')).toLowerCase().includes(t))).sort((a, b) => a.title.localeCompare(b.title)) }, [kind, q])
  const firstOf = new Map<string, string>(), seen = new Set<string>(); for (const r of list) { const l = /^[a-z]/i.test(r.title) ? r.title[0].toUpperCase() : '#'; if (!seen.has(l)) { seen.add(l); firstOf.set(r.id, `ref-${l}`) } }
  const letters = [...seen]
  return (<div>
    <div className="filters" role="search" aria-label="Filter reference">
      <label className="sr-only" htmlFor="ref-q">Filter reference</label><input id="ref-q" className="inp" type="search" placeholder="Filter: enumerate, KeyError…" value={q} onChange={e => setQ(e.target.value)} />
      <div role="group" aria-label="Kind" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{KINDS.map(([k, l]) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}</div>
      <span className="muted small" role="status" aria-live="polite">{list.length} entries</span></div>
    {list.length === 0 ? <div className="empty"><h3>Nothing matches</h3><p>Try a shorter word, or search the whole site with <kbd>/</kbd>.</p></div>
      : <><nav className="azindex" aria-label="Jump to letter">{letters.map(l => <a key={l} href={`#ref-${l}`}>{l}</a>)}</nav><ul className="rows">{list.map(r => <li key={r.id} id={firstOf.get(r.id)}><Link className="row" href={`/reference/${r.id}`}><span className="t">{r.title}</span><span className="m">{r.kind === 'builtin' ? 'built-in' : r.kind}</span><span className="d">{r.summary}</span></Link></li>)}</ul></>}
  </div>)
}
