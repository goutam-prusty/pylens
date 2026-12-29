# PORTFOLIO-PYLENS-01: PyLens — Portfolio Case Study & Evidence Readiness

> **Status:** Draft for owner review (R-25). **Nothing has been written to Sanity, merged to `main`, or deployed.**
> **Inspected PyLens HEAD:** `4a71bd6fb4f5f98eb19f5731c717e8523adfe87d` (`main`, pushed `2026-12-26T11:39:01Z`)
> **Inspected Portfolio V3 branch:** `v3/p12-production-content-readiness` at `e4c30fc` (referenced solely as the inspected branch name — **not** proof that P11 has been accepted; left completely untouched; existing P05/P09 working-tree modifications preserved)
> **Visual Evidence:** Reconciled with [`./pylens-visual-evidence-report.md`](./pylens-visual-evidence-report.md) (16 genuine screenshots in [`./screenshots/`](./screenshots/))

---

## A. Investigation Report

### 1. Repository State (Independently Verified)
- **PyLens repository:** https://github.com/goutam-prusty/pylens (`main`)
- **HEAD commit:** `4a71bd6fb4f5f98eb19f5731c717e8523adfe87d` (matches previously inspected CI commit)
- **Live demo URL:** https://pylens-sandy.vercel.app
- **Package version:** `2.0.0` (`package.json`)
- **Open issues relevant to public presentation:**
  - `#11` (open): Intermittent browser check — loop back edge did not appear
  - `#10` (open): Migrate to Next.js 16 before 31 January 2027 (also clears PostCSS finding)
  - `#8` (open): Reassess DOMPurify advisories when a newer Monaco release is available
  - `#7` (open): Test browsers and platforms beyond Chromium on Linux
  - `#6` (open): Consider integrity checking for Monaco files loaded from the CDN
  - `PR #1` (open): Add `TEST_REPORT.md`: baseline audit and verification results

### 2. Quantitative Claims Verification
| Metric | README Claim | Source of Truth | Verification Result | Notes |
|---|---|---|---|---|
| Topics & Paths | 18 topics, 5 suggested paths | `src/content/topics.ts` | **Verified** (23 total `id:` entries = 18 topics + 5 paths) | Ordered runnable lessons |
| Reference entries | 102 entries (incl. 19 errors) | `src/content/reference.ts` | **Verified** (102 `id:` entries) | Every snippet executed in CI (`test:content`) |
| Practical domains | 13 domains | `src/content/domains.ts` | **Verified** (13 `id:` entries) | Package status verified against real Pyodide (`test:packages`) |
| Interactive labs | 16 labs | `src/labs/` (`LabsAi.tsx`, `LabsMl.tsx`, `LabsStats.tsx`, `meta.ts`) | **Reported by README** | 6 files present in `src/labs/` |
| Runnable examples | 115 examples | `src/lib/examples*.ts` | **Reported by README** | 4 files (`examples.ts`, `examplesData.ts`, `examplesLang.ts`, `examplesMl.ts`) |
| Practice exercises | 39 exercises + 4 guided projects | `src/content/practice.ts` | **Reported by README** | Tested via `npm run test:content` in CI |

### 3. Curriculum Coverage Matrix (`CURRICULUM_COVERAGE.md`)
Generated from `src/lib/curriculum.ts` (do not edit by hand). Distinguishes four levels of support:

| Programme | Topics | Actual Python execution | Interactive visualization | Guided simulation | Concept only | Not yet supported |
|---|---|---|---|---|---|---|
| Certified Data Analyst (CDA) | 246 | 129 (52%) | 15 (6%) | 4 (2%) | 1 (0%) | 97 (39%) |
| Certified Data Scientist (CDS) | 127 | 75 (59%) | 5 (4%) | 6 (5%) | 2 (2%) | 39 (31%) |
| AI Engineer | 187 | 88 (47%) | 12 (6%) | 11 (6%) | 2 (1%) | 74 (40%) |
| **All (de-duplicated per course)** | **354** | **174 (49%)** | **25 (7%)** | **11 (3%)** | **2 (1%)** | **142 (40%)** |

> Shared courses appear in multiple programmes, so programme totals overlap. Never claim all 187 AI Engineer topics are executable.

