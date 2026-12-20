'use client'
import { useState } from 'react'
import { LAB_BY_ID } from '@/labs'
import { LabFrame } from '@/labs/ui'
import { useApp } from './Providers'
export default function LabView({ id }: { id: string }) {
  const { open } = useApp(), [key, setKey] = useState(0), [pres, setPres] = useState(false), L = LAB_BY_ID.get(id)!
  return (<div className={pres ? 'lab-pres' : ''} data-testid="lab-view">
    <p style={{ textAlign: 'right', margin: '0 0 8px' }}><button className="btn" onClick={() => { setPres(p => !p); if (!pres) document.documentElement.requestFullscreen?.().catch(() => {}); else document.fullscreenElement && document.exitFullscreen?.() }} data-testid="lab-present" aria-pressed={pres}>{pres ? 'Exit presentation' : 'Present full screen'}</button></p>
    <LabFrame key={key + L.id} m={L} onReset={() => setKey(k => k + 1)} onOpenExample={eid => open({ kind: 'example', id: eid })}><L.C open={eid => open({ kind: 'example', id: eid })} /></LabFrame></div>)
}
