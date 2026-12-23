import dagre from '@dagrejs/dagre'
import type { GEdge, GNode, Graph } from './types'

/* ---------- lookup helpers over a static graph ---------- */
export interface GraphIndex {
  g: Graph; node: Map<string, GNode>; out: Map<string, GEdge[]>; inn: Map<string, GEdge[]>; between: Map<string, GEdge>
}
export function indexGraph(g: Graph): GraphIndex {
  const node = new Map(g.nodes.map(n => [n.id, n])), out = new Map<string, GEdge[]>(), inn = new Map<string, GEdge[]>(), between = new Map<string, GEdge>()
  for (const e of g.edges) {
    ;(out.get(e.source) ?? out.set(e.source, []).get(e.source)!).push(e)
    ;(inn.get(e.target) ?? inn.set(e.target, []).get(e.target)!).push(e)
    if (!between.has(e.source + '>' + e.target)) between.set(e.source + '>' + e.target, e)
  }
  return { g, node, out, inn, between }
}

/* ---------- node geometry (estimated from text; the SVG shapes stretch to fit) ---------- */
export const CH = 7.1 // px per character at 12.5px UI font
export interface Dim { w: number; h: number }
export function nodeDim(n: GNode): Dim {
  const len = n.label.length
  switch (n.kind) {
    case 'start': case 'end': return { w: 104, h: 40 }
    case 'funcstart': case 'funcend': return { w: Math.max(120, Math.min(250, len * CH + 44)), h: 40 }
    case 'if': { const w = Math.max(168, Math.min(290, len * CH + 90)); return { w, h: len * CH > 150 ? 104 : 88 } }
    case 'for': case 'while': { const w = Math.max(168, Math.min(280, len * CH + 56)); return { w, h: 60 } }
    default: {
      const w = Math.max(132, Math.min(240, len * CH + 40)), cpl = Math.floor((w - 28) / CH), lines = Math.min(3, Math.ceil(len / cpl))
      return { w, h: 28 + lines * 16 }
    }
  }
}

/* ---------- layout ---------- */
export interface LNode { id: string; x: number; y: number; w: number; h: number }
export interface LEdge { id: string; points: { x: number; y: number }[]; lx: number; ly: number }
export interface ScopeBox { name: string; x: number; y: number; w: number; h: number }
export interface Layout { nodes: Map<string, LNode>; edges: Map<string, LEdge>; scopes: ScopeBox[]; width: number; height: number }

/** Layout tuning. Exported so tests/tools can compare variants by edge crossings (see docs/FLOWCHART.md). */
export const layoutOptions: Record<string, unknown> = { rankdir: 'TB', nodesep: 46, ranksep: 46, edgesep: 24, marginx: 20, marginy: 20, ranker: 'network-simplex' }
function layoutOne(nodes: GNode[], edges: GEdge[]) {
  const d = new dagre.graphlib.Graph({ multigraph: true })
  d.setGraph({ ...layoutOptions })
  d.setDefaultEdgeLabel(() => ({}))
  for (const n of nodes) { const s = nodeDim(n); d.setNode(n.id, { width: s.w, height: s.h }) }
  for (const e of edges) d.setEdge(e.source, e.target, { width: e.label ? e.label.length * 6.4 + 14 : 0, height: e.label ? 18 : 0, labelpos: 'c', minlen: 1 }, e.id)
  dagre.layout(d)
  return d
}

/* diamonds / hexagons: pull edge end points from the bounding box onto the visible outline */
function snap(p: { x: number; y: number }, n: LNode, kind: string, toward: { x: number; y: number }) {
  if (kind !== 'if') return p
  const cx = n.x, cy = n.y, dx = toward.x - cx, dy = toward.y - cy
  if (!dx && !dy) return p
  const t = 1 / (Math.abs(dx) / (n.w / 2) + Math.abs(dy) / (n.h / 2))
  return { x: cx + dx * t, y: cy + dy * t }
}

