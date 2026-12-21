'use client'
import { useMemo, useState } from 'react'
import type { Pkg, PkgStatus } from '@/content/types'
import { Tag } from './ui'
const STAT: [PkgStatus | 'all', string][] = [['all', 'All'], ['works', 'Works'], ['partial', 'Partial'], ['unavailable', 'Not available']]
import type { Row } from '@/content/packages'
export type { Row }
export default function PackageTable({ rows, filter = true, caption }: { rows: Row[] | Pkg[]; filter?: boolean; caption: string }) {
  const [s, setS] = useState<PkgStatus | 'all'>('all'), [q, setQ] = useState('')
  const list = useMemo(() => (rows as Row[]).filter(r => (s === 'all' || r.status === s) && (!q.trim() || (r.name + ' ' + (r.import ?? '')).toLowerCase().includes(q.trim().toLowerCase()))), [rows, s, q])
  return (<div>
    {filter && <div className="filters"><label className="sr-only" htmlFor="pk-q">Filter libraries</label><input id="pk-q" className="inp" type="search" placeholder="Filter, e.g. torch, requests, sklearn" value={q} onChange={e => setQ(e.target.value)} />
      <div role="group" aria-label="Status" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{STAT.map(([k, l]) => <button key={k} className="chip" aria-pressed={s === k} onClick={() => setS(k)}>{l}</button>)}</div>
      <span className="muted small" role="status" aria-live="polite">{list.length} libraries</span></div>}
    {list.length === 0 ? <div className="empty"><h3>No library matches</h3><p>If it is not listed it has not been checked, so assume it is not available.</p></div> :
      <div style={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label={`${caption} (scrolls sideways on small screens)`}><table className="ptable"><caption className="sr-only">{caption}</caption><thead><tr><th scope="col">Library</th><th scope="col">Status</th><th scope="col">What to expect</th></tr></thead>
        <tbody>{list.map(r => <tr key={r.name}><th scope="row"><code>{r.name}</code>{r.import && r.import !== r.name ? <span className="muted small"> import {r.import}</span> : null}</th><td><Tag kind={r.status} /></td><td>{r.note}</td></tr>)}</tbody></table></div>}
  </div>)
}
