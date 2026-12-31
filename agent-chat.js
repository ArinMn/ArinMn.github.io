/* Agent Vahagn website chat box — Step 2 + fixed bottom tab-style bar (2026-12-31).
   Dictation, voice + gender selectors, talk-back, file upload with
   picture/audio/video previews, attachments, API/MCP/HF endpoint wiring.
   HONEST STATE: no model weights bundled/downloaded; no secrets in page.
   Chat/Generate/Upload only send when visitor/owner configures an HTTPS
   endpoint in Connections (session-only). Otherwise nothing is sent and
   no answer is faked. Browser model loading would download weights to
   visitor cache, conflicting with cookies-only rule — pending Arin choice.
   Chat translation (Arin 2026-12-31): UI labels + messages follow the
   top language selector; originals preserved (hover shows original,
   English restores it; history/draft survive selector reload).
   Voice language (Arin 2026-12-31): dictation + talk-back follow the
   selected language; voice list is filtered to that language when the
   browser has such voices (gender filter/selection preserved), and
   talk-back speaks the translated text in that language.
   Extras (Arin 2026-12-31): streaming + Stop, persistent history/memory,
   markdown/code preview+run, online search + citations, image/video/
   audio generation hooks, vision attachments, canvas/artifacts, deep
   research, share/export, regenerate/edit, thinking popup menu
   (Off/Low/Medium/High, tab colors; sent to endpoint, only models
   that support thinking use it). All inference/search/generation
   still needs a configured HTTPS endpoint — nothing faked. */
