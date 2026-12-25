import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PATHS, TOPICS, TOPIC_BY_ID } from '@/content/topics'
import { REFERENCE } from '@/content/reference'
import { EXERCISES, PROJECTS } from '@/content/practice'
import { BY_ID } from '@/lib/examples'
import { Crumbs, Tag } from '@/components/ui'
import { Done } from '@/components/Actions'
import { LessonSeen } from '@/components/Meters'
export const dynamicParams = false
export const generateStaticParams = () => TOPICS.map(t => ({ topic: t.id }))
export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }): Promise<Metadata> { const t = TOPIC_BY_ID.get((await params).topic); return { title: t?.title, description: t?.summary } }
const refs = new Map(REFERENCE.map(r => [r.id, r])), prac = new Map([...EXERCISES, ...PROJECTS].map(p => [p.id, p]))

export default async function TopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const t = TOPIC_BY_ID.get((await params).topic); if (!t) notFound()
  const inPaths = PATHS.filter(p => p.steps.some(s => s.topic === t.id)), i = TOPICS.indexOf(t), prev = TOPICS[i - 1], next = TOPICS[i + 1]
  return (<div className="page">
    <Crumbs items={[{ href: '/learn', label: 'Learn' }, { label: t.title }]} />
    <header><h1 className="h1">{t.title}</h1><p className="lede">{t.summary}</p></header>
    {t.limits && <div className="callout warn" style={{ marginTop: 20 }}><p><b>In the browser:</b> {t.limits}</p></div>}
    <section className="section" aria-labelledby="l-h"><div className="sec-head"><h2 id="l-h">Lessons</h2><p>In a sensible order. Each opens as a runnable program.</p></div>
      <ol className="rows" style={{ listStyle: 'none', padding: 0 }}>{t.lessons.map((l, n) => { const e = BY_ID.get(l.example)!; return <li key={l.example}><Link className="row" href={`/examples/${e.id}`} data-testid={`lesson-${e.id}`}><span className="t"><span className="n" aria-hidden="true">{String(n + 1).padStart(2, '0')}  </span>{e.title}</span><span className="m"><LessonSeen id={e.id} /> <Tag kind="neutral">{e.level}</Tag></span><span className="d">{e.desc}</span></Link></li> })}</ol></section>
    {t.practice.length > 0 && <section className="section" aria-labelledby="p-h"><div className="sec-head"><h2 id="p-h">Practice</h2><p>Learn by doing, with checks that run in your browser.</p></div>
      <ul className="rows">{t.practice.map(id => { const p = prac.get(id)!; return <li key={id}><Link className="row" href={`/practice/${id}`}><span className="t">{p.title}</span><span className="m"><Done id={id} /> <Tag kind="neutral">{'kind' in p ? p.kind : 'project'}</Tag></span><span className="d">{'prompt' in p ? p.prompt.split('\n')[0].replace(/`/g, '') : p.summary}</span></Link></li> })}</ul></section>}
    {t.reference.length > 0 && <section className="section" aria-labelledby="r-h"><div className="sec-head"><h2 id="r-h">Reference for this topic</h2></div>
      <ul className="rows">{t.reference.map(id => { const r = refs.get(id)!; return <li key={id}><Link className="row" href={`/reference/${id}`}><span className="t">{r.title}</span><span className="m">{r.kind}</span><span className="d">{r.summary}</span></Link></li> })}</ul></section>}
    {inPaths.length > 0 && <p className="small muted" style={{ marginTop: 32 }}>Part of: {inPaths.map((p, n) => <span key={p.id}>{n > 0 && ', '}<Link href={`/paths/${p.id}`}>{p.title}</Link></span>)}.</p>}
    <nav aria-label="Neighbouring topics" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginTop: 36, flexWrap: 'wrap' }}>{prev ? <Link href={`/learn/${prev.id}`}>← {prev.title}</Link> : <span />}{next && <Link href={`/learn/${next.id}`}>{next.title} →</Link>}</nav>
  </div>)
}
