import type { Enc, GNode, Level, Step } from './types'
import type { GraphIndex } from './graph'
import type { StepInfo } from './derive'
import { article, defs, friendlyType, isCallable, refNames, topFrame, txt, typeOf } from './values'

/* Deterministic, rule-based explanations. No AI service involved: every sentence is built from the program's AST + trace. */
export interface Explained { happened: string[]; now: string; why: string; concepts: string[]; teacher: { key: string; mistake: string; ask: string[] } | null }
const pick = (lv: Level, b: string, s: string, t?: string) => lv === 'beginner' ? b : lv === 'student' ? s : (t ?? s)
const q = (s: string) => '`' + s + '`'

function say(v: Enc, h: Step['heap'], lv: Level): string {
  const t = typeOf(v, h)
  if (v[0] === 'p') {
    if (t === 'int' || t === 'float') return lv === 'beginner' ? `the number ${v[2]}` : `the ${t} ${v[2]}`
    if (t === 'str') return lv === 'beginner' ? `the text ${v[2]}` : `the str ${v[2]}`
    if (t === 'bool') return `the value ${v[2]}`
    if (t === 'NoneType') return lv === 'beginner' ? '"nothing" (None)' : 'None'
    return `${v[2]}`
  }
  return `${lv === 'beginner' ? friendlyType(t) : t} ${txt(v, h)}`
}
const plain = (v: Enc, h: Step['heap']) => (v[0] === 'p' ? v[2] : txt(v, h))

interface Change { kind: 'new' | 'changed' | 'alias' | 'newobj' | 'mutated' | 'rebound'; name: string; v: Enc; old?: Enc; other?: string; names?: string[] }
export function diffVars(a: Step | undefined, b: Step): Change[] {
  if (!a) return []
  const out: Change[] = [], seenMut = new Set<number>()
  for (const f of b.stack) {
    const pf = a.stack.find(x => x.fid === f.fid); if (!pf) continue
    for (const [k, v] of Object.entries(f.vars)) {
      if (isCallable(v, b.heap)) continue
      const pv = pf.vars[k]
      if (!pv) {
        if (v[0] === 'r') {
          const others = b.stack.flatMap(g => Object.entries(g.vars).filter(([n, x]) => x[0] === 'r' && x[1] === v[1] && !(g === f && n === k)).map(([n]) => n))
          out.push(others.length ? { kind: 'alias', name: k, v, other: others[0] } : { kind: 'newobj', name: k, v })
        } else out.push({ kind: 'new', name: k, v })
      } else if (pv[0] === 'p' && v[0] === 'p') { if (pv[2] !== v[2] || pv[1] !== v[1]) out.push({ kind: 'changed', name: k, v, old: pv }) }
      else if (pv[0] === 'r' && v[0] === 'r' && pv[1] !== v[1]) out.push({ kind: 'rebound', name: k, v, old: pv })
      else if (pv[0] !== v[0]) out.push({ kind: 'changed', name: k, v, old: pv })
      else if (v[0] === 'r' && JSON.stringify(a.heap[v[1]]) !== JSON.stringify(b.heap[v[1]]) && !seenMut.has(v[1])) { seenMut.add(v[1]); out.push({ kind: 'mutated', name: k, v, names: refNames(b, v[1]) }) }
    }
  }
  return out
}

