import type { Example } from './examples'
import type { Exercise, Project } from '@/content/types'

export interface SFile { name: string; text: string }
/** The user's work, owned by the app shell so it survives leaving the workbench (which unmounts it).
 *  `code`/`name` are the file that is run and traced; `modules` are further .py files in the same folder it can import. */
export interface Session {
  nonce: number; code: string; base: string; name: string; ex?: Example; undo: string | null; userFiles: SFile[]
  modules: SFile[]; baseModules: SFile[]; active: string; exercise?: Exercise; project?: Project; savedId?: string
}
export const sameFiles = (a: SFile[], b: SFile[]) => a.length === b.length && a.every((f, i) => f.name === b[i].name && f.text === b[i].text)
export const isDirty = (s: { code: string; base: string; modules?: SFile[]; baseModules?: SFile[] } | null) => !!s && (s.code !== s.base || !sameFiles(s.modules ?? [], s.baseModules ?? []))

/** What the workbench should open. `nonce` makes each request distinct, so reopening the same program starts it afresh. */
export interface Loaded { code: string; name: string; example?: Example; nonce: number; modules?: SFile[]; exercise?: Exercise; project?: Project; savedId?: string; userFiles?: SFile[]; restored?: boolean /* opened from an autosaved draft: it counts as unsaved */ }
