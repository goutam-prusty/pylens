# PyLens tracer + static analyzer. Runs inside Pyodide (a Web Worker) and under plain CPython for tests.
#   analyze(code) -> JSON  flowchart graph (built from the AST) + "possible mistake" lint, or a syntax error
#   run(code, limit) -> JSON  runs the program with sys.settrace, streaming steps through _js_emit
import os, sys, json, io, ast, builtins, difflib, dis

# ---------------------------------------------------------------- helpers
_SRC = ['']  # source of the program being analysed, so labels keep the student's own quote style

def _u(n):
    try:
        seg = ast.get_source_segment(_SRC[0], n)
        return seg if seg else ast.unparse(n)
    except Exception:
        try: return ast.unparse(n)
        except Exception: return '?'

def safe_text(v, n=2000):
    """str(v) that cannot raise: a user's __str__, or a huge int, must not break the run."""
    try:
        s = str(v)
        return s if len(s) <= n else s[:n] + '…'
    except Exception:
        return '<message cannot be shown>'

MAX_DIGITS, MAX_DEPTH = 300, 20   # largest int shown in full; deepest object nesting recorded per variable

def clip(s, n=48):
    s = ' '.join(str(s).split())
    return s if len(s) <= n else s[:n - 1] + '…'

STR_M = {'upper','lower','strip','lstrip','rstrip','replace','title','capitalize','swapcase','center','ljust','rjust','zfill','format','join','split','startswith','endswith','find','count'}
LIST_M = {'append','extend','insert','remove','pop','sort','reverse','clear','copy','index'}
DICT_M = {'get','keys','values','items','update','setdefault','popitem'}
SET_M = {'add','discard','union','intersection','difference'}
INPLACE_NONE = {'sort','append','reverse','extend','insert','remove','clear'}
# (fewest, most) positional arguments of the built-in method, then the keywords it accepts. A call that does not fit
# cannot be that method: plt.title("x") is not str.title() and np.append(a, b) is not list.append().
STR_SIG = {'upper': (0, 0), 'lower': (0, 0), 'strip': (0, 1), 'lstrip': (0, 1), 'rstrip': (0, 1), 'replace': (2, 3, 'count'), 'title': (0, 0),
           'capitalize': (0, 0), 'swapcase': (0, 0), 'center': (1, 2), 'ljust': (1, 2), 'rjust': (1, 2), 'zfill': (1, 1)}
LIST_SIG = {'sort': (0, 0, 'key', 'reverse'), 'append': (1, 1), 'reverse': (0, 0), 'extend': (1, 1), 'insert': (2, 3, 'allow_duplicates'), 'remove': (1, 1), 'clear': (0, 0)}
OPS = {ast.Add:'Add {v} to {t}', ast.Sub:'Subtract {v} from {t}', ast.Mult:'Multiply {t} by {v}', ast.Div:'Divide {t} by {v}',
       ast.FloorDiv:'Divide {t} by {v}, rounded down', ast.Mod:'Set {t} to the remainder after dividing by {v}', ast.Pow:'Raise {t} to the power {v}'}
BARE = dict(feats=[], uses=[], ucalls=[], methods=[], targets=[])

def _own_exprs(st):
    out = []
    for f, v in ast.iter_fields(st):
        if f in ('body', 'orelse', 'finalbody', 'handlers', 'cases'): continue
        if isinstance(v, ast.AST): out.append(v)
        elif isinstance(v, list): out += [x for x in v if isinstance(x, ast.AST)]
    return out

def _feats(st):
    f, uses, calls, methods = set(), [], [], []
    for root in _own_exprs(st):
        for n in ast.walk(root):
            if isinstance(n, ast.BinOp): f.add('arith')
            elif isinstance(n, ast.Compare): f.add('compare')
            elif isinstance(n, ast.BoolOp) or (isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.Not)): f.add('bool')
            elif isinstance(n, ast.List): f.add('list')
            elif isinstance(n, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)): f.add('comp')
            elif isinstance(n, ast.Dict): f.add('dict')
            elif isinstance(n, ast.Tuple): f.add('tuple')
            elif isinstance(n, ast.Set): f.add('set')
            elif isinstance(n, ast.JoinedStr): f.add('fstring'); f.add('str')
            elif isinstance(n, ast.Constant) and isinstance(n.value, str): f.add('str')
            elif isinstance(n, ast.Subscript): f.add('index')
            elif isinstance(n, (ast.Yield, ast.YieldFrom)): f.add('yield')
            elif isinstance(n, ast.Call):
                f.add('call')
                if isinstance(n.func, ast.Name): calls.append(n.func.id)
                elif isinstance(n.func, ast.Attribute):
                    f.add('method'); calls.append(n.func.attr); methods.append(n.func.attr)
                    if n.func.attr in STR_M: f.add('strmethod')
                    if n.func.attr in LIST_M: f.add('listmethod')
                    if n.func.attr in DICT_M: f.add('dictmethod')
                    if n.func.attr in SET_M: f.add('setmethod')
            elif isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load): uses.append(n.id)
    return f, list(dict.fromkeys(uses)), calls, methods

def _has_call(st, name):
    return any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == name
               for r in _own_exprs(st) for n in ast.walk(r))

