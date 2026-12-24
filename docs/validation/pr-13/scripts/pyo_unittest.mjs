import { loadPyodide } from 'pyodide'
import path from 'node:path'
const root = process.cwd(), idx = path.join(root, '.cache/pyodide')
const py = await loadPyodide({ indexURL: idx })
py.FS.mkdirTree('/repo'); py.mountNodeFS('/repo', root)
const out = await py.runPythonAsync(`
import sys, unittest, io
sys.path[:0] = ['/repo/tests', '/repo/public']
print(sys.version)
buf = io.StringIO()
suite = unittest.defaultTestLoader.discover('/repo/tests')
r = unittest.TextTestRunner(stream=buf, verbosity=0).run(suite)
print(buf.getvalue()[-1500:]); print('RAN', r.testsRun, 'FAIL', len(r.failures), 'ERR', len(r.errors), 'SKIP', len(r.skipped))
`)
