"""Tests for the product-transformation runtime features: exercise checking, multi-file projects, chart descriptions.
python3 -m unittest discover -s tests"""
import sys, json, os, pathlib, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from pyharness import load, run

def chk(user, check, inputs=()):
    return json.loads(load().check_solution(user, check, json.dumps(list(inputs))))

class CheckSolution(unittest.TestCase):
    def test_passes(self):
        r = chk('def f(x):\n    return x * 2\n', 'assert f(2) == 4')
        self.assertTrue(r['passed'])

    def test_failed_assertion_is_distinguished_from_a_crash(self):
        r = chk('def f(x):\n    return 0\n', 'assert f(2) == 4, "f(2) should be 4"')
        self.assertFalse(r['passed']); self.assertEqual((r['stage'], r['kind']), ('check', 'assert')); self.assertIn('f(2) should be 4', r['msg'])

    def test_runtime_error_in_user_code_reports_line(self):
        r = chk('x = 1\ny = x / 0\n', 'pass')
        self.assertFalse(r['passed']); self.assertEqual((r['stage'], r['type'], r['line']), ('run', 'ZeroDivisionError', 2))

    def test_syntax_error(self):
        r = chk('def f(:\n', 'pass')
        self.assertFalse(r['passed']); self.assertEqual(r['type'], 'SyntaxError'); self.assertEqual(r['line'], 1)

    def test_input_is_fed_from_the_exercise(self):
        self.assertTrue(chk('n = int(input())\nprint(n + 1)\n', 'assert True', ['41'])['passed'])
        r = chk('n = int(input())\nprint(n + 1)\n', 'assert False, "x"', ['41']); self.assertIn('42', r['out'])

    def test_does_not_leak_stdout(self):
        import io, contextlib
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf): chk('print("hello")', 'pass')
        self.assertEqual(buf.getvalue(), '')

class MultiFile(unittest.TestCase):
    def setUp(self):
        self.d = os.path.realpath(tempfile.mkdtemp()); os.environ['PYLENS_USER_DIR'] = self.d + '/'; self.old = os.getcwd(); os.chdir(self.d); sys.path.insert(0, self.d)
    def tearDown(self):
        os.chdir(self.old); sys.path.remove(self.d); os.environ.pop('PYLENS_USER_DIR', None)
        for m in [m for m in sys.modules if m in ('helper', 'other')]: del sys.modules[m]

    def test_imports_a_project_file_and_reports_its_location_on_error(self):
        pathlib.Path('helper.py').write_text('def boom():\n    raise ValueError("bad")\n')
        res, steps, m = run('import helper\nhelper.boom()\n')
        err = res['error']; self.assertEqual(err['type'], 'ValueError'); self.assertEqual(err['line'], 2)
        self.assertEqual((err['file'], err['fileLine'], err['fileFunc']), ('helper.py', 2, 'boom'))

    def test_check_reports_syntax_error_in_another_file_with_that_file(self):
        pathlib.Path('helper.py').write_text('def f(:\n')
        r = chk('import helper\n', 'pass')
        self.assertEqual((r['type'], r['file'], r['fileLine']), ('SyntaxError', 'helper.py', 1)); self.assertIsNone(r['line'])

    def test_purge_makes_edited_modules_take_effect(self):
        pathlib.Path('helper.py').write_text('V = 1\n'); res, _, m = run('import helper\nprint(helper.V)\n')
        pathlib.Path('helper.py').write_text('V = 2\n'); m.purge_modules(json.dumps(['helper.py']))
        res, _, m = run('import helper\nprint(helper.V)\n'); self.assertEqual(res['out'].strip(), '2')

class Figures(unittest.TestCase):
    def test_describe_figure(self):
        try: import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        except ImportError: self.skipTest('matplotlib not installed')
        fig, ax = plt.subplots(); ax.bar(['a', 'b', 'c'], [1, 2, 3]); ax.set_title('Sales'); ax.set_xlabel('Month'); ax.set_ylabel('Revenue')
        d = load().describe_figure(fig)
        for w in ('Sales', '3 bars', 'Month', 'Revenue'): self.assertIn(w, d)

if __name__ == '__main__': unittest.main()
