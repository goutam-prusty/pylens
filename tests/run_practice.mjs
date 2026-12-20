// Verifies every practice item in the real Pyodide runtime.
//   exercises: solution + check must pass; starter + check must fail
//   projects:  files are written to /home/pyodide, main runs without error, test_*.py files pass,
//              step references (exercise / example) resolve, and every `data` name exists in public/datasets
//   node --import tsx tests/run_practice.mjs [id-prefix]
import { loadPyodide } from 'pyodide'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const { EXERCISES, PROJECTS } = await import('../src/content/practice.ts')
const { EXAMPLES } = await import('../src/lib/examples.ts')
const only = process.argv[2], root = fileURLToPath(new URL('..', import.meta.url))
const cached = path.join(root, '.cache', 'pyodide'), dir = process.env.PYODIDE_DIR || (fs.existsSync(cached) ? cached : '')
const py = await loadPyodide(dir ? { indexURL: path.resolve(dir) + path.sep } : {})
const datasets = path.join(root, 'public/datasets')
for (const f of fs.readdirSync(datasets)) py.FS.writeFile('/home/pyodide/' + f, fs.readFileSync(path.join(datasets, f), 'utf8'))
py.runPython(`
import os, sys, io, builtins, contextlib, traceback
os.environ["MPLBACKEND"] = "agg"
os.chdir("/home/pyodide")
if "/home/pyodide" not in sys.path: sys.path.insert(0, "/home/pyodide")
def _exec(code, inputs):
    ns = {"__name__": "__main__"}
    it = iter(inputs)
    real = builtins.input
    builtins.input = lambda prompt="": next(it, "")
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(code, "<practice>", "exec"), ns)
    finally:
        builtins.input = real
def _run_project(main, names):
    for m in [m for m in sys.modules if m + ".py" in names]: del sys.modules[m]
    import importlib; importlib.invalidate_caches()
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(compile(open(main).read(), main, "exec"), {"__name__": "__main__"})
    return out.getvalue()
def _run_tests(name):
    import unittest
    mod = name[:-3]
    sys.modules.pop(mod, None)
    suite = unittest.defaultTestLoader.loadTestsFromName(mod)
    res = unittest.TestResult(); suite.run(res)
    if not res.wasSuccessful():
        raise AssertionError("; ".join(t.id() + ": " + tb.strip().splitlines()[-1] for t, tb in res.failures + res.errors))
    return res.testsRun
`)
const run = (code, inputs) => { try { py.globals.get('_exec')(code, inputs ?? []); return null } catch (e) { return String(e.message).trim().split('\n').slice(-1)[0].slice(0, 140) } }
let bad = 0
const report = (ok, id, msg) => { if (!ok) bad++; console.log(ok ? 'OK  ' : 'FAIL', id.padEnd(28), msg ?? '') }
const exIds = new Set(EXERCISES.map(e => e.id)), exampleIds = new Set(EXAMPLES.map(e => e.id))
await py.loadPackage(['pandas', 'numpy', 'matplotlib'])
for (const ex of EXERCISES.filter(e => !only || e.id.startsWith(only))) {
  const t = Date.now()
  const good = run(ex.solution + '\n' + ex.check, ex.inputs)
  const poor = run(ex.starter + '\n' + ex.check, ex.inputs)
  const ms = Date.now() - t
  if (good) report(false, ex.id, `solution fails: ${good}`)
  else if (!poor) report(false, ex.id, 'starter passes the check (it must fail)')
  else report(true, ex.id, `${ms} ms | starter fails with: ${poor}`)
}
for (const p of PROJECTS.filter(p => !only || p.id.startsWith(only))) {
  const problems = []
  for (const d of p.data ?? []) if (!fs.existsSync(path.join(datasets, d))) problems.push(`missing dataset ${d}`)
  for (const s of p.steps) {
    if (s.exercise && !exIds.has(s.exercise)) problems.push(`unknown exercise ${s.exercise}`)
    if (s.example && !exampleIds.has(s.example)) problems.push(`unknown example ${s.example}`)
  }
  let out = ''
  try {
    for (const f of p.files) py.FS.writeFile('/home/pyodide/' + f.name, f.text)
    py.globals.set('NAMES', py.toPy(p.files.map(f => f.name)))
    out = py.runPython(`_run_project(${JSON.stringify(p.main)}, set(NAMES))`)
    for (const f of p.files.filter(f => /^test_.*\.py$/.test(f.name))) py.runPython(`_run_tests(${JSON.stringify(f.name)})`)
    if (!out.trim()) problems.push('main printed nothing')
  } catch (e) { problems.push(String(e.message).trim().split('\n').slice(-3).join(' | ').slice(0, 300)) }
  report(!problems.length, p.id, problems.length ? problems.join('; ') : `${p.files.length} files, ${out.split('\n').length - 1} output lines`)
}
console.log(bad ? `\n${bad} failing` : '\nall practice items verified'); process.exit(bad ? 1 : 0)
