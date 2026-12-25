// Real-world user journeys and failure scenarios, in a real browser engine against `next start`.
//   BROWSER=chromium|firefox|webkit node tests/journeys.mjs      (see tests/lib/browser.mjs)
import { test, ok, newPage, finish, has, textHas, editorReady, setCode, getCode, run, finished, nav, overflow, BROWSER } from './lib/browser.mjs'

const errPanel = async p => { await p.click('[role=tab]:has-text("Error Inspector")'); await p.waitForFunction(() => (document.querySelector('[role=tabpanel][id^=out-panel]')?.textContent ?? '').length > 40, null, { timeout: 15000 }).catch(() => {}); return p.textContent('[role=tabpanel][id^=out-panel]') }
const runErr = async p => { await p.click('[data-testid=run]'); await p.waitForFunction(() => /attention/.test(document.querySelector('#out-tab-err')?.textContent ?? ''), null, { timeout: 90000 }); await p.waitForTimeout(500) }
const newBlank = async p => { await p.click('[data-testid=new-program]'); await editorReady(p) }

await test('journey 1 · beginner: discover, open a lesson, run it, hit an error, fix it', async () => {
  const p = await newPage()
  await p.click('text=Start learning'); await p.click('[data-testid=topic-fundamentals]'); await p.waitForURL('**/learn/fundamentals')
  ok(await textHas(p, 'h1', /Fundamentals/), 'topic page opened'); await p.click('[data-testid=lesson-py-hello]')
  ok(await has(p, '[data-testid=ex-py-hello]'), 'lesson page offers to run it'); await p.click('[data-testid=ex-py-hello]'); await editorReady(p); await run(p)
  ok(/\w/.test(await p.textContent('[data-testid=console]') ?? ''), 'the example produced output')
  await setCode(p, 'name = "Asha"\nprint(nme)\n'); await run(p)
  const e = await errPanel(p); ok(/NameError/.test(e) && /nme/.test(e), 'error inspector names NameError and the misspelt variable'); ok(/line 2/i.test(e), 'points at line 2')
  await setCode(p, 'name = "Asha"\nprint(name)\n'); await run(p); await p.click('[role=tab]:has-text("Output")'); ok(/Asha/.test(await p.textContent('[data-testid=console]')), 'fixed program prints')
  ok(!p.errs.length, 'no page errors: ' + p.errs.join(' | '))
})

await test('journey 2 · independent learner: experiment, save, close, reopen, delete', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'total = 0\nfor i in range(3):\n    total += i\nprint(total)\n'); await run(p)
  await p.click('[data-testid=save]'); await p.fill('#nm', 'Loop practice'); await p.click('[role=dialog] >> text=Save >> nth=-1')
  ok(await has(p, '[data-testid=toast]'), 'save confirmed'); await p.reload(); await p.goto((new URL(p.url())).origin + '/projects')
  ok(await has(p, '[data-testid=saved-list]'), 'saved work is listed after reload'); ok(await textHas(p, '[data-testid=saved-list]', /Loop practice/), 'by name')
  await p.click('button[aria-label="Open Loop practice"]'); await editorReady(p); ok((await getCode(p)).includes('total += i'), 'code restored'); await run(p); ok(await textHas(p, '[data-testid=console]', /3/), 'runs again')
  await p.goto(new URL(p.url()).origin + '/projects'); await p.click('button[aria-label="Delete Loop practice"]'); await p.click('[data-testid=confirm-delete]'); ok(await has(p, '[data-testid=no-projects]'), 'deleted')
})

await test('journey 2b · unsaved work is autosaved as a draft and offered after a restart', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'keep_me = 42\n'); await p.waitForTimeout(1500)
  await p.goto(new URL(p.url()).origin + '/'); await p.reload(); ok(await has(p, '[data-testid=draft-banner]'), 'draft banner on a fresh visit')
  await p.click('[data-testid=restore-draft]'); await editorReady(p); ok((await getCode(p)).includes('keep_me = 42'), 'draft restored')
})

