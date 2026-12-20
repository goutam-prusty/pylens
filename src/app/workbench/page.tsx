'use client'
import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { useApp, type OpenSpec } from '@/components/Providers'

const Workbench = dynamic(() => import('@/components/Workbench'), {
  ssr: false,
  loading: () => <div className="wb-loading" role="status" aria-live="polite"><div className="skeleton" style={{ height: 36 }} /><div className="skeleton" style={{ height: 320, marginTop: 8 }} /><p>Loading the editor…</p></div>,
})

/** Deep links: /workbench?example=ID, ?exercise=ID, ?project=ID, ?saved=ID, ?new */
function fromQuery(q: URLSearchParams): OpenSpec | null {
  for (const k of ['example', 'exercise', 'project', 'saved'] as const) { const v = q.get(k); if (v) return { kind: k, id: v } }
  return q.has('new') ? { kind: 'new' } : null
}

export default function WorkbenchPage() {
  const { loaded, session, dark, pres, setPres, settings, setSettings, open } = useApp()
  useEffect(() => {
    const spec = fromQuery(new URLSearchParams(window.location.search)); if (!spec) return
    window.history.replaceState(null, '', '/workbench'); open(spec)
  }, [open])
  return (<>
    <h1 className="sr-only">Workbench</h1>
    <Workbench key={loaded.nonce} loaded={loaded} session={session} dark={dark} pres={pres} setPres={setPres} level={settings.level} setLevel={level => setSettings({ level })} editorSize={settings.editorSize} />
  </>)
}
