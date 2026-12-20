import type { Metadata } from 'next'
import Link from 'next/link'
import { PATHS, TOPICS } from '@/content/topics'
import { PageHead } from '@/components/ui'
import { PracticeMeter } from '@/components/Meters'
export const metadata: Metadata = { title: 'Learn Python', description: 'Learning paths and a map of Python topics, each with runnable lessons, reference and practice.' }
const GROUPS = [['language', 'The language', 'Syntax, data, functions, objects and the features that make Python distinctive.'], ['engineering', 'Working practice', 'Testing, concurrency, the standard library and what happens under the hood.'], ['data', 'Data, statistics and machine learning', 'The scientific stack, with interactive labs alongside the code.']] as const

export default function Learn() {
  return (<div className="page">
    <PageHead eyebrow="Learn" title="Learn Python your way" lede="Follow a path, or open any topic directly. Every lesson is a program you can run and step through, with reference and practice alongside." />
    <section className="section" aria-labelledby="paths-h">
      <div className="sec-head"><h2 id="paths-h">Suggested paths</h2><p>Orders that work for a goal. None is required.</p></div>
      <ul className="rows">{PATHS.map(p => <li key={p.id}><Link className="row" href={`/paths/${p.id}`}><span className="t">{p.title}</span><span className="m">{p.steps.length} topics</span><span className="d">{p.audience} {p.summary}</span></Link></li>)}</ul>
    </section>
    {GROUPS.map(([g, label, blurb]) => (<section key={g} className="section" aria-labelledby={`g-${g}`}>
      <div className="sec-head"><h2 id={`g-${g}`}>{label}</h2><p>{blurb}</p></div>
      <ul className="rows">{TOPICS.filter(t => t.group === g).map(t => <li key={t.id}><Link className="row" href={`/learn/${t.id}`} data-testid={`topic-${t.id}`}><span className="t">{t.title}</span><span className="m">{t.lessons.length} lessons · <PracticeMeter ids={t.practice} /></span><span className="d">{t.summary}</span></Link></li>)}</ul>
    </section>))}
    <section className="section" aria-labelledby="more-h">
      <div className="sec-head"><h2 id="more-h">More ways to learn</h2></div>
      <ul className="rows"><li><Link className="row" href="/examples" data-testid="view-examples-link"><span className="t">All runnable examples</span><span className="d">Filter by level and area, or search.</span></Link></li>
        <li><Link className="row" href="/labs" data-testid="view-labs-link"><span className="t">Interactive labs</span><span className="d">Drag, slide and train: statistics and machine-learning ideas you can feel.</span></Link></li>
        <li><Link className="row" href="/learn/coverage"><span className="t">Syllabus coverage</span><span className="d">For instructors and course designers: how published syllabi map onto PyLens content, and where it is only conceptual.</span></Link></li></ul>
    </section>
  </div>)
}
