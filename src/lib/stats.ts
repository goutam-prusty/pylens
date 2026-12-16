/* Statistics and probability maths for the interactive labs. Verified against NumPy/SciPy in tests/math.test.ts. */
export const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
export const mean = (a: number[]) => sum(a) / a.length
export const sortedCopy = (a: number[]) => [...a].sort((x, y) => x - y)
export const median = (a: number[]) => quantile(a, 0.5)
/** linear-interpolation percentile (NumPy's default method) */
export function quantile(a: number[], p: number): number { const s = sortedCopy(a), h = (s.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h); return s[lo] + (s[hi] - s[lo]) * (h - lo) }
export function modes(a: number[]): number[] { const m = new Map<number, number>(); a.forEach(x => m.set(x, (m.get(x) ?? 0) + 1)); const mx = Math.max(...m.values()); return mx < 2 ? [] : [...m].filter(([, c]) => c === mx).map(([x]) => x).sort((x, y) => x - y) }
export const variance = (a: number[], ddof = 1) => { const m = mean(a); return sum(a.map(x => (x - m) ** 2)) / (a.length - ddof) }
export const sd = (a: number[], ddof = 1) => Math.sqrt(variance(a, ddof))
export function fiveNumber(a: number[]) { const q1 = quantile(a, .25), q3 = quantile(a, .75), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr, s = sortedCopy(a)
  return { min: s[0], q1, med: quantile(a, .5), q3, max: s[s.length - 1], iqr, lo, hi, outliers: a.filter(x => x < lo || x > hi), whiskLo: Math.min(...a.filter(x => x >= lo)), whiskHi: Math.max(...a.filter(x => x <= hi)) } }
export function cov(x: number[], y: number[]) { const mx = mean(x), my = mean(y); return sum(x.map((v, i) => (v - mx) * (y[i] - my))) / (x.length - 1) }
export const corr = (x: number[], y: number[]) => cov(x, y) / (sd(x) * sd(y))
export function linfit(x: number[], y: number[]) { const b = cov(x, y) / variance(x), a = mean(y) - b * mean(x); const res = y.map((v, i) => v - (a + b * x[i])); return { a, b, res, r2: 1 - sum(res.map(r => r * r)) / sum(y.map(v => (v - mean(y)) ** 2)) } }
/* ---- distributions ---- */
export function erf(x: number): number { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y }
export const normPdf = (x: number, m = 0, s = 1) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI))
export const normCdf = (x: number, m = 0, s = 1) => 0.5 * (1 + erf((x - m) / (s * Math.SQRT2)))
export function normInv(p: number): number { // Acklam's rational approximation
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]
  const pl = 0.02425; let q: number, r: number
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1) }
function lgamma(x: number): number { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const c of g) s += c / ++y; return -t + Math.log(2.5066282746310005 * s / x) }
function betacf(a: number, b: number, x: number): number { let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d
  for (let m = 1; m <= 200; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1)); d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break } return h }
function ibeta(x: number, a: number, b: number): number { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b }
export const tCdf = (t: number, df: number) => { const x = df / (df + t * t), p = 0.5 * ibeta(x, df / 2, 0.5); return t > 0 ? 1 - p : p }
export function tInv(p: number, df: number): number { let lo = -50, hi = 50; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m } return (lo + hi) / 2 }
export const binomPmf = (k: number, n: number, p: number) => Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p))
/* ---- inference ---- */
export function ciMean(a: number[], conf = .95) { const n = a.length, m = mean(a), se = sd(a) / Math.sqrt(n), t = tInv(1 - (1 - conf) / 2, n - 1); return { m, se, lo: m - t * se, hi: m + t * se, t } }
export function welch(a: number[], b: number[]) { const va = variance(a) / a.length, vb = variance(b) / b.length, t = (mean(a) - mean(b)) / Math.sqrt(va + vb), df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1)), p = 2 * (1 - tCdf(Math.abs(t), df))
  const pooled = Math.sqrt((variance(a) + variance(b)) / 2); return { t, df, p, d: (mean(b) - mean(a)) / pooled } }
export function propZ(xa: number, na: number, xb: number, nb: number) { const pa = xa / na, pb = xb / nb, p = (xa + xb) / (na + nb), se0 = Math.sqrt(p * (1 - p) * (1 / na + 1 / nb)), z = (pb - pa) / se0, se = Math.sqrt(pa * (1 - pa) / na + pb * (1 - pb) / nb)
  return { pa, pb, z, p: 2 * (1 - normCdf(Math.abs(z))), diff: pb - pa, lo: pb - pa - 1.96 * se, hi: pb - pa + 1.96 * se } }
export const bayes = (prior: number, sens: number, fpr: number) => { const pe = sens * prior + fpr * (1 - prior); return { pe, post: sens * prior / pe } }
/* ---- seeded randomness so every demo is reproducible ---- */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function gauss(r: () => number) { const u = Math.max(r(), 1e-12), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
export const hist = (a: number[], lo: number, hi: number, bins: number) => { const h = new Array(bins).fill(0); a.forEach(x => { const i = Math.min(bins - 1, Math.max(0, Math.floor((x - lo) / (hi - lo) * bins))); h[i]++ }); return h }
export const fmt = (x: number, d = 2) => (Number.isFinite(x) ? (Math.abs(x) >= 1e5 || (Math.abs(x) < 1e-3 && x !== 0) ? x.toExponential(2) : String(+x.toFixed(d))) : '—')
