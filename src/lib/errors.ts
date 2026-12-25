import type { LintItem, PyError, Step } from './types'
import type { GraphIndex } from './graph'
import type { StepInfo } from './derive'
import { isCallable, txt, typeOf } from './values'

/* Error explanations are rules over the REAL Python error (type, message, line, variables). Fix suggestions are shown side-by-side
   and only applied when the person clicks; confidence is stated, never implied. */
export interface FixLine { line: number; text: string; confidence: 'reliable' | 'likely' }
export interface ErrorReport {
  kind: PyError['kind']; type: string; msg: string; line: number | null; codeLine: string
  trying: string; why: string; plain: string; fix: string; example?: string; lesson: string
  fixLine?: FixLine; completed: string[]; notDone: string[]; stack: { func: string; line: number }[]; vars: [string, string][]
}
const q = (s: string) => '`' + s + '`'
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function explainError(err: PyError, code: string, steps: Step[], info: StepInfo[], gi: GraphIndex | null): ErrorReport {
  const lines = code.split('\n'), ln = err.line ?? null, codeLine = ln ? lines[ln - 1] ?? '' : ''
  const exc = [...steps].reverse().find(s => s.event === 'exception'); const fr = exc?.stack[exc.stack.length - 1]
  const vars: [string, string][] = fr && exc ? Object.entries(fr.vars).filter(([, v]) => !isCallable(v, exc.heap)).map(([k, v]) => [k, `${txt(v, exc.heap)}  (${typeOf(v, exc.heap)})`] as [string, string]).slice(0, 12) : []
  const R: ErrorReport = { kind: err.kind, type: err.type, msg: err.msg, line: ln, codeLine, trying: '', why: '', plain: '', fix: '', lesson: '', completed: [], notDone: [], stack: err.chain ?? [], vars }
  const t = codeLine.trim(), m = err.msg
  const inFile = err.file ? ` (in your file ${err.file}${err.fileLine ? ', line ' + err.fileLine : ''}${err.fileFunc && err.fileFunc !== '<module>' ? ', in ' + err.fileFunc : ''})` : ''
  // what ran before / what could not
  const seen = new Set<string>()
  if (exc && gi) for (const i of info.slice(0, steps.indexOf(exc) + 1)) { const n = gi.node.get(i.node); if (n && n.line != null && !['start', 'end', 'funcstart', 'funcend', 'def', 'class', 'try'].includes(n.kind) && n.line !== ln && !seen.has(String(n.line))) { seen.add(String(n.line)); R.completed.push(`line ${n.line}: ${n.title}`) } }
  R.completed = R.completed.slice(-6)
  if (ln) R.notDone.push(`line ${ln}: ${t}`)
  if (gi && exc) { const done = new Set(info.slice(0, steps.indexOf(exc) + 1).map(i => i.node)); const left = gi.g.nodes.filter(n => n.line != null && !done.has(n.id) && !['def', 'class'].includes(n.kind)).length; if (left) R.notDone.push(`${left} more statement${left === 1 ? '' : 's'} after it never ran`) }
  const set = (a: Partial<ErrorReport>) => Object.assign(R, a)
  const fixWith = (text: string, confidence: FixLine['confidence']) => { if (ln && text !== codeLine) R.fixLine = { line: ln, text, confidence } }

  // ---- compile-time errors
  if (err.kind === 'syntax') {
    set({ trying: 'Python reads your whole file before running anything. It could not even understand this line, so nothing ran.', lesson: 'Python is strict about punctuation and indentation. Read the line Python points at and the one just above it.' })
    if (/expected ':'/.test(m)) { set({ why: 'A line that starts a block (if, for, while, def, class, else, try…) must end with a colon.', plain: 'A colon is missing at the end of this line.', fix: 'Add ":" at the end of the line.' }); fixWith(codeLine.replace(/\s+$/, '') + ':', 'reliable') }
    else if (/expected an indented block/.test(m)) { set({ why: 'After a line ending in ":" Python expects the next line to be indented.', plain: 'The line below a colon must be pushed in (usually 4 spaces).', fix: 'Indent this line by 4 spaces.' }); fixWith('    ' + codeLine, 'likely') }
    else if (/unexpected indent/.test(m)) set({ why: 'This line is indented more than the lines around it, without a block-starting line above.', plain: 'There are extra spaces at the start of this line.', fix: 'Remove the extra leading spaces so it lines up with the line above.' })
    else if (/unindent does not match/.test(m)) set({ why: 'The indentation of this line does not line up with any earlier block.', plain: 'The spaces at the start of this line are inconsistent with the lines above.', fix: 'Use the same number of spaces for every line in a block (4 is standard) and never mix tabs and spaces.' })
    else if (/was never closed/.test(m)) { const open = (m.match(/'(.)'/) ?? [])[1], close = ({ '(': ')', '[': ']', '{': '}' } as Record<string, string>)[open ?? ''] ?? ')'; set({ why: `A ${open} was opened but never closed with ${close}.`, plain: `A bracket is missing: add ${q(close)} where the expression ends.`, fix: `Add ${close} at the end of the expression.` }); fixWith(codeLine.replace(/\s+$/, '') + close, 'likely') }
    else if (/unterminated string literal/.test(m)) { const qc = codeLine[(err.col ?? 1) - 1] ?? '"'; set({ why: 'A text value started with a quote mark but the closing quote is missing on the same line.', plain: 'Close the text with the same quote mark.', fix: `Add ${qc} at the end of the text.` }); fixWith(codeLine.replace(/\s+$/, '') + qc, 'likely') }
    else if (/Maybe you meant '=='/.test(m)) { set({ why: 'In Python = stores a value; == compares two values. A condition needs a comparison.', plain: 'Use == (two equals signs) to compare.', fix: 'Replace = with == in the condition.' }); fixWith(codeLine.replace(/([^=!<>])=([^=])/, '$1==$2'), 'likely') }
    else if (/Missing parentheses in call to 'print'/.test(m)) { set({ why: 'In Python 3 print is a function, so its arguments go inside parentheses.', plain: 'Write print(...) with brackets.', fix: 'Wrap the text in parentheses.' }); const mm = codeLine.match(/^(\s*)print\s+(.*)$/); if (mm) fixWith(`${mm[1]}print(${mm[2]})`, 'reliable') }
    else set({ why: m, plain: 'Python could not understand the code at this spot.', fix: 'Compare the line with a working example, and check the line above for a missing bracket, quote or colon.' })
    return R
  }
  if (err.kind === 'limit') return set({ type: 'Step limit', trying: 'PyLens stops after 3000 steps so the browser stays responsive.', why: 'The program ran for a very long time without finishing. This is a typical sign of an infinite loop, such as a while condition that never becomes False.', plain: 'The program probably never stops. This is a possible logic mistake, not a confirmed Python error.', fix: 'Check that something inside the loop changes the variable used in the loop condition (for example n -= 1).', lesson: 'Every while loop needs something in its body that moves it towards finishing.' }), R
  if (err.kind === 'timeout' || err.kind === 'worker') return set({ trying: 'The Python runtime in your browser stopped.', why: m, plain: m, fix: 'Try again. If it keeps happening, shorten the program or reduce loop sizes.', lesson: 'Browsers cannot interrupt running Python, so PyLens restarts the runtime on a timeout.' }), R

  // ---- runtime errors
  const lineVars = (pred: (v: string) => boolean) => vars.filter(([k, d]) => new RegExp('\\b' + esc(k) + '\\b').test(codeLine) && pred(d))
  switch (err.type) {
    case 'NameError': {
      const near = err.near?.[0]
      set({ trying: `Python wanted the value of ${q(err.name ?? '')}.`, why: `No variable, function or import called ${q(err.name ?? '')} exists at this point.`, plain: `Python does not know the name ${q(err.name ?? '')} yet. ${near ? `Did you mean ${q(near)}?` : 'It may be misspelled, defined later, or meant to be text in quotes.'}`,
        fix: near ? `Rename it to ${near}.` : `Create ${err.name} before this line, or put it in quotes if it is meant to be text.`, lesson: 'Variables must be created (assigned) before they are used, and spelling and capital letters must match exactly.' })
      if (near && err.name) fixWith(codeLine.replace(new RegExp('\\b' + esc(err.name) + '\\b'), near), 'likely')
      else if (err.name && new RegExp(`print\\(\\s*${esc(err.name)}\\s*\\)`).test(codeLine)) { fixWith(codeLine.replace(new RegExp(`print\\(\\s*${esc(err.name)}\\s*\\)`), `print("${err.name}")`), 'likely'); R.example = 'Text must be in quotes: print("Hello")' }
      break }
    case 'TypeError': {
      set({ trying: 'Python tried to use a value in a way its type does not allow.', why: m, lesson: 'Every value has a type (int, str, list…). Operations only work between compatible types; convert with int(), float() or str() when needed.' })
      if (/can only concatenate str|unsupported operand type\(s\) for \+/.test(m)) {
        const num = lineVars(d => /\((int|float)\)/.test(d))[0]
        set({ plain: 'You tried to join text and a number with +. Python will not guess how to mix them.', fix: num ? `Convert ${num[0]} to text with str(${num[0]}), or use an f-string.` : 'Convert the number to text with str(), or use an f-string.' })
        if (num) { fixWith(codeLine.replace(new RegExp('\\+\\s*' + esc(num[0]) + '\\b'), `+ str(${num[0]})`).replace(new RegExp('\\b' + esc(num[0]) + '\\s*\\+'), `str(${num[0]}) +`), 'likely'); R.example = `print(f"Total: {${num[0]}}")` }
      } else if (/not supported between instances of 'str' and 'int'|not supported between instances of 'int' and 'str'/.test(m)) set({ plain: 'You compared text with a number. input() always returns text, so convert it first.', fix: 'Wrap the input in int(...) or float(...).', example: 'age = int(input("Age: "))' })
      else if (/'NoneType' object/.test(m)) set({ plain: 'A value is None (nothing). A function that has no return statement, or a method like list.sort(), gives back None.', fix: 'Check the function really returns a value, and do not assign the result of methods that change a list in place.' })
      else if (/object is not callable/.test(m)) set({ plain: 'You used () on something that is not a function. A variable may have the same name as a function.', fix: 'Rename the variable so it does not shadow a built-in such as list, sum, max or input.' })
      else if (/missing \d+ required positional argument|takes \d+ positional argument/.test(m)) set({ plain: 'The function was called with the wrong number of arguments.', fix: 'Compare the call with the def line: every parameter needs a value.' })
      else if (/cannot be interpreted as an integer/.test(m)) set({ plain: 'A function that needs a whole number (like range) received something else, e.g. text or a decimal.', fix: 'Convert with int(), or use // instead of / for whole-number division.' })
      else set({ plain: 'The types in this line do not fit together.', fix: 'Print type(x) of each value on this line and make them compatible.' })
      break }
    case 'ValueError': set({ trying: 'Python tried to convert or use a value, but the value itself was unsuitable.', why: m, plain: /invalid literal for int|could not convert string to float/.test(m) ? 'The text could not be turned into a number (for example "abc" or an empty answer).' : 'The type was right but the value was not acceptable.', fix: 'Check the value first, or catch the error with try/except ValueError.',
      example: 'try:\n    n = int(text)\nexcept ValueError:\n    print("Please type a whole number")', lesson: 'Never trust typed input: validate it or wrap the conversion in try/except.' }); break
    case 'IndexError': {
      const mm = codeLine.match(/(\w+)\[([^\]]+)\]/), lv = mm && vars.find(([k]) => k === mm[1])
      set({ trying: mm ? `Python tried to read position ${q(mm[2])} of ${q(mm[1])}.` : 'Python tried to read a position in a sequence.', why: lv ? `${mm![1]} is ${lv[1]}. Valid positions are 0 to length−1.` : 'That position does not exist.', plain: 'You asked for an item beyond the end of the list. Positions start at 0, so a list of 3 items has positions 0, 1 and 2.', fix: 'Use an index smaller than len(list), or loop with for item in list.', lesson: 'The last valid index is always len(list) - 1. Off-by-one mistakes are the most common cause.' }); break }
    case 'KeyError': set({ trying: `Python looked for the key ${err.key ?? ''} in a dictionary.`, why: 'The dictionary has no such key.', plain: 'The key you asked for is not in the dictionary. Capital letters and spaces matter.', fix: 'Check the key spelling, test with "key in d", or use d.get(key, default).', example: 'value = d.get("name", "unknown")', lesson: 'd[key] fails for missing keys; d.get(key) returns None (or your default) instead.' }); break
    case 'ZeroDivisionError': set({ trying: 'Python tried to divide by zero.', why: 'Division by zero has no answer.', plain: 'The number you are dividing by is 0 at this moment.', fix: 'Check the divisor before dividing.', example: 'if b != 0:\n    result = a / b\nelse:\n    result = None', lesson: 'Whenever a divisor can be zero (empty lists, counts, user input), test it first.' }); break
    case 'AttributeError': { const near = err.near?.[0]; set({ trying: `Python looked for ${q('.' + (err.attr ?? ''))} on a ${err.otype ?? 'value'}.`, why: `A ${err.otype ?? 'value'} has no attribute or method called ${q(err.attr ?? '')}.`, plain: `That ${err.otype ?? 'object'} does not have ${q(err.attr ?? '')}. ${near ? `Did you mean ${q(near)}?` : 'Check the spelling and what type the variable really holds.'}`, fix: near ? `Use .${near}.` : 'Print type(x) and dir(x) to see what is available.', lesson: 'Methods belong to a type. A list has append(), a string has upper(); mixing them up gives AttributeError.' }); if (near && err.attr) fixWith(codeLine.replace('.' + err.attr, '.' + near), 'likely'); break }
    case 'ModuleNotFoundError': case 'ImportError': { const near = err.near?.[0]; set({ trying: `Python tried to import ${q(err.module ?? '')}.`, why: 'That module is not available in this in-browser Python.', plain: `${near ? `Did you mean ${q(near)}? ` : ''}PyLens runs Python in the browser (Pyodide). The standard library, NumPy, pandas, SciPy, Matplotlib, scikit-learn, statsmodels, XGBoost and LightGBM work; packages such as PyTorch, TensorFlow, Seaborn, CatBoost and SHAP are not available here.`, fix: near ? `Change the import to ${near}.` : 'Use an available alternative or run this file in a full Python environment.', lesson: 'ModuleNotFoundError means the name is misspelled or the package is not installed in this environment.' }); if (near && err.module) fixWith(codeLine.replace(err.module, near), 'likely'); break }
    case 'SystemExit': set({ trying: 'Python was asked to stop the program.', why: `sys.exit() was given ${q(m)}. Only no argument, 0 or None mean success; anything else reports a failure.`, plain: 'The program stopped itself and reported that something went wrong.', fix: 'If this was meant to be a normal ending, use sys.exit(0). Otherwise find out why this line was reached.', lesson: 'The number or message given to sys.exit() tells whoever ran the program whether it succeeded.' }); break
    case 'RecursionError': set({ trying: 'A function kept calling itself.', why: 'The chain of calls grew past the allowed depth (PyLens lowers it to about 200 so the browser stays responsive).', plain: 'The recursion never reached a stopping case, or each call does not move closer to it.', fix: 'Add a base case that returns without calling the function again, and make sure the argument changes towards it.', example: 'def f(n):\n    if n == 0:   # base case\n        return 0\n    return f(n - 1)', lesson: 'Every recursive function needs (1) a base case and (2) a step that moves towards it.' }); break
    case 'FileNotFoundError': set({ trying: 'Python tried to open a file.', why: 'There is no such file in the in-browser file system.', plain: 'PyLens runs in your browser, so it cannot see files on your computer. Load a CSV/JSON with "Datasets" first, or create the file in the program with open(name, "w").', fix: 'Use the exact file name shown in the Datasets list.', lesson: 'Relative paths are looked up in the current folder of the running program.' }); break
    case 'AssertionError': set({ trying: 'Python checked an assert statement.', why: 'The condition after assert was False.', plain: 'A check you wrote did not hold. This is the assert doing its job: the data or logic is not what you expected.', fix: 'Print the values involved to find out which assumption is wrong.', lesson: 'assert documents what must be true; a failure points at a bug earlier in the program.' }); break
    default: set({ trying: 'Python was running this line when something unexpected happened.', why: m || err.type, plain: `${err.type}: ${m}`, fix: 'Read the message above, then print the values used on this line.', lesson: 'Read tracebacks from the bottom: the last line tells you what happened, the line number tells you where.' })
  }
  if (err.file) R.plain += inFile + '. The line above is where your main program called into it.'
  return R
}

