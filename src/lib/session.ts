import type { Example } from './examples'

/** The user's work, owned by the shell so it survives leaving the workbench (which unmounts it). */
export interface Session { nonce: number; code: string; base: string; name: string; ex?: Example; undo: string | null; userFiles: { name: string; text: string }[] }
export const isDirty = (s: { code: string; base: string } | null) => !!s && s.code !== s.base && s.code.trim() !== ''
