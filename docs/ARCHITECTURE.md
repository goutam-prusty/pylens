# PyLens product architecture

PyLens is a place to learn Python, understand what a program does, experiment, and work on small real projects.
It runs real CPython 3.12 (Pyodide) in a Web Worker in the browser. Nothing is uploaded.

## Sections

| Section | Route | Purpose | Source of truth |
| --- | --- | --- | --- |
| Learn | `/learn`, `/learn/[topic]`, `/paths/[id]`, `/examples`, `/labs` | Topics, ordered runnable lessons, suggested paths, interactive labs | `src/content/topics.ts`, `src/lib/examples*.ts`, `src/labs/` |
| Workbench | `/workbench` | Editor, multiple files, step tracing, flowchart, variables, memory, call stack, errors, data files, charts | `src/components/Workbench.tsx` + `public/tracer.py`, `public/worker.js` |
| Reference | `/reference`, `/reference/[id]` | Concepts, built-ins, standard library, idioms, error explanations | `src/content/reference.ts` |
| Practice | `/practice`, `/practice/[id]` | Exercises, debugging tasks, challenges, code reviews, guided projects, with in-browser checks | `src/content/practice.ts` |
| Ecosystem | `/ecosystem`, `/ecosystem/[id]` | Practical domains (data, ML, web, automation, databases, …) with verified package status | `src/content/domains.ts` |
| Saved work | `/projects` | Projects and the autosaved draft, kept in this browser | `src/lib/library.ts` |
| About | `/about` | Capabilities, limits, shortcuts, accessibility, privacy | `src/app/about/page.tsx` |

Search (Ctrl/⌘ K or `/`) indexes all of the above (`src/lib/search.ts`).

## Content is data

Everything a learner reads is data in `src/content/*` and is rendered by generic pages. To extend PyLens you add data, not pages.

* **A topic** (`topics.ts`): `id`, `group`, `title`, `summary`, `lessons` (ordered example ids), `reference` ids, `practice` ids, optional `limits`. It appears in Learn, search and the sitemap automatically.
* **A path** (`PATHS` in `topics.ts`): an ordered list of topic ids for an audience.
* **A runnable example** (`src/lib/examples*.ts`): `E(id, title, summary, level, area, concepts, code)`. Add `expectError` if it is meant to fail.
* **A reference entry** (`reference.ts`): kind `concept | builtin | stdlib | pattern | error`. Error entries carry a failing `snippet`, the `expectError` type and a `fixed` version.
* **An exercise** (`practice.ts`): `starter`, `check` (assertions run after the learner’s code), `solution`, `hints`, `explanation`, optional `inputs`.
* **A guided project**: `files`, `main`, optional `data`, `steps`.
* **A domain** (`domains.ts`): packages with a status (`works`, `partial`, `unavailable`) and honest notes.

### Guarantees enforced by tests

| Test | What it proves |
| --- | --- |
| `tests/content.test.ts`, `practice.test.ts`, `domains.test.ts`, `learn.test.ts` | Every id referenced exists; links go both ways; every example is reachable; metadata is complete |
| `tests/run_content.mjs` (real Pyodide) | Every reference snippet runs, and error snippets raise exactly the stated error |
| `tests/run_practice.mjs` (real Pyodide) | Each solution passes its check; each starter fails it |
| `tests/check_packages.mjs` (real Pyodide) | Every package status claim is true, in both directions |
| `tests/run_examples.mjs` (real Pyodide) | Every example runs (or fails with the expected error) and traces |

A new topic therefore cannot ship with a dead link or a false claim about what runs.

## Application structure

```
src/app/            Next.js routes (server components render content; client islands add behaviour)
src/components/     Shell (header, skip link, focus management), Providers (settings, open-in-workbench, search, dialogs),
                    ui.tsx (Dialog, Menu, Tabs, CodeBlock: the shared accessible primitives), Workbench and panels
src/content/        Topics, reference, practice, domains (data)
src/lib/            Runner (worker bridge), explanation engine, error explainer, search, settings, library, progress
public/             worker.js, tracer.py (AST flowchart, linting, sys.settrace tracer), served as-is
```

**State.** `Providers` holds settings, the current workbench program (so it survives navigating away) and the “open in workbench” action,
which asks before discarding unsaved edits. The workbench mirrors its session into `Providers`, autosaves a draft to localStorage, and warns on unload when there are unsaved edits.

**Runtime.** One Web Worker owns Pyodide. The runner supports `run` (traced), `analyze` (flowchart + lint), `files` (mount data files and project modules, forgetting stale modules),
and `check` (run an exercise’s assertions without tracing). Timeouts terminate and restart the worker (browsers cannot interrupt Python).
Errors in a project’s other files carry `file`, `fileLine` and `fileFunc` so the Error Inspector can point at the right file.

## Design system

Defined in `src/app/globals.css` (tokens) and `src/app/shell.css` (components).

* **Type:** a serif display face for headings only, system sans for UI, monospace for code. Sizes scale with the Settings text-size control.
* **Colour:** warm paper (light) and graphite (dark) neutrals; one blue-ink accent; amber is reserved for “the line that is executing”. Status colours always come with text.
* **Surfaces:** hairline rules and spacing, not nested cards. Lists are rows.
* **Focus:** a 2px ring on every interactive element; never removed.
* **Contrast:** `tests/contrast.test.ts` computes WCAG ratios for every token pair in both themes from the CSS itself.
* **Responsive:** fluid page width, single-column workbench under 900px, no horizontal page scroll at 320px.
* **Motion:** respects `prefers-reduced-motion` and the Settings override.

## What was deliberately not changed

The tracer, flowchart builder, explanation engine, error explainer, Pyodide worker protocol, COOP/COEP setup and dependency versions
(Next.js 15.5.31, React 19.3.1, Monaco 0.58.0, DOMPurify 3.4.17) are unchanged apart from additive features (multi-file import support, `check`, figure descriptions).
