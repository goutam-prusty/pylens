/** Recently opened examples and programs, kept in this browser only (localStorage). */
export type Recent = { kind: 'example' | 'saved'; id: string; title: string; at: number }
const KEY = 'pylens.recents.v1'
export function readRecents(): Recent[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter(r => r && typeof r.id === 'string' && typeof r.title === 'string').slice(0, 8) : [] } catch { return [] }
}
export function recordRecent(r: Omit<Recent, 'at'>, max = 5) {
  try { const all = [{ ...r, at: Date.now() }, ...readRecents().filter(x => !(x.kind === r.kind && x.id === r.id))].slice(0, max); localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* private mode: recents are a convenience */ }
}
