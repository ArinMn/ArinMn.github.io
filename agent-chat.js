/* Agent Vahagn website chat box — Step 1 (2026-12-31).
   UI, modes, model selector, attachments, dictation/talk-back shell.
   HONEST STATE: no model weights are bundled or downloaded by this file.
   Browser model loading would download weights into visitor browser cache,
   which conflicts with Arin's cookies-only visitor-storage rule; model
   runtime (Step 2) needs Arin's explicit choice on that conflict, or a
   server/HF inference route. HF Spaces generation is not connected yet. */
(function () {
  "use strict";
  if (document.getElementById("av-chat-launcher")) return;

  var MODELS = [
    { id: "smollm2-360m", name: "SmolLM2-360M", role: "Chat", mb: 260 },
    { id: "qwen25-coder-05b", name: "Qwen2.5-Coder-0.5B", role: "Code / math", mb: 350 },
    { id: "smollm2-135m", name: "SmolLM2-135M", role: "Fast chat", mb: 112 },
    { id: "whisper-tiny", name: "Whisper tiny", role: "Dictation", mb: 75 },
    { id: "kokoro", name: "Kokoro", role: "Voice talk-back", mb: 90 }
  ]; /* total 887 MB of 900 MB budget; 93 MB site reserve untouched */
  var MODES = ["Plan", "Act", "Chat", "Code", "Generate"];

  var css = document.createElement("style");
  css.textContent = [
    "#av-chat-launcher{position:fixed;left:14px;bottom:14px;z-index:2147483001;padding:10px 16px;border-radius:999px;border:1px solid rgba(232,179,75,.7);background:#0b1430;color:#fff;font:700 15px system-ui;cursor:pointer}",
    "#av-chat{position:fixed;left:14px;bottom:64px;z-index:2147483001;width:min(94vw,430px);max-height:min(78vh,640px);display:none;flex-direction:column;background:rgba(8,14,34,.96);border:1px solid rgba(232,179,75,.65);border-radius:18px;color:#eaf0ff;font:14px/1.45 system-ui;box-shadow:0 24px 60px rgba(0,0,0,.6)}",
    "#av-chat.open{display:flex}",
    "#av-chat header{position:static;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.14);background:none;backdrop-filter:none}",
    "#av-chat .av-title{font-weight:800;color:#fff}",
    "#av-chat button{cursor:pointer}",
    "#av-chat .av-modes{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px 0}",
    "#av-chat .av-modes button,#av-chat .av-row button{border:1px solid rgba(232,179,75,.55);background:#12204d;color:#dfe8ff;border-radius:999px;padding:6px 12px;font-weight:700}",
    "#av-chat .av-modes button[aria-pressed=true]{background:#e8b34b;color:#101736}",
    "#av-chat .av-row{display:flex;gap:6px;align-items:center;padding:10px 12px 0;flex-wrap:wrap}",
    "#av-chat select{background:#12204d;color:#fff;border:1px solid rgba(232,179,75,.55);border-radius:10px;padding:6px}",
    "#av-log{overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;min-height:120px}",
    "#av-log .av-msg{background:rgba(255,255,255,.07);border-radius:12px;padding:8px 10px;white-space:pre-wrap;word-break:break-word}",
    "#av-log .av-msg.me{background:rgba(64,110,255,.25);align-self:flex-end}",
    "#av-attach{padding:0 12px;font-size:12px;color:#b9c6ee}",
    "#av-chat form{display:flex;gap:6px;padding:12px;border-top:1px solid rgba(255,255,255,.14)}",
    "#av-input{flex:1;resize:none;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:#0d1738;color:#fff;padding:9px;font:14px system-ui}",
    "#av-chat form button{border:1px solid rgba(232,179,75,.55);background:#12204d;color:#fff;border-radius:12px;padding:0 12px;font-weight:700}"
  ].join("\n");
  document.head.appendChild(css);

  var launcher = document.createElement("button");
  launcher.id = "av-chat-launcher"; launcher.type = "button";
  launcher.textContent = "Agent Vahagn";
  launcher.setAttribute("aria-haspopup", "dialog");

  var panel = document.createElement("section");
  panel.id = "av-chat"; panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Agent Vahagn chat");
  panel.innerHTML =
    "<header><span class='av-title'>Agent Vahagn</span>" +
    "<button type='button' id='av-close' aria-label='Close chat'>✕</button></header>" +
    "<div class='av-modes' role='group' aria-label='Mode'></div>" +
    "<div class='av-row'><label>Model <select id='av-model'></select></label>" +
    "<button type='button' id='av-load'>Load model</button></div>" +
    "<div id='av-log' aria-live='polite'></div>" +
    "<div id='av-attach'></div>" +
    "<form id='av-form'>" +
    "<button type='button' id='av-attach-btn' title='Attach file'>📎</button>" +
    "<input type='file' id='av-file' hidden multiple accept='image/*,audio/*,video/*,.txt,.md,.csv,.json,.js,.py,.html,.css,.pdf'>" +
    "<button type='button' id='av-mic' title='Dictation'>🎤</button>" +
    "<textarea id='av-input' rows='2' placeholder='Message Agent Vahagn…'></textarea>" +
    "<button type='submit'>Send</button></form>";

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  var mode = "Chat", attachments = [];
  var log = panel.querySelector("#av-log");
  var input = panel.querySelector("#av-input");
  var modelSel = panel.querySelector("#av-model");
  MODELS.forEach(function (m) {
    var o = document.createElement("option");
    o.value = m.id; o.textContent = m.name + " — " + m.role + " (" + m.mb + " MB)";
    modelSel.appendChild(o);
  });
  var modesBox = panel.querySelector(".av-modes");
  MODES.forEach(function (name) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = name;
    b.setAttribute("aria-pressed", name === mode ? "true" : "false");
    b.addEventListener("click", function () {
      mode = name;
      modesBox.querySelectorAll("button").forEach(function (x) {
        x.setAttribute("aria-pressed", x.textContent === mode ? "true" : "false");
      });
      if (mode === "Code") modelSel.value = "qwen25-coder-05b";
      if (mode === "Chat" || mode === "Plan" || mode === "Act") modelSel.value = "smollm2-360m";
      say("Mode: " + mode + (mode === "Generate"
        ? " — picture/audio/video generation via Hugging Face Spaces (not connected yet, next step)."
        : mode === "Act" ? " — actions will require your approval before anything runs." : ""));
    });
    modesBox.appendChild(b);
  });

  function say(text, mine) {
    var d = document.createElement("div");
    d.className = "av-msg" + (mine ? " me" : "");
    d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  function speak(text) { /* talk-back shell; Kokoro replaces this in model step */
    try {
      var u = new SpeechSynthesisUtterance(text);
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { /* voice unavailable */ }
  }

  launcher.addEventListener("click", function () {
    panel.classList.toggle("open");
    if (panel.classList.contains("open") && !log.children.length) {
      say("Agent Vahagn chat box, Step 1. Pick a mode and model. " +
          "Model runtime is not loaded yet: loading a model in the browser would " +
          "download its weights to the visitor, which conflicts with the cookies-only rule.");
    }
    input.focus();
  });
  panel.querySelector("#av-close").addEventListener("click", function () {
    panel.classList.remove("open");
  });

  panel.querySelector("#av-load").addEventListener("click", function () {
    var m = MODELS.filter(function (x) { return x.id === modelSel.value; })[0];
    say(m.name + " (" + m.mb + " MB) is in the selector, but not loaded. " +
        "No weights were downloaded. Step 2 decides: browser download to visitor cache, " +
        "or server/Hugging Face inference with cookies only.");
  });

  var fileInput = panel.querySelector("#av-file");
  panel.querySelector("#av-attach-btn").addEventListener("click", function () { fileInput.click(); });
  fileInput.addEventListener("change", function () {
    attachments = Array.prototype.slice.call(fileInput.files || []);
    var names = attachments.map(function (f) {
      return f.name + " (" + Math.max(1, Math.round(f.size / 1024)) + " KB, " + (f.type || "file") + ")";
    });
    panel.querySelector("#av-attach").textContent =
      names.length ? "Attached: " + names.join(", ") : "";
    attachments.forEach(function (f) {
      if (/^text\/|\.(txt|md|csv|json|js|py|html|css)$/i.test(f.type + " " + f.name)) {
        f.text().then(function (t) {
          say("Text extracted from " + f.name + " (" + t.length + " chars). " +
              "It will be sent to the model once the runtime step is connected.");
        }).catch(function () {});
      } else {
        say(f.name + ": received. Picture/audio/video processing runs in the " +
            "vision/Whisper/HF step; nothing was uploaded anywhere.");
      }
    });
  });

  panel.querySelector("#av-mic").addEventListener("click", function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { say("Dictation: browser speech recognition unavailable here. Whisper tiny is the planned dictation model (not loaded yet)."); return; }
    var rec = new SR(); rec.interimResults = false;
    rec.onresult = function (e) { input.value += e.results[0][0].transcript; input.focus(); };
    rec.onerror = function () { say("Dictation stopped (microphone permission or browser limit)."); };
    rec.start(); say("Listening… (browser dictation shell; Whisper tiny replaces it in the model step)");
  });

  panel.querySelector("#av-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text && !attachments.length) return;
    if (text) say(text, true);
    input.value = "";
    var reply = mode === "Generate"
      ? "Generate mode: Hugging Face Spaces picture/audio/video generation is not connected yet (next step). Nothing was sent."
      : "Received in " + mode + " mode. The selected model is not loaded yet, so I will not fake an answer. " +
        "Connect the model runtime in Step 2 and this same box answers for real.";
    say(reply); speak(reply);
  });
})();
