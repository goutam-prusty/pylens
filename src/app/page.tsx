import Link from 'next/link'
import { TOPICS } from '@/content/topics'
import { OpenBtn, Resume } from '@/components/Actions'
import { EXAMPLES } from '@/lib/examples'

const GROUPS = [['language', 'The language'], ['engineering', 'Working practice'], ['data', 'Data, statistics and ML']] as const
const SNAP = ['total = 0', 'for n in [3, 5, 8]:', '    total += n', 'print(total)']

export default function Home() {
  return (<div className="page">
    <section className="hero" aria-labelledby="hero-h">
      <div>
        <p className="eyebrow">Python, made visible</p>
        <h1 id="hero-h" className="display">See what your Python code is actually doing.</h1>
        <p className="lede">A Python workbench and library in one place. Write and run code in your browser, trace it line by line, look things up, and work through data, statistics and machine learning. Nothing to install, and your code never leaves your machine.</p>
        <div className="hero-cta"><Link href="/workbench" className="btn-primary btn-lg" data-testid="cta-workbench">Open the workbench</Link><Link href="/learn" className="btn btn-lg">Start learning</Link><OpenBtn spec={{ kind: 'new' }} className="btn btn-lg btn-quiet" testid="new-program">Blank program</OpenBtn></div>
        <Resume />
      </div>
      <figure className="snap" style={{ margin: 0 }} aria-label="A program paused on its second loop pass">
        <div className="snap-h"><span>sum_list.py</span><span>step 5 of 11</span></div>
        <pre aria-label="Code, with line 3 highlighted as the current line">{SNAP.map((l, i) => <span key={i} className={i === 2 ? 'cur' : ''}>{`${i + 1}  ${l}`}</span>)}</pre>
        <div className="snap-vars"><div><small>n</small><b>5</b></div><div><small>total</small><b>3</b></div><div><small>loop pass</small><b>2 of 3</b></div></div>
        <p className="snap-note" style={{ margin: 0 }}>About to run line 3: <code>total</code> is 3 and <code>n</code> is 5, so <code>total</code> becomes 8.</p>
      </figure>
    </section>

    <section className="modes" aria-label="Learn or work">
      <div className="mode"><h2>Learn</h2><p>Structured, but never forced. Every lesson is a program you can run.</p>
        <ul className="linklist"><li><Link href="/learn">Paths and {TOPICS.length} topics</Link></li><li><Link href="/practice">Exercises, challenges and guided projects</Link></li><li><Link href="/labs">Interactive labs</Link></li></ul></div>
      <div className="mode"><h2>Work</h2><p>Run, inspect and look up, without going through a lesson.</p>
        <ul className="linklist"><li><Link href="/workbench">Workbench: multi-file projects, data files, charts</Link></li><li><Link href="/reference">Reference: built-ins, standard library, errors</Link></li><li><Link href="/ecosystem">Ecosystem: what runs here, by field</Link></li></ul></div>
    </section>

    <section className="ways" aria-label="Ways in">
      <div className="way"><h2>I’m new to Python</h2><p>Start from nothing, at your own pace. No fixed course.</p>
        <ul className="linklist"><li><Link href="/paths/python-from-zero">Follow “Python from zero”</Link></li><li><Link href="/examples/py-hello">Run your first program</Link></li><li><Link href="/reference/err-nameerror">Understand your first error</Link></li></ul></div>
      <div className="way"><h2>I write code</h2><p>Experiment, inspect behaviour, or learn a feature you haven’t used.</p>
        <ul className="linklist"><li><Link href="/workbench">Open the workbench</Link></li><li><Link href="/learn/advanced-language">Generators, decorators, context managers</Link></li><li><Link href="/practice/proj-expense-tracker">Open a multi-file project</Link></li></ul></div>
      <div className="way"><h2>I work with data</h2><p>NumPy, pandas, statistics and scikit-learn, running for real.</p>
        <ul className="linklist"><li><Link href="/paths/data-analysis-path">Data analysis with Python</Link></li><li><Link href="/labs">Explore statistics interactively</Link></li><li><Link href="/ecosystem">See what runs in the browser</Link></li></ul></div>
      <div className="way"><h2>I teach or prepare for interviews</h2><p>Show execution step by step, or drill the techniques that come up.</p>
        <ul className="linklist"><li><Link href="/paths/interview-algorithms">Algorithms and problem solving</Link></li><li><Link href="/practice">Challenges with checks</Link></li><li><Link href="/workbench">Present mode for a projector</Link></li></ul></div>
    </section>

    <section className="section" aria-labelledby="wb-h">
      <div className="sec-head"><h2 id="wb-h">What the workbench shows you</h2><p>Real CPython, traced one step at a time</p></div>
      <dl className="facts">
        <dt>Flowchart</dt><dd>Your code as a diagram. The step that is running lights up, and the path taken is drawn.</dd>
        <dt>Explanation</dt><dd>Each step in words, at the level of detail you choose: plain, standard or technical.</dd>
        <dt>Variables and memory</dt><dd>Values before and after every step, the call stack, and how names point to objects.</dd>
        <dt>Error inspector</dt><dd>What the error means, which line caused it, what the program had done by then, and a suggested fix you can apply.</dd>
        <dt>Files, projects and charts</dt><dd>Several .py files that import each other, your own data files, real Matplotlib charts, and work saved in your browser.</dd>
      </dl>
    </section>

    <section className="section" aria-labelledby="idx-h">
      <div className="sec-head"><h2 id="idx-h">Browse by area</h2><p>{EXAMPLES.length} runnable examples across {TOPICS.length} topics</p></div>
      <div className="cols" style={{ marginTop: 20 }}>
        {GROUPS.map(([g, label]) => (<div key={g}><h3 className="h3">{label}</h3><ul className="linklist">{TOPICS.filter(t => t.group === g).map(t => <li key={t.id}><Link href={`/learn/${t.id}`}>{t.title}</Link></li>)}</ul></div>))}
        <div><h3 className="h3">Look up or practise</h3><ul className="linklist"><li><Link href="/reference">Reference: concepts, built-ins, errors</Link></li><li><Link href="/practice">Exercises and guided projects</Link></li><li><Link href="/ecosystem">Libraries by field</Link></li><li><Link href="/labs">Interactive labs</Link></li></ul></div>
      </div>
    </section>

    <section className="section" aria-labelledby="lim-h">
      <div className="sec-head"><h2 id="lim-h">What it can and can’t do</h2><p>Stated plainly</p></div>
      <div className="cols two" style={{ marginTop: 18 }}>
        <p style={{ margin: 0 }}><b>Runs here:</b> Python 3.12 with NumPy, pandas, SciPy, scikit-learn, statsmodels, Matplotlib, SQLite and more, in a worker in your browser.</p>
        <p style={{ margin: 0 }}><b>Does not run here:</b> network access, threads, <code>pip install</code>, and large frameworks such as PyTorch or TensorFlow. <Link href="/ecosystem">The ecosystem page lists every library and its verified status.</Link></p>
      </div>
      <p style={{ marginTop: 18 }}><OpenBtn spec={{ kind: 'new' }} className="btn">Start with an empty program</OpenBtn></p>
    </section>
  </div>)
}
