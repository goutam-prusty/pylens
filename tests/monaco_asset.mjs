// What the browser should receive from the Monaco CDN. Monaco compiles its own copy of DOMPurify into one of its
// files, so the lockfile's `dompurify` says nothing about what runs; these checks read the files the page loaded.
// Change these together with the Monaco version, after reviewing the advisories for the new DOMPurify.
export const EXPECTED = { monaco: '0.58.0', dompurify: '3.4.17', asset: 'min/vs/editor-CG9c2pE-.js' }

// DOMPurify's factory assigns `x.version="1.2.3",x.removed=[]`; the pair tells it apart from other version strings.
const BUNDLED = /\b([\w$]+)\.version=["'`](\d+\.\d+\.\d+)["'`],\1\.removed=\[\]/g

// any 2xx; redirects and errors are not assets, whatever their body says
const succeeded = status => status >= 200 && status < 300

/** files: [{ url, status, body }] for every Monaco response the page received. Returns { problems, found }. */
export function checkMonacoAssets(files) {
  const problems = [], found = []
  if (!files.length) problems.push('the page loaded no Monaco files')
  for (const { url, status, body } of files) {
    const [, version = 'unknown', file = url] = url.match(/\/monaco-editor@([^/]+)\/([^?#]+)/) ?? []
    if (version !== EXPECTED.monaco) problems.push(`requested Monaco ${version}, expected ${EXPECTED.monaco}: ${url}`)
    if (!succeeded(status)) { problems.push(`HTTP ${status} for ${url}`); continue }
    for (const m of body.matchAll(BUNDLED)) found.push({ file, dompurify: m[2] })
  }
  if (found.length !== 1) problems.push(`expected one bundled DOMPurify in the loaded files, identified ${found.length}`)
  for (const f of found) {
    if (f.dompurify !== EXPECTED.dompurify) problems.push(`${f.file} bundles DOMPurify ${f.dompurify}, expected ${EXPECTED.dompurify}`)
    if (f.file !== EXPECTED.asset) problems.push(`DOMPurify came from ${f.file}, expected ${EXPECTED.asset}`)
  }
  return { problems, found }
}

/** Records every Monaco response of a page; call the result once the editor is up. */
export function recordMonaco(page) {
  const pending = []
  page.on('response', r => {
    if (!r.url().includes('/monaco-editor@')) return
    const status = r.status(), keep = b => ({ url: r.url(), status, bytes: b, body: b.toString('utf8') })
    // an unsuccessful response is reported by its status; its body may be unreadable (redirects) and is not needed
    const read = succeeded(status) ? r.body().then(keep) : Promise.resolve(keep(Buffer.alloc(0)))
    // Every test page records, but only one test awaits the result. If another page closes while its body is being read, that
    // rejection must not crash the whole run as unhandled. `read` itself stays rejected, so a test that does await it still fails.
    read.catch(() => {})
    pending.push(read)
  })
  return () => Promise.all(pending)
}