function describeChange(c: Change, b: Step, a: Step, lv: Level): string {
  const t = typeOf(c.v, b.heap), ft = friendlyType(t)
  switch (c.kind) {
    case 'new': return pick(lv, `The program created a variable named ${q(c.name)} and stored ${say(c.v, b.heap, lv)} inside it.`,
      `${q(c.name)} was created and bound to ${say(c.v, b.heap, lv)}.`, `${q(c.name)} was created and bound to ${say(c.v, b.heap, lv)}. A Python variable is just a name that refers to an object; there is no separate declaration step.`)
    case 'changed': return pick(lv, `${q(c.name)} used to hold ${plain(c.old!, a.heap)}. Now it holds ${plain(c.v, b.heap)}.`,
      `${q(c.name)} changed from ${plain(c.old!, a.heap)} to ${plain(c.v, b.heap)}.`, `${q(c.name)} was rebound from ${plain(c.old!, a.heap)} to ${plain(c.v, b.heap)}. Rebinding points the name at a different object; ${t === 'int' || t === 'str' || t === 'float' ? `${t} objects are immutable, so the old value is never modified.` : 'the old object is untouched.'}`)
    case 'newobj': return pick(lv, `Python built a new ${ft} ${q(txt(c.v, b.heap))} and gave it the name ${q(c.name)}.`,
      `A new ${t} object (visualizer #${c.v[1]}) was created and ${q(c.name)} refers to it.`, `A new ${t} object (visualizer #${c.v[1]}) was created and ${q(c.name)} refers to it. The variable holds a reference, not the data itself.`)
    case 'alias': return pick(lv, `${q(c.name)} now points to the same ${ft} as ${q(c.other!)}. There is still only one ${ft}; it simply has two names.`,
      `${q(c.name)} and ${q(c.other!)} are aliases: both reference object #${c.v[1]}. No copy was made.`, `${q(c.name)} and ${q(c.other!)} are aliases for object #${c.v[1]}. Assignment never copies; use .copy(), list(x) or copy.deepcopy() when an independent copy is needed.`)
    case 'mutated': return pick(lv, `The ${ft} was changed in place and now looks like ${q(txt(c.v, b.heap))}. ${c.names!.length > 1 ? `Because ${c.names!.map(n => q(n)).join(' and ')} point to this one ${ft}, they all see the change.` : ''}`,
      `Object #${c.v[1]} was mutated in place (no new object). ${c.names!.length > 1 ? `Names that see the change: ${c.names!.join(', ')}.` : ''}`, `Object #${c.v[1]} was mutated in place. ${c.names!.length > 1 ? `All aliases (${c.names!.join(', ')}) observe it. ` : ''}Mutable types (list, dict, set, instances) change in place; immutable ones (int, str, tuple) can only be replaced.`)
    case 'rebound': return pick(lv, `${q(c.name)} now points to a different ${ft}. The old one was not changed; ${q(c.name)} just stopped pointing at it.`,
      `${q(c.name)} was rebound from object #${(c.old as ['r', number])[1]} to #${c.v[1]}.`, `${q(c.name)} was rebound from object #${(c.old as ['r', number])[1]} to #${c.v[1]}. For immutable types such as tuple, an "update" like += builds a new object, which is why other names keep the old value.`)
  }
}

