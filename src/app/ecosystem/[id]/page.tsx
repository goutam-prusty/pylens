import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DOMAINS } from '@/content/domains'
import { REFERENCE } from '@/content/reference'
import { EXERCISES, PROJECTS } from '@/content/practice'
import { BY_ID } from '@/lib/examples'
import { LAB_BY_ID } from '@/labs/meta'
import { Crumbs, Tag } from '@/components/ui'
import PackageTable from '@/components/PackageTable'
const BY = new Map(DOMAINS.map(d => [d.id, d])), REF = new Map(REFERENCE.map(r => [r.id, r])), PR = new Map([...EXERCISES, ...PROJECTS].map(p => [p.id, p]))
export const dynamicParams = false
export const generateStaticParams = () => DOMAINS.map(d => ({ id: d.id }))
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { const d = BY.get((await params).id); return { title: d?.title, description: d?.summary } }
export default async function DomainPage({ params }: { params: Promise<{ id: string }> }) {
  const d = BY.get((await params).id); if (!d) notFound()
  return (<div className="page narrow">
    <Crumbs items={[{ href: '/ecosystem', label: 'Ecosystem' }, { label: d.title }]} />
    <header><p className="eyebrow">Support in the browser: <Tag kind={d.support} /></p><h1 className="h1">{d.title}</h1><p className="lede">{d.summary}</p></header>
    <div className="callout warn" style={{ marginTop: 22 }}><p><b>Limits here.</b> {d.limits}</p></div>
    <section className="section"><div className="sec-head"><h2>Libraries</h2><p>Verified in the runtime</p></div><PackageTable rows={d.packages} filter={false} caption={`Libraries for ${d.title}`} /></section>
    {d.examples.length > 0 && <section className="section"><div className="sec-head"><h2>Run something</h2></div><ul className="rows">{d.examples.map(id => { const e = BY_ID.get(id)!; return <li key={id}><Link className="row" href={`/examples/${id}`}><span className="t">{e.title}</span><span className="m">{e.level}</span><span className="d">{e.desc}</span></Link></li> })}</ul></section>}
    {d.labs.length > 0 && <section className="section"><div className="sec-head"><h2>Interactive labs</h2></div><ul className="rows">{d.labs.map(id => { const l = LAB_BY_ID.get(id)!; return <li key={id}><Link className="row" href={`/labs/${id}`}><span className="t">{l.title}</span><span className="d">{l.simple}</span></Link></li> })}</ul></section>}
    {(d.reference.length > 0 || d.practice.length > 0) && <section className="section"><div className="sec-head"><h2>Related</h2></div><ul className="linklist">{d.reference.map(id => <li key={id}><Link href={`/reference/${id}`}>{REF.get(id)?.title}</Link> <span className="muted small">reference</span></li>)}{d.practice.map(id => <li key={id}><Link href={`/practice/${id}`}>{PR.get(id)?.title}</Link> <span className="muted small">practice</span></li>)}</ul></section>}
    <section className="section"><div className="sec-head"><h2>Where this is going</h2></div><p className="prose" style={{ marginTop: 12 }}>{d.next}</p></section>
  </div>)
}
