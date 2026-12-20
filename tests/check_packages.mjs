// Verifies every package claim in src/content/domains.ts against the real Pyodide runtime, in both directions:
//   'works' / 'partial'  -> loads and imports, and (where listed in SMOKE) a real call succeeds
//   'unavailable'        -> importing FAILS after PyLens's own loading step (loadPackagesFromImports)
//   node --import tsx tests/check_packages.mjs [domain-id]
// Each domain is checked in its own child process with a fresh Pyodide, because loading the whole scientific stack
// into one WebAssembly heap exhausts memory on small machines. Packages shared by several domains are therefore checked once per domain.
import { loadPyodide } from 'pyodide'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const { DOMAINS } = await import('../src/content/domains.ts')
const root = fileURLToPath(new URL('..', import.meta.url))
const dir = process.env.PYODIDE_DIR || path.join(root, '.cache', 'pyodide')
if (!fs.existsSync(path.join(dir, 'pyodide-lock.json'))) { console.error(`No Pyodide distribution in ${dir}. Run "npm run setup:pyodide".`); process.exit(1) }
const arg = process.argv[2]
if (!arg) {
  // parent: global consistency check, then one child per domain
  const { spawnSync } = await import('node:child_process')
  const st = new Map()
  for (const d of DOMAINS) for (const p of d.packages) {
    const m = p.import ?? p.name, e = st.get(m)
    if (e && e !== p.status) { console.error(`CONFLICT: ${m} is "${e}" in one domain and "${p.status}" in ${d.id}`); process.exit(1) }
    st.set(m, p.status)
  }
  let failed = []
  for (const d of DOMAINS) {
    console.log(`\n== ${d.id} (${d.support})`)
    const r = spawnSync(process.execPath, ['--max-old-space-size=4096', '--import', 'tsx', fileURLToPath(import.meta.url), d.id], { stdio: 'inherit' })
    if (r.status !== 0) failed.push(d.id)
  }
  console.log(failed.length ? `\nMISMATCH in: ${failed.join(', ')}` : `\nAll ${DOMAINS.length} domains verified against the runtime.`)
  process.exit(failed.length ? 1 : 0)
}
const domain = DOMAINS.find(d => d.id === arg)
if (!domain) { console.error(`Unknown domain "${arg}".`); process.exit(1) }
const py = await loadPyodide({ indexURL: path.resolve(dir) + path.sep })

