import type { Analysis, Done, InputReq, Step } from './types'
const LIMIT_MS = 15000
export interface Fig { step: number; png: string; title: string; alt?: string }
export interface CheckResult { passed: boolean; stage?: 'run' | 'check'; kind?: 'assert' | 'error'; type?: string; msg?: string; line?: number | null; out?: string; file?: string; fileLine?: number }
export interface RunHandlers { onStatus: (s: string) => void; onSteps: (b: Step[]) => void; onInput: (d: InputReq) => void; onFigure: (f: Fig) => void }

/** One Pyodide worker. Static analysis, dataset files and program runs all go through it, sequentially. */
export class Runner {
  private w: Worker | null = null
  private sab: SharedArrayBuffer | null = null
  private t: ReturnType<typeof setTimeout> | undefined
  private fail: ((e: Error) => void) | null = null
  private busy = false
  private rid = 0
  private pend = new Map<number, { res: (v: never) => void; rej: (e: Error) => void }>()
  private h: RunHandlers | null = null
  private resolveRun: ((d: Done) => void) | null = null
  onStatus: (s: string) => void = () => {}
  get isBusy() { return this.busy }
  get inputSupported() { return typeof SharedArrayBuffer !== 'undefined' && typeof self !== 'undefined' && self.crossOriginIsolated }

  private arm() { clearTimeout(this.t); this.t = setTimeout(() => this.stop(new Error('Timed out after 15 s: execution was stopped. Browsers cannot interrupt Python, so the runtime was restarted.')), LIMIT_MS) }
  private worker(): Worker {
    if (this.w) return this.w
    const w = (this.w = new Worker('/worker.js'))
    w.onmessage = (e) => {
      const d = e.data
      switch (d.type) {
        case 'status': this.onStatus(d.msg); this.h?.onStatus(d.msg); break
        case 'ready': this.onStatus(''); break
        case 'started': this.h?.onStatus('Running…'); this.arm(); break
        case 'steps': this.h?.onSteps(JSON.parse(d.steps)); break
        case 'figure': this.h?.onFigure(JSON.parse(d.fig)); break
        case 'input': clearTimeout(this.t); this.h?.onInput(d); break
        case 'analysis': case 'files': case 'checked': { const p = this.pend.get(d.rid); this.pend.delete(d.rid); if (d.type === 'checked') clearTimeout(this.t); p?.res((d.type === 'files' ? true : JSON.parse(d.result)) as never); break }
        case 'done': clearTimeout(this.t); this.busy = false; this.fail = null; this.resolveRun?.(JSON.parse(d.result)); break
        case 'fail': {
          clearTimeout(this.t); const err = new Error(d.msg)
          const p = this.pend.get(d.rid); if (p) { this.pend.delete(d.rid); p.rej(err) }
          else { this.busy = false; this.w?.terminate(); this.w = null; this.fail?.(err); this.fail = null }
        }
      }
    }
    w.onerror = (e) => this.stop(new Error(e.message || 'Worker error'))
    return w
  }
  warm() { this.worker().postMessage({ cmd: 'warm' }) }
  private call<T>(msg: Record<string, unknown>): Promise<T> {
    return new Promise<T>((res, rej) => { const rid = ++this.rid; this.pend.set(rid, { res: res as (v: never) => void, rej }); this.worker().postMessage({ ...msg, rid }) })
  }
  analyze(code: string): Promise<Analysis> { if (this.busy) return Promise.reject(new Error('busy')); return this.call<Analysis>({ cmd: 'analyze', code }) }
  /** Make the worker's in-browser file system hold exactly these data files (never uploaded anywhere). */
  files(files: { name: string; text: string }[]): Promise<boolean> { return this.call<boolean>({ cmd: 'files', files }) }
  /** Run the learner's program and an exercise's assertions (no tracing). Stopped after the time limit like any run. */
  check(code: string, check: string, inputs: string[]): Promise<CheckResult> { if (this.busy) this.stop(new Error('cancelled')); /* the worker posts 'started' once Python and packages are loaded; the time limit starts then */ return this.call<CheckResult>({ cmd: 'check', code, check, inputs }) }
  run(code: string, h: RunHandlers): Promise<Done> {
    if (this.busy) this.stop(new Error('cancelled'))
    return new Promise<Done>((resolve, reject) => {
      this.busy = true; this.fail = reject; this.h = h; this.resolveRun = resolve
      this.sab = this.inputSupported ? new SharedArrayBuffer(8 + 8192) : null
      this.worker().postMessage({ cmd: 'run', code, sab: this.sab })
    })
  }
  submit(v: string) {
    if (!this.sab) return
    const b = new TextEncoder().encode(v.slice(0, 2000)); new Uint8Array(this.sab, 8, b.length).set(b)
    const f = new Int32Array(this.sab); f[1] = b.length; this.arm(); Atomics.store(f, 0, 1); Atomics.notify(f, 0)
  }
  stop(reason?: Error) {
    clearTimeout(this.t); this.w?.terminate(); this.w = null; this.busy = false
    const e = reason ?? new Error('cancelled')
    this.fail?.(e); this.fail = null
    this.pend.forEach(p => p.rej(e)); this.pend.clear()
  }
}
