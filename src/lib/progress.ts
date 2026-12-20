/** Lightweight, local-only progress: which practice items were completed and which lessons were opened. */
const KEY = 'pylens.progress.v1'
export interface Progress { done: string[]; seen: string[] }
export const readProgress = (): Progress => { try { const p = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return { done: Array.isArray(p.done) ? p.done : [], seen: Array.isArray(p.seen) ? p.seen : [] } } catch { return { done: [], seen: [] } } }
export function mark(kind: 'done' | 'seen', id: string) { try { const p = readProgress(); if (!p[kind].includes(id)) { p[kind].push(id); localStorage.setItem(KEY, JSON.stringify(p)); window.dispatchEvent(new Event('pylens-progress')) } } catch { /* storage unavailable */ } }
