import { demoName } from '@/lib/filename'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { REFERENCE } from '@/content/reference'
import { TOPICS } from '@/content/topics'
import { BY_ID } from '@/lib/examples'
import { CodeBlock, Crumbs, Tag } from '@/components/ui'
import { OpenBtn } from '@/components/Actions'
const BY = new Map(REFERENCE.map(r => [r.id, r]))
export const dynamicParams = false
export const generateStaticParams = () => REFERENCE.map(r => ({ id: r.id }))
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { const r = BY.get((await params).id); return { title: r?.title, description: r?.summary } }
export default async function RefPage({ params }: { params: Promise<{ id: string }> }) {
  const r = BY.get((await params).id); if (!r) notFound()
  const topic = TOPICS.find(t => t.reference.includes(r.id)), ex = r.example ? BY_ID.get(r.example) : undefined, isErr = r.kind === 'error'
  return (<div className="page narrow">
    <Crumbs items={[{ href: '/reference', label: 'Reference' }, { label: r.title }]} />
    <header><p className="eyebrow">{r.kind === 'builtin' ? 'Built-in' : r.kind === 'stdlib' ? 'Standard library' : r.kind === 'error' ? 'Error' : r.kind}</p><h1 className="h1">{r.title}</h1><p className="lede">{r.summary}</p></header>
    <div className="prose" style={{ marginTop: 22 }}>{r.body?.map((p, i) => <p key={i}>{p}</p>)}</div>
    {isErr && r.causes && <section><h2 className="h2" style={{ margin: '28px 0 8px' }}>Common causes</h2><ol style={{ paddingLeft: '1.3em', margin: 0, lineHeight: 1.65 }}>{r.causes.map((c, i) => <li key={i}>{c}</li>)}</ol></section>}
    {r.snippet && <section><h2 className="h2" style={{ margin: '28px 0 4px' }}>{isErr ? <>Code that raises <code>{r.expectError}</code></> : 'Try it'}</h2>
      <CodeBlock code={r.snippet} title={isErr ? 'broken.py' : 'snippet.py'} lines label={isErr ? 'Code that raises the error' : 'Example snippet'} actions={<OpenBtn spec={{ kind: 'code', code: r.snippet, name: isErr ? 'broken.py' : demoName(r.id) }} className="btn">{isErr ? 'Open in workbench to see the error' : 'Open in workbench'}</OpenBtn>} /></section>}
    {isErr && r.fixed && <section><h2 className="h2" style={{ margin: '20px 0 4px' }}>The fix</h2><CodeBlock code={r.fixed} title="fixed.py" lines label="Corrected code" actions={<OpenBtn spec={{ kind: 'code', code: r.fixed, name: 'fixed.py' }} className="btn">Open the fix in workbench</OpenBtn>} /></section>}
    <ul className="linklist" style={{ marginTop: 28 }}>
      {ex && <li><b>Lesson:</b> <Link href={`/examples/${ex.id}`}>{ex.title}</Link></li>}{topic && <li><b>Topic:</b> <Link href={`/learn/${topic.id}`}>{topic.title}</Link></li>}
      {r.related?.length ? <li><b>See also:</b> {r.related.map((id, i) => { const x = BY.get(id); return x ? <span key={id}>{i > 0 && ', '}<Link href={`/reference/${id}`}>{x.title}</Link></span> : null })}</li> : null}</ul>
    {r.kind === 'library' && <p><Tag kind="neutral">library</Tag></p>}
  </div>)
}
