// Structure and cross-reference checks for src/content/domains.ts. The runtime truth of every package status is checked
// separately by tests/check_packages.mjs (it needs the Pyodide distribution); this file needs no runtime.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DOMAINS } from '../src/content/domains'
import { EXAMPLES } from '../src/lib/examples'
import { LAB_BY_ID } from '../src/labs/meta'

const IDS = ['data-analysis', 'numpy-scientific', 'statistics', 'machine-learning', 'artificial-intelligence', 'nlp', 'web-apis', 'automation-scripting', 'databases-data-engineering', 'testing-quality', 'algorithms-problem-solving', 'security-concepts', 'scientific-engineering']
const exampleIds = new Set(EXAMPLES.map(e => e.id))

test('the 13 domains exist, with exactly these ids, once each', () => {
  assert.deepEqual(DOMAINS.map(d => d.id).sort(), [...IDS].sort())
  assert.equal(new Set(DOMAINS.map(d => d.id)).size, DOMAINS.length)
})
test('every domain is fully described', () => {
  for (const d of DOMAINS) {
    assert.ok(d.title.trim() && d.summary.trim(), d.id)
    assert.ok(['ready', 'partial', 'planned'].includes(d.support), d.id)
    assert.ok(d.packages.length >= 4 && d.packages.length <= 10, `${d.id}: 4-10 packages, has ${d.packages.length}`)
    assert.ok(d.limits.trim().length > 40, `${d.id}: limits must say what cannot be done`)
    assert.ok(d.next.trim(), `${d.id}: next`)
    assert.doesNotMatch(d.next, /\b(20\d\d|Q[1-4]|next (week|month|quarter|year)|soon)\b/i, `${d.id}: next is a direction, not a date`)
    const names = d.packages.map(p => p.name); assert.equal(new Set(names).size, names.length, `${d.id}: duplicate package`)
    for (const p of d.packages) {
      assert.ok(['works', 'partial', 'unavailable'].includes(p.status), `${d.id}/${p.name}`)
      assert.ok(p.note.trim().length > 10, `${d.id}/${p.name}: note`)
      if (p.status !== 'works') assert.ok(p.note.length > 30, `${d.id}/${p.name}: limitation must be stated precisely`)
    }
  }
})
test('example and lab ids resolve', () => {
  for (const d of DOMAINS) {
    for (const id of d.examples) assert.ok(exampleIds.has(id), `${d.id}: unknown example "${id}"`)
    for (const id of d.labs) assert.ok(LAB_BY_ID.has(id), `${d.id}: unknown lab "${id}"`)
    assert.equal(new Set(d.examples).size, d.examples.length, `${d.id}: duplicate example`)
  }
})
test('a package has one status across domains', () => {
  const st = new Map<string, string>()
  for (const d of DOMAINS) for (const p of d.packages) {
    const m = p.import ?? p.name, prev = st.get(m)
    assert.ok(!prev || prev === p.status, `${m} is ${prev} and ${p.status}`)
    st.set(m, p.status)
  }
})
test('"ready" is earned: examples, working packages, and mostly working packages', () => {
  for (const d of DOMAINS.filter(x => x.support === 'ready')) {
    assert.ok(d.examples.length >= 1, `${d.id}: ready needs an example`)
    const works = d.packages.filter(p => p.status === 'works').length
    assert.ok(works >= 1, `${d.id}: ready needs a working package`)
    assert.ok(works / d.packages.length >= 0.6, `${d.id}: only ${works}/${d.packages.length} packages work`)
  }
})
test('"planned" means essentially nothing runs, and partial domains run something', () => {
  for (const d of DOMAINS) {
    const usable = d.packages.filter(p => p.status !== 'unavailable').length
    if (d.support === 'planned') assert.ok(usable <= 1, `${d.id}`)
    if (d.support === 'partial') assert.ok(usable >= 1 && d.examples.length >= 1, `${d.id}`)
  }
})
test('security-concepts stays defensive and says it is not a penetration-testing environment', () => {
  const d = DOMAINS.find(x => x.id === 'security-concepts')!
  assert.match(d.limits, /not a penetration-testing environment/i)
  for (const p of d.packages) assert.doesNotMatch(p.name, /scapy|nmap|metasploit|impacket|paramiko|pwntools/i)
})
test('no note implies network or server access works', () => {
  for (const d of DOMAINS) for (const p of d.packages.filter(x => x.status !== 'unavailable')) assert.doesNotMatch(p.note, /\b(download|fetch from|call a hosted)\b(?!.*(no|not|cannot|fail))/i, `${d.id}/${p.name}`)
})
