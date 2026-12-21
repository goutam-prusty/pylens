'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useApp } from './Providers'
import { isDirty } from '@/lib/session'

export const NAV = [
  { href: '/learn', label: 'Learn', hint: 'Topics and paths' }, { href: '/workbench', label: 'Workbench', hint: 'Write and step through code' },
  { href: '/reference', label: 'Reference', hint: 'Look things up' }, { href: '/practice', label: 'Practice', hint: 'Exercises and projects' }, { href: '/ecosystem', label: 'Ecosystem', hint: 'Data, ML, web, automation' },
]
const active = (path: string, href: string) => path === href || path.startsWith(href + '/') || (href === '/learn' && (path.startsWith('/examples') || path.startsWith('/labs')))

const Mark = () => <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7.5" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M16.5 16.5 23 23" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /><path d="M7 11h8M11 7v8" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" /></svg>

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), { dark, toggleTheme, setPalette, setSettingsOpen, pres, setPres, session } = useApp(), [menu, setMenu] = useState(false), main = useRef<HTMLElement>(null)
  const bench = path === '/workbench', first = useRef(true)
  useEffect(() => { if (!bench && pres) setPres(false) }, [bench, pres, setPres]) // presentation mode only exists on the workbench
  useEffect(() => { setMenu(false); if (first.current) { first.current = false; return } /* move focus to the new page so keyboard and screen-reader users start at its top */ const h = main.current?.querySelector<HTMLElement>('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: false }) } else main.current?.focus() }, [path])
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (isDirty(session.current)) { e.preventDefault(); e.returnValue = '' } }; window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f) }, [session])
  useEffect(() => { if (!menu) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [menu])
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (<div id="app-root">
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>Skip to main content</a>
    {!pres && <header className={`hdr ${bench ? 'wide' : ''}`}><div className="hdr-in">
      <Link href="/" className="brand" aria-label="PyLens home"><Mark />PyLens</Link>
      <nav className="nav" aria-label="Primary">{NAV.map(n => <Link key={n.href} href={n.href} aria-current={active(path, n.href) ? 'page' : undefined}>{n.label}</Link>)}</nav>
      <div className="hdr-tools">
        <button className="search-btn" onClick={() => setPalette(true)} aria-label="Search" aria-keyshortcuts="Control+K Meta+K" data-testid="open-search"><span aria-hidden="true">⌕</span><span>Search</span><kbd aria-hidden="true">{isMac ? '⌘K' : 'Ctrl K'}</kbd></button>
        <button className="icon-btn" onClick={toggleTheme} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} data-testid="theme"><span aria-hidden="true">{dark ? '☀' : '☾'}</span></button>
        <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Settings" data-testid="open-settings"><span aria-hidden="true">⚙</span></button>
        <button className="icon-btn menu-btn" aria-expanded={menu} aria-controls="mnav" onClick={() => setMenu(m => !m)}><span aria-hidden="true">{menu ? '✕' : '☰'}</span> Menu</button>
      </div></div>
      {menu && <nav id="mnav" className="mnav" aria-label="Primary (mobile)">{NAV.map(n => <Link key={n.href} href={n.href} aria-current={active(path, n.href) ? 'page' : undefined}>{n.label}<small>{n.hint}</small></Link>)}<Link href="/projects">Saved work<small>In this browser</small></Link><Link href="/about">About<small>Capabilities and limits</small></Link></nav>}
    </header>}
    <main id="main" ref={main} tabIndex={-1} style={{ outline: 'none' }}>{children}</main>
    {!bench && <footer className="ftr"><div className="ftr-in">
      <div><b style={{ color: 'var(--ink)', fontFamily: 'var(--serif)', fontSize: 18 }}>PyLens</b><p style={{ margin: '6px 0 0', maxWidth: '34ch' }}>Learn, explore and work with Python. It runs in your browser: your code and data are never uploaded.</p></div>
      <nav aria-label="Learn and look up"><h2>Learn</h2><ul><li><Link href="/learn">Topics and paths</Link></li><li><Link href="/examples">All examples</Link></li><li><Link href="/labs">Interactive labs</Link></li><li><Link href="/practice">Practice</Link></li></ul></nav>
      <nav aria-label="Work and explore"><h2>Work</h2><ul><li><Link href="/workbench">Workbench</Link></li><li><Link href="/projects">Saved work</Link></li><li><Link href="/reference">Reference</Link></li><li><Link href="/ecosystem">Ecosystem</Link></li></ul></nav>
      <nav aria-label="About"><h2>About</h2><ul><li><Link href="/about">Capabilities and limits</Link></li><li><Link href="/about#accessibility">Accessibility</Link></li><li><Link href="/about#browsers">Browser support</Link></li><li><Link href="/learn/coverage">Syllabus coverage</Link></li></ul></nav>
    </div></footer>}
  </div>)
}
