/** One search index over everything in the product. Pure functions; no React. */
import { TOPICS } from '@/content/topics'
import { REFERENCE } from '@/content/reference'
import { EXERCISES, PROJECTS } from '@/content/practice'
import { DOMAINS } from '@/content/domains'
import { EXAMPLES } from './examples'
import { META } from '@/labs/meta'

export type Kind = 'Topic' | 'Reference' | 'Lesson' | 'Practice' | 'Ecosystem' | 'Lab' | 'Page'
export interface Entry { kind: Kind; id: string; title: string; sub: string; href: string; words: string }
const clip = (s: string, n = 110) => { s = s.replace(/`/g, ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s }

export const PAGES: Entry[] = [
  ['Learn', '/learn', 'Topics and learning paths', 'curriculum course lessons paths start beginner'], ['Workbench', '/workbench', 'Write, run and step through Python', 'editor ide playground run debug code'],
  ['Reference', '/reference', 'Concepts, built-ins, standard library, patterns, errors', 'docs lookup cheat sheet'], ['Practice', '/practice', 'Exercises, debugging tasks and guided projects', 'exercises challenges projects'],
  ['Ecosystem', '/ecosystem', 'Data, ML, web, automation: what runs in the browser', 'libraries packages numpy pandas compatibility'], ['Examples', '/examples', 'Every runnable example', 'library samples programs'],
  ['Labs', '/labs', 'Interactive statistics and machine-learning labs', 'interactive visualisations'], ['Saved work', '/projects', 'Projects saved in this browser', 'projects saved files'],
  ['Syllabus coverage', '/learn/coverage', 'How course syllabi map to PyLens', 'curriculum coverage syllabus datamites'], ['About, accessibility and browsers', '/about', 'Capabilities, limitations, browser support', 'help accessibility compatibility keyboard shortcuts'],
].map(([title, href, sub, words]) => ({ kind: 'Page' as const, id: href, title, sub, href, words }))

export const INDEX: Entry[] = [
  ...PAGES,
  ...TOPICS.map(t => ({ kind: 'Topic' as const, id: t.id, title: t.title, sub: clip(t.summary), href: `/learn/${t.id}`, words: t.group })),
  ...REFERENCE.map(r => ({ kind: 'Reference' as const, id: r.id, title: r.title, sub: `${r.kind}: ${clip(r.summary, 90)}`, href: `/reference/${r.id}`, words: [r.kind, ...(r.keywords ?? [])].join(' ') })),
  ...EXAMPLES.map(e => ({ kind: 'Lesson' as const, id: e.id, title: e.title, sub: clip(e.desc), href: `/examples/${e.id}`, words: [e.level, e.focus, ...e.concepts].join(' ') })),
  ...EXERCISES.map(e => ({ kind: 'Practice' as const, id: e.id, title: e.title, sub: `${e.kind}, ${e.level}: ${clip(e.prompt, 80)}`, href: `/practice/${e.id}`, words: e.kind })),
  ...PROJECTS.map(p => ({ kind: 'Practice' as const, id: p.id, title: p.title, sub: `guided project, ${p.level}: ${clip(p.summary, 80)}`, href: `/practice/${p.id}`, words: 'project multi-file' })),
  ...DOMAINS.map(d => ({ kind: 'Ecosystem' as const, id: d.id, title: d.title, sub: clip(d.summary), href: `/ecosystem/${d.id}`, words: d.packages.map(p => p.name + ' ' + (p.import ?? '')).join(' ') })),
  ...META.map(l => ({ kind: 'Lab' as const, id: l.id, title: l.title, sub: clip(l.simple), href: `/labs/${l.id}`, words: l.group })),
]

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const tokens = (q: string) => norm(q).split(/[^a-z0-9_.+#]+/).filter(Boolean)
/** Every query word must match somewhere; titles weigh most. Empty query returns []. */
export function search(q: string, limit = 12, index: Entry[] = INDEX): Entry[] {
  const ts = tokens(q); if (!ts.length) return []
  const scored: [number, Entry][] = []
  for (const e of index) {
    const title = norm(e.title), sub = norm(e.sub), words = norm(e.words), id = norm(e.id); let total = 0, ok = true
    for (const t of ts) {
      const re = new RegExp('(^|[^a-z0-9])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      const s = title === t || id === t ? 100 : title.startsWith(t) ? 60 : re.test(title) ? 40 : title.includes(t) ? 25 : re.test(words) ? 18 : words.includes(t) ? 10 : re.test(sub) ? 8 : sub.includes(t) ? 3 : 0
      if (!s) { ok = false; break } total += s
    }
    if (ok) scored.push([total - (e.kind === 'Lesson' ? 1 : 0) - title.length / 200, e])
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1])
}
