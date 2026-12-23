'use client'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from './ui'
import type { Fig } from '@/lib/runtime'

/** Plots: every figure Matplotlib has produced so far, one at a time, with a navigator, fit/actual size and an expand-and-zoom view.
 *  The figures are real Matplotlib PNGs rendered in the worker. Each carries a text description (its alt text), shown beside it. */
export default function Plots({ figs, running }: { figs: Fig[]; running: boolean }) {
  const [i, setI] = useState(0), [touched, setTouched] = useState(false), [actual, setActual] = useState(false), [big, setBig] = useState(false), [zoom, setZoom] = useState(100)
  const n = figs.length, at = Math.min(i, Math.max(0, n - 1)), f = figs[at]
  useEffect(() => { if (!touched && n) setI(n - 1) }, [n, touched])   // follow the newest figure until the reader navigates themselves
  useEffect(() => { if (!n) { setTouched(false); setI(0) } }, [n])
  const root = useRef<HTMLDivElement>(null)
  const go = (k: number) => { setTouched(true); setI(Math.max(0, Math.min(n - 1, k))) }
  const label = (g: Fig, k: number) => `Figure ${k + 1}${g.title ? `: ${g.title}` : ''}`
  if (!n) return (<div className="plots-empty" data-testid="plots-empty"><p><b>{running ? 'Waiting for a chart…' : 'No charts yet.'}</b></p>
    <p className="muted">Charts appear here when your program calls <code>plt.show()</code>. They are drawn by real Matplotlib, so they match what Python would produce.</p></div>)
  return (<div className="plots" data-testid="plots" ref={root} onKeyDown={e => { if (e.target instanceof HTMLElement && /INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1) } }}>
    <div className="plots-bar">
      <button className="btn" onClick={() => go(at - 1)} disabled={at <= 0} aria-label="Previous figure" data-testid="plot-prev"><span aria-hidden="true">‹</span></button>
      <span className="plots-title" data-testid="plot-count" aria-live="polite">Figure {at + 1} of {n}{f.title ? ` · ${f.title}` : ''}</span>
      <button className="btn" onClick={() => go(at + 1)} disabled={at >= n - 1} aria-label="Next figure" data-testid="plot-next"><span aria-hidden="true">›</span></button>
      <span className="plots-gap" />
      <button className="btn" onClick={() => setActual(a => !a)} aria-pressed={actual} title="Switch between fitting the panel and the picture’s own size">{actual ? 'Fit to panel' : 'Actual size'}</button>
      <button className="btn" onClick={() => { setZoom(100); setBig(true) }} data-testid="plot-expand"><span aria-hidden="true">⤢</span> Expand</button></div>
    {n > 1 && <div className="plots-thumbs" role="group" aria-label="All figures">{figs.map((g, k) => <button key={k} className={`thumb ${k === at ? 'on' : ''}`} aria-pressed={k === at} aria-label={label(g, k)} onClick={() => go(k)}><img src={'data:image/png;base64,' + g.png} alt="" /></button>)}</div>}
    <div className="plots-stage" tabIndex={0} role="region" aria-label="Chart">{figs.map((g, k) => <figure key={k} className={`fig plot ${actual ? 'actual' : ''}`} hidden={k !== at}>
      <img src={'data:image/png;base64,' + g.png} alt={g.alt || g.title || 'Matplotlib figure'} />
      <figcaption>Rendered by real Matplotlib{g.title ? ` · ${g.title}` : ''}</figcaption></figure>)}</div>
    <details className="plots-desc" open><summary>Description of this chart</summary><p data-testid="plot-desc">{f.alt || f.title || 'A Matplotlib figure with no description. Add a title with plt.title(...) to give it one.'}</p></details>
    {big && <Dialog title={label(f, at)} onClose={() => setBig(false)} wide testid="plot-dialog"
      footer={<div className="plots-zoom"><button className="btn" onClick={() => setZoom(z => Math.max(25, z - 25))} aria-label="Zoom out" disabled={zoom <= 25}>−</button><span aria-live="polite" data-testid="plot-zoom">{zoom}%</span><button className="btn" onClick={() => setZoom(z => Math.min(400, z + 25))} aria-label="Zoom in" disabled={zoom >= 400}>+</button><button className="btn" onClick={() => setZoom(100)}>Reset</button><span className="plots-gap" /><button className="btn-primary" onClick={() => setBig(false)}>Close</button></div>}>
      <div className="plots-big" tabIndex={0} aria-label="Chart, scrollable"><img src={'data:image/png;base64,' + f.png} alt={f.alt || f.title || 'Matplotlib figure'} style={{ width: `${zoom}%`, maxWidth: zoom <= 100 ? '100%' : 'none' }} /></div>
      <p className="muted small" style={{ margin: '8px 0 0' }}>{f.alt}</p></Dialog>}</div>)
}