/* "Possible mistakes" are static hints from the program's structure. They are NOT errors Python raised. */
export function lintText(l: LintItem): { title: string; text: string; tip: string } {
  const d = l.data
  switch (l.code) {
    case 'while-true': return { title: 'This loop may never stop', text: 'while True repeats forever unless the body uses break, return or raises an error. None was found.', tip: 'Add a condition that ends the loop (break) or change the loop condition.' }
    case 'discarded-str': return { title: 'The result is thrown away', text: `Text methods like .${d.attr}() return a NEW string; they do not change the original. Here the new string is not stored.`, tip: `Store it: name = name.${d.attr}()` }
    case 'none-assigned': return { title: 'This variable will be None', text: `.${d.attr}() changes the list in place and returns None, so the assigned variable holds nothing.`, tip: `Call it on its own line, or use sorted(...) when you need a new list.` }
    case 'mutate-iter': return { title: 'Changing a list while looping over it', text: `The loop walks over ${d.name} while .${d.attr}() changes it, so some items can be skipped.`, tip: `Loop over a copy: for x in ${d.name}[:] or build a new list.` }
    case 'mutable-default': return { title: 'Mutable default argument', text: `The default list/dict in ${d.name}() is created once and shared by every call.`, tip: 'Use None as the default and create the list inside the function.' }
    case 'is-literal': return { title: '"is" compared with a value', text: '"is" checks whether two names point to the same object, not whether the values are equal.', tip: 'Use == to compare values.' }
    case 'input-eq-number': return { title: 'Text compared with a number', text: `${d.name} comes straight from input(), so it is text. Comparing it with ${d.num} is always False, but Python does not raise an error.`, tip: `Convert first: ${d.name} = int(${d.name})` }
    case 'input-add': return { title: 'Adding text, not numbers', text: `${d.a} + ${d.b} joins two pieces of text ("10" + "20" gives "1020"), because input() returns text.`, tip: 'Wrap each input in int() or float() before adding.' }
    case 'shadow-builtin': return { title: 'Variable hides a built-in', text: `${d.name} is also the name of a built-in Python function. After this line the built-in is unreachable.`, tip: 'Pick a different variable name.' }
    case 'range-len-plus-one': return { title: 'Loop goes one step too far', text: `range(len(${d.name}) + 1) includes an index that does not exist, so ${d.name}[i] will fail on the last round.`, tip: `Use range(len(${d.name})).` }
    case 'no-return': return { title: 'Function gives back None', text: `${d.name}() has no return statement with a value, but its result is used here.`, tip: 'Add return with the value you want.' }
    case 'unreachable': return { title: 'This code can never run', text: `It follows a ${d.after} statement in the same block.`, tip: 'Move it before the statement or remove it.' }
    default: return { title: 'Check this line', text: 'This line matches a pattern that often causes mistakes.', tip: '' }
  }
}
/** The same wording as the Error Inspector, as one string for the editor's hover. Internal warning codes are never shown. */
export function lintMessage(l: LintItem): string {
  const t = lintText(l)
  return `Possible mistake: ${t.title}. ${t.text}${t.tip ? ` Tip: ${t.tip}` : ''}`.replace(/([.?!])\./g, '$1')
}
