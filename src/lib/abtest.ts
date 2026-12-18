/* Input rules for the A/B lab. A conclusion is only offered when the counts are possible AND the two-proportion z-test applies. */
export const MAX_VISITORS = 1_000_000_000
export interface ABText { xa: string; na: string; xb: string; nb: string }
export type ABCheck =
  | { ok: false; problems: string[] }                                                  // impossible or missing input: show nothing
  | { ok: true; xa: number; na: number; xb: number; nb: number; noTest: string | null } // real counts; noTest = why there is no verdict

export function checkAB(t: ABText): ABCheck {
  const problems: string[] = []
  const count = (text: string, what: string): number | null => {
    const n = Number(text)
    if (text.trim() === '' || !Number.isFinite(n)) { problems.push(`${what}: enter a number.`); return null }
    if (n < 0) { problems.push(`${what} cannot be negative.`); return null }
    if (!Number.isInteger(n)) { problems.push(`${what} must be a whole number: they count people.`); return null }
    if (n > MAX_VISITORS) { problems.push(`${what} is too large: this lab accepts up to 1,000,000,000.`); return null }
    return n
  }
  const group = (g: 'A' | 'B', x: number | null, n: number | null) => {
    if (n === 0) problems.push(`Group ${g} has no visitors, so it has no conversion rate. Enter at least 1 visitor.`)
    else if (x !== null && n !== null && x > n) problems.push(`Group ${g} has more conversions (${x}) than visitors (${n}). Each visitor can convert at most once, so conversions must be ${n} or fewer.`)
  }
  const xa = count(t.xa, 'A conversions'), na = count(t.na, 'A visitors'), xb = count(t.xb, 'B conversions'), nb = count(t.nb, 'B visitors')
  group('A', xa, na); group('B', xb, nb)
  if (problems.length || xa === null || na === null || xb === null || nb === null) return { ok: false, problems }
  // The z-test leans on a normal approximation: each group needs about 5 expected conversions and 5 expected non-conversions.
  const pooled = (xa + xb) / (na + nb), smallest = Math.min(na, nb) * Math.min(pooled, 1 - pooled)
  const noTest = pooled === 0 ? 'Nobody converted in either group, so there is no difference to test. Collect more data.'
    : pooled === 1 ? 'Everybody converted in both groups, so there is no difference to test. Collect more data.'
    : smallest < 5 - 1e-9 ? 'Too little data for this test: each group needs about 5 expected conversions and 5 expected non-conversions. Collect more visitors, or use an exact test such as Fisher’s.'
    : null
  return { ok: true, xa, na, xb, nb, noTest }
}
