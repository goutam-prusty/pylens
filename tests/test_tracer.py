"""Tracer / analyzer tests. Run:  python3 -m unittest discover -s tests -v   (plain CPython, no browser needed)"""
import sys, unittest, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from pyharness import run, analyze

def path(code, inputs=None):
    res, steps, _ = run(code, inputs)
    return res, steps, [(s['event'], s['line']) for s in steps]

def kinds(code):
    g = analyze(code)['graph']
    return {n['id']: n for n in g['nodes']}, g

class Graph(unittest.TestCase):
    def test_if_else_edges(self):
        N, g = kinds('age = 18\nif age >= 18:\n    print("Adult")\nelse:\n    print("Minor")\nprint("Done")\n')
        dec = next(n for n in N.values() if n['kind'] == 'if')
        out = {e['kind']: N[e['target']]['label'] for e in g['edges'] if e['source'] == dec['id']}
        self.assertEqual(out, {'true': 'Print "Adult"', 'false': 'Print "Minor"'})
        self.assertEqual(dec['title'], 'Check age >= 18')

    def test_if_without_else_false_edge_skips(self):
        N, g = kinds('x = 1\nif x:\n    x = 2\nprint(x)\n')
        dec = next(n for n in N.values() if n['kind'] == 'if')
        f = next(e for e in g['edges'] if e['source'] == dec['id'] and e['kind'] == 'false')
        self.assertEqual(N[f['target']]['kind'], 'output')

    def test_loop_back_edge_and_exit(self):
        N, g = kinds('for i in range(3):\n    print(i)\nprint("x")\n')
        h = next(n for n in N.values() if n['kind'] == 'for')
        ek = sorted(e['kind'] for e in g['edges'] if e['source'] == h['id'] or e['target'] == h['id'])
        self.assertEqual(ek, ['back', 'exit', 'loop', 'next'])
        body = next(n for n in N.values() if n['kind'] == 'output' and n['line'] == 2)
        self.assertEqual(body['loops'], [h['id']])

    def test_break_continue_edges(self):
        N, g = kinds('while True:\n    n = 1\n    if n:\n        break\n    continue\nprint(1)\n')
        self.assertTrue(any(e['kind'] == 'break' for e in g['edges']))
        self.assertTrue(any(e['kind'] == 'back' and e['label'] == 'continue' for e in g['edges']))

    def test_functions_are_separate_scopes(self):
        N, g = kinds('def add(a, b):\n    return a + b\nx = add(1, 2)\n')
        self.assertEqual(len(g['scopes']), 1)
        self.assertEqual(g['scopes'][0]['params'], ['a', 'b'])
        call = next(n for n in N.values() if n['line'] == 3)
        self.assertEqual((call['kind'], call['ucalls']), ('call', ['add']))
        self.assertEqual(N[g['fentry']['1']]['kind'], 'funcstart')

    def test_input_and_output_kinds(self):
        N, g = kinds('n = int(input("Age? "))\nprint(n)\n')
        self.assertEqual([N[i]['kind'] for i in ('n1', 'n2')], ['input', 'output'])
        self.assertEqual(N['n1']['conv'], 'int')

    def test_class_methods_inline(self):
        N, g = kinds('class A:\n    def f(self):\n        return 1\na = A()\n')
        self.assertEqual([n['kind'] for n in N.values() if n['line'] in (1, 2, 4)], ['class', 'def', 'call'])
        self.assertEqual(next(n for n in N.values() if n['kind'] == 'def')['label'], 'Define method f(self)')

    def test_try_except_finally(self):
        N, g = kinds('try:\n    x = 1\nexcept ValueError:\n    x = 2\nfinally:\n    y = 3\n')
        self.assertTrue(any(e['kind'] == 'exc' for e in g['edges']))
        self.assertEqual(sum(1 for n in N.values() if n['kind'] == 'finally'), 1)

    def test_elif_flag(self):
        N, g = kinds('x = 1\nif x == 1:\n    pass\nelif x == 2:\n    pass\nelse:\n    pass\n')
        ifs = [n for n in N.values() if n['kind'] == 'if']
        self.assertEqual([n['isElif'] for n in ifs], [False, True])

    def test_syntax_error_payload(self):
        a = analyze('if x == 1\n    print(1)\n')
        self.assertFalse(a['ok'])
        self.assertEqual((a['error']['type'], a['error']['line']), ('SyntaxError', 1))
        self.assertIn("':'", a['error']['msg'])

    def test_indentation_error(self):
        a = analyze('if True:\nprint(1)\n')
        self.assertEqual(a['error']['type'], 'IndentationError')

    def test_unsupported_marked_not_crashing(self):
        a = analyze('import sys\nmatch 3:\n    case 3:\n        print(1)\n')
        self.assertTrue(a['ok'])

