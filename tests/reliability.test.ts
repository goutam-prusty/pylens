// Regression tests for the reliability initiative: generator and sys.exit explanations, editor hover wording.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EventEmitter } from 'node:events'
import { indexGraph } from '../src/lib/graph'
import { derive } from '../src/lib/derive'
import { explainStep } from '../src/lib/explain'
import { lintMessage, lintText } from '../src/lib/errors'
import { checkAB } from '../src/lib/abtest'
import { propZ } from '../src/lib/stats'
import type { Graph, Level, Step } from '../src/lib/types'

const F = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'))
const load = (k: string) => { const f = F[k], gi = indexGraph(f.graph as Graph), steps = f.steps as Step[], d = derive(steps, gi); return { gi, steps, d, res: f.res,
  ex: (i: number, level: Level = 'beginner') => explainStep({ steps, info: d.info, gi, i, level, out: f.res.out, ins: f.res.ins }) } }
const at = (steps: Step[], event: string, nth = 0) => steps.map((s, i) => [s, i] as const).filter(([s]) => s.event === event)[nth][1]

test('generator: yield, resume and completion are explained as different things, at every level', () => {
  for (const level of ['beginner', 'student', 'teacher'] as const) {
    const { steps, ex } = load('generator')
    const start = ex(at(steps, 'call'), level), y = ex(at(steps, 'yield'), level), r = ex(at(steps, 'resume'), level), end = ex(steps.findIndex(s => s.event === 'return' && s.gen), level)
    assert.match(start.happened.join(' '), /first/i)
    assert.match(y.happened.join(' '), /yield|hands out/i); assert.match(y.happened.join(' '), /pause|suspended/i); assert.doesNotMatch(y.happened.join(' '), /has finished|was popped|hands back/)
    assert.match(r.happened.join(' '), /carries on|resumes/i); assert.doesNotMatch(r.happened.join(' '), /new frame|entered/i)
    assert.match(end.happened.join(' '), /finished|exhausted/i)
    for (const e of [start, y, r, end]) assert.ok(e.concepts.includes('generator'))
  }
})
test('generator: one frame, loop rounds keep counting across pauses, resume follows the yield', () => {
  const { steps, d, gi } = load('generator'), inGen = d.info.filter((_, i) => steps[i].gen)
  assert.equal(new Set(inGen.map(x => x.fid)).size, 1)
  assert.deepEqual(d.info.filter(x => x.trans === 'resume').map(x => gi.node.get(x.node)!.line), [4, 4])
  assert.deepEqual(d.info.filter((x, i) => steps[i].line === 4 && steps[i].event === 'line').map(x => x.loops[0].n), [1, 2])
  assert.deepEqual([...d.vedges.values()].map(v => v.label).filter(Boolean).sort(), ['resume', 'yield'])
  assert.equal(d.info.filter(x => x.trans === 'jump').length, 0)
})
test('sys.exit(0): a normal ending, not an error', () => {
  const { steps, d, res, ex } = load('exit'), i = at(steps, 'exit')
  assert.equal(res.error, null); assert.equal(d.info[i].trans, 'exit'); assert.deepEqual(d.excSteps, []); assert.equal(i, steps.length - 1)
  const e = ex(i); assert.match(e.happened.join(' '), /normal, successful exit/); assert.doesNotMatch(e.happened.join(' '), /went wrong/); assert.equal(e.now, 'The program ends here.')
})
test('sys.exit(0) inside try/finally: the finally block is not described as having caught it', () => {
  const { steps, d } = load('exit_finally'); assert.ok(at(steps, 'exit') < steps.length - 1)
  assert.equal(d.info.filter(x => x.trans === 'caught').length, 0)
})
test('editor hover: every warning code the analyzer can emit has learner wording, and no code is shown', () => {
  const tracer = readFileSync(new URL('../public/tracer.py', import.meta.url), 'utf8')
  const lintSource = tracer.slice(tracer.indexOf('def lint('), tracer.indexOf('def syntax_info('))
  const codes = [...new Set([...lintSource.matchAll(/\badd\([^\n]*?, '([a-z-]+)'/g)].map(m => m[1]))]
  assert.ok(codes.length >= 12, 'found the codes: ' + codes)
  const data = { attr: 'upper', name: 'x', num: '1', a: 'a', b: 'b', after: 'return' }
  for (const code of [...codes, 'some-future-code']) {
    const l = { line: 1, end: 1, code, data }, msg = lintMessage(l)
    assert.ok(msg.startsWith('Possible mistake: ')); assert.ok(!msg.includes(code), msg); assert.doesNotMatch(msg, /undefined/)
    if (code !== 'some-future-code') assert.notEqual(lintText(l).title, 'Check this line', code + ' has no wording of its own')
  }
})

const ab = (a: readonly string[]) => checkAB({ xa: a[0], na: a[1], xb: a[2], nb: a[3] })
test('A/B lab: impossible counts are rejected with a reason, and nothing is calculated', () => {
  for (const [args, reason] of [
    [['3000', '2000', '150', '2000'], /Group A has more conversions \(3000\) than visitors \(2000\)/], [['1', '10', '11', '10'], /Group B has more conversions/],
    [['0', '0', '150', '2000'], /Group A has no visitors/], [['120', '2000', '0', '0'], /Group B has no visitors/],
    [['-1', '10', '1', '10'], /A conversions cannot be negative/], [['1', '-10', '1', '10'], /A visitors cannot be negative/],
    [['1.5', '10', '1', '10'], /whole number/], [['1', '10', '1', '10.5'], /B visitors must be a whole number/],
    [['', '10', '1', '10'], /A conversions: enter a number/], [['1', '1e400', '1', '10'], /enter a number/], [['1', '2000000000', '1', '10'], /too large/],
  ] as const) {
    const r = ab(args); assert.equal(r.ok, false, args.join()); assert.ok(!r.ok && r.problems.some(p => reason.test(p)), args.join() + ' → ' + JSON.stringify(r))
  }
  const all = ab(['5', '0', '-2', '3']); assert.ok(!all.ok && all.problems.length === 2, 'every problem is listed')
})
test('A/B lab: possible counts the z-test cannot judge get rates but no verdict', () => {
  for (const [args, why] of [[['0', '100', '0', '100'], /Nobody converted/], [['100', '100', '50', '50'], /Everybody converted/], [['0', '1', '1', '1'], /Too little data/], [['1', '1000', '2', '1000'], /Too little data/], [['999', '1000', '998', '1000'], /Too little data/]] as const) {
    const r = ab(args); assert.ok(r.ok && why.test(r.noTest ?? ''), args.join() + ' → ' + JSON.stringify(r))
  }
})
test('A/B lab: valid data, including boundaries, is tested', () => {
  for (const args of [['120', '2000', '150', '2000'], ['0', '100', '20', '100'], ['100', '100', '50', '100'], ['5', '10', '5', '10'], ['5', '1000', '5', '1000'], ['50', '100', '5000', '10000'], ['1e2', '2e3', '150', '2000']] as const) {
    const r = ab(args); assert.ok(r.ok && r.noTest === null, args.join() + ' → ' + JSON.stringify(r))
    if (r.ok) assert.ok(Number.isFinite(propZ(r.xa, r.na, r.xb, r.nb).p))
  }
})

test('sys.exit(0) that an except block does not match is not described as caught', () => {
  for (const k of ['exit_except_exception', 'exit_except_other']) {
    const { steps, d, ex } = load(k)
    assert.equal(d.info.filter(x => x.trans === 'caught').length, 0, k + ': nothing was caught')
    assert.ok(!d.info.some(x => x.exitCaught)); assert.doesNotMatch(ex(at(steps, 'exit')).happened.join(' '), /keeps going/)
  }
})
test('sys.exit(0) that except SystemExit handles is not called a program exit', () => {
  for (const k of ['exit_caught', 'exit_caught_bare', 'exit_caught_base']) {
    const { steps, d, ex } = load(k), i = at(steps, 'exit')
    assert.ok(d.info[i].exitCaught, k); assert.ok(d.info.some(x => x.trans === 'caught'), k)
    const e = ex(i); assert.match(e.happened.join(' '), /keeps going/); assert.doesNotMatch(e.happened.join(' '), /normal, successful exit/); assert.doesNotMatch(e.now, /program ends/)
  }
})
test('generator closed or thrown into: explained as that, never as "another value was asked for"', () => {
  for (const [k, re] of [['gen_close', /being closed/], ['gen_throw', /exception is being thrown into/]] as const) {
    const { steps, ex } = load(k), r = ex(at(steps, 'resume')).happened.join(' ')
    assert.match(r, re); assert.doesNotMatch(r, /another value was asked for/)
  }
  const { steps, ex } = load('gen_close'); assert.match(ex(steps.findIndex(s => s.event === 'return' && s.gen)).happened.join(' '), /was closed before/)
})
test('an exception leaving a generator through finally is not described as exhaustion', () => {
  const { steps, ex } = load('gen_finally_exc')
  assert.ok(!steps.some(s => s.event === 'return' && s.gen))
  const all = steps.map((_, i) => ex(i)); const text = all.map(e => e.happened.join(' ') + ' ' + e.now).join(' ')
  assert.doesNotMatch(text, /exhausted|no more values|StopIteration/)
})
test('a failure on the yield line after next()/send() is an ordinary resume, not a throw', () => {
  const { steps, ex } = load('gen_send_fails'), r = steps.findIndex(s => s.event === 'resume')
  assert.equal(steps[r].via, undefined); assert.doesNotMatch(ex(r).happened.join(' '), /thrown into/)
})
test('after a throw resumes a generator, the text does not claim it finishes or that the yield is about to run', () => {
  const { steps, ex } = load('gen_throw_recovers'), r = at(steps, 'resume')
  assert.doesNotMatch(ex(r).now, /finishes/); assert.match(ex(r).now, /handles it, it carries on/)
  const e = steps.findIndex(s => s.event === 'exception'); assert.ok(e > r)
  assert.doesNotMatch(ex(e).now, /yield hands a value/)
})
test('generator creation note appears only where the generator is just created', () => {
  const { gi } = load('gen_calls'), notes = [...gi.node.values()].filter(n => n.feats.includes('gencall')).map(n => n.line)
  assert.deepEqual(notes, [3])
})

test('Monaco asset recorder: a page closing mid-read is not an unhandled rejection, but the checking test still fails', async () => {
  const { recordMonaco } = await import('./monaco_asset.mjs')
  const page = new EventEmitter()
  const unhandled: unknown[] = [], onUnhandled = (e: unknown) => unhandled.push(e)
  process.on('unhandledRejection', onUnhandled)
  try {
    const done = recordMonaco(page)
    page.emit('response', { url: () => 'https://x/monaco-editor@0.58.0/min/vs/a.js', status: () => 200, body: () => Promise.reject(new Error('Target page, context or browser has been closed')) })
    await new Promise(r => setTimeout(r, 50))              // nobody awaits `done` yet: this used to crash the browser suite
    assert.deepEqual(unhandled, [])
    await assert.rejects(done(), /has been closed/)         // whoever does await the result still sees the failure
  } finally { process.off('unhandledRejection', onUnhandled) }
})
