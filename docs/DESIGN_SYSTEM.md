# Design system (as implemented)

This documents what exists in code (`src/app/globals.css`, `src/app/shell.css`, `src/components/ui.tsx`). A Figma file generated from these tokens: https://www.figma.com/design/bcAFejXyfkRrVieABmNM9L (variables with `var(--…)` code syntax, text styles, foundations specimen, Button and Status tag components). Code is the source of truth; Figma mirrors it. Limits: one variable mode on the current plan (light and dark are separate groups), proxy fonts, and only two components so far.

## Principles
1. Structure carries information: hairline rules and spacing group content; boxes, shadows and badges are not used as decoration.
2. One accent. Blue ink for actions and links; amber is reserved for the execution cursor (the line about to run), so amber always means "where the program is".
3. Two postures. Reading pages (home, Learn, Reference, Ecosystem, Practice) are calm and typographic. The workbench is dense and keyboard-first.
4. State the limits. Anything that cannot run in the browser says so in the same place the capability is described.

## Tokens (CSS custom properties)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #f5f4ef | #111317 | page |
| `--panel` | #ffffff | #181b21 | editor, menus, dialogs |
| `--line` | #d9d6cc | #2e333d | hairlines |
| `--ink` / `--muted` | #191b1f / #555b66 | #e8eaee / #a3a9b5 | text |
| `--accent` | #2043b8 | #8aa9ff | links, primary actions, focus |
| `--ok` / `--bad` | #1c7556 / #b0341e | #5cc9a0 / #ff8c79 | status |
| `--glow`, `--sel` | #f0b429, #fcefc4 | (tinted) | execution cursor only |
| `--font`, `--serif`, `--mono` | system sans, system old-style serif, system mono | | UI, display and explanations, code |
| `--r`, `--maxw`, `--gut` | 6px, 72rem, clamp(16px, 4vw, 32px) | | radius, width, gutter |

Contrast of every text/background pair in both themes is asserted by `tests/contrast.test.ts`.

## Type
System font stacks only (no web fonts, no extra requests). Serif headings and explanation text, sans UI, mono for code and data. Consequence: the identity depends on the platform's serif (Iowan on Apple, Charter/Georgia elsewhere); it is consistent in character, not identical in glyphs.

## Components (`ui.tsx`)
Dialog (focus trap, stacking counter, Escape), Menu (roving focus, returns focus), Tabs and RadioGroup (roving tabindex, arrow keys), Tag (plain text status marker), Crumbs, CodeBlock, Live (polite announcements), PageHead (focus target on navigation). Workbench-specific: file tabs, step controls, output/error tabs, exercise coach, name dialog.

## Responsive
One breakpoint family: ≤760px stacks the Learn/Work modes and persona lists; ≤700px wraps tables; ≤640px switches the workbench to a single column with section tabs and tighter controls. The mobile menu is a full-height sheet.

## Known debt (honest)
- Resolved: `globals.css` is tokens and base only; `shell.css` is the single component layer (see `docs/WORKBENCH.md`). Previously two layers: `globals.css` (older workbench rules) and `shell.css` (the newer shell). `shell.css` overrides some `globals.css` rules (for example the primary button). They should be merged into one token-driven file; this is not done.
- The workbench still uses a few rounded chips and the amber `btn-primary` rules in the legacy layer for some controls.
- No visual-regression tooling; screenshots in `docs/screens/` are manual.
