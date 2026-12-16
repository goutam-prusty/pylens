# PyLens test report

Baseline audited: commit `e41080a` on `main`. Date: 16 December 2026.

## Summary

The existing automated checks pass. The audit also found defects that those checks do not cover, listed under "Confirmed defects". No application code was changed.

## Environment

Linux cloud container, Node 22.23.5, npm 10.9.9, CPython 3.13.18, headless Chromium (Playwright 1.63.0), Pyodide 0.26.4 (full release archive). Nothing was run on Windows, macOS, Firefox, Safari, a phone or Vercel.

## Results

| Check | Command | Result |
|---|---|---|
| Install | `npm ci` | Succeeds (audit warnings, see below) |
| Tracer and analyzer | `npm run test:py` | 53/53 pass |
| Maths, path logic, curriculum | `npm run test:js` | 23/23 pass |
| Lint | `npm run lint` | No warnings or errors |
| Type check | `npx tsc --noEmit` | Pass |
| Production build | `npm run build` | Pass (`/` is 152 kB first-load JS) |
| Coverage matrix | `npm run report` | Regenerates with no diff (354 rows) |
| All examples in real Pyodide | `tests/run_examples.mjs` | 85/85 pass |
| Browser end-to-end | `tests/e2e.mjs` | 161/161 checks pass |
| Cross-origin headers | `curl -I` on `next start` | COOP and COEP present |
| Test data reproducibility | `make_fixtures.py`, `make_reference.mjs` | No diff |
| Dataset reproducibility | `make_datasets.py` | Line endings differ, content identical |

Setup needed beyond `package.json`: `npm i --no-save pyodide@0.26.4` for the example runner, and the preinstalled Playwright linked into `node_modules` for the browser suite. The browser suite serves Pyodide and Monaco from local copies instead of jsDelivr.

## Confirmed defects

Each was reproduced in the browser or in the tracer under CPython.

| # | Severity | Defect | Reproduction | Likely location |
|---|---|---|---|---|
| 1 | High | Unsaved edits are discarded without confirmation | Edit code, press "← Curriculum", open a program again: the edit is gone | `PyLens.tsx` unmounts `Workbench` |
| 2 | High | A valid program is reported as a "Confirmed Python error" | `x = 10**5000` then `print("ok")` shows `ValueError`: the tracer's `repr()` of the value raises | `enc()` in `public/tracer.py` |
| 3 | Medium | False "possible mistake" warnings | `plt.title("x")` is flagged as a discarded string result (3 of 85 shipped examples: `st-corr`, `st-dist`, `vz-heatmap`). `a = np.append([1], 2)` is flagged as assigning `None` | `lint()` in `tracer.py` |
| 4 | Medium | `sys.exit(0)` is reported as an error | Any program ending with `sys.exit(0)` | `run()` in `tracer.py` |
| 5 | Medium | Generator `yield` is explained as the function finishing | Loop over a two-value generator: each yield reads "finished and hands back ..." | `tracer.py`, `explain.ts` |
| 6 | Medium | Figures appear before the line that draws them | After a run with `plt.show()`, go to step 1: the figure is already shown | `Workbench.tsx`, figure filter `\|\| done` |
| 7 | Medium | A/B lab draws a conclusion from impossible input | 3000 conversions of 2000 visitors and 0 visitors for B: shows "p = — is not below α ... fail to reject" | `LabsStats.tsx`, `HTestLab` |
| 8 | Medium | Space on a focused button toggles playback instead of pressing the button | Focus "Next", press Space | keydown handler in `Workbench.tsx` |
| 9 | Medium | Example runner fails if the project path contains a space | `ENOENT ... with%20space/public/tracer.py` | `run_examples.mjs` uses `URL.pathname` |
| 10 | Medium | Example runner fails on a fresh clone | `pyodide` is imported but not in `package.json` | `package.json` |
| 11 | Low | A removed data file is still readable | Upload, run, remove, run again | worker file system is not cleared |
| 12 | Low | Editor hover shows internal codes such as "Possible mistake: discarded-str" | Hover a flagged line | `CodeEditor.tsx` |
| 13 | Low | Generated files are not git-ignored | `__pycache__/`, `tsconfig.tsbuildinfo`, `tests/examples-result.json` | `.gitignore` |

## Other observations

* There is no Stop button. A long run can be restarted, cleared, or left to the 15 s timeout (the timeout and recovery were verified).
* If the Python runtime cannot be downloaded, the Error Inspector shows the raw browser `NetworkError` text.
* A one-line infinite loop records only a few steps, but the message says it stopped after 3000.
* `README.md` referred to this report before it existed.

## Test quality gaps

* No unit tests for React components, `runner.ts`, `worker.js`, `errors.ts`, `upload.ts` or `graph.ts`. They are covered only as far as the browser suite reaches.
* One browser assertion cannot fail (`... || true`, editor highlight). The True-edge assertion is also satisfied by the edge merely existing.
* The recursion browser test takes about 65 s, apparently from clicking a disabled "Next" button until timeout.
* Curriculum tests check that referenced examples and labs exist, not that they teach the topic.
* There is no CI workflow.

## Not verified

* Vercel deployment and headers on Vercel.
* Loading Pyodide and Monaco from the real jsDelivr CDN.
* Firefox, Safari, real touch devices, screen readers, browser full-screen.
* Large datasets and low-end device performance.
* Windows.
* Whether each of the 354 curriculum mappings is pedagogically right.
* Source review depth: the execution pipeline, logic libraries, main components and labs were read; `curriculum.ts`, the example sources, CSS and the test bodies of `test_tracer.py` were only sampled.

## Dependencies

`npm audit` reports 12 vulnerabilities (1 critical, 5 high, 6 moderate); with `--omit=dev`, 4 (1 critical, 2 high, 1 moderate). The critical entry is Next.js 14.2.35. The offered fix is a major upgrade to Next 16. The source uses no server actions, rewrites, middleware or `next/image`, but each advisory was not assessed for exposure.

## Run it on Windows (PowerShell)

These commands have not been run on Windows.

```powershell
git clone https://github.com/goutam-prusty/pylens
cd pylens
npm ci
python -m unittest discover -s tests   # "npm run test:py" calls python3, often missing on Windows
npm run test:js
npm run lint
npm run build
```

Examples and browser tests need the Pyodide release:

```powershell
curl.exe -L -o ..\pyodide.tar.bz2 https://github.com/pyodide/pyodide/releases/download/0.26.4/pyodide-0.26.4.tar.bz2
tar -xf ..\pyodide.tar.bz2 -C ..
npm i --no-save pyodide@0.26.4 playwright
npx playwright install chromium
$env:PYODIDE_DIR = (Resolve-Path ..\pyodide).Path
node --import tsx tests/run_examples.mjs
```

The last command is expected to fail on Windows because of the same `URL.pathname` use as defect 9 (inferred from the code, not run).

For the browser suite, run `npx next start -p 3100` in one window, then in a second window:

```powershell
$env:PYODIDE_DIR = (Resolve-Path ..\pyodide).Path
$env:MONACO_DIR = (Resolve-Path node_modules\monaco-editor).Path
$env:BASE = "http://localhost:3100"
$env:SHOTS = "$env:TEMP\pylens-shots"
node tests/e2e.mjs
```
