// Verifies the lab maths against NumPy / SciPy / statsmodels reference values (tests/reference.json).  Run: npm run test:js
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as S from '../src/lib/stats'
import * as M from '../src/lib/ml'
import * as N from '../src/lib/nlp'
const ref = JSON.parse(readFileSync(new URL('./reference.json', import.meta.url), 'utf8'))
const near = (a: number, b: number, tol = 1e-6, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} expected ${b}, got ${a}`)
const A = [4, 8, 6, 5, 3, 7, 8, 40], X = [1, 2, 3, 4, 5, 6], Y = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2]
test('descriptive statistics match NumPy', () => {
  near(S.mean(A), ref.mean); near(S.median(A), ref.median); near(S.sd(A), ref.sd); near(S.variance(A), ref.var); near(S.quantile(A, .25), ref.q1); near(S.quantile(A, .75), ref.q3)
  assert.deepEqual(S.fiveNumber(A).outliers, [40]); assert.deepEqual(S.modes([1, 2, 2, 3, 3]), [2, 3]); assert.deepEqual(S.modes([1, 2, 3]), [])
})
test('correlation, covariance and regression match NumPy', () => {
  near(S.corr(X, Y), ref.corr); near(S.cov(X, Y), ref.cov); const f = S.linfit(X, Y); near(f.b, ref.slope); near(f.a, ref.icpt)
  const w = M.polyfit(X, Y, 2); ref.poly3.forEach((c: number, i: number) => near(w[i], c, 1e-5, 'poly coef ' + i))
})
test('normal and t distributions match SciPy', () => {
  ;[-1.96, 0, 1, 2.5].forEach((v, i) => near(S.normCdf(v), ref.cdf[i], 2e-7)); ;[0.025, 0.5, 0.975, 0.999].forEach((v, i) => near(S.normInv(v), ref.inv[i], 1e-6))
  ;[-2, .5, 2.262].forEach((v, i) => near(S.tCdf(v, 9), ref.tcdf[i], 1e-6)); near(S.tInv(.975, 9), ref.tinv, 1e-6); near(S.binomPmf(5, 10, .5), ref.binom, 1e-9)
})
test('inference matches SciPy and statsmodels', () => {
  const C = [23, 25, 28, 30, 26, 27, 24, 29], B = [27, 30, 31, 33, 29, 32, 28, 34], w = S.welch(C, B)
  near(w.t, ref.welch.t, 1e-6); near(w.p, ref.welch.p, 1e-6); near(w.df, ref.welch.df, 1e-6)
  const ci = S.ciMean(C); near(ci.lo, ref.ci[0], 1e-6); near(ci.hi, ref.ci[1], 1e-6)
  const pz = S.propZ(120, 2000, 150, 2000); near(Math.abs(pz.z), Math.abs(ref.prop.z), 1e-6); near(pz.p, ref.prop.p, 1e-6)
  const b = S.bayes(.01, .95, .05); near(b.pe, .0590, 1e-4); near(b.post, 0.16101694915254236, 1e-9)
})
test('seeded randomness is reproducible', () => { assert.deepEqual([S.rng(5)(), S.rng(5)()], [S.rng(5)(), S.rng(5)()]); const r = S.rng(1); const g = Array.from({ length: 4000 }, () => S.gauss(r)); near(S.mean(g), 0, .06); near(S.sd(g), 1, .05) })
test('classification metrics', () => { const c = M.confusion([1, 1, 0, 0, 1], [1, 0, 0, 1, 1]); assert.deepEqual([c.tp, c.fp, c.fn, c.tn], [2, 1, 1, 1]); near(c.precision, 2 / 3); near(c.recall, 2 / 3); near(c.accuracy, .6) })
test('decision tree finds the obvious split; knn and logistic separate blobs', () => {
  const P = M.blobs(3, [{ x: 0, y: 0, n: 40, c: 0 }, { x: 5, y: 5, n: 40, c: 1 }]); const t = M.tree(P, 1)
  assert.equal(t.leaf, false); assert.ok(t.t! > 1.5 && t.t! < 3.5, 'threshold between the blobs: ' + t.t)
  assert.equal(M.predictTree(t, 0, 0), 0); assert.equal(M.predictTree(t, 5, 5), 1); assert.equal(M.knn(P, 5, 5, 5), 1)
  const lg = M.logistic(P); assert.ok(lg(5, 5) > .9 && lg(0, 0) < .1)
})
test('k-means converges on three separated blobs', () => {
  const P = M.blobs(2, [{ x: 0, y: 0, n: 30, c: 0 }, { x: 8, y: 0, n: 30, c: 0 }, { x: 4, y: 7, n: 30, c: 0 }]); const f = M.kmeans(P, 3, 4), last = f[f.length - 1]
  assert.ok(last.inertia < 3 * 30 * 2 * 0.8 ** 2 * 1.6, 'inertia ' + last.inertia); assert.ok(f.length >= 2 && f.length % 2 === 0)
  const sizes = [0, 1, 2].map(i => last.lab.filter(l => l === i).length).sort(); assert.deepEqual(sizes, [30, 30, 30])
})
test('neural network learns XOR-like data (loss falls)', () => {
  const P = [{ x: 0, y: 0, c: 0 }, { x: 0, y: 1, c: 1 }, { x: 1, y: 0, c: 1 }, { x: 1, y: 1, c: 0 }]; const n = M.initNet(4, 0); const l0 = M.trainStep(n, P, 1.5); let l = l0; for (let i = 0; i < 1500; i++) l = M.trainStep(n, P, 1.5)
  assert.ok(l < l0 / 4, `loss ${l0} -> ${l}`); assert.ok(M.forward(n, 0, 1).out > .5 && M.forward(n, 1, 1).out < .5)
})
test('convolution and IoU are exact', () => {
  const img = Array.from({ length: 6 }, () => [0, 0, 0, 1, 1, 1]); const out = M.conv2d(img, [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]]); assert.deepEqual(out[0], [0, 3, 3, 0].map(v => v * 1)); near(M.iou([0, 0, 4, 4], [2, 2, 6, 6]), 4 / 28)
})
test('TF-IDF retrieval ranks the refund document first', () => {
  const docs = ['customers can request a refund within 30 days', 'standard shipping takes 3 to 5 days', 'reset your password in settings'].map(N.content), t = N.tfidf(docs), q = t.vec(N.content('how do I get a refund')), s = docs.map(d => N.cosine(q, t.vec(d)))
  assert.equal(s.indexOf(Math.max(...s)), 0); near(N.softmax([1, 2, 3]).reduce((a, b) => a + b), 1)
})
