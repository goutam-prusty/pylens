// Runs every code snippet of the PyLens content in the real Pyodide runtime (plain py.runPython, no tracer) and reports pass/fail.
//   npm ci && npm run setup:pyodide && node --import tsx tests/run_content.mjs [id-prefix]
//   PYODIDE_DIR overrides the distribution (default: .cache/pyodide)
// Structure: one `check*` function per content kind, each returns rows; add new sections (exercises, projects) as new functions below.
import { loadPyodide } from 'pyodide'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const only = process.argv[2], root = fileURLToPath(new URL('..', import.meta.url))
const cached = path.join(root, '.cache', 'pyodide'), dir = process.env.PYODIDE_DIR || (fs.existsSync(cached) ? cached : '')
if (dir && !fs.existsSync(path.join(dir, 'pyodide-lock.json'))) { console.error(`No Pyodide distribution in ${dir}. Run "npm run setup:pyodide" or fix PYODIDE_DIR.`); process.exit(1) }
const py = await loadPyodide(dir ? { indexURL: path.resolve(dir) + path.sep } : {})

/** Runs code in a fresh namespace. Returns { out, error } where error is the exception class name (or null). */
async function execute(code, inputs = []) {
  let out = ''
  py.setStdout({ batched: s => { out += s + '\n' } }); py.setStderr({ batched: () => {} })
  py.setStdin({ stdin: () => inputs.shift() ?? '' })
  const globals = py.toPy({ __name__: '__main__' })
  try { await py.loadPackagesFromImports(code); py.runPython(code, { globals }); return { out, error: null } }
  catch (e) { return { out, error: e?.type ?? String(e.message).trim().split('\n').pop().split(':')[0] , msg: String(e.message).trim().split('\n').pop() } }
  finally { globals.destroy() }
}

const rows = []
function record(id, part, pass, detail = '') { rows.push({ id, part, pass }); console.log(pass ? 'OK  ' : 'FAIL', `${id} [${part}]`.padEnd(46), detail) }

/** A snippet that must run cleanly and print something. */
async function expectClean(id, part, code, mustPrint = true) {
  const r = await execute(code)
  record(id, part, !r.error && (!mustPrint || r.out.trim().length > 0), r.error ? `${r.error}: ${r.msg}`.slice(0, 100) : r.out.trim() ? '' : 'printed nothing')
}
/** A snippet that must raise exactly `expected`. */
async function expectRaises(id, part, code, expected) {
  const r = await execute(code)
  record(id, part, r.error === expected, r.error === expected ? expected : `expected ${expected}, got ${r.error ?? 'no error'}${r.msg ? ' (' + r.msg.slice(0, 60) + ')' : ''}`)
}

// --- reference ---
async function checkReference() {
  const { REFERENCE } = await import('../src/content/reference.ts')
  for (const e of REFERENCE.filter(e => !only || e.id.startsWith(only))) {
    if (e.expectError) await expectRaises(e.id, 'snippet', e.snippet, e.expectError)
    else if (e.snippet) await expectClean(e.id, 'snippet', e.snippet)
    if (e.fixed) await expectClean(e.id, 'fixed', e.fixed, false)
  }
}
// --- end reference ---

await checkReference()
const bad = rows.filter(r => !r.pass)
console.log(`\n${rows.length - bad.length}/${rows.length} content checks passed${bad.length ? ' — failing: ' + bad.map(b => `${b.id}[${b.part}]`).join(', ') : ''}`)
process.exit(bad.length ? 1 : 0)
