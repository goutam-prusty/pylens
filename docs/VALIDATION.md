# PR #13 validation report (sandbox run, not GitHub Actions)

This report covers a validation run done in Claude's cloud sandbox after the GitHub Actions free-minute allowance ran out. It is **not** a GitHub Actions run and must not be cited as one. Where a check could not run here, that is stated, with the reason.

## 1. Source validated

| Item | Value |
|---|---|
| Repository | goutam-prusty/pylens |
| PR | #13 (draft, unchanged) |
| Branch | `feat/product-transformation` |
| **Exact commit validated** | `2099a3a2e7991ce2ddd330184eaa3334fc6979a4` |
| How it was verified | PR head read from the GitHub API and `git ls-remote` (both `2099a3a…`). A **fresh clone** was detached at that SHA. `git rev-parse HEAD` matched and `git status --porcelain` was clean before any check ran. Dependencies came from `npm ci` against the committed lockfile. |
| Lockfile versions confirmed | next 15.5.31, react 19.3.1, monaco-editor 0.58.0, dompurify 3.4.17, axe-core 4.10.2, playwright 1.63.0 |
| Commit that adds this report | Adds only `tests/scenarios.mjs`, the `test:scenarios` script and this file. **No application source changed**, so the results below apply to the app code at `2099a3a`. The three browser suites were not rerun after adding these files, because none of them import the new file. |

Date of run: 2026-12-24 (UTC 02:09 to 02:35).

## 2. Environment

| Item | Value |
|---|---|
| OS / kernel | Ubuntu 24.04.5, Linux 6.18.44, 2 vCPU, 8 GB RAM |
| Node / npm | v22.23.5 / 10.9.9 (CI: Node 22) |
| Python for `test:py` | **3.12.13** (uv standalone CPython; CI uses 3.12). Ubuntu's 3.12.3 and the system 3.13.18 were also present (see 4.1) |
| Pyodide (browser runtime) | 0.26.4, CPython 3.12.1, served from `.cache/pyodide` |
| Playwright | 1.63.0 |
| Chromium | 158.0.8127.107 (pre-installed at `/opt/pw-browsers`) |
| Firefox / WebKit | **Not installed. Could not be installed** (see 5) |

## 3. Commands and results

Every command ran in the clean clone. Exit status, duration and UTC start time are in `results.tsv` and the logs (kept outside the repo; see section 8).

| # | Command | Exit | Time | Result |
|---|---|---|---|---|
| 1 | `npm ci` | 0 | 11s | OK |
| 2 | `npm run setup:pyodide` | 0 | 64s | Pyodide 0.26.4 cached |
| 3 | `npm run test:py` (Python 3.12.13) | 0 | 4s | 105 run, 0 fail, **2 skipped** |
| 3a | `npm run test:py` (Ubuntu Python 3.12.3) | **1** | 3s | **3 failures**, see 4.1 |
| 4 | `npm run test:js` | 0 | 7s | 88 pass, 0 fail, 0 skip |
| 5 | `npm run lint` | 0 | 4s | no warnings |
| 6 | `npx tsc --noEmit` | 0 | 8s | no errors |
| 7 | `npm run build` | 0 | 35s | OK |
| 8 | `npm run test:examples` | 0 | 41s | 115/115 |
| 9 | `npm run test:content` | 0 | 15s | all reference snippets and practice items verified |
| 10 | `npm run test:packages` | 0 | 154s | 10/10 package claims, all 13 domains |
| 11 | `npm run test:e2e` (Chromium) | 0 | 207s | **316/316** |
| 12 | `npm run test:journeys` (Chromium) | 0 | 154s | **141/141** |
| 13 | `npm run test:a11y` (Chromium, axe-core 4.10.2) | 0 | 218s | **168/168** |
| 14 | `npm run test:scenarios` (Chromium), attempt 1 | **1** | 96s | 66/68, two failures, see 4.3 and 4.4 |
| 14a | same, attempt 2 after fixing the test | 0 | 98s | **69/69** |
| 15 | `npm run test:cdn` | **1** | 1s then 91s | Not run: infrastructure limit, see 5 |

