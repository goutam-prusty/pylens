# PR #13 validation report (sandbox runs, not GitHub Actions)

> **Read this first: three commits are involved.**
> - `2099a3a` is the previous PR head. The **full** suite (sections 3 to 7) was run on it.
> - `74ccad5` is the code commit with two small fixes found during visual review (section 9). The affected suites were rerun on it. This is the code under review.
> - The final PR head is the commit that adds this report. It changes only `docs/VALIDATION.md` relative to `74ccad5`, so no check was rerun for it. `git diff 74ccad5 HEAD --stat` shows this.
>
> Sections 3 to 8 describe the run on `2099a3a` and are kept as recorded. Section 9 covers the changes since. Section 10 is the summary by commit.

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
| Commit `1465e31` (after this run) | Added only `tests/scenarios.mjs`, the `test:scenarios` script and this file. No application source changed in that commit. |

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

At the time of the sandbox run, the only evidence for Firefox and WebKit was **GitHub Actions run 51298432922** (GitHub-hosted runners, same SHA `2099a3a`), which was green for the Chromium, Firefox and WebKit jobs and the checks and runtime jobs. That is earlier, separate evidence. This sandbox run neither repeats nor confirms it.

## 6. Manual workbench scenarios (scripted, Chromium only)

These are scripted Playwright walkthroughs in `tests/scenarios.mjs` that also save screenshots. Afterwards I looked at every screenshot from the nine scenarios (section 9). This is not a substitute for people testing the app. Final result: **69/69 checks, 9 scenarios**.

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
- **No defect was found by the assertions.** Looking through all the screenshots afterwards found two usability problems that the assertions did not catch; they are fixed in section 9.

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
BROWSER=chromium npm run test:scenarios   # needs the server on :3100; BROWSER=firefox or webkit also supported; SHOTS=dir saves screenshots
```

Use Python 3.12.x with a recent patch release for `test:py`. Logs, `results.tsv` and screenshots from this run were kept in the sandbox and are not committed.

## 9. Changes since `2099a3a` (commit `74ccad5`)

### 9.1 Visual review of all scenario screenshots
Every screenshot from S1 to S9 was inspected (desktop and phone; initial, run, error, Plots, helper-file error, dense flowchart, project menu, saved work, focus). Findings:

| Finding | Decision |
|---|---|
| **"Open helper.py, line 2" switched to the file but did not move to or mark line 2.** The existing check only asked whether line 2 was inside the visible range, which is always true for a 3-line file. In a long helper the user would land on line 1. | **Fixed.** The cursor is placed on the line, it scrolls into view, and the line is marked as the failing line (the same red marking as in the main file). |
| **On a 390px phone the file name was squeezed to "u…" after a run**, hiding the name and the "edited" or "saved" state. | **Fixed.** The name now sits on its own row under the command bar. This costs about 24px of height on phones. |
| The "large flowchart" note covers the bottom strip of the graph until Fit is pressed. | Not changed. The note is informational, the graph continues below the visible area anyway, and the cost is small. |
| The "Added helper.py…" toast stays on screen for a few seconds and can sit over the Error Inspector text. | Not changed. It is transient and does not block controls. |
| The flowchart's first node is sometimes partly cut at the top of the panel while following the active step. | Not changed. It scrolls with the step. |
| Everything else (initial states, run and result, step and Predict, three-figure Plots on desktop and phone, expanded zoom, project menu, saved-work page, dense-flowchart zoom and Fit, Step list, phone error inspector, keyboard focus ring on Run) looked as intended. | No action. |

### 9.2 Evidence that the new assertions test something
Before the fix, run against the old build (`2099a3a`) with the new assertions:
- S5: `the cursor is placed on line 2` **failed**, and `line 2 is marked as the failing line` **failed** (7 of 9 checks passed).
- S8: `the file name is readable on a phone, not cut to a stub: untitled.py • edited` **failed** (6 of 7 passed).

After the fix both pass. A first attempt at the S8 check was placed before the run, where the name still fits, and passed on the old build too. It was moved to after the run, where the problem occurs. That wrong first placement is why the "before" numbers above come from the corrected version.

### 9.3 Test changes
- `tests/journeys.mjs`: +2 checks in the existing helper-file journey (cursor on line 2; failing line marked). 141 to 143.
- `tests/scenarios.mjs`: +2 checks in S5, +1 in S8, and the S8 error assertion now waits up to 60s for the error text (see 9.4). 69 to 72.
- No assertion was removed, loosened or skipped. The one wait extension is explained below.

### 9.4 One flaky result, kept as evidence
First run of the scenarios on the fixed build: 71/72. S8 "error is named on the phone" failed (that run took 17s for S8; isolated runs take 10s). `scenarios-fix-attempt1-FLAKY-S8.log` is kept. S8 alone passed 3 of 3 immediately afterwards. The likely cause is a race in the test: it waits for the run to finish, but the previous run's finished state can be read first, and the assertion looked for the error text without waiting. The assertion now waits up to 60s for the text, which does not make it easier to pass (it still requires the error to appear). The full scenarios run was then repeated: **72/72**.

### 9.5 Results on `74ccad5` (Chromium 158.0.8127.107, same environment as section 2)

| Command | Exit | Time | Result |
|---|---|---|---|
| `npm run lint` | 0 | 1s | clean |
| `npx tsc --noEmit` | 0 | 3s | clean |
| `npm run build` | 0 | 34s | OK |
| `npm run test:js` | 0 | 8s | 88 pass, 0 fail |
| `npm run test:e2e` | 0 | 200s | **316/316** |
| `npm run test:journeys` | 0 | 133s | **143/143** |
| `npm run test:a11y` | 0 | 201s | **168/168** |
| `npm run test:scenarios`, attempt 1 | 1 | 107s | 71/72 (flaky S8 wait, see 9.4) |
| `npm run test:scenarios`, attempt 2 | 0 | 99s | **72/72** |

**Not rerun on `74ccad5`, with reasons:** `test:py`, `test:examples`, `test:content` and `test:packages` (they exercise the Python tracer, content and Pyodide, and no file they use changed: the commit touches `Workbench.tsx`, `CodeEditor.tsx`, `shell.css` and two test files); `test:cdn`, Firefox and WebKit (blocked, section 5). Their results above apply to `2099a3a`.

## 10. Summary by commit

| Status | Evidence |
|---|---|
| **Passed on `74ccad5` (the code under review)** | lint, tsc, build, `test:js` 88, e2e 316, journeys 143, axe 168, scenarios 72, all on Chromium |
| **Passed on the previous head `2099a3a`, not rerun** | `test:py` 105 (2 skipped), `test:examples` 115, `test:content`, `test:packages` 10/10; also the full Chromium results in section 3 |
| **GitHub-hosted CI (separate from the sandbox runs; I did not run these)** | After this work was pushed, Actions ran again. Run 51536049411 on `74ccad5`: all five jobs and the Vercel preview check succeeded, including Chromium, **Firefox** and **WebKit** browser jobs, and the Chromium job's real-CDN step ("Check the Monaco files the real CDN delivers") succeeded. Run 51492913766 on `1465e31` also succeeded on all jobs. Earlier, run 51298432922 on `2099a3a`. I read job and step conclusions through the API; I did not read their logs or test counts. **These are GitHub Actions results, not sandbox results, and I did not reproduce Firefox, WebKit or the CDN check myself.** |
| **Blocked by the sandbox** | Firefox, WebKit, `test:cdn`, `playwright install --with-deps` (section 5) |
| **Manual (visual) checks completed** | All screenshots of the nine scenarios inspected, Chromium only, desktop and 390px phone (9.1) |
| **Remaining known limitations** | No Safari, screen reader, real device, or real-CDN run. Scripted scenarios are not user testing. The `test:scenarios` suite is not wired into CI. Ubuntu Python 3.12.3 fails 3 tracer tests (section 4.1). Three cosmetic observations in 9.1 left unchanged. Firefox, WebKit and the CDN check are verified only through GitHub-hosted runs (not reproduced locally); I read only their pass/fail status. |
