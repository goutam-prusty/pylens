// The Monaco build the editor loads from the CDN. The `monaco-editor` dev dependency must be the same version,
// because the browser tests serve that package in place of the CDN (tests/tooling.test.ts checks this).
export const MONACO_VERSION = '0.55.1'
export const monacoBase = () => `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/vs`
