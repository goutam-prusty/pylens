// Shared Playwright harness for journeys.mjs and a11y.mjs: engine selection, offline Pyodide/Monaco, tiny test runner.
//   BROWSER=chromium|firefox|webkit (default chromium)   BASE (default http://localhost:3100)   ONLY=<regex on test names>   SHOTS=<dir>
// WebKit here is Playwright's WebKit build. It is not Safari: it shares the engine, not Apple's browser shell, media stack or iOS behaviour.
import * as pw from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = fileURLToPath(new URL('../..', import.meta.url))
export const BASE = process.env.BASE || 'http://localhost:3100', BROWSER = process.env.BROWSER || 'chromium'
export const SHOTS = process.env.SHOTS || path.join(ROOT, 'e2e-output', BROWSER)
const PYO = process.env.PYODIDE_DIR || path.join(ROOT, '.cache/pyodide'), MON = process.env.MONACO_DIR || path.join(ROOT, 'node_modules/monaco-editor')
const MIME = { js: 'text/javascript', json: 'application/json', wasm: 'application/wasm', zip: 'application/zip', css: 'text/css', whl: 'application/zip', ttf: 'font/ttf', map: 'application/json', py: 'text/x-python' }
fs.mkdirSync(SHOTS, { recursive: true })
if (!pw[BROWSER]?.launch) { console.error('unknown BROWSER ' + BROWSER); process.exit(1) }
export const browser = await pw[BROWSER].launch()
console.log(`browser engine: ${BROWSER} ${browser.version()}`)

const results = []; let current = ''
export const ok = (cond, msg) => { results.push({ t: current, msg, pass: !!cond }); if (!cond) console.log('   ✗', current, '→', msg) }
export const diag = async pg => pg.evaluate(() => `url=${location.pathname} html.class="${document.documentElement.className}" dark.matches=${matchMedia('(prefers-color-scheme: dark)').matches} body=${(document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 240)}`).catch(e => 'diag failed: ' + e.message)
export async function test(name, fn) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY, 'i').test(name)) return
  current = name; const t = Date.now()
  try { await fn() } catch (e) { ok(false, 'threw: ' + String(e.message).split('\n').slice(0, 6).join(' ⏎ ')) }
  const failed = results.some(r => r.t === name && !r.pass)
  for (const [i, ctx] of browser.contexts().entries()) {
    if (failed) for (const pg of ctx.pages()) console.log('   diag:', await diag(pg)), await pg.screenshot({ path: path.join(SHOTS, `fail-${name.replace(/[^a-z0-9]+/gi, '-').slice(0, 60)}-${i}.png`) }).catch(() => {})
    await ctx.close()
  }
  console.log(`${failed ? '✗' : '✓'} ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`)
}
export async function newPage(opts = {}) {
  const { viewport = { width: 1440, height: 900 }, goto = '/', routes, ...ctxOpts } = opts
  const SCHEME = ctxOpts.colorScheme ?? 'light'
  const ctx = await browser.newContext({ viewport, colorScheme: 'light', ...ctxOpts }), page = await ctx.newPage(); await page.emulateMedia({ colorScheme: ctxOpts.colorScheme ?? 'light' }) /* Playwright's Firefox ignores the context option */; page.errs = []
  page.on('pageerror', e => page.errs.push('pageerror: ' + e.message))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errs.push('console: ' + m.text()) })
  await page.addInitScript(w => { try { if (matchMedia('(prefers-color-scheme: dark)').matches !== (w === 'dark') && !localStorage.getItem('pylens.settings.v1')) localStorage.setItem('pylens.settings.v1', JSON.stringify({ theme: w })) } catch {} }, SCHEME) /* some engines (Playwright's Firefox) ignore colour-scheme emulation: fall back to an explicit theme so the rest of the suite still runs; tests of 'follows the system' are skipped there */
  await page.route('**/cdn.jsdelivr.net/**', route => {
    if (routes) { const r = routes(route); if (r) return r }
    const u = new URL(route.request().url()); let file
    const a = u.pathname.match(/\/pyodide\/v[\d.]+\/full\/(.+)$/), b = u.pathname.match(/\/monaco-editor@[\d.]+\/(.+)$/)
    if (a) file = path.join(PYO, a[1]); else if (b) file = path.join(MON, b[1])
    if (file && fs.existsSync(file)) route.fulfill({ body: fs.readFileSync(file), headers: { 'content-type': MIME[file.split('.').pop()] ?? 'application/octet-stream', 'cross-origin-resource-policy': 'cross-origin', 'access-control-allow-origin': '*' } })
    else route.fulfill({ status: 404, body: '' })
  })
  await page.goto(BASE + goto); page.noScheme = await page.evaluate(w => matchMedia('(prefers-color-scheme: dark)').matches !== (w === 'dark'), SCHEME); return page
}
export function finish() {
  const bad = results.filter(r => !r.pass)
  console.log(`\n${BROWSER}: ${results.length - bad.length}/${results.length} checks passed`)
  for (const r of bad) console.log('  FAILED:', r.t, '→', r.msg)
  fs.writeFileSync(path.join(SHOTS, 'results.json'), JSON.stringify({ browser: BROWSER, version: browser.version(), results }, null, 1))
  return browser.close().then(() => process.exit(bad.length ? 1 : 0))
}
// ---- app helpers ----
export const has = (p, sel, ms = 8000) => p.waitForSelector(sel, { timeout: ms, state: 'visible' }).then(() => true, () => false)
export const textHas = async (p, sel, re) => re.test((await p.textContent(sel)) ?? '')
export const editorReady = p => p.waitForSelector('.monaco-editor', { timeout: 90000 })
export const edReady = p => p.waitForFunction(() => window.monaco?.editor.getEditors().some(e => e.getContainerDomNode().isConnected), null, { timeout: 30000 })
export const setCode = async (p, c) => { await edReady(p); return p.evaluate(v => window.monaco.editor.getEditors().filter(e => e.getContainerDomNode().isConnected).at(-1).getModel().setValue(v), c) }
export const getCode = async p => { await edReady(p); return p.evaluate(() => window.monaco.editor.getEditors().filter(e => e.getContainerDomNode().isConnected).at(-1).getModel().getValue()) }
export const finished = (p, ms = 120000) => p.waitForFunction(() => /step \d+\/\d+$/.test(document.querySelector('[data-testid=stepcount]')?.textContent ?? ''), null, { timeout: ms })
export const run = async p => { await p.click('[data-testid=run]'); await finished(p) }
export const isMobileNav = async p => !(await p.locator('nav[aria-label=Primary]').first().isVisible())
export async function nav(p, label) {
  if (await isMobileNav(p)) { if ((await p.getAttribute('button.menu-btn', 'aria-expanded')) !== 'true') await p.click('button.menu-btn'); await p.click(`nav[aria-label="Primary (mobile)"] >> text=${label}`) }
  else await p.click(`nav[aria-label=Primary] >> text=${label}`)
}
export const overflow = p => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2)
