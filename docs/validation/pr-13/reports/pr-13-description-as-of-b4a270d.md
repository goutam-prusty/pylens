## Validation status (read this first)

Full report: `docs/VALIDATION.md`. **Final PR head: `b4a270d`**, which differs from code commit `74ccad5` only in that report. Sandbox validation, not GitHub Actions; the commits below are kept apart on purpose.

| Commit | What was checked | Result |
|---|---|---|
| `74ccad5` (code under review) | Sandbox, Chromium 158: lint, tsc, build, unit 88, e2e 316/316, journeys 143/143, axe 168/168, scripted scenarios 72/72 | pass |
| `74ccad5` | GitHub Actions run 51536049411 (not run by me; I read pass/fail only): checks, runtime, Chromium (incl. real-CDN step), Firefox, WebKit | success |
| `2099a3a` (previous head) | Sandbox full suite incl. `test:py` 105 (2 skipped, Python 3.12.13), examples 115, content, packages 10/10 | pass; **not rerun on `74ccad5`** (no file they use changed) |
| `b4a270d` (final head) | docs only; nothing run for it yet | Actions status pending at time of writing |

**Not verified in the sandbox:** Firefox, WebKit (Playwright downloads blocked), the real-CDN check (jsdelivr blocked), Safari, screen readers, real devices. Firefox, WebKit and CDN are covered only by the GitHub-hosted runs above.

**Fixes made during the final review (`74ccad5`):** "Open helper.py, line N" now lands on and marks line N (before, it only switched file); on phones the file name has its own row instead of being cut to "u…". Both have failing-before, passing-after evidence in the report. All scenario screenshots were inspected. Python 3.12.3 on Ubuntu fails 3 tracer tests that pass on 3.12.13 and in real Pyodide (interpreter patch difference, not an app defect).

Still a **draft**. Not for merge until you review. #8, #10 and #11 untouched.

---

## Workbench transformation (latest round)

Full write-up: `docs/WORKBENCH.md`. Figma: https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L (page "Workbench designs"). Before/after screenshots: `docs/screens/workbench/{before,after}`.

- **Architecture:** command bar (Run, Step through, Save, Project menu with Recent) → trace bar only after a run → **Write** / **Results** (Output, Error Inspector, Plots, Data) / **Understand** (Flowchart, Step list, Memory, Path) / one **Now** panel (explanation, variables, call stack).
- **Plots:** real Matplotlib figures, navigator, thumbnails, fit/actual size, expand with zoom, written description, phone parity. No table alternative (the worker returns images, not values).
- **First run:** Run shows the result; Step through pauses at step 1; "Step through from the start" after any run. Rationale in the doc (analysis, no user sessions).
- **Flowchart:** 6 dagre variants measured on 119 real graphs; the layout was not the cause (illegible zoom was). Large graphs now open at a readable zoom; Fit shows all; Step list is the text version. Loop-lane collapsing not implemented.
- **Styles:** `globals.css` = tokens/base only; `shell.css` = single component layer.
- **Accessibility fixes found by the new axe states:** focusable console and chart regions, correct filter role, contrast of future steps.

**Test assertions changed (deliberate, same intent):** tab names "Output Console" → "Output"; Variables/Call Stack tab clicks removed because they now sit in the always-visible Now panel; Execution Timeline/Map/Memory & Objects/Data tables → Step list/Path/Memory/Data; chart counts are read on the Plots tab (figures moved out of the console); "Space selects a tab" now uses Step list; one test clicks the Flowchart tab first. No assertions removed.

**Local (Chromium):** unit 88, py 105, examples 115/115, tsc and eslint clean, e2e 315/315, journeys 141/141 (one transient Ctrl+K timeout on a loaded machine in one run, passed on rerun), axe 168/168. CI on head `2099a3a` (run 51298432922): all five jobs green on Chromium, Firefox and WebKit. Two earlier CI attempts failed on one WebKit upload test (the remounted editor registers a programmatic edit a moment late; not reachable by typing) and once on an unrelated Firefox test (browser closed mid-test, passed on the next run); the test now repeats the edit until the app has registered it, with the assertion kept.

Still a **draft**. Not for merge until you review.

---

## UX research pass: specialist-assisted audit and fixes (latest commits)
**Tools actually used:** the `frontend-design` skill; the `design-skills:design-critique` plugin skill (heuristics, UX laws, IA, posture and excise frameworks); an independent audit by a separate reviewer agent that drove the running app with Playwright (desktop and 390px, light and dark, real Pyodide); axe-core; Chromium/Firefox/WebKit suites; the **Figma** connector (after you connected it) to generate a design-system file from the code tokens: https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L. **Not used:** the other enabled design plugin skills individually, screen readers, real Safari or devices. Figma limits: one variable mode on the current plan (light/dark are separate groups), proxy fonts, two components, and **no screens were redesigned in Figma**.

