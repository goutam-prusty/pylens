import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EXAMPLES, BY_ID } from '@/lib/examples'
import { TOPICS } from '@/content/topics'
import { REFERENCE } from '@/content/reference'
import { CodeBlock, Crumbs, Tag } from '@/components/ui'
import { MarkSeen, OpenBtn } from '@/components/Actions'
export const dynamicParams = false
export const generateStaticParams = () => EXAMPLES.map(e => ({ id: e.id }))
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { const e = BY_ID.get((await params).id); return { title: e?.title, description: e?.desc } }
export default async function ExamplePage({ params }: { params: Promise<{ id: string }> }) {
  const e = BY_ID.get((await params).id); if (!e) notFound()
  const topic = TOPICS.find(t => t.lessons.some(l => l.example === e.id)), idx = topic ? topic.lessons.findIndex(l => l.example === e.id) : -1
  const nextId = topic?.lessons[idx + 1]?.example, next = nextId ? BY_ID.get(nextId) : null, refs = REFERENCE.filter(r => r.example === e.id)
  return (<div className="page narrow">
    <MarkSeen id={e.id} />
    <Crumbs items={[{ href: '/learn', label: 'Learn' }, ...(topic ? [{ href: `/learn/${topic.id}`, label: topic.title }] : [{ href: '/examples', label: 'Examples' }]), { label: e.title }]} />
    <header><h1 className="h1">{e.title}</h1><p className="lede">{e.desc}</p>
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 16 }}><Tag kind="neutral">{e.level}</Tag>{e.concepts.map(c => <Tag key={c} kind="neutral">{c}</Tag>)}</p></header>
    {e.expectError && <div className="callout warn" style={{ marginTop: 18 }}><p>This program ends with a <code>{e.expectError}</code> on purpose. The Error Inspector explains it when you run it.</p></div>}
    {e.note && <div className="callout" style={{ marginTop: 18 }}><p>{e.note}</p></div>}
    <p style={{ display: 'flex', gap: 10, margin: '22px 0 0', flexWrap: 'wrap' }}><OpenBtn spec={{ kind: 'example', id: e.id }} className="btn-primary btn-lg" testid={`ex-${e.id}`}>Run and step through</OpenBtn></p>
    <CodeBlock code={e.code} title={`${e.id}.py`} lines label={`Source of ${e.title}`} />
    {e.inputs && <p className="small muted">This program calls <code>input()</code>; the workbench answers with {e.inputs.map(i => `“${i}”`).join(', ')} so you can watch it run.</p>}
    {e.datasets?.length ? <p className="small muted">Uses sample data: {e.datasets.map(d => <code key={d}>{d}</code>).reduce<React.ReactNode[]>((a, c, i) => (i ? [...a, ', ', c] : [c]), [])}. It is loaded for you.</p> : null}
    {e.usecase && <p><b>Where this is used:</b> {e.usecase}</p>}
    {refs.length > 0 && <p><b>Related reference:</b> {refs.map((r, i) => <span key={r.id}>{i > 0 && ', '}<Link href={`/reference/${r.id}`}>{r.title}</Link></span>)}</p>}
    {next && <p style={{ marginTop: 28 }}>Next in {topic!.title}: <Link href={`/examples/${next.id}`}>{next.title} →</Link></p>}
  </div>)
}
