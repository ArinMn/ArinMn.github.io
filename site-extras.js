(function () {
  "use strict";
  /* Umami analytics placeholder: add website ID from cloud.umami.is to enable.
     <script defer src="https://cloud.umami.is/script.js" data-website-id="REPLACE_ME"></script> */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
  /* Translate: persists in localStorage + googtrans cookie, all pages. */
  var sel = document.createElement("select");
  sel.id = "lang-select"; sel.setAttribute("aria-label", "Language");
  sel.style.cssText = "position:fixed;top:70px;right:14px;z-index:2147483000;background:#0b1430;color:#ffffff;-webkit-text-fill-color:#ffffff;border:2px solid rgba(55,224,255,.7);border-radius:999px;padding:8px 12px;font-size:15px;font-weight:700";
  [["en", "English"], ["hy", "Հայերեն"], ["fa", "فارسی"], ["es", "Español"],
   ["fr", "Français"], ["de", "Deutsch"], ["ru", "Русский"], ["ar", "العربية"],
   ["zh-CN", "中文"], ["ja", "日本語"]].forEach(function (o) {
    var op = document.createElement("option");
    op.value = o[0]; op.textContent = o[1]; sel.appendChild(op);
  });
  var saved = "en";
  try { saved = localStorage.getItem("site-lang") || "en"; } catch (e) {}
  sel.value = saved;
  document.body.appendChild(sel);
  var gt = document.createElement("div");
  gt.id = "google_translate_element"; gt.style.display = "none";
  document.body.appendChild(gt);
  function applyDir(l) {
    document.documentElement.dir = (l === "fa" || l === "ar") ? "rtl" : "ltr";
  }
  applyDir(saved);
  function applyLang(l, tries) {
    var c = document.querySelector(".goog-te-combo");
    if (c) { c.value = l; c.dispatchEvent(new Event("change")); return; }
    if ((tries || 0) < 40) setTimeout(function () { applyLang(l, (tries || 0) + 1); }, 500);
  }
  window.googleTranslateElementInit = function () {
    new google.translate.TranslateElement(
      { pageLanguage: "en", autoDisplay: false }, "google_translate_element");
    if (saved !== "en") applyLang(saved);
  };
  sel.addEventListener("change", function () {
    var l = sel.value;
    try { localStorage.setItem("site-lang", l); } catch (e) {}
    document.cookie = "googtrans=/en/" + l + ";path=/";
    document.cookie = "googtrans=/en/" + l + ";path=/;domain=" + location.hostname;
    applyDir(l);
    if (l === "en") { location.reload(); return; }
    applyLang(l);
  });
  var gs = document.createElement("script");
  gs.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  document.body.appendChild(gs);
  /* Music: cleared track "Powers Rising". Browsers block audible autoplay,
     so it starts muted; one tap unmutes. Volume persists across pages. */
  var wrap = document.createElement("div");
  wrap.id = "music-player";
  wrap.style.cssText = "position:fixed;left:14px;bottom:58px;z-index:2147483000;display:flex;align-items:center;gap:8px;background:#0b1430;border:2px solid rgba(232,179,75,.8);border-radius:999px;padding:6px 12px;box-shadow:0 8px 28px rgba(0,0,0,.65)";
  var btn = document.createElement("button");
  btn.id = "music-toggle"; btn.type = "button";
  btn.textContent = "♪ Music: tap to play";
  btn.setAttribute("aria-label", "Play or pause background music");
  btn.style.cssText = "background:none;border:0;color:#ffffff;-webkit-text-fill-color:#ffffff;font-size:15px;font-weight:700;cursor:pointer;padding:4px 2px;white-space:nowrap";
  var vol = document.createElement("input");
  vol.type = "range"; vol.min = "0"; vol.max = "100"; vol.step = "1";
  vol.setAttribute("aria-label", "Music volume");
  vol.style.cssText = "width:90px;accent-color:#e8b34b;cursor:pointer";
  var savedVol = 60;
  try {
    var v = parseInt(localStorage.getItem("music-volume"), 10);
    if (!isNaN(v)) savedVol = Math.min(100, Math.max(0, v));
  } catch (e) {}
  vol.value = String(savedVol);
  wrap.appendChild(btn); wrap.appendChild(vol);
  document.body.appendChild(wrap);
  var audio = null;
  function ensureAudio() {
    if (audio) return true;
    if (!window.BG_MUSIC) return false;
    audio = new Audio(window.BG_MUSIC);
    audio.loop = true;
    audio.volume = savedVol / 100;
    return true;
  }
  var autoTries = 0;
  var autoTimer = setInterval(function () {
    autoTries++;
    if (ensureAudio()) {
      clearInterval(autoTimer);
      audio.muted = true;
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
      btn.textContent = "♪ Music: muted (tap to unmute)";
    } else if (autoTries > 60) clearInterval(autoTimer);
  }, 500);
  btn.addEventListener("click", function () {
    if (!ensureAudio()) { btn.textContent = "♪ Music: loading…"; return; }
    if (audio.paused || audio.muted) {
      audio.muted = false;
      audio.volume = Number(vol.value) / 100;
      audio.play();
      btn.textContent = "♪ Music: on (tap to pause)";
    } else {
      audio.pause();
      btn.textContent = "♪ Music: paused (tap to play)";
    }
  });
  vol.addEventListener("input", function () {
    savedVol = Number(vol.value);
    try { localStorage.setItem("music-volume", String(savedVol)); } catch (e) {}
    if (audio) { audio.volume = savedVol / 100; if (savedVol > 0) audio.muted = false; }
  });
  /* Preview artwork gallery (Agent Vahagn page only). Honest label: page
     artworks, not app screenshots; real screenshots at desktop release. */
  if (/agent-vahagn\.html$/.test(location.pathname)) {
    var shotScript = document.createElement("script");
    shotScript.src = "preview-shots.js?v=20261230bg";
    shotScript.onload = buildGallery;
    document.body.appendChild(shotScript);
  }
  function buildGallery() {
    if (!window.PREVIEW_SHOTS) return;
    var main = document.querySelector("main") || document.body;
    var sec = document.createElement("section");
    sec.id = "preview-gallery";
    var shots = [["home", "Home"], ["agent-vahagn", "Agent Vahagn"],
      ["features", "Features"], ["downloads", "Downloads"],
      ["directory", "Directory"], ["privacy", "Privacy"], ["contact", "Contact"]];
    var html = "<h2>Preview</h2><p>Preview artwork for each page. " +
      "Real app screenshots will appear here when the Windows desktop app is ready.</p>" +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px">';
    shots.forEach(function (s) {
      html += '<figure style="margin:0"><img src="' + window.PREVIEW_SHOTS[s[0]] +
        '" alt="' + s[1] + ' preview artwork" loading="lazy" ' +
        'style="width:100%;height:auto;border-radius:14px;border:1px solid rgba(120,150,255,.35)">' +
        "<figcaption>" + s[1] + "</figcaption></figure>";
    });
    sec.innerHTML = html + "</div>";
    main.appendChild(sec);
  }
  var foot = document.querySelector("footer .wrap") || document.querySelector("footer");
  if (foot && !foot.querySelector('a[href="changelog.html"]')) {
    var p2 = document.createElement("p");
    var a = document.createElement("a");
    a.href = "changelog.html"; a.textContent = "Changelog";
    p2.appendChild(a); foot.appendChild(p2);
  }
})();
