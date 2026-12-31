/* Agent Vahagn local model loader (Arin 2026-12-31).
   Local components are selectable but NOTHING downloads before the
   visitor explicitly consents in the navy/gold dialog showing the
   exact repo, dtype, device route and real download size. One local
   component at a time; Cancel/Unload terminate the worker; Delete
   cached model clears its browser-cache entries. Cloud stays default. */
(function () {
  "use strict";
  var CATALOG = {
    "smollm2-135m": { name: "SmolLM2-135M", kind: "chat", role: "Fast chat",
      repo: "onnx-community/SmolLM2-135M-Instruct-ONNX", mbWebgpu: 121, mbWasm: 140 },
    "smollm2-360m": { name: "SmolLM2-360M", kind: "chat", role: "Chat",
      repo: "onnx-community/SmolLM2-360M-Instruct-ONNX", mbWebgpu: 276, mbWasm: 367 },
    "qwen25-coder-05b": { name: "Qwen2.5-Coder-0.5B", kind: "code", role: "Code / math",
      repo: "onnx-community/Qwen2.5-Coder-0.5B-Instruct", mbWebgpu: 570, mbWasm: 655 },
    "whisper-tiny": { name: "Whisper tiny", kind: "whisper", role: "Dictation",
      repo: "onnx-community/whisper-tiny", mbWebgpu: 44, mbWasm: 44 },
    "kokoro": { name: "Kokoro", kind: "kokoro", role: "Voice talk-back",
      repo: "onnx-community/Kokoro-82M-v1.0-ONNX", mbWebgpu: 92, mbWasm: 92 }
  };
  var worker = null, loadedId = null, loadingId = null, pending = {}, seq = 0;
  var statusFn = function () {};
  var TAB_BG = "linear-gradient(180deg,#1c2f63 0%,#101f49 50%,#0a1433 100%)";

  function capability() {
    var hasGpu = !!(navigator.gpu && navigator.gpu.requestAdapter);
    return {
      webgpu: hasGpu, wasm: typeof WebAssembly !== "undefined",
      worker: typeof Worker !== "undefined",
      cache: typeof caches !== "undefined",
      memory: navigator.deviceMemory || null
    };
  }
  function routeFor(cap) {
    if (cap.webgpu) return { device: "webgpu", dtype: "q4f16" };
    if (cap.wasm) return { device: "wasm", dtype: "q8" };
    return null;
  }

  /* Themed navy/gold dialog — same colors as the top tabs, no white. */
  function dialog(html) {
    closeDialog();
    var wrap = document.createElement("div");
    wrap.id = "av-local-dialog";
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.style.cssText = "position:fixed;inset:0;z-index:2147483005;display:flex;align-items:center;justify-content:center;background:rgba(4,8,24,.72);padding:16px;box-sizing:border-box";
    var box = document.createElement("div");
    box.style.cssText = "max-width:460px;width:100%;max-height:88dvh;overflow-y:auto;scrollbar-width:none;border:2px solid rgba(232,185,62,.95);border-radius:20px;background:" + TAB_BG +
      ";color:#eaf0ff;font:14px/1.5 system-ui;padding:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 22px rgba(47,216,232,.35),0 24px 60px rgba(0,0,0,.65);box-sizing:border-box";
    box.innerHTML = html;
    wrap.appendChild(box); document.body.appendChild(wrap);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) closeDialog(); });
    return box;
  }
  function closeDialog() {
    var d = document.getElementById("av-local-dialog");
    if (d) d.remove();
  }
  function btn(id, label, primary) {
    return "<button type='button' id='" + id + "' style='border:2px solid rgba(232,185,62,.95);border-radius:999px;padding:9px 16px;font-weight:800;cursor:pointer;background:" +
      (primary ? "linear-gradient(90deg,#f0b93e,#a8d8a8 55%,#2fd8e8);color:#0a1433" : TAB_BG + ";color:#ffd97a") + "'>" + label + "</button>";
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function ensureWorker() {
    if (worker) return worker;
    worker = new Worker("local-model-worker.js", { type: "module" });
    worker.onmessage = function (e) {
      var m = e.data || {};
      if (m.type === "progress") {
        var bar = document.getElementById("av-local-bar");
        var txt = document.getElementById("av-local-progress-text");
        if (bar) bar.style.width = m.percent + "%";
        if (txt) txt.textContent = "Downloading " + m.file + " — " + m.percent + "% (" +
          Math.round(m.loaded / 1048576) + " / " + Math.round(m.total / 1048576) + " MB)";
        statusFn("Loading local model… " + m.percent + "%");
        return;
      }
      var p = pending[m.id];
      if (m.type === "loaded") {
        loadedId = m.id; loadingId = null;
        statusFn(CATALOG[m.id].name + " loaded locally (" + m.device + ", " + m.dtype + ").");
        closeDialog();
        if (p) { delete pending[m.id]; p.resolve(m); }
        return;
      }
      if (m.type === "error") {
        if (m.forType === "load") { loadingId = null; showError(m.message); }
        if (p) { delete pending[m.id]; p.reject(new Error(m.message)); }
        return;
      }
      if (p) { delete pending[m.id]; p.resolve(m); }
    };
    worker.onerror = function (e) {
      var msg = "Local model worker failed: " + (e.message || "unknown error") +
        ". Your browser may block WebGPU/WASM workers or the runtime CDN.";
      loadingId = null; showError(msg);
      Object.keys(pending).forEach(function (k) { pending[k].reject(new Error(msg)); delete pending[k]; });
    };
    return worker;
  }
  function call(msg, transfer) {
    return new Promise(function (resolve, reject) {
      msg.id = msg.id || ("req" + (++seq));
      pending[msg.id] = { resolve: resolve, reject: reject };
      ensureWorker().postMessage(msg, transfer || []);
    });
  }
  function showError(message) {
    var box = dialog("<h3 style='margin:0 0 8px;color:#ffd97a'>Local model could not load</h3>" +
      "<p>" + esc(message) + "</p><p>Cloud models still work — nothing was faked and no partial model is marked loaded.</p>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" + btn("av-local-ok", "OK", true) + "</div>");
    box.querySelector("#av-local-ok").addEventListener("click", closeDialog);
    statusFn("Local model failed: " + message);
  }

  /* Consent first. Resolves true only after a real load; false on cancel. */
  function select(id) {
    var item = CATALOG[id];
    if (!item) return Promise.resolve(false);
    if (loadedId === id) { statusFn(item.name + " is already loaded locally."); return Promise.resolve(true); }
    var cap = capability(), route = routeFor(cap);
    if (!cap.worker || !route) {
      showError("This browser has no Web Worker + " + (cap.wasm ? "" : "WebAssembly ") +
        "support for local models. Use a current Brave/Chrome/Edge, or keep using Agent Vahagn Cloud.");
      return Promise.resolve(false);
    }
    var mb = route.device === "webgpu" ? item.mbWebgpu : item.mbWasm;
    var dtype = item.kind === "kokoro" ? "q8" : item.kind === "whisper" ? "int8" : route.dtype;
    var box = dialog(
      "<h3 style='margin:0 0 8px;color:#ffd97a'>Load " + esc(item.name) + " locally?</h3>" +
      "<p><strong>Purpose:</strong> " + esc(item.role) + " on this device" +
      (item.kind === "whisper" ? " (dictation only — chat stays on your selected chat model)" :
       item.kind === "kokoro" ? " (talk-back only — chat stays on your selected chat model)" : "") + ".</p>" +
      "<p><strong>Download:</strong> about <strong>" + mb + " MB</strong> from Hugging Face<br>" +
      "<code style='color:#2fd8e8;word-break:break-all'>" + esc(item.repo) + "</code><br>" +
      "<strong>Route:</strong> " + route.device.toUpperCase() + ", dtype " + dtype +
      (cap.memory ? " · device memory ~" + cap.memory + " GB" : "") + "</p>" +
      "<p>⚠ The model will be stored in this browser's cache on this device until you delete it. " +
      "Nothing downloads unless you press Download and load. One local component at a time" +
      (loadedId ? " — loading this unloads " + esc(CATALOG[loadedId].name) : "") + ".</p>" +
      "<div id='av-local-progress' style='display:none;margin:10px 0'>" +
      "<div style='height:12px;border:1px solid rgba(232,185,62,.9);border-radius:999px;overflow:hidden;background:#0a1433'>" +
      "<div id='av-local-bar' style='height:100%;width:0;background:linear-gradient(90deg,#f0b93e,#2fd8e8)'></div></div>" +
      "<div id='av-local-progress-text' style='font-size:12.5px;color:#b9c6ee;margin-top:6px'>Starting…</div></div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" +
      btn("av-local-download", "Download and load (" + mb + " MB)", true) +
      btn("av-local-cancel", "Cancel", false) + "</div>");
    return new Promise(function (resolve) {
      box.querySelector("#av-local-cancel").addEventListener("click", function () {
        if (loadingId === id) { cancelLoad(); }
        closeDialog(); statusFn("Local model load cancelled. Nothing marked loaded.");
        resolve(false);
      });
      box.querySelector("#av-local-download").addEventListener("click", function () {
        this.disabled = true; this.textContent = "Loading…";
        box.querySelector("#av-local-progress").style.display = "block";
        loadingId = id;
        call({ type: "load", id: id, kind: item.kind, repo: item.repo,
               device: route.device, dtype: route.dtype })
          .then(function () { resolve(true); })
          .catch(function () { resolve(false); });
      });
    });
  }
  function cancelLoad() {
    if (worker) { worker.terminate(); worker = null; }
    loadingId = null; loadedId = null;
    Object.keys(pending).forEach(function (k) {
      pending[k].reject(new Error("Load cancelled by you.")); delete pending[k];
    });
  }
  function unload() {
    cancelLoad();
    statusFn("Local model unloaded. Cached files remain until you delete them.");
  }
  function deleteCache(id) {
    var item = CATALOG[id];
    if (!item || typeof caches === "undefined") {
      statusFn("Browser cache API is unavailable here; clear site data in browser settings to remove local models.");
      return Promise.resolve(false);
    }
    if (loadedId === id) unload();
    return caches.keys().then(function (names) {
      var jobs = names.map(function (name) {
        return caches.open(name).then(function (cache) {
          return cache.keys().then(function (reqs) {
            return Promise.all(reqs.filter(function (r) {
              return r.url.indexOf(item.repo) >= 0;
            }).map(function (r) { return cache.delete(r); }));
          });
        });
      });
      return Promise.all(jobs);
    }).then(function () {
      statusFn(item.name + " cached files deleted from this browser.");
      return true;
    }).catch(function (e) {
      statusFn("Could not delete cached model: " + (e.message || e));
      return false;
    });
  }
  /* Settings dialog for the loaded/selected local component. */
  function manage(id) {
    var item = CATALOG[id];
    if (!item) return;
    var box = dialog("<h3 style='margin:0 0 8px;color:#ffd97a'>" + esc(item.name) + " (local)</h3>" +
      "<p>" + esc(item.role) + " · <code style='color:#2fd8e8;word-break:break-all'>" + esc(item.repo) + "</code><br>" +
      (loadedId === id ? "Loaded and active on this device." : "Not loaded. Selecting it asks consent before any download.") + "</p>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" +
      (loadedId === id ? btn("av-local-unload", "Unload local model", false) : btn("av-local-load2", "Load…", true)) +
      btn("av-local-delete", "Delete cached local model", false) +
      btn("av-local-close", "Close", false) + "</div>");
    var q = function (s) { return box.querySelector(s); };
    if (q("#av-local-unload")) q("#av-local-unload").addEventListener("click", function () { unload(); closeDialog(); });
    if (q("#av-local-load2")) q("#av-local-load2").addEventListener("click", function () { select(id); });
    q("#av-local-delete").addEventListener("click", function () { deleteCache(id).then(closeDialog); });
    q("#av-local-close").addEventListener("click", closeDialog);
  }

  window.__avLocalModels = {
    catalog: CATALOG,
    setStatusFn: function (fn) { statusFn = fn || statusFn; },
    select: select, manage: manage, unload: unload, deleteCache: deleteCache,
    loadedId: function () { return loadedId; },
    isLoaded: function (id) { return loadedId === id; },
    generate: function (messages) {
      if (!loadedId || CATALOG[loadedId].kind !== "chat" && CATALOG[loadedId].kind !== "code")
        return Promise.reject(new Error("No local chat/code model is loaded."));
      return call({ type: "generate", messages: messages }).then(function (m) { return m.text; });
    },
    transcribe: function (float32, languageName) {
      if (loadedId !== "whisper-tiny") return Promise.reject(new Error("Whisper tiny is not loaded."));
      var copy = new Float32Array(float32);
      return call({ type: "transcribe", audio: copy.buffer, language: languageName }, [copy.buffer])
        .then(function (m) { return m.text; });
    },
    speak: function (text, voice) {
      if (loadedId !== "kokoro") return Promise.reject(new Error("Kokoro is not loaded."));
      return call({ type: "speak", text: text, voice: voice });
    }
  };
})();
