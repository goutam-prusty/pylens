# PR #13 validation evidence (archive)

Raw evidence behind [`docs/VALIDATION.md`](../../VALIDATION.md), copied from the temporary sandbox that ran the validation on 2026-12-24 so it is not lost. Read the report first; this folder is the supporting material. Nothing here is a GitHub Actions result.

Commits: `2099a3a` (previous head, full sandbox run), `74ccad5` (two usability fixes, with tests), `b4a270d` (documentation-only report). This archive is a later, separate commit that only adds files under `docs/validation/pr-13/`.

Environment: Ubuntu 24.04.5, Node 22.23.5, Python 3.12.13 (and 3.12.3 for one failing run), Pyodide 0.26.4, Playwright 1.63.0, Chromium 158.0.8127.107. Chromium only; Firefox, WebKit and the real-CDN check could not run there (see the report).

## screenshots/
All 1440x900 desktop unless the name starts with `S8` (390x844 phone). Taken by `tests/scenarios.mjs`.

| Folder | What it shows |
|---|---|
| `2099a3a-before-fixes/` | The 20 screenshots from the nine scenarios on the previous head (S1 first visit, S2 run result, S3 step/Predict, S4 three-figure Plots, S5 helper-file error, S6 project/recents/saved work, S7 dense flowchart and Step list, S8 phone, S9 keyboard focus). `S5-helper-open.png` shows no marker on the failing line. `S8-phone-output.png` and `S8-phone-plots.png` show the file name cut to "u…". |
| `74ccad5-after-fixes/` | The same 20 screenshots after the fixes. `S5-helper-open.png` shows the cursor and red marker on `helper.py` line 2; the S8 phone shots show the file name on its own row. |
| `failed-and-pre-fix-attempts/` | Evidence of failures, kept on purpose: two test-harness failures from the first scenarios run on `2099a3a` (S1 status text, S6 double download wait), the one flaky S8 wait on `74ccad5`, and the new S5 assertions failing on the old build (with the old build's helper view). |

## logs/
Plain output of each command. Files are stored as `.txt` because the repository's `.gitignore` excludes `*.log`; the report and `results.tsv` refer to them by the same names with a `.log` extension. Exit codes, times and commands are in `reports/results.tsv`. Names match the commands in the report.

- `logs/2099a3a/`: the full sandbox run. Includes the failing Ubuntu Python 3.12.3 run (`test-py-ubuntu-3.12.3.txt`) and the passing 3.12.13 run, the blocked browser install (`pw-install-all.txt`), the CDN check blocked by the sandbox (`test-cdn.txt`), the two scenarios attempts (`...run1-FAILED.txt`, `...run2`).
- `logs/74ccad5/`: reruns after the fixes (lint, build, unit, e2e 316, journeys 143, axe 168, scenarios 72), the flaky first attempt (`scenarios-fix-attempt1-FLAKY-S8.txt`), the isolated S8 passes, and the new assertions run against the old build (`pre-fix-*`). `pre-fix-scenarios-S8.txt` is a first, wrongly placed phone check that passed on the old build; `pre-fix-scenarios-S8b.txt` is the corrected one that fails. The report explains this.

## reports/
- `results.tsv`: every recorded command: name, exit code, UTC start, duration, command. Includes the early `test:cdn` attempts.
- `scenario-results-*.json`: per-assertion results written by `tests/scenarios.mjs` (2099a3a final run, 74ccad5 last run, old-build S8 run).
- `pr-13-description-as-of-b4a270d.md` and `pr-comment-*.md`: the PR text posted from the sandbox, for the record.

## scripts/
- `rec.sh`: the helper that ran each command and appended to `results.tsv` (paths are the sandbox's).
- `pyo_unittest.mjs`: throwaway script that ran the whole Python unittest suite inside real Pyodide (CPython 3.12.1): 105 run, 0 failures, 2 skipped. It mounts `tests/` and `public/` and was run from the repo root.

## Not included, on purpose
`node_modules`, `.next`, `.cache/pyodide`, browser binaries, the sandbox server logs (they hold only a local address), empty logs (`tsc` printed nothing; exit 0 is in `results.tsv`), byte-identical duplicate logs and screenshots, and the earlier unrelated `e2e-output` screenshots. No credentials were present; logs only contain sandbox paths.
