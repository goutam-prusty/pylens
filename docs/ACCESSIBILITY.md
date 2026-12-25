# Accessibility

Target: **WCAG 2.2 level AA**. This document says what was done, how it is checked, and what is not covered. It is not a certification.

## What is built in

* **Landmarks and headings.** Skip link, one `header` with a labelled primary `nav`, one `main`, `footer`. Every page has exactly one `h1`; after a client-side route change focus moves to it so screen-reader and keyboard users start at the top of the new page.
* **Keyboard.** Everything is operable without a mouse. Dialogs trap focus, close on Escape, mark the page behind as inert and return focus to the control that opened them. Menus and tabs follow the ARIA authoring patterns (arrow keys, Home/End, roving tabindex). Search is a combobox/listbox (Ctrl/⌘ K or `/`).
* **Code editor.** Monaco is used as-is. Tab inserts indentation inside it; press **Ctrl+M** (Ctrl+Shift+M on Mac) to let Tab leave the editor. This is stated beside the editor. Monaco’s own screen-reader mode is available to assistive technology.
* **Stepping.** The current step is announced in a polite live region (“Step 4 of 11, line 6 …”) when stepping manually. It is not announced during auto-play to avoid flooding.
* **Visualizations.** The flowchart is a graphic; its content is available as text in **Execution Map** and **Execution Timeline**. Matplotlib charts get a generated text alternative (title, kind of chart, axes, how much is drawn; never invented data values). Interactive labs state their limits in text.
* **Errors.** Run results, check results, form errors and toasts are in live regions; errors are never conveyed by colour alone.
* **Contrast.** Computed from the real tokens for both themes by `tests/contrast.test.ts` (text 4.5:1, body 7:1, focus ring 3:1).
* **Preferences.** Theme follows the system by default; light/dark override; larger text; reduce motion (also honours `prefers-reduced-motion`); forced-colors styles. Layouts reflow at 320 CSS px and 400% zoom without horizontal page scroll.

## How it is verified

| Check | Command | Notes |
| --- | --- | --- |
| Token contrast | `npm run test:js` | Pure computation |
| Automated rules (axe-core) on every major page and the workbench, both themes, desktop and mobile | `npm run test:a11y` | Runs in Chromium, Firefox and WebKit in CI |
| Keyboard-only journeys | `npm run test:journeys` (journey 6) | Skip link, search, dialog focus trap and return, menu, tabs |
| No horizontal overflow at 390px on every route | `npm run test:journeys` (journey 7) | |

Automated tools find roughly a third of accessibility problems. They do not replace testing with real assistive technology.

## Not tested / known limits

* **No screen reader was run** in the development or CI environment (no NVDA, JAWS, VoiceOver or TalkBack was available). Labels, roles, names and live regions were reviewed and checked with axe-core and the browser accessibility tree only. Please test with your own assistive technology and report problems.
* **Monaco** (third party) has its own known limits for screen-reader and keyboard users, and its built-in widgets are not under PyLens’s control.
* **React Flow** (the flowchart) is a pointer-oriented canvas. Use Execution Map / Timeline for the same information as text.
* **Interactive labs** include drag interactions; most have keyboard equivalents (sliders, buttons) but not every gesture does.
* **Matplotlib alt text** describes structure, not the data trend. A person reading the output table or printing the values has the data.
* **WebKit** automation is not Safari. **No real mobile device** (iOS or Android) was available; mobile checks use emulated viewports.