class Lint(unittest.TestCase):
    def codes(self, c): return {d['code'] for d in analyze(c)['lint']}
    def test_while_true(self): self.assertIn('while-true', self.codes('while True:\n    x = 1\n'))
    def test_while_true_with_break_ok(self): self.assertNotIn('while-true', self.codes('while True:\n    break\n'))
    def test_discarded(self): self.assertIn('discarded-str', self.codes('s = "a"\ns.upper()\n'))
    def test_none_assigned(self): self.assertIn('none-assigned', self.codes('a = [2, 1]\nb = a.sort()\n'))
    def test_input_eq(self): self.assertIn('input-eq-number', self.codes('a = input()\nif a == 18:\n    pass\n'))
    def test_input_add(self): self.assertIn('input-add', self.codes('a = input()\nb = input()\nprint(a + b)\n'))
    def test_input_converted_ok(self): self.assertNotIn('input-eq-number', self.codes('a = input()\na = int(a)\nif a == 18:\n    pass\n'))
    def test_no_return(self): self.assertIn('no-return', self.codes('def f(x):\n    print(x)\ny = f(1)\n'))
    def test_mutate_iter(self): self.assertIn('mutate-iter', self.codes('l = [1]\nfor x in l:\n    l.remove(x)\n'))
    def test_shadow(self): self.assertIn('shadow-builtin', self.codes('list = [1]\n'))
    def test_range_len(self): self.assertIn('range-len-plus-one', self.codes('l = [1]\nfor i in range(len(l) + 1):\n    pass\n'))
    def test_unreachable(self): self.assertIn('unreachable', self.codes('def f():\n    return 1\n    print(2)\n'))
    def test_clean_program(self): self.assertEqual(self.codes('x = 1\nprint(x)\n'), set())

