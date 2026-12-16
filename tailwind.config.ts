import type { Config } from 'tailwindcss'
export default { darkMode: 'class', content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: { colors: { bg: 'var(--bg)', panel: 'var(--panel)', line: 'var(--line)', ink: 'var(--ink)', muted: 'var(--muted)', accent: 'var(--accent)', ok: 'var(--ok)', bad: 'var(--bad)' } } }, plugins: [] } satisfies Config
