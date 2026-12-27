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
    window.location.href = "mailto:arinmenachkanian@yahoo.com?subject=" +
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

  function setBubble(text, ms) {
    if (!bubble) return;
    bubble.textContent = text;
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

    var bob = moving ? Math.abs(Math.sin(now / 90)) * 4 : Math.sin(now / 700) * 1.5;
    dog.style.setProperty("--face", facing);
    dog.style.transform =
      "translate(" + dx + "px," + (dy - bob) + "px) scaleX(" + facing + ")";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
