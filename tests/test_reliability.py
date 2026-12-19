"""Regression tests for the reliability initiative: lint false positives, sys.exit, generators.  python3 -m unittest discover -s tests"""
import sys, json, types, unittest, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from pyharness import run, analyze, load

def codes(code): return [(l['code'], l['line']) for l in analyze(code)['lint']]

class LintFalsePositives(unittest.TestCase):
    def test_library_calls_that_share_a_name_with_str_or_list_methods(self):
        for code in ('import matplotlib.pyplot as plt\nplt.title("Heights")\n',
                     'from matplotlib import pyplot as plt\nplt.title("Heights")\n',
                     'import matplotlib.pyplot\nmatplotlib.pyplot.title("Heights")\n',
                     'import numpy as np\na = np.append([1], 2)\n',
                     'import numpy as np\na = np.insert([1], 0, 2)\n',
                     'ax = make()\nax.title("Heights")\n',
                     'import bisect\nx = bisect.insort([1], 2)\n',
                     'df.replace("a", "b", inplace=True)\n',
                     'root = Window()\nroot.title("My app")\n'):
            with self.subTest(code=code): self.assertEqual(codes(code), [])

    def test_real_mistakes_are_still_reported(self):
        for code, want in (('name = "ann"\nname.upper()\n', ('discarded-str', 2)),
                           ('def f(s):\n    s.strip()\n', ('discarded-str', 2)),
                           ('"ab".replace("a", "b")\n', ('discarded-str', 1)),
                           ('s = "x"\ns.center(10, "-")\n', ('discarded-str', 2)),
                           ('import sys\nsys.version.upper()\n', ('discarded-str', 2)),
                           ('df["c"].str.strip()\n', ('discarded-str', 1)),
                           ('a = [2, 1]\nb = a.sort()\n', ('none-assigned', 2)),
                           ('a = [2, 1]\nb = a.sort(reverse=True)\n', ('none-assigned', 2)),
                           ('a = []\nb = a.append(1)\n', ('none-assigned', 2)),
                           ('a = []\nb = a.insert(0, 1)\n', ('none-assigned', 2)),
                           ('a = [1]\nb = a.extend(*more)\n', ('none-assigned', 2)),
                           ('import text\ntext = "x"\ntext.upper()\n', ('discarded-str', 3))):
            with self.subTest(code=code): self.assertIn(want, codes(code))

class SystemExitTest(unittest.TestCase):
    def test_successful_exit_is_not_an_error(self):
        for call in ('sys.exit()', 'sys.exit(0)', 'sys.exit(None)', 'sys.exit(False)', 'raise SystemExit', 'raise SystemExit(0)'):
            with self.subTest(call=call):
                res, steps, _ = run('import sys\nprint("a")\n%s\nprint("b")\n' % call)
                self.assertIsNone(res['error']); self.assertTrue(res['exited']); self.assertEqual(res['out'], 'a\n')
                self.assertEqual((steps[-1]['event'], steps[-1]['line']), ('exit', 3))
                self.assertNotIn('exception', [s['event'] for s in steps])

    def test_nonzero_exit_stays_an_error(self):
        for arg, msg in (('1', '1'), ('"boom"', 'boom'), ('True', 'True'), ('0.0', '0.0')):
            with self.subTest(arg=arg):
                res, steps, _ = run('import sys\nsys.exit(%s)\n' % arg)
                self.assertEqual((res['error']['type'], res['error']['msg'], res['error']['line']), ('SystemExit', msg, 2))
                self.assertFalse(res['exited']); self.assertEqual(steps[-1]['event'], 'exception')

    def test_exit_inside_a_function_and_finally_still_runs(self):
        res, steps, _ = run('import sys\ndef f():\n    try:\n        sys.exit(0)\n    finally:\n        print("bye")\nf()\nprint("no")\n')
        self.assertIsNone(res['error']); self.assertEqual(res['out'], 'bye\n')
        self.assertEqual([s['event'] for s in steps].count('exit'), 1)

    def test_caught_exit_is_not_reported_as_exit(self):
        res, _, _ = run('import sys\ntry:\n    sys.exit(0)\nexcept SystemExit:\n    pass\nprint("on")\n')
        self.assertIsNone(res['error']); self.assertFalse(res['exited']); self.assertEqual(res['out'], 'on\n')

    def test_real_errors_are_unaffected(self):
        res, _, _ = run('1 / 0\n'); self.assertEqual(res['error']['type'], 'ZeroDivisionError'); self.assertFalse(res['exited'])

