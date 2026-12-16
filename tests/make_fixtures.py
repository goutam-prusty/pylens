"""Dev-time: runs the real tracer under CPython and stores graph+steps as tests/fixtures.json for the derive/explain unit tests."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from pyharness import analyze, run
progs = {
 'for': 'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)\n',
 'if': 'age = 18\n\nif age >= 18:\n    print("Adult")\nelse:\n    print("Minor")\n\nprint("Finished")\n',
 'while_break': 'n = 5\nwhile n > 0:\n    n -= 1\n    if n == 3:\n        break\nprint(n)\n',
 'recursion': 'def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(3))\n',
 'caught': 'try:\n    x = 1 / 0\nexcept ZeroDivisionError:\n    x = 0\nprint(x)\n',
 'alias': 'a = [1, 2]\nb = a\nb.append(3)\nx = 5\nx = 6\n',
}
out = {}
for k, code in progs.items():
    res, steps, _ = run(code); out[k] = dict(code=code, graph=analyze(code)['graph'], steps=steps, res=res)
(pathlib.Path(__file__).parent / 'fixtures.json').write_text(json.dumps(out))
print('fixtures', list(out))