# ---------------------------------------------------------------- flowchart builder
class Builder:
    def __init__(self, tree, src):
        self.src = src.split('\n')
        self.nodes, self.edges, self.notes = [], [], []
        self.userfuncs = {n.name for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))}
        self.userclasses = {n.name for n in ast.walk(tree) if isinstance(n, ast.ClassDef)}
        self.generators = {n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)
                           and any(isinstance(x, (ast.Yield, ast.YieldFrom)) for x in _walk_no_funcs(n.body))}
        self.ctx, self.loops, self.loopstack = [], [], []
        self.scope, self.prefix, self.fn_end, self.in_class = 'main', '', None, False
        self.fentry, self.fend, self.classes, self.scopes = {}, {}, {}, []

    def add(self, kind, label, line, end=None, title=None, code=None, **kw):
        n = dict(id='n%d' % len(self.nodes), kind=kind, label=clip(label), title=clip(title or label, 64),
                 code=clip(code if code is not None else label, 140), line=line, end=end if end is not None else line,
                 scope=self.scope, br=[list(c) for c in self.ctx], loops=list(self.loops))
        for k, v in BARE.items(): n[k] = list(v)
        n.update(kw); self.nodes.append(n); return n['id']

    def edge(self, a, b, kind='next', label=None):
        eid = 'e%d' % len(self.edges)
        self.edges.append(dict(id=eid, source=a, target=b, kind=kind, label=label)); return eid

    def link(self, preds, to):
        for a, k, l in preds: self.edge(a, to, k, l)

    def block(self, stmts, preds):
        for st in stmts: preds = self.stmt(st, preds)
        return preds

    def stmt(self, st, preds):
        m = getattr(self, 'do_' + type(st).__name__, None)
        return m(st, preds) if m else self.simple(st, preds)

    # ---- simple statements
    def simple(self, st, preds):
        fs, uses, calls, methods = _feats(st)
        ucalls = [c for c in dict.fromkeys(calls) if c in self.userfuncs or c in self.userclasses]
        v0 = getattr(st, 'value', None)
        if isinstance(st, (ast.Assign, ast.AnnAssign, ast.Expr)) and isinstance(v0, ast.Call) and ucalls and all(c in self.generators for c in ucalls) \
           and (isinstance(v0.func, ast.Name) or isinstance(v0.func, ast.Attribute)) and (getattr(v0.func, 'id', None) or v0.func.attr) in self.generators:
            fs.add('gencall')   # `it = g()` creates a generator; `sum(g())`, `list(g())` and `yield from g()` run it on the spot
        extra = dict(feats=sorted(fs), uses=uses, ucalls=ucalls, methods=methods, targets=[])
        kind, label = 'stmt', _u(st)
        if isinstance(st, (ast.Assign, ast.AnnAssign, ast.AugAssign)):
            tg = st.targets if isinstance(st, ast.Assign) else [st.target]
            t = ', '.join(_u(x) for x in tg)
            extra['targets'] = [x.id for x in tg if isinstance(x, ast.Name)] + \
                [e.id for x in tg if isinstance(x, (ast.Tuple, ast.List)) for e in x.elts if isinstance(e, ast.Name)]
            v = _u(st.value) if st.value is not None else 'nothing'
            if isinstance(st, ast.AugAssign):
                label = OPS.get(type(st.op), 'Update {t} using ' + _u(st.op) + '= {v}').format(t=t, v=v)
                extra['op'] = type(st.op).__name__
            else:
                label = 'Set %s to %s' % (t, v)
            kind = 'assign'; extra['lhs'] = t; extra['rhs'] = v
            if st.value is not None and _has_call(st, 'input'):
                kind = 'input'
                c = next(n for r in _own_exprs(st) for n in ast.walk(r) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'input')
                pr = _u(c.args[0]) if c.args else "''"
                conv = ''
                if isinstance(st.value, ast.Call) and isinstance(st.value.func, ast.Name) and st.value.func.id in ('int', 'float'):
                    conv = st.value.func.id
                extra['prompt'] = pr; extra['conv'] = conv
                label = 'Ask %s%s, store in %s' % (pr, ', as a ' + ('whole number' if conv == 'int' else 'decimal number') if conv else '', t)
            elif ucalls: kind = 'call'
        elif isinstance(st, ast.Expr):
            v = st.value
            if isinstance(v, (ast.Yield, ast.YieldFrom)):
                if isinstance(v, ast.YieldFrom): label = 'Yield each value from ' + _u(v.value)
                else: label = 'Yield ' + (_u(v.value) if v.value is not None else 'None')
                if ucalls: kind = 'call'
            elif isinstance(v, ast.Call) and isinstance(v.func, ast.Name) and v.func.id == 'print' and not _has_call(st, 'input'):
                kind = 'output'; label = 'Print ' + (', '.join(_u(a) for a in v.args) or 'an empty line')
                extra['args'] = [_u(a) for a in v.args]
                if ucalls: extra['ucalls'] = ucalls
            elif _has_call(st, 'input'):
                kind = 'input'; label = 'Ask the user (input)'; extra['prompt'] = ''; extra['conv'] = ''
            elif ucalls: kind = 'call'; label = 'Call ' + _u(v)
            elif isinstance(v, ast.Constant) and isinstance(v.value, str): label = 'Note (documentation text)'
            elif isinstance(v, ast.Call) and isinstance(v.func, ast.Attribute) and v.func.attr == 'append' and len(v.args) == 1:
                label = 'Add %s to the end of %s' % (_u(v.args[0]), _u(v.func.value))
            else: label = 'Run ' + _u(v)
        elif isinstance(st, ast.Pass): label = 'Do nothing (pass)'
        elif isinstance(st, ast.Import): label = 'Import ' + ', '.join(a.name for a in st.names)
        elif isinstance(st, ast.ImportFrom): label = 'Import %s from %s' % (', '.join(a.name for a in st.names), st.module or '.')
        elif isinstance(st, ast.Delete): label = 'Delete ' + ', '.join(_u(x) for x in st.targets)
        elif isinstance(st, ast.Assert): label = 'Assert that ' + _u(st.test)
        elif isinstance(st, ast.Raise):
            kind = 'raise'; label = 'Raise ' + (_u(st.exc) if st.exc else 'the current error')
        elif not isinstance(st, (ast.Global, ast.Nonlocal)):
            self.notes.append('Line %d: "%s" is drawn as a plain step.' % (st.lineno, type(st).__name__))
        nid = self.add(kind, label, st.lineno, st.end_lineno, code=_u(st), **extra)
        self.link(preds, nid)
        return [] if kind == 'raise' else [(nid, 'next', None)]

    # ---- decisions and loops
    def do_If(self, st, preds):
        cond = _u(st.test); fs, uses, calls, methods = _feats(st)
        el = bool(getattr(st, '_elif', False))
        dec = self.add('if', cond + ' ?', st.lineno, st.test.end_lineno, title='Check ' + cond, code=('elif ' if el else 'if ') + cond,
                       cond=cond, feats=sorted(fs), uses=uses, methods=methods, isElif=el)
        self.link(preds, dec)
        self.ctx.append((dec, 'true')); tp = self.block(st.body, [(dec, 'true', 'True')]); self.ctx.pop()
        if st.orelse:
            o = st.orelse[0]
            if len(st.orelse) == 1 and isinstance(o, ast.If) and self.src[o.lineno - 1].lstrip().startswith('elif'): o._elif = True
            self.ctx.append((dec, 'false')); fp = self.block(st.orelse, [(dec, 'false', 'False')]); self.ctx.pop()
        else:
            fp = [(dec, 'false', 'False')]
        return tp + fp

    def do_While(self, st, preds):
        cond = _u(st.test); fs, uses, calls, methods = _feats(st)
        forever = isinstance(st.test, ast.Constant) and bool(st.test.value) is True
        hdr = self.add('while', 'repeat while True' if forever else cond + ' ?', st.lineno, st.test.end_lineno,
                       title='Loop while ' + cond, code='while ' + cond, cond=cond, feats=sorted(fs), uses=uses, methods=methods, forever=forever)
        self.link(preds, hdr)
        self.loops.append(hdr); self.loopstack.append((hdr, [])); self.ctx.append((hdr, 'true'))
        ex = self.block(st.body, [(hdr, 'true', 'True')])
        for a, k, l in ex: self.edge(a, hdr, 'back', 'repeat')
        self.ctx.pop(); self.loops.pop(); brk = self.loopstack.pop()[1]
        out = [] if forever else [(hdr, 'false', 'False')]
        if st.orelse and out: out = self.block(st.orelse, out)
        return out + brk

    def do_For(self, st, preds):
        tgt, it = _u(st.target), _u(st.iter); fs, uses, calls, methods = _feats(st)
        hdr = self.add('for', 'for %s in %s' % (tgt, it), st.lineno, st.iter.end_lineno, title='Loop: %s in %s' % (tgt, it), code='for %s in %s' % (tgt, it),
                       feats=sorted(fs), uses=uses, methods=methods, iter=it,
                       targets=[x.id for x in ast.walk(st.target) if isinstance(x, ast.Name)])
        self.link(preds, hdr)
        self.loops.append(hdr); self.loopstack.append((hdr, [])); self.ctx.append((hdr, 'true'))
        ex = self.block(st.body, [(hdr, 'loop', 'next item')])
        for a, k, l in ex: self.edge(a, hdr, 'back', 'repeat')
        self.ctx.pop(); self.loops.pop(); brk = self.loopstack.pop()[1]
        out = [(hdr, 'exit', 'done')]
        if st.orelse: out = self.block(st.orelse, out)
        return out + brk
    do_AsyncFor = do_For

    def do_Break(self, st, preds):
        n = self.add('break', 'Break out of the loop', st.lineno, code='break')
        self.link(preds, n)
        if self.loopstack: self.loopstack[-1][1].append((n, 'break', 'break'))
        return []

    def do_Continue(self, st, preds):
        n = self.add('continue', 'Skip to the next round', st.lineno, code='continue')
        self.link(preds, n)
        if self.loopstack: self.edge(n, self.loopstack[-1][0], 'back', 'continue')
        return []

    def do_Return(self, st, preds):
        fs, uses, calls, methods = _feats(st)
        ucalls = [c for c in dict.fromkeys(calls) if c in self.userfuncs or c in self.userclasses]
        v = _u(st.value) if st.value is not None else ''
        n = self.add('return', ('Return ' + v) if v else 'Return (nothing)', st.lineno, st.end_lineno, code=_u(st),
                     feats=sorted(fs), uses=uses, ucalls=ucalls, methods=methods)
        self.link(preds, n)
        if self.fn_end: self.edge(n, self.fn_end, 'return', None)
        return []

    # ---- functions and classes
    def _func(self, st, preds):
        name = st.name
        params = [a.arg for a in st.args.posonlyargs + st.args.args] + (['*' + st.args.vararg.arg] if st.args.vararg else []) + \
                 [a.arg for a in st.args.kwonlyargs] + (['**' + st.args.kwarg.arg] if st.args.kwarg else [])
        first = min([d.lineno for d in st.decorator_list] + [st.lineno])
        qual = self.prefix + name
        sig = '%s(%s)' % (name, ', '.join(params))
        hend = st.lineno if st.body[0].lineno == st.lineno else max(st.lineno, st.body[0].lineno - 1)
        d = self.add('def', ('Define method ' if self.in_class else 'Define function ') + sig, first, hend, code='def ' + sig, targets=[name], fname=qual)
        self.link(preds, d)
        saved = (self.scope, self.fn_end, self.loops, self.loopstack, self.ctx, self.prefix, self.in_class)
        self.scope, self.loops, self.loopstack, self.ctx, self.prefix, self.in_class = qual, [], [], [], qual + '.<locals>.', False
        s = self.add('funcstart', qual + '(' + ', '.join(params) + ')', None, st.lineno, title='Enter ' + sig, code='def ' + sig, params=params, fname=qual, targets=list(params))
        e = self.add('funcend', 'end of ' + name, None, st.end_lineno, title='Leave ' + name, code='end of ' + name, fname=qual)
        self.fn_end = e
        self.fentry[first] = s; self.fend[first] = e
        self.scopes.append(dict(name=qual, start=s, end=e, line=st.lineno, params=params))
        ex = self.block(st.body, [(s, 'next', None)])
        self.link([(a, 'next', None) for a, k, l in ex], e)
        self.scope, self.fn_end, self.loops, self.loopstack, self.ctx, self.prefix, self.in_class = saved
        return [(d, 'next', None)]

    def do_FunctionDef(self, st, preds): return self._func(st, preds)
    def do_AsyncFunctionDef(self, st, preds):
        self.notes.append('Line %d: async functions are drawn like normal functions; awaiting is not shown.' % st.lineno)
        return self._func(st, preds)

    def do_ClassDef(self, st, preds):
        first = min([d.lineno for d in st.decorator_list] + [st.lineno])
        hend = st.lineno if st.body[0].lineno == st.lineno else max(st.lineno, st.body[0].lineno - 1)
        cn = self.add('class', 'Define class ' + st.name, first, hend, code='class ' + st.name, targets=[st.name])
        self.classes[first] = st.name
        self.link(preds, cn)
        saved = (self.prefix, self.in_class); self.prefix = self.prefix + st.name + '.'; self.in_class = True
        out = self.block(st.body, [(cn, 'next', None)])
        self.prefix, self.in_class = saved
        return out

    # ---- try / with / match
    def do_Try(self, st, preds):
        tn = self.add('try', 'try', st.lineno, st.lineno, title='Try this block', code='try:')
        self.link(preds, tn)
        bx = self.block(st.body, [(tn, 'next', None)])
        hx = []
        for h in st.handlers:
            ty = _u(h.type) if h.type else 'any error'
            lab = 'except ' + ty + (' as ' + h.name if h.name else '')
            hn = self.add('except', lab, h.lineno, h.lineno, title='Handle ' + ty, code=lab + ':', targets=[h.name] if h.name else [])
            self.edge(tn, hn, 'exc', 'if error')
            hx += self.block(h.body, [(hn, 'next', None)])
        if st.orelse: bx = self.block(st.orelse, bx)
        allx = bx + hx
        if st.finalbody:
            fn = self.add('finally', 'finally (always runs)', None, st.finalbody[0].lineno - 1, title='Always run this block', code='finally:')
            self.link([(a, 'next', None) for a, k, l in allx] or [(tn, 'next', None)], fn)
            return self.block(st.finalbody, [(fn, 'next', None)])
        return allx
    do_TryStar = do_Try

    def do_With(self, st, preds):
        fs, uses, calls, methods = _feats(st)
        it = ', '.join(_u(i) for i in st.items)
        hend = st.lineno if st.body[0].lineno == st.lineno else max(st.lineno, st.body[0].lineno - 1)
        n = self.add('stmt', 'With ' + it, st.lineno, hend, code='with ' + it, feats=sorted(fs), uses=uses, methods=methods)
        self.link(preds, n)
        return self.block(st.body, [(n, 'next', None)])

    def do_Match(self, st, preds):
        subj = _u(st.subject)
        m = self.add('if', 'match ' + subj + ' ?', st.lineno, st.subject.end_lineno, title='Match ' + subj, code='match ' + subj, cond='match ' + subj)
        self.link(preds, m)
        out = []
        for i, c in enumerate(st.cases):
            self.ctx.append((m, 'case%d' % i))
            out += self.block(c.body, [(m, 'true', 'case ' + clip(_u(c.pattern), 16))])
            self.ctx.pop()
        return out + [(m, 'false', 'no case')]

