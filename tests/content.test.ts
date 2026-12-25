// Reference integrity: ids, cross references and the shape of error entries. Snippets are executed by tests/run_content.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { REFERENCE } from '../src/content/reference'
import { EXAMPLES } from '../src/lib/examples'

const ids = new Set(REFERENCE.map(e => e.id)), exampleIds = new Set(EXAMPLES.map(e => e.id))

test('reference ids are unique and url-safe', () => {
  assert.equal(ids.size, REFERENCE.length, 'duplicate reference id')
  for (const e of REFERENCE) assert.match(e.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, e.id)
})
test('reference ids follow the kind prefixes', () => {
  const prefix: Record<string, string> = { error: 'err-', builtin: 'fn-', stdlib: 'lib-', pattern: 'pat-' }
  for (const e of REFERENCE) if (prefix[e.kind]) assert.ok(e.id.startsWith(prefix[e.kind]), `${e.id} should start with ${prefix[e.kind]}`)
})
test('every related and example reference resolves, and no entry relates to itself', () => {
  for (const e of REFERENCE) {
    for (const r of e.related ?? []) { assert.ok(ids.has(r), `${e.id}: related "${r}" does not exist`); assert.notEqual(r, e.id, `${e.id} relates to itself`) }
    assert.equal(new Set(e.related ?? []).size, (e.related ?? []).length, `${e.id}: duplicate related`)
    if (e.example) assert.ok(exampleIds.has(e.example), `${e.id}: example "${e.example}" does not exist`)
  }
})
test('summaries and titles are non-empty; snippets are short', () => {
  for (const e of REFERENCE) {
    assert.ok(e.title.trim() && e.summary.trim(), e.id)
    if (e.snippet) assert.ok(e.snippet.split('\n').length <= 20, `${e.id}: snippet too long`)
  }
})
test('error entries have a broken snippet, expectError, a fixed program and causes', () => {
  const errors = REFERENCE.filter(e => e.kind === 'error')
  assert.ok(errors.length >= 15)
  for (const e of errors) {
    assert.ok(e.snippet && e.expectError && e.fixed, `${e.id}: needs snippet, expectError and fixed`)
    assert.match(e.expectError!, /^[A-Z][A-Za-z]*(Error|Iteration)$/, e.id)
    assert.ok((e.causes?.length ?? 0) >= 2, `${e.id}: needs causes`)
    assert.notEqual(e.snippet, e.fixed, `${e.id}: fixed equals snippet`)
  }
})
test('non-error entries do not carry expectError', () => {
  for (const e of REFERENCE.filter(e => e.kind !== 'error')) assert.equal(e.expectError, undefined, e.id)
})