The e2e, journeys and a11y suites were run against `next start -p 3100` serving the production build from this clone. Their numbers are check counts printed by the suites' own summary lines, not a count of test files.

Skips: 2 in `test:py`. The same 2 are skipped in real Pyodide. No assertions were skipped, weakened or deleted anywhere in this run.

## 4. Failures, retries and explanations

### 4.1 `test:py` on Ubuntu Python 3.12.3: environment artifact, not an app defect
The first run used the sandbox's `/usr/bin/python3.12` (3.12.3). Three generator close/throw tracing tests failed: `test_close_is_not_shown_as_a_yield`, `test_close_and_throw_are_not_shown_as_asking_for_a_value`, `test_closed_flag_survives_the_40_step_flush`. The original output is kept as `test-py-ubuntu-3.12.3.log`.

Evidence it is an interpreter patch-level difference:
- The whole Python suite passes on **CPython 3.12.13**, the CI-matching minor version: 105 run, 0 failures, 2 skipped.
- The whole Python suite also passes **inside real Pyodide (CPython 3.12.1)**, the interpreter users actually run: 105 run, 0 failures, 0 errors, 2 skipped. This was done with a throwaway Node script that mounts `tests/` and `public/` into Pyodide; the script is not part of the repo.

I did not change any code or test for this. If a contributor sees these 3 failures locally, check their Python patch version first.

### 4.2 `test:cdn`: not verifiable here
Attempt 1 failed in 1s because the server was not up yet (my mistake, connection refused). Attempt 2 (server running) timed out after 91s waiting for the editor, because `cdn.jsdelivr.net` returns HTTP 403 from the sandbox proxy. This check exists to prove the real CDN path works, so it **cannot be validated here**. The other browser suites serve Monaco and Pyodide from local files, so they do not cover the CDN path.

### 4.3 Scenario S6, download all: test-harness problem
Attempt 1 reported `download all gives both files: untitled.py,untitled.py`. The test awaited two `waitForEvent('download')` calls at once, and both resolved on the same (first) event. Attempt 2 collects downloads with a `download` listener and sees `greeter.py` and `untitled.py`, so the app downloads the right files. The test was fixed and the original log is kept as `scenarios-chromium-run1-FAILED.log`. The failing screenshots are `fail-S1-…png` and `fail-S6-…png`.

### 4.4 Scenario S1, runtime status: test assumption problem
Attempt 1 expected the text "Python runs in your browser" immediately. While the runtime warms up the toolbar correctly shows "Loading Python runtime (first run only)…". The test now accepts either state and then waits (up to 90s) for the ready text. No app change.

### Retries
No other check was retried. No flaky test was observed in this run.

## 5. Checks that could not be run, and why

| Check | Reason |
|---|---|
| **Firefox** e2e, journeys, a11y | Playwright's browser download hosts (`cdn.playwright.dev`, `playwright.download.prss.microsoft.com`) return HTTP 403 from the sandbox proxy. `npx playwright install chromium firefox webkit` exited 1 with "Download failure". No Firefox package is available from apt either. |
| **WebKit** e2e, journeys, a11y | Same reason. (Playwright WebKit is a test build of the WebKit engine. It is not Safari.) |
| `test:cdn` | `cdn.jsdelivr.net` returns 403 from the sandbox. |
| `playwright install --with-deps` | Same download block. Chromium was already present. |
| Screen readers, real phones, Safari, real network conditions | Not available in this sandbox and not covered by CI either. |

For Firefox and WebKit, the only evidence for this commit is **GitHub Actions run 51298432922** (GitHub-hosted runners, same SHA `2099a3a`), which was green for the Chromium, Firefox and WebKit jobs and the checks and runtime jobs. That is earlier, separate evidence. This sandbox run neither repeats nor confirms it.