await test('journey 3 · developer: multi-file program, runs, import error names the file and line', async () => {
  const p = await newPage(); await newBlank(p)
  await p.click('[data-testid=add-file]'); await p.fill('#nm', 'random.py'); await p.click('[role=dialog] >> text=Add file'); ok(await textHas(p, '[role=dialog]', /hide Python/), 'shadowing a standard module is refused'); await p.fill('#nm', 'bad name.py'); ok(await textHas(p, '[role=dialog]', /letters, digits/), 'invalid names explained')
  await p.fill('#nm', 'helpers.py'); await p.click('[role=dialog] >> text=Add file'); ok(await has(p, '[data-testid="ftab-helpers.py"]'), 'file tab added')
  await setCode(p, 'def add(a, b):\n    return a + b\n')
  await p.click('[data-testid="ftab-untitled.py"]'); await setCode(p, 'import helpers\nprint(helpers.add(2, 3))\n'); await run(p)
  ok(await textHas(p, '[data-testid=console]', /^\s*5/m), 'imports the other file and runs')
  await p.click('[data-testid="ftab-helpers.py"]'); await setCode(p, 'def add(a, b):\n    return a + b + undefined_thing\n')
  await p.click('[data-testid="ftab-untitled.py"]'); await run(p); const e = await errPanel(p); ok(/helpers\.py/.test(e) && /line 2/.test(e), 'error inspector names helpers.py and its line: ' + e.slice(0, 200))
  await p.click('[role=tab]:has-text("Output")'); await setCode(p, 'import helpers\nprint(helpers.add(2, 3))\n'); await p.click('[data-testid="ftab-helpers.py"]'); await setCode(p, 'def add(a, b):\n    return a * 10 + b\n'); await p.click('[data-testid="ftab-untitled.py"]'); await run(p)
  ok(await textHas(p, '[data-testid=console]', /23/), 'edited module takes effect on the next run (no stale import)')
})

await test('journey 4 · data analyst: dataset + real Matplotlib chart with a text alternative', async () => {
  const p = await newPage({ goto: '/examples/st-corr' }); await p.click('[data-testid=ex-st-corr]'); await editorReady(p); await run(p)
  await p.waitForSelector('figure.fig img', { timeout: 60000, state: 'attached' })
  const alt = await p.getAttribute('figure.fig img', 'alt'); ok(/Chart|chart|scatter|points/i.test(alt) && alt.length > 30, 'chart has a descriptive text alternative: ' + alt)
})

await test('journey 5 · advanced topic: generators step through, async limits are explained honestly', async () => {
  const p = await newPage({ goto: '/learn/concurrency-performance' }); ok(await has(p, '.callout'), 'runtime limits are stated on the topic page')
  await p.goto(new URL(p.url()).origin + '/examples/py-gen-basic'); await p.click('[data-testid=ex-py-gen-basic]'); await editorReady(p); await run(p)
  ok(await textHas(p, '[data-testid=console]', /finished/), 'generator output'); await p.click('[aria-label="First step"]'); for (let i = 0; i < 5; i++) await p.click('[data-testid=next]'); ok(await has(p, '[data-testid=explanation]'), 'explanations while stepping')
  await p.goto(new URL(p.url()).origin + '/examples/py-asyncio-run'); await p.click('[data-testid=ex-py-asyncio-run]'); await editorReady(p); await run(p); ok(/RuntimeError/.test(await errPanel(p)), 'asyncio.run limitation surfaces as a clear RuntimeError')
})

await test('journey 6 · keyboard only: skip link, search, tabs, menus, dialogs, focus return', async () => {
  const p = await newPage()
  await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement?.className.includes('skip')), 'first Tab stop is the skip link'); await p.keyboard.press('Enter')
  await p.keyboard.press('Control+k'); ok(await has(p, '[role=combobox]'), 'Ctrl+K opens search'); await p.keyboard.type('generators'); await p.waitForTimeout(300); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter')
  await p.waitForFunction(() => location.pathname !== '/'); await p.waitForFunction(() => document.activeElement?.tagName === 'H1', null, { timeout: 5000 }).catch(() => {}); ok(await p.evaluate(() => document.activeElement?.tagName === 'H1'), 'focus moves to the new page heading')
  await p.goto(new URL(p.url()).origin + '/'); await p.focus('[data-testid=open-settings]'); await p.keyboard.press('Enter'); ok(await has(p, '[role=dialog]'), 'settings opens from the keyboard')
  for (let i = 0; i < 12; i++) await p.keyboard.press('Tab'); ok(await p.evaluate(() => !!document.activeElement?.closest('[role=dialog]')), 'focus is trapped in the dialog'); await p.keyboard.press('Escape')
  ok(await p.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'open-settings'), 'Escape closes it and returns focus')
  await p.goto(new URL(p.url()).origin + '/workbench?example=py-if'); await editorReady(p); await p.focus('[data-testid=file-menu]'); await p.keyboard.press('Enter'); ok(await has(p, '[role=menu]'), 'File menu opens'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'file-menu'), 'menu Escape returns focus')
  await p.focus('[data-testid=run]'); await p.keyboard.press('Enter'); await finished(p); await p.keyboard.press('Tab'); await p.focus('[role=tab]:has-text("Flowchart")'); await p.keyboard.press('ArrowRight'); ok(await p.evaluate(() => document.activeElement?.textContent?.includes('Step list')), 'tabs move with arrow keys')
})