def analyze_tree(tree, src):
    _SRC[0] = src
    b = Builder(tree, src)
    s = b.add('start', 'Start', None, title='Start of the program', code='start')
    ex = b.block(tree.body, [(s, 'next', None)])
    e = b.add('end', 'End', None, title='End of the program', code='end')
    b.link(ex or [(s, 'next', None)], e)
    lm = {}
    for n in b.nodes:
        if n['kind'] in ('start', 'end', 'funcstart', 'funcend', 'finally') or n['line'] is None: continue
        for ln in range(n['line'], n['end'] + 1): lm.setdefault(ln, n['id'])
    return dict(nodes=b.nodes, edges=b.edges, startId=s, endId=e, lineMap={str(k): v for k, v in lm.items()},
                fentry={str(k): v for k, v in b.fentry.items()}, fend={str(k): v for k, v in b.fend.items()},
                classes={str(k): v for k, v in b.classes.items()}, scopes=b.scopes, notes=sorted(set(b.notes)))

# ---------------------------------------------------------------- lint: possible logic mistakes (NOT errors Python raised)
SHADOW = {'list','dict','str','int','float','sum','max','min','len','input','print','type','id','set','tuple','range','sorted','map','filter','abs','round','bool','open'}

def _walk_no_funcs(nodes):
    stack = list(nodes)
    while stack:
        n = stack.pop()
        yield n
        for c in ast.iter_child_nodes(n):
            if not isinstance(c, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda, ast.ClassDef)): stack.append(c)

