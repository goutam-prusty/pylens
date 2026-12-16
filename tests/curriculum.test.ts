// Keeps the coverage matrix honest. Run: npm run test:js
import test from 'node:test'
import assert from 'node:assert/strict'
import { TOPICS, COURSES, statusOf, forProgram } from '../src/lib/curriculum'
import { BY_ID, EXAMPLES } from '../src/lib/examples'
import { META } from '../src/labs/meta'
const labs = new Set(META.map(l => l.id))
test('course structure matches the three brochures', () => {
  const n = (p: 'CDA' | 'CDS' | 'AIE') => COURSES.filter(c => c.programs.includes(p) && !c.bonus)
  assert.equal(n('CDS').length, 10, 'CDS lists 10 courses'); assert.equal(n('AIE').length, 14, 'AIE lists 14 courses'); assert.equal(n('CDA').filter(c => !c.optional).length, 9, 'CDA has 9 mandatory courses'); assert.equal(n('CDA').filter(c => c.optional).length, 1, 'plus optional Python Foundation')
  assert.deepEqual(COURSES.filter(c => c.programs.length === 3 && !c.bonus).map(c => c.code).sort(), ['CDM-BDF-117', 'CDM-BIA-119', 'CDM-DBM-120', 'CDM-GIT-115', 'CDM-PYF-110', 'CDM-STA-139'])
  assert.ok(TOPICS.length > 300)
})
test('every referenced example and lab exists; ids are unique', () => {
  assert.equal(new Set(TOPICS.map(t => t.id)).size, TOPICS.length); assert.equal(new Set(EXAMPLES.map(e => e.id)).size, EXAMPLES.length)
  for (const t of TOPICS) { for (const e of t.ex) assert.ok(BY_ID.has(e), `${t.id}: unknown example ${e}`); for (const l of t.lab) assert.ok(labs.has(l), `${t.id}: unknown lab ${l}`) }
})
test('statuses are never overstated', () => {
  for (const t of TOPICS) { const s = statusOf(t)
    if (t.how.includes('e')) assert.ok(t.ex.length > 0, `${t.id} claims execution without an example`)
    if (t.how.includes('t')) assert.ok(t.ex.length > 0, `${t.id} claims tracing without an example`)
    if (t.how.includes('v')) assert.ok(t.ex.length + t.lab.length > 0, `${t.id} claims visualization without example or lab`)
    if (t.how.includes('s')) assert.ok(t.ex.length + t.lab.length > 0, `${t.id} claims simulation without example or lab`)
    if (s === 'none') assert.ok(t.ex.length === 0 && t.lab.length === 0, `${t.id} is "not supported" but links something`)
    if (/not available|not covered|no |only/i.test(t.note) === false && ['sim'].includes(s)) assert.ok(t.note.length > 0, `${t.id}: simulation must say what is simulated`) }
})
test('topics that depend on unavailable tools are NOT marked as executed', () => {
  const find = (re: RegExp) => TOPICS.filter(t => re.test(t.topic))
  for (const re of [/PyTorch|Tensors, automatic differentiation/, /PySpark/, /Git concepts/, /GitHub Actions/, /YOLO/, /LangGraph/, /DAX/, /Power BI as the primary/, /OCR/]) for (const t of find(re)) assert.equal(statusOf(t), 'none', `${t.topic} must be Not yet supported`)
  for (const t of find(/FastAPI/)) assert.notEqual(statusOf(t), 'exec', `${t.topic}: FastAPI cannot run here`)
  for (const t of find(/MongoDB documents, collections/)) assert.equal(statusOf(t), 'sim')
  assert.ok(forProgram('CDA').length > forProgram('CDS').length)
})
test('every example is documented', () => { for (const e of EXAMPLES) { assert.ok(e.title && e.desc.length > 20 && e.concepts.length > 0 && e.code.trim().length > 20, e.id); if (e.expectError) assert.ok(e.level) } })
