'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { EXERCISES, PROJECTS } from '@/content/practice'
import { TOPICS } from '@/content/topics'
import { useProgress } from './Actions'
const KINDS = [['all', 'All'], ['exercise', 'Exercises'], ['challenge', 'Challenges'], ['debug', 'Debugging'], ['review', 'Code review'], ['project', 'Guided projects']] as const
export default function PracticeList() {
  const [kind, setKind] = useState<string>('all'), [topic, setTopic] = useState('all'), done = useProgress().done
  const items = useMemo(() => [...PROJECTS.map(p => ({ id: p.id, title: p.title, kind: 'project', level: p.level, topic: p.topic, text: p.summary })), ...EXERCISES.map(e => ({ id: e.id, title: e.title, kind: e.kind, level: e.level, topic: e.topic, text: e.prompt.split('\n')[0].replace(/`/g, '') }))]
    .filter(i => (kind === 'all' || i.kind === kind) && (topic === 'all' || i.topic === topic)), [kind, topic])
  return (<div>
    <div className="filters"><div role="group" aria-label="Kind" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{KINDS.map(([k, l]) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}</div>
      <label className="sr-only" htmlFor="pr-topic">Topic</label><select id="pr-topic" className="sel" value={topic} onChange={e => setTopic(e.target.value)}><option value="all">All topics</option>{TOPICS.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
      <span className="muted small" role="status" aria-live="polite">{items.length} items · {items.filter(i => done.includes(i.id)).length} done</span></div>
    {items.length === 0 ? <div className="empty"><h3>Nothing here yet</h3><p>No practice items match. Try another kind or topic.</p></div>
      : <ul className="rows">{items.map(i => <li key={i.id}><Link className="row" href={`/practice/${i.id}`} data-testid={`practice-${i.id}`}><span className="t">{i.title}</span><span className="m">{done.includes(i.id) && <span className="tag ready" style={{ marginRight: 8 }}>Done</span>}{i.kind === 'project' ? 'guided project' : i.kind} · {i.level}</span><span className="d">{i.text}</span></Link></li>)}</ul>}
  </div>)
}
