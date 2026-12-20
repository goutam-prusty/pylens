// Integrity of the learning map: every link from a topic or path must resolve, so nothing in the UI can lead nowhere.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TOPICS, PATHS, TOPIC_BY_ID } from '../src/content/topics'
import { REFERENCE } from '../src/content/reference'
import { EXERCISES, PROJECTS } from '../src/content/practice'
import { BY_ID } from '../src/lib/examples'
import { DOMAINS } from '../src/content/domains'

const REF = new Set(REFERENCE.map(r => r.id)), PRACTICE = new Set([...EXERCISES, ...PROJECTS].map(p => p.id))
test('topic ids are unique and every topic has lessons', () => { assert.equal(new Set(TOPICS.map(t => t.id)).size, TOPICS.length); for (const t of TOPICS) assert.ok(t.lessons.length > 0, t.id) })
test('every topic link resolves', () => { for (const t of TOPICS) { for (const l of t.lessons) assert.ok(BY_ID.has(l.example), `${t.id} lesson ${l.example}`); for (const r of t.reference) assert.ok(REF.has(r), `${t.id} reference ${r}`); for (const p of t.practice) assert.ok(PRACTICE.has(p), `${t.id} practice ${p}`) } })
test('exercises and projects belong to a real topic, and are listed by it', () => {
  for (const p of [...EXERCISES, ...PROJECTS]) assert.ok(TOPIC_BY_ID.has(p.topic), `${p.id} topic ${p.topic}`)
  for (const p of [...EXERCISES, ...PROJECTS]) assert.ok(TOPIC_BY_ID.get(p.topic)!.practice.includes(p.id), `${p.id} is not listed by topic ${p.topic}`)
})
test('every example is reachable from a topic or an ecosystem domain (nothing teachable is orphaned)', () => {
  const used = new Set([...TOPICS.flatMap(t => t.lessons.map(l => l.example)), ...DOMAINS.flatMap(d => d.examples)])
  const orphans = [...BY_ID.keys()].filter(id => !used.has(id)); assert.deepEqual(orphans, [])
})
test('paths reference real topics, once each', () => { for (const p of PATHS) { assert.ok(p.steps.length >= 3); for (const s of p.steps) assert.ok(TOPIC_BY_ID.has(s.topic), `${p.id}: ${s.topic}`); assert.equal(new Set(p.steps.map(s => s.topic)).size, p.steps.length, p.id) } })
test('domain reference and practice links resolve', () => { for (const d of DOMAINS) { for (const r of d.reference) assert.ok(REF.has(r), `${d.id} reference ${r}`); for (const p of d.practice) assert.ok(PRACTICE.has(p), `${d.id} practice ${p}`) } })