**Audit** (`docs/UX_AUDIT.md`, 13 findings with severity, users, rationale, fix and validation). Fixed in this pass:
- **Blocker:** the phone menu showed one link, because `backdrop-filter` on the header made it the containing block of the fixed menu. Now all 7 destinations show.
- **Blocker:** on a phone, Run hid the result. A finished run now shows Output (and the Error Inspector opens itself on errors); the active tab scrolls into view.
- Ctrl/Cmd+Enter was documented but did not exist; it now runs, including inside the editor.
- Multi-file errors: one-click "Open helper.py, line 2"; the Add-file default name is selected.
- Files opened from lessons or reference are named `enumerate_not_range_len_demo.py`, not by internal id; buttons say "Open in workbench" instead of "Run it"/"Run and step through" (they only navigate); File menu gains "Browse examples…".
- Tests: new journey "audit fixes", new unit test for demo names. **Two existing e2e assertions that encoded the old id-based file name (`py-if.py`) now expect `if_demo.py`** (deliberate behavior change, same strictness; nothing removed or loosened).

**Not done (open, from the audit):** Plots view for charts (F3), first Run lands on the last step (F4, needs a product decision), workbench toolbar/panel regrouping (F7), Open menu with recents (F6 partly), tab order, save-dialog hint, About/Examples list structure, terminology normalisation, flowchart quality. See `docs/UX_AUDIT.md`.

**Design system:** `docs/DESIGN_SYSTEM.md` (tokens, type, components, responsive, and honest debt: two stylesheet layers still need merging).

**Evidence:** before/after phone menu and run result in `docs/screens/ux/mobile/`.

**CI on head `9cffcc7`** (run 51017472616): all five jobs green (Chromium, Firefox, WebKit). Local Chromium: e2e 315/315, journeys 104/104, axe 156/156, JS 88, tsc and eslint clean. Dependencies unchanged.

## Product review pass (latest commits)
After a critical review of the running app (full write-up: `docs/DESIGN_REVIEW.md`):
- Fixed list hairlines that overhung the content column on every list page; replaced outlined status pills with plain text markers.
- Home now frames **Learn** and **Work** equally and adds a starting point for teachers and interview prep.
- Workbench: wider, taller editor, no soft wrap; mobile step controls fit on one row.
- Reference: A–Z jump index.
- Review screenshots: [home](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/desktop/home.png) · [learn](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/desktop/learn.png) · [workbench](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/desktop/workbench-before-run.png) · [after run](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/desktop/workbench-after-run.png) · [reference](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/desktop/reference.png) · [ecosystem](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/desktop/ecosystem.png) · [practice](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/desktop/practice.png) · mobile: [home](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/mobile/home.png) · [workbench](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/review/mobile/workbench.png).
- CI on head `da2f096` (run 50939077364): all jobs green on Chromium, Firefox and WebKit. One WebKit-only timing failure in an upload test appeared in the first run and was fixed by making the test retry.
- Still open: flowchart layout quality, two-row desktop toolbar, no Safari/real-device/screen-reader testing. #8, #10 and #11 untouched.

## PyLens product transformation: a Python platform, not a classroom tool

**Do not merge. Awaiting your product review.** Closes nothing; #8 and #10 (security) stay separate and untouched; #11 stays open.

### Vision and information architecture
PyLens is now organised for anyone working with Python (beginners through developers, analysts, ML practitioners, teachers, interview preppers), with no default persona.
- **Learn** – 14 areas, each with topic pages, examples and exercises (`src/content/*`).
- **Workbench** – editor, step tracing, variables/memory/call stack, flowchart, **multiple files**, data files (CSV/JSON in the in-browser file system), error inspector with Plain/Standard/Technical wording, drafts, saved work, exercise coach (Check, hints, solution after two tries), guided projects.
- **Reference** – language, built-ins, errors, packages, with search.
- **Practice** – exercises, challenges, debugging/review tasks, guided projects.
- **Ecosystem** – data, NumPy/pandas, statistics, ML, AI, NLP, web/APIs, automation, databases, testing, algorithms, security (educational only), scientific. Each page states what **runs in the browser, what loads on first import, and what cannot run**.
- Global **Ctrl/Cmd-K search**, settings dialog (theme, text size, explanation level). New topics, paths, libraries and projects are added as data; integrity tests enforce links and that every example, snippet and solution actually runs in Pyodide.

### Design system
Warm-paper light and graphite dark themes (system by default), serif display headings, one blue-ink accent, amber reserved for the execution cursor, hairline-rule lists instead of cards, no gradient/badge/icon clutter. Tokens in `globals.css`/`shell.css`; shared primitives in `ui.tsx` (Dialog, Menu, Tabs, RadioGroup, Tag, Crumbs, CodeBlock, Live, PageHead). Contrast of every token pair is asserted in both themes (`tests/contrast.test.ts`). AI chat is not part of the product surface.

