/* Agent Vahagn — real animated video backgrounds, robot dog, cyborg eye-glow.
   Pure JS, no dependencies. The background motion is the video itself. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var mx = window.innerWidth / 2, my = window.innerHeight / 2; // cursor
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
      if (poster) poster.style.setProperty("opacity", "0", "important");
    });
    bgVideo.src = window.BG_VIDEO;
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
  window.addEventListener("mousemove", function (e) { onMove(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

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
  dogImg.alt = ""; dogImg.setAttribute("aria-hidden", "true");
  dogImg.style.cssText = "display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;background:transparent";
  dog.insertBefore(dogImg, bubble || null);
  var muteBtn = document.getElementById("dog-sound");
  var dx = 80, dy = window.innerHeight - 140; // dog position
  var facing = 1, state = "idle", stateUntil = 0, nextBark = Date.now() + 7000;
  var audioCtx = null, soundOn = false;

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

  function barkSound() {
    if (!soundOn || !audioCtx) return;
    var t = audioCtx.currentTime;
    [0, 0.22].forEach(function (off) { // two short "woof" bursts, synthesized
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(420, t + off);
      osc.frequency.exponentialRampToValueAtTime(140, t + off + 0.14);
      gain.gain.setValueAtTime(0.0001, t + off);
      gain.gain.exponentialRampToValueAtTime(0.12, t + off + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.16);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t + off); osc.stop(t + off + 0.18);
    });
  }

  function bark() {
    state = "bark"; stateUntil = Date.now() + 900;
    dog.classList.remove("sniffing"); dog.classList.add("barking");
    setBubble("Woof! 🐾", 1300);
    barkSound();
    nextBark = Date.now() + 9000 + Math.random() * 8000;
  }

  // Sound only after a user click (autoplay rules). Toggle button mutes/unmutes.
  window.addEventListener("click", function () {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        soundOn = true;
        if (muteBtn) { muteBtn.textContent = "🔊 Robot dog sound: on"; muteBtn.classList.add("show"); }
        setBubble("Woof! 🐾", 1200); barkSound();
      } catch (e) { /* no audio — bubble still works */ }
    }
  }, { once: false });
  if (muteBtn) muteBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    soundOn = !soundOn;
    muteBtn.textContent = soundOn ? "🔊 Robot dog sound: on" : "🔇 Robot dog sound: off";
    if (soundOn) bark();
  });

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
      var speed = Math.min(0.085, 0.028 + dist / 9000); // easing chase
      dx += vx * speed * 2.2; dy += vy * speed * 2.2;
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

    var bob = 0; // Christin clip carries the motion; no bob/stretch added
    dog.style.setProperty("--face", facing);
    dog.style.transform =
      "translate(" + dx + "px," + (dy - bob) + "px) scaleX(" + facing + ")";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

})();
(function(){['left','right'].forEach(function(s){var c=document.createElement('canvas');c.className='matrix-side';c.id='matrix-'+s;document.body.appendChild(c);var x=c.getContext('2d'),cols,drops;function size(){c.width=c.offsetWidth;c.height=c.offsetHeight;cols=Math.max(1,Math.floor(c.width/18));drops=Array.from({length:cols},function(){return Math.random()*c.height/18})}size();addEventListener('resize',size);addEventListener('load',size);setTimeout(size,300);setTimeout(size,1200);var chars='01アイウエオカキクケコサシスセソタチツテトABCDEF<>[]{}#$%&';var hue=s==='left'?180:40;setInterval(function(){hue=(hue+2)%360;x.fillStyle='rgba(2,6,16,0.18)';x.fillRect(0,0,c.width,c.height);x.font='16px monospace';for(var i=0;i<cols;i++){x.fillStyle='hsl('+((hue+i*7)%360)+',100%,65%)';var ch=chars[Math.floor(Math.random()*chars.length)];x.fillText(ch,i*18,drops[i]*18);if(drops[i]*18>c.height&&Math.random()>.976)drops[i]=0;drops[i]++}},50)})})();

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
    bgBtn.textContent = window.bgPauseRequested() ? "Resume background" : "Pause background";
    document.body.appendChild(bgBtn);
    bgBtn.addEventListener("click", function () {
      if (vid.paused) {
        var p = vid.play(); if (p && p.catch) p.catch(function () {});
        bgBtn.textContent = "Pause background";
        saveLS(LS_BG, "0");
      } else {
        vid.pause();
        bgBtn.textContent = "Resume background";
        saveLS(LS_BG, "1");
      }
    });
  }

  /* 3) back-to-top + font-size control */
  var btt = document.createElement("button");
  btt.id = "back-to-top";
  btt.type = "button";
  btt.className = "site-ctrl";
  btt.setAttribute("aria-label", "Back to top");
  btt.textContent = "Top";
  document.body.appendChild(btt);
  btt.style.display = "none";
  window.addEventListener("scroll", function () {
    btt.style.display = (window.scrollY > 300 ? "block" : "none");
  }, { passive: true });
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
  var fsVal = parseFloat(loadLS(LS_FS)) || 16;
  function applyFs(n) {
    fsVal = n;
    document.documentElement.style.fontSize = n + "px";
    saveLS(LS_FS, String(n));
  }
  if (fsVal !== 16) applyFs(fsVal);
  var fsd1 = document.createElement("button");
  fsd1.type = "button"; fsd1.className = "fs-btn"; fsd1.textContent = "A\u2212"; fsd1.title = "Smaller text"; fsd1.setAttribute("aria-label", "Smaller text");
  fsd1.addEventListener("click", function () { applyFs(Math.max(8, fsVal - 1)); });
  var fsd2 = document.createElement("button");
  fsd2.type = "button"; fsd2.className = "fs-btn"; fsd2.textContent = "A"; fsd2.title = "Reset text size"; fsd2.setAttribute("aria-label", "Reset text size");
  fsd2.addEventListener("click", function () { applyFs(16); });
  var fsd3 = document.createElement("button");
  fsd3.type = "button"; fsd3.className = "fs-btn"; fsd3.textContent = "A+"; fsd3.title = "Larger text"; fsd3.setAttribute("aria-label", "Larger text");
  fsd3.addEventListener("click", function () { applyFs(Math.min(32, fsVal + 1)); });
  fsCtl.appendChild(fsLabel); fsCtl.appendChild(fsd1); fsCtl.appendChild(fsd2); fsCtl.appendChild(fsd3);
  document.body.appendChild(fsCtl);
})();

