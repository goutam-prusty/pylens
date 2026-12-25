import type { Metadata } from 'next'
import Link from 'next/link'
import { META } from '@/labs/meta'
import { PageHead, Tag } from '@/components/ui'
export const metadata: Metadata = { title: 'Interactive labs', description: 'Drag, slide and train: interactive statistics and machine-learning labs with real calculations.' }
export default function Labs() {
  const groups = [...new Set(META.map(l => l.group))]
  return (<div className="page"><PageHead eyebrow="Learn" title="Interactive labs" lede="Move the data and watch the numbers respond. Every lab does real calculations in your browser and links to the Python program that does the same thing." />
    {groups.map(g => (<section key={g} className="section" aria-labelledby={`lg-${g}`}><div className="sec-head"><h2 id={`lg-${g}`}>{g}</h2></div>
      <ul className="rows">{META.filter(l => l.group === g).map(l => <li key={l.id}><Link className="row" href={`/labs/${l.id}`} data-testid={`open-lab-${l.id}`}><span className="t">{l.title}</span><span className="m"><Tag kind="neutral">{l.kind === 'simulation' ? 'Guided simulation' : 'Interactive'}</Tag></span><span className="d">{l.simple}</span></Link></li>)}</ul></section>))}
  </div>)
}