const KIND_NOW: Record<string, (n: GNode, vals: string, lv: Level) => string> = {
  start: (_n, _v, lv) => pick(lv, 'The program is ready. Python reads the file from the top and runs one line at a time.', 'Execution starts at the first statement of the module and proceeds top to bottom.'),
  end: () => 'The program has reached the end. Every line that needed to run has run.',
  assign: (n, v, lv) => pick(lv, `Next: work out ${q(n.rhs ?? '')} and store the result in ${q(n.lhs ?? '')}.${v}`, `Next: evaluate ${q(n.rhs ?? '')}, then bind the result to ${q(n.lhs ?? '')}.${v}`, `Next: the right-hand side ${q(n.rhs ?? '')} is evaluated first, then the name ${q(n.lhs ?? '')} is bound to the result.${v}`),
  input: (n, _v, lv) => pick(lv, `Next: the program will pause and ask a question${n.prompt ? ' (' + n.prompt + ')' : ''}. Whatever is typed arrives as text${n.conv ? ', then is converted to a number' : ''}.`, `Next: input() blocks until the user answers; the result is always a str${n.conv ? ` and is then converted with ${n.conv}()` : ''}.`),
  output: (n, v, lv) => pick(lv, `Next: show ${n.args?.length ? q(n.args.join(', ')) : 'an empty line'} on the screen (the Output console).${v}`, `Next: print() writes ${q(n.args?.join(', ') ?? '')} to standard output.${v}`),
  if: (n, v, lv) => pick(lv, `Next: Python asks a yes/no question: ${q(n.cond ?? '')}. If the answer is True it follows the True path; if False it skips that block.${v}`, `Next: the condition ${q(n.cond ?? '')} is evaluated and converted to True or False; the matching branch runs.${v}`),
  while: (n, v, lv) => pick(lv, `Next: Python checks ${q(n.cond ?? '')}. While it is True, the loop body runs again.${v}`, `Next: the loop condition ${q(n.cond ?? '')} is tested before every round.${v}`),
  for: (n, _v, lv) => pick(lv, `Next: take the next item from ${q(n.iter ?? '')} and put it in ${q((n.targets ?? []).join(', '))}. When nothing is left, the loop ends.`, `Next: the iterator over ${q(n.iter ?? '')} yields its next item, bound to ${q((n.targets ?? []).join(', '))}; StopIteration ends the loop.`),
  def: (n, _v, lv) => pick(lv, `Next: Python learns the recipe ${q(n.fname ?? '')}. Defining a function does not run it; it only remembers it.`, `Next: the function object ${q(n.fname ?? '')} is created and bound to its name. The body does not execute until it is called.`),
  class: (n, _v, lv) => pick(lv, `Next: Python learns a new blueprint called ${q(n.targets?.[0] ?? '')}. Objects are made from it later.`, `Next: the class body runs once to build the class object ${q(n.targets?.[0] ?? '')}.`),
  call: (n, v, lv) => n.feats.includes('gencall') ? pick(lv, `Next: ${n.ucalls.map(q).join(', ')} creates a generator. Its code does not run yet: it runs a piece at a time, each time a value is asked for.${v}`, `Next: calling ${n.ucalls.join(', ')} returns a generator object; the body runs only when a loop, next() or similar requests values.${v}`)
    : pick(lv, `Next: this line uses ${n.ucalls.map(q).join(', ')}, so Python will jump into ${n.ucalls.length > 1 ? 'those functions' : 'that function'} and come back with an answer.${v}`, `Next: calls to ${n.ucalls.join(', ')} push new frames on the call stack; control returns here with the result.${v}`),
  return: (n, v, lv) => pick(lv, `Next: the function stops here and hands ${n.code.replace(/^return\s*/, '') ? q(n.code.replace(/^return\s*/, '')) : 'nothing'} back to the line that called it.${v}`, `Next: ${q(n.code)} evaluates its expression and pops this frame.${v}`),
  break: () => 'Next: break leaves the loop immediately, even though the loop condition may still be true.',
  continue: () => 'Next: continue skips the rest of this round and jumps back to the top of the loop.',
  raise: (n) => `Next: ${q(n.code)} deliberately creates an error. Python will look for an except block that handles it.`,
  try: (_n, _v, lv) => pick(lv, 'Next: Python tries the indented block. If an error happens inside, it jumps to a matching except block instead of crashing.', 'Next: the try block runs; an exception transfers control to the first matching except clause.'),
  except: (n) => `This handler ${q(n.code)} runs only because an error happened in the try block.`,
  finally: () => 'The finally block always runs, whether or not an error happened.',
  funcstart: (n) => `The function ${q(n.title.replace('Enter ', ''))} has been entered. Its parameters now hold the values that were passed in.`,
  funcend: () => 'The function is finishing and will return to the line that called it.',
  stmt: (n, v) => n.feats.includes('yield') ? `Next: ${q(n.code)}. yield hands a value to the caller and pauses the function, without finishing it.${v}` : `Next: ${q(n.code)}.${v}`,
}