def _fits(call, sig):
    if any(k.arg is not None and k.arg not in sig[2:] for k in call.keywords): return False
    if any(isinstance(a, ast.Starred) for a in call.args) or any(k.arg is None for k in call.keywords): return True  # count unknown
    return sig[0] <= len(call.args) <= sig[1]

def _module_names(tree):
    """Names that only ever refer to an imported module ("np", "matplotlib.pyplot"), so their functions are not str/list methods."""
    mods = {a.asname or a.name for n in ast.walk(tree) if isinstance(n, ast.Import) for a in n.names}
    rebound = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)} | {n.arg for n in ast.walk(tree) if isinstance(n, ast.arg)}
    return {m for m in mods if m.split('.')[0] not in rebound}

def _dotted(node):
    parts = []
    while isinstance(node, ast.Attribute): parts.append(node.attr); node = node.value
    return '.'.join([node.id] + parts[::-1]) if isinstance(node, ast.Name) else None

def lint(tree):
    out = []
    modules = _module_names(tree)
    def builtin_method(call, table):
        a = call.func.attr
        return a in table and _fits(call, table[a]) and _dotted(call.func.value) not in modules
    # (_SRC is already set by analyze_tree for this program)
    def add(node, code, **data): out.append(dict(line=node.lineno, end=getattr(node, 'end_lineno', node.lineno), code=code, data=data))
    funcs = {n.name: n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))}
    def has_value_return(fn):
        return any((isinstance(n, ast.Return) and n.value is not None) or isinstance(n, (ast.Yield, ast.YieldFrom)) for n in _walk_no_funcs(fn.body))
    from_input, other = set(), set()
    for n in ast.walk(tree):
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name):
            v = n.value
            if isinstance(v, ast.Call) and isinstance(v.func, ast.Name) and v.func.id == 'input': from_input.add(n.targets[0].id)
            else: other.add(n.targets[0].id)
        elif isinstance(n, (ast.AugAssign, ast.AnnAssign)) and isinstance(n.target, ast.Name): other.add(n.target.id)
        elif isinstance(n, ast.For): other.update(x.id for x in ast.walk(n.target) if isinstance(x, ast.Name))
    from_input -= other
    for n in ast.walk(tree):
        if isinstance(n, ast.While) and isinstance(n.test, ast.Constant) and n.test.value is True:
            if not any(isinstance(x, (ast.Break, ast.Return, ast.Raise)) for x in _walk_no_funcs(n.body)) and \
               not any(isinstance(x, ast.Call) and _u(x.func) in ('exit', 'sys.exit', 'quit') for x in _walk_no_funcs(n.body)):
                add(n, 'while-true')
        if isinstance(n, ast.Expr) and isinstance(n.value, ast.Call) and isinstance(n.value.func, ast.Attribute):
            a = n.value.func.attr
            if builtin_method(n.value, STR_SIG) and a not in funcs:
                add(n, 'discarded-str', text=_u(n), attr=a)
        if isinstance(n, ast.Assign) and isinstance(n.value, ast.Call) and isinstance(n.value.func, ast.Attribute) and \
           builtin_method(n.value, LIST_SIG) and n.value.func.attr not in funcs:
            add(n, 'none-assigned', attr=n.value.func.attr, text=_u(n.value))
        if isinstance(n, ast.For) and isinstance(n.iter, ast.Name):
            for x in _walk_no_funcs(n.body):
                if isinstance(x, ast.Call) and isinstance(x.func, ast.Attribute) and isinstance(x.func.value, ast.Name) and \
                   x.func.value.id == n.iter.id and x.func.attr in ('remove', 'append', 'pop', 'insert', 'extend'):
                    add(x, 'mutate-iter', name=n.iter.id, attr=x.func.attr); break
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)):
            if any(isinstance(d, (ast.List, ast.Dict, ast.Set)) for d in n.args.defaults + [d for d in n.args.kw_defaults if d]):
                add(n, 'mutable-default', name=n.name)
        if isinstance(n, ast.Compare) and any(isinstance(o, (ast.Is, ast.IsNot)) for o in n.ops) and \
           any(isinstance(c, ast.Constant) and isinstance(c.value, (str, int, float)) and not isinstance(c.value, bool) for c in [n.left] + n.comparators):
            add(n, 'is-literal')
        if isinstance(n, ast.Compare) and len(n.ops) == 1 and isinstance(n.ops[0], (ast.Eq, ast.NotEq)):
            a, b = n.left, n.comparators[0]
            for x, y in ((a, b), (b, a)):
                if isinstance(x, ast.Name) and x.id in from_input and isinstance(y, ast.Constant) and isinstance(y.value, (int, float)) and not isinstance(y.value, bool):
                    add(n, 'input-eq-number', name=x.id, num=repr(y.value)); break
        if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Add) and isinstance(n.left, ast.Name) and isinstance(n.right, ast.Name) and \
           n.left.id in from_input and n.right.id in from_input:
            add(n, 'input-add', a=n.left.id, b=n.right.id)
        if isinstance(n, ast.Assign):
            for t in n.targets:
                if isinstance(t, ast.Name) and t.id in SHADOW: add(n, 'shadow-builtin', name=t.id)
        if isinstance(n, ast.For) and isinstance(n.iter, ast.Call) and isinstance(n.iter.func, ast.Name) and n.iter.func.id == 'range' and n.iter.args:
            last = n.iter.args[-1] if len(n.iter.args) <= 2 else n.iter.args[1]
            if isinstance(last, ast.BinOp) and isinstance(last.op, ast.Add) and isinstance(last.right, ast.Constant) and last.right.value == 1 and \
               isinstance(last.left, ast.Call) and isinstance(last.left.func, ast.Name) and last.left.func.id == 'len' and last.left.args:
                add(n, 'range-len-plus-one', name=_u(last.left.args[0]))
        calls = []
        if isinstance(n, ast.Assign): calls = [x for x in ast.walk(n.value) if isinstance(x, ast.Call)]
        elif isinstance(n, ast.Expr) and isinstance(n.value, ast.Call) and isinstance(n.value.func, ast.Name) and n.value.func.id == 'print':
            calls = [x for a in n.value.args for x in ast.walk(a) if isinstance(x, ast.Call)]
        for c in calls:
            if isinstance(c.func, ast.Name) and c.func.id in funcs and not has_value_return(funcs[c.func.id]):
                add(n, 'no-return', name=c.func.id); break
        for body in [getattr(n, f, None) for f in ('body', 'orelse', 'finalbody')]:
            if isinstance(body, list):
                for i, s in enumerate(body[:-1]):
                    if isinstance(s, (ast.Return, ast.Break, ast.Continue, ast.Raise)):
                        add(body[i + 1], 'unreachable', after=type(s).__name__.lower()); break
    seen, res = set(), []
    for d in out:
        k = (d['line'], d['code'])
        if k not in seen: seen.add(k); res.append(d)
    return sorted(res, key=lambda d: d['line'])

