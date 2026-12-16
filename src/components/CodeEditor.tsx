'use client'
import { useEffect, useRef } from 'react'
import Editor, { loader, type OnMount } from '@monaco-editor/react'
import { monacoBase } from '@/lib/monaco'
import type { LintItem, PyError } from '@/lib/types'

loader.config({ paths: { vs: monacoBase() } })

export interface EdProps { value: string; onChange: (v: string) => void; readOnly: boolean; dark: boolean; cur: number | null; prev: number | null; err: number | null; syntax: PyError | null; lint: LintItem[]; fontSize: number }
export default function CodeEditor(p: EdProps) {
  const ed = useRef<Parameters<OnMount>[0] | null>(null), mo = useRef<Parameters<OnMount>[1] | null>(null), deco = useRef<ReturnType<Parameters<OnMount>[0]['createDecorationsCollection']> | null>(null)
  const onMount: OnMount = (e, m) => { ed.current = e; mo.current = m; deco.current = e.createDecorationsCollection([]); paint() }
  const paint = () => {
    const e = ed.current, m = mo.current; if (!e || !m || !deco.current) return
    const d: { range: unknown; options: Record<string, unknown> }[] = [], R = (l: number) => new m.Range(l, 1, l, 1)
    if (p.prev) d.push({ range: R(p.prev), options: { isWholeLine: true, className: 'ed-prev', glyphMarginClassName: 'ed-g-prev', glyphMarginHoverMessage: { value: 'Line that just ran' } } })
    if (p.cur) d.push({ range: R(p.cur), options: { isWholeLine: true, className: p.err === p.cur ? 'ed-err' : 'ed-cur', glyphMarginClassName: p.err === p.cur ? 'ed-g-err' : 'ed-g-cur', glyphMarginHoverMessage: { value: 'Line about to run' } } })
    if (p.err && p.err !== p.cur) d.push({ range: R(p.err), options: { isWholeLine: true, className: 'ed-err', glyphMarginClassName: 'ed-g-err' } })
    deco.current.set(d as never)
    if (p.cur) e.revealLineInCenterIfOutsideViewport(p.cur)
    const mk = [] as { severity: number; message: string; startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number }[]
    if (p.syntax?.line) mk.push({ severity: m.MarkerSeverity.Error, message: `${p.syntax.type}: ${p.syntax.msg}`, startLineNumber: p.syntax.line, startColumn: p.syntax.col ?? 1, endLineNumber: p.syntax.endLine ?? p.syntax.line, endColumn: p.syntax.endCol ?? 1000 })
    for (const l of p.lint) mk.push({ severity: m.MarkerSeverity.Info, message: 'Possible mistake: ' + l.code, startLineNumber: l.line, startColumn: 1, endLineNumber: l.end, endColumn: 1000 })
    const model = e.getModel(); if (model) m.editor.setModelMarkers(model, 'pylens', mk)
  }
  useEffect(paint) // eslint-disable-line react-hooks/exhaustive-deps
  // occurrencesHighlight is off because Monaco 0.55.1 starts a 50 ms task for it on every cursor move or focus and never
  // handles that task's promise, so closing the editor in that window throws an uncaught "Canceled". Selecting a word
  // still highlights its other occurrences. Monaco 0.58.0 handles the promise, so revisit this when upgrading.
  return (<Editor height="100%" language="python" value={p.value} theme={p.dark ? 'vs-dark' : 'light'} onChange={v => p.onChange(v ?? '')} onMount={onMount}
    options={{ readOnly: p.readOnly, occurrencesHighlight: 'off', minimap: { enabled: false }, fontSize: p.fontSize, glyphMargin: true, scrollBeyondLastLine: false, automaticLayout: true, lineNumbersMinChars: 3, tabSize: 4, wordWrap: 'on', padding: { top: 8 }, ariaLabel: 'Python code editor' }} />)
}