### 4. Security & Privacy Review
- **Execution boundary:** Python runs inside a Web Worker (`public/worker.js`) using Pyodide `0.26.4` (CPython `3.12.1`). Nothing is uploaded to a backend server; there are no accounts or API keys.
- **Critical caveat:** **Pyodide is NOT a security sandbox.** A Web Worker isolates execution from the main UI thread (allowing termination on timeout), but it does not make running untrusted code safe on a page holding secrets.
- **Cross-origin isolation:** `next.config.mjs` and `vercel.json` send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` so `input()` can block on a `SharedArrayBuffer`.
- **External CDN dependencies:** `worker.js` loads Pyodide `v0.26.4` from `https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js` (~10 MB initial download, 5–40 MB scientific packages on demand). Monaco files are also served from CDN (`#6` tracks integrity checking).
- **Next.js image optimizer disabled:** `next.config.mjs` sets `images: { unoptimized: true }` to remove `/_next/image`, where several Next.js advisories live.
- **Browser persistence:** Saved work lives in `localStorage` (~2 MB per project). Clearing site data deletes it. No sync across devices.
- **Open security/maintenance items:** DOMPurify advisory reassessment (`#8`), Next.js 16 migration before 31 January 2027 (`#10`), CDN integrity checking for Monaco (`#6`).

---

## B. Portfolio Case-Study Draft

> **DRAFT COPY — Requires owner approval (R-25) before publication.**

### Project Title
PyLens

### Short Description (Draft)
An interactive Python execution and visualization environment that brings real Python, debugging, data science, and structured learning into the browser.

### Problem
Learning Python, data science, and debugging typically requires local setup, virtual environments, and separate tools for stepping through code, inspecting memory, and viewing charts. When learners hit errors or abstract concepts, static code snippets rarely show what the interpreter is actually doing line by line.

### Product Vision & Target Users
PyLens is designed as a browser-based visual laboratory for beginners, developers, data/ML practitioners, and educators. It eliminates local installation friction while staying transparent about what runs as real CPython execution versus what is simulated or conceptual.

### Core Features (Implemented)
- **Browser-native Python runtime:** Runs CPython 3.12.1 via Pyodide 0.26.4 in a Web Worker — no backend, no accounts, no API keys.
- **Interactive Workbench:** Monaco editor with multi-file projects and imports, step-through tracing (`sys.settrace`), interactive AST flowchart (React Flow + dagre), variables/memory/call-stack views, execution timeline, and Error Inspector.
- **Data science & visualization:** On-demand loading for NumPy 1.26, pandas 2.2, SciPy 1.12, Matplotlib 3.5 (PNG via Agg with generated text descriptions), scikit-learn 1.4, statsmodels 0.14, XGBoost, LightGBM, pydantic, NLTK, DuckDB, and `sqlite3`.
- **Structured learning:** 18 topics across 3 groups, 5 suggested paths, 16 interactive labs, 115 runnable examples, 102 reference entries (including 19 common errors with failing/fixed snippets), 39 in-browser checked exercises, 4 guided multi-file projects, and 13 ecosystem domains.
- **Client-side persistence & search:** `localStorage` autosave/project library and global search (`Ctrl/⌘ K`).

### Important Engineering Decisions
1. **Honest capability labeling:** Every lab, example, and curriculum row is classified as *Actual Python execution*, *Interactive visualization*, *Guided simulation*, *Concept only*, or *Not yet supported*. A simulation is never presented as a model result.
2. **Web Worker + timeout termination:** Because browsers cannot interrupt synchronous Python, long-running scripts (15 s timeout, 3000-step limit, recursion limit ~200) terminate and restart the worker cleanly.
3. **COOP/COEP headers for blocking `input()`:** Configured in both `next.config.mjs` and `vercel.json` to enable `SharedArrayBuffer`.
4. **Content-as-data architecture:** Topics, reference entries, exercises, and package matrices live in typed data files under `src/content/*` and are validated against real Pyodide in CI.

