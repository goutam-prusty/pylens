/* Shared types. Everything the Python tracer sends is plain JSON described here. */
export type Enc = ['p', string, string] | ['r', number]
export interface HeapObj { k: string; cls?: string; name?: string; items?: any[]; attrs?: [string, Enc][]; more?: number; mut?: boolean
  shape?: number[]; dtype?: string; data?: string[][] | null; cols?: string[]; dtypes?: string[]; index?: string[]; rows?: string[][]; na?: number[]; moreCols?: number; len?: number; vals?: string[] }
export interface Frame { name: string; mod: boolean; line: number; vars: Record<string, Enc>; fid: number; cls?: boolean }
/* yield / resume: a generator pausing and continuing (not returning and being called again). exit: a successful sys.exit(). */
export type EventName = 'start' | 'line' | 'call' | 'return' | 'exception' | 'yield' | 'resume' | 'exit'
export interface Step {
  event: EventName; line: number; node: string | null
  stack: Frame[]; heap: Record<string, HeapObj | null>; out: number
  ret?: Enc; exc?: string; excType?: string
  gen?: boolean; closed?: boolean; via?: 'close' | 'throw'   // a generator's frame; a generator that was close()d before finishing
}

export type NodeKind = 'start' | 'end' | 'stmt' | 'assign' | 'input' | 'output' | 'call' | 'if' | 'for' | 'while' | 'def' | 'class'
  | 'return' | 'break' | 'continue' | 'raise' | 'try' | 'except' | 'finally' | 'funcstart' | 'funcend'
export type EdgeKind = 'next' | 'true' | 'false' | 'loop' | 'back' | 'exit' | 'break' | 'return' | 'exc'
export interface GNode {
  id: string; kind: NodeKind; label: string; title: string; code: string
  line: number | null; end: number; scope: string
  br: [string, string][]; loops: string[]
  feats: string[]; uses: string[]; ucalls: string[]; methods: string[]; targets: string[]
  cond?: string; iter?: string; params?: string[]; fname?: string; prompt?: string; conv?: string
  args?: string[]; op?: string; forever?: boolean; isElif?: boolean; lhs?: string; rhs?: string
}
export interface GEdge { id: string; source: string; target: string; kind: EdgeKind; label: string | null }
export interface Graph {
  nodes: GNode[]; edges: GEdge[]; startId: string; endId: string
  lineMap: Record<string, string>; fentry: Record<string, string>; fend: Record<string, string>
  classes: Record<string, string>; scopes: { name: string; start: string; end: string; line: number; params: string[] }[]
  notes: string[]
}
export interface LintItem { line: number; end: number; code: string; data: Record<string, string> }
export interface PyError {
  kind: 'syntax' | 'runtime' | 'limit' | 'timeout' | 'worker'
  type: string; msg: string; line: number | null; col?: number | null; endLine?: number | null; endCol?: number | null; text?: string; file?: string; fileLine?: number; fileFunc?: string
  chain?: { func: string; line: number }[]
  name?: string; near?: string[]; attr?: string; otype?: string; key?: string; module?: string
}
export type Analysis = { ok: true; graph: Graph | null; lint: LintItem[]; note?: string } | { ok: false; error: PyError }
export interface Done { out: string; error: PyError | null; ins: [number, number][]; total: number; exited?: boolean }
export interface InputReq { prompt: string; line: number; out: string }
export type Level = 'beginner' | 'student' | 'teacher'