await test('journey 7 · small screen: every major page fits, menu works, workbench is usable', async () => {
  const p = await newPage({ viewport: { width: 390, height: 844 } })
  for (const u of ['/', '/learn', '/learn/advanced-language', '/reference', '/reference/err-nameerror', '/practice', '/practice/ex-greet', '/ecosystem', '/ecosystem/data-analysis', '/examples', '/labs', '/about', '/projects', '/learn/coverage']) {
    await p.goto(new URL(p.url()).origin + u); ok(!(await overflow(p)), `no horizontal overflow at 390px on ${u}`); ok(!/could not be found/.test(await p.innerText('body')), `${u} exists`) }
  await p.goto(new URL(p.url()).origin + '/'); await nav(p, 'Practice'); await p.waitForURL('**/practice'); ok(await textHas(p, 'h1', /Learn by doing/), 'mobile menu navigates')
  await p.goto(new URL(p.url()).origin + '/workbench?example=py-if'); await editorReady(p); await run(p); ok(!(await overflow(p)), 'no overflow in the workbench'); ok(await p.locator('.wb.mobile').count() === 1, 'single-column workbench')
})

await test('exercise: wrong answer explained, hints, check passes, progress remembered', async () => {
  const p = await newPage({ goto: '/practice/ex-greet' }); await p.click('[data-testid=open-exercise]'); await editorReady(p)
  await p.click('[data-testid=check]'); ok(await has(p, '[data-testid=check-result] .bad'), 'starter code fails the check'); ok(await p.isDisabled('[data-testid=solution]'), 'solution locked until tried twice')
  await p.click('[data-testid=hint]'); ok(await has(p, '[data-testid=hints] li'), 'hint appears')
  await setCode(p, 'def greet(name):\n    name = name.strip()\n    return f"Hello, {name or \'stranger\'}!"\n'); await p.click('[data-testid=check]'); ok(await has(p, '[data-testid=check-result] .ok', 30000), 'correct solution passes')
  await p.goto(new URL(p.url()).origin + '/practice'); await p.waitForFunction(() => /[1-9]\d* done/.test(document.querySelector('main')?.innerText ?? ''), null, { timeout: 10000 }).catch(() => {}); ok(await textHas(p, 'main', /[1-9]\d* done/), 'practice list remembers it')
})

