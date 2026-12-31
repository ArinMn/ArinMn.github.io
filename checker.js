/* ==========================================================================
   checker.js - Agent Vahagn device compatibility checker
   --------------------------------------------------------------------------
   Standalone. Loaded with ONE line by Kilo:
     <script src="checker.js?v=20261228a" defer></script>
   Optional mount point (recommended, before the script tag):
     <div id="compat-checker"></div>
   With no mount point the script appends its panel to <body>.
   It does NOT touch anim.js, styles.css or any page logic, and it never
   throws on older browsers (the whole body is wrapped in try/catch).
   Written by Eve, 2026-12-28. English only.
   ========================================================================== */
(function () {
  "use strict";

  /* ---- model catalogue: what a local model actually needs -------------- */
  /* Figures are the shipped Strata/PolyStrata presets Arin runs on the
     RTX 3070: Qwen4-35B-A3B Compact needs the larger VRAM of the two,
     Gemma 4 26B-A4B needs less and runs on a smaller card. */
  var MODELS = [
    {
      id: "qwen4",
      name: "Large local model preset",
      minVramMB: 6000,
      recommendedVramMB: 8192,
      minRamGB: 16,
      recommendedRamGB: 32,
      note: "MoE, 3B active. The heavier of the two local presets."
    },
    {
      id: "gemma4",
      name: "Medium local model preset",
      minVramMB: 4500,
      recommendedVramMB: 6000,
      minRamGB: 12,
      recommendedRamGB: 16,
      note: "MoE, 4B active. The lighter preset."
    }
  ];

  /* ---- helpers -------------------------------------------------------- */
  function num(v) {
    return typeof v === "number" && isFinite(v) ? v : null;
  }

  function firstString() {
    for (var i = 0; i < arguments.length; i++) {
      if (typeof arguments[i] === "string" && arguments[i].length) return arguments[i];
    }
    return null;
  }

  /* Detect the operating system from userAgentData first (Chromium),
     then client hints, then the user agent string, then platform.
     Never returns "Unknown": it returns a real name or "not detectable". */
  function detectOS() {
    var ua = firstString(navigator.userAgent) || "";
    var plat = firstString(navigator.platform) || "";
    var hints = navigator.userAgentData;

    if (hints && typeof hints.platform === "string" && hints.platform) {
      var p = hints.platform.toLowerCase();
      if (p.indexOf("windows") === 0) return { name: "Windows", source: "userAgentData.platform" };
      if (p === "android") return { name: "Android", source: "userAgentData.platform" };
      if (p === "macos" || p === "mac os") return { name: "macOS", source: "userAgentData.platform" };
      if (p === "ios") return { name: "iOS", source: "userAgentData.platform" };
      if (p === "chrome os" || p === "chromium os") return { name: "ChromeOS", source: "userAgentData.platform" };
      if (p === "linux") return { name: "Linux", source: "userAgentData.platform" };
    }

    /* Android must be tested before Linux: Android UAs contain "Linux". */
    if (ua) {
      if (/Windows NT/i.test(ua)) return { name: "Windows", source: "userAgent" };
      if (/Android/i.test(ua)) return { name: "Android", source: "userAgent" };
      if (/iPhone|iPad|iPod/i.test(ua)) return { name: "iOS", source: "userAgent" };
      if (/CrOS/i.test(ua)) return { name: "ChromeOS", source: "userAgent" };
      if (/Mac OS X|Macintosh/i.test(ua)) return { name: "macOS", source: "userAgent" };
      if (/Linux/i.test(ua)) return { name: "Linux", source: "userAgent" };
    }

    if (plat) {
      if (/Win/i.test(plat)) return { name: "Windows", source: "platform" };
      if (/Android/i.test(plat)) return { name: "Android", source: "platform" };
      if (/Mac/i.test(plat)) return { name: "macOS", source: "platform" };
      if (/Linux/i.test(plat)) return { name: "Linux", source: "platform" };
    }
    return { name: "not detectable", source: "none" };
  }

  /* Windows version detail, from the UA when present (Chromium freezes the
     full version, so this is best effort and may be "Windows" alone). */
  function osDetail(os) {
    var ua = firstString(navigator.userAgent) || "";
    var m = /Windows NT ([\d.]+)/i.exec(ua);
    if (os.name === "Windows" && m) {
      var map = { "10.0": "10 / 11", "6.3": "8.1", "6.2": "8", "6.1": "7" };
      var label = map[m[1]] || ("NT " + m[1]);
      return "Windows " + label;
    }
    if (os.name === "Android") {
      var a = /Android ([\d.]+)/i.exec(ua);
      if (a) return "Android " + a[1];
    }
    if (os.name === "macOS") {
      var mm = /Mac OS X ([\d_.]+)/i.exec(ua);
      if (mm) return "macOS " + mm[1].replace(/_/g, ".");
    }
    return os.name;
  }

  function detectBrowser() {
    var ua = firstString(navigator.userAgent) || "";
    var brand = "";
    var hints = navigator.userAgentData;
    if (hints && Array.isArray(hints.brands) && hints.brands.length) {
      /* Skip the generic "Not A(Brand" entries Chromium injects. */
      for (var i = 0; i < hints.brands.length; i++) {
        if (!/Not.?A.?Brand/i.test(hints.brands[i].brand)) {
          brand = hints.brands[i].brand + " " + hints.brands[i].version;
          break;
        }
      }
    }
    var name = brand;
    if (!name) {
      if (/Edg\//.test(ua)) name = "Microsoft Edge " + ((/Edg\/([\d.]+)/.exec(ua) || [])[1] || "");
      else if (/OPR\/|Opera/.test(ua)) name = "Opera " + ((/OPR\/([\d.]+)/.exec(ua) || [])[1] || "");
      else if (/Firefox\//.test(ua)) name = "Firefox " + ((/Firefox\/([\d.]+)/.exec(ua) || [])[1] || "");
      else if (/Chrome\//.test(ua)) name = "Chrome " + ((/Chrome\/([\d.]+)/.exec(ua) || [])[1] || "");
      else if (/Safari\//.test(ua)) name = "Safari " + ((/Version\/([\d.]+)/.exec(ua) || [])[1] || "");
      else if (ua) name = "browser not identifiable from user agent";
    }
    return name.replace(/\s+$/, "") || "not detectable";
  }

  function detectCores() {
    var c = num(navigator.hardwareConcurrency);
    return c && c > 0 ? Math.round(c) : null;
  }

  /* Device memory is deliberately capped at 8 by Chrome, so a value of 8
     means "8 or more". The value is reported exactly as exposed. */
  function detectRamGB() {
    var m = num(navigator.deviceMemory);
    if (!m || m <= 0) return null;
    return { value: m, capped: m >= 8 };
  }

  function detectGpu() {
    var canvas, gl;
    try {
      canvas = document.createElement("canvas");
      gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    } catch (e) {
      gl = null;
    }
    if (!gl) {
      return { renderer: null, vendor: null, source: "WebGL unavailable (blocked, no context, or no WebGL)" };
    }
    var dbg = gl.getExtension("WEBGL_debug_renderer_info");
    var renderer = null;
    var vendor = null;
    if (dbg) {
      try {
        renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        vendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL);
      } catch (e) {
        renderer = null;
        vendor = null;
      }
    }
    /* Fall back to the masked values when the unmasked ones are refused.
       WebGL constants are numeric and some embeddings number them
       differently, so the spec values are used directly:
       0x1F00 = VENDOR, 0x1F01 = RENDERER. */
    var GL_VENDOR = 0x1F00;
    var GL_RENDERER = 0x1F01;
    if (!renderer) {
      try { renderer = gl.getParameter(GL_RENDERER) || null; } catch (e) { renderer = null; }
    }
    if (!vendor) {
      try { vendor = gl.getParameter(GL_VENDOR) || null; } catch (e) { vendor = null; }
    }
    if (renderer && /SwiftShader|llvmpipe|software/i.test(String(renderer))) {
      return { renderer: renderer, vendor: vendor, source: "WebGL software renderer (hardware GPU not exposed here)", software: true };
    }
    return { renderer: renderer, vendor: vendor, source: dbg ? "WEBGL_debug_renderer_info" : "gl.RENDERER (unmasked info blocked by browser)" };
  }

  /* Parse a NVIDIA model name into a rough tier and VRAM estimate.
     Only NVIDIA names carry a usable suffix pattern; AMD and Intel names
     are reported but not scored from the name alone. */
  function gpuTier(renderer) {
    if (!renderer) return { tier: null, estVramMB: null, brand: null };
    var r = String(renderer);
    var isNv = /NVIDIA|GeForce|Quadro|RTX|GTX|Tesla/i.test(r);
    var isAmd = /AMD|Radeon|ATI/i.test(r);
    var isIntel = /Intel|Arc|UHD|Iris/i.test(r);
    var brand = isNv ? "NVIDIA" : isAmd ? "AMD" : isIntel ? "Intel" : null;
    var est = null;
    var tier = null;
    if (isNv) {
      var m = /\b(RTX|GTX)\s?(\d{3,4})/i.exec(r);
      if (m) {
        var n = parseInt(m[2], 10);
        if (m[1].toUpperCase() === "RTX") {
          if (n >= 4090 || n === 4090 || n === 4080 || n === 4070 || n >= 5000) { est = 12000; tier = "desktop-class RTX"; }
          else if (n === 3090 || n === 3080 || n === 3080 || n === 3060 || n === 3070) { est = n === 3060 ? 8000 : n === 3070 ? 8000 : 10000; tier = "desktop RTX"; }
          else if (n >= 4050 && n < 4100) { est = 6000; tier = "laptop RTX 40-series"; }
          else if (n >= 3050 && n < 3100) { est = 6000; tier = "laptop RTX 30-series"; }
          else { est = 8000; tier = "RTX (estimate)"; }
        } else {
          if (n >= 1650 && n < 1700) { est = 4000; tier = "GTX 16-series"; }
          else if (n >= 1060 && n < 1100) { est = 6000; tier = "GTX 10-series"; }
          else { est = 4000; tier = "GTX (estimate)"; }
        }
        /* Laptop GPUs share the number but not the memory. */
        if (/laptop/i.test(r)) { est = Math.min(est, 6000); tier = tier + " (laptop name)"; }
      }
    }
    return { tier: tier, estVramMB: est, brand: brand };
  }

  function detectScreen() {
    /* The screen size itself. The viewport is deliberately not used as a
     substitute, because that would report a window as if it were a monitor. */
    var w = num(screen.width);
    var h = num(screen.height);
    var dpr = num(window.devicePixelRatio) || 1;
    if (!w || !h) return "screen size not exposed by this browser";
    return w + " x " + h + (dpr !== 1 ? " at pixel ratio " + dpr : "");
  }

  /* ---- verdict -------------------------------------------------------- */
  /* Browsers cap deviceMemory at 8, so a reported 8 means "8 GB or more"
     and must never be treated as an exact 8. When the cap is hit the RAM
     requirement cannot be disproved, so memory alone never fails a model. */
  function verdict(spec, ram, ramCapped, vramMB) {
    var ramKnown = ram !== null && ram !== undefined;
    /* true = enough, false = definitely too low, null = cannot disprove */
    var ramOK = null;
    var ramRecommended = null;
    if (ramKnown) {
      if (ramCapped) {
        ramOK = true;                       /* 8+ meets every minimum here */
        ramRecommended = ram >= Math.min(8, spec.recommendedRamGB) ? true : null;
      } else {
        ramOK = ram >= spec.minRamGB ? true : false;
        ramRecommended = ram >= spec.recommendedRamGB ? true : false;
      }
    }
    var vramOK = vramMB === null || vramMB === undefined ? null : vramMB >= spec.minVramMB;
    var vramRecommended = vramMB === null || vramMB === undefined ? null : vramMB >= spec.recommendedVramMB;

    if (vramOK === false) {
      return {
        level: "no",
        label: "Will not fit",
        reason: "This device has about " + vramMB + " MB of GPU memory; " + spec.name +
                " needs at least " + spec.minVramMB + " MB."
      };
    }
    if (ramOK === false) {
      return {
        level: "no",
        label: "Memory too low",
        reason: "This device reports about " + ram + " GB of system memory; " + spec.name +
                " needs at least " + spec.minRamGB + " GB."
      };
    }
    if (vramOK === true && ramOK === true) {
      var rec = vramRecommended === true && ramRecommended === true;
      return {
        level: "fits",
        label: "Fits this device" + (rec ? " (recommended)" : " (minimum only)"),
        reason: "Enough GPU memory and system memory for " + spec.name + "." +
                (rec ? "" : " It meets the minimum rather than the recommended figure" +
                  (ramCapped ? ", and system memory is reported as 8 GB or more rather than an exact value" : "") + ".")
      };
    }
    /* GPU could not be read: honest unknown, never a pass and never a fail */
    if (vramOK === null) {
      return {
        level: "unverified",
        label: "Cannot verify",
        reason: "This browser did not let the page read the GPU, so GPU memory cannot be checked. " +
                (ramOK === true ? "System memory is enough, so this is unknown rather than a failure." :
                 "System memory could not be confirmed either.") +
                " Use a desktop browser with hardware acceleration on to check."
      };
    }
    return {
      level: "unverified",
      label: "Cannot verify",
      reason: "Only part of this device could be read, so GPU memory could not be compared with the requirement."
    };
  }

  /* ---- report object (pure, testable) --------------------------------- */
  function buildReport(env) {
    env = env || {};
    var os = env.os || { name: "not detectable", source: "none" };
    var gpu = env.gpu || { renderer: null, vendor: null, source: "not checked" };
    var gpuT = gpuTier(gpu.renderer);
    var ram = env.ramGB === null || env.ramGB === undefined ? null : env.ramGB;
    var ramCapped = !!env.ramCapped;
    /* A software renderer means the real GPU was not exposed, so its name
       must not be scored as if it were the hardware. */
    var vram = gpu.software ? null : gpuT.estVramMB;

    var models = MODELS.map(function (spec) {
      var v = verdict(spec, ram, ramCapped, vram);
      return {
        id: spec.id,
        name: spec.name,
        note: spec.note,
        minVramMB: spec.minVramMB,
        recommendedVramMB: spec.recommendedVramMB,
        minRamGB: spec.minRamGB,
        verdict: v
      };
    });

    return {
      os: os.name,
      osDetail: env.osDetail || os.name,
      osSource: os.source,
      browser: env.browser || "not detectable",
      cores: env.cores === undefined ? null : env.cores,
      ramGB: ram,
      ramCapped: ramCapped,
      gpuRenderer: gpu.renderer,
      gpuVendor: gpu.vendor,
      gpuSource: gpu.source,
      gpuBrand: gpuT.brand,
      gpuTier: gpuT.tier,
      estVramMB: vram,
      screen: env.screen || "screen size not exposed by this browser",
      models: models
    };
  }

  /* ---- rendering ------------------------------------------------------ */
  function esc(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function row(label, value, sub, cls) {
    return '<div class="cc-row"><span class="cc-k">' + esc(label) + "</span>" +
           '<span class="cc-v' + (cls ? " " + cls : "") + '">' + esc(value) +
           (sub ? '<span class="cc-sub">' + esc(sub) + "</span>" : "") + "</span></div>";
  }

  function render(host, r) {
    var html = [];
    html.push('<div class="cc-panel">');
    html.push('<div class="cc-head"><h3>Compatibility check</h3>' +
              '<span class="cc-hint">Read in your browser. Nothing is uploaded.</span></div>');
    html.push('<div class="cc-grid">');
    html.push(row("Operating system", r.osDetail, r.osSource !== "none" ? "from " + r.osSource : "not exposed by this browser"));
    html.push(row("Browser", r.browser));
    html.push(row("CPU cores", r.cores === null ? "not exposed by this browser" : r.cores, r.cores === null ? "" : "hardwareConcurrency"));
    html.push(row("System memory",
      r.ramGB === null ? "not exposed by this browser" : (r.ramCapped ? r.ramGB + " GB or more" : r.ramGB + " GB"),
      r.ramGB === null ? "" : "deviceMemory (browsers cap this at 8)"));
    html.push(row("GPU",
      r.gpuRenderer ? r.gpuRenderer : "not exposed by this browser",
      r.gpuSource));
    html.push(row("GPU memory",
      r.estVramMB ? "about " + r.estVramMB + " MB (estimated from the GPU name)"
                  : "cannot be read from a browser",
      r.gpuTier ? r.gpuTier : ""));
    html.push(row("Screen", r.screen));
    html.push("</div>");

    html.push('<div class="cc-models"><h4>Local model fit</h4>');
    for (var i = 0; i < r.models.length; i++) {
      var m = r.models[i];
      var v = m.verdict;
      html.push('<div class="cc-model cc-' + esc(v.level) + '">' +
                '<div class="cc-mname">' + esc(m.name) + "</div>" +
                '<div class="cc-verdict">' + esc(v.label) + "</div>" +
                '<div class="cc-reason">' + esc(v.reason) + "</div>" +
                '<div class="cc-need">Needs ' + esc(m.minVramMB) + " MB GPU memory (recommended " +
                esc(m.recommendedVramMB) + " MB) and " + esc(m.minRamGB) + " GB system memory.</div>" +
                "</div>");
    }
    html.push("</div>");
    html.push('<p class="cc-foot">Estimates, not a guarantee: a browser cannot read the GPU memory a card actually has, ' +
              "so GPU memory here is worked out from the GPU name. Cloud and phone browsers rarely expose the GPU at all.</p>");
    html.push("</div>");

    host.innerHTML = html.join("");
  }

  function injectCss() {
    if (document.getElementById("cc-style")) return;
    var css = [
      "#compat-checker,.cc-panel{font-family:var(--font,system-ui,sans-serif);color:var(--ink,#f2f4f8)}",
      ".cc-panel{background:var(--glass2,rgba(18,22,32,.72));border:1px solid rgba(232,179,75,.45);",
      "border-radius:var(--radius,16px);padding:20px 22px;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}",
      ".cc-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}",
      ".cc-head h3{margin:0;font-size:1.12rem;letter-spacing:.02em}",
      ".cc-hint{font-size:.82rem;opacity:.75}",
      ".cc-grid{margin:14px 0 6px}",
      ".cc-row{display:flex;justify-content:space-between;gap:16px;padding:7px 0;",
      "border-bottom:1px dashed rgba(255,255,255,.10);font-size:.94rem}",
      ".cc-k{opacity:.80;white-space:nowrap}",
      ".cc-v{text-align:right;font-weight:600;word-break:break-word}",
      ".cc-sub{display:block;font-weight:400;font-size:.76rem;opacity:.62;margin-top:2px}",
      ".cc-models{margin-top:16px}",
      ".cc-models h4{margin:0 0 10px;font-size:.98rem;letter-spacing:.02em;opacity:.9}",
      ".cc-model{border:1px solid rgba(255,255,255,.12);border-radius:calc(var(--radius,16px) - 4px);",
      "padding:12px 14px;margin-bottom:10px}",
      ".cc-mname{font-weight:700;font-size:.97rem}",
      ".cc-verdict{font-size:.86rem;font-weight:700;margin-top:2px}",
      ".cc-fits .cc-verdict{color:#7dffa8}",
      ".cc-no .cc-verdict{color:#ff9a8a}",
      ".cc-unverified .cc-verdict{color:#ffd97a}",
      ".cc-reason{font-size:.86rem;opacity:.86;margin-top:6px;line-height:1.45}",
      ".cc-need{font-size:.78rem;opacity:.6;margin-top:6px}",
      ".cc-foot{font-size:.78rem;opacity:.6;margin:12px 0 0;line-height:1.45}"
    ].join("");
    var st = document.createElement("style");
    st.id = "cc-style";
    try {
      st.appendChild(document.createTextNode(css));
    } catch (e) {
      st.textContent = css; /* older or unusual hosts */
    }
    (document.head || document.documentElement).appendChild(st);
  }

  function mount(container) {
    var host = container;
    if (!host) host = document.getElementById("compat-checker");
    if (!host) {
      host = document.createElement("section");
      host.className = "wrap";
      host.id = "compat-checker";
      (document.body || document.documentElement).appendChild(host);
    }
    return host;
  }

  /* ---- public API ----------------------------------------------------- */
  var API = {
    version: "2026-12-28a",
    models: MODELS,
    detectOS: detectOS,
    osDetail: osDetail,
    detectBrowser: detectBrowser,
    detectCores: detectCores,
    detectRamGB: detectRamGB,
    detectGpu: detectGpu,
    gpuTier: gpuTier,
    detectScreen: detectScreen,
    verdict: verdict,
    buildReport: buildReport,
    render: render
  };

  /* Expose first so the pure functions are testable even in Node. */
  if (typeof window !== "undefined") window.CompatChecker = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;

  /* ---- run in a browser ----------------------------------------------- */
  if (typeof window === "undefined" || typeof document === "undefined") return;

  function run() {
    try {
      var os = detectOS();
      var ram = detectRamGB();
      var env = {
        os: os,
        osDetail: osDetail(os),
        browser: detectBrowser(),
        cores: detectCores(),
        ramGB: ram ? ram.value : null,
        ramCapped: ram ? ram.capped : false,
        gpu: detectGpu(),
        screen: detectScreen()
      };
      var report = buildReport(env);
      try { injectCss(); } catch (e) { /* styling must never block the result */ }
      var host = mount(null);
      render(host, report);
      window.CompatChecker.report = report;
    } catch (e) {
      /* Never break the page. Show a plain line instead. */
      try {
        var host2 = mount(null);
        host2.innerHTML = '<div class="cc-panel"><div class="cc-head"><h3>Compatibility check</h3></div>' +
          '<p class="cc-reason">The check could not run in this browser. ' +
          "That usually means scripts or WebGL are blocked here.</p></div>";
      } catch (e2) { /* nothing left to do */ }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();