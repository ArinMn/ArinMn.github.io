/* Agent Vahagn — real animated video backgrounds, robot dog, cyborg eye-glow.
   Pure JS, no dependencies. The background motion is the video itself. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var mx = window.innerWidth / 2, my = window.innerHeight / 2; // cursor
  var tx = mx, ty = my; // dog target
  var lastMove = Date.now();

  /* ---------- Real video background (poster still shows instantly) ---------- */
  var bgVideo = document.querySelector(".bg-video");
  if (bgVideo && window.BG_VIDEO && !reduced) {
    bgVideo.addEventListener("playing", function () { bgVideo.classList.add("playing"); });
    bgVideo.src = window.BG_VIDEO;
    var playPromise = bgVideo.play();
    if (playPromise && playPromise.catch) playPromise.catch(function () { /* poster remains */ });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) bgVideo.pause();
      else { var p = bgVideo.play(); if (p && p.catch) p.catch(function () {}); }
    });
  }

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
  if (!dog || reduced) return;
  var bubble = document.getElementById("dog-bubble");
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
    tx = Math.max(50, Math.min(window.innerWidth - 90, mx - 70));
    ty = Math.max(90, Math.min(window.innerHeight - 80, my + 26));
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
    dx = Math.max(8, Math.min(window.innerWidth - dogW - 8, dx));
    dy = Math.max(42, Math.min(window.innerHeight - dogH - 8, dy));
    if (bubble && bubble.classList.contains("show")) placeBubble();

    var bob = moving ? Math.abs(Math.sin(now / 90)) * 4 : Math.sin(now / 700) * 1.5;
    dog.style.setProperty("--face", facing);
    dog.style.transform =
      "translate(" + dx + "px," + (dy - bob) + "px) scaleX(" + facing + ")";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- Second robot dog: roams the home page on its own ----------
     The dog from the picture, out in the page: wanders the lower half of
     the viewport on four legs, pauses to sniff the floor, looks around,
     wags its tail, and barks now and then. Independent of the mouse dog. */
  var dog2 = document.getElementById("robot-dog-2");
  if (dog2 && !reduced) {
    var bubble2 = document.getElementById("dog2-bubble");
    var d2x = window.innerWidth * 0.18, d2y = window.innerHeight - 190;
    var d2tx = d2x, d2ty = d2y, d2face = 1;
    var d2state = "pause", d2until = Date.now() + 600, d2last = Date.now();

    function d2size() {
      return { w: dog2.offsetWidth || 132, h: dog2.offsetHeight || 99 };
    }
    function d2clamp() {
      var s = d2size();
      d2x = Math.max(8, Math.min(window.innerWidth - s.w - 8, d2x));
      d2y = Math.max(42, Math.min(window.innerHeight - s.h - 8, d2y));
    }
    function d2placeBubble() {
      if (!bubble2) return;
      var s = d2size(), bubW = bubble2.offsetWidth || 120;
      var anchor = s.w > 110 ? 74 : 54; // matches CSS left/right offsets
      var left, right;
      if (d2face > 0) { left = d2x + anchor; right = left + bubW; }
      else { right = d2x + s.w - anchor; left = right - bubW; }
      bubble2.classList.toggle("flip", left < 8 || right > window.innerWidth - 8);
    }
    function d2bubble(text, ms) {
      if (!bubble2) return;
      bubble2.textContent = text;
      d2placeBubble();
      bubble2.classList.add("show");
      clearTimeout(d2bubble.t);
      d2bubble.t = setTimeout(function () { bubble2.classList.remove("show"); }, ms || 1400);
    }
    function d2pickTarget() {
      var s = d2size();
      // Roam mostly the lower half, like walking on the lab floor.
      var minY = Math.max(120, window.innerHeight * 0.45);
      var maxY = Math.max(minY + 10, window.innerHeight - s.h - 10);
      d2tx = 10 + Math.random() * Math.max(10, window.innerWidth - s.w - 20);
      d2ty = minY + Math.random() * (maxY - minY);
      // Walk a real distance, not a shuffle in place.
      if (Math.hypot(d2tx - d2x, d2ty - d2y) < 180) {
        d2tx = d2x < window.innerWidth / 2
          ? window.innerWidth - s.w - 30 - Math.random() * 160
          : 30 + Math.random() * 160;
      }
      d2state = "walk";
      dog2.classList.add("walking");
      dog2.classList.remove("sniffing", "looking", "barking");
    }
    function d2pause() {
      dog2.classList.remove("walking");
      var roll = Math.random();
      if (roll < 0.42) {           // sniff the floor
        d2state = "sniff"; d2until = Date.now() + 1600 + Math.random() * 1200;
        dog2.classList.add("sniffing");
        if (Math.random() < 0.55) d2bubble("sniff sniff…", 1500);
      } else if (roll < 0.72) {    // look around
        d2state = "look"; d2until = Date.now() + 1400 + Math.random() * 1000;
        dog2.classList.add("looking");
      } else if (roll < 0.85) {    // bark
        d2state = "bark"; d2until = Date.now() + 950;
        dog2.classList.add("barking");
        d2bubble("Woof! 🐾", 1300);
      } else {                     // just stand, tail wagging
        d2state = "idle"; d2until = Date.now() + 900 + Math.random() * 900;
      }
    }
    function d2frame() {
      var now = Date.now();
      var dt = Math.min(50, now - d2last) / 1000; // seconds, tab-switch safe
      d2last = now;
      if (d2state === "walk") {
        var vx = d2tx - d2x, vy = d2ty - d2y;
        var dist = Math.hypot(vx, vy);
        var step = 78 * dt; // steady walking pace, px per second
        if (dist <= Math.max(6, step)) { d2x = d2tx; d2y = d2ty; d2pause(); }
        else {
          d2x += vx / dist * step; d2y += vy / dist * step;
          if (Math.abs(vx) > 8) d2face = vx > 0 ? 1 : -1;
        }
      } else if (now > d2until) {
        dog2.classList.remove("sniffing", "looking", "barking");
        d2pickTarget();
      }
      d2clamp();
      if (bubble2 && bubble2.classList.contains("show")) d2placeBubble();
      var bob = d2state === "walk"
        ? Math.abs(Math.sin(now / 95)) * 4
        : Math.sin(now / 750) * 1.5;
      dog2.style.setProperty("--face", d2face);
      dog2.style.transform =
        "translate(" + d2x + "px," + (d2y - bob) + "px) scaleX(" + d2face + ")";
      requestAnimationFrame(d2frame);
    }
    d2clamp();
    requestAnimationFrame(d2frame);
  }
})();
