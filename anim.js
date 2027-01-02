/* Agent Vahagn — real animated video backgrounds, robot dog, cyborg eye-glow.
   Pure JS, no dependencies. The background motion is the video itself. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var mx = Math.max(60, window.innerWidth - 60), my = Math.max(60, window.innerHeight - 60); // cursor starts bottom-right corner with dog, clear of language selector
  var tx = mx, ty = my; // dog target
  var lastMove = Date.now();
  /* Pause-background preference (shared; "bg-paused" in localStorage). */
  window.bgPauseRequested = function () {
    try { return !!(window.localStorage && window.localStorage.getItem("bg-paused") === "1"); }
    catch (e) { return false; }
  };

  /* ---------- Real video background (poster still shows instantly) ---------- */
  /* SINGLE sharp video layer only (object-fit:contain). Blurred fill is
     the static poster image behind it — no second video, no resync seek,
     so the full 8-10s loop plays smoothly and naturally. */
  // poster fill mirrors poster image
  var poster = document.querySelector(".bg-poster"), posterFill = document.querySelector(".bg-poster-fill");
  if (poster && posterFill) posterFill.style.backgroundImage = getComputedStyle(poster).backgroundImage;
  var bgVideo = document.querySelector(".bg-video");
  function startBg() {
    if (!bgVideo) return true;
    if (!window.BG_VIDEO) return false;
    bgVideo.addEventListener("playing", function () {
      bgVideo.classList.add("playing");
      if (poster) {
        var portrait = window.matchMedia && window.matchMedia("(max-width:640px) and (orientation:portrait)").matches;
        poster.style.setProperty("opacity", portrait ? "0.9" : "0", "important");
        poster.style.setProperty("filter", portrait ? "blur(18px) brightness(0.85)" : "none", "important");
        poster.style.setProperty("background-size", "cover", "important");
      }
    });
    bgVideo.src = window.BG_VIDEO;
    /* Portrait phone: second blurred copy fills top/bottom animated */
    if (window.matchMedia && window.matchMedia("(max-width:640px) and (orientation:portrait)").matches) {
      var fillV = document.createElement("video");
      fillV.src = window.BG_VIDEO; fillV.muted = true; fillV.loop = true; fillV.autoplay = true; fillV.preload = "auto";
      fillV.setAttribute("playsinline",""); fillV.setAttribute("aria-hidden","true");
      fillV.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:0;filter:blur(24px) brightness(0.8);pointer-events:none";
      var scene = document.querySelector(".bg-scene");
      if (scene) scene.insertBefore(fillV, scene.firstChild);
      var fp = fillV.play(); if (fp && fp.catch) fp.catch(function(){});
      document.addEventListener("touchstart", function(){ fillV.play(); }, {passive:true});
      setInterval(function(){ if (fillV.paused) fillV.play(); }, 2000);
    }
    var pp = bgVideo.play(); if (pp && pp.catch) pp.catch(function () {});
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) bgVideo.pause();
      else if (!window.bgPauseRequested()) { var p = bgVideo.play(); if (p && p.catch) p.catch(function () {}); }
    });
    return true;
  }
  function initBg() {
    if (!startBg()) { var bgWait = setInterval(function () { if (startBg()) clearInterval(bgWait); }, 300); }
  }
  if (document.readyState === "complete") initBg();
  else document.addEventListener("DOMContentLoaded", initBg, { once: true });

  function onMove(x, y) {
    mx = x; my = y; lastMove = Date.now();
    root.style.setProperty("--mx", (x / window.innerWidth * 2 - 1).toFixed(3));
    root.style.setProperty("--my", (y / window.innerHeight * 2 - 1).toFixed(3));
    var glow = document.getElementById("eye-glow");
    if (glow) { glow.style.left = x + "px"; glow.style.top = y + "px"; }
  }
  /* TV browsers/remotes may send pointer events, mouseover only, focus
     navigation, or arrow keys instead of desktop mousemove. Listen in
     capture phase on document so overlays cannot swallow the pointer. */
  function onPointer(e) {
    /* TV browsers (LG Magic Remote etc.) may report page/screen/offset
       coords instead of clientX/Y, or fire move only on some targets.
       Accept every coordinate form so dog follows pointer, not click. */
    var x = null, y = null;
    if (typeof e.clientX === "number" && (e.clientX || e.clientY)) { x = e.clientX; y = e.clientY; }
    else if (typeof e.pageX === "number" && (e.pageX || e.pageY)) {
      x = e.pageX - (window.scrollX || 0); y = e.pageY - (window.scrollY || 0);
    } else if (typeof e.x === "number" && (e.x || e.y)) { x = e.x; y = e.y; }
    else if (typeof e.offsetX === "number" && e.target && e.target.getBoundingClientRect) {
      var r = e.target.getBoundingClientRect(); x = r.left + e.offsetX; y = r.top + e.offsetY;
    } else if (typeof e.screenX === "number" && (e.screenX || e.screenY)) {
      x = Math.min(window.innerWidth, e.screenX); y = Math.min(window.innerHeight, e.screenY);
    }
    if (x !== null && isFinite(x) && isFinite(y)) onMove(x, y);
  }
  ["pointermove","pointerrawupdate","mousemove","pointerover","mouseover",
   "pointerenter","mouseenter","pointerdown","mousedown","click"].forEach(function (type) {
    document.addEventListener(type, onPointer, { passive: true, capture: true });
    window.addEventListener(type, onPointer, { passive: true, capture: true });
    document.addEventListener(type, onPointer, { passive: true });
    if (document.documentElement) document.documentElement.addEventListener(type, onPointer, { passive: true, capture: true });
    if (document.body) document.body.addEventListener(type, onPointer, { passive: true, capture: true });
  });
  /* TV fallback: some TV browsers update :hover for the remote pointer
     without dispatching move events to JS (dog moved only on click).
     Poll the hovered element; small UI targets pull the dog to them. */
  setInterval(function () {
    try {
      var hov = document.querySelectorAll(":hover");
      if (!hov.length) return;
      var el = hov[hov.length - 1];
      if (!el || el === document.body || el === document.documentElement) return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (r.width > window.innerWidth * 0.6 && r.height > window.innerHeight * 0.6) return;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (Math.abs(cx - mx) > 4 || Math.abs(cy - my) > 4) onMove(cx, cy);
    } catch (e) {}
  }, 80);
  /* TV deep fix (Arin 2027-01-01): TV browsers (LG Magic Remote /
     Samsung pointer) move a system cursor and update CSS :hover,
     but do NOT dispatch continuous mousemove to the page — click
     was the only event with coordinates, so the dog jumped only on
     click. The :hover poll above also failed over the background
     because the hovered element there is one huge container.
     Solution: an invisible tile grid behind the content. Wherever
     the TV pointer rests, either a small UI element or one small
     tile is hovered; tile mouseenter + the :hover poll both report
     the tile centre, so the dog follows the pointer with no click.
     Tiles sit above the background video, below main/header/footer
     content (styles.css lets empty content areas pass through), and
     below every control, so nothing clickable is blocked. */
  (function buildHoverGrid() {
    if (!document.body) return;
    var grid = document.createElement("div");
    grid.id = "dog-hover-grid";
    grid.setAttribute("aria-hidden", "true");
    grid.style.cssText = "position:fixed;inset:0;z-index:0;display:grid;" +
      "grid-template-columns:repeat(32,1fr);grid-template-rows:repeat(18,1fr);" +
      "overflow:hidden;background:transparent;touch-action:pan-y";
    for (var i = 0; i < 32 * 18; i++) {
      var tile = document.createElement("div");
      tile.className = "dog-hover-tile";
      tile.style.cssText = "background:transparent";
      (function (t) {
        function hit() {
          var r = t.getBoundingClientRect();
          if (r.width && r.height) onMove(r.left + r.width / 2, r.top + r.height / 2);
        }
        t.addEventListener("mouseenter", hit);
        t.addEventListener("pointerenter", hit);
        t.addEventListener("mouseover", hit);
        t.addEventListener("pointerover", hit);
        t.addEventListener("mousemove", hit);
        t.addEventListener("pointermove", hit);
      })(tile);
      grid.appendChild(tile);
    }
    document.body.appendChild(grid);
  })();
  ["touchstart","touchmove"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]);
      if (t) onMove(t.clientX, t.clientY);
    }, { passive: true, capture: true });
  });
  document.addEventListener("focusin", function (e) {
    var el = e.target;
    if (el && el.getBoundingClientRect && el !== document.body) {
      var r = el.getBoundingClientRect();
      if (r.width && r.height) onMove(r.left + r.width / 2, r.top + r.height / 2);
    }
  }, true);
  document.addEventListener("keydown", function (e) {
    var step = Math.max(60, Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.12));
    if (e.key === "ArrowLeft") onMove(Math.max(0, mx - step), my);
    else if (e.key === "ArrowRight") onMove(Math.min(window.innerWidth, mx + step), my);
    else if (e.key === "ArrowUp") onMove(mx, Math.max(0, my - step));
    else if (e.key === "ArrowDown") onMove(mx, Math.min(window.innerHeight, my + step));
  }, true);

  /* ---------- Contact form: opens visitor's own email app (no backend) ---------- */
  var form = document.getElementById("contact-form");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim();
    var subject = form.elements.subject.value.trim() || "Agent Vahagn";
    var message = form.elements.message.value.trim();
    var body = message + (name ? "\n\n— " + name : "");
    window.location.href = "mailto:arin.menasakanian@yahoo.com?subject=" +
      encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });

  /* ---------- Robot dog (home page) ---------- */
  var dog = document.getElementById("robot-dog");
  if (!dog) return;
  var bubble = document.getElementById("dog-bubble");
  /* Christin approved transparent globe dog (Arin approved 2026-12-29):
     replaces old SVG dog on every page. Container transform below keeps
     slight offset from cursor (mx-70, my+26) and flips left/right via
     scaleX(facing); video itself is never stretched (object-fit:contain).
     Pause: hidden tab or prefers-reduced-motion pauses the clip. */
  var oldSvg = dog.querySelector(".dog-svg");
  if (oldSvg) oldSvg.style.display = "none";
  dog.style.filter = "none";
  var dogImg = document.createElement("img");
  dogImg.src = "globe-dog.webp?v=20261229dog2";
  dogImg.className = "dog-img"; dogImg.alt = ""; dogImg.setAttribute("aria-hidden", "true");
  dogImg.style.cssText = "display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;background:transparent";
  dog.insertBefore(dogImg, bubble || null);
  var muteBtn = document.getElementById("dog-sound");
  if (muteBtn) muteBtn.remove(); /* bark sound removed 2026-12-30: visual Woof bubble only */
  var dx = Math.max(0, window.innerWidth - 120), dy = Math.max(0, window.innerHeight - 110); // dog starts bottom-right corner, clear of language selector
  dog.style.zIndex = "2147483003"; dog.style.pointerEvents = "none";
  var facing = 1, state = "idle", stateUntil = 0, nextBark = Date.now() + 7000;

  // Keep the speech bubble fully on screen: flip it to the dog's other
  // side when its default side would cross a viewport edge. The dog is
  // mirrored with scaleX(facing), so the bubble's visual span depends on
  // facing; .flip mirrors its anchor (see styles.css).
  function placeBubble() {
    if (!bubble) return;
    var dogW = dog.offsetWidth || 104;
    var bubW = bubble.offsetWidth || 120;
    var anchor = dogW > 90 ? 58 : 44; // matches CSS left/right offsets
    var left, right;
    if (facing > 0) { left = dx + anchor; right = left + bubW; }
    else { right = dx + dogW - anchor; left = right - bubW; }
    bubble.classList.toggle("flip", left < 8 || right > window.innerWidth - 8);
  }

  function setBubble(text, ms) {
    if (!bubble) return;
    bubble.textContent = text;
    placeBubble();
    bubble.classList.add("show");
    clearTimeout(setBubble.t);
    setBubble.t = setTimeout(function () { bubble.classList.remove("show"); }, ms || 1400);
  }


  function bark() {
    state = "bark"; stateUntil = Date.now() + 900;
    dog.classList.remove("sniffing"); dog.classList.add("barking");
    setBubble("Woof! 🐾", 1300);
    nextBark = Date.now() + 9000 + Math.random() * 8000;
  }


  function frame() {
    var now = Date.now();
    // Dog stops a little short of the cursor, below-left of it, sniffing at it.
    var dw0 = dog.offsetWidth || 88, dh0 = dog.offsetHeight || 66;
    tx = Math.max(0, Math.min(window.innerWidth - dw0, mx - dw0 / 2));
    ty = Math.max(0, Math.min(window.innerHeight - dh0, my - dh0 / 2));
    var vx = tx - dx, vy = ty - dy;
    var dist = Math.hypot(vx, vy);
    var moving = dist > 14 && state !== "bark";

    if (moving) {
      /* Run after the mouse (Arin 2026-12-30): fast chase, no big
         delay. Step is distance-based with a high cap so the dog
         sprints across the screen and settles at the cursor. */
      var step = Math.min(dist, 14 + dist * 0.22);
      dx += (vx / dist) * step; dy += (vy / dist) * step;
      dog.style.setProperty("--run", String(Math.min(1, dist / 420)));
      if (Math.abs(vx) > 6) facing = vx > 0 ? 1 : -1;
      state = "walk";
      dog.classList.add("walking"); dog.classList.remove("sniffing", "barking");
    } else {
      dog.classList.remove("walking");
      if (state === "bark" && now > stateUntil) { state = "idle"; dog.classList.remove("barking"); }
      else if (state !== "bark") {
        // Arrived: sniff the cursor, then bark now and then.
        if (now - lastMove > 900) {
          state = "sniff"; dog.classList.add("sniffing");
          if (!frame.sniffed) { setBubble("sniff sniff…", 1500); frame.sniffed = true; }
        }
        if (now > nextBark && dist < 160) bark();
      }
    }
    if (dist > 60) frame.sniffed = false;

    // Hard clamp: dog (and its bubble headroom) never clips off screen,
    // even when the cursor is at an edge or the window shrinks.
    var dogW = dog.offsetWidth || 104, dogH = dog.offsetHeight || 78;
    dx = Math.max(0, Math.min(window.innerWidth - dogW, dx));
    dy = Math.max(0, Math.min(window.innerHeight - dogH, dy));
    if (bubble && bubble.classList.contains("show")) placeBubble();

    /* Running gait while chasing: quick bob + slight forward lean,
       scaled by chase distance; still when arrived. */
    var bob = moving ? Math.abs(Math.sin(now / 55)) * 7 * Math.min(1, dist / 300) : 0;
    dog.style.setProperty("--face", facing);
    dog.style.transform =
      "translate(" + dx + "px," + (dy - bob) + "px) scaleX(" + facing + ")";
    scheduleFrame();
  }
  var frameQueued = false;
  function scheduleFrame() {
    if (frameQueued) return; frameQueued = true;
    var ran = false;
    function run() { if (ran) return; ran = true; frameQueued = false; frame(); }
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    setTimeout(run, 50); /* TV browsers may throttle/pause rAF */
  }
  scheduleFrame();

})();