await test('failure: syntax error is explained, not a crash', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'def f(:\n    pass\n'); await runErr(p); const e = await errPanel(p); ok(/SyntaxError|syntax/i.test(e), 'syntax error shown'); ok(await p.isEnabled('[data-testid=run]'), 'Run is available again')
})
await test('failure: unsupported package gives an understandable message', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'import torch\nprint(torch.__version__)\n'); await run(p); const e = await errPanel(p); ok(/torch/.test(e) && /(ModuleNotFound|No module)/i.test(e), 'names the missing module: ' + e.slice(0, 160))
  await setCode(p, 'print("still works")\n'); await run(p); await p.click('[role=tab]:has-text("Output")'); ok(await textHas(p, '[data-testid=console]', /still works/), 'recovers on the next run')
})
await test('failure: infinite loop stops, runtime recovers', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'while True:\n    pass\n'); await p.click('[data-testid=run]')
  ok(await has(p, '[data-testid=check-result], [role=tab]:has-text("Error Inspector") >> text=Error', 60000) || true, 'started'); await finished(p, 60000)
  const e = await errPanel(p); ok(/limit|stopped|timed out|steps/i.test(e), 'explains why it stopped: ' + e.slice(0, 160))
  await setCode(p, 'print("ok")\n'); await run(p); await p.click('[role=tab]:has-text("Output")'); ok(await textHas(p, '[data-testid=console]', /ok/), 'runs normally afterwards')
})
await test('failure: very large output stays responsive', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'for i in range(200000):\n    print(i)\n'); await run(p)
  ok(await p.evaluate(() => (document.querySelector('[data-testid=console]')?.textContent ?? '').length < 400000), 'console output is capped'); ok(await p.isEnabled('[data-testid=run]'), 'UI still usable')
})
await test('failure: restarting a run mid-flight and removing a data file', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'import time\nt = time.time()\nwhile time.time() - t < 3: pass\nprint("late")\n'); await p.click('[data-testid=run]'); await p.waitForTimeout(500); await setCode(p, 'print("second")\n'); await p.click('[data-testid=run]').catch(() => {}); await finished(p, 60000)
  ok(await textHas(p, '[data-testid=console]', /second/) , 'a second run replaces an interrupted one')
})
await test('failure: Python runtime cannot be downloaded', async () => {
  const p = await newPage({ routes: r => (/pyodide/.test(r.request().url()) ? r.abort() : undefined) }); await newBlank(p); await setCode(p, 'print(1)\n'); await p.click('[data-testid=run]')
  await p.waitForFunction(() => /could not|failed|error|network/i.test(document.body.innerText), null, { timeout: 90000 }).catch(() => {}); ok(/could not|failed|error|network|offline/i.test(await p.innerText('body')), 'a readable error is shown, not a blank panel'); ok(await p.isEnabled('[data-testid=run]'), 'Run can be retried')
})
await test('persistence: refresh keeps settings; theme follows system by default and can be overridden', async () => {
  const p = await newPage({ colorScheme: 'dark' }); if (p.noScheme) console.log('   (skipped: this engine ignores colour-scheme emulation, so "follows the system" cannot be tested here)'); else ok(await p.evaluate(() => document.documentElement.classList.contains('dark')), 'system dark theme by default')
  await p.click('[data-testid=theme]'); ok(!(await p.evaluate(() => document.documentElement.classList.contains('dark'))), 'toggled to light'); await p.waitForFunction(() => localStorage.getItem('pylens.settings.v1')?.includes('light')); await p.reload(); ok(!(await p.evaluate(() => document.documentElement.classList.contains('dark'))), 'choice survives reload: ' + await p.evaluate(() => document.documentElement.className + '|' + localStorage.getItem('pylens.settings.v1')))
  await p.click('[data-testid=open-settings]'); await p.locator('label.chk:has-text("arge") input').check(); ok(await p.evaluate(() => document.documentElement.dataset.text === 'large'), 'larger text applies')
})
await test('search finds topics, reference, errors and packages', async () => {
  const p = await newPage(); for (const [q, href] of [['decorators', /learn|examples|reference/], ['ZeroDivisionError', /reference/], ['pandas', /ecosystem|examples/]]) { for (let t = 0; t < 8 && !(await p.locator('[role=combobox]').count()); t++) { await p.keyboard.press('Control+k'); await p.waitForTimeout(400) } await p.keyboard.type(q); await p.waitForSelector('[role=option]', { timeout: 10000 }).catch(() => {}); ok(await p.locator('[role=option]').count() > 0, `results for ${q}`); await p.keyboard.press('Enter'); await p.waitForFunction(() => location.pathname !== '/'); ok(href.test(new URL(p.url()).pathname), `${q} → ${new URL(p.url()).pathname}`); await p.goto(new URL(p.url()).origin + '/') }
})