function valuesNote(n: GNode, s: Step, lv: Level): string {
  if (lv === 'beginner' || !n.uses.length) { if (lv !== 'beginner') return ''; }
  const fr = topFrame(s), g = s.stack[0], seen: string[] = []
  for (const u of n.uses) { const v = fr.vars[u] ?? g.vars[u]; if (v && !isCallable(v, s.heap)) seen.push(`${u} is ${plain(v, s.heap)}`) }
  return seen.length ? ` Right now ${seen.slice(0, 3).join(', ')}.` : ''
}

const TEACH: Record<string, { key: string; mistake: string; ask: string[] }> = {
  generator: { key: 'yield hands out one value and pauses; the next request resumes on the same line with the same variables.', mistake: 'Students read yield as return and expect the function to start again from the top.', ask: ['Where will the function continue from?', 'What are its variables when it resumes?'] },
  assign: { key: 'A variable is a name attached to a value. The right side is evaluated before the name is bound.', mistake: 'Students read "=" as mathematical equality. It means "store the result under this name".', ask: ['What will x be after this line?', 'Why does x = x + 1 make sense in Python but not in algebra?'] },
  decision: { key: 'An if statement chooses exactly one path based on True or False.', mistake: 'Students think both branches run, or that else needs its own condition.', ask: ['Which branch will run, and why?', 'What value would make the other branch run?'] },
  loop: { key: 'A loop repeats its body; the header is re-checked every round.', mistake: 'Students forget the header runs once more than the body, so the exit check is a step too.', ask: ['How many times will the body run?', 'What changes each round?'] },
  function: { key: 'Defining a function stores it; calling it runs its body in a new frame with its own variables.', mistake: 'Students think the def line runs the body, or that local variables are visible outside.', ask: ['Which line called this function?', 'Where does the returned value go?'] },
  recursion: { key: 'Each recursive call gets its own frame; the base case stops the chain and the answers flow back up.', mistake: 'Students expect one shared n, not one n per call.', ask: ['What is the base case?', 'How deep is the call stack right now?'] },
  alias: { key: 'Assignment copies the reference, not the object. Mutable objects shared by two names change for both.', mistake: 'Students expect b = a to make an independent copy of a list.', ask: ['Do a and b point to the same object?', 'How would you make a real copy?'] },
  mutation: { key: 'Lists, dicts and sets change in place; ints, strings and tuples never do.', mistake: 'Students expect += on a tuple to modify it.', ask: ['Which names see this change?', 'Would the same code on a tuple behave differently?'] },
  input: { key: 'input() always returns text. Convert with int() or float() before doing arithmetic.', mistake: 'Students compare input() results with numbers and get surprising answers.', ask: ['What type is the value that was typed?'] },
  output: { key: 'print() sends text to the output; it does not change any variable.', mistake: 'Students confuse printing a value with returning it.', ask: ['What exactly will appear on screen?'] },
  exception: { key: 'An exception stops normal flow; Python searches for a matching except block, otherwise the program ends.', mistake: 'Students read the traceback top-down; the failing line is at the bottom.', ask: ['Which line failed, and what was Python trying to do?'] },
  dataframe: { key: 'A DataFrame is a table; most operations return a NEW table rather than changing the old one.', mistake: 'Students expect df.dropna() to change df without assignment.', ask: ['How many rows and columns before and after?'] },
  ndarray: { key: 'NumPy applies an operation to every element at once (vectorisation) and compares shapes for broadcasting.', mistake: 'Students write loops where one array expression would do.', ask: ['What is the shape of the result?'] },
}

