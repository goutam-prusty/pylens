import { DOMAINS } from './domains'
import type { Pkg } from './types'
export type Row = Pkg & { domains: string[] }
export function allPackages(): Row[] {
  const m = new Map<string, Row>()
  for (const d of DOMAINS) for (const p of d.packages) { const r = m.get(p.name); if (r) r.domains.push(d.title); else m.set(p.name, { ...p, domains: [d.title] }) }
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name))
}
