/** SharedArrayBuffer (blocking input()) needs cross-origin isolation. */
// PyLens does not use next/image. Turning the optimizer off removes /_next/image, where several Next.js advisories live.
export default { reactStrictMode: true, images: { unoptimized: true }, async headers() { return [{ source: '/(.*)', headers: [
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' } ] }] } }
