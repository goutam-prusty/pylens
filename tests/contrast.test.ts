/** WCAG 2.2 contrast for the design tokens, computed from the real CSS so a palette edit cannot silently break accessibility. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const css = ['src/app/globals.css', 'src/app/shell.css'].map(f => fs.readFileSync(f, 'utf8')).join('\n')
function tokens(selector: RegExp): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of css.matchAll(selector)) for (const t of m[1].matchAll(/--([a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) out[t[1]] = t[2]
  return out
}
const light = tokens(/(?:^|\n):root\s*\{([^}]*)\}/g), dark = { ...light, ...tokens(/(?:^|\n)\.dark\s*\{([^}]*)\}/g) }
const lum = (hex: string) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

// [foreground, background, minimum ratio, what it is]
const PAIRS: [string, string, number, string][] = [
  ['ink', 'bg', 7, 'body text'], ['ink', 'panel', 7, 'text on panels'], ['muted', 'bg', 4.5, 'secondary text'], ['muted', 'panel', 4.5, 'secondary text on panels'],
  ['accent', 'bg', 4.5, 'links and accent text'], ['accent', 'panel', 4.5, 'links on panels'], ['accent-ink', 'accent', 4.5, 'primary button label'],
  ['ok', 'bg', 4.5, 'success text'], ['bad', 'bg', 4.5, 'error text'], ['blue', 'bg', 3, 'focus ring (non-text, 3:1)'],
]
for (const [name, theme] of [['light', light], ['dark', dark]] as const)
  test(`${name} theme meets WCAG contrast`, () => {
    const fails: string[] = []
    for (const [fg, bg, min, what] of PAIRS) { assert.ok(theme[fg] && theme[bg], `token missing: ${fg} or ${bg}`); const r = ratio(theme[fg], theme[bg]); if (r < min) fails.push(`${what}: --${fg} ${theme[fg]} on --${bg} ${theme[bg]} is ${r.toFixed(2)}:1, needs ${min}:1`) }
    assert.deepEqual(fails, [])
  })
