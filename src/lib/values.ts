import type { Enc, Frame, Step } from './types'

export type Heap = Step['heap']
const BR: Record<string, string[]> = { list: ['[', ']'], tuple: ['(', ')'], set: ['{', '}'], frozenset: ['{', '}'] }

/** Short, readable text for a value. Objects are expanded two levels deep. */
export function txt(v: Enc, h: Heap, d = 0): string {
  if (v[0] === 'p') return v[2]
  const o = h[v[1]]; if (!o || d > 2) return '…'
  if (BR[o.k]) { const it = (o.items as Enc[]).map(x => txt(x, h, d + 1)).join(', '); return BR[o.k][0] + it + (o.more ? ', …' : '') + (o.k === 'tuple' && (o.items?.length ?? 0) === 1 ? ',' : '') + BR[o.k][1] }
  if (o.k === 'dict') return '{' + (o.items as [Enc, Enc][]).map(([a, b]) => txt(a, h, d + 1) + ': ' + txt(b, h, d + 1)).join(', ') + (o.more ? ', …' : '') + '}'
  if (o.k === 'dataframe') return `DataFrame ${o.shape?.[0]}×${o.shape?.[1]}`
  if (o.k === 'series') return `Series(${o.len}) ${o.name}`
  if (o.k === 'ndarray') return `array shape (${o.shape?.join(', ')}) ${o.dtype}`
  if (o.k === 'module') return `<module ${o.name}>`
  if (o.k === 'function') return `<function ${o.name}>`
  if (o.k === 'class') return `<class ${o.name}>`
  return `<${o.cls ?? o.name} object>`
}
export const typeOf = (v: Enc, h: Heap): string => v[0] === 'p' ? v[1] : (h[v[1]]?.cls ?? h[v[1]]?.k ?? 'object')
export const isRef = (v: Enc): v is ['r', number] => v[0] === 'r'
export const isMut = (v: Enc, h: Heap): boolean => v[0] === 'r' && !!h[v[1]]?.mut
export const isCallable = (v: Enc, h: Heap): boolean => v[0] === 'r' && ['function', 'class', 'module'].includes(h[v[1]]?.k ?? '')
export const sameVal = (a: Enc, b: Enc, ha: Heap, hb: Heap): boolean => a[0] === b[0] && (a[0] === 'p' ? a[1] === b[1] && a[2] === b[2] : a[1] === (b as ['r', number])[1] && JSON.stringify(ha[a[1]]) === JSON.stringify(hb[a[1]]))

const FRIENDLY: Record<string, string> = {
  int: 'whole number', float: 'decimal number', str: 'text', bool: 'True/False value', NoneType: 'nothing (None)',
  list: 'list', dict: 'dictionary', tuple: 'tuple', set: 'set', frozenset: 'frozen set', complex: 'complex number', function: 'function', class: 'class',
}
export const friendlyType = (t: string): string => FRIENDLY[t] ?? `${t} object`
export const article = (w: string): string => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w

/** The names that point at heap object n (qualified by function name when not global). */
export function refNames(s: Step, n: number): string[] {
  const r: string[] = []
  s.stack.forEach(f => { for (const k in f.vars) { const v = f.vars[k]; if (v[0] === 'r' && v[1] === n) r.push(f.mod ? k : `${f.name}.${k}`) } })
  return r
}
export const topFrame = (s: Step): Frame => s.stack[s.stack.length - 1]
export const globalFrame = (s: Step): Frame | undefined => s.stack.find(f => f.mod)
/** Data variables of a frame (functions and classes are listed separately). */
export function dataVars(f: Frame, h: Heap): [string, Enc][] { return Object.entries(f.vars).filter(([, v]) => !isCallable(v, h)) }
export function defs(f: Frame, h: Heap): [string, Enc][] { return Object.entries(f.vars).filter(([, v]) => isCallable(v, h)) }

export const MUTABLE_KINDS = new Set(['list', 'dict', 'set', 'instance'])
export const quoteMaybe = (s: string): string => s