### Testing & Quality Assurance
Every push to `main` and pull request runs a 5-job GitHub Actions CI suite ([Run 51701975733](https://github.com/goutam-prusty/pylens/actions/runs/51701975733) on `4a71bd6fb4f5f98eb19f5731c717e8523adfe87d`):
- Python tracer tests (`test:py`), JS/TS unit & contract tests (`test:js`), lint, `tsc --noEmit`, and production build.
- Real Pyodide validation of examples, reference snippets, practice exercises, and ecosystem package status claims.
- Cross-browser Playwright regression (`e2e`), user journeys (`journeys`), and `axe-core` WCAG 2.2 AA audits across Chromium, Firefox, and WebKit (plus live CDN check on Chromium).

### Known Limitations & Unsupported Capabilities
- **Not a security sandbox:** Pyodide runs in a Web Worker, not a secure sandbox for untrusted code.
- **Browser runtime limits:** No PyTorch, TensorFlow, CatBoost, SHAP, Seaborn, FastAPI, PySpark, MongoDB, PostgreSQL, real threads, `asyncio.run`, or network access for HTTP lessons.
- **AI Engineer curriculum coverage:** Of 187 topics, 88 run real Python, 12 are interactive visualizations, 11 are guided simulations, 2 are concept-only, and 74 are unsupported.
- **Testing gaps:** No real Safari or physical mobile devices tested (Playwright WebKit is not Safari); no screen-reader testing (NVDA/JAWS/VoiceOver/TalkBack) performed.

### Links & Attribution
- **Source code:** https://github.com/goutam-prusty/pylens
- **Live demo:** https://pylens-sandy.vercel.app
- **Project status:** Released `v2.0.0` with implemented browser-native Python, workbench, and learning functionality, **ongoing maintenance**, and documented open issues (`#6`, `#7`, `#8`, `#10`, `#11`, `PR #1`). Release of `v2.0.0` does **not** mean maintenance work is finished.
- **AI assistance attribution:** *Requires owner confirmation before publishing (R-13 / R-25).*

---

## C. Proposed Structured Project Record (Draft — Portfolio V3 Compatible)

Inspected against `d:\goutamprusty-v3\studio\schemaTypes\project.ts` (read-only). **This record is a draft awaiting owner approval. Do not execute any Sanity writes.**

### Schema Field Classification

- **A. Established schema fields:** `workbookId` (required), `title` (required), `slug` (required), `summary` (required), `provenance`, `status` (required), `startDate`, `endDate`, `completedDate`, `category` (required), `tags`, `role` (required), `links` (`repo`, `live`, `demo`), `techStack` (required), `aiAttribution`, `evaluationNotes`, `coverImage`, `relatedResearch`, `relatedWriting`, `topics`, `body`, `sourceArchive`, `legacyFeatured`, `featured` (required), `editorialStatus`, `editorialNotes`.
- **B. Additive B6 fields (proposed, awaiting owner approval):** `implementationStatus`, `components`, `gallery`, `order`. Although these fields are present in `studio/schemaTypes/project.ts` with `PROPOSED` comments, **they are NOT approved** and must not be treated as finalized schema fields until the owner approves them.

### Draft Record (Owner-Controlled Values Left Unassumed)

```json
{
  "_type": "project",
  "workbookId": "TBD-OWNER-CONFIRM",
  "title": "PyLens",
  "slug": { "_type": "slug", "current": "pylens" },
  "summary": "An interactive Python execution and visualization environment that brings real Python, debugging, data science, and structured learning into the browser.",
  "provenance": null,
  "status": "draft",
  "category": "Developer Tools / Interactive Learning",
  "tags": ["Python", "Pyodide", "WebAssembly", "Next.js", "TypeScript", "Data Science", "Visualization"],
  "role": "Creator & Engineer",
  "links": {
    "repo": "https://github.com/goutam-prusty/pylens",
    "live": "https://pylens-sandy.vercel.app"
  },
  "techStack": [
    "Next.js 15.5",
    "React 19",
    "TypeScript 5",
    "Pyodide 0.26.4 (CPython 3.12.1)",
    "Monaco Editor 0.58",
    "React Flow (@xyflow/react)",
    "Dagre",
    "Tailwind CSS",
    "Playwright",
    "axe-core"
  ],
  "aiAttribution": null,
  "featured": null
}
```

### Proposed Additive B6 Fields (Draft Only — Not Approved)

```json
{
  "implementationStatus": "completed",
  "components": [
    { "name": "Pyodide Web Worker Runtime", "state": "completed", "note": "CPython 3.12.1 with COOP/COEP SharedArrayBuffer input()" },
    { "name": "AST Flowchart & sys.settrace Tracer", "state": "completed", "note": "3000-step limit, 15s timeout, ~200 recursion limit" },
    { "name": "Interactive Workbench (Monaco)", "state": "completed", "note": "Multi-file imports, CSV/JSON uploads, Matplotlib PNG + alt text" },
    { "name": "Curriculum & In-Browser Practice", "state": "completed", "note": "18 topics, 102 reference entries, 13 ecosystem domains" },
    { "name": "Open Maintenance & Upgrade Issues", "state": "in_progress", "note": "Tracked in issues #6, #7, #8, #10, #11, and PR #1" },
    { "name": "Real Safari / Device & Screen Reader Testing", "state": "planned", "note": "Open gap documented in docs/BROWSERS.md and docs/ACCESSIBILITY.md" }
  ],
  "gallery": [],
  "order": null
}
```

> **Note:** `workbookId`, `provenance`, `aiAttribution`, and `featured` are owner-controlled values and are **not assumed** here. `implementationStatus`, `components`, `gallery`, and `order` are **proposed additive B6 fields** present in the inspected source and explicitly awaiting owner approval.

---

## D. Evidence Inventory

| Evidence Item | Demonstrates | Source / URL | Commit | Verification Status | Public-Use Suitable |
|---|---|---|---|---|---|
| PyLens Repository | Source code, docs, tests | https://github.com/goutam-prusty/pylens | `4a71bd6` | Independently verified | Yes |
| Live Demo | Deployed Vercel Hobby app; live UI captured in visual-evidence pass | https://pylens-sandy.vercel.app | `4a71bd6` (live ref) | Captured at 1440×900 desktop (see [`./pylens-visual-evidence-report.md`](./pylens-visual-evidence-report.md)) | Yes |
| GitHub Actions CI Run `51701975733` | 5/5 passing jobs (unit, real Pyodide, Chromium/Firefox/WebKit e2e/journeys/a11y) | https://github.com/goutam-prusty/pylens/actions/runs/51701975733 | `4a71bd6` | Independently verified via GitHub API | Yes |
| `public/worker.js` | Pyodide 0.26.4 Web Worker loading & FS sync | `public/worker.js` | `4a71bd6` | Independently verified | Yes |
| `next.config.mjs` & `vercel.json` | COOP/COEP headers & `images.unoptimized: true` | Repo root | `4a71bd6` | Independently verified | Yes |
| `CURRICULUM_COVERAGE.md` | Exact 354/187 coverage breakdown | Repo root | `4a71bd6` | Independently verified | Yes |
| `docs/BROWSERS.md` & `docs/ACCESSIBILITY.md` | Cross-browser & WCAG 2.2 AA transparency | `docs/` | `4a71bd6` | Independently verified | Yes |
| Product Screenshots (16 PNG files) | Visually demonstrated desktop UI workflows across landing, workbench, debugging, flowchart, errors, plots, curriculum, labs, practice, and reference | [`./screenshots/`](./screenshots/) & [`./pylens-visual-evidence-report.md`](./pylens-visual-evidence-report.md) | `4a71bd6` (live capture 2026-12-29) | **Published & verified** (UI only; does not prove source-only or CI-only claims) | Yes (8 recommended public) |

### Published Screenshot Inventory (`./screenshots/`)

All 16 genuine desktop screenshots (`1440×900`, Chromium) are published in [`./screenshots/`](./screenshots/) and documented in [`./pylens-visual-evidence-report.md`](./pylens-visual-evidence-report.md):

1. `01-home-landing.png` — `/` (**Recommended Public**)
2. `02-workbench-ready.png` — `/workbench` (Internal / Optional)
3. `03-python-execution-output.png` — `/workbench` (**Recommended Public**)
4. `04-multifile-project-expense-tracker.png` — `/workbench` (**Recommended Public**)
5. `05-multifile-add-module.png` — `/workbench` (Internal / Optional)
6. `06-step-through-variables-callstack.png` — `/workbench` (**Recommended Public**)
7. `07-execution-flowchart-ast.png` — `/workbench` (**Recommended Public**)
8. `08-error-inspector-keyerror.png` — `/workbench` (**Recommended Public**)
9. `09-matplotlib-chart-plots.png` — `/workbench` (**Recommended Public**)
10. `10-learn-curriculum.png` — `/learn` (Optional Public)
11. `11-labs-catalog.png` — `/labs` (Internal)
12. `12-lab-normal-distribution.png` — `/labs/normal` (**Recommended Public**)
13. `13-practice-catalog.png` — `/practice` (Internal / Optional)
14. `14-guided-project-expense-tracker.png` — `/practice/proj-expense-tracker` (Internal)
15. `15-reference-index.png` — `/reference` (Internal / Optional)
16. `16-reference-keyerror-entry.png` — `/reference/err-keyerror` (Internal / Optional)

**Recommended public selections (8):** `01-home-landing.png`, `04-multifile-project-expense-tracker.png`, `03-python-execution-output.png`, `06-step-through-variables-callstack.png`, `07-execution-flowchart-ast.png`, `08-error-inspector-keyerror.png`, `09-matplotlib-chart-plots.png`, `12-lab-normal-distribution.png`.

> **Evidence boundary:** Screenshots demonstrate visible UI states and the specific workflows captured. They do **not** prove implementation details (e.g., Web Worker isolation, COOP/COEP headers, `sys.settrace` limits, or that every catalog item executes successfully) that only source code or CI can establish.

---

## E. Architecture Explanation

```mermaid
flowchart LR
  UI["Next.js 15 / React 19 UI\n(Workbench, Learn, Reference, Practice)"] -->|"postMessage (run, analyze, files, check)"| W["Web Worker\n(public/worker.js)"]
  W -->|"importScripts (jsDelivr CDN)"| PY["Pyodide 0.26.4\n(CPython 3.12.1 + WASM)"]
  PY --> TR["public/tracer.py\n(AST Flowchart, Lint, sys.settrace)"]
  UI -->|"COOP/COEP SharedArrayBuffer"| IN["Blocking input()"]
  UI --> LS["localStorage\n(~2 MB per project)"]
```

- **Main thread:** Renders the Next.js App Router pages, Monaco editor (`0.58.0`), React Flow flowchart, and panels. `Providers` preserves active workbench state across navigation.
- **Worker thread (`public/worker.js`):** Owns Pyodide `0.26.4`, mounts/unmounts uploaded data files and multi-file Python modules under `/home/pyodide/`, and handles timeouts by terminating and restarting the worker.
- **Tracer (`public/tracer.py`):** Performs AST flowchart building, heuristic static linting, and `sys.settrace` step streaming (with NumPy/pandas snapshots and Matplotlib PNG capture).

---

## F. Portfolio V3 Acceptance Mapping

| Requirement / AC | Status | Evidence / Notes |
|---|---|---|
| **R-04** Project index & case study | Draft ready | Case study draft in Section B |
| **R-13** AI assistance attribution | Needs owner input | `aiAttribution` left `null` until owner confirms |
| **R-20** No invented facts | Pass | All claims traced to repo files or CI API; missing items flagged |
| **R-21** Missing fields hide sections | Pass | No placeholder text added; `null`/omitted fields documented |
| **R-22** Planned vs implemented distinct | Pass | Draft separates completed features, ongoing maintenance issues, and planned testing gaps (`components[]` itself is a proposed B6 field awaiting owner approval) |
| **R-23** Research/writing untouched | Pass | Zero edits to any research/writing content |
| **R-24** Evidence-backed capabilities | Pass | Linked to `4a71bd6` source, CI run `51701975733`, and 16 screenshots in [`./screenshots/`](./screenshots/) |
| **R-25** Draft copy flagged for approval | Pass | Explicitly marked as draft throughout |
| **AC-C5** Status, provenance, attribution | Pending owner | `workbookId`, `provenance`, `aiAttribution`, and `featured` require owner confirmation; `implementationStatus` is a proposed B6 field |
| **AC-C6** Evidence-backed capabilities | Pass | Verified against source, CI, and visual evidence |
| **AC-C7** Owner review | Pending | Ready for owner review |

---

## G. Validation Report (Exact Commands & CI Results)

- **GitHub Actions CI Run:** `51701975733` (`4a71bd6fb4f5f98eb19f5731c717e8523adfe87d`) — **conclusion: `success`**
  - `Unit tests, lint, types, build`: `success` (`2026-12-25T01:29:18Z` → `01:30:39Z`)
  - `Examples, content and packages (real Pyodide)`: `success` (`01:29:17Z` → `01:33:29Z`)
  - `Browser tests (chromium)`: `success` (`01:29:17Z` → `01:38:20Z`) — includes live jsDelivr Monaco CDN check
  - `Browser tests (firefox)`: `success` (`01:29:27Z` → `01:38:06Z`) — CDN check skipped
  - `Browser tests (webkit)`: `success` (`01:29:17Z` → `01:39:00Z`) — CDN check skipped
- **Local repo safety check:** `d:\goutamprusty-v3` inspected read-only on branch `v3/p12-production-content-readiness` (`e4c30fc`; branch name is **not** proof that P11 has been accepted). No files in `d:\goutamprusty-v3`, PyLens application source, or Sanity content/schema were modified. No deployments or merges were performed.