# ---------------------------------------------------------------- public: analyze
def syntax_info(e):
    return dict(kind='syntax', type=type(e).__name__, msg=str(e.msg), line=e.lineno, col=e.offset, endLine=getattr(e, 'end_lineno', None),
                endCol=getattr(e, 'end_offset', None), text=(e.text or '').rstrip('\n'))

def _other_err(e):
    return dict(kind='syntax', type=type(e).__name__, msg=str(e), line=1, col=None, text='')

def analyze(code):
    try: tree = ast.parse(code, '<user>')
    except SyntaxError as e: return json.dumps(dict(ok=False, error=syntax_info(e)))
    except Exception as e: return json.dumps(dict(ok=False, error=_other_err(e)))
    try: g = analyze_tree(tree, code)
    except RecursionError:
        return json.dumps(dict(ok=True, graph=None, lint=[], note='This program is too deeply nested to draw a flowchart.'))
    return json.dumps(dict(ok=True, graph=g, lint=lint(tree)))

# ---------------------------------------------------------------- runtime
class Stop(BaseException): pass

def imports_of(code):
    """Top-level module names the program imports (used by the worker to download packages)."""
    try: tree = ast.parse(code)
    except Exception: return json.dumps([])
    mods = []
    for n in ast.walk(tree):
        if isinstance(n, ast.Import): mods += [a.name.split('.')[0] for a in n.names]
        elif isinstance(n, ast.ImportFrom) and n.module and n.level == 0: mods.append(n.module.split('.')[0])
    return json.dumps(sorted(set(mods)))

def preimport(code):
    """Import the program's libraries BEFORE tracing starts: importing pandas/sklearn under sys.settrace is very slow."""
    import importlib, os, warnings
    os.environ['MPLBACKEND'] = 'agg'
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        for m in json.loads(imports_of(code)):
            if os.path.exists(m + '.py') or os.path.exists(m): continue   # the student's own module: it must run inside the traced program
            try:
                importlib.import_module(m)
                if m == 'matplotlib': importlib.import_module('matplotlib.pyplot')   # so `from matplotlib.pyplot import show` is bound to the patched show
            except BaseException: pass   # the real error is reported, with a line number, when the program runs
    return True

# Never cache bytecode for the student's files: an edit of the same length within the same second would otherwise import stale code.
sys.dont_write_bytecode = True
USER_DIR = os.environ.get('PYLENS_USER_DIR', '/home/pyodide/')

def purge_modules(names_json):
    """Forget the student's own modules so the next run imports their current text (the interpreter outlives a run)."""
    import importlib
    for n in json.loads(names_json):
        if n.endswith('.py'): sys.modules.pop(n[:-3], None)
    importlib.invalidate_caches()
    return True

def _where(e):
    """If the exception came from one of the student's other files, say which file, line and function."""
    tb, hit = e.__traceback__, None
    while tb:
        fn = tb.tb_frame.f_code.co_filename
        if fn != '<user>' and fn.endswith('.py') and fn.startswith(USER_DIR): hit = tb
        tb = tb.tb_next
    if hit is None and isinstance(e, SyntaxError) and e.filename and e.filename.startswith(USER_DIR):
        return dict(file=e.filename.rsplit('/', 1)[-1], fileLine=e.lineno, fileFunc='<module>')
    if hit is None: return {}
    return dict(file=hit.tb_frame.f_code.co_filename.rsplit('/', 1)[-1], fileLine=hit.tb_lineno, fileFunc=hit.tb_frame.f_code.co_name)

