# PyLens — Final Owner Decisions & Case-Study Approval Package

> **Document Status:** Final Draft for Owner Approval (R-25) — **NOT approved for publication.**
> **No Sanity writes, schema changes, merges, deployments, or Portfolio V3 modifications have been performed.**
>
> **Verified Repository References:**
> - **PyLens evidence branch:** `portfolio/pylens-evidence-review` at `e87fd96338a442ee0d2246669bd30a9a4aa34adf` (source reference commit: `4a71bd6fb4f5f98eb19f5731c717e8523adfe87d`, package `v2.0.0`)
> - **Portfolio V3 inspected branch:** `v3/p12-production-content-readiness` at `e4c30fc` (left completely untouched; existing P05/P09 working-tree modifications preserved)
> - **Evidence directory:** [`./README.md`](./README.md) · [`./pylens-portfolio-readiness.md`](./pylens-portfolio-readiness.md) · [`./pylens-visual-evidence-report.md`](./pylens-visual-evidence-report.md) · [`./screenshots/`](./screenshots/)

---

## Section A — Project Recommendation

| Field | Recommendation | Evidence / Rationale |
|---|---|---|
| **Recommended project title** | **PyLens** | Matches `package.json`, repository name, live app branding, and existing drafts. |
| **Recommended short description** | *An interactive Python execution and visualization environment that brings real Python, debugging, data science, and structured learning into the browser.* | Accurately frames the verified product without hype, fabricated metrics, or claiming full curriculum execution. |
| **Recommended public status** (`status` field) | **`completed`** (recommended only if paired with an explicit maintenance note in the body) **OR** **`in_progress`** (conservative alternative) | Existing Portfolio V3 schema supports: `completed`, `published`, `in_progress`, `in-progress`, `archived`, `draft`. PyLens has a released `v2.0.0` with working browser-native Python, debugging, data science, and structured learning, plus ongoing maintenance issues (`#6`, `#7`, `#8`, `#10`, `#11`, `PR #1`). Do **not** publish as `draft`. Recommendation: **`published`** or **`completed`** with ongoing maintenance clearly stated in the case study (or `in_progress` if the owner prefers to highlight active maintenance). |
| **Recommended featured status** (`featured` field) | **Yes (`true`) — Owner confirmation required** | Strongest evidence-backed engineering showcase available for AI/software engineering positioning: real Pyodide/WASM Web Worker runtime, `sys.settrace` debugging, AST visualization, 5/5 passing CI jobs across 3 browser engines, and 16 genuine live screenshots. |

