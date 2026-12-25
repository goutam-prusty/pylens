## Sandbox validation of 2099a3a (not a GitHub Actions run)

Full report: `docs/VALIDATION.md` on this branch (commit 1465e31 adds only the report, `tests/scenarios.mjs` and a `test:scenarios` script; no application source changed).

**Passed on a clean clone at `2099a3a`, Chromium 158.0.8127.107:** `test:js` 88/88, lint, tsc, build, `test:examples` 115/115, `test:content`, `test:packages` 10/10, `test:py` 105 run / 0 fail / 2 skipped (Python 3.12.13), `test:e2e` 316/316, `test:journeys` 141/141, `test:a11y` 168/168, and 9 scripted workbench scenarios 69/69.

**Failed or explained:**
- `test:py` on Ubuntu Python 3.12.3: 3 generator close/throw tests fail. They pass on 3.12.13 and inside real Pyodide (CPython 3.12.1). Interpreter patch-level difference, not an app defect.
- Scenario run 1 had 2 failures, both test problems (a double `waitForEvent('download')` and a warm-up status assumption). Fixed in the test; no app change.

**Not run here:** Firefox and WebKit (Playwright download hosts return 403), `test:cdn` (jsdelivr returns 403), `playwright install --with-deps`. For those, the only evidence is the earlier GitHub-hosted run 51298432922 at the same SHA, which this run neither repeats nor confirms. No Safari, screen reader or real-device testing.

No application defects found. Two cosmetic observations are in the report. PR stays a draft.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_015uqkpbKkpCA31TT1ZgvBv5