class Trace(unittest.TestCase):
    def test_straight_line(self):
        res, steps, p = path('x = 1\ny = 2\n')
        self.assertEqual(p, [('start', 0), ('line', 1), ('line', 2), ('return', 2)])
        self.assertEqual(steps[-1]['stack'][0]['vars']['y'], ['p', 'int', '2'])

    def test_branch_true_and_false(self):
        _, _, p = path('x = 5\nif x > 3:\n    print("big")\nelse:\n    print("small")\n')
        self.assertIn(('line', 3), p); self.assertNotIn(('line', 5), p)
        _, _, p = path('x = 1\nif x > 3:\n    print("big")\nelse:\n    print("small")\n')
        self.assertIn(('line', 5), p); self.assertNotIn(('line', 3), p)

    def test_for_loop_header_revisits(self):
        _, _, p = path('for i in range(3):\n    pass\n')
        self.assertEqual([l for e, l in p if e == 'line'], [1, 2, 1, 2, 1, 2, 1])

    def test_nested_loops_count(self):
        _, _, p = path('for i in range(2):\n    for j in range(3):\n        pass\n')
        self.assertEqual(sum(1 for e, l in p if l == 3), 6)

    def test_while(self):
        res, steps, p = path('n = 3\nwhile n > 0:\n    n -= 1\n')
        self.assertEqual(sum(1 for e, l in p if l == 3), 3)

    def test_function_call_return_events(self):
        _, steps, p = path('def f(a):\n    return a * 2\nprint(f(4))\n')
        ev = [s['event'] for s in steps]
        self.assertEqual(ev, ['start', 'line', 'line', 'call', 'line', 'return', 'return'])
        self.assertEqual(steps[3]['stack'][-1]['vars'], {'a': ['p', 'int', '4']})
        self.assertEqual(steps[5]['ret'], ['p', 'int', '8'])
        self.assertEqual(len(steps[3]['stack']), 2)

    def test_function_nodes_use_funcstart_and_funcend(self):
        g = analyze('def f(a):\n    return a\nf(1)\n')['graph']
        res, steps, _ = run('def f(a):\n    return a\nf(1)\n')
        call = next(s for s in steps if s['event'] == 'call'); ret = [s for s in steps if s['event'] == 'return'][0]
        self.assertEqual(call['node'], g['fentry']['1']); self.assertEqual(ret['node'], g['fend']['1'])

    def test_recursion_distinct_frame_ids(self):
        _, steps, _ = path('def f(n):\n    if n == 0:\n        return 0\n    return f(n - 1)\nf(2)\n')
        deepest = max(steps, key=lambda s: len(s['stack']))
        self.assertEqual(len(deepest['stack']), 4)
        self.assertEqual(len({fr['fid'] for fr in deepest['stack']}), 4)

    def test_uncaught_error_records_single_exception_step(self):
        res, steps, p = path('def f():\n    return 1 / 0\nf()\n')
        self.assertEqual([s['event'] for s in steps].count('exception'), 1)
        self.assertEqual(steps[-1]['event'], 'exception')
        self.assertEqual((res['error']['type'], res['error']['line']), ('ZeroDivisionError', 2))
        self.assertEqual([c['line'] for c in res['error']['chain']], [3, 2])
        self.assertEqual(steps[-1]['excType'], 'ZeroDivisionError')

    def test_two_exceptions_both_recorded(self):  # regression: id() reuse of freed exceptions
        res, steps, p = path('def d(a, b):\n    return a / b\ntry:\n    d(1, 0)\nexcept ZeroDivisionError:\n    pass\nd(5, 0)\n')
        self.assertEqual([s['event'] for s in steps].count('exception'), 2)
        self.assertEqual(steps[-1]['event'], 'exception')

    def test_caught_exception_continues(self):
        res, steps, p = path('try:\n    int("x")\nexcept ValueError:\n    print("bad")\nprint("ok")\n')
        self.assertIsNone(res['error']); self.assertEqual(res['out'], 'bad\nok\n')
        self.assertEqual([s['event'] for s in steps].count('exception'), 1)

    def test_name_error_hints(self):
        res, _, _ = path('total = 1\nprint(totl)\n')
        self.assertEqual(res['error']['name'], 'totl'); self.assertEqual(res['error']['near'][0], 'total')

    def test_attribute_error_hints(self):
        res, _, _ = path('a = [1]\na.apend(2)\n')
        self.assertEqual((res['error']['attr'], res['error']['otype']), ('apend', 'list')); self.assertIn('append', res['error']['near'])

    def test_key_error(self):
        res, _, _ = path('d = {"a": 1}\nprint(d["b"])\n')
        self.assertEqual(res['error']['key'], "'b'")

    def test_import_error_hint(self):
        res, _, _ = path('import randon\n')
        self.assertEqual(res['error']['type'], 'ModuleNotFoundError'); self.assertIn('random', res['error']['near'])

    def test_syntax_error_returns_no_steps(self):
        res, steps, _ = path('print("hi"\n')
        self.assertEqual(steps, []); self.assertEqual(res['error']['kind'], 'syntax')

    def test_step_limit(self):
        res, steps, _ = run('while True:\n    pass\n', limit=50)
        self.assertEqual(res['error']['kind'], 'limit'); self.assertEqual(len(steps), 50)

    def test_step_limit_not_swallowed_by_bare_except(self):
        res, steps, _ = run('while True:\n    try:\n        pass\n    except:\n        pass\n', limit=40)
        self.assertEqual(res['error']['kind'], 'limit')

    def test_recursion_error_is_real(self):
        res, steps, _ = run('def f(n):\n    return f(n + 1)\nf(0)\n')
        self.assertEqual(res['error']['type'], 'RecursionError')
        self.assertLess(len(steps), 3000)

    def test_input_streams_steps_before_blocking(self):
        from pyharness import load
        import json
        m = load(['Bo'])
        seen = []
        orig = m._js_input
        def spy(prompt, line, out):
            seen.append((prompt, line, sum(len(b) for b in m.batches)))  # steps flushed so far
            return orig(prompt, line, out)
        m._js_input = spy
        res = json.loads(m.run('name = input("Name? ")\nprint("Hi", name)\n'))
        self.assertEqual(seen[0][:2], ('Name? ', 1)); self.assertGreaterEqual(seen[0][2], 2)  # start + line 1 already emitted
        self.assertEqual(res['out'], 'Name? Bo\nHi Bo\n')
        self.assertEqual(res['ins'], [[6, 9]])

    def test_aliasing_same_heap_id(self):
        _, steps, _ = path('a = [1, 2]\nb = a\nb.append(3)\n')
        v = steps[-1]['stack'][0]['vars']
        self.assertEqual(v['a'], v['b'])
        self.assertEqual(steps[-1]['heap'][str(v['a'][1])]['mut'], True)
        self.assertEqual(len(steps[-1]['heap'][str(v['a'][1])]['items']), 3)

    def test_tuple_immutable_flag(self):
        _, steps, _ = path('t = (1, 2)\n')
        h = steps[-1]['heap']; self.assertFalse(next(iter(h.values()))['mut'])

    def test_class_body_frame_not_given_call_step(self):
        _, steps, _ = path('class A:\n    x = 1\n    def f(self):\n        return 1\na = A()\na.f()\n')
        self.assertEqual([s['event'] for s in steps if s['event'] in ('call',)], ['call'])  # only f()

    def test_input_function_scope(self):
        res, steps, _ = run('def ask():\n    return input("q ")\nprint(ask())\n', ['z'])
        self.assertEqual(res['out'], 'q z\nz\n')

    def test_exception_in_class_instance_attrs(self):
        _, steps, _ = path('class P:\n    def __init__(self):\n        self.v = 1\np = P()\n')
        h = steps[-1]['heap']; inst = [o for o in h.values() if o['k'] == 'instance'][0]
        self.assertEqual(inst['cls'], 'P'); self.assertEqual(inst['attrs'][0][0], 'v')

    def test_one_line_comprehension_is_collapsed_not_traced_per_iteration(self):
        res, steps, _ = run('xs = [i * i for i in range(5000)]\nprint(len(xs))\n')
        self.assertIsNone(res['error']); self.assertLess(len(steps), 12); self.assertEqual(res['out'], '5000\n')

    def test_collapsed_infinite_one_liner_still_stops(self):
        res, steps, _ = run('while True: pass\n')
        self.assertEqual(res['error']['kind'], 'limit'); self.assertLess(len(steps), 20)

    def test_numpy_free_objects_modules_are_compact(self):
        _, steps, _ = path('import math\nx = math.pi\n')
        heap = steps[-1]['heap']; self.assertTrue(any(o and o.get('k') == 'module' for o in heap.values()))

if __name__ == '__main__': unittest.main()