/* ---------- Eve audit order 1-3 (shared by all pages) ---------- */
(function () {
  "use strict";
  var LS_BG = "bg-paused";
  var LS_FS = "font-size";
  function loadLS(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function saveLS(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }

  /* 1) active tab: aria-current="page" on the nav link for this page
     (gold styling via styles.css: nav a[aria-current="page"]) */
  var nav = document.querySelector('nav[aria-label="Main"]');
  if (nav) {
    var here = (location.pathname.split("/").pop() || "index.html");
    var links = nav.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var href = a.getAttribute("href") || "";
      var target = href.split("#")[0].split("?")[0];
      if (target === here) a.setAttribute("aria-current", "page");
      else if (a.hasAttribute("aria-current")) a.removeAttribute("aria-current");
    }
  }

  /* 2) pause-background button, remembered in localStorage */
  var vid = document.querySelector(".bg-video");
  if (vid) {
    if (window.bgPauseRequested() && !vid.paused) { try { vid.pause(); } catch (e) {} }
    var bgBtn = document.createElement("button");
    bgBtn.id = "bg-toggle";
    bgBtn.type = "button";
    bgBtn.className = "site-ctrl";
    function paintBgBtn() {
      var paused = window.bgPauseRequested() || vid.paused;
      /* Short label fits the 52px upward pill; full wording stays
         in tooltip + aria-label (Arin 2026-12-31). */
      bgBtn.innerHTML = "<span class='bg-toggle-a' data-no-translate aria-hidden='true'>A</span>" +
        "<span class='bg-toggle-label'>" + (paused ? "▶ Resume" : "⏸ Pause") + "</span>";
      bgBtn.title = paused ? "Resume background animation" : "Pause background animation";
      bgBtn.setAttribute("aria-label", bgBtn.title);
      bgBtn.setAttribute("aria-pressed", paused ? "true" : "false");
    }
    paintBgBtn();
    document.body.appendChild(bgBtn);
    bgBtn.addEventListener("click", function () {
      if (vid.paused) {
        var p = vid.play(); if (p && p.catch) p.catch(function () {});
        saveLS(LS_BG, "0");
      } else {
        vid.pause();
        saveLS(LS_BG, "1");
      }
      paintBgBtn();
      bgBtn.classList.add("av-show-label");
      clearTimeout(bgBtn._labelT);
      bgBtn._labelT = setTimeout(function () { bgBtn.classList.remove("av-show-label"); }, 1400);
    });
    bgBtn.addEventListener("mouseleave", function () { bgBtn.classList.remove("av-show-label"); });
    bgBtn.addEventListener("blur", function () { bgBtn.classList.remove("av-show-label"); });
  }

  /* 3) back-to-top + font-size control */
  var btt = document.createElement("button");
  btt.id = "back-to-top";
  btt.type = "button";
  btt.className = "site-ctrl";
  btt.setAttribute("aria-label", "Back to top"); btt.title = "Page up — back to top";
  btt.textContent = "Top";
  document.body.appendChild(btt);
  btt.style.display = "flex"; /* Top always visible between T and B (Arin 2027-01-01) */
  btt.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  var fsCtl = document.createElement("div");
  fsCtl.id = "font-size-control";
  fsCtl.className = "site-ctrl";
  fsCtl.title = "Text size";
  fsCtl.setAttribute("role", "group");
  fsCtl.setAttribute("aria-label", "Text size");
  var fsLabel = document.createElement("span");
  fsLabel.className = "fs-label";
  fsLabel.textContent = "Text size";
  var fsVal = Math.min(28, Math.max(12, parseFloat(loadLS(LS_FS)) || 16));
  function applyFs(n) {
    fsVal = Math.min(28, Math.max(12, n));
    document.documentElement.style.fontSize = fsVal + "px";
    document.documentElement.style.setProperty("--av-text-scale", String(fsVal / 16));
    document.documentElement.setAttribute("data-text-size", String(fsVal));
    saveLS(LS_FS, String(fsVal));
  }
  applyFs(fsVal);
  var fsd1 = document.createElement("button");
  fsd1.type = "button"; fsd1.className = "fs-btn"; fsd1.textContent = "A\u2212"; fsd1.title = "Smaller text"; fsd1.setAttribute("aria-label", "Smaller text");
  fsd1.addEventListener("click", function () { applyFs(fsVal - 2); });
  var fsd2 = document.createElement("button");
  fsd2.type = "button"; fsd2.className = "fs-btn"; fsd2.textContent = "A"; fsd2.title = "Reset text size"; fsd2.setAttribute("aria-label", "Reset text size");
  fsd2.addEventListener("click", function () { applyFs(16); });
  var fsd3 = document.createElement("button");
  fsd3.type = "button"; fsd3.className = "fs-btn"; fsd3.textContent = "A+"; fsd3.title = "Larger text"; fsd3.setAttribute("aria-label", "Larger text");
  fsd3.addEventListener("click", function () { applyFs(fsVal + 2); });
  fsCtl.appendChild(fsLabel); fsCtl.appendChild(fsd1); fsCtl.appendChild(fsd2); fsCtl.appendChild(fsd3);
  document.body.appendChild(fsCtl);
})();

