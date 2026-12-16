// Runs EVERY teaching example in the real Pyodide runtime (the same tracer.py the app uses) and reports pass/fail.
//   PYODIDE_DIR=/path/to/pyodide-0.26.4 node --import tsx tests/run_examples.mjs [id-prefix]
//   (npm i -D pyodide@0.26.4 tsx; the dist directory must contain the scientific packages, e.g. from the pyodide-0.26.4.tar.bz2 release)
import { loadPyodide } from 'pyodide'
import fs from 'node:fs'
const { EXAMPLES } = await import('../src/lib/examples.ts')
const dir = process.env.PYODIDE_DIR, only = process.argv[2], root = new URL('..', import.meta.url).pathname
const py = await loadPyodide(dir ? { indexURL: dir.endsWith('/') ? dir : dir + '/' } : {})
py.runPython(fs.readFileSync(root + 'public/tracer.py', 'utf8'))
for (const f of fs.readdirSync(root + 'public/datasets')) py.FS.writeFile('/home/pyodide/' + f, fs.readFileSync(root + 'public/datasets/' + f, 'utf8'))
let inputs = [], steps = 0, figs = 0
py.globals.set('_js_emit', s => { steps += JSON.parse(s).length }); py.globals.set('_js_emit_fig', () => { figs++ }); py.globals.set('_js_input', () => inputs.shift() ?? '')
const rows = []
for (const ex of EXAMPLES) {
  if (only && !ex.id.startsWith(only)) continue
  inputs = [...(ex.inputs ?? [])]; steps = 0; figs = 0; py.globals.set('PROG', ex.code)
  try {
    await py.loadPackagesFromImports(ex.code); py.runPython('preimport(PROG)')
    const t = Date.now(), a = JSON.parse(py.runPython('analyze(PROG)')), r = JSON.parse(py.runPython('run(PROG, 3000)'))
    const pass = a.ok && (ex.expectError ? r.error?.type === ex.expectError : !r.error)
    rows.push({ id: ex.id, pass, ms: Date.now() - t, steps, figs, nodes: a.graph?.nodes.length ?? 0, error: r.error ? `${r.error.type}: ${r.error.msg}`.slice(0, 90) : '' })
    console.log(pass ? 'OK  ' : 'FAIL', ex.id.padEnd(18), String(Date.now() - t).padStart(6) + ' ms', String(steps).padStart(5) + ' steps', figs ? figs + ' fig' : '', r.error ? '| ' + rows.at(-1).error : '')
  } catch (e) { rows.push({ id: ex.id, pass: false, error: String(e.message).slice(0, 90) }); console.log('CRASH', ex.id, String(e.message).slice(0, 120)) }
}
const bad = rows.filter(r => !r.pass); console.log(`\n${rows.length - bad.length}/${rows.length} examples run correctly${bad.length ? ' — failing: ' + bad.map(b => b.id).join(', ') : ''}`)
fs.writeFileSync(root + 'tests/examples-result.json', JSON.stringify(rows, null, 1)); process.exit(bad.length ? 1 : 0)
