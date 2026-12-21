# Browser compatibility

PyLens needs WebAssembly, Web Workers, `SharedArrayBuffer` (for `input()`) and cross-origin isolation (the app sends COOP/COEP headers).

## How it is tested

The same three suites run on every pull request, once per engine, on GitHub Actions (Ubuntu), with real Pyodide and Monaco served from the local cache:

| Suite | What it covers | Checks |
| --- | --- | --- |
| `npm run test:e2e` | regression suite: startup, navigation, Monaco, runtime, stepping, flowchart, real Matplotlib charts, uploads and removal, dialogs, keyboard, responsive layouts | 315 |
| `npm run test:journeys` | seven user journeys and the failure scenarios (invalid code, unsupported package, infinite loop, huge output, interrupted run, runtime download failure, refresh) | 93 |
| `npm run test:a11y` | axe-core WCAG 2.2 A/AA audit of every major page and workbench state, light and dark, desktop and phone | 92 |

Engine selection is `BROWSER=chromium|firefox|webkit`.

## Results

Results are from the pull request’s CI run on the final commit. See the PR description for the run links and the counts.

| Engine | Version in CI | Result | Notes |
| --- | --- | --- | --- |
| Chromium (Playwright build) | 153.0.8010.12 | e2e 315/315 · journeys 98/98 · axe 156/156 | Also the only engine that can be run in the authoring sandbox |
| Firefox (Playwright build) | 155.0 | e2e 315/315 · journeys 97/97 (1 assertion skipped) · axe 156/156 | Playwright’s Firefox ignores colour-scheme emulation, so the test “follows the system theme” is skipped there and an explicit theme is used |
| WebKit (Playwright build) | 26.6 | e2e 315/315 · journeys 98/98 · axe 156/156 | WebKit automation is not Safari: no Safari UI, no real iOS |

## What this does not prove

* **Playwright’s WebKit is not Safari.** It shares the engine but not Apple’s browser, media stack, extensions, memory limits or iOS behaviour. Nothing here proves PyLens works in Safari on macOS or iOS. Please test Safari yourself.
* **No physical devices.** Phone layouts are tested with emulated viewports (390×844) only. Touch, on-screen keyboards, and mobile memory limits are untested. Running the full scientific stack (pandas, scikit-learn, Matplotlib together) may exceed memory on phones; the app loads packages on demand to limit this.
* **No other browsers** (Edge, Samsung Internet, older versions) and no assistive technology were tested.

## Known engine differences

* Chromium, Firefox and WebKit report slightly different timings; tests wait for state, not for fixed delays.
* `beforeunload` confirmation is browser-controlled; PyLens registers it only while there are unsaved edits.
