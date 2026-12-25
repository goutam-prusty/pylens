# Known limitations (read before relying on a feature)

## Curriculum coverage
* Of **354** brochure topics (CDA, CDS and AI Engineer combined, shared courses counted per course) PyLens supports **212** meaningfully (174 with real Python execution, 25 interactive, 11 guided simulation, 2 concept-only) and does **not** support **142**. See `CURRICULUM_COVERAGE.md`; the numbers are generated from `src/lib/curriculum.ts` and checked by `tests/curriculum.test.ts`.
* Not supported at all: Git/GitHub, Spark/PySpark and Parquet, Power BI/DAX/Tableau, Excel itself (Solver, PivotTables, Power Query: only pandas *equivalents* exist), MongoDB and PostgreSQL (SQLite and dict-based stand-ins are labelled), PyTorch and everything built on it (tensors, autograd, data loaders, transfer learning), pretrained YOLO/vision/OCR/vision-language models, LLM and embedding APIs, LangGraph, MCP, FastAPI servers, Docker/deployment, experiment tracking, most business-reporting and stakeholder-communication topics.
* Partly supported: CatBoost and SHAP are unavailable (permutation importance shown instead); Bayesian optimisation (random search only); Seaborn (Matplotlib/pandas plots instead); the HTTP lesson uses a prepared response.
* RAG, agent and "LLM" examples are **stand-ins**: retrieval is real TF-IDF, but answers are retrieved sentences and agent decisions come from a scripted policy. Attention is toy numbers. The neural-network lab/example is a tiny from-scratch network, not PyTorch.

## Python visualisation
* Step limit 3000, run timeout 15 s (browsers cannot interrupt Python, so the runtime is restarted), recursion limit lowered to ~200. More than three identical consecutive events on one source line (one-line loops/comprehensions) are collapsed.
* Library internals are not traced: a pandas/scikit-learn call is one step.
* The flowchart shows structure faithfully for statements, if/elif/else, for/while (+else, break, continue), functions, classes (methods inline), try/except/finally, with, return and raise. `match` is simplified, async code is drawn like normal code, generators/lambdas/comprehensions are one node, and very large programs (hundreds of statements) become wide; use Fit and zoom.
* Data viewer: DataFrames show the first 12 rows and 12 columns; arrays up to 2-D (10×12). Visualiser object ids (#3) are **not** CPython memory addresses.
* Learning mode asks one kind of question (which branch will run). Suggested error fixes exist for common syntax/name/type/attribute/import errors only, are stated as "reliable" or "likely", and are never applied automatically.
* The lint ("possible mistakes") is heuristic: it finds a handful of common patterns and cannot find every logic bug. It stays quiet when a call's shape cannot be the built-in `str`/`list` method (`plt.title("x")`, `np.append(a, b)`), so it can miss a genuine mistake made with an unusual call shape, such as `arr.sort(axis=0)` assigned to a variable.
* Generators are shown as one frame that pauses (`yield`) and continues (`resume`) and finishes. Async generators and coroutines (`await`, `async for`) are still drawn like ordinary functions: a suspension looks like a return followed by a new call. A generator that is simply dropped (not exhausted, not closed, not left by `break`) shows no closing step. When an exception leaves a generator, the steps show the exception, not a finish; generator explanations are not attempted for a generator expression written on the same line as a `def`.
* `sys.exit()`, `sys.exit(0)` and `sys.exit(None)` end the program normally; any other argument is shown as a `SystemExit` error.
* Matplotlib figures appear at the step after `plt.show()`, or at the last step for figures the program never showed. A program that stops with an error (or hits the step limit) before finishing its drawing shows no chart for the unfinished figure.
* The A/B-test lab shows rates but no verdict when the two-proportion z-test does not apply (nobody or everybody converted, or fewer than about 5 expected conversions or non-conversions in a group); it rejects impossible counts outright.
* Removing an uploaded data file takes effect immediately: a paused program is stopped and the file is deleted from Python's file system at the next run. A program that builds a file name at run time (`"ord" + "ers.csv"`) cannot use the bundled sample datasets, which are only loaded when their name appears in the code. The Python process survives between runs, so a file the program itself kept open (for example in a module-level or `builtins` variable) or copied can still be read after the upload is removed, and `os.chdir` persists into the next run.
* Step-through shortcuts (Space, ← →, Esc) apply to the page background and reading areas only; focused buttons, links, tabs, form fields, the editor and the panel divider keep their own key behaviour.

## Labs
All lab data is synthetic and seeded; labs illustrate ideas and are not analysis tools. Quartiles use NumPy's default method (Excel's `QUARTILE.INC` matches; other tools differ). The classification lab scores on its training points; the power curve uses a normal approximation.

## What was and was not tested
Tested for real: Python tracer (95 tests, run under CPython 3.13 and Pyodide's CPython 3.12.1; the figure tests use a stand-in for pyplot), all 85 examples in real Pyodide 0.26.4 with the scientific packages, lab maths against SciPy/NumPy/statsmodels (11 tests), path/explanation logic on real traces (7), matrix consistency (5), production build, lint, and a Chromium end-to-end suite (see `TEST_REPORT.md`).
**Not tested:** Firefox and Safari; real touch dragging on phones; screen readers; the Vercel deployment itself (headers were verified on `next start`, and Pyodide/Monaco were served from local copies in place of jsDelivr); browser full-screen; very large uploaded datasets; performance on low-end devices.

## Legal / attribution
Curriculum topic names are taken from the DataMites® 2026 brochures to organise teaching material; PyLens is not affiliated with or endorsed by DataMites. React Flow attribution is left visible. Sample datasets are synthetic and contain no real people.

## Product transformation: additional limits and risks

* **Safari and real devices are untested.** Cross-browser tests use Playwright’s Chromium, Firefox and WebKit builds in CI. WebKit automation is not Safari. No physical phone or tablet was used. See `docs/BROWSERS.md`.
* **No screen reader was run.** Accessibility is checked with axe-core, keyboard journeys and review of roles and names, not with NVDA, JAWS, VoiceOver or TalkBack. See `docs/ACCESSIBILITY.md` for third-party limits (Monaco, React Flow).
* **Saved work lives in this browser only** (localStorage, about 2 MB per project). Clearing site data deletes it. There is no sync or export of all projects at once; each project can be downloaded from Saved work.
* **Practice checks run in the browser** against the learner’s program. They verify behaviour for the listed assertions, not style or efficiency, and a determined learner can read the solution from the page source.
* **Ecosystem claims are verified for the pinned Pyodide version** (`npm run test:packages`). A different Pyodide release may change which packages are ready.
* **Not available in the browser runtime:** real threads and processes, `asyncio.run`, network access, PyTorch, TensorFlow, Transformers. The app states this on the relevant pages. Cybersecurity content is limited to defensive, educational material that runs offline.
* **Memory.** Loading the whole scientific stack in one session can exhaust browser memory; packages load on demand and a stopped run restarts the runtime.
* **Labels changed.** Explanation levels are now Plain / Standard / Technical (were Beginner / Student / Teacher), “Quiz me” is “Predict each branch”, and “Teaching notes” are “Notes”.
* Security follow-ups #8 and #10 are unchanged and remain open and separate. Issue #11 remains open.
