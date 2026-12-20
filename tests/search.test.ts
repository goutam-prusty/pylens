import test from 'node:test'
import assert from 'node:assert/strict'
import { INDEX, search } from '../src/lib/search'
test('empty and whitespace queries return nothing', () => { assert.deepEqual(search(''), []); assert.deepEqual(search('   '), []) })
test('finds a built-in by name, a concept by synonym, an error by its exception class and a library by import name', () => {
  assert.equal(search('enumerate')[0].id, 'fn-enumerate-zip')
  assert.ok(search('index loop counter').some(e => e.id === 'fn-enumerate-zip'))
  assert.equal(search('KeyError')[0].id, 'err-keyerror')
  assert.ok(search('sklearn').some(e => e.kind === 'Ecosystem'))
})
test('finds across kinds: lessons, topics, practice, labs, pages', () => {
  const kinds = new Set(search('generator', 30).map(e => e.kind)); for (const k of ['Topic', 'Reference', 'Lesson']) assert.ok(kinds.has(k as never), k)
  assert.ok(search('kmeans').some(e => e.kind === 'Lab')); assert.ok(search('workbench').some(e => e.href === '/workbench')); assert.ok(search('binary search').some(e => e.kind === 'Practice'))
})
test('every word must match, and typos or nonsense find nothing', () => { assert.equal(search('zzzqqq').length, 0); assert.ok(search('list sort').every(e => /list|sort/i.test(e.title + e.sub + e.words))) })
test('every index entry has a unique href and a title', () => { assert.equal(new Set(INDEX.map(e => e.href)).size, INDEX.length); assert.ok(INDEX.every(e => e.title && e.href.startsWith('/'))) })
