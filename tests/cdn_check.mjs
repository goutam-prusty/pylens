// Loads the built app with nothing intercepted and checks the Monaco files the real CDN delivers to the browser.
// The other browser tests serve Monaco from node_modules; this one shows the CDN sends those same bytes.
//   npm run build && npx next start -p 3100     then:  npm run test:cdn        (needs access to cdn.jsdelivr.net)
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { EXPECTED, checkMonacoAssets, recordMonaco } from './monaco_asset.mjs'

const root = fileURLToPath(new URL('..', import.meta.url)), base = process.env.BASE || 'http://localhost:3100'
const sha = b => createHash('sha256').update(b).digest('hex')
const browser = await chromium.launch()
let problems
try {
  const page = await browser.newPage(), loaded = recordMonaco(page)
  await page.goto(base); await page.click('[data-testid=new-program]')
  await page.waitForSelector('.monaco-editor .view-line', { timeout: 90_000 })
  const files = await loaded()
  const result = checkMonacoAssets(files); problems = result.problems
  for (const f of files.filter(f => f.url.endsWith('/' + EXPECTED.asset))) {
    const local = sha(fs.readFileSync(path.join(root, 'node_modules/monaco-editor', EXPECTED.asset)))
    console.log(`CDN ${f.url}\n  HTTP ${f.status}, sha256 ${sha(f.bytes)}\n  npm package file sha256 ${local}`)
    if (sha(f.bytes) !== local) problems.push('the CDN file differs from the file in the installed npm package')
  }
  for (const f of result.found) console.log(`bundled DOMPurify ${f.dompurify} in ${f.file}`)
} catch (e) { problems = ['could not load the editor from the CDN: ' + e.message.split('\n')[0]]
} finally { await browser.close() }
if (problems.length) { console.error('cdn check FAILED:\n  ' + problems.join('\n  ')); process.exit(1) }
console.log(`cdn check passed: Monaco ${EXPECTED.monaco} with DOMPurify ${EXPECTED.dompurify}`)