export function conceptsOf(n: GNode | undefined, inf: StepInfo, cur: Step, diffs: Change[]): string[] {
  const c: string[] = []
  if (!n) return c
  if (cur.event === 'exception') c.push('exception')
  if (n.kind === 'if' || inf.trans === 'branch') c.push('decision')
  if (n.kind === 'for' || n.kind === 'while' || inf.loops.length) c.push('loop')
  if (n.kind === 'def' || n.kind === 'call' || n.kind === 'return' || n.kind === 'funcstart' || n.kind === 'funcend') c.push('function')
  if (inf.depth > 2 && inf.fn && n.ucalls.includes(inf.fn)) c.push('recursion')
  if (cur.gen || n.feats.includes('yield') || n.feats.includes('gencall')) c.push('generator')
  if (n.kind === 'input') c.push('input'); if (n.kind === 'output') c.push('output')
  if (diffs.some(d => d.kind === 'alias')) c.push('alias'); if (diffs.some(d => d.kind === 'mutated')) c.push('mutation')
  const k = cur.stack.flatMap(f => Object.values(f.vars)).map(v => v[0] === 'r' ? cur.heap[v[1]]?.k : '')
  if (k.includes('dataframe')) c.push('dataframe'); if (k.includes('ndarray')) c.push('ndarray')
  if (!c.length && n.kind === 'assign') c.push('assign')
  const f = new Set(n.feats); for (const [x, label] of [['arith', 'arithmetic'], ['compare', 'comparison'], ['bool', 'boolean logic'], ['list', 'list'], ['dict', 'dictionary'], ['tuple', 'tuple'], ['set', 'set'], ['strmethod', 'string operation'], ['fstring', 'string formatting'], ['comp', 'comprehension']] as const) if (f.has(x)) c.push(label)
  return [...new Set(c)]
}

