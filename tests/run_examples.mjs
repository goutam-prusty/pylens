// Runs EVERY teaching example in the real Pyodide runtime (the same tracer.py the app uses) and reports pass/fail.
//   npm ci && npm run setup:pyodide && npm run test:examples [-- id-prefix]
//   PYODIDE_DIR overrides the distribution (default: .cache/pyodide, which setup:pyodide fills with the release that has the scientific packages)
import { loadPyodide } from 'pyodide'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const { EXAMPLES } = await import('../src/lib/examples.ts')
const only = process.argv[2], root = fileURLToPath(new URL('..', import.meta.url))
const selected = EXAMPLES.filter(ex => !only || ex.id.startsWith(only))
if (!selected.length) { console.error(`No example id starts with "${only}".`); process.exit(1) }
const cached = path.join(root, '.cache', 'pyodide'), dir = process.env.PYODIDE_DIR || (fs.existsSync(cached) ? cached : '')
if (dir && !fs.existsSync(path.join(dir, 'pyodide-lock.json'))) { console.error(`No Pyodide distribution in ${dir}. Run "npm run setup:pyodide" or fix PYODIDE_DIR.`); process.exit(1) }
if (!dir) console.warn('No full Pyodide distribution found (run "npm run setup:pyodide"); examples that need packages depend on the network.')
const py = await loadPyodide(dir ? { indexURL: path.resolve(dir) + path.sep } : {})
py.runPython(fs.readFileSync(path.join(root, 'public/tracer.py'), 'utf8'))
const datasets = path.join(root, 'public/datasets')
for (const f of fs.readdirSync(datasets)) py.FS.writeFile('/home/pyodide/' + f, fs.readFileSync(path.join(datasets, f), 'utf8'))
let inputs = [], steps = 0, figs = 0
py.globals.set('_js_emit', s => { steps += JSON.parse(s).length }); py.globals.set('_js_emit_fig', () => { figs++ }); py.globals.set('_js_input', () => inputs.shift() ?? '')
const rows = []
for (const ex of selected) {
  inputs = [...(ex.inputs ?? [])]; steps = 0; figs = 0; py.globals.set('PROG', ex.code)
  try {
    await py.loadPackagesFromImports(ex.code); py.runPython('preimport(PROG)')
    const t = Date.now(), a = JSON.parse(py.runPython('analyze(PROG)')), r = JSON.parse(py.runPython('run(PROG, 3000)'))
    const falseHint = a.lint?.find(l => l.code === 'discarded-str' || l.code === 'none-assigned')   // no shipped example makes either mistake
    const pass = a.ok && !falseHint && (ex.expectError ? r.error?.type === ex.expectError : !r.error)
    rows.push({ id: ex.id, pass, ms: Date.now() - t, steps, figs, nodes: a.graph?.nodes.length ?? 0, error: falseHint ? `false hint ${falseHint.code} on line ${falseHint.line}` : r.error ? `${r.error.type}: ${r.error.msg}`.slice(0, 90) : '' })
    console.log(pass ? 'OK  ' : 'FAIL', ex.id.padEnd(18), String(Date.now() - t).padStart(6) + ' ms', String(steps).padStart(5) + ' steps', figs ? figs + ' fig' : '', rows.at(-1).error ? '| ' + rows.at(-1).error : '')
  } catch (e) { rows.push({ id: ex.id, pass: false, error: String(e.message).slice(0, 90) }); console.log('CRASH', ex.id, String(e.message).split('\n').slice(-6).join('\n')) }
}
const bad = rows.filter(r => !r.pass); console.log(`\n${rows.length - bad.length}/${rows.length} examples run correctly${bad.length ? ' — failing: ' + bad.map(b => b.id).join(', ') : ''}`)
fs.writeFileSync(path.join(root, 'tests/examples-result.json'), JSON.stringify(rows, null, 1)); process.exit(bad.length ? 1 : 0)
