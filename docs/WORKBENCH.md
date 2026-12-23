# Workbench architecture and UX decisions

Designs: Figma file https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L, page "Workbench designs": [1 Initial](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=4-3), [2 Stepping](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=4-67), [3 Error in helper file](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=4-190), [4 Plots](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=4-315), phone frames [M1 Code](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=5-47), [M2 Results and error](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=5-85), [M3 Plots](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=5-113), and [5 Dense loop and step list](https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L?node-id=5-156). The frames use the file's colour variables, text styles and Button component. Where the build differs from the frames, see "Differences from the designs".

## Organised around seven tasks

| Task | Where it lives | Code |
|---|---|---|
| Write and edit | **Write** panel: file tabs, editor. | `Workbench.tsx` `editor` |
| Run and control | **Command bar**: Run (Ctrl/⌘ Enter), Step through, file name and saved state, runtime status. Then the **trace bar** (Back, Play, Next, slider, speed, Predict) which exists only once there is a trace. | `toolbar`, `trace` |
| Inspect results | **Results** tabs: Output, Error Inspector (dot when something needs attention), Plots (count), Data. | `outPanel` |
| Visualise charts and data | **Plots** (real Matplotlib figures) and **Data** (DataFrames, arrays). | `Plots.tsx`, `DataView` |
| Understand execution | **Understand** tabs: Flowchart, Step list, Memory, Path. Below them a single **Now** panel: the step's explanation, variables and call stack together. | `rpanel`, `nowPanel` |
| Navigate and manage files | File tabs, and the **Project** menu: open a .py file, add, rename, make-the-run-file, delete, download one or all, reset, clear, new, saved work, browse examples, **Recent**. | `toolbar` menu, `lib/recents.ts` |
| Diagnose and fix errors | Error Inspector, "Open helper.py, line N" for errors in another file, the Understand zone shows the failing step. | `errPanel` |

Toolbar hierarchy: primary (Run, Step through) → project (Data files, Save, Project menu) → presentation. Advanced options stay inside the Project menu and the trace bar (speed, Predict).

## First-run decision: Run vs Step through

The question: should the first Run land on the finished program or on step 1? (Audit finding F4.)

Evidence considered (no usability sessions were run; this is analysis, not participant data):
- The independent audit reported that the first Run "jumped to the last step", and that a newcomer cannot tell that stepping is the product's main feature.
- Jakob's law: in editors, notebooks and terminals "Run" means "execute and show me the result". Landing on step 1 makes the output panel look empty after a successful Run, which reads as failure.
- Charts, printed output and errors are only visible at the end of the trace, and the Plots and Error tabs are the first thing a beginner needs.
- But stepping is what this product is for. A beginner who only ever sees "Run" never finds it.

Options: (A) keep Run landing on the end; (B) Run lands on step 1; (C) two verbs.

**Decision: C.** `Run` runs to completion and shows the result. `Step through` is a first-class button next to it: it runs and then waits on step 1. After any run, the trace bar offers "Step through from the start" (it rewinds, no re-run). Before the first run, the Now panel carries a short guide that names both. This keeps every existing assertion about the end-state landing, and makes stepping discoverable. If real users show the guide is ignored, the next experiment is making Step through the default for Learn lessons only.

Tests: `workbench · first run …` covers both verbs and the trace bar. No assertion about landing on the last step was changed.

## Plots

`Plots.tsx` shows one figure at a time at the panel size, with: Previous and Next, a thumbnail strip when there are several, "Actual size" / "Fit to panel", an Expand dialog with zoom (25% to 400%, scrollable), and the chart's text description. Figures are the real Matplotlib PNGs from the worker; each is gated by the step that drew it, so stepping back removes later charts (existing behaviour, kept). The Plots tab opens by itself when the first chart is drawn and shows the count. On a phone Plots is its own tab and a finished run with charts and no error ends there.

Chart alternatives: every figure's description (its alt text, generated from the chart) is visible in a "Description of this chart" disclosure beside it. A "view as table" alternative is **not** provided: the worker returns only the rendered image and its description, not the plotted values.

## Flowchart on dense loops: investigation

Method: 119 real graphs (all examples plus four dense nested-loop programs) were produced by the Python analyzer and laid out under six dagre variants, counting edge crossings (`/tmp` scripts summarised here; `layoutOptions` is exported from `src/lib/graph.ts` for this purpose).

| Variant | Crossings across 48 graphs with ≥14 nodes | Total edge length |
|---|---|---|
| baseline (network-simplex) | 10 | 87,837 |
| tight-tree | 10 | 87,837 |
| longest-path | 7 | 96,185 |
| greedy acyclicer | 10 | 86,176 |
| wider spacing | 11 | 91,216 |
| greedy + wider | 10 | 89,380 |

Finding: dagre's layout is not the cause. The worst dense program has 2 crossings; no variant changes that meaningfully, and longest-path trades 3 fewer crossings for 10% longer edges. The layout engine is unchanged (no performance risk). What actually made large loops unreadable was **fit-to-view**: a 12-node nested loop fits a 600 px panel at about 40% zoom, so labels were illegible and loop-back edges ran as long thin diagonals.

Change: a graph whose fit zoom would be below 60% now opens at 60%, top-aligned, with a note ("Fit shows everything. The Step list tab is the text version."). Fit always shows the whole program. While running, the camera already follows the current node. The **Step list** (the former Execution Timeline) is the text alternative and now has a proper filter group and passing contrast for future steps.

Not done: collapsing loop bodies into lanes (the "lanes" frame in Figma is a design direction, not implemented).

## Stylesheets

`globals.css` is now tokens, base and Tailwind directives only. `shell.css` is the single component layer: the rules that used to live in `globals.css` come first, in their original order, followed by the shell rules; 45 declarations that the shell layer was already overriding were removed. Visual diffs before and after consolidation were checked by screenshot and by the full suites. The Figma variables mirror the tokens in `globals.css`.

## Differences from the designs

- Before the first run the Understand zone still shows the live flowchart preview of the code, plus the guide in the Now panel, instead of one empty state: the preview is useful before running and existing journeys rely on it.
- "Data" moved to Results, as designed; the Figma "Step list" tab is the former Timeline.
- The dense-loop "lanes" frame is not implemented.
- Phone: the Figma frames show four tabs; the build has ten scrolling tabs (Code, Output, Plots, Flowchart, Explain, Variables, Step list, Memory, Path, Data) because one column cannot show the combined Now panel.

## Remaining limitations

- No usability sessions, screen-reader or real-device testing. WebKit in CI is Playwright's WebKit, not Safari.
- No table alternative for charts (see above).
- Recents are per browser (localStorage); they hold example and saved-program ids and titles only.
- Download all files triggers one download per file (no zip).
- Tab order: Run is the first control inside the workbench; the site header's links come before it.
