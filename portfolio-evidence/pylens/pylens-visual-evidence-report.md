# PORTFOLIO-PYLENS-02: PyLens Visual Evidence Report

> **Capture Date:** 2026-12-29
> **Live Application:** https://pylens-sandy.vercel.app
> **Repository / Reference Commit:** https://github.com/goutam-prusty/pylens (`4a71bd6fb4f5f98eb19f5731c717e8523adfe87d`)
> **Viewport:** 1440×900 desktop (Chromium via Antigravity browser subagent)
> **Evidence Directory:** [`./screenshots/`](./screenshots/)
> **Status:** Ready for owner review. **No Sanity writes, schema changes, or deployments performed.**

---

## 1. Evidence Inventory (16 Genuine Live Screenshots)

| # | Filename | Route / URL | Feature Demonstrated | Portfolio Suitability |
|---|---|---|---|---|
| 01 | `01-home-landing.png` | `/` | Hero, positioning, navigation (`Learn`, `Workbench`, `Reference`, `Practice`, `Ecosystem`, `Search`), interactive step preview | **Recommended (Public)** |
| 02 | `02-workbench-ready.png` | `/workbench` | Clean Monaco editor, green `Python runs in your browser` Pyodide indicator, full tab bar | Internal / Optional |
| 03 | `03-python-execution-output.png` | `/workbench` | Real Pyodide stdout (`main.py` step 51/51, Expense tracker formatted summary) | **Recommended (Public)** |
| 04 | `04-multifile-project-expense-tracker.png` | `/workbench` | Two-file project (`main.py · runs`, `expenses.py`) with cross-file imports | **Recommended (Public)** |
| 05 | `05-multifile-add-module.png` | `/workbench` | `+ Add file` creating `helpers.py` with import guidance toast | Internal / Optional |
| 06 | `06-step-through-variables-callstack.png` | `/workbench` | `sys.settrace` stepping (step 8/14), `Variables` panel, `Call stack`, playback controls | **Recommended (Public)** |
| 07 | `07-execution-flowchart-ast.png` | `/workbench` | React Flow AST flowchart with active node & dashed `call` edge into `summarize()` | **Recommended (Public)** |
| 08 | `08-error-inspector-keyerror.png` | `/workbench` | Genuine `KeyError` line 3, structured explanation, `LIKELY FIX`, completed vs failed steps | **Recommended (Public)** |
| 09 | `09-matplotlib-chart-plots.png` | `/workbench` | Real Matplotlib PNG bar chart (`Monthly Sales`) with accessible description | **Recommended (Public)** |
| 10 | `10-learn-curriculum.png` | `/learn` | 5 suggested paths and 18 curriculum topics | Optional (Public) |
| 11 | `11-labs-catalog.png` | `/labs` | Interactive labs directory | Internal |
| 12 | `12-lab-normal-distribution.png` | `/labs/normal` | Live interactive lab (`Mean`, `Std deviation`, `Value x` sliders + shaded bell curve) | **Recommended (Public)** |
| 13 | `13-practice-catalog.png` | `/practice` | 39 exercises & 4 guided projects with filters | Internal / Optional |
| 14 | `14-guided-project-expense-tracker.png` | `/practice/proj-expense-tracker` | Guided project page with workbench launcher and file previews | Internal |
| 15 | `15-reference-index.png` | `/reference` | 102 reference entries with search & category filters | Internal / Optional |
| 16 | `16-reference-keyerror-entry.png` | `/reference/err-keyerror` | Error reference entry with `broken.py` and `fixed.py` workbench links | Internal / Optional |

---

## 2. Case-Study Claim Mapping

> **Evidence boundary:** Screenshots confirm only what is visibly rendered in the captured state. A screenshot of a catalog (`/learn`, `/labs`, `/practice`, `/reference`) does **not** prove that every catalog item executes successfully. Implementation internals and quantitative totals require source code or CI evidence.

