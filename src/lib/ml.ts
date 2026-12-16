import { mean, rng, gauss, sd } from './stats'
/* Small, readable machine-learning algorithms used by the interactive labs (not production implementations). */
export type Pt = { x: number; y: number; c: number }
/** polynomial least squares via normal equations (Gaussian elimination) */
export function polyfit(x: number[], y: number[], deg: number): number[] {
  const n = deg + 1, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => x.reduce((s, v) => s + v ** (i + j), 0) + (i === j ? 1e-9 : 0))), b = Array.from({ length: n }, (_, i) => x.reduce((s, v, k) => s + y[k] * v ** i, 0))
  for (let i = 0; i < n; i++) { let m = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]]
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i] } }
  const w = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * w[c]; w[i] = s / A[i][i] } return w }
export const polyval = (w: number[], x: number) => w.reduce((s, c, i) => s + c * x ** i, 0)
export const mae = (y: number[], p: number[]) => mean(y.map((v, i) => Math.abs(v - p[i])))
export const rmse = (y: number[], p: number[]) => Math.sqrt(mean(y.map((v, i) => (v - p[i]) ** 2)))
/* classification */
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z))
export function logistic(P: Pt[], iters = 600, lr = 0.5) { const mx = mean(P.map(p => p.x)), sx = sd(P.map(p => p.x)), my = mean(P.map(p => p.y)), sy = sd(P.map(p => p.y)); let w0 = 0, w1 = 0, w2 = 0
  for (let k = 0; k < iters; k++) { let g0 = 0, g1 = 0, g2 = 0; for (const p of P) { const a = (p.x - mx) / sx, b = (p.y - my) / sy, e = sigmoid(w0 + w1 * a + w2 * b) - p.c; g0 += e; g1 += e * a; g2 += e * b } w0 -= lr * g0 / P.length; w1 -= lr * g1 / P.length; w2 -= lr * g2 / P.length }
  return (x: number, y: number) => sigmoid(w0 + w1 * (x - mx) / sx + w2 * (y - my) / sy) }
export function confusion(y: number[], pred: number[]) { let tp = 0, fp = 0, fn = 0, tn = 0; y.forEach((v, i) => { if (v && pred[i]) tp++; else if (!v && pred[i]) fp++; else if (v && !pred[i]) fn++; else tn++ })
  const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0; return { tp, fp, fn, tn, precision, recall, f1: precision + recall ? 2 * precision * recall / (precision + recall) : 0, accuracy: (tp + tn) / y.length } }
/* k-means (seeded k-means++-style start, records every assign/update step) */
export function kmeans(P: { x: number; y: number }[], k: number, seed = 1, maxIter = 12) {
  const r = rng(seed), cents = [P[Math.floor(r() * P.length)]].map(p => ({ x: p.x, y: p.y }))
  while (cents.length < k) { const d = P.map(p => Math.min(...cents.map(c => (p.x - c.x) ** 2 + (p.y - c.y) ** 2))), tot = d.reduce((a, b) => a + b, 0); let t = r() * tot, i = 0; while (i < P.length - 1 && (t -= d[i]) > 0) i++; cents.push({ x: P[i].x, y: P[i].y }) }
  const frames: { cents: { x: number; y: number }[]; lab: number[]; phase: string; inertia: number }[] = []; let lab = new Array(P.length).fill(0)
  for (let it = 0; it < maxIter; it++) {
    lab = P.map(p => cents.reduce((b, c, i) => ((p.x - c.x) ** 2 + (p.y - c.y) ** 2 < (p.x - cents[b].x) ** 2 + (p.y - cents[b].y) ** 2 ? i : b), 0))
    const inertia = P.reduce((s, p, i) => s + (p.x - cents[lab[i]].x) ** 2 + (p.y - cents[lab[i]].y) ** 2, 0)
    frames.push({ cents: cents.map(c => ({ ...c })), lab: [...lab], phase: `Round ${it + 1}: assign every point to its nearest centroid`, inertia })
    let moved = 0; cents.forEach((c, i) => { const m = P.filter((_, j) => lab[j] === i); if (m.length) { const nx = mean(m.map(p => p.x)), ny = mean(m.map(p => p.y)); moved += Math.abs(nx - c.x) + Math.abs(ny - c.y); c.x = nx; c.y = ny } })
    frames.push({ cents: cents.map(c => ({ ...c })), lab: [...lab], phase: `Round ${it + 1}: move each centroid to the mean of its points`, inertia })
    if (moved < 1e-9) break }
  return frames }