### Before / after (desktop and mobile screenshots in `docs/screens/`)
Before: [home](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/before/01-home.png) · [workbench](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/before/05-workbench-ran.png).
After, desktop: [home](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/home.png) · [learn](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/learn.png) · [workbench](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/workbench-run.png) · [exercise](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/workbench-exercise.png) · [reference](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/reference.png) · [ecosystem](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/ecosystem.png) · [projects](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/projects.png) · [about](https://github.com/goutam-prusty/pylens/blob/feat/product-transformation/docs/screens/desktop/about.png).
After, mobile (390px): same set under `docs/screens/mobile/`.

### User journeys (automated, `tests/journeys.mjs`)
1 beginner: discover, run, error, fix · 2 independent learner: experiment, save, reopen, delete (2b: autosaved draft after restart) · 3 developer: multi-file program, import error names file and line · 4 analyst: dataset and real Matplotlib chart with text alternative · 5 advanced topic · 6 keyboard only · 7 small screen. Plus an exercise journey, persistence, search, and failure scenarios: runtime download blocked, interrupted/restarted runs, invalid code, removed files, 200k-line output, step-limit/long-running code, unsupported packages, refresh/navigation, repeated multi-file runs.

### Accessibility (target WCAG 2.2 AA)
Landmarks, skip link, focus moves to the page heading on navigation, roving-tabindex tabs/radios, dialog focus trap with stacking, menus return focus, live-region step announcements, reduced motion, 200% zoom/390px reflow, chart alt text generated from the figure, splitter semantics, shortcut ownership so arrow keys inside widgets don't step the program. **axe-core (WCAG 2.0–2.2 A/AA): 156 checks, 0 violations in all three engines**, over 16 pages × light/dark × desktop/mobile plus workbench states, menus, dialogs, palette and exercise coach. Details and third-party limits (Monaco, React Flow) in `docs/ACCESSIBILITY.md`. **Not done: no screen-reader (NVDA/JAWS/VoiceOver) testing, and automated checks find only a subset of issues.**

### Browser matrix (CI run 50797311226, Playwright engines)
| Engine | Version | e2e | journeys | axe |
|---|---|---|---|---|
| Chromium | 153.0.8010.12 | 315/315 | 98/98 | 156/156 |
| Firefox | 155.0 | 315/315 | 97/97 (one assertion skipped) | 156/156 |
| WebKit | 26.6 | 315/315 | 98/98 | 156/156 |

Honest caveats: **WebKit automation is not Safari** (no real macOS/iOS Safari, no real devices or touch hardware). Playwright Firefox ignores colour-scheme emulation, so "theme follows the system" is skipped there. Firefox/WebKit cannot be installed in the authoring sandbox, so they are verified on GitHub Actions only. Pyodide/Wasm performance on low-end phones is untested.

### Verification
Unit/lint/types/build, 105 Python tests (also on Pyodide 3.12), 87+ JS tests, 115 examples, content/package checks in real Pyodide, all green on the final commit. Existing regression tests retained, none weakened; e2e assertions changed only for renamed labels (below).

### Notable changes to review
- Labels renamed: Teacher → Technical, "Quiz me" → "Predict each branch", "Teaching notes" → Notes, "Ask students" → "Questions to ask yourself", `Key idea.`; tests updated to match.
- New devDependency **`axe-core@4.10.2`** (tests only). Next 15.5.31, React 19.3.1, Monaco 0.58.0, DOMPurify 3.4.17 unchanged.
- `.gitignore` `coverage/` → `/coverage/`: the old pattern silently excluded `src/app/learn/coverage/` (CI-only 404).
- Execution/tracing preserved; additions: multi-file execution with module purge, `check_solution`, figure descriptions, file/line in errors from other project files.

### Independent review
A separate reviewer raised 12 findings; all high/medium were fixed (clear-data confirmation, dirty state on run-file swap, check timeout/file sync, presentation-mode reset, draft handling, dialog stacking, menu focus return, reserved module names, copy accuracy, state reset on load) with a regression journey. A late CI run caught one remaining edge (swapping the run file after adding a new file), fixed in the final commits.

### Remaining limitations and follow-ups
- `aria-controls` for inactive tab panels; multi-file/data-file Download as a bundle; silent no-op when opening an unknown id; an unrestored draft can be overwritten by new work; project size-limit message ownership.
- No real-device, Safari or screen-reader testing; Monaco and React Flow accessibility is limited by those libraries.
- Not every library runs in the browser (see Ecosystem and `LIMITATIONS.md`). Security follow-ups #8 and #10 remain open.

https://claude.ai/code/session_015uqkpbKkpCA31TT1ZgvBv5

https://claude.ai/code/session_015uqkpbKkpCA31TT1ZgvBv5

---
_Generated by [Claude Code](https://claude.ai/code)_


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_015uqkpbKkpCA31TT1ZgvBv5
