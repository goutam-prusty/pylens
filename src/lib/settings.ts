import type { Level } from './types'
export interface Settings { theme: 'system' | 'light' | 'dark'; level: Level; editorSize: number; motion: 'system' | 'reduce'; text: 'normal' | 'large' }
export const DEFAULTS: Settings = { theme: 'system', level: 'beginner', editorSize: 14, motion: 'system', text: 'normal' }
const KEY = 'pylens.settings.v1'
export function loadSettings(): Settings {
  try { const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>, legacy = localStorage.getItem('pylens.theme')
    const s = { ...DEFAULTS, ...raw }; if (!raw.theme && (legacy === 'light' || legacy === 'dark')) s.theme = legacy
    if (!['system', 'light', 'dark'].includes(s.theme)) s.theme = 'system'; if (!['beginner', 'student', 'teacher'].includes(s.level)) s.level = 'beginner'
    s.editorSize = Math.min(28, Math.max(11, Number(s.editorSize) || 14)); return s } catch { return DEFAULTS }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode */ } }
export const prefersDark = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
export const resolveDark = (t: Settings['theme']) => t === 'dark' || (t === 'system' && prefersDark())
/** Inline script run before first paint so the page never flashes the wrong theme. Kept in sync with loadSettings. */
export const THEME_SCRIPT = `try{var s=JSON.parse(localStorage.getItem('${KEY}')||'{}'),t=s.theme||localStorage.getItem('pylens.theme')||'system',d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var h=document.documentElement;h.classList.toggle('dark',d);if(s.motion==='reduce')h.dataset.motion='reduce';if(s.text==='large')h.dataset.text='large'}catch(e){}`
