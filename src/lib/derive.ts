import type { GNode, Step } from './types'
import type { GraphIndex } from './graph'

/* Turns the raw trace into "path" information: which flowchart edge was taken for each step, which branch,
   which loop round, call/return links and which statements were skipped. Pure and deterministic, so
   stepping backward just re-reads earlier entries. */
export type Trans = 'start' | 'next' | 'again' | 'branch' | 'loop-begin' | 'loop-back' | 'loop-enter' | 'loop-repeat' | 'loop-exit'
  | 'break' | 'call' | 'return' | 'yield' | 'resume' | 'exit' | 'exception' | 'caught' | 'jump' | 'end'
export interface Act { entries: number; closed: boolean; closedAt: number | null; hdr: string }
export interface StepInfo {
  i: number; node: string; from: string | null; edges: string[]; notTaken: string[]
  trans: Trans; branch: 'true' | 'false' | null; decision: string | null
  skipped: { lines: [number, number][]; count: number } | null
  loops: { id: string; act: Act; n: number }[] // enclosing loops, outer → inner; n = round number AT THIS STEP
  self: { id: string; act: Act; back: boolean; n: number } | null // set when the current node is a loop header; n = rounds started so far
  exitN: number | null                         // rounds a loop completed, set on the step that leaves it
  how: 'break' | 'done' | 'stopped' | null     // how a loop ended
  fid: number; depth: number; fn: string | null
  callerNode: string | null; returnTo: string | null
  exitCaught?: boolean                         // a sys.exit() that an except block goes on to handle
}
export interface VEdge { id: string; source: string; target: string; kind: 'call' | 'return' | 'exc' | 'jump'; label?: 'yield' | 'resume' }
export interface Derived {
  info: StepInfo[]; vedges: Map<string, VEdge>
  visits: Map<string, number[]>     // node id -> step indexes where it was the current node
  edgeUse: Map<string, number[]>    // edge id -> step indexes where it was taken
  excSteps: number[]
}

function mergeRanges(r: [number, number][]): [number, number][] {
  const s = [...r].sort((a, b) => a[0] - b[0]), o: [number, number][] = []
  for (const x of s) { const l = o[o.length - 1]; if (l && x[0] <= l[1] + 1) l[1] = Math.max(l[1], x[1]); else o.push([x[0], x[1]]) }
  return o
}
const isHdr = (n?: GNode) => !!n && (n.kind === 'for' || n.kind === 'while')

/** Lines (statements) that sit on one branch of a decision / loop body. */
function branchLines(gi: GraphIndex, dec: string, branch: string): { lines: [number, number][]; count: number } {
  const r: [number, number][] = []; let c = 0
  for (const n of gi.g.nodes) if (n.line != null && n.br.some(([d, b]) => d === dec && b === branch)) { r.push([n.line, n.end]); c++ }
  return { lines: mergeRanges(r), count: c }
}