GEN = 'def count(n):\n    i = 0\n    while i < n:\n        yield i\n        i += 1\n\nfor v in count(2):\n    print(v)\nprint("end")\n'

class Generators(unittest.TestCase):
    def events(self, code, fn):
        res, steps, _ = run(code)
        return res, [(s['event'], s['line']) for s in steps if s.get('gen') and s['stack'][-1]['name'] == fn], steps

    def test_start_yield_resume_finish_are_distinct(self):
        res, ev, steps = self.events(GEN, 'count')
        self.assertIsNone(res['error'])
        self.assertEqual([e for e, _ in ev if e != 'line'], ['call', 'yield', 'resume', 'yield', 'resume', 'return'])
        self.assertEqual([s['ret'][2] for s in steps if s['event'] == 'yield'], ['0', '1'])
        self.assertEqual({s['stack'][-1]['fid'] for s in steps if s.get('gen')}.__len__(), 1, 'one frame, not a new one per resume')
        self.assertTrue(all(s['line'] == 4 for s in steps if s['event'] in ('yield', 'resume')))

    def test_two_generators_keep_separate_frames(self):
        _, _, steps = self.events('def g():\n    yield 1\n    yield 2\na = g()\nb = g()\nnext(a)\nnext(b)\nnext(a)\n', 'g')
        fids = [(s['event'], s['stack'][-1]['fid']) for s in steps if s.get('gen') and s['event'] != 'line']
        self.assertEqual([e for e, _ in fids], ['call', 'yield', 'call', 'yield', 'resume', 'yield'])
        self.assertEqual(fids[0][1], fids[4][1]); self.assertNotEqual(fids[0][1], fids[2][1])

    def test_yield_from_send_and_return_value(self):
        res, _, steps = self.events('def inner():\n    got = yield "a"\n    print(got)\n    return 7\ndef outer():\n    r = yield from inner()\n    print(r)\ng = outer()\nnext(g)\ntry:\n    g.send("hi")\nexcept StopIteration:\n    pass\n', 'outer')
        self.assertEqual(res['out'], 'hi\n7\n')
        self.assertEqual([(s['stack'][-1]['name'], s['event']) for s in steps if s['event'] in ('yield', 'resume')],
                         [('inner', 'yield'), ('outer', 'yield'), ('outer', 'resume'), ('inner', 'resume')])

    def test_close_is_not_shown_as_a_yield(self):
        _, ev, steps = self.events('def g():\n    yield 1\n    yield 2\nx = g()\nnext(x)\nx.close()\n', 'g')
        self.assertEqual([e for e, _ in ev if e != 'line'], ['call', 'yield', 'resume', 'return'])
        self.assertTrue(steps[[s['event'] for s in steps].index('resume') + 1]['closed'])

    def test_exception_inside_generator(self):
        res, ev, _ = self.events('def g():\n    yield 1\n    1 / 0\nfor _ in g():\n    pass\n', 'g')
        self.assertEqual(res['error']['type'], 'ZeroDivisionError'); self.assertNotIn('return', [e for e, _ in ev])

    def test_ordinary_functions_are_untouched(self):
        _, steps, _ = run('def f():\n    return 1\nf()\n')
        self.assertEqual([s['event'] for s in steps], ['start', 'line', 'line', 'call', 'line', 'return', 'return'])
        self.assertFalse(any(s.get('gen') for s in steps))

    def test_flowchart_labels(self):
        nodes = analyze(GEN)['graph']['nodes']
        y = next(n for n in nodes if n['line'] == 4)
        self.assertEqual(y['label'], 'Yield i'); self.assertIn('yield', y['feats'])

FAKE_PLT = """
import types
class _Fig:
    def __init__(s): s.axes, s.images, s.texts, s.lines, s.patches, s.artists = [], [], [], [], [], []
    def savefig(s, b, **kw): b.write(b'png')
class _Ax:
    texts, tables = [], []
    def __init__(s): s.drawn = False
    def has_data(s): return s.drawn
    def get_title(s): return ''
"""

