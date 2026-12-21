import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isShortcut } from '../src/lib/keys'
const target = (owner: string) => ({ closest: (sel: string) => (sel.split(',').map(s => s.trim()).some(s => s === owner) ? {} : null) })
const press = (key: string, owner: string) => isShortcut({ key, ctrlKey: false, metaKey: false, altKey: false, target: target(owner) as never })
test('arrow keys belong to tab lists, menus, radio groups and listboxes, not to stepping', () => {
  for (const o of ['[role=tablist]', '[role=menu]', '[role=radiogroup]', '[role=listbox]', '.monaco-editor']) assert.equal(press('ArrowRight', o), false, o)
})
test('arrow keys still step when focus is on the page background', () => assert.equal(press('ArrowRight', 'none'), true))
