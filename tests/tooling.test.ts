// Guards for the developer tooling: the example runner, declared dependencies, ignore rules and the browser assertions.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { builtinModules } from 'node:module'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const pkg = JSON.parse(read('package.json'))
const declared: Record<string, string> = { ...pkg.dependencies, ...pkg.devDependencies }

// Copies just what the runner reads into a directory whose name needs URL escaping.
function runnerInAwkwardPath(args: string[]) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pylens '))
  const dir = path.join(tmp, 'clone with space #1')
  try {
    for (const p of ['package.json', 'tests/run_examples.mjs', 'src/lib', 'public/tracer.py', 'public/datasets'])
      fs.cpSync(path.join(ROOT, p), path.join(dir, p), { recursive: true })
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction')
    const env = { ...process.env, PYODIDE_DIR: '' }
    return spawnSync(process.execPath, ['--import', 'tsx', 'tests/run_examples.mjs', ...args], { cwd: dir, env, encoding: 'utf8', timeout: 120_000 })
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
}

test('example runner works when the project path contains spaces and URL characters', () => {
  const r = runnerInAwkwardPath(['py-hello'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /1\/1 examples run correctly/)
})

test('example runner fails when the filter matches no example', () => {
  const r = runnerInAwkwardPath(['no-such-example'])
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout + r.stderr, /no example id starts with "no-such-example"/i)
})

