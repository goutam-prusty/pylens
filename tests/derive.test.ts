// Path logic on REAL tracer output (tests/fixtures.json, produced by CPython). Run: npm run test:js
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { indexGraph } from '../src/lib/graph'
import { derive } from '../src/lib/derive'
import { explainStep } from '../src/lib/explain'
import type { Graph, Step } from '../src/lib/types'
const F = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'))
const load = (k: string) => { const f = F[k], gi = indexGraph(f.graph as Graph), steps = f.steps as Step[]; return { gi, steps, d: derive(steps, gi), res: f.res, N: (id: string) => gi.node.get(id)! } }
const ex = (k: string, i: number, level: 'beginner' | 'student' | 'teacher' = 'beginner') => { const { gi, steps, d, res } = load(k); return explainStep({ steps, info: d.info, gi, i, level, out: res.out, ins: res.ins }) }

test('for loop: round numbers are per-step snapshots and the exit reports the real count', () => {
  const { d, N, steps } = load('for'), body = d.info.map((x, i) => ({ x, i })).filter(({ x }) => N(x.node).line === 3)
  assert.deepEqual(body.map(({ x }) => x.loops[0].n), [1, 2, 3, 4], 'rounds seen at the body step')
  const hdr = d.info.filter(x => N(x.node).kind === 'for').map(x => x.self!.n); assert.deepEqual(hdr, [0, 1, 2, 3, 4], 'header visits see rounds completed so far')
  const exit = d.info.find(x => x.trans === 'loop-exit')!; assert.equal(exit.exitN, 4); assert.equal(exit.how, 'done')
  assert.deepEqual(body.map(({ x }) => x.trans), ['loop-enter', 'loop-repeat', 'loop-repeat', 'loop-repeat']); assert.equal(steps.at(-1)!.event, 'return')
})
test('for loop explanations: "Round 3" appears only on the third round; exit says 4 rounds', () => {
  const { d, N } = load('for'), idx = d.info.map((x, i) => i).filter(i => N(d.info[i].node).line === 3)
  const texts = idx.map(i => ex('for', i).happened.join(' ')); assert.ok(/Round 2/.test(texts[1]) && /Round 3/.test(texts[2]) && /Round 4/.test(texts[3]) && !/Round 3/.test(texts[1]))
  const exitI = d.info.findIndex(x => x.trans === 'loop-exit'); assert.match(ex('for', exitI).happened.join(' '), /after 4 rounds/)
})
test('if/else: branch, chosen edge, not-taken edge and skipped lines', () => {
  const { d, N, gi } = load('if'), i = d.info.findIndex(x => x.trans === 'branch'), b = d.info[i]
  assert.equal(b.branch, 'true'); assert.equal(N(b.node).line, 4); assert.equal(N(b.decision!).line, 3); assert.deepEqual(b.skipped!.lines, [[6, 6]], 'else body skipped')
  assert.equal(gi.g.edges.find(e => e.id === b.edges[0])!.kind, 'true'); assert.equal(b.notTaken.length, 1); assert.equal(gi.g.edges.find(e => e.id === b.notTaken[0])!.kind, 'false')
  assert.match(ex('if', i).happened[0], /was True.*True path.*skipped line 6/); assert.match(ex('if', i, 'student').happened[0], /evaluated to True/)
})
test('while + break: loop exits via break with the real round count', () => {
  const { d } = load('while_break'), x = d.info.find(i => i.how === 'break')!; assert.ok(x, 'break exit found'); assert.equal(x.trans, 'loop-exit'); assert.equal(x.exitN, 2)
})
test('recursion: distinct frames, call and return links to the caller, depth', () => {
  const { d, steps, N } = load('recursion'), calls = d.info.filter(x => x.trans === 'call'), rets = d.info.filter(x => x.trans === 'return')
  assert.equal(calls.length, 3); assert.equal(rets.length, 3); assert.equal(Math.max(...d.info.map(x => x.depth)), 4)
  assert.equal(new Set(steps.flatMap(s => s.stack.map(f => f.fid))).size, 4, 'module + 3 distinct fact frames')
  assert.ok(calls.every(c => c.callerNode && c.edges[0].startsWith('c:'))); assert.ok(rets.every(r => r.returnTo && r.edges.some(e => e.startsWith('r:'))))
  assert.equal(N(rets[0].node).kind, 'funcend'); assert.equal(calls[0].depth, 2); assert.equal(calls[2].depth, 4)
})
test('exception caught by except: caught transition + virtual error edge to the handler', () => {
  const { d, N, gi } = load('caught'), i = d.info.findIndex(x => x.trans === 'caught'); assert.ok(i > 0); assert.equal(N(d.info[i].node).kind, 'except'); assert.equal(d.excSteps.length, 1)
  assert.ok(d.info[i].edges.some(e => gi.g.edges.some(g => g.id === e && g.kind === 'exc') || d.vedges.get(e)?.kind === 'exc')); assert.match(ex('caught', i).happened[0], /matching except block/)
})
test('variable changes: new, changed (old → new) and aliasing/mutation are described plainly', () => {
  const { d } = load('alias'), n = d.info.length, all = Array.from({ length: n }, (_, i) => ex('alias', i).happened.join(' '))
  assert.ok(all.some(t => /created a variable named `x` and stored the number 5/.test(t)), 'creation of a number'); assert.ok(all.some(t => /built a new list.*name `a`/.test(t)), 'creation of an object'); assert.ok(all.some(t => /`b` now points to the same list as `a`/.test(t)), 'alias')
  assert.ok(all.some(t => /changed in place.*`a` and `b`/.test(t)), 'mutation seen by both names'); assert.ok(all.some(t => /`x` used to hold 5. Now it holds 6/.test(t)), 'reassignment')
})
