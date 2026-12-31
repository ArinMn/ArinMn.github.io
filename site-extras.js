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
  /* Music: cleared track "Powers Rising". Arin's rule 2026-12-30:
     music starts automatically, NOT muted, volume in the middle;
     only Mute and Pause options; it continues across tabs without
     restarting. Browsers may block audible autoplay before the
     visitor's first click/key press on a page; in that case the
     track keeps playing at the right position and sound turns on
     at that first interaction (the tab click itself counts). */
  var wrap = document.createElement("div");
  wrap.id = "music-player";
  wrap.style.cssText = "position:fixed;left:14px;bottom:58px;z-index:2147483000;display:flex;align-items:center;gap:8px;background:#0b1430;border:2px solid rgba(232,179,75,.8);border-radius:999px;padding:6px 12px;box-shadow:0 8px 28px rgba(0,0,0,.65)";
  var btnStyle = "background:none;border:0;color:#ffffff;-webkit-text-fill-color:#ffffff;font-size:15px;font-weight:700;cursor:pointer;padding:4px 2px;white-space:nowrap";
  var pauseBtn = document.createElement("button");
  pauseBtn.id = "music-pause"; pauseBtn.type = "button";
  pauseBtn.textContent = "\u266a Pause";
  pauseBtn.setAttribute("aria-label", "Pause or resume background music");
  pauseBtn.style.cssText = btnStyle;
  var muteBtn = document.createElement("button");
  muteBtn.id = "music-mute"; muteBtn.type = "button";
  muteBtn.textContent = "Mute";
  muteBtn.setAttribute("aria-label", "Mute or unmute background music");
  muteBtn.style.cssText = btnStyle;
  var vol = document.createElement("input");
  vol.type = "range"; vol.min = "0"; vol.max = "100"; vol.step = "1";
  vol.setAttribute("aria-label", "Music volume");
  vol.style.cssText = "width:90px;accent-color:#e8b34b;cursor:pointer";
  var savedVol = 50;
  try {
    var v = parseInt(localStorage.getItem("music-volume"), 10);
    if (!isNaN(v)) savedVol = Math.min(100, Math.max(0, v));
  } catch (e) {}
  vol.value = String(savedVol);
  wrap.appendChild(pauseBtn); wrap.appendChild(muteBtn); wrap.appendChild(vol);
  document.body.appendChild(wrap);
  var audio = null;
  /* Continuity across tabs: paused/muted state and playback position
     are saved in sessionStorage and restored on the next page, with
     elapsed-time compensation so the track never restarts. */
  var musicState = null;
  try { musicState = JSON.parse(localStorage.getItem("music-state") || "null"); } catch (e) {}
  var wantPaused = !!(musicState && musicState.paused);
  var wantMuted = !!(musicState && musicState.muted);
  function saveMusicState() {
    try {
      localStorage.setItem("music-state", JSON.stringify({
        paused: wantPaused,
        muted: wantMuted,
        pos: (audio && audio.currentTime > 0) ? audio.currentTime : (musicState ? musicState.pos || 0 : 0),
        at: Date.now()
      }));
    } catch (e) {}
  }
  function paintButtons() {
    pauseBtn.textContent = wantPaused ? "\u266a Play" : "\u266a Pause";
    muteBtn.textContent = wantMuted ? "Unmute" : "Mute";
  }
  paintButtons();
  function ensureAudio() {
    if (audio) return true;
    if (!window.BG_MUSIC) return false;
    audio = new Audio(window.BG_MUSIC);
    audio.loop = true;
    audio.volume = savedVol / 100;
    audio.muted = wantMuted;
    audio._resumeReady = !(musicState && musicState.pos > 1);
    if (!audio._resumeReady) {
      var resumeAt = musicState.pos;
      if (!wantPaused && musicState.at) {
        resumeAt += Math.min(30, (Date.now() - musicState.at) / 1000);
      }
      /* Seek BEFORE first play so the track never audibly restarts
         from zero on a tab switch (Arin 2026-12-30). */
      audio.preload = "auto";
      audio.addEventListener("loadedmetadata", function () {
        if (audio.duration && isFinite(audio.duration)) {
          try { audio.currentTime = resumeAt % audio.duration; } catch (e) {}
        }
        audio._resumeReady = true;
        if (!wantPaused) startMusic();
      });
      audio.load();
    }
    var lastSave = 0;
    audio.addEventListener("timeupdate", function () {
      var now = Date.now();
      if (now - lastSave > 1000) { lastSave = now; saveMusicState(); }
    });
    window.addEventListener("pagehide", saveMusicState); window.addEventListener("beforeunload", saveMusicState);
    return true;
  }
  function armFirstGestureSound() {
    function soundOn() {
      document.removeEventListener("pointerdown", soundOn, true);
      document.removeEventListener("keydown", soundOn, true);
      if (audio && !wantPaused && !wantMuted) {
        audio.muted = false;
        audio.volume = Number(vol.value) / 100;
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
        saveMusicState();
      }
    }
    document.addEventListener("pointerdown", soundOn, true);
    document.addEventListener("keydown", soundOn, true);
  }
  function startMusic() {
    if (!ensureAudio()) return false;
    if (!audio._resumeReady) return true; /* loadedmetadata will start it at the saved position */
    paintButtons();
    if (wantPaused) { saveMusicState(); return true; }
    /* Automatic start with sound, volume in the middle. */
    audio.muted = wantMuted;
    audio.volume = Number(vol.value) / 100;
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      /* Browser blocked audible autoplay: keep the track moving at
         the right position; sound turns on at first interaction. */
      if (!wantMuted) {
        audio.muted = true;
        var p2 = audio.play();
        if (p2 && p2.catch) p2.catch(function () {});
        armFirstGestureSound();
      }
    });
    saveMusicState();
    return true;
  }
  var autoTries = 0;
  var autoTimer = setInterval(function () {
    autoTries++;
    if (startMusic()) clearInterval(autoTimer);
    else if (autoTries > 60) clearInterval(autoTimer);
  }, 300);
  pauseBtn.addEventListener("click", function () {
    if (!ensureAudio()) return;
    wantPaused = !wantPaused;
    if (wantPaused) audio.pause();
    else {
      audio.muted = wantMuted;
      audio.volume = Number(vol.value) / 100;
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
    }
    paintButtons();
    saveMusicState();
  });
  muteBtn.addEventListener("click", function () {
    if (!ensureAudio()) return;
    wantMuted = !wantMuted;
    audio.muted = wantMuted;
    if (!wantMuted && !wantPaused) {
      audio.volume = Number(vol.value) / 100;
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
    }
    paintButtons();
    saveMusicState();
  });
  vol.addEventListener("input", function () {
    savedVol = Number(vol.value);
    try { localStorage.setItem("music-volume", String(savedVol)); } catch (e) {}
    if (audio) {
      audio.volume = savedVol / 100;
      if (savedVol > 0 && wantMuted) { wantMuted = false; audio.muted = false; paintButtons(); }
    }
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