def check_solution(user, check, inputs_json='[]'):
    """Run the learner's program, then the exercise's assertions in the same namespace. Plain execution, no tracing."""
    inputs, out, ns = list(json.loads(inputs_json)), io.StringIO(), {'__name__': '__main__'}
    def fake_input(prompt=''):
        out.write(str(prompt)); v = str(inputs.pop(0)) if inputs else ''; out.write(v + '\n'); return v
    ns['__builtins__'] = dict(vars(builtins), input=fake_input)
    stage, so, se = 'run', sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    old = sys.getrecursionlimit(); sys.setrecursionlimit(400)
    try:
        exec(compile(user, '<user>', 'exec'), ns)
        stage = 'check'
        exec(compile(check, '<check>', 'exec'), ns)
        return json.dumps(dict(passed=True, out=out.getvalue()[:2000]))
    except SyntaxError as e:
        other = e.filename and e.filename != '<user>'   # a syntax error in one of the project's other files
        return json.dumps(dict(passed=False, stage='run', type=type(e).__name__, msg=safe_text(e.msg), line=None if other else e.lineno, out=out.getvalue()[:2000], **(dict(file=os.path.basename(e.filename), fileLine=e.lineno) if other else {})))
    except BaseException as e:
        line, tb = None, e.__traceback__
        while tb:
            if tb.tb_frame.f_code.co_filename == '<user>': line = tb.tb_lineno
            tb = tb.tb_next
        kind = 'assert' if isinstance(e, AssertionError) and stage == 'check' else 'error'
        return json.dumps(dict(passed=False, stage=stage, kind=kind, type=type(e).__name__, msg=safe_text(e) or ('a check failed' if kind == 'assert' else ''), line=line, out=out.getvalue()[:2000], **_where(e)))
    finally:
        sys.stdout, sys.stderr = so, se; sys.setrecursionlimit(old)

def describe_figure(fg):
    """A text alternative for a chart: what it is, titles, axes and how much is drawn. Never invents data values."""
    def kinds(ax):
        k = []
        n = len([l for l in ax.lines if len(l.get_xdata()) > 1]); n and k.append('%d line%s' % (n, '' if n == 1 else 's'))
        bars = [p for p in ax.patches if p.__class__.__name__ == 'Rectangle']; bars and k.append('%d bar%s' % (len(bars), '' if len(bars) == 1 else 's'))
        sc = [c for c in ax.collections if c.__class__.__name__ in ('PathCollection', 'PolyCollection', 'QuadMesh')]; sc and k.append('%d scatter or filled collection%s' % (len(sc), '' if len(sc) == 1 else 's'))
        ax.images and k.append('an image or heatmap')
        pie = [p for p in ax.patches if p.__class__.__name__ == 'Wedge']; pie and k.append('a pie with %d slices' % len(pie))
        return ' and '.join(k) or 'no plotted data'
    axes = [a for a in fg.axes if a.get_visible()]
    parts = ['Chart.' if len(axes) <= 1 else 'Figure with %d charts.' % len(axes)]
    if fg._suptitle is not None and fg._suptitle.get_text(): parts.append('Overall title: %s.' % fg._suptitle.get_text())
    for i, a in enumerate(axes):
        d = ['Chart %d of %d:' % (i + 1, len(axes))] if len(axes) > 1 else []
        d.append('titled "%s",' % a.get_title() if a.get_title() else 'untitled,')
        d.append(kinds(a) + '.')
        xl, yl = a.get_xlabel(), a.get_ylabel()
        if xl: d.append('Horizontal axis: %s.' % xl)
        if yl: d.append('Vertical axis: %s.' % yl)
        try:
            if a.get_legend() is not None: d.append('Legend: %s.' % ', '.join(t.get_text() for t in a.get_legend().get_texts()))
        except Exception: pass
        parts.append(' '.join(d))
    return ' '.join(parts)

CO_GENERATOR = 0x20

def _suspended_at_yield(frame):
    """True when a generator frame is pausing at, or resuming from, a yield rather than starting or finishing.
    CPython 3.12 (Pyodide) leaves f_lasti on YIELD_VALUE; 3.13 leaves it on the RESUME after it (argument 0 = function start)."""
    c, i = frame.f_code.co_code, frame.f_lasti
    op = dis.opname[c[i]]
    return op == 'YIELD_VALUE' or (op == 'RESUME' and c[i + 1] & 3 != 0)

def _returning(frame):
    """True when a frame is leaving through a return statement. A frame that an exception is leaving (for example
    through a `finally` block, whose line events look like normal execution) is not."""
    return dis.opname[frame.f_code.co_code[frame.f_lasti]].startswith('RETURN')

def _success_exit(e):
    """sys.exit(), sys.exit(0) and sys.exit(None) end a program successfully; any other argument is a failure."""
    c = getattr(e, 'code', 1)
    return c is None or (isinstance(c, int) and int(c) == 0)

