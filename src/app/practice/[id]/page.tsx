import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EXERCISES, PROJECTS } from '@/content/practice'
import { TOPIC_BY_ID } from '@/content/topics'
import { BY_ID } from '@/lib/examples'
import { CodeBlock, Crumbs, Tag } from '@/components/ui'
import { OpenBtn, Done } from '@/components/Actions'
const ALL = new Map<string, { ex?: (typeof EXERCISES)[number]; pr?: (typeof PROJECTS)[number] }>([...EXERCISES.map(e => [e.id, { ex: e }] as const), ...PROJECTS.map(p => [p.id, { pr: p }] as const)])
export const dynamicParams = false
export const generateStaticParams = () => [...ALL.keys()].map(id => ({ id }))
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { const x = ALL.get((await params).id); return { title: x?.ex?.title ?? x?.pr?.title } }
const Prompt = ({ text }: { text: string }) => <div className="prose">{text.split('\n\n').map((p, i) => <p key={i}>{p.split(/(`[^`]+`)/).map((s, j) => s.startsWith('`') ? <code key={j}>{s.slice(1, -1)}</code> : s)}</p>)}</div>
export default async function PracticeItem({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id, x = ALL.get(id); if (!x) notFound()
  if (x.pr) { const p = x.pr, topic = TOPIC_BY_ID.get(p.topic)!
    return (<div className="page narrow"><Crumbs items={[{ href: '/practice', label: 'Practice' }, { label: p.title }]} />
      <header><p className="eyebrow">Guided project · {p.level}</p><h1 className="h1">{p.title}</h1><p className="lede">{p.summary}</p></header>
      <p style={{ margin: '22px 0 0' }}><OpenBtn spec={{ kind: 'project', id: p.id }} className="btn-primary btn-lg" testid="open-project">Open the project in the workbench</OpenBtn></p>
      <section className="section"><div className="sec-head"><h2>What you will have</h2></div><p className="prose" style={{ marginTop: 12 }}>{p.outcome}</p></section>
      <section className="section"><div className="sec-head"><h2>Files</h2><p>Opened together. <code>{p.main}</code> is the one that runs.</p></div>
        {p.files.map(f => <CodeBlock key={f.name} code={f.text} title={f.name + (f.name === p.main ? '  (run this)' : '')} lines label={`Source of ${f.name}`} />)}</section>
      <section className="section"><div className="sec-head"><h2>Steps</h2></div><ol className="rows" style={{ listStyle: 'none', padding: 0 }}>{p.steps.map((s, i) => <li key={i} className="row" style={{ display: 'block' }}><span className="t">{i + 1}. {s.title}</span><p className="d" style={{ margin: '4px 0 0', color: 'var(--muted)' }}>{s.text}</p>{s.exercise && <p className="small" style={{ margin: '4px 0 0' }}>Practice: <Link href={`/practice/${s.exercise}`}>{ALL.get(s.exercise)?.ex?.title}</Link></p>}{s.example && <p className="small" style={{ margin: '4px 0 0' }}>Lesson: <Link href={`/examples/${s.example}`}>{BY_ID.get(s.example)?.title}</Link></p>}</li>)}</ol></section>
      <p className="small muted" style={{ marginTop: 24 }}>Topic: <Link href={`/learn/${topic.id}`}>{topic.title}</Link></p></div>) }
  const e = x.ex!, topic = TOPIC_BY_ID.get(e.topic)!
  return (<div className="page narrow"><Crumbs items={[{ href: '/practice', label: 'Practice' }, { label: e.title }]} />
    <header><p className="eyebrow">{e.kind === 'debug' ? 'Debugging task' : e.kind === 'review' ? 'Code review' : e.kind} · {e.level}</p><h1 className="h1">{e.title} <Done id={e.id} /></h1></header>
    <div style={{ marginTop: 18 }}><Prompt text={e.prompt} /></div>
    <p style={{ margin: '8px 0 0' }}><OpenBtn spec={{ kind: 'exercise', id: e.id }} className="btn-primary btn-lg" testid="open-exercise">Start in the workbench</OpenBtn></p>
    <CodeBlock code={e.starter} title="starting code" lines label="Starting code for the exercise" />
    <p className="small muted">In the workbench you can run and step through your code, press <b>Check</b> to run the tests, and open hints one at a time. {e.kind === 'debug' || e.kind === 'review' ? 'Stepping through the faulty code is the quickest way to find the problem.' : ''} Topic: <Link href={`/learn/${topic.id}`}>{topic.title}</Link>.</p>
  </div>)
}
