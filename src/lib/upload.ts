/* Local-only file checks. Nothing here sends data anywhere: files are read with FileReader in the browser. */
export const MAX_PY = 200 * 1024, MAX_DATA = 2 * 1024 * 1024
export type Checked = { ok: true; text: string; name: string } | { ok: false; msg: string }
export async function readLocal(file: File, kind: 'py' | 'data'): Promise<Checked> {
  const name = file.name, ext = name.toLowerCase().split('.').pop() ?? ''
  const okExt = kind === 'py' ? ['py'] : ['csv', 'json', 'txt']
  if (!okExt.includes(ext)) return { ok: false, msg: `“${name}” is not a supported file type. Choose ${okExt.map(e => '.' + e).join(', ')}.` }
  if (file.size === 0) return { ok: false, msg: `“${name}” is empty.` }
  const max = kind === 'py' ? MAX_PY : MAX_DATA
  if (file.size > max) return { ok: false, msg: `“${name}” is ${(file.size / 1024).toFixed(0)} KB; the limit is ${max / 1024} KB.` }
  let text: string
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()) } catch { return { ok: false, msg: `“${name}” is not valid UTF-8 text (is it a binary file?).` } }
  if (text.includes('\u0000')) return { ok: false, msg: `“${name}” contains binary data, not text.` }
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (!text.trim()) return { ok: false, msg: `“${name}” contains only whitespace.` }
  return { ok: true, text, name }
}
export const safeName = (n: string) => n.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 60)
