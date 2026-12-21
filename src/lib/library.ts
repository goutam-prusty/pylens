/** Saved work: projects kept in this browser (localStorage). Nothing is uploaded. Every call is safe when storage is unavailable or full. */
import type { SFile } from './session'
export interface SavedProject { id: string; name: string; updated: number; main: string; files: SFile[]; data: SFile[] }
const KEY = 'pylens.projects.v1', DRAFT = 'pylens.draft.v1', LIMIT = 2_000_000
export type Result = { ok: true } | { ok: false; msg: string }
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d } catch { return d } }
const write = (k: string, v: unknown): Result => {
  try { const s = JSON.stringify(v); if (s.length > LIMIT) return { ok: false, msg: 'This is too large to keep in the browser (limit about 2 MB). Remove large data files first.' }; localStorage.setItem(k, s); return { ok: true } }
  catch { return { ok: false, msg: 'The browser would not store this (private mode or storage full). Download your files instead.' } }
}
export const listProjects = (): SavedProject[] => read<SavedProject[]>(KEY, []).filter(p => p && typeof p.id === 'string' && Array.isArray(p.files)).sort((a, b) => b.updated - a.updated)
export const getProject = (id: string) => listProjects().find(p => p.id === id)
export function saveProject(p: SavedProject): Result { const all = listProjects().filter(q => q.id !== p.id); return write(KEY, [{ ...p, updated: Date.now() }, ...all]) }
export function removeProject(id: string): Result { return write(KEY, listProjects().filter(p => p.id !== id)) }
export const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export interface Draft { name: string; code: string; modules: SFile[]; active: string; updated: number; savedId?: string; data?: SFile[] }
export const loadDraft = (): Draft | null => { const d = read<Draft | null>(DRAFT, null); return d && typeof d.code === 'string' ? d : null }
export const saveDraft = (d: Draft) => { write(DRAFT, d) }
export const clearDraft = () => { try { localStorage.removeItem(DRAFT) } catch { /* ignore */ } }
