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
 'generator': 'def count(n):\n    i = 0\n    while i < n:\n        yield i\n        i += 1\n\nfor v in count(2):\n    print(v)\nprint("end")\n',
 'exit': 'import sys\nprint("a")\nsys.exit(0)\nprint("b")\n',
 'exit_except_exception': 'import sys\ntry:\n    sys.exit(0)\nexcept Exception:\n    print("not here")\n',
 'exit_except_other': 'import sys\ntry:\n    sys.exit(0)\nexcept KeyError:\n    print("not here")\n',
 'exit_caught': 'import sys\ntry:\n    sys.exit(0)\nexcept SystemExit:\n    print("caught")\nprint("after")\n',
 'exit_caught_bare': 'import sys\ntry:\n    sys.exit(0)\nexcept:\n    print("caught")\nprint("after")\n',
 'exit_caught_base': 'import sys\ntry:\n    sys.exit(0)\nexcept BaseException:\n    print("caught")\nprint("after")\n',
 'gen_close': 'def g():\n    yield 1\n    yield 2\nit = g()\nnext(it)\nit.close()\nprint("ok")\n',
 'gen_finally_exc': 'from contextlib import contextmanager\n@contextmanager\ndef cm():\n    try:\n        yield 5\n    finally:\n        print("out")\ntry:\n    with cm():\n        raise ValueError("x")\nexcept ValueError:\n    pass\n',
 'gen_send_fails': 'def g():\n    x = (yield 1) / 0\nit = g()\nnext(it)\ntry:\n    it.send(5)\nexcept ZeroDivisionError:\n    pass\n',
 'gen_throw_recovers': 'def k():\n    try:\n        yield 1\n    except ValueError:\n        yield "recovered"\nit = k()\nnext(it)\nprint(it.throw(ValueError))\n',
 'gen_throw': 'def g():\n    try:\n        yield 1\n    except ValueError:\n        pass\nit = g()\nnext(it)\ntry:\n    it.throw(ValueError("x"))\nexcept StopIteration:\n    pass\n',
 'gen_calls': 'def g(n):\n    yield n\nit = g(2)\nt = sum(g(3))\nprint(list(g(1)))\n',
 'exit_finally': 'import sys\ntry:\n    sys.exit(0)\nfinally:\n    print("bye")\n',
}
out = {}
for k, code in progs.items():
    res, steps, _ = run(code); out[k] = dict(code=code, graph=analyze(code)['graph'], steps=steps, res=res)
(pathlib.Path(__file__).parent / 'fixtures.json').write_text(json.dumps(out))
print('fixtures', list(out))
