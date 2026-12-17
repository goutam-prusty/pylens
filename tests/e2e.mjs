// End-to-end tests in real Chromium against `next start`. CDN requests for Pyodide and Monaco are served from local copies so the REAL runtime runs offline.
//   npm run setup:pyodide && npx playwright install chromium && npm run build && npx next start -p 3100   then:  npm run test:e2e
// optional: PYODIDE_DIR, MONACO_DIR, BASE, SHOTS (screenshots + e2e-results.json), ONLY (regex on test names)
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkMonacoAssets, recordMonaco } from './monaco_asset.mjs'
const ROOT = fileURLToPath(new URL('..', import.meta.url))
const BASE = process.env.BASE || 'http://localhost:3100', PYO = process.env.PYODIDE_DIR || path.join(ROOT, '.cache/pyodide'), MON = process.env.MONACO_DIR || path.join(ROOT, 'node_modules/monaco-editor'), SHOTS = process.env.SHOTS || path.join(ROOT, 'e2e-output')
const die = msg => { console.error('e2e: ' + msg); process.exit(1) }
if (!fs.existsSync(path.join(PYO, 'pyodide.js'))) die(`no Pyodide distribution in ${PYO} (run "npm run setup:pyodide" or set PYODIDE_DIR)`)
if (!fs.existsSync(path.join(MON, 'min/vs/loader.js'))) die(`no Monaco build in ${MON} (run "npm ci" or set MONACO_DIR)`)
await fetch(BASE).then(r => r.ok || die(`${BASE} answered HTTP ${r.status}`), e => die(`cannot reach ${BASE} (${e.cause?.code ?? e.message}); run "npm run build && npx next start -p 3100" first`))
fs.mkdirSync(SHOTS, { recursive: true })
const MON_VERSION = JSON.parse(fs.readFileSync(path.join(MON, 'package.json'), 'utf8')).version
console.log('serving Monaco ' + MON_VERSION + ' from ' + MON)
const MIME = { js: 'text/javascript', json: 'application/json', wasm: 'application/wasm', zip: 'application/zip', css: 'text/css', whl: 'application/zip', ttf: 'font/ttf', map: 'application/json', py: 'text/plain', svg: 'image/svg+xml' }
const results = []; let current = ''
const ok = (cond, msg) => { results.push({ t: current, msg, pass: !!cond }); if (!cond) console.log('   ✗', current, '→', msg) }
const test = async (name, fn) => {
  if (process.env.ONLY && !new RegExp(process.env.ONLY, 'i').test(name)) return
  current = name; const t = Date.now()
  try { await fn() } catch (e) { ok(false, 'threw: ' + String(e.message).split('\n').slice(0, 8).join(' ⏎ ')) }
  const failed = results.some(r => r.t === name && !r.pass)
  // keep a picture of every page a failed test had open, then close them so tests stay independent
  for (const [i, ctx] of browser.contexts().entries()) {
    if (failed) for (const pg of ctx.pages()) { const file = path.join(SHOTS, `fail-${name.replace(/[^a-z0-9]+/gi, '-').slice(0, 60)}-${i}.png`); await pg.screenshot({ path: file }).then(() => console.log('   screenshot:', file), e => console.log('   no screenshot:', e.message.split('\n')[0])) }
    await ctx.close()
  }
  console.log(`${failed ? '✗' : '✓'} ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)`)
}
const browser = await chromium.launch()
async function newPage(vp = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport: vp }), page = await ctx.newPage(); page.errs = []
  page.on('pageerror', e => { console.log('   page error:', e.stack || e.message); page.errs.push('pageerror: ' + e.message) }); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errs.push('console: ' + m.text().slice(0, 200)) })
  await page.route('**/cdn.jsdelivr.net/**', route => {
    const u = new URL(route.request().url()); let file
    const a = u.pathname.match(/\/pyodide\/v[\d.]+\/full\/(.+)$/), b = u.pathname.match(/\/monaco-editor@[\d.]+\/(.+)$/)
    const asked = u.pathname.match(/\/monaco-editor@([\d.]+)\//)?.[1]
    if (asked && asked !== MON_VERSION) die(`the app asked for Monaco ${asked} but the tests would serve ${MON_VERSION} from ${MON}`)
    if (a) file = path.join(PYO, a[1]); else if (b) file = path.join(MON, b[1])
    if (file && fs.existsSync(file)) route.fulfill({ body: fs.readFileSync(file), headers: { 'content-type': MIME[file.split('.').pop()] ?? 'application/octet-stream', 'cross-origin-resource-policy': 'cross-origin', 'access-control-allow-origin': '*' } })
    else route.fulfill({ status: 404, body: '' })
  })
  await page.goto(BASE); return page
}
const finished = (p, ms = 120000) => p.waitForFunction(() => /step \d+\/\d+$/.test(document.querySelector('[data-testid=stepcount]')?.textContent ?? ''), null, { timeout: ms })
const openExample = async (p, id) => { await p.click('[data-testid=view-examples]'); await p.click(`[data-testid=ex-${id}]`); await p.waitForSelector('[data-testid=controls]') }
const runIt = async (p) => { await p.click('[data-testid=run]'); await finished(p) }
const stepNo = async p => +(await p.textContent('[data-testid=stepcount]')).match(/step (\d+)\//)[1]
const curLine = async p => (await p.textContent('[data-testid=explanation] .mono'))?.match(/line (\d+)/)?.[1]
const nodeLine = async p => p.getAttribute('.fc-node.s-cur', 'data-line', { timeout: 8000 })
const toast = (p, re) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('[data-testid=toast]')?.textContent ?? ''), re.source, { timeout: 8000 }).then(() => true, () => false)
const has = (p, sel, ms = 8000) => p.waitForSelector(sel, { timeout: ms, state: 'attached' }).then(() => true, () => false)
// the flowchart and editor repaint a moment after the step counter, so wait (up to ms) for the expected number of elements
const count = (p, sel, n, ms = 8000) => p.waitForFunction(([s, n]) => document.querySelectorAll(s).length === n, [sel, n], { timeout: ms }).then(() => true, () => false)
const textHas = (p, sel, re, ms = 8000) => p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s)?.textContent ?? ''), [sel, re.source], { timeout: ms }).then(() => true, () => false)
const setCode = (p, code) => p.evaluate(c => window.monaco.editor.getModels()[0].setValue(c), code)

