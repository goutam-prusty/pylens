'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { EXAMPLES } from '@/lib/examples'
import { OpenBtn, useProgress } from './Actions'

const AREAS: [string, string][] = [['all', 'All areas'], ['python', 'Python language'], ['data', 'Data analysis'], ['stats', 'Statistics'], ['ml', 'Machine learning'], ['ai', 'AI engineering']]
const LEVELS: [string, string][] = [['all', 'Any level'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']]
export default function ExampleList() {
  const [area, setArea] = useState('all'), [level, setLevel] = useState('all'), [q, setQ] = useState(''), seen = useProgress().seen
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return EXAMPLES.filter(e => (area === 'all' || e.focus === area) && (level === 'all' || e.level === level) && (!t || (e.title + ' ' + e.desc + ' ' + e.concepts.join(' ')).toLowerCase().includes(t))) }, [area, level, q])
  return (<div data-testid="examples-view">
    <div className="filters" role="search" aria-label="Filter examples">
      <label className="sr-only" htmlFor="ex-q">Filter examples by word</label><input id="ex-q" className="inp" type="search" placeholder="Filter by word, e.g. loop, pandas" value={q} onChange={e => setQ(e.target.value)} />
      <label className="sr-only" htmlFor="ex-area">Area</label><select id="ex-area" className="sel" value={area} onChange={e => setArea(e.target.value)}>{AREAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <label className="sr-only" htmlFor="ex-level">Level</label><select id="ex-level" className="sel" value={level} onChange={e => setLevel(e.target.value)}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <span className="muted small" role="status" aria-live="polite">{list.length} of {EXAMPLES.length} examples</span>
    </div>
    {list.length === 0 ? <div className="empty"><h3>No examples match</h3><p>Try a different word, or <button className="link" onClick={() => { setQ(''); setArea('all'); setLevel('all') }}>clear the filters</button>.</p></div>
      : <ul className="rows">{list.map(e => <li key={e.id} className="row" style={{ alignItems: 'center' }}>
        <span><Link href={`/examples/${e.id}`} className="t" style={{ textDecoration: 'none', color: 'var(--ink)' }}>{e.title}</Link>{seen.includes(e.id) && <span className="tag neutral" style={{ marginLeft: 8 }}>Opened</span>}<br /><span className="d" style={{ color: 'var(--muted)', fontSize: 14 }}>{e.desc}</span></span>
        <span className="m" style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span>{e.level}</span><OpenBtn spec={{ kind: 'example', id: e.id }} testid={`ex-${e.id}`}>Open in workbench<span className="sr-only">: {e.title}</span></OpenBtn></span></li>)}</ul>}
  </div>)
}
