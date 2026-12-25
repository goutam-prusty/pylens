// Automated accessibility audit (axe-core, WCAG 2.0/2.1/2.2 A+AA rules) of every major screen, in both themes, desktop and phone.
// Automated rules catch only part of WCAG; see docs/ACCESSIBILITY.md for what is and is not covered.
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { test, ok, newPage, finish, editorReady, run, setCode, finished, BASE } from './lib/browser.mjs'
const axeSrc = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
async function audit(p, label) {
  await p.evaluate(axeSrc)
  const r = await p.evaluate(tags => window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] }), TAGS)
  const v = r.violations.map(x => `${x.id} (${x.impact}) ×${x.nodes.length}: ${x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' ; ')}`)
  ok(v.length === 0, `${label}: ${v.join(' || ')}`)
}
const PAGES = ['/', '/learn', '/learn/advanced-language', '/learn/coverage', '/paths/python-from-zero', '/examples', '/examples/py-gen-basic', '/labs', '/reference', '/reference/err-nameerror', '/practice', '/practice/ex-greet', '/ecosystem', '/ecosystem/data-analysis', '/projects', '/about']
for (const [theme, vpName, viewport] of [['light', 'desktop', { width: 1280, height: 800 }], ['dark', 'desktop', { width: 1280, height: 800 }], ['light', 'phone', { width: 390, height: 844 }], ['dark', 'phone', { width: 390, height: 844 }]]) {
  await test(`axe: content pages · ${theme} · ${vpName}`, async () => {
    const p = await newPage({ viewport, colorScheme: theme })
    for (const u of PAGES) { await p.goto(BASE + u); await p.waitForSelector('h1', { timeout: 30000 }); await p.waitForTimeout(400); ok(!/could not be found/.test(await p.innerText('body')), `${u} exists`); await audit(p, u) }
  })
  await test(`axe: workbench, dialogs and palette · ${theme} · ${vpName}`, async () => {
    const p = await newPage({ viewport, colorScheme: theme, goto: '/workbench?example=py-gen-basic' }); await editorReady(p); await audit(p, 'workbench before run')
    await run(p); await audit(p, 'workbench after run')
    await p.locator('#m-tab-code').click().catch(() => {}) // phone layout: back to the editor tab
    await p.click('[data-testid=file-menu]'); await p.waitForSelector('[role=menu]'); await audit(p, 'file menu open'); await p.keyboard.press('Escape')
    await p.click('[data-testid=add-file]'); await p.waitForSelector('[role=dialog]'); await audit(p, 'add-file dialog'); await p.keyboard.press('Escape')
    await p.keyboard.press('Control+k'); await p.waitForSelector('[role=combobox]'); await p.keyboard.type('list'); await p.waitForSelector('[role=option]'); await audit(p, 'search palette'); await p.keyboard.press('Escape')
    await p.click('[data-testid=open-settings]'); await p.waitForSelector('[role=dialog]'); await audit(p, 'settings dialog')
    const r = await newPage({ viewport, colorScheme: theme, goto: '/workbench' }); await editorReady(r); await setCode(r, 'import matplotlib.pyplot as plt\nplt.plot([1, 2, 3])\nplt.title("Line")\nplt.show()\nplt.bar([1, 2], [3, 4])\nplt.title("Bars")\nplt.show()\n'); await r.click('[data-testid=run]'); await finished(r, 180000); await r.waitForSelector('[data-testid=plots]', { timeout: 60000 }); await audit(r, 'plots tab, two figures')
    await r.click('[data-testid=plot-expand]'); await r.waitForSelector('[data-testid=plot-dialog]'); await audit(r, 'plots expand dialog'); await r.keyboard.press('Escape')
    await r.click('[data-testid=step-from-start]'); await r.locator(vpName === 'phone' ? '#m-tab-list' : '.tabs >> text=Step list').first().click(); await audit(r, 'step list, stepping from the start')
    const q = await newPage({ viewport, colorScheme: theme, goto: '/workbench?exercise=ex-greet' }); await editorReady(q); await q.click('[data-testid=check]'); await q.waitForSelector('[data-testid=check-result] .bad'); await audit(q, 'exercise coach with failed check')
  })
}
await finish()
