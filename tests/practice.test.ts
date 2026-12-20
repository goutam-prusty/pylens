// Integrity of the practice content (the runtime behaviour is checked by tests/run_practice.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import { EXERCISES, PROJECTS } from '../src/content/practice'

const TOPICS = ['fundamentals', 'types-operators', 'control-flow', 'functions', 'data-structures', 'modules-imports', 'oop', 'exceptions-debugging', 'advanced-language', 'files-serialization', 'testing', 'concurrency-performance', 'stdlib', 'internals', 'algorithms', 'data-analysis', 'statistics', 'machine-learning']
const KINDS = ['exercise', 'challenge', 'debug', 'review'], LEVELS = ['beginner', 'intermediate', 'advanced']

test('exercise ids are unique, prefixed and well formed', () => {
  const ids = EXERCISES.map(e => e.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const e of EXERCISES) {
    assert.match(e.id, /^ex-[a-z0-9]+(-[a-z0-9]+)*$/, e.id)
    assert.ok(KINDS.includes(e.kind), `${e.id} kind`); assert.ok(LEVELS.includes(e.level), `${e.id} level`)
    assert.ok(TOPICS.includes(e.topic), `${e.id} topic ${e.topic}`)
    assert.ok(e.title && e.prompt && e.explanation && e.check.includes('assert'), e.id)
    assert.ok(e.hints.length >= 2 && e.hints.every(h => h.trim()), `${e.id} hints`)
    assert.notEqual(e.solution.trim(), e.starter.trim(), `${e.id} solution equals starter`)
  }
})
test('exercises cover every kind, level and language topic', () => {
  for (const k of KINDS) assert.ok(EXERCISES.some(e => e.kind === k), k)
  for (const l of LEVELS) assert.ok(EXERCISES.some(e => e.level === l), l)
  for (const t of TOPICS) assert.ok(EXERCISES.some(e => e.topic === t), `no exercise for ${t}`)
})
test('inputs are given only to exercises that call input()', () => {
  for (const e of EXERCISES) if (e.inputs) assert.ok(e.solution.includes('input('), e.id)
  for (const e of EXERCISES) if (e.solution.includes('input(')) assert.ok(e.inputs?.length, `${e.id} needs inputs`)
})
test('projects are well formed', () => {
  const ids = PROJECTS.map(p => p.id)
  assert.equal(new Set(ids).size, ids.length); assert.ok(PROJECTS.length >= 4)
  for (const p of PROJECTS) {
    assert.match(p.id, /^proj-[a-z0-9]+(-[a-z0-9]+)*$/, p.id)
    assert.ok(TOPICS.includes(p.topic) && LEVELS.includes(p.level), p.id)
    const names = p.files.map(f => f.name)
    assert.equal(new Set(names).size, names.length, `${p.id} duplicate file names`)
    assert.ok(names.includes(p.main), `${p.id} main is not one of its files`)
    for (const n of names) assert.match(n, /^[A-Za-z0-9_]+\.py$/, `${p.id} file ${n} must be a flat .py name`)
    for (const d of p.data ?? []) assert.match(d, /^[A-Za-z0-9_]+\.(csv|json)$/, d)
    assert.ok(p.steps.length >= 3 && p.steps.length <= 5, `${p.id} steps`)
    assert.ok(p.summary && p.outcome && p.steps.every(s => s.title && s.text))
    const exIds = new Set(EXERCISES.map(e => e.id))
    for (const s of p.steps) if (s.exercise) assert.ok(exIds.has(s.exercise), s.exercise)
  }
})
