'use client'
import { useState, type ReactNode, type PointerEvent as PE } from 'react'
export interface LabMeta { id: string; title: string; group: string; kind: 'interactive' | 'simulation'; simple: string; tech: string; limits: string; examples: string[] }
/** Standard frame for every lab: title, plain + technical explanation, honest label, reset. */
export function LabFrame({ m, children, onReset, onOpenExample }: { m: LabMeta; children: ReactNode; onReset: () => void; onOpenExample: (id: string) => void }) {
  const [lvl, setLvl] = useState<'simple' | 'tech'>('simple')
  return (<section className="lab" data-testid={`lab-${m.id}`}>
    <header className="lab-head"><div><h2>{m.title}</h2><span className={`badge ${m.kind === 'simulation' ? 'b-sim' : 'b-viz'}`}>{m.kind === 'simulation' ? 'Guided simulation' : 'Interactive visualization · real calculations in your browser'}</span></div>
      <div className="flex items-center gap-2"><div className="seg"><button className={lvl === 'simple' ? 'on' : ''} onClick={() => setLvl('simple')}>Simple</button><button className={lvl === 'tech' ? 'on' : ''} onClick={() => setLvl('tech')}>Technical</button></div><button className="btn" onClick={onReset}>↺ Reset</button></div></header>
    <p className="lab-expl">{lvl === 'simple' ? m.simple : m.tech}</p>
    <div className="lab-body">{children}</div>
    <footer className="lab-foot"><p><b>Limits:</b> {m.limits}</p>{m.examples.length > 0 && <p><b>Run the real Python version:</b> {m.examples.map(e => <button key={e} className="link" onClick={() => onOpenExample(e)}>{e}</button>)}</p>}</footer></section>)
}
export function Slider({ label, min, max, step = 1, v, set, fmt }: { label: string; min: number; max: number; step?: number; v: number; set: (n: number) => void; fmt?: (n: number) => string }) {
  return <label className="slider"><span>{label}</span><input type="range" min={min} max={max} step={step} value={v} onChange={e => set(+e.target.value)} aria-label={label} /><output>{fmt ? fmt(v) : v}</output></label>
}
export const Tabs = ({ items, v, set }: { items: [string, string][]; v: string; set: (s: string) => void }) => <div className="seg mb-2" role="tablist">{items.map(([id, l]) => <button key={id} role="tab" aria-selected={v === id} className={v === id ? 'on' : ''} onClick={() => set(id)}>{l}</button>)}</div>
export const Stat = ({ k, v, hint }: { k: string; v: ReactNode; hint?: string }) => <div className="stat" title={hint}><span>{k}</span><b>{v}</b></div>
/** linear scale */
export const scale = (d0: number, d1: number, r0: number, r1: number) => (x: number) => r0 + (x - d0) / ((d1 - d0) || 1) * (r1 - r0)
export const extent = (a: number[], pad = 0.08) => { const lo = Math.min(...a), hi = Math.max(...a), p = (hi - lo || 1) * pad; return [lo - p, hi + p] as [number, number] }
export function ticks(lo: number, hi: number, n = 6) { const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw || 1)), s = [1, 2, 5, 10].map(m => m * p).find(m => m >= raw) ?? p, out: number[] = []; for (let t = Math.ceil(lo / s) * s; t <= hi + 1e-9; t += s) out.push(+t.toFixed(10)); return out }
export function Axis({ x0, x1, y, sx, label, n }: { x0: number; x1: number; y: number; sx: (v: number) => number; label?: string; n?: number }) {
  return <g className="axis"><line x1={sx(x0)} x2={sx(x1)} y1={y} y2={y} />{ticks(x0, x1, n).map(t => <g key={t}><line x1={sx(t)} x2={sx(t)} y1={y} y2={y + 4} /><text x={sx(t)} y={y + 16} textAnchor="middle">{t}</text></g>)}{label && <text x={(sx(x0) + sx(x1)) / 2} y={y + 32} textAnchor="middle" className="axlbl">{label}</text>}</g>
}
export function YAxis({ y0, y1, x, sy, label, n }: { y0: number; y1: number; x: number; sy: (v: number) => number; label?: string; n?: number }) {
  return <g className="axis"><line x1={x} x2={x} y1={sy(y0)} y2={sy(y1)} />{ticks(y0, y1, n).map(t => <g key={t}><line x1={x - 4} x2={x} y1={sy(t)} y2={sy(t)} /><text x={x - 7} y={sy(t) + 4} textAnchor="end">{t}</text></g>)}{label && <text transform={`translate(${x - 38},${(sy(y0) + sy(y1)) / 2}) rotate(-90)`} textAnchor="middle" className="axlbl">{label}</text>}</g>
}
/** pointer-drag helper for SVG: returns svg coordinates */
export function svgPoint(e: PE<SVGElement>, svg: SVGSVGElement | null) { if (!svg) return { x: 0, y: 0 }; const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; return { x: (e.clientX - r.left) / r.width * vb.width, y: (e.clientY - r.top) / r.height * vb.height } }
