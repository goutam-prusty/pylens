'use client'
import { useEffect, useRef } from 'react'
import Editor, { loader, type OnMount } from '@monaco-editor/react'
import { monacoBase } from '@/lib/monaco'
import type { LintItem, PyError } from '@/lib/types'
import { lintMessage } from '@/lib/errors'

loader.config({ paths: { vs: monacoBase() } })

export interface EdProps { value: string; path?: string; onChange: (v: string) => void; readOnly: boolean; dark: boolean; cur: number | null; prev: number | null; err: number | null; syntax: PyError | null; lint: LintItem[]; fontSize: number; goto?: { line: number; n: number } | null }
export default function CodeEditor(p: EdProps) {
  const ed = useRef<Parameters<OnMount>[0] | null>(null), mo = useRef<Parameters<OnMount>[1] | null>(null), deco = useRef<ReturnType<Parameters<OnMount>[0]['createDecorationsCollection']> | null>(null), lastGoto = useRef(0)
  const onMount: OnMount = (e, m) => { ed.current = e; mo.current = m; deco.current = e.createDecorationsCollection([]); paint() }
  const paint = () => {
    const e = ed.current, m = mo.current; if (!e || !m || !deco.current) return
    const d: { range: unknown; options: Record<string, unknown> }[] = [], R = (l: number) => new m.Range(l, 1, l, 1)
    if (p.prev) d.push({ range: R(p.prev), options: { isWholeLine: true, className: 'ed-prev', glyphMarginClassName: 'ed-g-prev', glyphMarginHoverMessage: { value: 'Line that just ran' } } })
    if (p.cur) d.push({ range: R(p.cur), options: { isWholeLine: true, className: p.err === p.cur ? 'ed-err' : 'ed-cur', glyphMarginClassName: p.err === p.cur ? 'ed-g-err' : 'ed-g-cur', glyphMarginHoverMessage: { value: 'Line about to run' } } })
    if (p.err && p.err !== p.cur) d.push({ range: R(p.err), options: { isWholeLine: true, className: 'ed-err', glyphMarginClassName: 'ed-g-err' } })
    deco.current.set(d as never)
    if (p.cur) e.revealLineInCenterIfOutsideViewport(p.cur)
    if (p.goto && p.goto.n !== lastGoto.current) { lastGoto.current = p.goto.n; e.setPosition({ lineNumber: p.goto.line, column: 1 }); e.revealLineInCenter(p.goto.line); e.focus() }
    const mk = [] as { severity: number; message: string; startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number }[]
    if (p.syntax?.line) mk.push({ severity: m.MarkerSeverity.Error, message: `${p.syntax.type}: ${p.syntax.msg}`, startLineNumber: p.syntax.line, startColumn: p.syntax.col ?? 1, endLineNumber: p.syntax.endLine ?? p.syntax.line, endColumn: p.syntax.endCol ?? 1000 })
    for (const l of p.lint) mk.push({ severity: m.MarkerSeverity.Info, message: lintMessage(l), startLineNumber: l.line, startColumn: 1, endLineNumber: l.end, endColumn: 1000 })
    const model = e.getModel(); if (model) m.editor.setModelMarkers(model, 'pylens', mk)
  }
  useEffect(paint) // eslint-disable-line react-hooks/exhaustive-deps
  return (<Editor height="100%" language="python" path={p.path ? `inmemory://pylens/${p.path}` : undefined} value={p.value} theme={p.dark ? 'pylens-dark' : 'light'} beforeMount={m => m.editor.defineTheme('pylens-dark', { base: 'vs-dark', inherit: true, rules: [{ token: 'comment', foreground: '7FB069' }], colors: {} })} onChange={v => p.onChange(v ?? '')} onMount={onMount}
    options={{ readOnly: p.readOnly, minimap: { enabled: false }, fontSize: p.fontSize, glyphMargin: true, scrollBeyondLastLine: false, automaticLayout: true, lineNumbersMinChars: 3, tabSize: 4, wordWrap: 'off', padding: { top: 8 }, ariaLabel: 'Python code editor' }} />)
}
