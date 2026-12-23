# UX audit and response

Method and honesty notes first.

**Tools actually used**
- `frontend-design` skill (built in): design-direction and self-critique discipline.
- `design-skills:design-critique` plugin skill (enabled during this work): heuristic, UX-law, IA, posture and excise frameworks, applied to the findings below.
- An independent audit by a separate reviewer agent that drove the running app with Playwright (1440×900 and 390×844, light and dark, real Pyodide and Monaco), saw screenshots, and reported findings without access to my hypotheses.
- Playwright on Chromium (local) and Chromium, Firefox and WebKit (CI), axe-core, my own inspection of the running app.

**Figma (used after you connected it):** a Figma file was generated from the implemented tokens and components (see `docs/DESIGN_SYSTEM.md`): 26 colour variables (light and dark groups), 10 layout variables with code syntax, 8 text styles, a foundations specimen, and Button and Status-tag component sets bound to those variables. The starter plan allows only one variable mode, so light and dark are separate groups, not modes. Figma has no system fonts, so Inter, Source Serif 4 and JetBrains Mono stand in. **Screens were not redesigned in Figma**; design decisions were made against the running app, and the Figma file records the system that exists in code.

**Not used or not available**
- Other enabled skills (`design:*`, `design-skills:accessibility-audit`, journey-mapping and so on) were not each run separately; the audit relied on the critique skill plus automated and manual checks. No screen reader, real Safari or real device was used.

**Product posture (design-critique framework).** The workbench is a *sovereign* application (long sessions, dense, keyboard-first); the home, Learn, Reference and Ecosystem are *transient* (find, read, leave). The audit's main failure pattern was the workbench acting like a transient page on phones and like a toolbar of equal-weight buttons on desktop.

## Findings and status

| # | Severity | Problem | Users | Status |
|---|---|---|---|---|
| F1 | Blocker | Mobile menu clipped to 52px: `backdrop-filter` on the header made it the containing block of the fixed menu, so only the first link showed. | Every phone user | **Fixed**, regression test asserts all 7 links are visible and ≥40px tall |
| F2 | Blocker | On a phone, Run left you on the Flowchart tab; output and errors were on tabs scrolled out of sight. | Beginners, developers on phones | **Fixed**: a finished run shows Output (the Error Inspector opens itself on errors); the active tab scrolls into view; tab strip fades to signal scrolling |
| F3 | Major | Charts render small inside the output console; no Plots view. | Analysts | **Fixed**: Plots tab with navigator, expand and zoom, descriptions (see `docs/WORKBENCH.md`) |
| F4 | Major | First Run lands on the last step, not step 1, and adds a timeline bar (layout shift). | Beginners, teachers | **Fixed by decision**: Run shows the result, Step through pauses at step 1, "Step through from the start" after a run |
| F5 | Major | Multi-file error named the file in prose only; "Add file" default name wasn't selected; toast overlapped the Inspector. | Developers | **Partly fixed**: one-click "Open helper.py, line 2" button; default name is selected. Toast placement still open |
| F6 | Major | Working entry points (examples, saved work) lived in the footer. | Developers, returning users | **Fixed**: Project menu holds Browse examples, Saved work and Recent |
| F7 | Major | Workbench chrome density; 10 panel concepts; desktop and mobile tab names differ. | Beginners | **Fixed**: regrouped into Write / Results / Understand / Now with one command bar |
| F8 | Major | "Run it" on a reference page only navigated; files were named by internal ids (`pat-enumerate-not-range-len.py`). | Experienced programmers | **Fixed**: buttons say "Open in workbench"; files are named `enumerate_not_range_len_demo.py` (the `_demo` suffix can never shadow a standard-library module) |
| F9 | Major | Ctrl/⌘ Enter was documented on About but did not exist. Run is the 7th tab stop. | Keyboard users, developers | **Fixed**: Run and Step through are the first two controls in the workbench; Ctrl/⌘ Enter works everywhere |
| F10 | Minor | "Run your first program" lands on a read-only page whose button says "Run and step through". | Beginners | **Partly fixed**: label is now "Open in workbench" |
| F11 | Minor | Save dialog gives no local-storage hint; no unsaved dot. | Everyone | **Partly fixed**: the file name shows "saved in this browser" after a save; Save has a tooltip |
| F12 | Minor | About/Examples/Practice list structure. | Everyone | Open |
| F13 | Minor | Small touch targets on the phone workbench. | Phone users | **Partly fixed**: phone tabs 40px tall; others remain under 44px (WCAG 2.2 AA minimum of 24px is met) |

Terminology: desktop tabs are now Output, Error Inspector, Plots, Data and Flowchart, Step list, Memory, Path. Phone tabs use the same names plus Explain and Variables for the combined Now panel. Saved work/Projects is still inconsistent.

## Not audited (candid)
Variables, Call Stack, Memory and Timeline panels were not captured by the reviewer. No test of 200% zoom visual quality beyond reflow checks, reduced motion visuals, screen readers, real devices, Firefox or WebKit by the reviewer (CI covers the automated suites there).
