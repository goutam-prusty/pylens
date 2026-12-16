// Downloads the full Pyodide release (core + scientific wheels) into .cache/pyodide for the example runner and browser tests.
//   npm run setup:pyodide
// The version follows the pinned `pyodide` package; the archive is checked against the hash below before it is unpacked.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const SHA256 = { '0.26.4': 'f6ee209650babf1669f1a9560a5f89f66c0d38aacc2d5b8cd8b4dd6a7537cba9' }
const root = fileURLToPath(new URL('..', import.meta.url))
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).devDependencies.pyodide
const cache = path.join(root, '.cache'), target = path.join(cache, 'pyodide'), stamp = path.join(target, '.version')
const fail = msg => { console.error('setup:pyodide: ' + msg); process.exit(1) }

if (fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === version) { console.log(`Pyodide ${version} is already in ${target}`); process.exit(0) }
if (!SHA256[version]) fail(`no recorded SHA-256 for Pyodide ${version}; add it to scripts/setup_pyodide.mjs`)

const name = `pyodide-${version}.tar.bz2`, url = `https://github.com/pyodide/pyodide/releases/download/${version}/${name}`
const archive = path.join(cache, name), staging = path.join(cache, 'unpack')
fs.mkdirSync(cache, { recursive: true })
console.log('Downloading ' + url)
const res = await fetch(url).catch(e => fail(`download failed: ${e.cause?.message ?? e.message}`))
if (!res.ok) fail(`download failed: HTTP ${res.status}`)
await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(archive))
const hash = createHash('sha256'); for await (const chunk of fs.createReadStream(archive)) hash.update(chunk)
const got = hash.digest('hex')
if (got !== SHA256[version]) { fs.rmSync(archive); fail(`SHA-256 mismatch for ${name}: got ${got}`) }

// unpack beside the target and rename at the end, so an interrupted run is never mistaken for a complete one
fs.rmSync(staging, { recursive: true, force: true }); fs.mkdirSync(staging)
const tar = spawnSync('tar', ['-xjf', path.join('..', name)], { cwd: staging, stdio: 'inherit' })
if (tar.status !== 0) fail(`could not unpack ${archive}${tar.error ? ': ' + tar.error.message : ''}`)
fs.rmSync(target, { recursive: true, force: true }); fs.renameSync(path.join(staging, 'pyodide'), target)
fs.writeFileSync(stamp, version)
fs.rmSync(staging, { recursive: true, force: true }); fs.rmSync(archive)
console.log(`Pyodide ${version} is ready in ${target}`)