await test('app loads, cross-origin isolated, navigator shows 3 profiles + All', async () => {
  const p = await newPage(); ok(await p.evaluate(() => crossOriginIsolated), 'crossOriginIsolated (needed for input())')
  for (const id of ['CDA', 'CDS', 'AIE', 'ALL']) ok(await p.isVisible(`[data-testid=profile-${id}]`), 'profile ' + id)
  const t0 = await p.textContent('[data-testid=profile-CDA]'); await p.click('[data-testid=profile-AIE]'); ok(await textHas(p, '[data-testid=navigator]', /Natural Language Processing/), 'AIE shows NLP course')
  await p.click('[data-testid=profile-CDA]'); await p.waitForTimeout(300); ok(!(await p.textContent('[data-testid=navigator]')).includes('Computer Vision Engineer'), 'CDA hides AIE-only course'); ok(/topics/.test(t0), 'counts shown')
  await p.screenshot({ path: SHOTS + '/01-home.png' }); ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('if/else: step sync editor line = flowchart node, True branch labelled, else path skipped, back restores', async () => {
  const p = await newPage(); await openExample(p, 'py-if'); await runIt(p)
  const n = +(await p.textContent('[data-testid=stepcount]')).match(/\/(\d+)/)[1]; ok(n >= 6, 'steps recorded: ' + n)
  await p.click('[aria-label="First step"]'); ok((await stepNo(p)) === 1, 'at step 1')
  ok(await count(p, '.ed-cur', 0), 'Start step highlights no editor line')
  await p.click('[data-testid=next]'); ok(await has(p, '.ed-cur') && await has(p, '.ed-g-cur'), 'editor highlights the line about to run'); await p.click('[aria-label="First step"]')
  const seen = []
  for (let i = 0; i < n - 1; i++) { const el = await curLine(p); if (i) await has(p, `.fc-node.s-cur[data-line="${el}"]`); const nl = await nodeLine(p); seen.push([await stepNo(p), el, nl]); await p.click('[data-testid=next]') }
  const [start, ...rest] = seen, bad = rest.filter(([, el, nl]) => !nl || nl !== el)
  ok(start[2] === '', 'Start node is active at step 1: ' + JSON.stringify(start))
  ok(rest.length >= 4 && bad.length === 0, 'editor line equals active node line at every step after Start: ' + JSON.stringify(seen))
  // go to the step after the decision (line 4 = print Adult) and check branch visuals
  await p.click('[aria-label="First step"]'); for (let i = 0; i < 40; i++) { if ((await curLine(p)) === '4') break; await p.click('[data-testid=next]') }
  ok((await curLine(p)) === '4', 'reached the True branch body (line 4)')
  ok(await count(p, '.fc-edge.e-true.st-active, .fc-edge.e-true.st-taken', 1), 'True edge marked as followed')
  ok(await count(p, '.fc-edge.e-false.st-skipped', 1), 'False (else) edge shown as skipped')
  ok(/True/.test(await p.textContent('[data-testid=explanation]')), 'explanation says the condition was True')
  const here = await stepNo(p); await p.click('[data-testid=prev]'); ok((await stepNo(p)) === here - 1, 'Back goes to previous step'); ok((await curLine(p)) === '3', 'Back restores the decision line (3)')
  ok(await count(p, '.fc-edge.st-skipped', 0), 'skipped marker is gone after stepping back')
  await p.click('[data-testid=next]'); await p.click('[aria-label="Last step"]'); ok(await p.locator('.fc-node.k-end.s-cur').count() === 1, 'End node active at the last step'); await p.waitForFunction(() => document.querySelectorAll('.fc-edge.st-taken, .fc-edge.st-active').length >= 5, null, { timeout: 5000 }).catch(() => {}); ok((await p.locator('.fc-edge.st-taken, .fc-edge.st-active').count()) >= 5, 'completed route highlighted (all 5 edges of the path)')
  await p.screenshot({ path: SHOTS + '/02-if-flow.png' }); ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('loops: iteration counter, header revisits, loop-back edges', async () => {
  const p = await newPage(); await openExample(p, 'py-for'); await runIt(p)
  await p.click('[aria-label="Last step"]')
  ok(await has(p, '.fc-edge.e-back'), 'loop back edge exists'); ok(await has(p, '.fc-badge'), 'visit-count badge (×N) on repeated nodes')
  await p.click('[aria-label="First step"]'); let found = false
  for (let i = 0; i < 25 && !found; i++) { await p.click('[data-testid=next]'); found = /Round 3/.test(await p.textContent('[data-testid=explanation]')) }
  ok(found, 'explanation announces "Round 3 of the loop"')
  await p.click('.tabs >> text=Execution Map'); ok(await textHas(p, '[data-testid=execmap]', /round 3/i), 'execution map shows loop round 3')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('nested loops, while/break, recursion (call stack grows and shrinks)', async () => {
  const p = await newPage(); await openExample(p, 'py-nested-loops'); await runIt(p); ok(/9\b/.test(await p.textContent('[data-testid=console]')), 'nested loops print 9')
  await openOther(p, 'py-while'); await runIt(p); ok(/Done with n = 1/.test(await p.textContent('[data-testid=console]')), 'while/break output')
  await openOther(p, 'py-recursion'); await runIt(p); const n = +(await p.textContent('[data-testid=stepcount]')).match(/\/(\d+)/)[1]; let maxDepth = 0
  await p.click('[aria-label="First step"]'); await p.click('text=Call Stack')
  for (let i = 0; i < n; i++) { maxDepth = Math.max(maxDepth, await p.locator('[data-testid=stack] li').count()); if (i < n - 1) await p.click('[data-testid=next]') }
  ok(maxDepth === 5, 'call stack reaches depth 5 (global + fact(4..1)): ' + maxDepth); ok(/24/.test(await p.textContent('[data-testid=console]')), 'fact(4) = 24')
  ok((await p.locator('.fc-scope').count()) === 1, 'function drawn in its own scope box'); ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})
async function openOther(p, id) { await p.click('text=← Curriculum'); await p.click('[data-testid=view-examples]'); await p.click(`[data-testid=ex-${id}]`); await p.waitForSelector('[data-testid=controls]') }

await test('aliasing: both names reference one list; memory panel shows mutation', async () => {
  const p = await newPage(); await openExample(p, 'py-alias'); await runIt(p); await p.click('[aria-label="Last step"]'); await p.click('text=Memory & Objects')
  const txt = await p.textContent('.wb'); ok(/mutable/.test(txt), 'objects labelled mutable'); await p.click('text=Variables')
  const vars = await p.textContent('[data-testid=variables]'); ok(/\[1, 2, 3, 4\]/.test(vars), 'list shows appended 4')
  ok(/Same object: True/.test(await p.textContent('[data-testid=console]')), 'a is b → True'); ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('user input: live state while waiting, preserves stack, resumes', async () => {
  const p = await newPage(); await p.click('[data-testid=new-program]'); await p.waitForSelector('.monaco-editor', { timeout: 60000 })
  await setCode(p, 'name = input("Name? ")\nage = int(input("Age? "))\nprint("Hi", name, age + 1)\n'); await p.click('[data-testid=run]')
  await p.waitForSelector('[data-testid=input-box]', { timeout: 120000 })
  ok(await textHas(p, '[data-testid=console]', /Name\?/), 'prompt visible while waiting'); ok(await has(p, '.fc-wait'), 'flowchart node flagged "waiting for input"')
  ok(+(await p.textContent('[data-testid=stepcount]')).match(/step (\d+)/)[1] >= 2, 'steps already streamed while paused'); ok(/\+$/.test(await p.textContent('[data-testid=stepcount]')), 'run still in progress')
  await p.fill('[data-testid=input-box]', 'Bo'); await p.press('[data-testid=input-box]', 'Enter'); await p.waitForSelector('[data-testid=input-box]'); await p.fill('[data-testid=input-box]', '41'); await p.press('[data-testid=input-box]', 'Enter')
  await finished(p); const c = await p.textContent('[data-testid=console]'); ok(/Hi Bo 42/.test(c), 'resumed and finished: ' + c.slice(-30)); ok(await p.locator('.c-in').count() >= 1, 'typed input styled differently from output')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('runtime error: inspector explains TypeError, highlights line + node, fix is a suggestion, apply works', async () => {
  const p = await newPage(); await openExample(p, 'py-mistake'); await runIt(p)
  const e = await p.textContent('[data-testid=errorinspector]'); ok(/TypeError/.test(e) && /Confirmed Python error/.test(e), 'confirmed TypeError shown'); ok(/line 3/.test(e), 'failing line 3'); ok(/str\(items\)/.test(e), 'suggested fix str(items) shown'); ok(/Nothing changes until you click/.test(e), 'never silent')
  ok(await has(p, '.fc-node.s-err'), 'failing flowchart node highlighted red'); ok(await has(p, '.scrub .sc-error'), 'error marked on the timeline strip'); ok(/Completed before the error/.test(e), 'completed / not completed sections')
  const before = await p.evaluate(() => window.monaco.editor.getModels()[0].getValue()); ok(/"Items: " \+ items/.test(before), 'code unchanged before clicking')
  await p.click('[data-testid=apply-fix]'); const after = await p.evaluate(() => window.monaco.editor.getModels()[0].getValue()); ok(/str\(items\)/.test(after), 'fix applied only after click'); await runIt(p); await p.click('.tabs >> text=Output Console'); ok(await textHas(p, '[data-testid=console]', /Items: 3/), 'program now runs after the fix')
  await p.screenshot({ path: SHOTS + '/03-error.png' }); ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('syntax error + possible logic mistake (lint) are explained; labelled differently', async () => {
  const p = await newPage(); await p.click('[data-testid=new-program]'); await p.waitForSelector('.monaco-editor', { timeout: 60000 })
  await setCode(p, 'x = 5\nif x > 3\n    print("big")\n'); await p.click('.tabs >> text=Error Inspector'); ok(await textHas(p, '[data-testid=errorinspector]', /SyntaxError/, 15000), 'syntax error detected while typing (before running)'); const e = await p.textContent('[data-testid=errorinspector]'); ok(/colon/i.test(e), 'explained: missing colon'); ok(/found before running/.test(e), 'flagged as found before running'); ok(/line 2/.test(e), 'points at line 2')
  await setCode(p, 'a = input()\nif a == 18:\n    print("adult")\n'); await p.click('.tabs >> text=Error Inspector'); ok(await textHas(p, '[data-testid=errorinspector]', /Text compared with a number/, 15000), 'lint hint for input()==number'); const l = await p.textContent('[data-testid=errorinspector]'); ok(/possible mistake/i.test(l), 'labelled as a possible mistake'); ok(!/Confirmed Python error/.test(l), 'not presented as a confirmed error')
})

await test('upload: valid .py, wrong type, empty, too large, binary; unsaved edits protected', async () => {
  const p = await newPage(); await openExample(p, 'py-hello'); const inp = '[data-testid=file-input]'
  await p.setInputFiles(inp, { name: 'bad.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') }); ok(await toast(p, /not a supported file type/), 'wrong type rejected with message')
  await p.setInputFiles(inp, { name: 'empty.py', mimeType: 'text/x-python', buffer: Buffer.from('') }); ok(await toast(p, /is empty/), 'empty file rejected')
  await p.setInputFiles(inp, { name: 'big.py', mimeType: 'text/x-python', buffer: Buffer.alloc(210 * 1024, 'a') }); ok(await toast(p, /limit is/), 'oversize rejected')
  await p.setInputFiles(inp, { name: 'bin.py', mimeType: 'text/x-python', buffer: Buffer.from([0x70, 0, 0x71]) }); ok(await toast(p, /binary data/), 'binary rejected')
  await p.waitForSelector('.monaco-editor', { timeout: 60000 }); await p.setInputFiles(inp, { name: 'mine.py', mimeType: 'text/x-python', buffer: Buffer.from('print("from file")\r\nx = 1\r\n') })
  ok(await toast(p, /Loaded mine\.py/), 'valid file loaded with confirmation'); ok(await textHas(p, '[data-testid=filename]', /mine\.py/), 'filename shown')
  await setCode(p, 'print("my edit")\n'); await p.setInputFiles(inp, { name: 'other.py', mimeType: 'text/x-python', buffer: Buffer.from('print(2)\n') }); ok(await has(p, '[data-testid=confirm-discard]'), 'confirmation before discarding edits')
  ok((await p.evaluate(() => window.monaco.editor.getModels()[0].getValue())).includes('my edit'), 'edits kept until confirmed'); await p.click('[data-testid=confirm-discard]'); ok(await textHas(p, '[data-testid=filename]', /other\.py/), 'loaded after confirming')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('pandas: DataFrame tables shown, shapes tracked, groupby result; Matplotlib figure appears', async () => {
  const p = await newPage(); await openExample(p, 'pd-groupby'); ok(await p.locator('text=Data tables').first().isVisible(), 'Data tables tab present'); await runIt(p); await p.click('[aria-label="Last step"]'); await p.click('text=Data tables')
  const d = await p.textContent('[data-testid=dataview]'); ok(/DataFrame · 4 rows × 2 columns/.test(d) && /Sales/.test(d), 'DataFrame shown (4×2)'); ok(/Series/.test(d) && /40000|35000|55000/.test(d), 'grouped Series shown with the means')
  ok(/Salary\s+Department|Department\s+IT|55000/.test(await p.textContent('[data-testid=console]')), 'printed result is real pandas output'); await p.screenshot({ path: SHOTS + '/04-pandas.png' })
  await openOther(p, 'vz-charts'); await runIt(p); await p.waitForSelector('.fig img', { timeout: 20000 }); ok(await p.locator('.fig img').count() >= 1, 'real Matplotlib figure rendered'); ok(/real Matplotlib/.test(await p.textContent('.fig figcaption')), 'figure labelled as real Matplotlib')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('timeline: click an event restores state; scrubber present', async () => {
  const p = await newPage(); await openExample(p, 'py-for'); await runIt(p); await p.click('.tabs >> text=Execution Timeline'); await has(p, '[data-testid=timeline] .tl-row'); const rows = p.locator('[data-testid=timeline] .tl-row'); ok((await rows.count()) > 8, 'timeline rows listed: ' + await rows.count())
  await rows.nth(4).click(); ok((await stepNo(p)) === 5, 'clicked event selected (step 5)'); ok((await p.locator('.scrub rect').count()) > 8, 'scrubber strip present'); ok((await p.locator('.tl-cur').count()) === 1, 'one current row')
})

await test('learning mode: asks for a prediction at a decision and explains the answer', async () => {
  const p = await newPage(); await openExample(p, 'py-if'); await runIt(p); await p.locator('label.chk', { hasText: 'Quiz me' }).locator('input').check(); await p.click('[aria-label="First step"]'); for (let i = 0; i < 6 && !(await p.isVisible('[data-testid=quiz]')); i++) await p.click('[data-testid=next]')
  ok(await has(p, '[data-testid=quiz]', 3000), 'question shown at the decision'); ok(await p.isDisabled('[data-testid=next]'), 'Next is held until answered'); await p.click('[data-testid=quiz] >> text=True'); ok(await textHas(p, '[data-testid=quiz-result]', /Correct/), 'correct answer explained'); ok(!(await p.isDisabled('[data-testid=next]')), 'Next enabled after answering')
})

await test('presentation mode, theme, explanation levels', async () => {
  const p = await newPage(); await openExample(p, 'py-if'); await runIt(p); await p.click('[data-testid=theme]'); ok(!(await p.evaluate(() => document.documentElement.classList.contains('dark'))), 'light theme applied'); await p.screenshot({ path: SHOTS + '/05-light.png' })
  await p.click('[data-testid=theme]'); ok(await p.evaluate(() => document.documentElement.classList.contains('dark')), 'dark theme applied')
  await p.click('[data-testid=present]'); ok(await has(p, '.wb.pres'), 'presentation layout'); ok(await p.isVisible('[data-testid=flowchart]'), 'large flowchart visible'); await p.screenshot({ path: SHOTS + '/06-present.png' }); await p.keyboard.press('Escape'); ok(await has(p, '.wb:not(.pres)'), 'Escape exits presentation')
  await p.click('[aria-label="First step"]'); await p.click('[data-testid=next]'); await p.click('[role=radio]:has-text("Teacher")'); await p.click('[data-testid=next]'); await p.click('[data-testid=next]'); ok(await textHas(p, '[data-testid=explanation]', /Teaching notes/), 'teacher level adds teaching notes')
})

await test('responsive: tablet and mobile layouts', async () => {
  for (const [name, vp] of [['tablet', { width: 820, height: 1100 }], ['mobile', { width: 390, height: 844 }]]) {
    const p = await newPage(vp); await openExample(p, 'py-if'); ok(await p.locator('.wb.mobile').count() === 1, name + ': single-column workbench'); await runIt(p)
    await p.click('.tabs >> text=Flowchart'); await has(p, '.fc-node'); ok(await p.locator('.fc-node').count() > 4, name + ': flowchart reachable'); await p.click('.tabs >> text=Explain'); ok(await has(p, '[data-testid=explanation]'), name + ': explanation reachable')
    const over = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2); ok(!over, name + ': no horizontal page overflow'); await p.screenshot({ path: `${SHOTS}/07-${name}.png` }) }
})

await test('every lab renders and responds (no errors)', async () => {
  const p = await newPage(); const ids = ['desc', 'normal', 'corr', 'prob', 'sampling', 'htest', 'gd', 'reg', 'clf', 'kmeans', 'tree', 'ts', 'nn', 'cv', 'nlp', 'pipe']
  for (const id of ids) { await p.click('[data-testid=view-labs]'); await p.click(`[data-testid=open-lab-${id}]`); ok(await p.isVisible(`[data-testid=lab-${id}]`), 'lab ' + id + ' renders')
    ok((await p.locator(`[data-testid=lab-${id}] svg, [data-testid=lab-${id}] table, [data-testid=lab-${id}] .toks, [data-testid=lab-${id}] .pipe, [data-testid=lab-${id}] .pix`).count()) >= 1, id + ': has a visual')
    ok(/Limits:/.test(await p.textContent(`[data-testid=lab-${id}]`)), id + ': states its limits')
    if (id === 'desc') { await p.fill('[data-testid=desc-data]', '1, 2, 3, 4, 100'); ok(/mean 22/.test(await p.textContent(`[data-testid=lab-desc]`)), 'desc: mean 22 recalculated'); await p.click('text=Quartiles, IQR'); ok(/100/.test(await p.textContent('[data-testid=lab-desc]')), 'desc: 100 flagged as outlier') }
    if (id === 'gd') { await p.click('[data-testid=gd-step]'); ok(/x_new/.test(await p.textContent('[data-testid=lab-gd]')), 'gd: update rule shown') }
    if (id === 'kmeans') { await p.click('[data-testid=km-step]'); ok(/Round 1/.test(await p.textContent('[data-testid=lab-kmeans]')), 'kmeans: step explained') }
    if (id === 'nn') { const l0 = await p.textContent('[data-testid=lab-nn] .stats'); await p.click('[data-testid=nn-train]'); await p.waitForTimeout(1800); await p.click('[data-testid=nn-train]'); ok((await p.textContent('[data-testid=lab-nn] .stats')) !== l0, 'nn: training changes loss') }
    if (id === 'clf') ok(/TP \d+/.test(await p.textContent('[data-testid=confusion]')), 'clf: confusion matrix')
    if (id === 'nlp') ok((await p.locator('[data-testid=tokens] .tok').count()) > 5, 'nlp: tokens')
    if (id === 'cv') { await p.click('.pix button >> nth=0'); ok((await p.locator('[data-testid=fmap]').count()) === 36, 'cv: 6×6 feature map') }
    if (id === 'pipe') { await p.click('text=Retrieval-augmented generation (RAG)'); ok(/source: refund/.test(await p.textContent('[data-testid=rag-answer]')), 'rag: grounded answer cites refund'); await p.fill('[data-testid=rag-q]', 'airspeed of a swallow'); ok(/don.t know/.test(await p.textContent('[data-testid=rag-answer]')), 'rag: abstains when nothing relevant') }
    await p.click('text=← Curriculum') }
  await p.click('[data-testid=view-labs]'); await p.click('[data-testid=open-lab-htest]'); await p.screenshot({ path: SHOTS + '/08-lab-htest.png' }); await p.click('text=← Curriculum'); await p.click('[data-testid=view-labs]'); await p.click('[data-testid=open-lab-nn]'); await p.screenshot({ path: SHOTS + '/09-lab-nn.png' })
  ok(!p.errs.length, 'no page errors in labs: ' + p.errs.join(' | '))
})

const goHome = p => p.click('text=← Curriculum')
const code = p => p.evaluate(() => window.monaco.editor.getModels()[0].getValue())
const newProgram = async p => { await p.click('[data-testid=new-program]'); await p.waitForSelector('.monaco-editor', { timeout: 60000 }) }
const resume = async p => { await p.click('[data-testid=resume-code]', { timeout: 5000 }); await p.waitForSelector('.monaco-editor', { timeout: 60000 }) }

await test('unsaved edits survive going to the curriculum and back', async () => {
  const p = await newPage(); ok(!(await p.isVisible('[data-testid=resume-code]')), 'no resume button before any code was opened')
  await newProgram(p); await setCode(p, 'precious = 123\n'); await goHome(p); await resume(p)
  ok((await code(p)) === 'precious = 123\n', 'edit preserved'); ok(/edited/.test(await p.textContent('[data-testid=filename]')), 'still marked as edited')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('replacing unsaved edits from the curriculum or a lab asks first', async () => {
  const p = await newPage(); await newProgram(p); await setCode(p, 'precious = 123\n'); await goHome(p)
  await p.click('[data-testid=new-program]'); ok(await has(p, '[data-testid=confirm-discard]', 3000), 'new program asks'); await p.click('text=Keep editing', { timeout: 5000 })
  await p.click('[data-testid=view-examples]'); await p.click('[data-testid=ex-py-if]'); ok(await has(p, '[data-testid=confirm-discard]', 3000), 'example asks'); await p.click('text=Keep editing', { timeout: 5000 })
  await p.click('[data-testid=view-labs]'); await p.click('[data-testid=open-lab-desc]'); await p.click('[data-testid=lab-desc] .lab-foot button >> nth=0'); ok(await has(p, '[data-testid=confirm-discard]', 3000), 'lab example link asks'); await p.click('text=Keep editing', { timeout: 5000 })
  await goHome(p); await resume(p); ok((await code(p)) === 'precious = 123\n', 'edit still there after declining')
  await goHome(p); await p.click('[data-testid=view-examples]'); await p.click('[data-testid=ex-py-if]'); await p.click('[data-testid=confirm-discard]', { timeout: 3000 })
  ok(await textHas(p, '[data-testid=filename]', /py-if\.py/), 'example opened after confirming'); await p.waitForSelector('.monaco-editor'); ok(!(await code(p)).includes('precious'), 'edit discarded only after confirming')
  await goHome(p); await p.click('[data-testid=new-program]'); ok(await textHas(p, '[data-testid=filename]', /untitled\.py/), 'unedited code is replaced without asking')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('example edits and uploaded data files survive navigation', async () => {
  const p = await newPage(); await openExample(p, 'py-if'); await p.waitForSelector('.monaco-editor', { timeout: 60000 })
  await p.setInputFiles('input[accept=".csv,.json,.txt"]', { name: 'mine.csv', mimeType: 'text/csv', buffer: Buffer.from('a\n1\n') })
  await setCode(p, 'print(open("mine.csv").read())\n'); await goHome(p); await resume(p)
  ok(/py-if\.py/.test(await p.textContent('[data-testid=filename]')), 'file name preserved'); ok(/Data files \(1\)/.test(await p.textContent('.toolbar')), 'data file still listed')
  await runIt(p); ok(await textHas(p, '[data-testid=console]', /a\s*1/), 'program still reads the file')
  await goHome(p); await p.click('[data-testid=new-program]'); await p.click('[data-testid=confirm-discard]', { timeout: 3000 }); ok(await textHas(p, '.toolbar', /Data files \(1\)/), 'data file kept for the next program')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('leaving while input() waits, then returning, keeps the code and can run again', async () => {
  const p = await newPage(); await newProgram(p); await setCode(p, 'n = input("Name? ")\nprint("Hi", n)\n'); await p.click('[data-testid=run]')
  await p.waitForSelector('[data-testid=input-box]', { timeout: 120000 }); await goHome(p); await resume(p)
  ok((await code(p)).includes('Name?'), 'code preserved'); ok(await has(p, '.fc-node', 60000), 'flowchart is drawn again')
  await p.click('[data-testid=run]'); await p.fill('[data-testid=input-box]', 'Bo', { timeout: 60000 }); await p.press('[data-testid=input-box]', 'Enter'); await finished(p)
  ok(/Hi Bo/.test(await p.textContent('[data-testid=console]')), 'second run completes'); ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('closing or reloading the page warns only when there are unsaved edits', async () => {
  const p = await newPage(); await newProgram(p)
  const warns = () => p.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  ok(!(await warns()), 'no warning for untouched code'); await setCode(p, 'x = 1\n'); await p.waitForTimeout(200); ok(await warns(), 'warns in the editor'); await goHome(p); ok(await warns(), 'still warns on the curriculum page')
})

await test('a huge integer is shown as a summary, not reported as an error', async () => {
  const p = await newPage(); await newProgram(p); await setCode(p, 'x = 10**5000\nprint("ok")\n'); await runIt(p); await p.click('[aria-label="Last step"]')
  ok(!/Confirmed Python error/.test(await p.textContent('.wb')), 'no false error'); await p.click('.tabs >> text=Variables'); ok(/about 5001 digits/.test(await p.textContent('[data-testid=variables]')), 'summary shown')
  await p.click('.tabs >> text=Output Console'); ok(/ok/.test(await p.textContent('[data-testid=console]')), 'program output'); ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

// Deleting or blanking a program is an edit too: it must be protected like any other change.
for (const [label, edit] of [['emptied', ''], ['whitespace-only', '  \n\t\n']]) await test(`unsaved edit: editor ${label}`, async () => {
  const p = await newPage(); await openExample(p, 'py-if'); await p.waitForSelector('.monaco-editor', { timeout: 60000 })
  const original = await code(p); ok(original.trim().length > 0, 'program has code to start with'); await setCode(p, edit)
  ok(await textHas(p, '[data-testid=filename]', /edited/, 3000), 'marked as edited')
  const warns = () => p.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  ok(await warns(), 'reload/close warns')
  await goHome(p); await p.click('[data-testid=new-program]'); const asked = await has(p, '[data-testid=confirm-discard]', 3000); ok(asked, 'discard confirmation appears')
  if (!asked) return
  await p.click('text=Keep editing', { timeout: 5000 }); await resume(p); ok((await code(p)) === edit, 'the deletion was not lost: ' + JSON.stringify(await code(p)))
  ok(/edited/.test(await p.textContent('[data-testid=filename]')), 'still marked as edited')
  await setCode(p, original); await p.waitForTimeout(200); ok(!/edited/.test(await p.textContent('[data-testid=filename]')), 'restoring the original exactly is clean again'); ok(!(await warns()), 'no reload warning once restored')
  await goHome(p); await p.click('[data-testid=new-program]'); ok(await textHas(p, '[data-testid=filename]', /untitled\.py/), 'restored code is replaced without asking')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('the editor file the browser loads is the expected Monaco and DOMPurify', async () => {
  const p = await newPage(), loaded = recordMonaco(p); await newProgram(p); await p.waitForSelector('.monaco-editor .view-line')
  const { problems, found } = checkMonacoAssets(await loaded())
  for (const f of found) console.log(`   browser loaded ${f.file} with DOMPurify ${f.dompurify}`)
  ok(!problems.length, 'loaded Monaco assets: ' + (problems.join(' | ') || 'as expected'))
})

await test('placing the cursor in a word highlights its other occurrences', async () => {
  const p = await newPage(); await newProgram(p); await setCode(p, 'total = 1\nprint(total)\ntotal += 1\n')
  const marks = '.wordHighlight, .wordHighlightStrong, .wordHighlightText'
  await p.click('.view-line >> nth=0', { position: { x: 12, y: 8 } })
  ok(await count(p, marks, 3), 'all three occurrences of "total" are highlighted')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

// Leave the editor in the same browser task that scheduled delayed editor work, so the timing does not depend on machine speed.
for (const [name, schedule] of [['the cursor moves', 'move'], ['it gains focus', 'focus']]) {
  await test(`closing the editor right after ${name} raises no error`, async () => {
    const p = await newPage(); await newProgram(p); await setCode(p, 'total = 1\nprint(total)\n')
    await p.waitForTimeout(500) // let work started by typing finish first
    for (let i = 0; i < 10; i++) {
      await p.evaluate(how => {
        document.activeElement?.blur()
        const editor = window.monaco.editor.getEditors()[0]
        if (how === 'move') editor.setPosition({ lineNumber: 2, column: 2 }); else editor.focus()
        ;[...document.querySelectorAll('button')].find(b => b.textContent.includes('← Curriculum')).click()
      }, schedule)
      ok(await has(p, '[data-testid=navigator]'), 'back on the curriculum'); await p.waitForTimeout(200)
      await resume(p); await p.waitForFunction(() => window.monaco.editor.getEditors().length === 1)
    }
    ok(!p.errs.length, `no page errors: ${p.errs.length} × ${[...new Set(p.errs)].join(' | ')}`)
  })
}

// Several critical Next.js advisories are in the image optimizer. PyLens does not use it, so the server must not expose it.
await test('the unused image optimizer endpoint is not served', async () => {
  for (const url of ['/datasets', '/favicon.ico', 'https://example.com/a.png']) {
    const r = await fetch(`${BASE}/_next/image?url=${encodeURIComponent(url)}&w=64&q=75`)
    ok(r.status === 404, `/_next/image for ${url} answered ${r.status}, expected 404`)
  }
  const page = await fetch(BASE)
  ok(page.headers.get('cross-origin-opener-policy') === 'same-origin' && page.headers.get('cross-origin-embedder-policy') === 'require-corp', 'cross-origin isolation headers are still sent')
})

await browser.close()
if (!results.length) die(`no checks ran (ONLY=${process.env.ONLY ?? ''})`)
const fail = results.filter(r => !r.pass); console.log(`\n${results.length - fail.length}/${results.length} checks passed`); fs.writeFileSync(SHOTS + '/e2e-results.json', JSON.stringify(results, null, 1)); for (const f of fail) console.log(`  FAILED: ${f.t} → ${f.msg}`)
process.exit(fail.length ? 1 : 0)