// One real call per package, so "imports" is never the only evidence for 'works'.
const SMOKE = {
  numpy: 'import numpy as n; assert n.linalg.inv(n.eye(2)).sum() == 2',
  pandas: 'import pandas as p; assert p.DataFrame({"a": [1, 2]}).a.sum() == 3',
  scipy: 'from scipy import stats; stats.ttest_1samp([1, 2, 3, 4], 0)',
  sklearn: 'from sklearn.linear_model import LinearRegression as L; assert abs(L().fit([[1], [2]], [1, 2]).coef_[0] - 1) < 1e-6',
  matplotlib: 'import matplotlib; matplotlib.use("agg"); import matplotlib.pyplot as p; p.plot([1, 2]); p.savefig("/tmp/a.png")',
  statsmodels: 'import statsmodels.api as sm, numpy as n; sm.OLS(n.arange(5.), sm.add_constant(n.arange(5.) + n.array([0, .1, 0, .1, 0]))).fit()',
  lightgbm: 'import lightgbm as l, numpy as n; l.LGBMClassifier(n_estimators=5, verbose=-1).fit(n.random.rand(50, 2), n.arange(50) % 2)',
  xgboost: 'import xgboost as x, numpy as n; x.XGBClassifier(n_estimators=5).fit(n.random.rand(50, 2), n.arange(50) % 2)',
  sympy: 'import sympy as s; x = s.symbols("x"); assert str(s.integrate(x**2, x)) == "x**3/3"',
  networkx: 'import networkx as n; assert n.shortest_path(n.path_graph(4), 0, 3) == [0, 1, 2, 3]',
  PIL: 'from PIL import Image; assert Image.new("RGB", (4, 4)).size == (4, 4)',
  cv2: 'import cv2, numpy as n; cv2.Canny(n.zeros((8, 8), n.uint8), 1, 2)',
  skimage: 'from skimage import filters; import numpy as n; filters.sobel(n.random.rand(8, 8))',
  nltk: 'from nltk.tokenize import wordpunct_tokenize as w; assert w("Hi there, you") == ["Hi", "there", ",", "you"]',
  gensim: 'from gensim import corpora; assert len(corpora.Dictionary([["a", "b"], ["a"]])) == 2',
  bs4: 'from bs4 import BeautifulSoup as B; assert B("<p>hi</p>", "html.parser").p.text == "hi"',
  lxml: 'from lxml import etree; assert etree.fromstring("<a><b/></a>")[0].tag == "b"',
  requests: 'import requests; assert requests.Request("GET", "http://x/").prepare().url == "http://x/"',
  aiohttp: 'import aiohttp; aiohttp.__version__',
  sqlalchemy: 'import sqlalchemy as s\nwith s.create_engine("sqlite://").connect() as c: assert c.execute(s.text("select 1")).scalar() == 1',
  duckdb: 'import duckdb; assert duckdb.sql("select 42").fetchall() == [(42,)]',
  pytest: 'import pytest\nopen("/tmp/test_a.py", "w").write("def test_a():\\n    assert 1 + 1 == 2\\n")\nassert pytest.main(["-q", "-p", "no:cacheprovider", "/tmp/test_a.py"]) == 0',
  cryptography: 'from cryptography.fernet import Fernet as F; f = F(F.generate_key()); assert f.decrypt(f.encrypt(b"x")) == b"x"',
  nacl: 'import nacl.secret, nacl.utils; b = nacl.secret.SecretBox(nacl.utils.random(32)); assert b.decrypt(b.encrypt(b"x")) == b"x"',
  bcrypt: 'import bcrypt; assert bcrypt.checkpw(b"p", bcrypt.hashpw(b"p", bcrypt.gensalt(4)))',
  yaml: 'import yaml; assert yaml.safe_load("a: 1") == {"a": 1}',
  jinja2: 'import jinja2; assert jinja2.Template("{{x}}").render(x=1) == "1"',
  click: 'import click\nfrom click.testing import CliRunner\n@click.command()\n@click.option("--n", default=1)\ndef f(n): click.echo(n)\nassert CliRunner().invoke(f, ["--n", "3"]).output.strip() == "3"',
  rich: 'from rich.console import Console; c = Console(record=True, width=40); c.print("[b]hi[/b]"); assert "hi" in c.export_text()',
  tqdm: 'from tqdm import tqdm; assert sum(tqdm(range(3), disable=True)) == 3',
  joblib: 'import joblib; assert joblib.Parallel(n_jobs=1)(joblib.delayed(abs)(-i) for i in range(3)) == [0, 1, 2]',
  pydantic: 'import pydantic as p\nclass M(p.BaseModel):\n    x: int\nassert M(x="3").x == 3',
  jsonschema: 'import jsonschema; jsonschema.validate({"a": 1}, {"type": "object"})',
  altair: 'import altair as a, pandas as p; assert a.Chart(p.DataFrame({"a": [1]})).mark_bar().encode(x="a").to_dict()["mark"]["type"] == "bar"',
  astropy: 'import astropy.units as u; assert (3 * u.km).to(u.m).value == 3000',
  Bio: 'from Bio.Seq import Seq; assert str(Seq("ATGC").reverse_complement()) == "GCAT"',
  mpmath: 'import mpmath; assert str(mpmath.pi).startswith("3.14159")',
  cvxpy: 'import cvxpy as c; x = c.Variable(); c.Problem(c.Minimize((x - 1)**2)).solve(); assert abs(float(x.value) - 1) < 1e-3',
  xarray: 'import xarray as x; assert x.DataArray([1, 2]).sum().item() == 3',
  geopandas: 'import geopandas as g; from shapely.geometry import Point; assert len(g.GeoDataFrame(geometry=[Point(0, 0)])) == 1',
  shapely: 'from shapely.geometry import Point; assert Point(0, 0).buffer(1).area > 3',
  uncertainties: 'import uncertainties as u; u.ufloat(1, .1) * 2',
  patsy: 'import patsy, pandas as p; patsy.dmatrix("a", p.DataFrame({"a": [1, 2, 3]}))',
  fastparquet: 'import fastparquet, pandas as p; fastparquet.write("/tmp/x.parq", p.DataFrame({"a": [1, 2]})); assert fastparquet.ParquetFile("/tmp/x.parq").to_pandas().a.sum() == 3',
  coverage: 'import coverage; c = coverage.Coverage(data_file=None); c.start(); c.stop()',
  wordcloud: 'from wordcloud import WordCloud; assert "b" in WordCloud(width=50, height=50).generate("a b a c").words_',
  regex: 'import regex; assert regex.findall(r"\\p{L}+", "héllo wörld") == ["héllo", "wörld"]',
  sortedcontainers: 'from sortedcontainers import SortedList; assert list(SortedList([3, 1, 2])) == [1, 2, 3]',
  more_itertools: 'import more_itertools as m; assert list(m.chunked(range(5), 2)) == [[0, 1], [2, 3], [4]]',
  Crypto: 'from Crypto.Protocol.KDF import PBKDF2; from Crypto.Hash import SHA256; assert len(PBKDF2("pw", b"salt", 16, count=1000, hmac_hash_module=SHA256)) == 16',
  h5py: 'import h5py, numpy as n; f = h5py.File("/tmp/a.h5", "w"); f["x"] = n.arange(3); assert list(f["x"][:]) == [0, 1, 2]',
  dateutil: 'import dateutil.parser as d; assert d.parse("2020-01-02").day == 2',
  sqlite3: 'import sqlite3; assert sqlite3.connect(":memory:").execute("select 1").fetchone() == (1,)',
  hashlib: 'import hashlib; assert len(hashlib.sha256(b"a").hexdigest()) == 64; assert not hasattr(hashlib, "pbkdf2_hmac")',   // the note in domains.ts says these are missing; fails if a newer runtime adds them
  hmac: 'import hmac; assert hmac.compare_digest("a", "a")',
  secrets: 'import secrets; assert len(secrets.token_hex(8)) == 16',
  collections: 'import collections; assert collections.Counter("aab")["a"] == 2',
  heapq: 'import heapq; h = [3, 1, 2]; heapq.heapify(h); assert h[0] == 1',
  itertools: 'import itertools; assert len(list(itertools.permutations(range(3)))) == 6',
  functools: 'import functools\n@functools.lru_cache\ndef f(n): return n\nassert f(1) == 1',
  logging: 'import logging; logging.getLogger("x").info("ok")',
  unittest: 'import unittest\nclass T(unittest.TestCase):\n    def test(s): s.assertEqual(1, 1)\nassert unittest.TextTestRunner(verbosity=0).run(unittest.defaultTestLoader.loadTestsFromTestCase(T)).wasSuccessful()',
  doctest: 'import doctest; assert doctest.testmod().failed == 0',
}
// Behaviour claimed in 'partial' notes, checked directly so the note cannot go stale.
const PARTIAL_LIMITS = {
  requests: ['import requests\ntry:\n    requests.get("http://example.com", timeout=3)\nexcept BaseException: pass\nelse: raise SystemExit("network call unexpectedly succeeded")'],
  gensim: ['from gensim.models import Word2Vec as W\ntry:\n    W([["a", "b"]] * 5, vector_size=4, min_count=1, workers=1)\nexcept RuntimeError: pass\nelse: raise SystemExit("Word2Vec unexpectedly works")'],
  nltk: ['import nltk\ntry:\n    nltk.word_tokenize("Hi there")\nexcept LookupError: pass\nelse: raise SystemExit("word_tokenize unexpectedly works")'],
}