| Case-Study Claim (`pylens-portfolio-readiness.md`) | Supporting Screenshot(s) | Verification Basis | Notes |
|---|---|---|---|
| Browser-native CPython/Pyodide execution (UI flow) | `02`, `03` | Visually demonstrated | Runtime internals (`Pyodide 0.26.4`, Web Worker, COOP/COEP) verified in source (`public/worker.js`, `next.config.mjs`) |
| Multi-file editing & cross-file imports (captured example) | `04`, `05` | Visually demonstrated | FS mounting verified in source (`public/worker.js`) |
| Step-through debugging, variables & call stack (captured example) | `06` | Visually demonstrated | `sys.settrace` limits (3000 steps, 15 s timeout, ~200 recursion) verified in source (`public/tracer.py`) |
| Interactive AST execution flowchart (captured example) | `07` | Visually demonstrated | AST construction verified in source (`public/tracer.py`) |
| Error Inspector with cause & fix guidance (`KeyError` case) | `08` | Visually demonstrated | Does not visually prove every error type |
| Real Matplotlib charting with alt description (captured example) | `09` | Visually demonstrated | PNG Agg backend verified in source |
| Structured learning catalog (`18 topics, 5 paths`) | `10` | Visually demonstrated (UI) + Source verified (`src/content/topics.ts`) | Catalog screenshot does not prove every lesson executes |
| Interactive labs catalog & normal-distribution lab | `11`, `12` | Visually demonstrated (single lab live) | Catalog screenshot does not prove all 16 labs execute |
| Practice catalog (`39 exercises, 4 guided projects`) & Expense Tracker page | `13`, `14` | Visually demonstrated (UI) + README reported | Exercise execution verified in CI (`test:content`), not by catalog screenshots |
| Reference index (`102 entries`) & `KeyError` entry | `15`, `16` | Visually demonstrated (UI) + Source verified (`src/content/reference.ts`) | Snippet execution verified in CI (`test:content`), not by index screenshots |
| CI 5/5 passing jobs & coverage matrix | GitHub Actions link (`51701975733`) | Verified through CI / source | Not a screenshot |
| Mobile/tablet layouts, dark mode, CSV/JSON upload, Search modal, `/ecosystem` | — | **Unverified (not captured)** | Not included in this visual-evidence pass |
| Real Safari / physical mobile devices / screen readers | — | **Unverified (open gap)** | Documented in `docs/BROWSERS.md` and `docs/ACCESSIBILITY.md` |

---

## 3. Recommended Top 6–8 Public Portfolio Screenshots

1. `01-home-landing.png` — Hero & immediate product framing
2. `04-multifile-project-expense-tracker.png` — Multi-file IDE workbench
3. `03-python-execution-output.png` — Real Pyodide stdout execution
4. `06-step-through-variables-callstack.png` — Step-through tracer + variables + call stack
5. `07-execution-flowchart-ast.png` — AST flowchart visualization
6. `08-error-inspector-keyerror.png` — Error Inspector UX
7. `09-matplotlib-chart-plots.png` — Real Matplotlib chart output
8. `12-lab-normal-distribution.png` — Interactive visualization lab

---

## 4. Observed Minor Issues & Unverified Visual Evidence

- **Minor toolbar wrapping at 1440×900:** When the active filename label is longer (e.g., `untitled.py · edited`), the `Present` button wraps onto a second row (`06`, `08`, `09`). Shorter filenames like `main.py` stay on one row (`03`).
- **Benign runtime noise:** One `ResizeObserver loop` console message occurred during Monaco insertion (no functional impact). Initial `/workbench` load briefly shows `"Loading editor…"` / `"Loading Python runtime (first run only)…"`.
- **Not captured in this pass:**
  - Mobile/tablet responsive screenshots (`390×844`, `768×1024`)
  - Dark mode theme screenshots
  - CSV/JSON file upload workflow
  - Search modal (`Ctrl/⌘ K`)
  - Ecosystem package status page (`/ecosystem`)

---

## 5. Safety & Restrictions Check

- PyLens source code: **Unmodified**
- Portfolio V3 (`d:\goutamprusty-v3`): **Unmodified** (existing P05/P09 changes preserved)
- Sanity content & schema: **Unmodified**
- Deployments / merges / DNS: **None**
