import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHead } from '@/components/ui'
export const metadata: Metadata = { title: 'About, capabilities and limits', description: 'What PyLens can and cannot do, keyboard shortcuts, accessibility and privacy.' }

const KEYS: [string, string][] = [['Ctrl/⌘ K, or /', 'Open search from any page'], ['Ctrl/⌘ Enter', 'Run the program (in the editor)'], ['← →', 'Previous or next step, or move between tabs'], ['Ctrl+M (Ctrl+Shift+M on a Mac)', 'In the editor: let Tab move focus out instead of indenting'], ['Esc', 'Close a dialog, menu or search']]

export default function About() {
  return (<div className="page prose-page">
    <PageHead eyebrow="About" title="What PyLens is, and what it is not" lede="PyLens runs real CPython 3.12 in your browser through Pyodide and shows what the program does, step by step. It is a place to learn, experiment and diagnose, not a replacement for a full development environment." />
    <section className="section" aria-labelledby="can"><div className="sec-head"><h2 id="can">What runs here</h2></div>
      <ul className="prose"><li>The Python language and most of the standard library, including <code>dataclasses</code>, <code>itertools</code>, <code>re</code>, <code>json</code>, <code>sqlite3</code>, <code>unittest</code>.</li>
        <li>NumPy, pandas, SciPy, scikit-learn and Matplotlib, loaded on demand. Charts are real Matplotlib output.</li>
        <li>Several Python files that import each other, and CSV or JSON data files you add. Files live in memory in your browser.</li></ul></section>
    <section className="section" aria-labelledby="cannot"><div className="sec-head"><h2 id="cannot">What does not run</h2></div>
      <ul className="prose"><li><b>No network.</b> <code>requests</code> and sockets cannot reach the internet, and there is no web server to start. Web topics teach the code and test it without a connection.</li>
        <li><b>No real threads or processes.</b> <code>threading.Thread.start()</code> and <code>multiprocessing</code> fail here. <code>asyncio.run()</code> also fails in this runtime, so use coroutines driven by hand, as the examples show.</li>
        <li><b>No PyTorch, TensorFlow or Transformers.</b> They are too large and not available for the browser runtime. Machine-learning topics use scikit-learn and NumPy.</li>
        <li><b>Limits.</b> A run stops after 15 seconds, tracing stops after 3000 steps, and memory is whatever your browser allows. Stopping restarts the runtime, so installed packages reload.</li>
        <li>Each domain page in <Link href="/ecosystem">Ecosystem</Link> lists exactly which packages are ready, partial or unavailable.</li></ul></section>
    <section className="section" aria-labelledby="keys"><div className="sec-head"><h2 id="keys">Keyboard shortcuts</h2></div>
      <table className="ptable"><caption className="sr-only">Keyboard shortcuts</caption><thead><tr><th scope="col">Keys</th><th scope="col">Action</th></tr></thead><tbody>{KEYS.map(([k, a]) => <tr key={k}><td><kbd>{k}</kbd></td><td>{a}</td></tr>)}</tbody></table></section>
    <section className="section" aria-labelledby="a11y"><div className="sec-head"><h2 id="a11y">Accessibility</h2></div>
      <p className="prose">PyLens aims for WCAG 2.2 level AA. Pages have landmarks and one level-one heading, everything works from the keyboard, focus is always visible, dialogs trap and restore focus, and motion and text size can be changed in Settings. Charts carry a text description. Known limits:</p>
      <ul className="prose"><li>The code editor is Monaco. It has a screen-reader mode that your assistive technology may switch on, but its support varies. Press Ctrl+M so Tab moves focus out of the editor.</li>
        <li>The flowchart is a graphic. The <b>Execution Map</b> and <b>Execution Timeline</b> tabs give the same information as text and are the accessible route.</li>
        <li>The interactive labs are mouse-friendly; each has keyboard controls and a text summary but dragging has no equivalent for every gesture.</li>
        <li>Automated and keyboard tests run in Chromium, Firefox and WebKit. They are not a substitute for testing with real screen readers on real devices, and WebKit automation is not Safari itself.</li></ul></section>
    <section className="section" aria-labelledby="priv"><div className="sec-head"><h2 id="priv">Privacy</h2></div>
      <p className="prose">Code and data stay in your browser. Saved work, progress and settings use local storage on this device only. Nothing is sent to a server, and there are no accounts or analytics.</p></section>
    <section className="section" aria-labelledby="sec"><div className="sec-head"><h2 id="sec">Security notes</h2></div>
      <p className="prose">Code you run executes in a Web Worker inside your browser, with no access to your files. See the project’s <code>LIMITATIONS.md</code> and the open issues for known security follow-ups.</p></section>
  </div>)
}