export function explainStep(o: { steps: Step[]; info: StepInfo[]; gi: GraphIndex | null; i: number; level: Level; out: string; ins: [number, number][] }): Explained {
  const { steps, info, gi, i, level: lv } = o, cur = steps[i], prev = steps[i - 1], inf = info[i], n = gi?.node.get(inf.node)
  const happened: string[] = []
  const diffs = diffVars(prev, cur)
  // control flow
  const cond = n && gi?.node.get(inf.decision ?? '')?.cond
  const sk = inf.skipped ? ` and skipped ${inf.skipped.lines.map(([a, b]) => a === b ? `line ${a}` : `lines ${a}–${b}`).join(', ')}` : ''
  const loopN = inf.loops.length ? inf.loops[inf.loops.length - 1].n : inf.self?.n ?? 0
  switch (inf.trans) {
    case 'start': happened.push('The program is about to begin.'); break
    case 'branch': happened.push(pick(lv, `The check ${q(cond ?? '')} was ${inf.branch === 'true' ? 'True' : 'False'}, so Python took the ${inf.branch === 'true' ? 'True' : 'False'} path${sk}.`,
      `The condition ${q(cond ?? '')} evaluated to ${inf.branch === 'true' ? 'True' : 'False'}; execution continued on the ${inf.branch} branch${sk}.`, `The condition ${q(cond ?? '')} evaluated to ${inf.branch === 'true' ? 'True' : 'False'}${sk ? sk.replace(' and', '; only one branch of an if/else ever runs, so Python skipped') : ''}. Only the chosen branch executes.`)); break
    case 'loop-enter': happened.push(pick(lv, 'The loop starts: Python goes into the indented block for the first time.', 'Loop entered: round 1 begins.')); break
    case 'loop-repeat': happened.push(pick(lv, `Round ${loopN} of the loop starts. Python came back to the top, saw there was more to do, and ran the block again.`, `Loop round ${loopN} begins.`)); break
    case 'loop-back': happened.push(pick(lv, 'The end of the indented block was reached, so Python jumps back to the top of the loop to check again.', 'End of loop body: control returns to the loop header.')); break
    case 'loop-exit': { const total = inf.exitN ?? 0
      happened.push(inf.how === 'break' ? 'The program left the loop early because of break.' : pick(lv, `The loop is finished${total ? ` after ${total} round${total === 1 ? '' : 's'}` : ' without running even once'}: nothing is left to repeat${sk}.`, `Loop ended${total ? ` after ${total} iteration${total === 1 ? '' : 's'}` : ' with zero iterations'}${sk}.`)); break }
    case 'resume': happened.push(cur.via === 'close' ? `The generator ${q(inf.fn ?? '')} is being closed (for example a loop over it ended early). Python raises GeneratorExit at its yield so it can clean up; no new value is produced.`
      : cur.via === 'throw' ? `An exception is being thrown into the generator ${q(inf.fn ?? '')} at the yield where it paused.`
      : pick(lv, `The generator ${q(inf.fn ?? '')} carries on from where it paused, because another value was asked for. Its variables still have the values they had.`,
      `${q(inf.fn ?? '')}() resumes after its last yield; the same frame and local variables continue.`)); break
    case 'yield': { const v = cur.ret ? plain(cur.ret, cur.heap) : 'None'
      happened.push(pick(lv, `The generator ${q(inf.fn ?? '')} hands out ${v === 'None' ? 'nothing (None)' : v} and pauses here. It has not finished: it remembers its place and variables until the next value is asked for.`,
        `${q(inf.fn ?? '')}() yielded ${v} and is suspended; its frame is kept, not popped.`)); break }
    case 'exit': if (inf.exitCaught) happened.push('SystemExit was raised by sys.exit(). An except block that handles it comes next, so the program keeps going.'); else happened.push(pick(lv, 'The program asked Python to stop (sys.exit). This is a normal, successful exit, not an error.', 'SystemExit with a success status was raised. Unless an except block catches it, the program ends normally.')); break
    case 'call': if (cur.gen) happened.push(pick(lv, `The generator ${q(inf.fn ?? '')} starts running, because its first value was asked for. Creating it did not run any of its code.`, `First request for a value: ${q(inf.fn ?? '')}() begins executing (stack depth ${inf.depth}).`))
      else happened.push(pick(lv, `The program entered the function ${q(inf.fn ?? '')}. It is now working inside that function before returning to the line that called it.`, `A new frame for ${q(inf.fn ?? '')}() was pushed (stack depth ${inf.depth}).`))
      {
      const f = topFrame(cur); const ps = Object.entries(f.vars).filter(([, v]) => !isCallable(v, cur.heap)); if (ps.length) happened.push(`Parameters received: ${ps.map(([k, v]) => `${k} = ${plain(v, cur.heap)}`).join(', ')}.`) } break
    case 'return': { const v = cur.ret ? plain(cur.ret, cur.heap) : 'None'
      if (cur.gen && cur.closed) happened.push(`The generator ${q(inf.fn ?? '')} was closed before it had produced all its values.`)
      else if (cur.gen) happened.push(pick(lv, `The generator ${q(inf.fn ?? '')} has finished: there are no more values. That is how a loop over it knows to stop.${v === 'None' ? '' : ` It also returned ${v}.`}`,
        `${q(inf.fn ?? '')}() is exhausted: the caller receives StopIteration${v === 'None' ? '' : ` carrying ${v}`}.`))
      else happened.push(pick(lv, `The function ${q(inf.fn ?? '')} finished and hands back ${v === 'None' ? 'nothing (None)' : v} to the line that called it.`, `${q(inf.fn ?? '')}() returned ${v}; its frame was popped.`)); break }
    case 'exception': happened.push(`Something went wrong: ${cur.exc}. See the Error Inspector for a plain-language explanation.`); break
    case 'caught': happened.push('Python found a matching except block and jumped to it, so the program keeps going.'); break
    case 'end': happened.push('The program finished. Python stopped after the last line.'); break
  }
  if (prev && inf.trans !== 'call' && inf.trans !== 'resume') for (const d of diffs.slice(0, 2)) happened.push(describeChange(d, cur, prev, lv))
  if (diffs.length > 2) happened.push(`…and ${diffs.length - 2} more change${diffs.length === 3 ? '' : 's'}.`)
  if (prev && cur.out > prev.out) {
    const txtOut = o.out.slice(prev.out, cur.out), inp = o.ins.find(([a, b]) => a < cur.out && b > prev.out)
    if (inp) happened.push(`The user typed ${q(o.out.slice(inp[0], inp[1]).trim())}.`)
    const printed = inp ? o.out.slice(prev.out, inp[0]) : txtOut
    if (printed.trim()) happened.push(pick(lv, `The program printed: ${q(printed.trimEnd().slice(-80))}`, `stdout received ${q(printed.trimEnd().slice(-80))}`))
  }
  if (prev && !happened.length && inf.trans === 'next') happened.push(pick(lv, 'The previous line ran and changed nothing you can see in the variables.', 'The previous statement had no visible effect on variables or output.'))
  // a step that has just happened (pause, resume, exit) is not described as if the line were still waiting to run
  const now = inf.trans === 'yield' ? `Next: control goes back to the code that asked for a value. ${q(inf.fn ?? '')}() stays paused on this line.`
    : inf.trans === 'resume' && cur.via === 'close' ? 'Next: the generator finishes (unless a finally block has more to do).'
    : inf.trans === 'resume' && cur.via ? `Next: the exception is raised at the yield. If ${q(inf.fn ?? '')}() handles it, it carries on; if not, the exception passes on to the caller.`
    : inf.trans === 'resume' ? `Next: the rest of ${q(inf.fn ?? '')}() runs, starting just after the yield.`
    : inf.trans === 'exit' ? (inf.exitCaught ? 'Next: the except block that handles SystemExit runs.' : i === steps.length - 1 ? 'The program ends here.' : 'Next: cleanup (finally blocks) or a matching except block runs.')
    : cur.event === 'exception' && n?.feats.includes('yield') ? 'Next: if an except block inside the generator handles this, it carries on; otherwise the exception passes on to the caller.'
    : cur.gen && inf.trans === 'return' ? 'Next: control goes back to the code that asked for a value.'
    : n ? (KIND_NOW[n.kind] ?? KIND_NOW.stmt)(n, valuesNote(n, cur, lv), lv) : 'The program is about to run the next line.'
  const why = !prev ? 'Every program starts here.' : inf.trans === 'branch' ? `It runs because the condition on line ${gi?.node.get(inf.decision ?? '')?.line} was ${inf.branch === 'true' ? 'True' : 'False'}.`
    : inf.trans === 'call' && cur.gen ? `It runs because line ${gi?.node.get(inf.callerNode ?? '')?.line ?? '?'} asked the generator for its first value.`
    : inf.trans === 'call' ? `It runs because line ${gi?.node.get(inf.callerNode ?? '')?.line ?? '?'} called this function.`
    : inf.trans === 'resume' && cur.via ? 'It runs because the generator was closed or had an exception thrown into it.'
    : inf.trans === 'resume' ? `It runs because line ${gi?.node.get(inf.callerNode ?? '')?.line ?? '?'} asked the generator for its next value.`
    : inf.trans === 'yield' ? 'It runs because the generator reached a yield.' : inf.trans === 'exit' ? 'It runs because the program called sys.exit() (or raised SystemExit).' : inf.trans === 'loop-repeat' || inf.trans === 'loop-enter' ? 'It runs because the loop decided to go around again.'
    : inf.trans === 'loop-back' ? 'It runs because the loop body finished and Python returns to the header.' : inf.trans === 'caught' ? 'It runs because an error happened and this block handles it.'
    : inf.trans === 'return' || inf.trans === 'end' ? 'It runs because there are no more lines to execute here.' : `It runs because it is the next line after line ${gi?.node.get(inf.from ?? '')?.line ?? prev.line}.`
  const concepts = conceptsOf(n, inf, cur, diffs)
  const tk = ['exception', 'generator', 'recursion', 'alias', 'mutation', 'dataframe', 'ndarray', 'decision', 'loop', 'function', 'input', 'output', 'assign'].find(k => concepts.includes(k))
  return { happened, now, why, concepts, teacher: tk ? TEACH[tk] : null }
}
export { defs }
