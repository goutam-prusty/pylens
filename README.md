# PyLens — a visual laboratory for Python, statistics, data science and AI

PyLens helps a teacher *show* how a program runs, how data is transformed, how a statistical idea works, and how a model learns, entirely in the browser. **Nothing is uploaded: code, datasets and results never leave the page.** No backend, no database, no API keys, no paid services. Deploys on Vercel Hobby.

The teaching material is organised around the **DataMites 2026 brochures** (Certified Data Analyst, Certified Data Scientist, AI Engineer). Pick a programme, find a topic, open a runnable example or an interactive lab. `CURRICULUM_COVERAGE.md` lists every brochure topic with what PyLens *really* offers for it today (including the 142 topics it does **not** support yet).

## What is in the box

| Area | What it does |
|---|---|
| **Code lab** | Monaco editor · upload / drag-drop / paste `.py` · edit before running · confirmation before discarding edits |
| **Interactive flowchart** | Built from the program's AST (React Flow + dagre). Start/End, steps, input, output, if (True/False), for/while (loop-back arrows, round counters), functions (own scope box, call/return arrows), try/except, break/continue, return, raise. Active node + animated arrow, branch chosen vs skipped, synchronised with the editor line, timeline and variables. Step back restores the exact earlier state |
| **Execution map** | The journey so far as chips with branch/loop labels, plus "came from / now / possible next / branch chosen / loop round / function / skipped" |
| **Explanations** | Deterministic rules (no AI service) at three levels: Beginner, Student, Teacher (misconceptions + questions to ask). Covers assignment, arithmetic, comparisons, conditions, loops, calls, parameters, returns, collections, aliasing, mutability, exceptions, input/output |
| **Error Inspector** | Confirmed Python error (type, line, code, what Python tried, why it failed, plain words, likely fix, side-by-side corrected line, lesson, what completed / did not). Suggested fixes are applied **only when clicked** and can be undone. Static "possible mistakes" (e.g. `input()` compared with a number) are labelled as hints, never as errors |
| **Variables / Memory / Data** | Type, value, previous → new, mutable vs immutable, shared-object (alias) arrows. **pandas DataFrames, Series and NumPy arrays are shown as tables** with shape changes and missing-value counts. Real Matplotlib figures appear in the console |
| **Timeline & learning mode** | Every event listed and clickable, colour strip with the error marked; optional "Quiz me" asks you to predict which branch Python takes |
| **Live `input()`** | Steps stream from the worker, so state is visible while paused for input; the Python stack is preserved on resume |
| **Presentation mode** | Large code and flowchart, big explanation, toggles for variables / output / path, full-screen labs |
| **16 interactive labs** | Descriptive statistics · normal distribution · correlation & regression · probability, Bayes, binomial · sampling & confidence intervals · hypothesis tests, A/B tests, error types & power · gradient descent, vectors, similarity · regression residuals & over/under-fitting · classification threshold & confusion matrix · k-means · decision tree & k-NN · time-series validation · neural network (trainable) · image convolution & IoU · tokens, TF-IDF, toy attention · ML / RAG / agent pipelines with real retrieval |
| **85 runnable examples** | Python Foundation, statistics, NumPy, pandas, visualisation, ML (scikit-learn, XGBoost, LightGBM), forecasting (statsmodels), SQL (SQLite), AI-engineering stand-ins. 8 synthetic datasets in `public/datasets` |

### Four kinds of "real"
Every lab and example is labelled. **Actual Python execution** = real CPython/NumPy/pandas/SciPy/scikit-learn run in the browser. **Interactive visualization** = real numbers computed in TypeScript (tested against SciPy/NumPy). **Guided simulation** = a clearly labelled stand-in. **Concept only** / **Not yet supported** are shown as such. A simulation is never presented as a model result.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```
First run downloads Pyodide (~10 MB) and, on demand, the scientific packages (NumPy, pandas, scikit-learn… 5–40 MB, cached by the browser). Those come from jsDelivr, so an internet connection is needed the first time.

### Deploy (Vercel Hobby)
Import the repo, framework "Next.js", no environment variables. `vercel.json` and `next.config.mjs` send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`; these are **required** so `input()` can block on a `SharedArrayBuffer`. (Without them everything works except `input()`, and the app says so.)

## Runtime facts (verified against Pyodide 0.26.4 / Python 3.12.1)
Available: standard library incl. `sqlite3`, NumPy 1.26, pandas 2.2, SciPy 1.12, Matplotlib 3.5 (PNG via Agg), scikit-learn 1.4, statsmodels 0.14, XGBoost, LightGBM, pydantic, NLTK, DuckDB.
**Not available:** PyTorch, TensorFlow, CatBoost, SHAP, Seaborn, FastAPI, PySpark, MongoDB, PostgreSQL, network access for the HTTP lesson (a prepared response is used), pretrained vision/language models. PyLens lowers Python's recursion limit to ~200 so runaway recursion fails cleanly instead of crashing the tab. Pyodide is **not a security sandbox**; do not run untrusted code on a page that holds secrets.

## Project layout
```
public/tracer.py       AST flowchart builder, static lint, sys.settrace tracer (streams steps; NumPy/pandas snapshots; Matplotlib capture)
public/worker.js       Pyodide worker (packages, files, blocking input)
public/datasets/       synthetic sample data (scripts/make_datasets.py regenerates it)
src/lib/               derive (path logic), explain, errors, graph layout, stats/ml/nlp maths, curriculum matrix, examples
src/labs/              interactive labs + metadata
src/components/        Workbench, Flowchart, Panels, Navigator, Memory, CodeEditor
tests/                 Python, TypeScript and browser tests (see below)
CURRICULUM_COVERAGE.md generated by `npm run report` from src/lib/curriculum.ts
```

## Tests
```bash
npm ci                  # installs everything, including the pinned Pyodide, Playwright and Monaco test tools
npm run test:py         # tracer + analyzer under CPython (needs `python3` on PATH)
npm run test:js         # maths vs SciPy/NumPy refs, path logic, matrix honesty, developer tooling
npm run lint && npx tsc --noEmit && npm run build

# the real runtime. Downloads the Pyodide release once (about 300 MB) into .cache/; needs `tar` on PATH
npm run setup:pyodide
npm run test:examples   # runs every teaching example; `npm run test:examples -- py-` runs a subset

# browser tests, against a production build
npx playwright install chromium
npm run build && npx next start -p 3100     # leave running, then in a second terminal:
npm run test:e2e        # screenshots and e2e-results.json go to e2e-output/
npm run test:cdn        # same server; checks the files cdn.jsdelivr.net actually delivers (needs network)
```
GitHub Actions (`.github/workflows/ci.yml`) runs all of the above for pull requests and pushes to `main`.

`tests/reference.json` and `tests/fixtures.json` are generated by `tests/make_reference.mjs` and `tests/make_fixtures.py`. See `TEST_REPORT.md` for the recorded results and `LIMITATIONS.md` for what is not done.
