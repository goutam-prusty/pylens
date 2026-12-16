"""Load public/tracer.py as a module so it can be tested with plain CPython (no browser)."""
import importlib.util, json, pathlib
_p = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'tracer.py'

def load(inputs=None):
    spec = importlib.util.spec_from_file_location('tracer_under_test', _p)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    m.batches = []; q = list(inputs or []); m.asked = []
    m._js_emit = lambda s: m.batches.append(json.loads(s))
    def _inp(prompt, line, out):
        m.asked.append((prompt, line)); return q.pop(0) if q else ''
    m._js_input = _inp
    return m

def run(code, inputs=None, limit=3000):
    m = load(inputs); res = json.loads(m.run(code, limit))
    steps = [s for b in m.batches for s in b]
    return res, steps, m

def analyze(code):
    return json.loads(load().analyze(code))