def fake_pyplot():
    """The few pyplot functions the tracer uses (CI's Python has no Matplotlib)."""
    ns = {}; exec(FAKE_PLT, ns)
    plt = types.ModuleType('matplotlib.pyplot'); open_figs = {}
    def figure(num=None):
        if num is None: num = len(open_figs) + 1
        return open_figs.setdefault(num, ns['_Fig']())
    def plot(*a):
        f = figure(1); ax = ns['_Ax'](); ax.drawn = True; f.axes.append(ax)
    plt.figure, plt.plot, plt.show = figure, plot, lambda: None
    plt.subplots = lambda: figure(1).axes.append(ns['_Ax']())
    plt.get_fignums = lambda: list(open_figs)
    plt.close = lambda f: open_figs.clear() if f == 'all' else [open_figs.pop(k) for k, v in list(open_figs.items()) if v is f]
    plt.open_figs = open_figs
    return plt

class Figures(unittest.TestCase):
    def setUp(self):
        self.saved = {k: sys.modules.get(k) for k in ('matplotlib', 'matplotlib.pyplot')}
        self.plt = sys.modules['matplotlib.pyplot'] = fake_pyplot()
        if not self.saved['matplotlib']:                    # `import matplotlib.pyplot` imports the parent package first
            parent = sys.modules['matplotlib'] = types.ModuleType('matplotlib'); parent.__path__ = []; parent.pyplot = self.plt
    def tearDown(self):
        for k, v in self.saved.items():
            if v: sys.modules[k] = v
            else: sys.modules.pop(k, None)
    def go(self, body):
        m = load(); figs = []; m._js_emit_fig = lambda s: figs.append(json.loads(s))
        res = json.loads(m.run('import matplotlib.pyplot as plt\n' + body)); return res, figs, [s for b in m.batches for s in b]

    def test_figure_belongs_to_the_first_step_after_show(self):
        res, figs, steps = self.go('plt.plot([1])\nplt.show()\nprint(1)\n')
        show = next(i for i, s in enumerate(steps) if s['line'] == 3)
        self.assertEqual([f['step'] for f in figs], [show + 1]); self.assertEqual(steps[show + 1]['line'], 4)

    def test_each_show_gets_its_own_step_and_a_second_run_starts_again(self):
        body = 'for i in range(2):\n    plt.plot([i])\n    plt.show()\n'
        _, first, steps = self.go('x = 0\nx = 1\nx = 2\n' + body)
        self.assertEqual(len(first), 2); self.assertLess(first[0]['step'], first[1]['step'])
        _, second, steps = self.go(body)
        self.assertEqual(len(second), 2, 'the second run delivers its own figures')
        self.assertEqual([steps[f['step'] - 1]['line'] for f in second], [4, 4], 'positions count from this run, not the previous one')

    def test_no_show_renders_at_the_last_step(self):
        _, figs, steps = self.go('plt.plot([1])\nprint(1)\n')
        self.assertEqual([f['step'] for f in figs], [len(steps) - 1])

    def test_no_completed_chart_when_the_program_fails_first(self):
        for body in ('plt.plot([1])\n1 / 0\nplt.show()\n', 'plt.plot([1])\nimport sys\nsys.exit(1)\n', 'plt.plot([1])\nwhile True:\n    pass\n'):
            with self.subTest(body=body):
                res, figs, _ = self.go(body)
                self.assertIsNotNone(res['error']); self.assertEqual(figs, []); self.assertEqual(self.plt.open_figs, {}, 'nothing left over for the next run')

    def test_chart_shown_before_a_later_error_is_kept(self):
        _, figs, _ = self.go('plt.plot([1])\nplt.show()\n1 / 0\n'); self.assertEqual(len(figs), 1)

    def test_nothing_drawn_means_no_picture(self):
        for body in ('plt.figure()\n', 'plt.subplots()\n', 'print(1)\n'):
            with self.subTest(body=body): self.assertEqual(self.go(body)[1], [])

    def test_figure_left_open_by_an_earlier_program_does_not_appear(self):
        self.plt.plot([1]); self.assertEqual(self.go('print(1)\n')[1], [])

