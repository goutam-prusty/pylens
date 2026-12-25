'use client'
/** Shared, accessible UI primitives. Every dialog, menu and tab list in the product goes through these so keyboard and
 *  screen-reader behaviour is implemented (and tested) once. */
import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Support, PkgStatus } from '@/content/types'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** Modal dialog: labelled, focus moves in, Tab is trapped, Escape closes, focus returns to the opener, the page behind is inert. */
let openDialogs = 0, savedOverflow = ''
export function Dialog({ title, onClose, children, footer, wide, className = '', initialFocus, testid }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean; className?: string; initialFocus?: string; testid?: string }) {
  const ref = useRef<HTMLDivElement>(null), id = useId(), opener = useRef<Element | null>(null), close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    opener.current = document.activeElement
    const root = document.getElementById('app-root'); root?.setAttribute('inert', ''); root?.setAttribute('aria-hidden', 'true')
    if (openDialogs++ === 0) savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const el = ref.current!, first = (initialFocus && el.querySelector<HTMLElement>(initialFocus)) || el.querySelector<HTMLElement>('[data-autofocus]') || el.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? el).focus()
    return () => { if (--openDialogs === 0) { root?.removeAttribute('inert'); root?.removeAttribute('aria-hidden'); document.body.style.overflow = savedOverflow } const o = opener.current as HTMLElement | null; if (o && document.contains(o)) o.focus() }
  }, [initialFocus])
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close.current(); return }
    if (e.key !== 'Tab') return
    const f = [...ref.current!.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(n => n.offsetParent !== null || n === document.activeElement)
    if (!f.length) { e.preventDefault(); return }
    const a = document.activeElement, i = f.indexOf(a as HTMLElement)
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus() } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus() }
  }
  return createPortal(
    <div className="dlg-back" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={ref} className={`dlg ${wide ? 'wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} onKeyDown={key} data-testid={testid}>
        <div className="dlg-h"><h2 id={id}>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><span aria-hidden="true">✕</span></button></div>
        <div className="dlg-b">{children}</div>{footer && <div className="dlg-f">{footer}</div>}
      </div></div>, document.body)
}

/** Button that opens a menu (role=menu). Arrow keys move, Home/End jump, Escape closes and refocuses the button. */
export function Menu({ label, children, align = 'right', className = 'btn', testid }: { label: ReactNode; children: ReactNode; align?: 'left' | 'right'; className?: string; testid?: string }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null), id = useId()
  useEffect(() => { if (!open) return; pop.current?.querySelector<HTMLElement>('[role=menuitem]:not([disabled])')?.focus()
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }; document.addEventListener('mousedown', away); return () => document.removeEventListener('mousedown', away) }, [open])
  function key(e: KeyboardEvent) {
    const items = [...(pop.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not([disabled])') ?? [])], i = items.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); btn.current?.focus() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus() } else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus() }
    else if (e.key === 'Home') { e.preventDefault(); items[0]?.focus() } else if (e.key === 'End') { e.preventDefault(); items.at(-1)?.focus() } else if (e.key === 'Tab') setOpen(false)
  }
  return (<div className="menu" ref={box}><button ref={btn} className={className} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(o => !o)} data-testid={testid}>{label}<span aria-hidden="true">▾</span></button>
    {open && <div id={id} ref={pop} role="menu" className={`menu-pop ${align === 'left' ? 'left' : ''}`} onKeyDown={key} onClick={() => { btn.current?.focus(); setOpen(false) }}>{children}</div>}</div>)
}
export const MenuItem = ({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button role="menuitem" tabIndex={-1} {...p}>{children}</button>

/** Tab list with roving tabindex and arrow-key navigation; pair with <TabPanel>. */
export function Tabs<T extends string>({ items, value, onChange, label, idBase, className = 'tabs' }: { items: { id: T; label: ReactNode; badge?: boolean; testid?: string }[]; value: T; onChange: (v: T) => void; label: string; idBase: string; className?: string }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  function key(e: KeyboardEvent) {
    const f = items.findIndex(t => refs.current[t.id] === document.activeElement), i = f >= 0 ? f : items.findIndex(t => t.id === value); let n = -1
    if (e.key === 'ArrowRight') n = (i + 1) % items.length; else if (e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length; else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = items.length - 1
    if (n >= 0) { e.preventDefault(); e.stopPropagation(); onChange(items[n].id); refs.current[items[n].id]?.focus() }
  }
  return (<div className={className} role="tablist" aria-label={label} onKeyDown={key}>{items.map(t => <button key={t.id} ref={el => { refs.current[t.id] = el }} role="tab" id={`${idBase}-tab-${t.id}`} aria-selected={value === t.id} aria-controls={`${idBase}-panel-${t.id}`} tabIndex={value === t.id ? 0 : -1} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)} data-testid={t.testid}>{t.label}{t.badge && <><i className="dot" aria-hidden="true" /><span className="sr-only"> (needs attention)</span></>}</button>)}</div>)
}
export const TabPanel = ({ idBase, id, value, children, className }: { idBase: string; id: string; value: string; children: ReactNode; className?: string }) =>
  <div role="tabpanel" id={`${idBase}-panel-${id}`} aria-labelledby={`${idBase}-tab-${id}`} hidden={value !== id} className={className} tabIndex={-1}>{value === id ? children : null}</div>

const LABEL: Record<string, string> = { ready: 'Ready', partial: 'Partial', planned: 'Planned', works: 'Works', unavailable: 'Not available' }
export const Tag = ({ kind, children }: { kind: Support | PkgStatus | 'neutral'; children?: ReactNode }) => <span className={`tag ${kind}`}>{children ?? LABEL[kind]}</span>

export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return <nav aria-label="Breadcrumb"><ol className="crumbs">{items.map((c, i) => <li key={i} aria-current={i === items.length - 1 ? 'page' : undefined}>{c.href ? <Link href={c.href}>{c.label}</Link> : c.label}</li>)}</ol></nav>
}

/* ---- read-only code with light syntax colouring (Monaco is only loaded in the workbench) ---- */
const KW = new Set('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None'.split(' '))
export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [], re = /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|[rbfRBF]{0,2}"(?:\\.|[^"\\\n])*"|[rbfRBF]{0,2}'(?:\\.|[^'\\\n])*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/gm
  let last = 0, m: RegExpExecArray | null, k = 0
  while ((m = re.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index))
    if (m[1]) out.push(<span key={k++} className="tk-c">{m[1]}</span>); else if (m[2]) out.push(<span key={k++} className="tk-s">{m[2]}</span>); else if (m[3]) out.push(<span key={k++} className="tk-n">{m[3]}</span>)
    else if (KW.has(m[4])) out.push(<span key={k++} className="tk-k">{m[4]}</span>); else out.push(m[4])
    last = m.index + m[0].length
  }
  if (last < code.length) out.push(code.slice(last)); return out
}
export function CodeBlock({ code, title, lines, actions, label, out }: { code: string; title?: string; lines?: boolean; actions?: ReactNode; label?: string; out?: boolean }) {
  const [copied, setCopied] = useState(false)
  const text = code.replace(/\n$/, ''), copy = useCallback(() => { navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }, () => {}) }, [text])
  return (<figure className={`codeblock ${out ? 'out' : ''}`} style={{ marginInline: 0 }}>
    <figcaption className="codeblock-h"><span>{title ?? (out ? 'output' : 'python')}</span><span className="sp" />{actions}{!out && <button className="btn btn-quiet" onClick={copy} aria-label={`Copy ${title ?? 'code'}`}>{copied ? 'Copied' : 'Copy'}</button>}<span className="sr-only" role="status">{copied ? 'Copied to clipboard' : ''}</span></figcaption>
    <pre tabIndex={0} aria-label={label ?? title ?? 'Code'}><code>{lines ? text.split('\n').map((l, i) => <span key={i} style={{ display: 'block' }}><span className="ln" aria-hidden="true">{i + 1}</span>{out ? l : highlight(l)}{'\n'}</span>) : out ? text : highlight(text)}</code></pre></figure>)
}

/** Announce a message to screen readers without moving focus. */
export const Live = ({ children }: { children: ReactNode }) => <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{children}</div>

export function PageHead({ eyebrow, title, lede, children }: { eyebrow?: string; title: string; lede?: ReactNode; children?: ReactNode }) {
  return <header>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1 className="h1">{title}</h1>{lede && <p className="lede">{lede}</p>}{children}</header>
}

/** Radio group (segmented control) following the ARIA pattern: one tab stop, arrow keys move and select. */
export function RadioGroup<T extends string>({ name, value, opts, set }: { name: string; value: T; opts: [T, string][]; set: (v: T) => void }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  function key(e: React.KeyboardEvent) {
    const i = opts.findIndex(o => o[0] === value); let n = -1
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % opts.length; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + opts.length) % opts.length
    if (n >= 0) { e.preventDefault(); set(opts[n][0]); refs.current[opts[n][0]]?.focus() }
  }
  return (<div className="seg" role="radiogroup" aria-label={name} onKeyDown={key}>{opts.map(([v, l]) => <button key={v} ref={el => { refs.current[v] = el }} role="radio" aria-checked={value === v} tabIndex={value === v ? 0 : -1} className={value === v ? 'on' : ''} onClick={() => set(v)}>{l}</button>)}</div>)
}
