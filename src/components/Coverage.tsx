'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { COURSES, PROGRAMS, STATUS_LABEL, TOPICS, coverage, forProgram, statusOf, type Program, type Status } from '@/lib/curriculum'
import { BY_ID } from '@/lib/examples'
import { LAB_BY_ID } from '@/labs/meta'
import { OpenBtn } from './Actions'

const ORDER: Status[] = ['exec', 'viz', 'sim', 'concept', 'none']
export function CoverageBar({ c }: { c: Record<Status, number> }) { const t = Object.values(c).reduce((a, b) => a + b, 0) || 1
  return <div className="cov" role="img" aria-label={ORDER.map(s => `${c[s]} ${STATUS_LABEL[s]}`).join(', ')}>{ORDER.map(s => <i key={s} className={`s-${s}`} style={{ width: `${c[s] / t * 100}%` }} />)}</div> }

/** Course-syllabus view: for instructors and course designers. It reports what PyLens can really do for each syllabus topic. */
export default function Coverage() {
  const [profile, setProfile] = useState<Program | 'ALL'>('CDS'), [q, setQ] = useState(''), [st, setSt] = useState<Status | 'all'>('all'), [open, setOpen] = useState<string | null>(null)
  const topics = useMemo(() => forProgram(profile), [profile]), cov = useMemo(() => coverage(topics), [topics])
  const courses = COURSES.filter(c => c.programs.includes(profile as Program) || profile === 'ALL')
  const match = (t: (typeof TOPICS)[number]) => (st === 'all' || statusOf(t) === st) && (!q || (t.topic + ' ' + t.course + ' ' + t.note).toLowerCase().includes(q.toLowerCase()))
  const pOpts: [Program | 'ALL', string, string][] = [['CDA', PROGRAMS.CDA.name, PROGRAMS.CDA.hint], ['CDS', PROGRAMS.CDS.name, PROGRAMS.CDS.hint], ['AIE', PROGRAMS.AIE.name, PROGRAMS.AIE.hint], ['ALL', 'All topics', 'Every topic from all three programs, de-duplicated by course.']]
  return (<div data-testid="navigator">
    <div className="prof" role="group" aria-label="Syllabus">{pOpts.map(([id, name, hint]) => { const c = coverage(forProgram(id)); return (<button key={id} className="card" aria-pressed={profile === id} onClick={() => setProfile(id)} data-testid={`profile-${id}`}><b>{name}</b><div className="small muted">{hint}</div><CoverageBar c={c} /><div className="small muted" style={{ marginTop: 4 }}>{forProgram(id).length} topics · {c.exec + c.viz + c.sim + c.concept} supported</div></button>) })}</div>
    <div className="filters"><label className="sr-only" htmlFor="cv-q">Search syllabus topics</label><input id="cv-q" className="inp" placeholder="Search topics…" value={q} onChange={e => setQ(e.target.value)} />
      <div role="group" aria-label="Support level" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{(['all', ...ORDER] as const).map(s => <button key={s} className="chip" aria-pressed={st === s} onClick={() => setSt(s)}>{s === 'all' ? 'All' : STATUS_LABEL[s]} {s !== 'all' && `(${cov[s]})`}</button>)}</div></div>
    <p className="small muted">Actual Python execution: real CPython, NumPy, pandas, SciPy and scikit-learn run in your browser. Interactive visualization: flowchart, tables or labs computing real numbers. Guided simulation: a clearly labelled stand-in. Not yet supported: nothing useful yet.</p>
    {courses.map(c => { const ts = topics.filter(t => t.code === c.code && match(t)); if (!ts.length && (q || st !== 'all')) return null; const cc = coverage(topics.filter(t => t.code === c.code)), isOpen = open === c.code || !!q || st !== 'all'
      return (<div key={c.code} className="card" style={{ marginBottom: 10 }}><button className="btn-quiet btn" style={{ width: '100%', justifyContent: 'space-between', textAlign: 'left', whiteSpace: 'normal' }} onClick={() => setOpen(open === c.code ? null : c.code)} aria-expanded={isOpen}><span><b>{c.name}</b> <span className="mono small muted">{c.code}</span>{c.optional && profile === 'CDA' && <span className="chip" style={{ marginLeft: 8 }}>optional pathway</span>}{c.bonus && <span className="chip" style={{ marginLeft: 8 }}>bonus course</span>}</span><span className="small muted">{cc.exec + cc.viz + cc.sim + cc.concept}/{Object.values(cc).reduce((a, b) => a + b, 0)} supported</span></button><CoverageBar c={cc} />
        {isOpen && c.modules.map(m => { const mt = ts.filter(t => t.module === m); if (!mt.length) return null; return (<div key={m} style={{ marginTop: 10 }}><h3 className="eyebrow" style={{ margin: '6px 0 0' }}>{m}</h3>{mt.map(t => <div key={t.id} className="trow" data-status={statusOf(t)}><div>{t.topic}<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>{t.ex.map(e => BY_ID.get(e) && <OpenBtn key={e} spec={{ kind: 'example', id: e }}>▶ {BY_ID.get(e)!.title}</OpenBtn>)}{t.lab.map(l => LAB_BY_ID.get(l) && <Link key={l} className="btn" href={`/labs/${l}`}>◧ Lab: {LAB_BY_ID.get(l)!.title}</Link>)}</div></div><span className={`st s-${statusOf(t)}`}>{STATUS_LABEL[statusOf(t)]}</span>{t.note && <div className="note">{t.note}</div>}</div>)}</div>) })}</div>) })}
    <p className="small muted" style={{ marginTop: 24 }}>Topic names come from the DataMites 2026 brochures and are used only to organise teaching material. PyLens is not affiliated with or endorsed by DataMites. Sample datasets are synthetic.</p></div>)
}