class ReviewRegressions(unittest.TestCase):
    """Found by an independent review of the first implementation."""
    def test_closed_flag_survives_the_40_step_flush(self):
        for pad in range(0, 45):
            res, steps, _ = run('x = 0\n' * pad + 'def g():\n    yield 1\n    yield 2\nit = g()\nnext(it)\nit.close()\nprint("ok")\n')
            ret = [s for s in steps if s.get('gen') and s['event'] == 'return']
            self.assertEqual([s.get('closed') for s in ret], [True], 'padding %d' % pad)

    def test_close_and_throw_are_not_shown_as_asking_for_a_value(self):
        for pad in range(0, 45):
            _, steps, _ = run('x = 0\n' * pad + 'def g():\n    yield 1\n    yield 2\nit = g()\nnext(it)\nit.close()\n')
            self.assertEqual([s.get('via') for s in steps if s['event'] == 'resume'], ['close'], 'padding %d' % pad)
        _, steps, _ = run('def g():\n    try:\n        yield 1\n    except ValueError:\n        pass\nit = g()\nnext(it)\ntry:\n    it.throw(ValueError("x"))\nexcept StopIteration:\n    pass\n')
        self.assertEqual([s.get('via') for s in steps if s['event'] == 'resume'], ['throw'])
        _, steps, _ = run('def g():\n    yield 1\n    yield 2\nfor v in g():\n    pass\n')
        self.assertEqual([s.get('via') for s in steps if s['event'] == 'resume'], [None, None])
        _, steps, _ = run('def g():\n    yield 1\n    yield 2\nfor v in g():\n    break\n')
        self.assertEqual([s.get('via') for s in steps if s['event'] == 'resume'], ['close'])

    def test_exception_leaving_a_generator_through_finally_is_not_a_return(self):
        """Found in review: the line event inside `finally` hid that the exception was still propagating."""
        progs = [
            'from contextlib import contextmanager\n@contextmanager\ndef cm():\n    try:\n        yield 5\n    finally:\n        print("out")\ntry:\n    with cm():\n        raise ValueError("x")\nexcept ValueError:\n    pass\n',
            'def g():\n    try:\n        yield 1\n    finally:\n        print("f")\nit = g()\nnext(it)\ntry:\n    it.throw(ValueError("x"))\nexcept ValueError:\n    pass\n',
            'def g():\n    yield 1\n    raise StopIteration\ntry:\n    list(g())\nexcept RuntimeError:\n    pass\n',
        ]
        for i, code in enumerate(progs):
            with self.subTest(program=i):
                _, steps, _ = run(code)
                self.assertEqual([s for s in steps if s.get('gen') and s['event'] == 'return'], [])

    def test_normal_generators_still_report_their_return(self):
        _, steps, _ = run('def g():\n    try:\n        yield 1\n    finally:\n        print("f")\nfor v in g():\n    pass\n')
        self.assertEqual(len([s for s in steps if s.get('gen') and s['event'] == 'return']), 1)

    def test_a_failure_on_the_yield_line_is_not_a_thrown_exception(self):
        for body in ('x = (yield 1) / 0', 'x = (yield 1) + missing'):
            with self.subTest(body=body):
                _, steps, _ = run('def g():\n    ' + body + '\nit = g()\nnext(it)\ntry:\n    it.send(5)\nexcept Exception:\n    pass\n')
                self.assertEqual([s.get('via') for s in steps if s['event'] == 'resume'], [None])

    def test_from_import_of_pyplot_is_intercepted_on_the_first_run(self):
        try: import matplotlib  # absent from the bare Pyodide runtime used for the 3.12 run; the Chromium chart test covers the real library there
        except ImportError: self.skipTest('matplotlib is not installed')
        m = load(); m.preimport('from matplotlib.pyplot import show\n')
        self.assertIn('matplotlib.pyplot', sys.modules)

    def test_gencall_only_where_the_generator_is_merely_created(self):
        def g(code):
            return [n for n in analyze('def g(n):\n    yield n\n' + code)['graph']['nodes'] if 'gencall' in n.get('feats', [])]
        self.assertEqual(len(g('it = g(2)\n')), 1); self.assertEqual(len(g('g(2)\n')), 1)
        for code in ('t = sum(g(3))\n', 'r = list(g(2))\n', 'def h():\n    yield from g(2)\n', 'print(g(1))\n'):
            with self.subTest(code=code): self.assertEqual(g(code), [])

    def test_dataframe_insert_assigned_is_still_flagged(self):
        self.assertIn(('none-assigned', 1), codes('x = df.insert(0, "b", 1)\n'))
        self.assertIn(('none-assigned', 1), codes('x = df.insert(0, "b", 1, allow_duplicates=True)\n'))

if __name__ == '__main__': unittest.main()
