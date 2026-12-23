'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ReactFlow, ReactFlowProvider, Handle, Position, useReactFlow, useStore, MarkerType, type Node, type Edge, type NodeProps, type EdgeProps } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { GNode, GEdge } from '@/lib/types'
import { connector, layoutGraph, roundedPath, type GraphIndex, type Layout } from '@/lib/graph'
import { countUpTo, type Derived, type StepInfo } from '@/lib/derive'

type FD = { n: GNode; st: 'idle' | 'seen' | 'cur' | 'err'; visits: number; iter: string; w: number; h: number; wait: boolean; dead: boolean }
const ICON: Record<string, string> = { start: '▶', end: '■', input: '⌨', output: '▤', raise: '⚠', return: '↩', break: '⤓', continue: '⟲', funcstart: 'ƒ', funcend: 'ƒ', for: '↻', while: '↻', try: '🛡', except: '✚', def: 'ƒ', class: '◇', call: '⇢' }
function Shape({ kind, w, h }: { kind: string; w: number; h: number }) {
  const p = (pts: string) => <polygon points={pts} className="fc-shape" />
  if (kind === 'if') return <svg className="fc-svg" width={w} height={h}>{p(`${w / 2},2 ${w - 2},${h / 2} ${w / 2},${h - 2} 2,${h / 2}`)}</svg>
  if (kind === 'for' || kind === 'while') return <svg className="fc-svg" width={w} height={h}>{p(`22,2 ${w - 22},2 ${w - 2},${h / 2} ${w - 22},${h - 2} 22,${h - 2} 2,${h / 2}`)}</svg>
  if (kind === 'input' || kind === 'output') { const s = kind === 'input' ? 14 : -14; return <svg className="fc-svg" width={w} height={h}>{p(kind === 'input' ? `${s},2 ${w - 2},2 ${w - s},${h - 2} 2,${h - 2}` : `2,2 ${w - 14},2 ${w - 2},${h - 2} 14,${h - 2}`)}</svg> }
  return null
}
function FNode({ data }: NodeProps<Node<FD>>) {
  const { n, st, visits, iter, w, h, wait, dead } = data, shaped = ['if', 'for', 'while', 'input', 'output'].includes(n.kind)
  const pill = ['start', 'end', 'funcstart', 'funcend'].includes(n.kind)
  return (
    <div className={`fc-node k-${n.kind} s-${st} ${shaped ? 'shaped' : ''} ${pill ? 'pill' : ''} ${dead ? 'dead' : ''}`} style={{ width: w, height: h }} title={n.code} data-node={n.id} data-line={n.line ?? ''}>
      <Handle type="target" position={Position.Top} className="fc-h" /><Handle type="source" position={Position.Bottom} className="fc-h" />
      <Shape kind={n.kind} w={w} h={h} />
      <div className="fc-body">{ICON[n.kind] && <span className="fc-ico" aria-hidden>{ICON[n.kind]}</span>}<span className="fc-txt">{n.label}</span></div>
      {n.line != null && <span className="fc-line">L{n.line}</span>}
      {visits > 1 && <span className="fc-badge" title="times this step ran so far">×{visits}</span>}
      {iter && <span className="fc-iter">{iter}</span>}
      {wait && <span className="fc-wait">waiting for input…</span>}
    </div>)
}
type ED = { d: string; lx: number; ly: number; label: string | null; kind: string; state: 'idle' | 'taken' | 'active' | 'skipped'; virt: boolean }
function FEdge({ id, data, markerEnd }: EdgeProps<Edge<ED>>) {
  const e = data!, glyph = e.kind === 'true' ? '✓ ' : e.kind === 'false' ? '✗ ' : e.kind === 'back' ? '↻ ' : ''
  return (<g className={`fc-edge e-${e.kind} st-${e.state} ${e.virt ? 'virt' : ''}`} data-edge={id}>
    <path d={e.d} className="fc-path-bg" /><path id={`p-${id}`} d={e.d} className="fc-path" markerEnd={markerEnd} />
    {e.state === 'active' && <circle r="4.5" className="fc-dot"><animateMotion dur="1.1s" repeatCount="indefinite" path={e.d} /></circle>}
    {e.label && <foreignObject x={e.lx - 36} y={e.ly - 11} width="72" height="22" style={{ overflow: 'visible' }}><div className={`fc-lbl l-${e.kind}`}>{glyph}{e.label}</div></foreignObject>}
  </g>)
}
function Scope({ data }: NodeProps<Node<{ name: string; w: number; h: number }>>) { return <div className="fc-scope" style={{ width: data.w, height: data.h }}><span>function {data.name}</span></div> }
const nodeTypes = { fc: FNode, scope: Scope }, edgeTypes = { fe: FEdge }

