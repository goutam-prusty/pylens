import test from 'node:test'
import assert from 'node:assert/strict'
import { demoName } from '../src/lib/filename'
import { EXAMPLES } from '../src/lib/examples'
import { REFERENCE } from '../src/content/reference'

test('demo names are readable and never shadow a standard-library module', () => {
  assert.equal(demoName('pat-enumerate-not-range-len'), 'enumerate_not_range_len_demo.py')
  assert.equal(demoName('py-if'), 'if_demo.py')
  assert.equal(demoName('x'), 'x_demo.py')
  for (const id of [...EXAMPLES.map(e => e.id), ...REFERENCE.map(r => r.id)]) {
    const n = demoName(id); assert.match(n, /^[A-Za-z0-9_]+_demo\.py$/, id); assert.ok(!/^pat_|^py_/.test(n), id)
  }
})