const modOf = p => p.import ?? p.name
const seen = new Map()   // module -> {status, names, notes}
for (const p of domain.packages) seen.set(modOf(p), { status: p.status, name: p.name })
let bad = 0
const results = []
for (const [mod, e] of seen) {
  let line, ok
  try {
    // the same loading step the app uses: resolve imports against the bundled distribution
    try { await py.loadPackagesFromImports(`import ${mod}`) } catch { /* a failed load shows up as a failed import */ }
    let err = ''
    try { py.runPython(`import importlib\nimportlib.import_module(${JSON.stringify(mod)})`) } catch (x) { err = String(x.message).trim().split('\n').pop() }
    if (e.status === 'unavailable') {
      ok = !!err && /ModuleNotFoundError|ImportError/.test(err); line = ok ? `import fails (${err.slice(0, 60)})` : `EXPECTED IMPORT FAILURE but ${err ? err : 'it imported'}`
    } else if (err) { ok = false; line = `IMPORT FAILED: ${err.slice(0, 100)}` }
    else {
      ok = true; line = 'imports'
      if (SMOKE[mod]) { try { await py.runPythonAsync(SMOKE[mod]); line += ', real call ok' } catch (x) { ok = false; line = `CALL FAILED: ${String(x.message).trim().split('\n').pop().slice(0, 100)}` } }
      else if (e.status === 'works') line += ' (no smoke call defined)'
      for (const c of PARTIAL_LIMITS[mod] ?? []) if (e.status === 'partial') { try { await py.runPythonAsync(c); line += ', limitation confirmed' } catch (x) { ok = false; line = `LIMITATION NOT AS DOCUMENTED: ${String(x.message).trim().split('\n').pop().slice(0, 100)}` } }
    }
  } catch (x) { ok = false; line = 'CRASH ' + String(x.message).slice(0, 100) }
  if (!ok) bad++
  results.push({ mod, status: e.status, ok, line })
  console.log(ok ? 'OK  ' : 'FAIL', e.status.padEnd(11), mod.padEnd(18), line)
}
console.log(`\n${results.length - bad}/${results.length} package claims verified${bad ? `; ${bad} MISMATCH` : ''}`)
process.exit(bad ? 1 : 0)