test('every package imported by tests and scripts is declared in package.json', () => {
  const missing: string[] = []
  for (const dir of ['tests', 'scripts']) for (const f of fs.readdirSync(path.join(ROOT, dir)).filter(f => /\.(mjs|ts)$/.test(f))) {
    for (const m of read(`${dir}/${f}`).matchAll(/^\s*import\s+(?:[^'"\n]+\s+from\s+)?['"]([^'"]+)['"]/gm)) {
      const spec = m[1]
      if (spec.startsWith('.') || spec.startsWith('node:') || builtinModules.includes(spec)) continue
      const name = spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/')
      if (!declared[name]) missing.push(`${dir}/${f}: ${name}`)
    }
  }
  assert.deepEqual(missing, [])
})

test('Pyodide is pinned to the same version the app loads in the browser', () => {
  const used = read('public/worker.js').match(/pyodide\/v([\d.]+)\//)![1]
  assert.equal(declared.pyodide, used)
})

test('browser tests are pinned to the Monaco version the app loads', async () => {
  const { MONACO_VERSION } = await import('../src/lib/monaco')
  const locked = JSON.parse(read('package-lock.json')).packages['node_modules/monaco-editor'].version
  const installed = JSON.parse(read('node_modules/monaco-editor/package.json')).version
  assert.deepEqual({ declared: declared['monaco-editor'], locked, installed }, { declared: MONACO_VERSION, locked: MONACO_VERSION, installed: MONACO_VERSION })
  assert.match(read('src/components/CodeEditor.tsx'), /loader\.config\(\{ paths: \{ vs: monacoBase\(\) \} \}\)/, 'the editor must load the pinned version, not the loader default')
})

test('the expected browser assets match the pinned version and the installed package', async () => {
  const { MONACO_VERSION } = await import('../src/lib/monaco')
  const { EXPECTED, checkMonacoAssets } = await import('./monaco_asset.mjs')
  assert.equal(EXPECTED.monaco, MONACO_VERSION)
  const locked = JSON.parse(read('package-lock.json')).packages['node_modules/dompurify'].version
  assert.deepEqual([locked, JSON.parse(read('node_modules/dompurify/package.json')).version], [EXPECTED.dompurify, EXPECTED.dompurify])
  const url = `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/${EXPECTED.asset}`
  assert.deepEqual(checkMonacoAssets([{ url, status: 200, body: read('node_modules/monaco-editor/' + EXPECTED.asset) }]).problems, [])
})

test('the asset check rejects a wrong or unidentifiable DOMPurify, a second copy and a wrong Monaco', async () => {
  const { EXPECTED, checkMonacoAssets } = await import('./monaco_asset.mjs')
  const file = (body: string, version = EXPECTED.monaco) => ({ url: `https://cdn.jsdelivr.net/npm/monaco-editor@${version}/${EXPECTED.asset}`, status: 200, body })
  const purify = (v: string) => `e.version="${v}",e.removed=[],`
  const problems = (...files: { url: string; status: number; body: string }[]) => checkMonacoAssets(files).problems.join('\n')
  assert.equal(problems(file(purify(EXPECTED.dompurify))), '')
  assert.match(problems(file(purify('3.2.7'))), /bundles DOMPurify 3\.2\.7/)
  assert.match(problems(file(`e.version="${EXPECTED.dompurify}"`)), /identified 0/)
  assert.match(problems(file(purify(EXPECTED.dompurify) + purify('3.2.7'))), /identified 2/)
  assert.match(problems(file(purify(EXPECTED.dompurify), '0.55.1')), /requested Monaco 0\.55\.1/)
  assert.match(problems(), /loaded no Monaco files/)
})

test('the asset check rejects unsuccessful HTTP responses, whatever their body says', async () => {
  const { EXPECTED, checkMonacoAssets } = await import('./monaco_asset.mjs')
  const url = `https://cdn.jsdelivr.net/npm/monaco-editor@${EXPECTED.monaco}/${EXPECTED.asset}`
  const body = `e.version="${EXPECTED.dompurify}",e.removed=[],`
  const check = (status: number) => checkMonacoAssets([{ url, status, body }])
  for (const status of [200, 203]) assert.deepEqual(check(status).problems, [], `HTTP ${status}`)
  for (const status of [302, 304, 404, 500]) {
    const { problems, found } = check(status)
    assert.ok(problems.includes(`HTTP ${status} for ${url}`), `HTTP ${status}: ${problems.join(' | ') || 'accepted'}`)
    assert.deepEqual(found, [], `the body of an HTTP ${status} response must not count as an asset`)
  }
  // a good editor file does not excuse another Monaco file that failed
  const other = url.replace(EXPECTED.asset, 'min/vs/loader.js')
  assert.deepEqual(checkMonacoAssets([{ url, status: 200, body }, { url: other, status: 404, body: '' }]).problems, [`HTTP 404 for ${other}`])
})

test('recording keeps the status of a response whose body cannot be read, such as a redirect', async () => {
  const { recordMonaco } = await import('./monaco_asset.mjs')
  let deliver: (r: unknown) => void = () => {}
  const loaded = recordMonaco({ on: (_: string, fn: typeof deliver) => { deliver = fn } } as never)
  const url = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.0.0/min/vs/loader.js'
  deliver({ url: () => url, status: () => 302, body: () => Promise.reject(new Error('Response body is unavailable for redirect responses')) })
  assert.deepEqual((await loaded()).map(f => [f.url, f.status, f.body]), [[url, 302, '']])
})

test('browser-test tools are pinned to exact versions', () => {
  for (const name of ['playwright', 'monaco-editor']) assert.match(declared[name] ?? '', /^\d+\.\d+\.\d+$/, name)
})

// Reports whole matching lines as "number: text", so a match late in a long line is not lost.
const e2eLines = (match: (line: string) => boolean) => read('tests/e2e.mjs').split('\n')
  .flatMap((l, i) => (match(l) ? [`${i + 1}: ${l.trim().slice(0, 90)}`] : []))

const ignored = (p: string) => {
  const r = spawnSync('git', ['check-ignore', '--no-index', '-q', p], { cwd: ROOT })
  assert.ok(r.status === 0 || r.status === 1, `git check-ignore failed for ${p}`)
  return r.status === 0
}

test('generated files are git-ignored', () => {
  const generated = ['public/__pycache__/tracer.cpython-313.pyc', 'tests/__pycache__/x.cpython-313.pyc', 'scripts/x.pyc',
    'tsconfig.tsbuildinfo', 'tests/examples-result.json', 'e2e-output/e2e-results.json', 'test-results/x', 'playwright-report/index.html', '.cache/pyodide/pyodide.js']
  assert.deepEqual(generated.filter(p => !ignored(p)), [])
})

test('source fixtures and committed reference data are not ignored', () => {
  const kept = ['tests/fixtures.json', 'tests/reference.json', 'public/datasets/students.csv', 'public/tracer.py', 'next-env.d.ts', '.env.example', 'package-lock.json']
  assert.deepEqual(kept.filter(ignored), [])
})

test('no browser assertion is made unconditionally true', () => {
  assert.deepEqual(e2eLines(l => /\|\|\s*true\b/.test(l) || /\bok\(.*\|\|.*\.count\(\)\)\s*>\s*0/.test(l)), [])
})

test('failed browser actions are never silently swallowed', () => {
  assert.deepEqual(e2eLines(l => /\.(click|setInputFiles|fill|press)\([^)]*\)\.catch\(/.test(l)), [])
})

// Checks what npm actually resolved, including nested copies, not what package.json asks for.
test('no locked copy of next or sharp is in a known critical range', () => {
  // next: fixes through the 2026-12-15 release. sharp: GHSA-2464-fhr4-w9xw asks for 0.35.5 or later.
  const floors: Record<string, string> = { next: '15.5.31', sharp: '0.35.5' }
  const lock: Record<string, { version: string }> = JSON.parse(read('package-lock.json')).packages
  for (const [name, floor] of Object.entries(floors)) {
    const copies = Object.entries(lock).filter(([p]) => p.endsWith(`node_modules/${name}`))
    assert.ok(copies.length, `${name} is missing from the lockfile`)
    for (const [p, { version }] of copies)
      assert.ok(version.localeCompare(floor, 'en', { numeric: true }) >= 0, `${p} is ${version}, needs ${floor} or later`)
  }
})