/* decision tree (Gini, greedy) */
export interface Node { leaf: boolean; cls: number; n: number; gini: number; f?: 'x' | 'y'; t?: number; l?: Node; r?: Node }
const gini = (c: number[]) => { const n = c.length, p = c.filter(v => v === 1).length / (n || 1); return 2 * p * (1 - p) }
export function tree(P: Pt[], depth: number): Node {
  const cs = P.map(p => p.c), g = gini(cs), cls = cs.filter(v => v === 1).length * 2 >= cs.length ? 1 : 0
  if (depth === 0 || g === 0 || P.length < 2) return { leaf: true, cls, n: P.length, gini: g }
  let best = { s: g, f: 'x' as 'x' | 'y', t: 0 }
  for (const f of ['x', 'y'] as const) { const v = [...new Set(P.map(p => p[f]))].sort((a, b) => a - b); for (let i = 0; i < v.length - 1; i++) { const t = (v[i] + v[i + 1]) / 2, L = P.filter(p => p[f] <= t), Rr = P.filter(p => p[f] > t); const s = (L.length * gini(L.map(p => p.c)) + Rr.length * gini(Rr.map(p => p.c))) / P.length; if (s < best.s - 1e-12) best = { s, f, t } } }
  if (best.s >= g) return { leaf: true, cls, n: P.length, gini: g }
  return { leaf: false, cls, n: P.length, gini: g, f: best.f, t: best.t, l: tree(P.filter(p => p[best.f] <= best.t), depth - 1), r: tree(P.filter(p => p[best.f] > best.t), depth - 1) } }
export const predictTree = (n: Node, x: number, y: number): number => n.leaf ? n.cls : predictTree((n.f === 'x' ? x : y) <= n.t! ? n.l! : n.r!, x, y)
export const knn = (P: Pt[], k: number, x: number, y: number) => P.map(p => ({ d: (p.x - x) ** 2 + (p.y - y) ** 2, c: p.c })).sort((a, b) => a.d - b.d).slice(0, k).reduce((s, v) => s + v.c, 0) * 2 > k ? 1 : 0
/* tiny neural network 2 -> H -> 1 (tanh hidden, sigmoid output, squared-error loss, full-batch gradient descent) */
export interface Net { W1: number[][]; b1: number[]; W2: number[]; b2: number }
export function initNet(h: number, seed: number): Net { const r = rng(seed); return { W1: Array.from({ length: h }, () => [gauss(r), gauss(r)]), b1: new Array(h).fill(0), W2: Array.from({ length: h }, () => gauss(r)), b2: 0 } }
export function forward(n: Net, x: number, y: number) { const a = n.W1.map((w, i) => Math.tanh(w[0] * x + w[1] * y + n.b1[i])), z = a.reduce((s, v, i) => s + v * n.W2[i], n.b2); return { a, z, out: sigmoid(z) } }
export function trainStep(n: Net, P: Pt[], lr: number) { const g = { W1: n.W1.map(w => [0, 0]), b1: n.b1.map(() => 0), W2: n.W2.map(() => 0), b2: 0 }; let loss = 0
  for (const p of P) { const f = forward(n, p.x, p.y), e = f.out - p.c; loss += e * e / P.length; const dz = 2 * e * f.out * (1 - f.out) / P.length; g.b2 += dz
    f.a.forEach((a, i) => { g.W2[i] += dz * a; const da = dz * n.W2[i] * (1 - a * a); g.W1[i][0] += da * p.x; g.W1[i][1] += da * p.y; g.b1[i] += da }) }
  n.W1.forEach((w, i) => { w[0] -= lr * g.W1[i][0]; w[1] -= lr * g.W1[i][1]; n.b1[i] -= lr * g.b1[i]; n.W2[i] -= lr * g.W2[i] }); n.b2 -= lr * g.b2; return loss }
/* images */
export const conv2d = (img: number[][], k: number[][]) => Array.from({ length: img.length - k.length + 1 }, (_, r) => Array.from({ length: img[0].length - k[0].length + 1 }, (_, c) => k.reduce((s, row, i) => s + row.reduce((t, v, j) => t + v * img[r + i][c + j], 0), 0)))
export type Box = [number, number, number, number]
export const iou = (a: Box, b: Box) => { const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), i = w * h, A = (r: Box) => (r[2] - r[0]) * (r[3] - r[1]); return i / (A(a) + A(b) - i) }
/* datasets for labs */
export function blobs(seed: number, spec: { x: number; y: number; n: number; c: number; s?: number }[]): Pt[] { const r = rng(seed); return spec.flatMap(b => Array.from({ length: b.n }, () => ({ x: b.x + gauss(r) * (b.s ?? 0.8), y: b.y + gauss(r) * (b.s ?? 0.8), c: b.c }))) }
