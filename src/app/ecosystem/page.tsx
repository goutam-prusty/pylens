import type { Metadata } from 'next'
import Link from 'next/link'
import { DOMAINS } from '@/content/domains'
import { PageHead, Tag } from '@/components/ui'
import PackageTable from '@/components/PackageTable'
import { allPackages } from '@/content/packages'
export const metadata: Metadata = { title: 'Ecosystem', description: 'Python by field (data, machine learning, web, automation and more) and exactly which libraries run in the browser.' }
export default function Ecosystem() {
  const rows = allPackages(), n = (s: string) => rows.filter(r => r.status === s).length
  return (<div className="page">
    <PageHead eyebrow="Ecosystem" title="Python in practice" lede="Python is used for far more than a runtime can show. Here is each field, what you can really do with it in PyLens today, and what you will need your own machine for." />
    <div className="callout" style={{ marginTop: 22 }}><p><b>How to read this.</b> PyLens runs CPython 3.12 inside your browser (Pyodide). A library is marked <b>Works</b> only after it was imported and used in that runtime by an automated check; <b>Not available</b> means it could not be loaded there. {n('works')} libraries work, {n('partial')} partly, {n('unavailable')} are not available.</p></div>
    <section className="section" aria-labelledby="f-h"><div className="sec-head"><h2 id="f-h">Fields</h2><p>{DOMAINS.length} areas</p></div>
      <ul className="rows">{DOMAINS.map(d => <li key={d.id}><Link className="row" href={`/ecosystem/${d.id}`} data-testid={`domain-${d.id}`}><span className="t">{d.title}</span><span className="m"><Tag kind={d.support} /></span><span className="d">{d.summary}</span></Link></li>)}</ul></section>
    <section className="section" aria-labelledby="all-h"><div className="sec-head"><h2 id="all-h">Every library we checked</h2><p>Checked against the real runtime</p></div>
      <PackageTable rows={rows} caption="Libraries and whether they run in the PyLens browser runtime" /></section>
  </div>)
}
