// What the browser should receive from the Monaco CDN. Monaco compiles its own copy of DOMPurify into one of its
// files, so the lockfile's `dompurify` says nothing about what runs; these checks read the files the page loaded.
// Change these together with the Monaco version, after reviewing the advisories for the new DOMPurify.
export const EXPECTED = { monaco: '0.58.0', dompurify: '3.4.17', asset: 'min/vs/editor-CG9c2pE-.js' }

// DOMPurify's factory assigns `x.version="1.2.3",x.removed=[]`; the pair tells it apart from other version strings.
const BUNDLED = /\b([\w$]+)\.version=["'`](\d+\.\d+\.\d+)["'`],\1\.removed=\[\]/g

/** files: [{ url, body }] for every Monaco response the page received. Returns { problems, found }. */
export function checkMonacoAssets(files) {
  const problems = [], found = []
  if (!files.length) problems.push('the page loaded no Monaco files')
  for (const { url, body } of files) {
    const [, version = 'unknown', file = url] = url.match(/\/monaco-editor@([^/]+)\/([^?#]+)/) ?? []
    if (version !== EXPECTED.monaco) problems.push(`requested Monaco ${version}, expected ${EXPECTED.monaco}: ${url}`)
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
  page.on('response', r => { if (r.url().includes('/monaco-editor@')) pending.push(r.body().then(b => ({ url: r.url(), status: r.status(), bytes: b, body: b.toString('utf8') }))) })
  return () => Promise.all(pending)
}
