'use client'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import type { Enc, Step } from '@/lib/types'
import { refNames, txt, isCallable } from '@/lib/values'

function Cell({ v, sel, pick, src }: { v: Enc; sel: number | null; pick: (n: number) => void; src?: boolean }) {
  return v[0] === 'r'
    ? <button data-src={src ? '1' : undefined} data-ref={v[1]} onClick={() => pick(v[1])} className={`chip ${sel === v[1] ? 'chip-sel' : ''}`}>#{v[1]}</button>
    : <span className={`lit lit-${v[1]}`}>{v[2]}</span>
}

export default function Memory({ step, prev, sel, setSel }: { step: Step; prev?: Step; sel: number | null; setSel: (n: number | null) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [ls, setLs] = useState<{ d: string; n: number }[]>([])
  const pick = (n: number) => setSel(sel === n ? null : n)
  const measure = useCallback(() => {
    const b = box.current; if (!b) return
    const R = b.getBoundingClientRect(), next: { d: string; n: number }[] = []
    b.querySelectorAll<HTMLElement>('[data-src]').forEach(el => {
      const n = Number(el.dataset.ref), c = b.querySelector<HTMLElement>(`[data-card="${n}"]`); if (!c) return
      const a = el.getBoundingClientRect(), t = c.getBoundingClientRect()
      const x1 = a.right - R.left, y1 = a.top + a.height / 2 - R.top, x2 = t.left - R.left, y2 = t.top + 16 - R.top
      next.push({ n, d: `M${x1},${y1} C${x1 + 50},${y1} ${x2 - 50},${y2} ${x2},${y2}` })
    }); setLs(next)
  }, [])
  useLayoutEffect(() => { measure(); const t = setTimeout(measure, 380); window.addEventListener('resize', measure); return () => { clearTimeout(t); window.removeEventListener('resize', measure) } }, [step, sel, measure])

  const h = step.heap, ids = Object.keys(h).filter(k => h[k] && h[k]!.k !== 'module' && !isCallable(['r', +k], h))
  const o = sel != null ? h[sel] : null
  const changed = (id: string) => !!prev?.heap[id] && JSON.stringify(prev.heap[id]) !== JSON.stringify(h[id])
  return (
    <MotionConfig reducedMotion="user">
      <div ref={box} className="relative grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-12">
        <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          {ls.map((l, k) => <path key={k + ':' + l.d} d={l.d} fill="none" strokeWidth={sel === l.n ? 2.5 : 1.3} className={`draw ${sel === l.n ? 'stroke-[#f0b35b]' : 'stroke-accent opacity-60'}`} />)}
        </svg>
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Call stack · depth {step.stack.length}</h3>
          <div className="flex flex-col-reverse gap-2">
            <AnimatePresence initial={false}>
              {step.stack.map((f, d) => (
                <motion.div key={d + f.name} layout initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                  className={`card ${d === step.stack.length - 1 ? 'border-accent' : ''}`}>
                  <div className="flex justify-between font-semibold">{f.mod ? 'Global frame' : f.name + '()'}<span className="mono text-muted">line {f.line}</span></div>
                  {Object.entries(f.vars).filter(([, v]) => !(v[0] === 'r' && h[v[1]]?.k === 'module')).map(([k, v]) => {
                    const pv = prev?.stack[d]?.vars[k], chg = !pv || txt(pv, prev!.heap) !== txt(v, h)
                    return <div key={k + txt(v, h)} className={`mono flex items-center gap-2 rounded px-1 ${prev && chg ? 'flash' : ''}`}><span className="min-w-14 text-accent">{k}</span><Cell v={v} sel={sel} pick={pick} src /></div>
                  })}
                  {d === step.stack.length - 1 && step.event === 'return' && step.ret && <div className="mono flex gap-2 px-1"><span className="min-w-14 text-muted">return</span><Cell v={step.ret} sel={sel} pick={pick} src /></div>}
                </motion.div>))}
            </AnimatePresence>
          </div>
        </div>
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Heap objects <span className="font-normal normal-case">(visualizer IDs, not memory addresses)</span></h3>
          <div className="flex flex-col gap-2">
            {!ids.length && <p className="text-sm text-muted">No objects yet. Ints, floats, strings and None are shown inline.</p>}
            <AnimatePresence initial={false}>
              {ids.map(id => { const x = h[id]!, refs = refNames(step, +id); return (
                <motion.div key={id} data-card={id} layout initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} onClick={() => setSel(sel === +id ? null : +id)}
                  className={`card cursor-pointer ${sel === +id ? 'ring-2 ring-[#f0b35b]' : ''} ${changed(id) ? 'flash' : ''}`}>
                  <div className="mono font-semibold">#{id} <span className="font-normal text-muted">{x.cls ?? x.k}</span><span className={`ml-2 rounded px-1 text-[10px] ${x.mut ? 'bg-[#f0b35b33] text-[#d99a2b]' : 'bg-[#3f8f7b22] text-[#3f8f7b]'}`}>{x.mut ? 'mutable' : 'immutable'}</span>{changed(id) && <span className="ml-2 text-xs text-[#d99a2b]">modified</span>}</div>
                  <div className="mono mt-1 break-all">{txt(['r', +id], h, 0)}</div>
                  <div className="mt-1 text-xs text-muted">{refs.length} variable ref{refs.length === 1 ? '' : 's'}: {refs.join(', ') || '—'}</div>
                </motion.div>) })}
            </AnimatePresence>
          </div>
        </div>
      </div>
      {o && sel != null && (
        <div className="card mt-4 border-accent">
          <div className="flex justify-between font-semibold">Inspector · object #{sel} <button className="text-muted" onClick={() => setSel(null)} aria-label="Close inspector">✕</button></div>
          <p className="text-xs text-muted">Type: {o.cls ?? o.k} · referenced by: {refNames(step, sel).join(', ') || 'nothing visible'} · {changed(String(sel)) ? 'changed since previous step' : 'unchanged since previous step'}</p>
          <div className="mono mt-2 flex flex-col gap-0.5">
            {o.k === 'dict' ? (o.items as [Enc, Enc][]).map(([a, b], k) => <div key={k} className="flex gap-2"><Cell v={a} sel={sel} pick={pick} /> → <Cell v={b} sel={sel} pick={pick} /></div>)
              : o.attrs ? o.attrs.map(([a, b]) => <div key={a} className="flex gap-2"><span className="text-accent">{a}</span>→<Cell v={b} sel={sel} pick={pick} /></div>)
              : o.items ? (o.items as Enc[]).map((b, k) => <div key={k} className="flex gap-2"><span className="text-muted">[{k}]</span>→<Cell v={b} sel={sel} pick={pick} /></div>)
              : <span>{o.name ?? o.k}</span>}
          </div>
        </div>)}
    </MotionConfig>)
}