export function derive(steps: Step[], gi: GraphIndex): Derived {
  const info: StepInfo[] = [], vedges = new Map<string, VEdge>(), visits = new Map<string, number[]>(), edgeUse = new Map<string, number[]>(), excSteps: number[] = []
  const lastNode = new Map<number, string>(), acts = new Map<string, Act>()
  let lastExc: { node: string; fid: number; exit?: boolean } | null = null
  const addUse = (id: string, i: number) => { const a = edgeUse.get(id); if (a) a.push(i); else edgeUse.set(id, [i]) }
  const virt = (kind: VEdge['kind'], s: string, t: string, label?: VEdge['label']) => { const id = `${(label ?? kind)[0]}:${s}>${t}`; if (!vedges.has(id)) vedges.set(id, { id, source: s, target: t, kind, label }); return id }
  let I = 0, lastClosedN: number | null = null
  const closeFrom = (fromN: GNode | undefined, node: GNode, fid: number, how: 'break' | 'done') => {
    if (!fromN) return null
    let closed: string | null = null
    for (const h of fromN.loops) if (!node.loops.includes(h) && node.id !== h) { const a = acts.get(`${h}@${fid}`); if (a) { a.closed = true; a.closedAt = I; lastClosedN = a.entries; closed = h } }
    return closed ? how : null
  }

  for (let i = 0; i < steps.length; i++) {
    I = i; lastClosedN = null
    const s = steps[i], top = s.stack[s.stack.length - 1]
    let nodeId = s.node ?? (i ? info[i - 1].node : gi.g.startId); if (!gi.node.has(nodeId)) nodeId = gi.g.startId  // stale graph: never crash
    const node = gi.node.get(nodeId)!
    const from = lastNode.get(top.fid) ?? null, fromN = from ? gi.node.get(from) : undefined
    const inf: StepInfo = { i, node: nodeId, from, edges: [], notTaken: [], trans: 'next', branch: null, decision: null, skipped: null, loops: [], self: null, exitN: null, how: null,
      fid: top.fid, depth: s.stack.length, fn: top.mod ? null : top.name, callerNode: null, returnTo: null }
    const parent = s.stack.length > 1 ? s.stack[s.stack.length - 2] : null

    if (s.event === 'start') { inf.trans = 'start'; inf.from = null }
    else if (s.event === 'call') {
      const caller = parent ? lastNode.get(parent.fid) ?? null : null
      inf.trans = 'call'; inf.from = caller; inf.callerNode = caller
      if (caller) { const v = virt('call', caller, nodeId); inf.edges.push(v); addUse(v, i) }
    } else if (s.event === 'resume') {
      const caller = parent ? lastNode.get(parent.fid) ?? null : null
      inf.trans = 'resume'; inf.from = caller; inf.callerNode = caller
      if (caller) { const v = virt('call', caller, nodeId, 'resume'); inf.edges.push(v); addUse(v, i) }
    } else if (s.event === 'yield') {
      inf.trans = 'yield'
      if (from && from !== nodeId) { const e = gi.between.get(from + '>' + nodeId); if (e) { inf.edges.push(e.id); addUse(e.id, i) } }
      const back = parent ? lastNode.get(parent.fid) ?? null : null   // the generator keeps its place; only control goes back
      if (back) { inf.returnTo = back; const v = virt('return', nodeId, back, 'yield'); inf.edges.push(v); addUse(v, i) }
    } else if (s.event === 'return') {
      inf.trans = node.kind === 'end' ? 'end' : 'return'
      if (from) { const e = gi.between.get(from + '>' + nodeId); if (e) { inf.edges.push(e.id); addUse(e.id, i) } }
      if (node.kind === 'end') closeFrom(fromN, node, top.fid, 'done')
      if (node.kind === 'funcend' && parent) {
        const back = lastNode.get(parent.fid) ?? null
        if (back) { inf.returnTo = back; const v = virt('return', nodeId, back); inf.edges.push(v); addUse(v, i) }
      }
      for (const [k, a] of acts) if (k.endsWith('@' + top.fid)) { if (!a.closed) a.closedAt = i; a.closed = true }
    } else if (s.event === 'exit') {
      inf.trans = 'exit'
      if (from && from !== nodeId) { const e = gi.between.get(from + '>' + nodeId); if (e) { inf.edges.push(e.id); addUse(e.id, i) } }
      lastExc = { node: nodeId, fid: top.fid, exit: true }
    } else if (s.event === 'exception') {
      inf.trans = 'exception'; excSteps.push(i)
      if (from && from !== nodeId) { const e = gi.between.get(from + '>' + nodeId); if (e) { inf.edges.push(e.id); addUse(e.id, i) } }
      lastExc = { node: nodeId, fid: top.fid }
    } else { // 'line'
      if (lastExc?.exit) {   // only a handler that matches SystemExit catches it: `except Exception` and `except KeyError` do not
        const takes = (h: { code: string }) => /^except\s*(:|any error|.*\b(SystemExit|BaseException)\b)/.test(h.code)
        // a bare `except:` has nothing to evaluate, so execution lands straight in its body
        const handled = node.kind === 'except' ? takes(node) : [...gi.node.values()].some(h => h.kind === 'except' && takes(h) && gi.between.has(h.id + '>' + nodeId))
        if (!handled) lastExc = null
      }   // a finally block running after sys.exit() has not caught it
      if (lastExc && (lastExc.node !== nodeId || lastExc.fid !== top.fid)) {
        inf.trans = 'caught'; inf.from = lastExc.node
        const e = gi.between.get(lastExc.node + '>' + nodeId)
        const id = e && e.kind === 'exc' ? e.id : virt('exc', lastExc.node, nodeId); inf.edges.push(id); addUse(id, i)
        lastExc = null
      } else if (!from) inf.trans = 'next'
      else if (from === nodeId) inf.trans = 'again'
      else {
        lastExc = null
        let e = gi.between.get(from + '>' + nodeId)
        if (!e) { // pass-through marker nodes without a line of their own (e.g. "finally")
          for (const o of gi.out.get(from) ?? []) { const m = gi.node.get(o.target); if (m && m.line == null && m.kind === 'finally') { const e2 = gi.between.get(o.target + '>' + nodeId); if (e2) { inf.edges.push(o.id); addUse(o.id, i); e = e2; break } } }
        }
        if (e) {
          inf.edges.push(e.id); addUse(e.id, i)
          const sibs = (gi.out.get(e.source) ?? []).filter(x => x.id !== e.id && ['true', 'false', 'loop', 'exit'].includes(x.kind))
          if (e.kind === 'true' || e.kind === 'false') {
            if (fromN?.kind === 'while') {
              const a = acts.get(`${from}@${top.fid}`)
              if (e.kind === 'true' && a) { a.entries++; inf.trans = a.entries === 1 ? 'loop-enter' : 'loop-repeat' }
              else if (a) { a.closed = true; a.closedAt = i; inf.exitN = a.entries; inf.trans = 'loop-exit'; inf.how = 'done'; if (a.entries === 0) inf.skipped = branchLines(gi, from, 'true') }
              inf.branch = e.kind; inf.decision = from; inf.notTaken = sibs.map(x => x.id)
            } else {
              inf.trans = 'branch'; inf.branch = e.kind; inf.decision = from; inf.notTaken = sibs.map(x => x.id)
              const other = branchLines(gi, from, e.kind === 'true' ? 'false' : 'true'); if (other.count) inf.skipped = other
            }
          } else if (e.kind === 'loop') {
            const a = acts.get(`${from}@${top.fid}`); if (a) { a.entries++; inf.trans = a.entries === 1 ? 'loop-enter' : 'loop-repeat' }
            inf.notTaken = sibs.map(x => x.id)
          } else if (e.kind === 'exit') {
            const a = acts.get(`${from}@${top.fid}`); if (a) { a.closed = true; a.closedAt = i; inf.exitN = a.entries; if (a.entries === 0) inf.skipped = branchLines(gi, from, 'true') }
            inf.trans = 'loop-exit'; inf.how = 'done'; inf.notTaken = sibs.map(x => x.id)
          } else if (e.kind === 'back') inf.trans = 'loop-back'
          else if (e.kind === 'break') { inf.trans = 'loop-exit'; inf.how = 'break' }
          if (!isHdr(node) && fromN) { const how = closeFrom(fromN, node, top.fid, 'break'); if (how) { if (inf.how == null) inf.how = how; if (inf.exitN == null) inf.exitN = lastClosedN; if (inf.trans === 'next') inf.trans = 'loop-exit' } }
        } else {
          inf.trans = 'jump'; const v = virt('jump', from, nodeId); inf.edges.push(v); addUse(v, i)
          if (fromN) { const how = closeFrom(fromN, node, top.fid, 'break'); if (how) { inf.how = how; inf.exitN = lastClosedN } }
        }
      }
      if (inf.trans !== 'caught') lastExc = null
    }

    // loop bookkeeping for the node we are standing on
    if (isHdr(node) && s.event !== 'call' && s.event !== 'return' && s.event !== 'yield' && s.event !== 'resume') {
      const key = `${nodeId}@${top.fid}`
      const inside = !!fromN && (fromN.loops.includes(nodeId) || from === nodeId)
      let a = acts.get(key)
      if (!a || !inside) { a = { entries: 0, closed: false, closedAt: null, hdr: nodeId }; acts.set(key, a) }
      inf.self = { id: nodeId, act: a, back: inside, n: a.entries }
      if (inf.trans === 'next' || inf.trans === 'loop-back') inf.trans = inside ? 'loop-back' : 'loop-begin'
    }
    inf.loops = node.loops.map(h => { const act = acts.get(`${h}@${top.fid}`)!; return { id: h, act, n: act?.entries ?? 0 } }).filter(x => x.act)
    if (s.event !== 'return' || node.kind !== 'funcend') lastNode.set(top.fid, nodeId)
    else lastNode.delete(top.fid)
    if (s.event === 'return' && node.kind === 'end') lastNode.delete(top.fid)
    const v = visits.get(nodeId); if (v) v.push(i); else visits.set(nodeId, [i])
    info.push(inf)
  }
  info.forEach((x, k) => { if (x.trans === 'exit' && info[k + 1]?.trans === 'caught') x.exitCaught = true })
  return { info, vedges, visits, edgeUse, excSteps }
}

/** How many entries of a sorted index list are <= i. */
export function countUpTo(a: number[] | undefined, i: number): number {
  if (!a) return 0
  let lo = 0, hi = a.length
  while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= i) lo = m + 1; else hi = m }
  return lo
}