(function () {
  "use strict";
  if (document.getElementById("av-chat-launcher")) return;
  var MODELS = [
    { id: "smollm2-360m", name: "SmolLM2-360M", role: "Chat", mb: 260 },
    { id: "qwen25-coder-05b", name: "Qwen2.5-Coder-0.5B", role: "Code / math", mb: 350 },
    { id: "smollm2-135m", name: "SmolLM2-135M", role: "Fast chat", mb: 112 },
    { id: "whisper-tiny", name: "Whisper tiny", role: "Dictation", mb: 75 },
    { id: "kokoro", name: "Kokoro", role: "Voice talk-back", mb: 90 }
  ]; /* 887/900 MB budget, 93 MB reserve untouched */
  var MODES = ["Plan", "Act", "Chat", "Code", "Generate"];
  var FEMALE = /female|woman|zira|samantha|victoria|karen|moira|fiona|veena|aria|jenny|sara|elena|lucia|paulina|amelie|anna|katja|yuki|mei|priya|zira/i;
  var MALE = /male|man|david|daniel|alex|fred|jorge|diego|thomas|yuri|kenji|ravi|george|ryan|christopher|eric/i;

  /* Fixed bottom bar + panel, tab-matching style (Arin 2026-12-31):
     dark-blue glossy gradient, 2px gold outline, gold lettering,
     cyan hover — same as FINAL top tabs in styles.css. position:fixed
     keeps it visible at bottom on every page while scrolling. */
  var TAB_BG = "linear-gradient(180deg,#1c2f63 0%,#101f49 50%,#0a1433 100%)";
  var TAB_BG_HOVER = "linear-gradient(180deg,#2a4490 0%,#16295e 50%,#0d1a42 100%)";
  var css = document.createElement("style");
  css.textContent = [
    "#av-chat-launcher{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:2147483001;width:min(calc(100vw - 150px),720px);min-height:48px;padding:10px 20px;border-radius:999px;border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;-webkit-text-fill-color:#ffd97a;font:800 15px system-ui;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 14px rgba(47,216,232,.30),0 8px 22px rgba(0,0,0,.55);text-align:center}",
    "#av-chat-launcher:hover,#av-chat-launcher:focus-visible{background:" + TAB_BG_HOVER + ";color:#2fd8e8;-webkit-text-fill-color:#2fd8e8}",
    "#av-chat{position:fixed;left:50%;transform:translateX(-50%);bottom:74px;z-index:2147483001;width:min(calc(100vw - 40px),720px);height:min(72dvh,680px);max-height:min(72dvh,680px);display:none;flex-direction:column;overflow:hidden;background:" + TAB_BG + ";border:2px solid rgba(232,185,62,.9);border-radius:20px;color:#eaf0ff;font:14px/1.45 system-ui;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 22px rgba(47,216,232,.35),0 24px 60px rgba(0,0,0,.65)}",
    "#av-chat .av-topbar{display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid rgba(232,185,62,.45);flex-wrap:wrap;flex:0 0 auto}",
    "#av-chat .av-topbar .av-title{font-size:15px;white-space:nowrap}",
    "#av-chat .av-topbar select{padding:5px 6px;border-radius:999px;font-weight:700;font-size:12.5px;min-width:0}",
    "#av-model{flex:1 1 150px;max-width:280px}#av-mode{flex:0 1 104px}",
    "#av-chat .av-topbtn{border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;border-radius:999px;padding:5px 10px;font-weight:800;font-size:12.5px;white-space:nowrap;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}",
    "#av-chat .av-topbtn:hover{background:" + TAB_BG_HOVER + ";color:#2fd8e8}",
    "#av-settings{display:none;position:absolute;inset-inline:8px;top:52px;bottom:74px;z-index:6;overflow-y:auto;scrollbar-width:none;border:2px solid rgba(232,185,62,.9);border-radius:16px;background:" + TAB_BG + ";padding:4px 2px 12px;box-shadow:0 18px 44px rgba(0,0,0,.6)}",
    "#av-settings.open{display:block}#av-settings::-webkit-scrollbar{display:none}",
    "#av-settings .av-set-title{font-weight:800;color:#ffd97a;padding:8px 12px 0}",
    "#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings{background:linear-gradient(180deg,#1c2f63 0%,#101f49 50%,#0a1433 100%)!important;border:2px solid rgba(232,185,62,.9)!important}",
    "@media(max-width:640px) and (orientation:portrait){#av-settings{top:96px;bottom:70px}}",
    "#av-chat #av-thinking-menu{bottom:auto;top:calc(100% + 6px)}",
    "#av-chat.open{display:flex}",
    "#av-chat header{position:static;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid rgba(232,185,62,.45);background:none}",
    "#av-chat .av-title{font-weight:800;color:#ffd97a}",
    "#av-chat button{cursor:pointer}",
    "#av-chat .av-modes{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px 0}",
    "#av-chat .av-modes button,#av-chat .av-row button{border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;border-radius:999px;padding:6px 11px;font-weight:800;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 10px rgba(47,216,232,.25)}",
    "#av-chat .av-modes button:hover,#av-chat .av-row button:hover,#av-chat form button:hover{background:" + TAB_BG_HOVER + ";color:#2fd8e8}",
    "#av-chat .av-modes button[aria-pressed=true]{background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%);color:#fff}",
    "#av-chat .av-row{display:flex;gap:6px;align-items:center;padding:8px 12px 0;flex-wrap:wrap;font-size:13px}",
    "#av-chat select,#av-chat input[type=url]{background:#101f49;color:#fff;border:2px solid rgba(232,185,62,.75);border-radius:10px;padding:6px;max-width:100%}",
    "#av-chat details{padding:8px 12px 0;font-size:13px}",
    "#av-chat details input{width:100%;margin:4px 0;box-sizing:border-box}",
    "#av-log{overflow-y:auto;scrollbar-width:none;padding:12px;display:flex;flex-direction:column;gap:8px;flex:1 1 auto;min-height:0}",
    "#av-log::-webkit-scrollbar{display:none}",
    "#av-attach{flex:0 1 auto;max-height:110px;overflow-y:auto}",
    "#av-chat form{flex:0 0 auto;align-items:center}",
    "#av-chat form button{flex:0 0 auto}#av-input{flex:1 1 auto;height:40px}",
    "#av-log .av-msg{background:rgba(255,255,255,.07);border-radius:12px;padding:8px 10px;white-space:pre-wrap;word-break:break-word}",
    "#av-log .av-msg.me{background:rgba(64,110,255,.25);align-self:flex-end}",
    "#av-attach{padding:0 12px;font-size:12px;color:#b9c6ee;display:flex;gap:8px;flex-wrap:wrap}",
    "#av-attach figure{margin:0;max-width:120px}#av-attach img,#av-attach video{max-width:120px;max-height:90px;border-radius:8px;display:block}",
    "#av-attach figcaption{word-break:break-all}#av-attach audio{width:170px}",
    "#av-chat form{display:flex;gap:6px;padding:12px;border-top:1px solid rgba(232,185,62,.45)}",
    "#av-input{flex:1;resize:none;border-radius:12px;border:2px solid rgba(232,185,62,.75);background:#0a1433;color:#fff;padding:9px;font:14px system-ui;min-width:0}",
    "#av-input:focus{outline:2px solid #2fd8e8;border-color:#2fd8e8}",
    "#av-chat form button{border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;border-radius:999px;padding:0 13px;font-weight:800;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}",
    "#av-mic.listening{background:#b3261e!important;color:#fff}",
    "/* RTL mirroring (Arin 2026-12-31): fa/ar flip attachment (+), upload, dictation and Send sides */",
    "#av-chat[dir=rtl],#av-chat-launcher[dir=rtl]{direction:rtl;text-align:right}",
    "#av-chat[dir=rtl] form,#av-chat[dir=rtl] .av-modes,#av-chat[dir=rtl] .av-row,#av-chat[dir=rtl] header,#av-chat[dir=rtl] #av-attach{direction:rtl}",
    "#av-chat[dir=rtl] #av-input{direction:rtl;text-align:right}",
    "#av-chat[dir=ltr] #av-input{direction:ltr;text-align:left}",
    "#av-log .av-msg pre{background:#0a1433;border:1px solid rgba(232,185,62,.5);border-radius:10px;padding:8px;overflow:auto;white-space:pre}",
    "#av-log .av-msg code{font-family:ui-monospace,monospace}",
    "#av-log .av-msg a{color:#2fd8e8}",
    "#av-log .av-tools{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}",
    "#av-log .av-tools button,.av-toolbar button{border:1px solid rgba(232,185,62,.8);background:"+TAB_BG+";color:#ffd97a;border-radius:999px;padding:3px 9px;font-size:12px;font-weight:700}",
    ".av-toolbar{display:flex;gap:5px;flex-wrap:wrap;padding:8px 12px 0;align-items:center;font-size:13px}",
    "#av-canvas{display:none;margin:8px 12px;border:2px solid rgba(232,185,62,.9);border-radius:14px;background:#0a1433;padding:8px}",
    "#av-canvas.open{display:block}#av-canvas iframe{width:100%;height:260px;border:0;background:#fff;border-radius:10px}",
    "#av-canvas pre{overflow:auto;max-height:200px;white-space:pre-wrap}",
    "#av-thinking-wrap{position:relative}",
    "#av-thinking-menu{display:none;position:absolute;bottom:calc(100% + 6px);inset-inline-start:0;z-index:5;min-width:170px;padding:6px;border-radius:14px;border:2px solid rgba(232,185,62,.9);background:"+TAB_BG+";box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 14px rgba(47,216,232,.30),0 8px 22px rgba(0,0,0,.55)}",
    "#av-thinking-menu.open{display:block}",
    "#av-thinking-menu button{display:block;width:100%;text-align:start;border:0;background:none;color:#ffd97a;padding:8px 10px;border-radius:10px;font-weight:800;cursor:pointer}",
    "#av-thinking-menu button:hover{background:"+TAB_BG_HOVER+";color:#2fd8e8}",
    "#av-thinking-menu button[aria-checked=true]{background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%);color:#fff}",
    "#av-stop{display:none}#av-stop.on{display:inline-block;background:#b3261e!important;color:#fff}",
    "@media(max-width:640px) and (orientation:portrait){#av-chat-launcher{bottom:10px;width:calc(100vw - 136px)}#av-chat{bottom:66px;width:calc(100vw - 20px);height:62dvh;max-height:62dvh}#av-model{flex-basis:118px}#av-chat .av-topbar{gap:5px;padding:7px 8px}#av-chat .av-topbtn{padding:5px 8px}}",
    "@media(max-height:500px) and (orientation:landscape){#av-chat{bottom:66px;width:min(calc(100vw - 24px),720px);height:min(calc(100dvh - 96px),520px);max-height:calc(100dvh - 96px)}#av-settings{top:48px;bottom:66px}}",
    "/* Beat styles.css repeated-ID overrides (chat-first sizing) */",
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{overflow:hidden!important;height:min(72dvh,680px)!important;max-height:min(72dvh,680px)!important}",
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat>*{flex-shrink:1!important}",
    "#av-log#av-log#av-log#av-log#av-log#av-log#av-log#av-log#av-log{flex:1 1 auto!important;min-height:0!important}",
    "@media(max-width:640px) and (orientation:portrait){#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{width:calc(100vw - 20px)!important;height:62dvh!important;max-height:62dvh!important;bottom:66px!important}}",
    "@media(max-height:500px) and (orientation:landscape){#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:min(calc(100dvh - 96px),520px)!important;max-height:calc(100dvh - 96px)!important;bottom:66px!important}}"
  ].join("\n");
  document.head.appendChild(css);

  var launcher = document.createElement("button");
  launcher.id = "av-chat-launcher"; launcher.type = "button";
  launcher.textContent = "Agent Vahagn — Message…"; launcher.setAttribute("aria-haspopup", "dialog");

  var panel = document.createElement("section");
  panel.id = "av-chat"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Agent Vahagn chat");
  panel.innerHTML =
    "<header class='av-topbar'><span class='av-title'>Agent Vahagn</span>" +
    "<select id='av-model' aria-label='Model'></select>" +
    "<select id='av-mode' aria-label='Mode'></select>" +
    "<button type='button' class='av-topbtn' id='av-new' title='New chat'>＋ New</button>" +
    "<button type='button' class='av-topbtn' id='av-history-btn' title='History'>History</button>" +
    "<button type='button' class='av-topbtn' id='av-settings-btn' title='Settings' aria-label='Settings' aria-expanded='false'>⚙</button>" +
    "<button type='button' class='av-topbtn' id='av-close' aria-label='Close chat'>✕</button></header>" +
    "<div id='av-log' aria-live='polite'></div><div id='av-attach'></div>" +
    "<div id='av-canvas'><strong>Canvas / artifact</strong> <button type='button' id='av-canvas-close'>✕</button><div id='av-canvas-body'></div></div>" +
    "<div id='av-settings' role='group' aria-label='Settings'><div class='av-set-title'>Settings</div>" +
    "<div class='av-row'><button type='button' id='av-load'>Load model</button></div>" +
    "<div class='av-toolbar'><button type='button' id='av-memory-btn'>Memory</button><button type='button' id='av-canvas-btn'>Canvas</button><button type='button' id='av-share'>Share</button><button type='button' id='av-export'>Export</button><button type='button' id='av-regen'>↻ Regenerate</button><button type='button' id='av-stop'>■ Stop</button></div>" +
    "<div class='av-row'><label><input type='checkbox' id='av-search' checked> Online search</label><label><input type='checkbox' id='av-deep'> Deep research</label>" +
    "<span id='av-thinking-wrap'><button type='button' id='av-thinking-btn' aria-haspopup='menu' aria-expanded='false'>Thinking: Off ▾</button>" +
    "<span id='av-thinking-menu' role='menu' aria-label='Thinking level'></span></span>" +
    "<label>Generate <select id='av-gen-kind'><option value='image'>Picture</option><option value='video'>Video</option><option value='audio'>Audio</option></select></label></div>" +
    "<div class='av-row'><label>Voice gender <select id='av-gender'><option value='any'>Any</option><option value='female'>Female</option><option value='male'>Male</option></select></label>" +
    "<label>Voice <select id='av-voice'></select></label><button type='button' id='av-test-voice'>Test voice</button>" +
    "<label><input type='checkbox' id='av-talk' checked> Talk back</label></div>" +
    "<details><summary>Connections (API / MCP / Hugging Face)</summary>" +
    "<label>Chat API endpoint<input type='url' id='av-api' placeholder='https://…/chat'></label>" +
    "<label>HF Generate endpoint<input type='url' id='av-hf' placeholder='https://…/generate'></label>" +
    "<label>MCP endpoint<input type='url' id='av-mcp' placeholder='https://…/mcp'></label>" +
    "<label>Web search endpoint<input type='url' id='av-search-url' placeholder='https://…/search'></label>" +
    "<label>File upload endpoint<input type='url' id='av-upload-url' placeholder='https://…/upload'></label>" +
    "<div>HTTPS only. No API keys in this page — endpoints must hold secrets server-side, validate tools, rate-limit, and require approval for Act.</div></details></div>" +
    "<form id='av-form'>" +
    "<button type='button' id='av-attach-btn' title='Attach picture, audio, video or file' aria-label='Attach picture, audio, video or file'>＋ 📎</button>" +
    "<input type='file' id='av-file' hidden multiple accept='image/*,audio/*,video/*,.txt,.md,.csv,.json,.js,.py,.html,.css,.pdf,.doc,.docx,.zip'>" +
    "<button type='button' id='av-upload-btn' title='Upload attached files' aria-label='Upload attached files'>⬆</button>" +
    "<button type='button' id='av-mic' title='Dictation' aria-label='Dictation'>🎤</button>" +
    "<textarea id='av-input' rows='1' placeholder='Message Agent Vahagn…'></textarea>" +
    "<button type='submit'>Send</button></form>";
  document.body.appendChild(launcher); document.body.appendChild(panel);
  document.body.style.paddingBottom = "84px";

  var mode = "Chat", attachments = []; /* {file,text,url} */
  var log = panel.querySelector("#av-log"), input = panel.querySelector("#av-input");
  var modelSel = panel.querySelector("#av-model"), voiceSel = panel.querySelector("#av-voice");
  var genderSel = panel.querySelector("#av-gender"), talkBox = panel.querySelector("#av-talk");
  var attachBox = panel.querySelector("#av-attach"), fileInput = panel.querySelector("#av-file");

  /* Follow site language selector: fa/ar are RTL, so attachment (+),
     upload, dictation and Send mirror to opposite sides; input and
     messages align right. Other languages stay LTR. */
  var RTL_LANGS = { fa: 1, ar: 1, he: 1, ur: 1 };
  var SPEECH_LANGS = { en: "en-US", hy: "hy-AM", fa: "fa-IR", es: "es-ES", fr: "fr-FR", de: "de-DE", ru: "ru-RU", ar: "ar-SA", "zh-CN": "zh-CN", ja: "ja-JP",
    hi: "hi-IN", pt: "pt-BR", it: "it-IT", ko: "ko-KR", tr: "tr-TR", nl: "nl-NL", pl: "pl-PL", uk: "uk-UA", vi: "vi-VN", th: "th-TH" };
  function siteLang() {
    try { return localStorage.getItem("site-lang") || document.documentElement.lang || "en"; }
    catch (e) { return document.documentElement.lang || "en"; }
  }
  function applyChatDir() {
    var lang = siteLang(), rtl = !!RTL_LANGS[lang] || document.documentElement.dir === "rtl";
    panel.dir = rtl ? "rtl" : "ltr";
    launcher.dir = rtl ? "rtl" : "ltr";
    input.dir = rtl ? "rtl" : "ltr";
    panel.lang = lang; launcher.lang = lang;
    return lang;
  }
  applyChatDir();
  if (window.MutationObserver) {
    new MutationObserver(applyChatDir).observe(document.documentElement, { attributes: true, attributeFilter: ["dir", "lang"] });
  }
  window.addEventListener("storage", function (e) { if (e.key === "site-lang") applyChatDir(); });

  MODELS.forEach(function (m) {
    var o = document.createElement("option"); o.value = m.id;
    o.textContent = m.name + " — " + m.role + " (" + m.mb + " MB)"; modelSel.appendChild(o);
  });
  var modeSel = panel.querySelector("#av-mode");
  MODES.forEach(function (name) {
    var o = document.createElement("option"); o.value = name; o.textContent = name;
    modeSel.appendChild(o);
  });
  modeSel.value = mode;
  modeSel.addEventListener("change", function () {
    mode = modeSel.value;
    if (mode === "Code") modelSel.value = "qwen25-coder-05b";
    if (mode === "Chat" || mode === "Plan" || mode === "Act") modelSel.value = "smollm2-360m";
    say("Mode: " + mode + (mode === "Generate" ? " — picture/audio/video via HF endpoint in Settings." :
      mode === "Act" ? " — you will be asked to approve before anything is sent to MCP/API." : ""));
  });
  var settingsBox = panel.querySelector("#av-settings");
  var settingsBtn = panel.querySelector("#av-settings-btn");
  settingsBtn.addEventListener("click", function () {
    var open = settingsBox.classList.toggle("open");
    settingsBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });

  var history = [];
  try { history = JSON.parse(localStorage.getItem("av-chat-history") || sessionStorage.getItem("av-chat-history") || "[]"); } catch (e) {}
  function saveHistory() {
    try { localStorage.setItem("av-chat-history", JSON.stringify(history.slice(-200))); } catch (e) {}
  }
  function esc(t){return String(t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function renderMarkdown(text){
    var parts=String(text).split(/```(\w*)\n?([\s\S]*?)```/g), out="";
    for(var i=0;i<parts.length;i+=3){
      var seg=esc(parts[i]||"")
        .replace(/^### (.*)$/gm,"<h4>$1</h4>").replace(/^## (.*)$/gm,"<h3>$1</h3>").replace(/^# (.*)$/gm,"<h3>$1</h3>")
        .replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/`([^`]+)`/g,"<code>$1</code>")
        .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/^[-*] (.*)$/gm,"• $1").replace(/\n/g,"<br>");
      out+=seg;
      if(i+2<parts.length){
        var lang=parts[i+1]||"code", code=parts[i+2]||"";
        out+="<pre data-lang='"+esc(lang)+"'><code>"+esc(code)+"</code></pre>"+
          "<span class='av-tools'><button type='button' data-av-act='copy'>Copy code</button>"+
          "<button type='button' data-av-act='run'>▶ Run / preview</button>"+
          "<button type='button' data-av-act='canvas'>Open in canvas</button></span>";
      }
    }
    return out;
  }
  function say(text, mine, restoring) {
    var d = document.createElement("div"); d.className = "av-msg" + (mine ? " me" : "");
    d.dataset.avOrig = text; d.innerHTML = renderMarkdown(text);
    if (mine) {
      var tb=document.createElement("span"); tb.className="av-tools";
      var eb=document.createElement("button"); eb.type="button"; eb.textContent="✎ Edit";
      eb.addEventListener("click",function(){ input.value=d.dataset.avOrig; input.focus(); });
      tb.appendChild(eb); d.appendChild(tb);
    }
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    if (!restoring) { history.push({ t: text, me: !!mine }); saveHistory(); }
    translateEl(d);
    return d;
  }
  function updateMsg(d, text){
    d.dataset.avOrig=text; d.innerHTML=renderMarkdown(text);
    log.scrollTop=log.scrollHeight;
  }
  /* Chat translation following top language selector. Originals kept
     in data-av-orig; English restores them, other languages translate
     from the original (never from a translation). Same free endpoint
     as page translator; cache per language. */
  var trCache = {};
  function trFetch(text, lang) {
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" +
      encodeURIComponent(lang) + "&dt=t&q=" + encodeURIComponent(text);
    var get = window.fetch ? fetch(url).then(function (r) { return r.json(); })
      : new Promise(function (res, rej) { var x = new XMLHttpRequest();
          x.open("GET", url, true);
          x.onreadystatechange = function () { if (x.readyState === 4) {
            if (x.status === 200) { try { res(JSON.parse(x.responseText)); } catch (e) { rej(e); } }
            else rej(new Error(x.status)); } };
          x.onerror = rej; x.send(); });
    return get.then(function (data) {
      return (data[0] || []).map(function (seg) { return seg[0]; }).join("");
    });
  }
  function translateText(text, lang) {
    if (!text || !text.trim() || lang === "en") return Promise.resolve(text);
    var key = lang + "\n" + text;
    if (trCache[key]) return Promise.resolve(trCache[key]);
    try {
      var stored = JSON.parse(localStorage.getItem("tr-cache-chat-" + lang) || "{}");
      if (stored[text]) { trCache[key] = stored[text]; return Promise.resolve(stored[text]); }
    } catch (e) {}
    return trFetch(text, lang).then(function (out) {
      out = out || text; trCache[key] = out;
      try {
        var c = JSON.parse(localStorage.getItem("tr-cache-chat-" + lang) || "{}");
        c[text] = out; localStorage.setItem("tr-cache-chat-" + lang, JSON.stringify(c));
      } catch (e) {}
      return out;
    }).catch(function () { return text; });
  }
  function translateEl(el) {
    var orig = el.dataset.avOrig;
    if (orig == null) return;
    var lang = siteLang();
    if (lang === "en") { el.innerHTML = renderMarkdown(orig); el.removeAttribute("title"); return; }
    translateText(orig, lang).then(function (out) {
      if (siteLang() !== lang) return;
      el.innerHTML = renderMarkdown(out);
      if (out !== orig) el.title = orig; /* hover = preserved original */
    });
  }
  function collectLabels() {
    var els = [];
    [launcher, panel].forEach(function (root) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          var par = n.parentElement;
          if (!par || par.closest("#av-log,#av-attach,#av-model,#av-mode,#av-voice,.av-title")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      while (walker.nextNode()) els.push(walker.currentNode);
    });
    return els;
  }
  var labelNodes = collectLabels();
  labelNodes.forEach(function (n) { n.avOrig = n.nodeValue; });
  var attrEls = [];
  [launcher, panel].forEach(function (root) {
    root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(function (el) {
      if (el.closest("#av-log,#av-attach")) return;
      ["placeholder", "title", "aria-label"].forEach(function (a) {
        if (el.getAttribute(a) && el.getAttribute(a).indexOf("https://") !== 0) attrEls.push({ el: el, attr: a, orig: el.getAttribute(a) });
      });
    });
  });
  function translateChat() {
    var lang = siteLang();
    labelNodes.forEach(function (n) {
      var orig = n.avOrig, core = orig.trim();
      if (lang === "en" || !core) { n.nodeValue = orig; return; }
      translateText(core, lang).then(function (out) {
        if (siteLang() === lang) n.nodeValue = orig.replace(core, out);
      });
    });
    attrEls.forEach(function (x) {
      if (lang === "en") { x.el.setAttribute(x.attr, x.orig); return; }
      translateText(x.orig, lang).then(function (out) {
        if (siteLang() === lang) x.el.setAttribute(x.attr, out);
      });
    });
    log.querySelectorAll(".av-msg").forEach(translateEl);
  }
  var lastLang = siteLang();
  setInterval(function () {
    var l = siteLang();
    if (l !== lastLang) { lastLang = l; applyChatDir(); translateChat(); fillVoices(); }
  }, 500);
  /* Restore history + draft across selector reload, then translate. */
  history.forEach(function (h) { say(h.t, h.me, true); });
  try { input.value = sessionStorage.getItem("av-chat-draft") || ""; } catch (e) {}
  input.addEventListener("input", function () {
    try { sessionStorage.setItem("av-chat-draft", input.value); } catch (e) {}
  });
  translateChat();

  /* Voice + gender selector (browser voices now; Kokoro replaces in
     model step). Voice follows the top language selector (Arin
     2026-12-31): the list is filtered to voices for the selected
     language when the browser has any, the gender filter/selection
     is preserved across language changes and selector reloads, and
     talk-back speaks the text translated into that language. If the
     browser has no voice for the language (e.g. Armenian on many
     systems), the gender-filtered list stays as fallback and the
     utterance language is still set to the selected language. */
  function genderOf(v) { return FEMALE.test(v.name) ? "female" : MALE.test(v.name) ? "male" : "any"; }
  function baseLangCode(code) {
    return String(code || "").toLowerCase().replace(/_/g, "-").split("-")[0];
  }
  function voiceLangMatches(voiceLang, siteLanguage) {
    var v = String(voiceLang || "").toLowerCase().replace(/_/g, "-");
    var s = String(siteLanguage || "").toLowerCase().replace(/_/g, "-");
    if (!v || !s) return false;
    if (baseLangCode(s) === "zh") return /^(zh|cmn|yue)(-|$)/.test(v);
    return baseLangCode(v) === baseLangCode(s);
  }
  function genderMatches(v, want) {
    return want === "any" || genderOf(v) === want || genderOf(v) === "any";
  }
  /* Restore gender/voice/talk-back across selector reload. */
  try {
    var savedGender = sessionStorage.getItem("av-gender");
    if (savedGender === "female" || savedGender === "male" || savedGender === "any") genderSel.value = savedGender;
    var savedTalk = sessionStorage.getItem("av-talk");
    if (savedTalk != null) talkBox.checked = savedTalk === "1";
  } catch (e) {}
  function fillVoices() {
    var voices = [];
    try { voices = speechSynthesis.getVoices() || []; } catch (e) {}
    var want = genderSel.value, keep = voiceSel.value;
    try { keep = keep || sessionStorage.getItem("av-voice") || ""; } catch (e) {}
    var lang = siteLang();
    var byGender = voices.filter(function (v) { return genderMatches(v, want); });
    var byLang = byGender.filter(function (v) { return voiceLangMatches(v.lang, lang); });
    /* Prefer/filter to selected language; fall back to gender list
       only when browser has no voice for that language+gender. */
    var list = byLang.length ? byLang : byGender;
    voiceSel.innerHTML = "";
    list.forEach(function (v) {
      var o = document.createElement("option"); o.value = v.name;
      o.textContent = v.name + " (" + v.lang + (genderOf(v) !== "any" ? ", " + genderOf(v) : "") + ")";
      voiceSel.appendChild(o);
    });
    if (!voiceSel.children.length) {
      var o = document.createElement("option"); o.value = ""; o.textContent = "Default browser voice"; voiceSel.appendChild(o);
    }
    /* Keep prior voice only if it still matches language+gender;
       otherwise auto-select first voice for the selected language. */
    var keepOk = list.some(function (v) { return v.name === keep; });
    voiceSel.value = keepOk ? keep : (list.length ? list[0].name : "");
    try {
      sessionStorage.setItem("av-gender", genderSel.value);
      sessionStorage.setItem("av-voice", voiceSel.value);
      sessionStorage.setItem("av-talk", talkBox.checked ? "1" : "0");
    } catch (e) {}
  }
  genderSel.addEventListener("change", fillVoices);
  voiceSel.addEventListener("change", function () {
    try { sessionStorage.setItem("av-voice", voiceSel.value); } catch (e) {}
  });
  talkBox.addEventListener("change", function () {
    try { sessionStorage.setItem("av-talk", talkBox.checked ? "1" : "0"); } catch (e) {}
  });
  if ("speechSynthesis" in window) { fillVoices(); speechSynthesis.onvoiceschanged = fillVoices; }
  function speak(text) {
    if (!talkBox.checked) return;
    var lang = siteLang();
    /* Speak in the selected language: translate first (originals in
       chat stay preserved), then use a voice for that language. */
    translateText(text, lang).then(function (spoken) {
      if (!talkBox.checked) return;
      try {
        var u = new SpeechSynthesisUtterance(spoken);
        var want = genderSel.value;
        var voices = speechSynthesis.getVoices() || [];
        var v = voices.filter(function (x) {
          return x.name === voiceSel.value && voiceLangMatches(x.lang, lang) && genderMatches(x, want);
        })[0] || voices.filter(function (x) {
          return voiceLangMatches(x.lang, lang) && genderMatches(x, want);
        })[0];
        if (v) { u.voice = v; u.lang = v.lang; }
        else u.lang = SPEECH_LANGS[lang] || lang || "en-US";
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      } catch (e) {}
    });
  }
  panel.querySelector("#av-test-voice").addEventListener("click", function () {
    var was = talkBox.checked; talkBox.checked = true;
    speak("Agent Vahagn voice test."); talkBox.checked = was;
  });

  launcher.addEventListener("click", function () {
    panel.classList.toggle("open");
    if (panel.classList.contains("open") && !log.children.length) {
      say("Agent Vahagn, Step 2: dictation, voice/gender selector, talk-back, and picture/audio/video/file upload are in this box. " +
          "Models are not loaded yet and nothing is sent until an endpoint is set in Settings — no fake answers.");
    }
    input.focus();
  });
  panel.querySelector("#av-close").addEventListener("click", function () { panel.classList.remove("open"); });
  panel.querySelector("#av-load").addEventListener("click", function () {
    var m = MODELS.filter(function (x) { return x.id === modelSel.value; })[0];
    say(m.name + " (" + m.mb + " MB) selected, not loaded. No weights downloaded. " +
        "Pending Arin's choice: browser download to visitor cache, or server/HF inference (cookies only).");
  });

  /* Attachments + file upload */
  function renderAttachments() {
    attachBox.innerHTML = "";
    attachments.forEach(function (a, i) {
      var fig = document.createElement("figure"), f = a.file;
      if (/^image\//.test(f.type)) { var im = document.createElement("img"); im.src = a.url; im.alt = f.name; fig.appendChild(im); }
      else if (/^video\//.test(f.type)) { var vd = document.createElement("video"); vd.src = a.url; vd.controls = true; fig.appendChild(vd); }
      else if (/^audio\//.test(f.type)) { var au = document.createElement("audio"); au.src = a.url; au.controls = true; fig.appendChild(au); }
      var cap = document.createElement("figcaption");
      cap.textContent = f.name + " (" + Math.max(1, Math.round(f.size / 1024)) + " KB) ";
      var rm = document.createElement("button"); rm.type = "button"; rm.textContent = "✕"; rm.title = "Remove " + f.name;
      rm.addEventListener("click", function () { URL.revokeObjectURL(a.url); attachments.splice(i, 1); renderAttachments(); });
      cap.appendChild(rm); fig.appendChild(cap); attachBox.appendChild(fig);
    });
  }
  function addFiles(list) {
    Array.prototype.forEach.call(list || [], function (f) {
      var a = { file: f, text: "", url: URL.createObjectURL(f), dataUrl: "" };
      if (/^image\//.test(f.type) && f.size <= 4000000) {
        var rd = new FileReader();
        rd.onload = function(){ a.dataUrl = String(rd.result||""); };
        rd.readAsDataURL(f);
      }
      attachments.push(a);
      if (/^text\/|\.(txt|md|csv|json|js|py|html|css)$/i.test(f.type + " " + f.name)) {
        f.text().then(function (t) { a.text = t.slice(0, 200000); say("Text extracted from " + f.name + " (" + t.length + " chars)."); }).catch(function () {});
      } else {
        say(f.name + " attached (" + (f.type || "file") + "). Preview above; processing needs vision/Whisper/HF endpoint. Nothing uploaded yet.");
      }
    });
    renderAttachments();
  }
  panel.querySelector("#av-attach-btn").addEventListener("click", function () { fileInput.click(); });
  fileInput.addEventListener("change", function () { addFiles(fileInput.files); fileInput.value = ""; });
  panel.addEventListener("dragover", function (e) { e.preventDefault(); });
  panel.addEventListener("drop", function (e) { e.preventDefault(); addFiles(e.dataTransfer.files); });
  input.addEventListener("paste", function (e) {
    if (e.clipboardData && e.clipboardData.files.length) { e.preventDefault(); addFiles(e.clipboardData.files); }
  });

  function endpoint(id) {
    var v = panel.querySelector(id).value.trim();
    if (!v) return "";
    try { var u = new URL(v); return u.protocol === "https:" ? u.href : ""; } catch (e) { return ""; }
  }
  panel.querySelector("#av-upload-btn").addEventListener("click", function () {
    if (!attachments.length) { say("Attach a picture, audio, video or file first, then Upload."); return; }
    var url = endpoint("#av-upload-url");
    if (!url) { say(attachments.length + " file(s) attached locally only. Set an HTTPS upload endpoint in Settings to upload — nothing was sent."); return; }
    var fd = new FormData();
    attachments.forEach(function (a) { fd.append("files", a.file, a.file.name); });
    fd.append("mode", mode); fd.append("model", modelSel.value);
    say("Uploading " + attachments.length + " file(s)…");
    fetch(url, { method: "POST", body: fd }).then(function (r) {
      say(r.ok ? "Upload complete (" + r.status + ")." : "Upload failed: HTTP " + r.status + ".");
    }).catch(function (err) { say("Upload failed: " + err.message); });
  });

  /* Dictation (browser now; Whisper tiny replaces in model step) */
  var rec = null;
  panel.querySelector("#av-mic").addEventListener("click", function () {
    var btn = this;
    if (rec) { rec.stop(); return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { say("Dictation unavailable in this browser. Whisper tiny is the planned model (not loaded yet)."); return; }
    rec = new SR(); rec.interimResults = true; rec.continuous = false;
    /* Dictation follows the top language selector too. */
    var dictLang = applyChatDir();
    rec.lang = SPEECH_LANGS[dictLang] || dictLang || "en-US";
    var base = input.value;
    rec.onresult = function (e) {
      var t = ""; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      input.value = base + t;
    };
    rec.onend = function () { rec = null; btn.classList.remove("listening"); input.focus(); };
    rec.onerror = function (e) {
      say(e && e.error === "language-not-supported"
        ? "Dictation language " + rec.lang + " is not supported by this browser. Whisper tiny is the planned model (not loaded yet)."
        : "Dictation stopped (microphone permission or browser limit).");
    };
    btn.classList.add("listening"); rec.start(); say("Listening… tap 🎤 again to stop.");
  });

  /* ---- Extras: thinking popup, history/memory, canvas, share/export,
     streaming + stop/regenerate, search citations, generation media ---- */
  var thinking = "off";
  try { thinking = localStorage.getItem("av-thinking") || "off"; } catch (e) {}
  var thinkBtn = panel.querySelector("#av-thinking-btn"), thinkMenu = panel.querySelector("#av-thinking-menu");
  [["off","Off"],["low","Low"],["medium","Medium"],["high","High"]].forEach(function(pair){
    var b=document.createElement("button"); b.type="button"; b.setAttribute("role","menuitemradio");
    b.dataset.level=pair[0]; b.textContent="Thinking: "+pair[1];
    b.addEventListener("click",function(){
      thinking=pair[0];
      try{localStorage.setItem("av-thinking",thinking);}catch(e){}
      paintThinking(); thinkMenu.classList.remove("open"); thinkBtn.setAttribute("aria-expanded","false");
      say("Thinking: "+pair[1]+(thinking==="off"?"":". Sent to the endpoint; only models that support thinking use it — SmolLM2/Qwen2.5-Coder in the local lineup do not."));
    });
    thinkMenu.appendChild(b);
  });
  function paintThinking(){
    var label={off:"Off",low:"Low",medium:"Medium",high:"High"}[thinking]||"Off";
    thinkBtn.textContent="Thinking: "+label+" ▾";
    thinkMenu.querySelectorAll("button").forEach(function(b){
      b.setAttribute("aria-checked", b.dataset.level===thinking?"true":"false");
    });
  }
  paintThinking();
  thinkBtn.addEventListener("click",function(e){
    e.stopPropagation();
    var open=thinkMenu.classList.toggle("open");
    thinkBtn.setAttribute("aria-expanded", open?"true":"false");
  });
  document.addEventListener("click",function(e){
    if(!thinkMenu.contains(e.target)&&e.target!==thinkBtn){thinkMenu.classList.remove("open");thinkBtn.setAttribute("aria-expanded","false");}
  });

  function memoryNotes(){ try{return localStorage.getItem("av-memory")||"";}catch(e){return "";} }
  panel.querySelector("#av-new").addEventListener("click",function(){
    try{
      var all=JSON.parse(localStorage.getItem("av-chats")||"[]");
      if(history.length) all.push({at:new Date().toISOString(),messages:history});
      localStorage.setItem("av-chats",JSON.stringify(all.slice(-20)));
    }catch(e){}
    history=[]; saveHistory(); log.innerHTML=""; say("New chat. Previous chat saved in History.");
  });
  panel.querySelector("#av-history-btn").addEventListener("click",function(){
    var all=[]; try{all=JSON.parse(localStorage.getItem("av-chats")||"[]");}catch(e){}
    if(!all.length){ say("History: no saved chats yet. Current chat is kept on this device ("+history.length+" messages)."); return; }
    say("History: "+all.length+" saved chat(s) on this device. Latest: "+
      all.slice(-3).map(function(c){return c.at.slice(0,10)+" ("+c.messages.length+" msgs)";}).join(", ")+
      ". Type a number 1-"+all.length+" in chat with History mode? Use Export to save a copy.");
    var pick=window.prompt("Restore saved chat number 1-"+all.length+" (blank = cancel):","");
    var n=parseInt(pick,10);
    if(n>=1&&n<=all.length){
      history=all[n-1].messages.slice(); saveHistory(); log.innerHTML="";
      history.forEach(function(h){say(h.t,h.me,true);}); translateChat();
    }
  });
  panel.querySelector("#av-memory-btn").addEventListener("click",function(){
    var cur=memoryNotes();
    var next=window.prompt("Memory kept on this device and sent with requests (blank clears):",cur);
    if(next===null) return;
    try{localStorage.setItem("av-memory",next);}catch(e){}
    say(next?"Memory saved on this device.":"Memory cleared.");
  });
  function transcript(){
    return history.map(function(h){return (h.me?"You: ":"Agent Vahagn: ")+h.t;}).join("\n\n");
  }
  panel.querySelector("#av-share").addEventListener("click",function(){
    var text=transcript()||"Agent Vahagn — "+location.href;
    if(navigator.share){ navigator.share({title:"Agent Vahagn chat",text:text,url:location.href}).catch(function(){}); }
    else if(navigator.clipboard){ navigator.clipboard.writeText(text).then(function(){say("Chat copied — paste it anywhere to share.");}); }
    else say("Share unavailable in this browser. Use Export.");
  });
  panel.querySelector("#av-export").addEventListener("click",function(){
    var blob=new Blob(["# Agent Vahagn chat\n\n"+transcript()+"\n"],{type:"text/markdown"});
    var a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download="agent-vahagn-chat.md"; a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
    say("Exported agent-vahagn-chat.md");
  });
  var canvasBox=panel.querySelector("#av-canvas"), canvasBody=panel.querySelector("#av-canvas-body");
  function openCanvas(code,lang){
    canvasBox.classList.add("open"); canvasBody.innerHTML="";
    if(/html/i.test(lang||"")||/^\s*</.test(code)){
      var fr=document.createElement("iframe"); fr.setAttribute("sandbox","allow-scripts");
      fr.srcdoc=code; canvasBody.appendChild(fr);
    } else {
      var pre=document.createElement("pre"); pre.textContent=code; canvasBody.appendChild(pre);
      if(/^(js|javascript)$/i.test(lang||"")){
        var fr2=document.createElement("iframe"); fr2.setAttribute("sandbox","allow-scripts");
        fr2.srcdoc="<pre id=o></pre><script>var o=document.getElementById('o');console.log=function(){o.textContent+=[].join.call(arguments,' ')+'\\n'};try{"+
          code.replace(/<\/script>/gi,"<\\/script>")+"}catch(e){o.textContent+='Error: '+e.message}<\/script>";
        canvasBody.appendChild(fr2);
      }
    }
    canvasBox.scrollIntoView({block:"nearest"});
  }
  panel.querySelector("#av-canvas-btn").addEventListener("click",function(){
    canvasBox.classList.toggle("open");
    if(canvasBox.classList.contains("open")&&!canvasBody.children.length)
      canvasBody.textContent="Canvas is empty. Run/preview a code block or open one here.";
  });
  panel.querySelector("#av-canvas-close").addEventListener("click",function(){canvasBox.classList.remove("open");});
  log.addEventListener("click",function(e){
    var btn=e.target.closest("[data-av-act]"); if(!btn) return;
    var pre=btn.closest(".av-msg").querySelector("pre"); if(!pre) return;
    var code=pre.textContent, lang=pre.dataset.lang||"";
    if(btn.dataset.avAct==="copy"&&navigator.clipboard) navigator.clipboard.writeText(code).then(function(){say("Code copied.");});
    if(btn.dataset.avAct==="run"||btn.dataset.avAct==="canvas") openCanvas(code,lang);
  });

  var aborter=null, lastUserText="";
  var stopBtn=panel.querySelector("#av-stop");
  stopBtn.addEventListener("click",function(){ if(aborter) aborter.abort(); });
  panel.querySelector("#av-regen").addEventListener("click",function(){
    if(!lastUserText){ say("Nothing to regenerate yet."); return; }
    sendMessage(lastUserText,true);
  });

  function renderCitations(cites){
    if(!cites||!cites.length) return;
    var lines=cites.map(function(c,i){
      var url=typeof c==="string"?c:(c.url||c.link||"");
      var title=typeof c==="string"?c:(c.title||c.name||url);
      return url?("["+(i+1)+"] ["+title+"]("+url+")"):("["+(i+1)+"] "+title);
    });
    say("Sources:\n"+lines.join("\n"));
  }
  function renderMedia(j){
    var url=j.media_url||j.image_url||j.video_url||j.audio_url||j.url||
      (j.data&&j.data[0]&&(j.data[0].url||(j.data[0].b64_json?"data:image/png;base64,"+j.data[0].b64_json:"")));
    if(!url) return false;
    var kind=panel.querySelector("#av-gen-kind").value;
    var d=say("Generated "+kind+": "+url);
    var el=document.createElement(kind==="video"?"video":kind==="audio"?"audio":"img");
    el.src=url; if(kind!=="image") el.controls=true;
    el.style.maxWidth="100%"; el.style.borderRadius="10px"; d.appendChild(el);
    return true;
  }
  function extractReply(j){
    return j.reply||j.output||j.message||j.text||
      (j.choices&&j.choices[0]&&((j.choices[0].message&&j.choices[0].message.content)||(j.choices[0].delta&&j.choices[0].delta.content)))||"";
  }

  function sendMessage(text,isRegen){
    if(text&&!isRegen) lastUserText=text;
    var searchOn=panel.querySelector("#av-search").checked;
    var deep=panel.querySelector("#av-deep").checked;
    var url=mode==="Generate"?endpoint("#av-hf"):endpoint("#av-api");
    if(mode==="Act"&&!endpoint("#av-mcp")&&!url){ say("Act mode: no MCP/API endpoint set in Settings, so nothing ran."); return; }
    if(!url){
      var reply=mode==="Generate"
        ? "Generate ("+panel.querySelector("#av-gen-kind").value+"): set an HF endpoint in Settings. Nothing was sent, no fake media."
        : "Received in "+mode+" mode with "+attachments.length+" attachment(s)"+
          (searchOn?", online search on":"")+(deep?", deep research on":"")+
          (thinking!=="off"?", thinking "+thinking:"")+
          ". Model/endpoint not connected yet, so no fake answer. Set a Chat API endpoint in Settings.";
      say(reply); speak(reply); return;
    }
    if(mode==="Act"&&!window.confirm("Approve sending this Act request to the configured endpoint?")){
      say("Act cancelled by you. Nothing sent."); return;
    }
    var payload={
      mode:mode, model:modelSel.value, message:text, stream:true,
      thinking:thinking==="off"?undefined:{level:thinking},
      web_search:searchOn||undefined,
      search_endpoint:endpoint("#av-search-url")||undefined,
      deep_research:deep||undefined,
      generate:mode==="Generate"?{kind:panel.querySelector("#av-gen-kind").value}:undefined,
      memory:memoryNotes()||undefined,
      history:history.slice(-20),
      mcp_endpoint:endpoint("#av-mcp")||undefined,
      attachments:attachments.map(function(a){
        return {name:a.file.name,type:a.file.type,size:a.file.size,
          text:a.text||undefined,
          /* vision: image data URL for vision-capable endpoint/model */
          data_url:a.dataUrl||undefined};
      })
    };
    var out=say("…"); history.pop(); saveHistory(); /* placeholder, saved when final */
    aborter=("AbortController" in window)?new AbortController():null;
    stopBtn.classList.add("on");
    var acc="", finalJson=null;
    fetch(url,{method:"POST",headers:{"Content-Type":"application/json","Accept":"text/event-stream, application/json"},
      body:JSON.stringify(payload),signal:aborter?aborter.signal:undefined})
    .then(function(r){
      if(!r.ok) return r.text().then(function(t){throw new Error("HTTP "+r.status+": "+t.slice(0,500));});
      var ct=r.headers.get("content-type")||"";
      if(r.body&&r.body.getReader&&(/event-stream|text\/plain/.test(ct))){
        var reader=r.body.getReader(), dec=new TextDecoder(), buf="";
        function pump(){
          return reader.read().then(function(res){
            if(res.done) return;
            buf+=dec.decode(res.value,{stream:true});
            var lines=buf.split("\n"); buf=lines.pop();
            lines.forEach(function(line){
              line=line.replace(/^data:\s*/,"").trim();
              if(!line||line==="[DONE]") return;
              try{ var j=JSON.parse(line); acc+=extractReply(j)||""; if(j.citations||j.sources) finalJson=j; }
              catch(e){ acc+=line; }
            });
            if(acc) updateMsg(out,acc);
            return pump();
          });
        }
        return pump();
      }
      return r.text().then(function(t){
        try{ finalJson=JSON.parse(t); acc=String(extractReply(finalJson)||t); }
        catch(e){ acc=t; }
      });
    })
    .then(function(){
      stopBtn.classList.remove("on"); aborter=null;
      if(!acc) acc="(empty reply from endpoint)";
      updateMsg(out,acc);
      history.push({t:acc,me:false}); saveHistory(); translateEl(out);
      if(finalJson){ renderCitations(finalJson.citations||finalJson.sources); renderMedia(finalJson); }
      speak(acc.slice(0,600));
    })
    .catch(function(err){
      stopBtn.classList.remove("on"); aborter=null;
      var msg=(err&&err.name==="AbortError")?("Stopped."+(acc?" Partial reply kept above.":"")):("Send failed: "+err.message);
      if(acc){ updateMsg(out,acc); history.push({t:acc,me:false}); saveHistory(); }
      else updateMsg(out,msg);
      if(acc) say(msg);
    });
  }

  panel.querySelector("#av-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text && !attachments.length) return;
    if (text) say(text, true);
    input.value = "";
    try { sessionStorage.removeItem("av-chat-draft"); } catch (e) {}
    sendMessage(text,false);
  });
})();