## 6. Manual workbench scenarios (scripted, Chromium only)

These are scripted Playwright walkthroughs in `tests/scenarios.mjs` that also save screenshots. I looked at three of the screenshots (S2, S7, S8). This is not a substitute for people testing the app. Final result: **69/69 checks, 9 scenarios**.

| Scenario | Checks | What was checked |
|---|---|---|
| S1 first visit | 6 | Run and Step through visible, no trace bar yet, guide explains both ways to run, runtime loading then ready |
| S2 run and inspect | 3 | Output, final state, results visible |
| S3 step through | 9 | Back, Next, slider, Play and Pause, Predict each branch |
| S4 several figures | 9 | Three Matplotlib figures, Plots navigation, expand, zoom to 150%, stepping back removes charts |
| S5 helper-file error | 7 | `helper.py` raises, "go to error" opens `helper.py` line 2 with it in view, fix, rerun |
| S6 multi-file project | 10 | Add file, rename, save, download all and single, projects list, reopen, Recent |
| S7 dense nested loop | 6 | 10+ nodes, readable 60% zoom note, Fit shows whole graph, Step list rows |
| S8 phone 390x844 | 6 | Code, Output, error inspector, Plots, no horizontal overflow |
| S9 keyboard only | 13 | Tab order to Run, visible focus, Enter runs, Project menu arrows and Escape, Ctrl+Enter, dialog focus trap and return |

### Defects found
- **No application defect was found** in this run.

### Observations (not defects, not fixed)
- On a 390px phone the filename in the command bar is truncated to "u…" while Run, Step through, Save and Project share the row. The filename is still visible in the Code tab.
- On the dense flowchart the explanatory note ("Large flowchart, shown at 60%…") covers the bottom strip of the graph until the user presses Fit. This is by design, but it hides a small part of the chart.

## 7. Comparison with `.github/workflows/ci.yml`

| CI step | This run |
|---|---|
| `checks`: `npm ci`, `test:py`, `test:js`, `lint`, `tsc --noEmit`, `build` | All run. `test:py` passes on Python 3.12.13 (CI uses 3.12). Ubuntu 3.12.3 fails, see 4.1 |
| `runtime`: `setup:pyodide`, `test:examples`, `test:content`, `test:packages` | All run, all pass |
| `browsers` / chromium: `test:e2e`, `test:journeys`, `test:a11y` | All run, all pass |
| `browsers` / chromium: `test:cdn` | **Not verified** (403 on jsdelivr) |
| `browsers` / firefox: e2e, journeys, a11y | **Not run** (browser download blocked) |
| `browsers` / webkit: e2e, journeys, a11y | **Not run** (browser download blocked) |
| `playwright install --with-deps` | **Not run** (download blocked; Chromium was pre-installed) |
| Not in CI, added here | `tests/scenarios.mjs` (9 scripted walkthroughs). Not wired into the workflow |

Other differences: CI uses fresh GitHub-hosted VMs; this ran on a 2 vCPU sandbox with a pre-installed Chromium build. The test harness serves Monaco and Pyodide from local files in every browser suite.

## 8. Reproducing

```sh
git clone https://github.com/goutam-prusty/pylens.git && cd pylens
git checkout 2099a3a2e7991ce2ddd330184eaa3334fc6979a4   # or the PR head
npm ci && npm run setup:pyodide && npx playwright install --with-deps chromium firefox webkit
npm run build && (npx next start -p 3100 &)
npm run test:py && npm run test:js && npm run lint && npx tsc --noEmit
npm run test:examples && npm run test:content && npm run test:packages
npm run test:e2e && npm run test:journeys && npm run test:a11y
BROWSER=chromium npm run test:scenarios   # BROWSER=firefox or webkit also supported; SHOTS=dir saves screenshots
```

Use Python 3.12.x with a recent patch release for `test:py`. Logs, `results.tsv` and screenshots from this run were kept in the sandbox and are not committed.
