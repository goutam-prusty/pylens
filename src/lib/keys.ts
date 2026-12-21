/* Which key presses the step-through shortcuts (Space, ← →, Esc) may take over. They are for the page background and the
   plain reading areas; anything with keyboard behaviour of its own keeps it. */
const OWNS_KEYS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), .monaco-editor, [role=dialog], [role=separator], [role=tablist], [role=menu], [role=radiogroup], [role=listbox]'
const PRESSABLE = 'button, a[href], summary, label, [role=button], [role=tab], [role=radio], [role=checkbox]'

export function isShortcut(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; target: EventTarget | null }): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false          // browser and system shortcuts (Alt+← is "Back")
  const t = e.target as { closest?: (s: string) => unknown } | null
  if (!t?.closest) return true
  if (t.closest(OWNS_KEYS)) return false
  return !((e.key === ' ' || e.key === 'Enter') && t.closest(PRESSABLE))   // Space/Enter press the focused control
}
