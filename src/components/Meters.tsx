'use client'
import { useProgress } from './Actions'
/** "3 of 5 practice items done" for a topic or path, from local progress. Renders nothing until something was completed. */
export function PracticeMeter({ ids }: { ids: string[] }) {
  const p = useProgress(), n = ids.filter(i => p.done.includes(i)).length
  if (!ids.length) return null
  return <span title="Practice completed in this browser">{n}/{ids.length} practice done</span>
}
export function LessonSeen({ id }: { id: string }) { const p = useProgress(); return p.seen.includes(id) ? <span className="tag neutral">Opened</span> : null }
