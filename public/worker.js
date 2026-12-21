// Pyodide worker. Everything (source code, datasets, results) stays in the browser.
// input() blocks here via Atomics.wait on a SharedArrayBuffer, so the Python stack is preserved while the UI shows live state.
importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");
let ready = null;
let mounted = [];   // data files this page has put into Python's file system
const post = (o) => postMessage(o);
function boot() {
  if (!ready) {
    post({ type: "status", msg: "Loading Python runtime (first run only)…" });
    ready = (async () => {
      const p = await loadPyodide();
      p.runPython(await (await fetch("/tracer.py?v=11")).text());
      return p;
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}
onmessage = async (e) => {
  const m = e.data;
  try {
    const py = await boot();
    if (m.cmd === "warm") { post({ type: "ready" }); return; }
    if (m.cmd === "files") {
      // The list is the complete set: anything mounted earlier and no longer listed (removed by the user) is deleted.
      const keep = new Set(m.files.map((f) => f.name));
      for (const name of mounted) if (!keep.has(name)) { try { py.FS.unlink("/home/pyodide/" + name); } catch (_) { /* the program already removed it */ } }
      const before = mounted; mounted = [...keep];
      for (const f of m.files) py.FS.writeFile("/home/pyodide/" + f.name, f.text);
      // The interpreter outlives a run, so the student's own modules are forgotten here and imported afresh from the new text.
      py.globals.set("_USER_MODS", JSON.stringify([...new Set([...keep, ...before])].filter((n) => n.endsWith(".py"))));
      py.runPython("purge_modules(_USER_MODS)");
      post({ type: "files", rid: m.rid }); return;
    }
    if (m.cmd === "analyze") { py.globals.set("USER_CODE", m.code); post({ type: "analysis", rid: m.rid, result: py.runPython("analyze(USER_CODE)") }); return; }
    if (m.cmd === "check") {
      const mods = JSON.parse((py.globals.set("USER_CODE", m.code + "\n" + m.check), py.runPython("imports_of(USER_CODE)")));
      if (mods.length) { post({ type: "status", msg: "Loading Python packages (" + mods.join(", ") + ")…" }); await py.loadPackagesFromImports(m.code + "\n" + m.check, { messageCallback: () => {}, errorCallback: () => {} }); py.runPython("preimport(USER_CODE)"); }
      post({ type: "started" }); py.globals.set("CHK_USER", m.code); py.globals.set("CHK_CHECK", m.check); py.globals.set("CHK_INPUTS", JSON.stringify(m.inputs || []));
      post({ type: "checked", rid: m.rid, result: py.runPython("check_solution(CHK_USER, CHK_CHECK, CHK_INPUTS)") }); return;
    }
    if (m.cmd === "run") {
      py.globals.set("USER_CODE", m.code);
      const mods = JSON.parse(py.runPython("imports_of(USER_CODE)"));
      if (mods.length) {
        post({ type: "status", msg: "Loading Python packages (" + mods.join(", ") + ")…" });
        await py.loadPackagesFromImports(m.code, { messageCallback: (s) => post({ type: "status", msg: s }), errorCallback: () => {} });
        py.runPython("preimport(USER_CODE)");
      }
      const sab = m.sab;
      py.globals.set("_js_input", function (prompt, line, out) {
        if (!sab) throw new Error("input() needs cross-origin isolation (SharedArrayBuffer): serve with COOP/COEP headers");
        const f = new Int32Array(sab); Atomics.store(f, 0, 0);
        post({ type: "input", prompt: prompt, line: line, out: out });
        Atomics.wait(f, 0, 0);
        return new TextDecoder().decode(new Uint8Array(sab, 8, f[1]).slice());
      });
      py.globals.set("_js_emit", (s) => post({ type: "steps", steps: s }));
      py.globals.set("_js_emit_fig", (s) => post({ type: "figure", fig: s }));
      post({ type: "started" });
      post({ type: "done", result: py.runPython("run(USER_CODE, 3000)") });
    }
  } catch (err) { post({ type: "fail", rid: m.rid, msg: String(err) }); }
};