### Why PyLens Deserves a Portfolio Entry
1. **Substantive systems engineering:** Runs real CPython `3.12.1` via Pyodide `0.26.4` in a Web Worker with `COOP`/`COEP` `SharedArrayBuffer` support for blocking `input()`, timeout/restart isolation, and multi-file virtual filesystem mounting.
2. **Demonstrable debugging & visualization depth:** Combines Monaco Editor (`0.58.0`), `sys.settrace` step-through tracing, AST flowchart generation (React Flow + dagre), variables/call-stack views, Error Inspector, and Matplotlib PNG rendering with generated text descriptions.
3. **Verifiable quality & intellectual honesty:** Backed by a 5-job GitHub Actions CI suite ([Run 51701975733](https://github.com/goutam-prusty/pylens/actions/runs/51701975733)) and a generated coverage matrix (`CURRICULUM_COVERAGE.md`) that explicitly separates real execution from visualization, simulation, concept-only, and unsupported topics.

---

## Section B — Owner Decisions (Required Before Sanity Integration)

None of the following owner-controlled fields have been guessed, fabricated, or written to Sanity.

### 1. `workbookId` (Required in `project.ts`)
- **Current evidence:** Required `string` field in `D:\goutamprusty-v3\studio\schemaTypes\project.ts`. No PyLens workbook identifier exists in `D:\pylens` documentation or README files.
- **Proposed value:** **UNRESOLVED — Do not generate an arbitrary ID.**
- **Reasoning:** Portfolio V3 expects canonical workbook identifiers from the owner's project records. Inventing an ID risks breaking cross-references or failing R-20 (no invented facts).
- **What owner needs to confirm:** Provide the official `workbookId` for PyLens (or confirm whether a new canonical ID should be assigned).

### 2. `provenance` (Optional in `project.ts`)
- **Supported schema values:** `Independent`, `Built during training`, `Guided exercise`, `Collaborative`
- **Current evidence:** Public personal repository (`goutam-prusty/pylens`) with creator-owned architecture and documentation. Note that `LIMITATIONS.md` explicitly attributes curriculum topic *names* to DataMites® 2026 brochures for ordering purposes (this is not source-code provenance).
- **Proposed value:** **`Independent`** (subject to owner confirmation).
- **Reasoning:** Evidence strongly supports independent engineering ownership rather than a guided exercise or training deliverable, but ownership of public repos alone does not conclusively prove zero external collaboration or training origin.
- **What owner needs to confirm:** Confirm `Independent` (or select another supported value if PyLens was collaborative or built during training).

### 3. `aiAttribution` (Optional in `project.ts`, governs R-13)
- **Current evidence:** No AI-assistance attribution statement, model breakdown, or contribution percentage exists in `D:\pylens` docs. (`LIMITATIONS.md` covers third-party curriculum topic naming, not AI coding assistance.)
- **Proposed value:** **UNRESOLVED (`null` until owner confirms).**
- **Reasoning:** R-13 and R-20 prohibit fabricating tool names, model names, or contribution percentages.
- **What owner needs to confirm:** Specify the exact AI-assistance statement to publish (which tools/models were used and for what scope, or explicitly confirm none to disclose).

### 4. `featured` (Required `boolean` in `project.ts`)
- **Current evidence:** High technical depth, live demo (`https://pylens-sandy.vercel.app`), verified 5/5 CI run (`51701975733`), and 16 genuine desktop screenshots. Trade-offs: open maintenance issues (`#6`, `#7`, `#8`, `#10`, `#11`), unverified real Safari/mobile/screen-reader testing, and 40% unsupported de-duplicated curriculum topics.
- **Proposed value:** **`true`** (subject to owner confirmation).
- **Reasoning:** PyLens clearly demonstrates production-minded frontend, runtime, testing, and AI-adjacent engineering. Its known limitations are transparently documented rather than hidden.
- **What owner needs to confirm:** Confirm `featured: true` (or `false` depending on overall portfolio balance against other projects).

---

## Section C — B6 Schema Decision

Inspected in `D:\goutamprusty-v3\studio\schemaTypes\project.ts` (read-only; branch `v3/p12-production-content-readiness` at `e4c30fc`). **All four B6 fields remain marked `PROPOSED additive field (awaiting owner approval — B6)`.**

### 1. Established Fields (Already Approved in Schema)
`workbookId` (req), `title` (req), `slug` (req), `summary` (req), `provenance`, `status` (req), `startDate`, `endDate`, `completedDate`, `category` (req), `tags`, `role` (req), `links` (`repo`, `live`, `demo`), `techStack` (req), `aiAttribution`, `evaluationNotes`, `coverImage`, `relatedResearch`, `relatedWriting`, `topics`, `body`, `sourceArchive`, `legacyFeatured`, `featured` (req), `editorialStatus`, `editorialNotes`.

### 2. Proposed B6 Fields Evaluation

| Proposed Field | Portfolio Requirement Supported | Can an Existing Field Serve It? | Necessary for PyLens MVP? | Impact if NOT Approved |
|---|---|---|---|---|
| `implementationStatus` | Separates real build state from CMS publication `status` | Partially — `status` + explicit prose in `body` | **No** (nice to have) | PyLens can still communicate `v2.0.0` release vs. ongoing maintenance clearly in `body`. |
| `components` | Drives structured pipeline view distinguishing `completed` / `in_progress` / `planned` | Yes — a structured Markdown/Portable Text table in `body` | **No** | No structured component pipeline widget on the case study; editorial transparency remains intact. |
| `gallery` | Ordered multi-image screenshot showcase (`assetPath`, `alt`, `caption`) | Partially — inline images inside `body` (Portable Text) | **Recommended** if a dedicated gallery component is desired; otherwise optional | Screenshots must be embedded directly in `body` instead of a dedicated gallery strip. |
| `order` | Explicit editorial sorting on `/projects` | Partially — `featured` + date sorting | **No** | Project order falls back to default sorting rules. |

### Minimum Viable Schema Recommendation
**PyLens can be published using established schema fields alone** (`title`, `slug`, `summary`, `status`, `category`, `tags`, `role`, `links`, `techStack`, `coverImage`, `body`, `featured`, plus owner-confirmed `workbookId`, `provenance`, `aiAttribution`).
- **Recommendation:** Do **not** block the first PyLens entry on all four B6 fields. If the owner wants to approve only the highest-value addition, approve **`gallery`** for the 8-screenshot visual showcase; keep `implementationStatus`, `components`, and `order` deferred unless the Portfolio V3 UI requires them.

---

## Section D — Final Case-Study Copy (Draft — R-25)

> **DRAFT ONLY — Requires owner approval before publishing. Do not copy unresolved attribution lines into Sanity as-is.**

### Title
PyLens

### Short Description
An interactive Python execution and visualization environment that brings real Python, debugging, data science, and structured learning into the browser.

### 1. Project Overview
PyLens is a browser-based Python execution, debugging, and learning environment built with Next.js 15, React 19, TypeScript, Monaco Editor, and Pyodide. It lets users write, run, step through, and visualize Python code directly in the browser without installing local interpreters, managing virtual environments, or sending code to a backend server.

### 2. Problem Being Addressed
Learning Python, debugging control flow, and experimenting with data science usually require fragmented local setup: Python installations, package environments, editors, debuggers, and plotting windows. When learners encounter errors or abstract concepts, static code snippets rarely show what the interpreter is actually doing line by line.

### 3. Product Vision
Provide a transparent, zero-setup visual laboratory where learners and engineers can execute real Python, inspect runtime state, visualize AST structure, and explore data science concepts—while clearly separating what runs as real CPython execution from what is visualized, simulated, or conceptual.

### 4. Intended Users
- Beginners learning Python syntax, control flow, and error reading.
- Developers debugging small multi-file Python scripts or inspecting execution flow.
- Data science and ML learners exploring NumPy, pandas, Matplotlib, and statistical concepts.
- Educators demonstrating live Python execution without classroom installation friction.

### 5. Key Product Capabilities (Implemented)
- **Browser-native Python execution:** Real CPython `3.12.1` via Pyodide `0.26.4` in a Web Worker—no backend, no accounts, and no API keys.
- **Multi-file interactive workbench:** Monaco Editor (`0.58.0`) with multi-file projects, cross-file imports, autosave to `localStorage`, and global search (`Ctrl/⌘ K`).
- **Step-through debugging & AST visualization:** Line-by-line execution tracing (`sys.settrace`), variables and call-stack inspection, execution timeline, interactive AST flowchart (React Flow + dagre), and a structured Error Inspector.
- **Data science & plotting:** On-demand loading for NumPy `1.26`, pandas `2.2`, SciPy `1.12`, Matplotlib `3.5` (PNG via Agg with generated text descriptions), scikit-learn `1.4`, statsmodels `0.14`, XGBoost, LightGBM, pydantic, NLTK, DuckDB, and `sqlite3`.
- **Structured learning & reference:** 18 curriculum topics, 5 suggested paths, 16 interactive labs, 115 runnable examples, 102 reference entries (including 19 common errors with failing and fixed snippets), 39 in-browser checked exercises, 4 guided multi-file projects, and 13 ecosystem domains.

### 6. Technical Architecture
- **Main thread (`Next.js 15 / React 19`):** Renders App Router pages, Monaco Editor, React Flow flowchart, and learning views. Shared providers keep active workbench state intact during navigation.
- **Worker thread (`public/worker.js`):** Owns the Pyodide `0.26.4` runtime, loads packages from jsDelivr on demand, mounts/unmounts multi-file Python modules under `/home/pyodide/`, and handles timeouts by terminating and restarting the worker cleanly.
- **Tracer (`public/tracer.py`):** Performs AST flowchart construction, heuristic static linting, and `sys.settrace` step streaming with NumPy/pandas snapshots and Matplotlib PNG capture.
- **Persistence:** Project state is stored locally in `localStorage` (~2 MB per project).

### 7. Python Execution & Pyodide Integration
All Python code executes client-side in WebAssembly via Pyodide `0.26.4` (CPython `3.12.1`). Because browsers cannot interrupt synchronous Python directly, PyLens enforces a 15-second timeout, a 3,000-step trace limit, and a recursion limit of ~200, terminating and restarting the Web Worker when limits are exceeded. `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers are configured in both `next.config.mjs` and `vercel.json` so Python's `input()` can block cleanly using `SharedArrayBuffer`.

### 8. Interactive Debugging & Visualization
When running code, `public/tracer.py` captures execution steps alongside variable state and call-stack frames, letting users scrub forward and backward through execution. The AST flowchart highlights active nodes and dashed call edges (for example, stepping into helper functions). When exceptions occur—such as a `KeyError`—the Error Inspector pairs the traceback with structured guidance, likely fixes, and completed versus failed step markers. Matplotlib plots render as PNGs with generated text descriptions for accessibility.

### 9. Learning & Practice Experience
PyLens organizes content as typed data modules under `src/content/*` (`topics.ts`, `reference.ts`, `practice.ts`, `domains.ts`). Learners can move from guided paths and runnable examples to interactive statistical/ML labs, in-browser checked exercises, and multi-file guided projects such as the Expense Tracker. Reference entries include failing and fixed snippets that open directly in the workbench.

### 10. Important Engineering Decisions
1. **Honest capability labeling:** Every lab, example, and curriculum row is classified as *Actual Python execution*, *Interactive visualization*, *Guided simulation*, *Concept only*, or *Not yet supported*. Simulations are never presented as real model outputs.
2. **Web Worker termination for runtime safety:** Long-running or infinite loops terminate and restart the worker without freezing the main UI thread.
3. **Content-as-data validation in CI:** Reference snippets, examples, practice exercises, and ecosystem package claims are validated against real Pyodide in GitHub Actions.
4. **Disabled Next.js image optimizer:** `next.config.mjs` sets `images: { unoptimized: true }` to remove `/_next/image`, avoiding image-optimizer advisories.

### 11. Testing & Quality Assurance
Every push to `main` and pull request runs a 5-job GitHub Actions CI suite ([Run 51701975733](https://github.com/goutam-prusty/pylens/actions/runs/51701975733) at commit `4a71bd6fb4f5f98eb19f5731c717e8523adfe87d` — all 5 jobs passing):
- Python tracer unit tests (`test:py`), JS/TS unit and contract tests (`test:js`), lint, `tsc --noEmit`, and production build.
- Real Pyodide validation of examples, reference snippets, practice exercises, and package status claims.
- Cross-browser Playwright regression (`e2e`), user journeys (`journeys`), and `axe-core` WCAG 2.2 AA audits across Chromium, Firefox, and WebKit (plus a live jsDelivr Monaco CDN check on Chromium).

### 12. Security & Privacy Boundaries
- **Client-side privacy:** User code runs in the browser; no backend stores code, accounts, or API keys.
- **Critical caveat:** **Pyodide is not a security sandbox.** A Web Worker isolates execution from the main UI thread, but it does not make running untrusted code safe on a page holding sensitive credentials.
- **External CDN dependencies:** Pyodide `0.26.4` (~10 MB initial download, 5–40 MB scientific packages on demand) and Monaco files load from external CDNs (`#6` tracks integrity checking for Monaco CDN files).
- **Local storage:** Clearing browser site data deletes saved projects; there is no cross-device sync.

### 13. Current Limitations
- **Browser runtime boundaries:** No PyTorch, TensorFlow, CatBoost, SHAP, Seaborn, FastAPI, PySpark, MongoDB, PostgreSQL, real threads, `asyncio.run`, or network access for HTTP lessons.
- **Curriculum coverage (honest breakdown):** Across 354 de-duplicated topics in `CURRICULUM_COVERAGE.md`, 174 (49%) run real Python, 25 (7%) are interactive visualizations, 11 (3%) are guided simulations, 2 (1%) are concept-only, and 142 (40%) are not yet supported. For the 187 AI Engineer topics specifically: 88 (47%) execute real Python, 12 (6%) visualize, 11 (6%) simulate, 2 (1%) are concept-only, and 74 (40%) are unsupported.
- **Testing gaps:** Real Safari, physical mobile devices, and screen-reader testing (NVDA/JAWS/VoiceOver/TalkBack) have not yet been performed. Playwright WebKit is not real Safari.
- **Minor UI observation:** At 1440×900, longer filenames (e.g., `untitled.py · edited`) can wrap the `Present` toolbar button onto a second row.

### 14. Project Status
Released **`v2.0.0`** with implemented browser-native Python, workbench, debugging, and learning features, **ongoing maintenance**, and documented open issues:
- `#11` (open): Intermittent browser check — loop back edge did not appear
- `#10` (open): Migrate to Next.js 16 before 31 January 2027 (also clears PostCSS finding)
- `#8` (open): Reassess DOMPurify advisories when a newer Monaco release is available
- `#7` (open): Test browsers and platforms beyond Chromium on Linux
- `#6` (open): Consider integrity checking for Monaco files loaded from the CDN
- `PR #1` (open): Add `TEST_REPORT.md` baseline audit and verification results

### 15. Links
- **Source code:** https://github.com/goutam-prusty/pylens
- **Live demo:** https://pylens-sandy.vercel.app

### 16. AI Assistance Attribution
> *Pending explicit owner confirmation (R-13 / R-25). Do not publish until the owner supplies approved wording.*

---

## Section E — Public Evidence Selection

The 8 recommended screenshots from the 16-screenshot inventory in [`./screenshots/`](./screenshots/) are confirmed as the strongest, least redundant, recruiter-facing sequence:

| Order | Filename | Route | Purpose in Case Study |
|---|---|---|---|
| 1 | `01-home-landing.png` | `/` | Immediate product framing, hero positioning, and navigation overview |
| 2 | `04-multifile-project-expense-tracker.png` | `/workbench` | Demonstrates multi-file IDE capability (`main.py`, `expenses.py`) |
| 3 | `03-python-execution-output.png` | `/workbench` | Shows real Pyodide execution stdout (`main.py` step 51/51) |
| 4 | `06-step-through-variables-callstack.png` | `/workbench` | Highlights `sys.settrace` stepping, variables, and call-stack debugging |
| 5 | `07-execution-flowchart-ast.png` | `/workbench` | Showcases AST flowchart visualization and call edges |
| 6 | `08-error-inspector-keyerror.png` | `/workbench` | Demonstrates structured `KeyError` diagnostics and likely-fix guidance |
| 7 | `09-matplotlib-chart-plots.png` | `/workbench` | Confirms real Matplotlib PNG plotting with accessible description |
| 8 | `12-lab-normal-distribution.png` | `/labs/normal` | Demonstrates interactive statistical visualization lab |

*Internal/optional screenshots (not selected for default public gallery):* `02`, `05`, `10`, `11`, `13`, `14`, `15`, `16`.

---

## Section F — Remaining Gaps & Unverified Items

### Genuine Blockers (Before Sanity Publication)
1. **`workbookId` not yet provided** by owner (required field in `project.ts`).
2. **`provenance` not yet confirmed** by owner.
3. **`aiAttribution` not yet confirmed** by owner (R-13).
4. **`featured` not yet confirmed** by owner (required boolean in `project.ts`).
5. **Final case-study copy approval** not yet granted (R-25).
6. **B6 schema decision** (approve `gallery` / other proposed fields or publish using established fields only).

### Optional Improvements (Non-Blocking)
- Capture mobile/tablet responsive screenshots (`390×844`, `768×1024`).
- Capture dark mode, CSV/JSON upload, Search modal (`Ctrl/⌘ K`), and `/ecosystem` screenshots.
- Perform real Safari, physical mobile device, and screen-reader testing (tracked under `#7` and `docs/ACCESSIBILITY.md`).
- Resolve open maintenance/security issues (`#6`, `#8`, `#10`, `#11`, `PR #1`).

---

## Section G — Portfolio V3 Requirements Mapping

| Requirement / AC | Status | Notes |
|---|---|---|
| **R-04** Project index & case study | Draft ready | Section D provides complete draft copy |
| **R-13** AI assistance attribution | **Needs owner input** | Left unresolved; no invented attribution |
| **R-20** No invented facts | Pass | All claims traced to source, CI `51701975733`, or 16 screenshots |
| **R-21** Missing fields hide sections | Pass | No placeholder text intended for publication |
| **R-22** Planned vs implemented distinct | Pass | Separates `v2.0.0` implementation, open maintenance issues, and testing gaps |
| **R-23** Research/writing untouched | Pass | Zero edits to research/writing content |
| **R-24** Evidence-backed capabilities | Pass | Backed by source files, CI, and live screenshots |
| **R-25** New copy requires owner approval | **Pending owner** | Explicitly flagged as draft |
| **AC-C5** Status, provenance, attribution | **Pending owner** | Awaiting `workbookId`, `provenance`, `aiAttribution`, `featured` |
| **AC-C6** Evidence-backed capabilities | Pass | Verified against source, CI, and screenshots |
| **AC-C7** Owner review | **Pending owner** | Ready for owner sign-off using checklist below |

---

## Section H — Owner Approval Checklist

- [ ] **Approve project title & summary:** `PyLens` — *"An interactive Python execution and visualization environment that brings real Python, debugging, data science, and structured learning into the browser."*
- [ ] **Confirm `workbookId`:** `______________________________` *(required)*
- [ ] **Confirm `provenance`:** `Independent` / `Built during training` / `Guided exercise` / `Collaborative`
- [ ] **Confirm `status`:** `completed` (with maintenance note) / `published` / `in_progress`
- [ ] **Confirm `featured`:** `true` / `false`
- [ ] **Confirm `aiAttribution` text (or none):** `______________________________`
- [ ] **B6 schema decision:** Use established fields only / Approve `gallery` only / Approve all four (`implementationStatus`, `components`, `gallery`, `order`)
- [ ] **Approve final case-study copy (Section D)**
- [ ] **Approve 8-screenshot public gallery selection (Section E)**
- [ ] **Authorize future Sanity integration step** *(separate task — not performed here)*