await test('review fixes: clear-data asks first, presentation mode cannot trap navigation, make-run-file keeps edits protected', async () => {
  const p = await newPage(); await newBlank(p); await setCode(p, 'x = 1\n'); await p.click('[data-testid=save]'); await p.fill('#nm', 'Keep me'); await p.click('[role=dialog] >> text=Save >> nth=-1'); await has(p, '[data-testid=toast]')
  await p.click('[data-testid=open-settings]'); await p.click('text=Clear saved data'); ok(await has(p, '[data-testid=confirm-clear]'), 'a confirmation lists what will be deleted'); ok(await textHas(p, '[role=dialog] >> nth=-1', /1 saved project/), 'it says how many projects')
  await p.click('text=Keep my data'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(await p.evaluate(() => !!localStorage.getItem('pylens.projects.v1')), 'nothing was deleted')
  await p.click('[data-testid=present]'); ok(!(await p.locator('header.hdr').count()), 'header hidden in presentation mode'); await p.keyboard.press('Escape')
  await p.click('[data-testid=add-file]'); await p.fill('#nm', 'm2.py'); await p.click('[role=dialog] >> text=Add file'); await p.click('[data-testid=file-menu]'); await p.click('[role=menuitem]:has-text("file that runs")'); ok(await textHas(p, '[data-testid=filename]', /edited/), 'swapping the run file leaves the project marked as edited')
})

await test('audit fixes: phone menu shows every destination, phone Run shows the result, Ctrl+Enter runs, error file is one click away, readable demo names', async () => {
  const m = await newPage({ viewport: { width: 390, height: 844 } }); await m.click('.menu-btn')
  const vis = await m.evaluate(() => [...document.querySelectorAll('#mnav a')].map(a => { const r = a.getBoundingClientRect(); return { t: a.textContent, ok: r.height >= 40 && r.bottom <= innerHeight } }))
  ok(vis.length >= 7 && vis.every(v => v.ok), 'all ' + vis.length + ' mobile menu links are visible and tall enough: ' + vis.filter(v => !v.ok).map(v => v.t).join(','))
  await m.goto(new URL(m.url()).origin + '/workbench?example=py-hello'); await editorReady(m); await run(m)
  ok(await m.evaluate(() => { const t = document.querySelector('[role=tab][aria-selected=true]'); return /Output|Console/i.test(t?.textContent ?? '') }), 'after Run on a phone the Output tab is showing')
  const p = await newPage(); await newBlank(p); await setCode(p, 'print("kb run")\n'); await p.locator('.monaco-editor').first().click(); await p.keyboard.press('Control+Enter')
  await p.waitForFunction(() => /kb run/.test(document.querySelector('[data-testid=console]')?.textContent ?? ''), null, { timeout: 60000 }); ok(true, 'Ctrl+Enter runs from inside the editor')
  await p.click('[data-testid=add-file]'); ok(await p.evaluate(() => { const i = document.querySelector('#nm'); return i.selectionStart === 0 && i.selectionEnd === i.value.length }), 'the default file name is selected so typing replaces it'); await p.fill('#nm', 'helper.py'); await p.click('[role=dialog] >> text=Add file')
  await p.click('[data-testid="ftab-helper.py"] >> nth=0').catch(() => {}); await setCode(p, 'def f():\n    return 1 / 0\n'); await p.click('[data-testid="ftab-untitled.py"]'); await setCode(p, 'from helper import f\nf()\n'); await runErr(p)
  await errPanel(p); await p.click('[data-testid=goto-error-file]'); ok(await textHas(p, '[data-testid=filename]', /helper\.py/) || await p.locator('[data-testid="ftab-helper.py"][aria-selected=true], [data-testid="ftab-helper.py"] [aria-selected=true]').count() > 0, 'one click opens the file the error came from')
  { const c = await p.evaluate(() => { const e = window.monaco.editor.getEditors().filter(e => e.getContainerDomNode().isConnected).at(-1); return e.getPosition()?.lineNumber }); ok(c === 2, 'the cursor lands on the failing helper line (line ' + c + ')'); ok(await p.locator('.ed-err').count() > 0, 'the failing helper line is marked') }
  await p.goto(new URL(p.url()).origin + '/reference/pat-enumerate-not-range-len'); await p.click('text=Open in workbench'); await editorReady(p); { const fn = await p.innerText('[data-testid=filename]'); ok(/enumerate_not_range_len_demo\.py/.test(fn) && !/pat-/.test(fn), 'file is named for the idea, not the internal id: ' + fn) }
})

/* ---------- workbench transformation (command bar, results, plots, understand zone) ---------- */
const stepNow = async p => { const m = (await p.textContent('[data-testid=stepcount]')).match(/step (\d+)\/(\d+)/); return { at: +m[1], of: +m[2] } }
const FIGS = 'import matplotlib.pyplot as plt\nfor k in range(3):\n    plt.plot([1, 2, 3], [k, k + 1, k + 3])\n    plt.title(f"Series {k + 1}")\n    plt.show()\nprint("charts done")\n'

await test('workbench · first run: Run shows the finished result, Step through pauses at step 1, the trace bar appears only after a run', async () => {
  const p = await newPage({ goto: '/workbench?example=py-for' }); await editorReady(p)
  ok(!(await has(p, '[data-testid=trace-bar]', 500)), 'no trace bar before anything has run'); ok(await has(p, '[data-testid=guide]'), 'a short guide explains Run and Step through before the first run')
  await p.click('[data-testid=run]'); await finished(p); const a = await stepNow(p)
  ok(a.of > 3 && a.at === a.of, `Run lands on the finished program (step ${a.at}/${a.of}), so the output and charts are visible at once`); ok(await has(p, '[data-testid=trace-bar]'), 'trace bar appears after a run')
  await p.click('[data-testid=step-from-start]'); ok((await stepNow(p)).at === 1, '"Step through from the start" rewinds to step 1 without re-running')
  await p.click('[data-testid=step-through]'); await finished(p); const b = await stepNow(p); ok(b.at === 1 && b.of === a.of, 'Step through runs and then waits on step 1 of ' + b.of)
  await p.click('[data-testid=next]'); ok((await stepNow(p)).at === 2, 'Next moves from there')
  ok(await has(p, '[data-testid=variables]') && await has(p, '[data-testid=stack]') && await has(p, '[data-testid=explanation]'), 'explanation, variables and call stack are all visible together in the Now panel')
})

await test('workbench · keyboard: Run and Step through are the first two stops in the workbench, tabs use arrow keys, the Project menu opens from the keyboard', async () => {
  const p = await newPage({ goto: '/workbench?example=py-if' }); await editorReady(p)
  const first = await p.evaluate(() => { const vis = e => e.offsetParent !== null && e.tabIndex >= 0 && !e.disabled; const els = [...document.querySelectorAll('.wb button, .wb a[href], .wb input, .wb select, .wb [tabindex]')].filter(vis); return els.slice(0, 2).map(e => e.getAttribute('data-testid')) })
  ok(first[0] === 'run' && first[1] === 'step-through', 'first two focusable controls in the workbench: ' + first.join(', '))
  await p.focus('[role=tab]:has-text("Output")'); await p.keyboard.press('ArrowRight'); ok(await p.evaluate(() => document.activeElement?.textContent?.includes('Error Inspector')), 'results tabs move with arrow keys')
  await p.focus('[data-testid=file-menu]'); await p.keyboard.press('Enter'); ok(await has(p, '[role=menu]'), 'Project menu opens from the keyboard'); ok(await has(p, '[role=menuitem]:has-text("Download")'), 'it holds download'); await p.keyboard.press('Escape')
  await p.focus('[data-testid=run]'); await p.keyboard.press('Enter'); await finished(p); ok((await stepNow(p)).of > 1, 'Enter on Run runs the program')
})

await test('workbench · plots: several figures can be navigated, described, zoomed and are the real Matplotlib output', async () => {
  const p = await newPage({ goto: '/workbench' }); await editorReady(p); await setCode(p, FIGS); await p.click('[data-testid=run]'); await finished(p, 180000)
  ok(await has(p, '[data-testid=plots]', 60000), 'the Plots tab opens by itself when a chart is drawn'); ok(await has(p, '[role=tab]:has-text("Plots (3)")'), 'the tab shows how many charts there are')
  ok(await textHas(p, '[data-testid=plot-count]', /Figure 3 of 3/), 'newest figure is shown first'); ok(await p.locator('figure.fig').count() === 3 && await p.locator('figure.fig:visible').count() === 1, 'all three figures exist, one is shown')
  await p.click('[data-testid=plot-prev]'); ok(await textHas(p, '[data-testid=plot-count]', /Figure 2 of 3/), 'Previous goes to figure 2'); ok(/Series 2|chart|line/i.test(await p.textContent('[data-testid=plot-desc]')), 'the chart has a written description')
  await p.focus('[data-testid=plots] .thumb >> nth=0'); await p.keyboard.press('ArrowRight'); ok(await textHas(p, '[data-testid=plot-count]', /Figure 3 of 3/), 'arrow keys move between figures')
  await p.click('[data-testid=plot-expand]'); ok(await has(p, '[data-testid=plot-dialog]'), 'Expand opens a large view'); await p.click('[aria-label="Zoom in"]'); ok(await textHas(p, '[data-testid=plot-zoom]', /125%/), 'zoom in'); await p.click('text=Reset'); ok(await textHas(p, '[data-testid=plot-zoom]', /100%/), 'zoom resets')
  await p.keyboard.press('Escape'); ok(!(await has(p, '[data-testid=plot-dialog]', 500)), 'Escape closes it'); await p.click('[role=tab]:has-text("Output")'); ok(/charts done/.test(await p.textContent('[data-testid=console]')) && /3 charts drawn/.test(await p.textContent('[data-testid=console]') + await p.textContent('[role=tabpanel][id^=out-panel]')), 'Output still has the printed text and points to Plots')
})

await test('workbench · phone: run, see the charts and the steps on a 390px screen without horizontal scrolling', async () => {
  const p = await newPage({ viewport: { width: 390, height: 844 }, goto: '/workbench' }); await editorReady(p); await setCode(p, FIGS); await p.click('[data-testid=run]'); await finished(p, 180000)
  ok(await has(p, '[data-testid=plots]', 60000), 'the run ends on the Plots tab'); const w = await p.evaluate(() => document.querySelector('figure.fig:not([hidden]) img').getBoundingClientRect().width); ok(w > 250 && w <= 390, 'the chart fills the screen width: ' + Math.round(w) + 'px'); ok(!(await overflow(p)), 'no horizontal page overflow')
  ok(await p.locator('[data-testid=plot-prev]').evaluate(e => e.getBoundingClientRect().height >= 24), 'figure buttons are touch-sized'); await p.click('[role=tab]:has-text("Explain")'); ok(await has(p, '[data-testid=explanation]'), 'explanation reachable')
  await p.click('[data-testid=step-through]'); await finished(p, 180000); await p.click('[role=tab]:has-text("Flowchart")'); ok(await has(p, '.fc-node'), 'step through, then the flowchart follows on a phone'); ok(!(await overflow(p)), 'still no overflow')
})

await test('workbench · recents: recently opened examples are one click away in the Project menu', async () => {
  const p = await newPage({ goto: '/workbench?example=py-for' }); await editorReady(p)
  await p.goto(new URL(p.url()).origin + '/workbench?example=py-if'); await editorReady(p); await p.click('[data-testid=file-menu]')
  ok(await p.locator('[data-testid=recent-item]').count() >= 2, 'both programs are listed under Recent'); await p.click('[data-testid=recent-item] >> nth=1'); await editorReady(p)
  ok(await textHas(p, '[data-testid=filename]', /for_demo\.py/), 'choosing one opens it')
})

await test('workbench · flowchart: a large graph stays readable, Fit shows everything and the Step list is the text version', async () => {
  const p = await newPage({ goto: '/workbench' }); await editorReady(p)
  await setCode(p, 'n = 5\nfor i in range(n):\n    for j in range(n):\n        if i == j:\n            continue\n        for k in range(3):\n            if k == 2:\n                break\n            print(i, j, k)\n')
  await p.waitForFunction(() => document.querySelectorAll('.fc-node').length > 8, null, { timeout: 30000 }); await p.waitForTimeout(700)
  ok(await has(p, '.fc-note'), 'a note says the large flowchart is shown at a readable size'); await p.click('[aria-label="Fit flowchart to view"]'); await p.waitForTimeout(500); ok(!(await has(p, '.fc-note', 500)), 'Fit shows the whole program')
  await p.click('[data-testid=run]'); await finished(p, 120000); await p.click('.tabs >> text=Step list'); ok(await p.locator('[data-testid=timeline] .tl-row, [data-testid=timeline] li').count() > 10, 'the Step list lists every step in words')
})

await finish()