function Camera({ x, y, follow, tick }: { x: number; y: number; follow: boolean; tick: number }) {
  const rf = useReactFlow(), [w, h] = useStore(s => [s.width, s.height])
  useEffect(() => {
    if (!follow || !w) return
    const v = rf.getViewport(), sx = x * v.zoom + v.x, sy = y * v.zoom + v.y, padX = w * .18, padY = h * .18
    if (sx < padX || sx > w - padX || sy < padY || sy > h - padY) rf.setCenter(x, y, { zoom: Math.min(Math.max(v.zoom, .75), 1.15), duration: 450 })
  }, [x, y, follow, tick]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
/* Fit shows the whole graph. A large graph fitted into a small panel shrinks its labels past reading (measured: nested loops of
   ~12 nodes fit at ~40%), so on load a graph that would be below READABLE starts at READABLE, top-aligned, with a note. The Fit button
   always shows the whole program, and the Step list is the text version. */
const READABLE = .6
function Fit({ nonce, sig }: { nonce: number; sig: string }) {
  const rf = useReactFlow(), [w, h] = useStore(s => [s.width, s.height]), last = useRef(nonce), applied = useRef(''), [note, setNote] = useState(false)
  useEffect(() => { if (!w || !h || applied.current === nonce + '|' + sig) return; const explicit = nonce !== last.current
    const t = setTimeout(() => {
      const nodes = rf.getNodes().filter(n => n.type === 'fc'); if (!nodes.length) return
      last.current = nonce; applied.current = nonce + '|' + sig
      const b = rf.getNodesBounds(nodes), fitZ = Math.min(w / (b.width * 1.24), h / (b.height * 1.24), 1.1)
      if (!explicit && fitZ < READABLE) { rf.setViewport({ x: w / 2 - (b.x + b.width / 2) * READABLE, y: 20 - b.y * READABLE, zoom: READABLE }, { duration: 200 }); setNote(true) }
      else { rf.fitView({ padding: .12, duration: 250, maxZoom: 1.1 }); setNote(false) } }, 60)
    return () => clearTimeout(t) }, [nonce, sig, w, h]) // eslint-disable-line react-hooks/exhaustive-deps
  return note ? <div className="fc-note" role="note">Large flowchart, shown at 60% so labels stay readable. <b>Fit</b> shows everything. The <b>Step list</b> tab is the text version.</div> : null
}

export interface FlowProps { gi: GraphIndex; d: Derived; info: StepInfo[]; cur: number; follow: boolean; fitNonce: number; waitingNode: string | null; errNode: string | null; onNode: (id: string) => void; big?: boolean }
/* panActivationKeyCode is off: React Flow claims Space for panning unless focus is in an input or contenteditable, and Monaco's
   input element is neither, so Space could not be typed in the editor. Dragging the background still pans. */
function Inner({ gi, d, info, cur, follow, fitNonce, waitingNode, errNode, onNode }: FlowProps) {
  const lay: Layout = useMemo(() => layoutGraph(gi.g), [gi])
  const inf = info[cur], ek = useRef(0)
  const nodes = useMemo(() => {
    const out: Node[] = lay.scopes.map(s => ({ id: 'scope:' + s.name, type: 'scope', position: { x: s.x, y: s.y }, data: { name: s.name, w: s.w, h: s.h }, width: s.w, height: s.h, measured: { width: s.w, height: s.h }, draggable: false, selectable: false, zIndex: -1 }))
    for (const n of gi.g.nodes) { const p = lay.nodes.get(n.id); if (!p) continue
      const visits = countUpTo(d.visits.get(n.id), cur), isCur = inf?.node === n.id, loopIt = inf && (inf.self?.id === n.id ? inf.self.n : inf.loops.find(l => l.id === n.id)?.n)
      const hasRun = visits > 0, reachable = n.kind === 'start' || n.kind === 'funcstart' || gi.inn.get(n.id)?.length
      /* `measured` must be set. React Flow is given new node objects on every step, and without it each one discards the handle
         positions it had measured: every edge vanished until a ResizeObserver reported again, and if the next step landed between
         that report and the repaint, the edges never came back (issue #11). */
      out.push({ id: n.id, type: 'fc', position: { x: p.x - p.w / 2, y: p.y - p.h / 2 }, draggable: false, width: p.w, height: p.h, measured: { width: p.w, height: p.h },
        data: { n, st: errNode === n.id && isCur ? 'err' : isCur ? 'cur' : hasRun ? 'seen' : 'idle', visits, iter: (n.kind === 'for' || n.kind === 'while') && hasRun && inf?.self?.id === n.id ? (inf.self.n ? `${inf.self.n} done` : 'starting') : '', w: p.w, h: p.h, wait: waitingNode === n.id && isCur, dead: !reachable } satisfies FD })
      void loopIt }
    return out }, [gi, lay, d, cur, inf, errNode, waitingNode])
  const edges = useMemo(() => {
    const out: Edge[] = [], active = new Set(inf?.edges ?? []), skip = new Set(inf?.notTaken ?? [])
    const mk = (id: string, src: string, tgt: string, dd: string, lx: number, ly: number, label: string | null, kind: string, virt: boolean) => {
      const used = countUpTo(d.edgeUse.get(id), cur) > 0, state: ED['state'] = active.has(id) ? 'active' : skip.has(id) ? 'skipped' : used ? 'taken' : 'idle'
      out.push({ id, source: src, target: tgt, type: 'fe', data: { d: dd, lx, ly, label, kind, state, virt } satisfies ED, markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: state === 'active' ? '#f2b01e' : state === 'taken' ? '#3f8f7b' : state === 'skipped' ? '#c9604f' : '#8b97a8' }, zIndex: state === 'active' ? 5 : 1 })
    }
    for (const e of gi.g.edges as GEdge[]) { const le = lay.edges.get(e.id); if (!le || le.points.length < 2) continue; mk(e.id, e.source, e.target, roundedPath(le.points), le.lx, le.ly, e.label, e.kind, false) }
    let bend = 0
    for (const v of d.vedges.values()) { if (countUpTo(d.edgeUse.get(v.id), cur) === 0) continue; const a = lay.nodes.get(v.source), b = lay.nodes.get(v.target); if (!a || !b) continue
      const c = connector(a, b, (bend++ % 3) * 6 - 6); mk(v.id, v.source, v.target, c.d, c.mx, c.my, v.label ?? (v.kind === 'call' ? 'call' : v.kind === 'return' ? 'return' : v.kind === 'exc' ? 'error' : null), v.kind === 'exc' ? 'exc' : v.kind, true) }
    return out }, [gi, lay, d, cur, inf])
  const p = inf ? lay.nodes.get(inf.node) : undefined
  return (
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} nodesDraggable={false} nodesConnectable={false} panActivationKeyCode={null} minZoom={.15} maxZoom={1.6} fitView fitViewOptions={{ padding: .12, maxZoom: 1.1 }}
      onNodeClick={(_, n) => n.type === 'fc' && onNode(n.id)} proOptions={{ hideAttribution: false }} aria-label="Program flowchart">
      {p && <Camera x={p.x} y={p.y} follow={follow} tick={cur} />}<Fit nonce={fitNonce} sig={String(gi.g.nodes.length)} />
    </ReactFlow>)
}
export default function Flowchart(props: FlowProps) { return <div className={`fc-wrap ${props.big ? 'big' : ''}`} data-testid="flowchart"><ReactFlowProvider><Inner {...props} /></ReactFlowProvider></div> }