export function layoutGraph(g: Graph): Layout {
  const nodes = new Map<string, LNode>(), edges = new Map<string, LEdge>(), scopes: ScopeBox[] = []
  const byScope = new Map<string, GNode[]>()
  for (const n of g.nodes) (byScope.get(n.scope) ?? byScope.set(n.scope, []).get(n.scope)!).push(n)
  const nodeById = new Map(g.nodes.map(n => [n.id, n]))
  const order = ['main', ...[...byScope.keys()].filter(k => k !== 'main')]
  let ox = 0, oy = 0, mainW = 0, maxX = 0, maxY = 0
  order.forEach((scope, idx) => {
    const ns = byScope.get(scope); if (!ns) return
    const ids = new Set(ns.map(n => n.id)), es = g.edges.filter(e => ids.has(e.source) && ids.has(e.target))
    const d = layoutOne(ns, es), gr = d.graph() as { width: number; height: number }
    const px = idx === 0 ? 0 : mainW + 90, py = idx === 0 ? 0 : oy
    for (const n of ns) {
      const p = d.node(n.id) as { x: number; y: number; width: number; height: number }
      nodes.set(n.id, { id: n.id, x: p.x + px, y: p.y + py, w: p.width, h: p.height })
    }
    for (const e of es) {
      const ed = d.edge({ v: e.source, w: e.target, name: e.id }) as { points: { x: number; y: number }[]; x?: number; y?: number }
      let pts = ed.points.map(q => ({ x: q.x + px, y: q.y + py }))
      const s = nodes.get(e.source)!, t = nodes.get(e.target)!
      if (pts.length >= 2) {
        pts = [...pts]
        pts[0] = snap(pts[0], s, nodeById.get(e.source)!.kind, pts[1])
        pts[pts.length - 1] = snap(pts[pts.length - 1], t, nodeById.get(e.target)!.kind, pts[pts.length - 2])
      }
      edges.set(e.id, { id: e.id, points: pts, lx: (ed.x ?? pts[Math.floor(pts.length / 2)].x - px) + px, ly: (ed.y ?? pts[Math.floor(pts.length / 2)].y - py) + py })
    }
    if (idx === 0) mainW = gr.width
    else {
      scopes.push({ name: scope, x: px - 6, y: py - 6, w: gr.width + 12, h: gr.height + 12 })
      oy = py + gr.height + 70
    }
    maxX = Math.max(maxX, px + gr.width); maxY = Math.max(maxY, py + gr.height)
  })
  void ox
  return { nodes, edges, scopes, width: maxX, height: maxY }
}

/* ---------- path building ---------- */
export type Pt = { x: number; y: number }
/** Smooth path through points: straight segments with rounded corners. */
export function roundedPath(pts: Pt[], r = 14): string {
  if (pts.length < 2) return ''
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1]
    const l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(c.x - b.x, c.y - b.y), k = Math.min(r, l1 / 2, l2 / 2)
    if (k < 1) { d += `L${b.x},${b.y}`; continue }
    const p1 = { x: b.x + (a.x - b.x) * k / l1, y: b.y + (a.y - b.y) * k / l1 }, p2 = { x: b.x + (c.x - b.x) * k / l2, y: b.y + (c.y - b.y) * k / l2 }
    d += `L${p1.x},${p1.y}Q${b.x},${b.y} ${p2.x},${p2.y}`
  }
  const z = pts[pts.length - 1]; return d + `L${z.x},${z.y}`
}

/** A curved connector between two node boxes (used for call / return / jump edges drawn at run time). */
export function connector(a: LNode, b: LNode, bend = 0): { d: string; mx: number; my: number } {
  const right = b.x > a.x + (a.w + b.w) / 2 - 10, left = b.x < a.x - (a.w + b.w) / 2 + 10
  let s: Pt, t: Pt, c1: Pt, c2: Pt
  if (right || left) {
    const dir = right ? 1 : -1
    s = { x: a.x + dir * a.w / 2, y: a.y + bend }; t = { x: b.x - dir * b.w / 2, y: b.y + bend }
    const k = Math.max(40, Math.abs(t.x - s.x) / 2); c1 = { x: s.x + dir * k, y: s.y }; c2 = { x: t.x - dir * k, y: t.y }
  } else {
    const down = b.y >= a.y
    if (Math.abs(b.y - a.y) < 4 && Math.abs(b.x - a.x) < 4) { s = { x: a.x + a.w / 2, y: a.y }; t = { x: a.x + a.w / 2, y: a.y + 1 }; c1 = { x: s.x + 60, y: s.y - 40 }; c2 = { x: s.x + 60, y: s.y + 40 } }
    else {
      s = { x: a.x - a.w / 2, y: a.y }; t = { x: b.x - b.w / 2, y: b.y }
      const k = 60 + Math.abs(b.y - a.y) * 0.1; c1 = { x: s.x - k, y: s.y + (down ? 20 : -20) }; c2 = { x: t.x - k, y: t.y + (down ? -20 : 20) }
    }
  }
  const d = `M${s.x},${s.y}C${c1.x},${c1.y} ${c2.x},${c2.y} ${t.x},${t.y}`
  return { d, mx: (s.x + 3 * c1.x + 3 * c2.x + t.x) / 8, my: (s.y + 3 * c1.y + 3 * c2.y + t.y) / 8 }
}
