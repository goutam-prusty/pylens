import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PATHS, PATH_BY_ID, TOPIC_BY_ID } from '@/content/topics'
import { Crumbs } from '@/components/ui'
import { PracticeMeter } from '@/components/Meters'
export const dynamicParams = false
export const generateStaticParams = () => PATHS.map(p => ({ id: p.id }))
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { const p = PATH_BY_ID.get((await params).id); return { title: p?.title, description: p?.summary } }
export default async function PathPage({ params }: { params: Promise<{ id: string }> }) {
  const p = PATH_BY_ID.get((await params).id); if (!p) notFound()
  return (<div className="page narrow">
    <Crumbs items={[{ href: '/learn', label: 'Learn' }, { label: p.title }]} />
    <header><h1 className="h1">{p.title}</h1><p className="lede">{p.audience} {p.summary}</p></header>
    <ol className="rows" style={{ listStyle: 'none', padding: 0, marginTop: 28 }}>{p.steps.map((s, n) => { const t = TOPIC_BY_ID.get(s.topic)!; return <li key={s.topic}><Link className="row" href={`/learn/${t.id}`}><span className="t"><span className="n" aria-hidden="true">{n + 1}.  </span>{t.title}</span><span className="m">{t.lessons.length} lessons · <PracticeMeter ids={t.practice} /></span><span className="d">{s.why}</span></Link></li> })}</ol>
    <p className="small muted" style={{ marginTop: 24 }}>This is one suggested order. You can leave it at any time, and every topic is reachable from <Link href="/learn">Learn</Link>.</p>
  </div>)
}
