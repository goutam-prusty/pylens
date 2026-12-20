// Screenshot helper: node tests/tools/shots.mjs <outdir> <script.mjs exporting async (page, shot) => void>
// Serves Pyodide/Monaco from local copies exactly as tests/e2e.mjs does, so the real runtime runs offline.
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const BASE = process.env.BASE || 'http://localhost:3100', PYO = path.join(ROOT, '.cache/pyodide'), MON = path.join(ROOT, 'node_modules/monaco-editor')
const MIME = { js: 'text/javascript', json: 'application/json', wasm: 'application/wasm', zip: 'application/zip', css: 'text/css', whl: 'application/zip', ttf: 'font/ttf', map: 'application/json', py: 'text/plain', svg: 'image/svg+xml' }
export async function session(out, vp, fn) {
  fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 }), page = await ctx.newPage()
  await page.route('**/cdn.jsdelivr.net/**', route => {
    const u = new URL(route.request().url()); let file
    const a = u.pathname.match(/\/pyodide\/v[\d.]+\/full\/(.+)$/), b = u.pathname.match(/\/monaco-editor@[\d.]+\/(.+)$/)
    if (a) file = path.join(PYO, a[1]); else if (b) file = path.join(MON, b[1])
    if (file && fs.existsSync(file)) route.fulfill({ body: fs.readFileSync(file), headers: { 'content-type': MIME[file.split('.').pop()] ?? 'application/octet-stream', 'cross-origin-resource-policy': 'cross-origin', 'access-control-allow-origin': '*' } })
    else route.fulfill({ status: 404, body: '' })
  })
  await page.goto(BASE)
  await fn(page, async name => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, name + '.png') }) })
  await browser.close()
}
if (process.argv[2]) { const [out, script, w, h] = process.argv.slice(2); const mod = await import(pathToFileURL(path.resolve(script)).href); await session(out, { width: +(w || 1440), height: +(h || 900) }, mod.default) }