def run(code, limit=3000, depth_limit=200):
    emit = globals().get('_js_emit')
    steps, sent = [], [0]
    out, outlen, names, keep, busy = [], [0], {}, [], [False]
    ins, fids, unwinding, seen_exc, closing = [], {}, set(), {}, set()
    counter, stopped = [0], [False]
    run_key, evcount = [None, 0], [0]
    try:
        tree = ast.parse(code, '<user>'); co = compile(tree, '<user>', 'exec')
    except SyntaxError as e:
        return json.dumps(dict(out='', error=syntax_info(e), ins=[], total=0))
    except Exception as e:
        return json.dumps(dict(out='', error=_other_err(e), ins=[], total=0))
    g = analyze_tree(tree, code)
    lmap = {int(k): v for k, v in g['lineMap'].items()}
    fentry = {int(k): v for k, v in g['fentry'].items()}
    fend = {int(k): v for k, v in g['fend'].items()}
    classes = {int(k): v for k, v in g['classes'].items()}

    class W(io.TextIOBase):
        def write(self, s):
            out.append(s); outlen[0] += len(s); return len(s)
        def flush(self): pass

    def flush():
        if emit and sent[0] < len(steps):
            emit(json.dumps(steps[sent[0]:])); sent[0] = len(steps)

    def num(o):
        i = id(o)
        if i not in names:
            names[i] = len(names) + 1; keep.append(o)
        return names[i]

    def short(v, n):
        s = repr(v); return s if len(s) <= n else s[:n] + '…'

    MUT = (list, dict, set, bytearray)
    def cell(x):
        try:
            if x is None or (isinstance(x, float) and x != x): return '—'
            if isinstance(x, float): return ('%.4g' % x)
            return short(x.item() if hasattr(x, 'item') and not isinstance(x, (list, tuple)) else x, 24) if not isinstance(x, str) else x[:24]
        except Exception: return '?'
    def sci(v):
        np, pd = sys.modules.get('numpy'), sys.modules.get('pandas')
        try:
            if pd is not None and isinstance(v, pd.DataFrame):
                r, c = v.shape; h = v.head(12); cols = list(v.columns)[:12]
                return {'k': 'dataframe', 'shape': [r, c], 'cols': [str(x) for x in cols], 'dtypes': [str(v.dtypes[x]) for x in cols],
                        'index': [cell(i) for i in h.index], 'rows': [[cell(x) for x in row] for row in h[cols].itertuples(index=False, name=None)],
                        'na': [int(v[x].isna().sum()) for x in cols], 'mut': True, 'moreCols': max(0, c - 12)}
            if pd is not None and isinstance(v, pd.Series):
                h = v.head(12)
                return {'k': 'series', 'name': str(v.name), 'dtype': str(v.dtype), 'len': len(v), 'index': [cell(i) for i in h.index], 'vals': [cell(x) for x in h], 'mut': True}
            if np is not None and isinstance(v, np.ndarray):
                d = None
                if v.ndim == 1: d = [[cell(x) for x in v[:16]]]
                elif v.ndim == 2: d = [[cell(x) for x in row[:12]] for row in v[:10]]
                return {'k': 'ndarray', 'shape': list(v.shape), 'dtype': str(v.dtype), 'data': d, 'mut': True}
        except Exception: pass
        return None
    def enc(v, heap, depth=0):
        """Picture of a value for the viewer. Never raises: showing a value must not change what the program does."""
        try: return enc_value(v, heap, depth)
        except Exception:
            name = type(v).__name__
            if issubclass(type(v), (int, float, complex, str)): return ['p', name, '<value cannot be shown>']
            n = num(v); heap[n] = {'k': 'object', 'name': name, 'mut': False}
            return ['r', n]
    def enc_value(v, heap, depth):
        if isinstance(v, int) and int.bit_length(v) * 0.30103 > MAX_DIGITS:   # repr() raises above 4300 digits
            sign = 'negative int' if int.__lt__(v, 0) else 'int'
            return ['p', type(v).__name__, '<%s with about %d digits>' % (sign, int(int.bit_length(v) * 0.30103) + 1)]
        if v is None or isinstance(v, (bool, int, float, complex)): return ['p', type(v).__name__, repr(v)]
        if isinstance(v, str): return ['p', 'str', short(v if len(v) <= 80 else v[:80], 80)]
        np = sys.modules.get('numpy')
        if np is not None and isinstance(v, np.generic):
            try: return ['p', type(v).__name__, repr(v.item())]
            except Exception: pass
        n = num(v)
        if n in heap: return ['r', n]
        if depth >= MAX_DEPTH: return ['p', type(v).__name__, '…']   # not recorded, so a shallower path can still expand it
        heap[n] = None; t = type(v).__name__
        def sub(x): return enc(x, heap, depth + 1)
        so = sci(v)
        if so is not None:
            heap[n] = so; return ['r', n]
        if isinstance(v, (list, tuple, set, frozenset)):
            q = list(v); o = {'k': t, 'items': [sub(x) for x in q[:40]], 'more': max(0, len(q) - 40), 'mut': isinstance(v, MUT)}
        elif isinstance(v, dict):
            q = list(v.items()); o = {'k': 'dict', 'items': [[sub(a), sub(b)] for a, b in q[:40]], 'more': max(0, len(q) - 40), 'mut': True}
        elif isinstance(v, type): o = {'k': 'class', 'name': v.__name__, 'mut': False}
        elif type(v).__name__ == 'module': o = {'k': 'module', 'name': getattr(v, '__name__', '?'), 'mut': False}
        elif type(v).__name__ in ('function', 'builtin_function_or_method', 'method'):
            o = {'k': 'function', 'name': getattr(v, '__name__', '?'), 'mut': False}
        elif hasattr(v, '__dict__'): o = {'k': 'instance', 'cls': t, 'attrs': [[a, sub(b)] for a, b in list(vars(v).items())[:40]], 'mut': True}
        else: o = {'k': 'object', 'name': t, 'mut': False}
        heap[n] = o; return ['r', n]

    def kind_of(frame):
        c = frame.f_code
        if c.co_name == '<module>': return 'module'
        if c.co_firstlineno in fentry: return 'func'
        if c.co_firstlineno in classes: return 'class'
        return 'other'

    def snap(event, frame, arg, node):
        busy[0] = True
        old_limit = sys.getrecursionlimit()
        try:
            sys.setrecursionlimit(old_limit + 100)   # headroom for enc() when the program is already deep in recursion
            heap, chain, f = {}, [], frame
            while f is not None:
                if f.f_code.co_filename == '<user>': chain.append(f)
                f = f.f_back
            chain.reverse(); stack = []
            for f in chain:
                k = kind_of(f)
                src = f.f_globals if k == 'module' else f.f_locals
                d = {a: enc(v, heap) for a, v in list(src.items()) if not (isinstance(a, str) and a.startswith('__'))}
                fr = {'name': 'Global' if k == 'module' else f.f_code.co_name, 'mod': k == 'module', 'line': f.f_lineno, 'vars': d, 'fid': fids.get(id(f), 0)}
                if k == 'class': fr['cls'] = True
                stack.append(fr)
            s = {'event': event, 'line': frame.f_lineno, 'node': node, 'stack': stack, 'heap': heap, 'out': outlen[0]}
            if event in ('return', 'yield'): s['ret'] = enc(arg, heap)
            if frame.f_code.co_flags & CO_GENERATOR and event in ('call', 'resume', 'yield', 'return') and kind_of(frame) == 'func':
                s['gen'] = True
                if event == 'return' and id(frame) in closing: s['closed'] = True
            if event == 'exception': s['exc'] = arg[0].__name__ + ': ' + safe_text(arg[1]); s['excType'] = arg[0].__name__
            return s
        finally:
            sys.setrecursionlimit(old_limit)
            busy[0] = False

    def push(ev, frame, arg, node):
        if stopped[0] or len(steps) >= limit:
            stopped[0] = True; raise Stop()
        if 'matplotlib.pyplot' in sys.modules: patch_plt()
        steps.append(snap(ev, frame, arg, node))
        if len(steps) - sent[0] >= 40 and ev != 'resume': flush()

    def tracer(frame, event, arg):
        if busy[0] or frame.f_code.co_filename != '<user>': return None
        if stopped[0]: raise Stop()
        fid = id(frame)
        gen = frame.f_code.co_flags & CO_GENERATOR
        if event == 'call':
            k = kind_of(frame)
            if gen and fid in fids and _suspended_at_yield(frame):   # the same frame continuing, not a new call
                if k == 'func': push('resume', frame, None, lmap.get(frame.f_lineno))
                return tracer
            counter[0] += 1; fids[fid] = counter[0]; closing.discard(fid)
            if k == 'module': push('start', frame, None, g['startId'])
            elif k == 'func': push('call', frame, None, fentry[frame.f_code.co_firstlineno])
            return tracer
        if event == 'line':
            unwinding.discard(fid)
            key = (fid, frame.f_lineno)
            if key == run_key[0]: run_key[1] += 1
            else: run_key[0], run_key[1] = key, 1
            if run_key[1] > 3:           # one-line loops/comprehensions: keep the first 3 rounds, collapse the rest
                evcount[0] += 1
                if evcount[0] > 400000: stopped[0] = True; raise Stop()
                return tracer
            push('line', frame, arg, lmap.get(frame.f_lineno))
        elif event == 'exception':
            if gen and arg[0] is GeneratorExit: closing.add(fid)
            if gen and steps and steps[-1]['event'] == 'resume' and len(steps) > sent[0] and steps[-1]['stack'][-1]['fid'] == fids.get(fid) \
                    and (arg[0] is GeneratorExit or _suspended_at_yield(frame)):   # injected at the yield, not raised by code after it
                steps[-1]['via'] = 'close' if arg[0] is GeneratorExit else 'throw'      # not "another value was asked for"
            if arg[0] in (StopIteration, GeneratorExit, StopAsyncIteration): return tracer
            unwinding.add(fid)
            if id(arg[1]) not in seen_exc:
                seen_exc[id(arg[1])] = arg[1]  # keep alive so ids are never reused
                ok_exit = issubclass(arg[0], SystemExit) and _success_exit(arg[1])
                push('exit' if ok_exit else 'exception', frame, arg, lmap.get(frame.f_lineno))
        elif event == 'return':
            k = kind_of(frame)
            if fid in unwinding: unwinding.discard(fid)
            elif gen and fid not in closing and not _suspended_at_yield(frame) and not _returning(frame):
                pass                                                 # an exception is still leaving the generator (e.g. through `finally`)
            elif gen and fid not in closing and _suspended_at_yield(frame):
                if k == 'func': push('yield', frame, arg, lmap.get(frame.f_lineno))
                return tracer                                        # paused, not finished: keep its identity
            elif k == 'module': push('return', frame, arg, g['endId'])
            elif k == 'func':
                push('return', frame, arg, fend[frame.f_code.co_firstlineno])
            fids.pop(fid, None); closing.discard(fid)
        return tracer

    def fake_input(prompt=''):
        flush()
        sys.stdout.write(str(prompt))
        ln = sys._getframe(1).f_lineno
        v = str(_js_input(str(prompt), ln, ''.join(out)))
        start = outlen[0]
        sys.stdout.write(v + '\n'); ins.append([start, outlen[0]])
        return v

    figs = []
    def drawn(fg):
        return any((fg.images, fg.texts, fg.lines, fg.patches, fg.artists)) or any(a.has_data() or a.texts or a.tables for a in fg.axes)
    def grab(label):
        """Picture the open figures. A figure's `step` is the first one at which its drawing is complete: the step after
        plt.show(), or the last step for figures the program never showed."""
        plt = sys.modules.get('matplotlib.pyplot')
        if plt is None or len(figs) >= 12: return
        import base64
        for num_ in list(plt.get_fignums()):
            fg = plt.figure(num_)
            try:
                if label == 'end' and not drawn(fg): continue
                b = io.BytesIO(); fg.savefig(b, format='png', dpi=80, bbox_inches='tight')
                ttl = next((a.get_title() for a in fg.axes if a.get_title()), '')
                try: alt = describe_figure(fg)
                except Exception: alt = ''
                f = dict(step=len(steps) if label == 'show' else max(0, len(steps) - 1), png=base64.b64encode(b.getvalue()).decode(), title=ttl, alt=alt, via=label)
                figs.append(f)
                if emit_fig: emit_fig(json.dumps(f))
            except Exception: pass
            finally: plt.close(fg)
    emit_fig = globals().get('_js_emit_fig')
    def close_figures():
        plt = sys.modules.get('matplotlib.pyplot')
        if plt is not None:
            try: plt.close('all')
            except Exception: pass
    def patch_plt():
        # pyplot outlives a run (the worker keeps modules), so show() must look up the CURRENT run's grab
        plt = sys.modules.get('matplotlib.pyplot')
        if plt is None: return
        plt._pylens_grab = grab
        if not getattr(plt, '_pylens', False):
            plt.show = lambda *a, **k: plt._pylens_grab('show'); plt._pylens = True
    close_figures(); patch_plt()
    import os, warnings; os.environ['MPLBACKEND'] = 'agg'
    warnings.simplefilter('ignore', DeprecationWarning); warnings.simplefilter('ignore', FutureWarning)
    gl = {'__name__': '__main__', '__builtins__': dict(vars(builtins), input=fake_input)}
    so, se = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = W(); err, exited = None, False
    old_rec = sys.getrecursionlimit()
    sys.setrecursionlimit(depth_limit + 60)
    sys.settrace(tracer)
    try:
        exec(co, gl)
    except Stop:
        err = dict(kind='limit', type='StepLimit', msg='Stopped after %d steps (possible infinite loop).' % limit, line=None)
    except BaseException as e:
        if isinstance(e, SystemExit) and _success_exit(e): exited = True
        else:
            tb, chain, last = e.__traceback__, [], None
            while tb:
                if tb.tb_frame.f_code.co_filename == '<user>':
                    chain.append(dict(func=tb.tb_frame.f_code.co_name, line=tb.tb_lineno)); last = tb
                tb = tb.tb_next
            err = dict(kind='runtime', type=type(e).__name__, msg=safe_text(e), line=chain[-1]['line'] if chain else None, chain=chain)
            err.update(_where(e))
            try:
                if last is not None:
                    fr = last.tb_frame; scope = dict(vars(builtins)); scope.update(fr.f_globals); scope.update(fr.f_locals)
                    if isinstance(e, NameError) and getattr(e, 'name', None):
                        err['name'] = e.name; err['near'] = difflib.get_close_matches(e.name, [k for k in scope if not k.startswith('__')], 3, 0.6)
                    elif isinstance(e, AttributeError) and getattr(e, 'name', None):
                        o = getattr(e, 'obj', None); err['attr'] = e.name; err['otype'] = type(o).__name__
                        err['near'] = difflib.get_close_matches(e.name, [a for a in dir(o) if not a.startswith('_')], 3, 0.6)
                    elif isinstance(e, KeyError) and e.args: err['key'] = safe_text(repr(e.args[0]))
                    elif isinstance(e, ImportError):
                        err['module'] = getattr(e, 'name', None) or ''
                        err['near'] = difflib.get_close_matches(err['module'], sorted(getattr(sys, 'stdlib_module_names', [])), 3, 0.7)
            except Exception: pass
    finally:
        sys.settrace(None); sys.setrecursionlimit(old_rec); sys.stdout, sys.stderr = so, se
    try:
        if err is None: grab('end')        # a program that failed never reached the end of its drawing
    except Exception: pass
    close_figures()
    flush()
    return json.dumps(dict(out=''.join(out), error=err, ins=ins, total=len(steps), figs=len(figs), exited=exited))
