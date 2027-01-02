/* Agent Vahagn website chat box — Step 2 + fixed bottom tab-style bar (2026-12-31).
   Dictation, voice + gender selectors, talk-back, file upload with
   picture/audio/video previews, attachments.
   HONEST STATE: no model weights bundled/downloaded; no secrets in page.
   Chat answers via Agent Vahagn Cloud Worker /chat (Groq server-side,
   visitors download nothing). All connections (chat/search/HF
   generate/voice/translator) are preconfigured server-side in the
   Worker — visitors enter no endpoints or keys (Arin 2027-01-01);
   personal connectors come later behind account sign-in + secure vault.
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
   (Off/Low/Medium/High, tab colors; sent to Worker, only models
   that support thinking use it). All inference/search/generation
   runs through the preconfigured Worker — nothing faked. */
(function () {
  "use strict";
  if (document.getElementById("av-chat-launcher")) return;
  var MODELS = [
    { id: "cloud-small", name: "Cloudflare Llama 3.1 8B Fast", role: "Chat", cloud: true },
    { id: "cloud-chat", name: "Groq Qwen3.8-27B", role: "Chat", cloud: true },
    { id: "cloud-code", name: "GPT-OSS-120B", role: "Code / Plan", cloud: true },
    { id: "cloud-flux", name: "Cloudflare FLUX.1-schnell", role: "Picture generate", cloud: true, genKind: "image" },
    { id: "cloud-stable-audio", name: "Hugging Face Stable Audio 3", role: "Audio generate", cloud: true, genKind: "audio" },
    { id: "cloud-agnes", name: "Agnes Video 2.5 Flash", role: "Video generate", cloud: true, genKind: "video" },
    { id: "local-vision", name: "SmolVLM2-256M-Video-Instruct", role: "Picture / Video", cloud: false },
    { id: "local-coder", name: "Qwen2.5-Coder-0.5B-Instruct", role: "Code", cloud: false },
    { id: "local-granite", name: "Granite-4.0-H-350M", role: "All-around", cloud: false },
    { id: "local-allround", name: "LFM2.5-VL-450M", role: "All-around + Picture", cloud: false }
  ]; /* Arin rules: NO download into visitor phone/PC — "Local" models are
        small models hosted on our own server (Render), reached through
        the Worker; "Cloud" models are third-party cloud APIs. Every
        option label ends "— Local" or "— Cloud". */
  var MODES = ["Plan", "Act", "Chat", "Code", "Generate"];
  /* Browser voices carry no gender metadata, and Android/Google/Samsung
     names often omit it entirely — classify broadly by known voice
     names, and fall back to pitch when no exact-gender voice exists. */
  var FEMALE = /zira|samantha|victoria|karen|moira|fiona|veena|tessa|aria|jenny|michelle|sara|elena|lucia|paulina|amelie|anna|katja|yuki|kyoko|mei|priya|alice|alva|carmit|damayanti|ellen|ioana|joana|kanya|laura|lekha|luciana|mariska|melina|milena|monica|nora|satu|ximena|yelda|yuna|zosia|zuzana|allison|ava|catherine|joelle|kathy|nicky|shelley|susan|emma|joanna|salli|ivy|kendra|kimberly|amy|nicole|francisca|paloma|sabina|elvira|amala|salome|ekaterina|irina|natasha|sevim|filiz|aylin|dilara|hana|jiwoo|seoyeon|xiaoxiao|xiaoyi|yaoyao|hanhan|huihui|swara|kalpana|hemantika|ananya|aditi|raveena|lekha|heera|zira/i;
  var MALE = /david|daniel|alex|fred|bruce|junior|ralph|jorge|diego|carlos|juan|thomas|yuri|pavel|kenji|ravi|rishi|george|ryan|christopher|eric|mark|guy|brian|matthew|justin|joey|russell|aaron|arthur|gordon|jamie|oliver|xander|stefan|conrad|dmitry|boris|ivan|ahmet|emre|mustafa|kenan|injoon|minjun|jihoon|yunyang|yunjian|kangkang|danny|hemant|prabhat|madhur|valluvar|gagan|vernon/i;

  /* Fixed bottom bar + panel, tab-matching style (Arin 2026-12-31):
     dark-blue glossy gradient, 2px gold outline, gold lettering,
     cyan hover — same as FINAL top tabs in styles.css. position:fixed
     keeps it visible at bottom on every page while scrolling. */
  var TAB_BG = "linear-gradient(180deg,#1c2f63 0%,#101f49 50%,#0a1433 100%)";
  var TAB_BG_HOVER = "linear-gradient(180deg,#2a4490 0%,#16295e 50%,#0d1a42 100%)";
  var css = document.createElement("style");
  css.textContent = [
    "#av-chat-launcher{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:2147483001;width:min(calc(100vw - 128px),720px);min-height:48px;padding:10px 16px;line-height:1.2;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:break-word;border-radius:999px;border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;-webkit-text-fill-color:#ffd97a;font:800 clamp(12.5px,4.2vw,15px) system-ui;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 14px rgba(47,216,232,.30),0 8px 22px rgba(0,0,0,.55);text-align:center}",
    "#av-chat-launcher:hover,#av-chat-launcher:focus-visible{background:" + TAB_BG_HOVER + ";color:#2fd8e8;-webkit-text-fill-color:#2fd8e8}",
    "#av-chat{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(58px + env(safe-area-inset-bottom,0px));z-index:2147483001;width:min(calc(100vw - 40px),720px);height:auto;max-height:min(72dvh,680px);transition:height .28s ease,max-height .28s ease;display:none;flex-direction:column;overflow:hidden;background:" + TAB_BG + ";border:2px solid rgba(232,185,62,.9);border-radius:20px;color:#eaf0ff;font:14px/1.45 system-ui;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 22px rgba(47,216,232,.35),0 24px 60px rgba(0,0,0,.65)}",
    "#av-chat .av-topbar{display:flex;gap:6px;align-items:center;padding:6px 8px;border-bottom:1px solid rgba(232,185,62,.45);flex-wrap:wrap;flex:0 0 auto}",
    "#av-chat .av-topbar .av-title{font-size:15px;white-space:nowrap}",
    "#av-chat .av-topbar select{padding:5px 6px;border-radius:999px;font-weight:700;font-size:12.5px;min-width:0}",
    "#av-model{flex:1 1 150px;max-width:280px}#av-mode{flex:0 1 104px}",
    "#av-chat .av-topbtn{border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;border-radius:999px;padding:5px 10px;font-weight:800;font-size:12.5px;white-space:nowrap;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}",
    "#av-chat .av-topbtn:hover{background:" + TAB_BG_HOVER + ";color:#2fd8e8}",
    "#av-settings{display:none;position:static;flex:0 1 auto;min-height:0;height:auto;max-height:calc(min(72dvh,680px) - 118px);overflow-y:auto;scrollbar-width:none;border:0;border-top:1px solid rgba(232,185,62,.45);border-radius:0;background:transparent;padding:0 2px 6px;box-shadow:none}",
    "#av-chat.av-settings-open #av-log,#av-chat.av-settings-open #av-chips,#av-chat.av-settings-open #av-attach,#av-chat.av-settings-open #av-canvas{display:none!important}",
    "#av-settings .av-row{padding:4px 10px 0}#av-settings .av-toolbar{padding:4px 10px 0}#av-settings details{padding:4px 10px 0}",
    "#av-settings.open{display:block}#av-settings::-webkit-scrollbar{display:none}",
    "#av-settings .av-set-title{font-weight:800;color:#ffd97a;padding:6px 10px 0;font-size:14px}",
    "#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings#av-settings{background:transparent!important;border:0!important;border-top:1px solid rgba(232,185,62,.45)!important;box-shadow:none!important}",
    "@media(max-width:640px) and (orientation:portrait){#av-settings{max-height:calc(62dvh - 118px)}}",
    "#av-chat #av-thinking-menu{bottom:auto;top:calc(100% + 6px)}",
    "#av-chat.open{display:flex}",
    "#av-chat header{position:static;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid rgba(232,185,62,.45);background:none}",
    "#av-chat .av-title{font-weight:800;color:#ffd97a}",
    "#av-chat button{cursor:pointer}",
    "#av-chat .av-modes{display:flex;gap:6px;flex-wrap:wrap;padding:10px 12px 0}",
    "#av-chat .av-modes button,#av-chat .av-row button{border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;border-radius:999px;padding:6px 11px;font-weight:800;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 10px rgba(47,216,232,.25)}",
    "#av-chat .av-modes button:hover,#av-chat .av-row button:hover,#av-chat form button:hover{background:" + TAB_BG_HOVER + ";color:#2fd8e8}",
    "#av-chat .av-modes button[aria-pressed=true]{background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%);color:#fff}",
    "#av-chat .av-row{display:flex;gap:5px;align-items:center;padding:6px 10px 0;flex-wrap:wrap;font-size:12.5px}",
    "#av-chat select,#av-chat input[type=url]{background:#101f49;color:#fff;border:2px solid rgba(232,185,62,.75);border-radius:10px;padding:6px;max-width:100%}",
    "#av-chat details{padding:6px 10px 0;font-size:12.5px}",
    "#av-chat details input{width:100%;margin:4px 0;box-sizing:border-box}",
    "#av-log{overflow-y:auto;scrollbar-width:none;padding:8px;display:flex;flex-direction:column;gap:6px;flex:0 1 auto;min-height:0}",
    "#av-chat:not(.av-expanded) #av-log{display:none}",
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{padding:0!important;margin:0!important}",
    "#av-attach:empty{display:none}",
    "#av-chat.av-expanded{height:auto}#av-chat.av-tall{height:min(72dvh,680px)}",
    "#av-log::-webkit-scrollbar{display:none}",
    "#av-attach{flex:0 1 auto;max-height:110px;overflow-y:auto}",
    "#av-chat form{flex:0 0 auto;align-items:center}",
    "#av-chat form button{flex:0 0 auto}#av-input{flex:1 1 auto;height:40px}",
    "#av-log .av-msg{position:relative;background:rgba(255,255,255,.07);border-radius:12px;padding:8px 26px 8px 10px;white-space:pre-wrap;word-break:break-word}",
    "#av-log .av-saved-check{position:absolute;top:5px;inset-inline-end:8px;color:#ffd97a;font-size:12px;font-weight:800;line-height:1}",
    "#av-log .av-msg.me{background:rgba(64,110,255,.25);align-self:flex-end}",
    "#av-attach{padding:0 12px;font-size:12px;color:#b9c6ee;display:flex;gap:8px;flex-wrap:wrap}",
    "#av-attach figure{margin:0;max-width:120px}#av-attach img,#av-attach video{max-width:120px;max-height:90px;border-radius:8px;display:block}",
    "#av-attach figcaption{word-break:break-all}#av-attach audio{width:170px}",
    "#av-chat form{display:flex;gap:6px;padding:8px;border-top:1px solid rgba(232,185,62,.45)}",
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
    ".av-toolbar{display:flex;gap:5px;flex-wrap:wrap;padding:6px 10px 0;align-items:center;font-size:12.5px;color:#b9c6ee}",
    "#av-canvas{display:none;margin:8px 12px;border:2px solid rgba(232,185,62,.9);border-radius:14px;background:#0a1433;padding:8px}",
    "#av-canvas.open{display:block}#av-canvas iframe{width:100%;height:260px;border:0;background:#fff;border-radius:10px}",
    "#av-canvas pre{overflow:auto;max-height:200px;white-space:pre-wrap}",
    "#av-thinking-wrap{position:relative}",
    "#av-thinking-menu{display:none;position:absolute;bottom:calc(100% + 6px);inset-inline-start:0;z-index:5;min-width:170px;padding:6px;border-radius:14px;border:2px solid rgba(232,185,62,.9);background:"+TAB_BG+";box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 14px rgba(47,216,232,.30),0 8px 22px rgba(0,0,0,.55)}",
    "#av-thinking-menu.open{display:block}",
    "#av-thinking-menu button{display:block;width:100%;text-align:start;border:0;background:none;color:#ffd97a;padding:8px 10px;border-radius:10px;font-weight:800;cursor:pointer}",
    "#av-thinking-menu button:hover{background:"+TAB_BG_HOVER+";color:#2fd8e8}",
    "#av-thinking-menu button[aria-checked=true]{background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%);color:#fff}",
    "#av-stop{display:none}#av-stop.on{display:inline-block;background:#b3261e!important;color:#fff;padding:0 9px!important}",
    /* Generate polling progress (Arin 2026-12-31): navy/gold tab theme */
    "#av-log .av-gen-progress{margin-top:8px;border:1px solid rgba(232,185,62,.8);border-radius:999px;background:#0a1433;height:12px;overflow:hidden}",
    "#av-log .av-gen-progress i{display:block;height:100%;width:8%;border-radius:999px;background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%);transition:width .6s ease}",
    "#av-log .av-gen-note{margin-top:6px;font-size:12.5px;color:#ffd97a}",
    "#av-voice-status{flex:1 1 100%;font-size:12.5px;color:#b9c6ee;padding:2px 2px 0}",
    "#av-dict-status{display:none;flex:0 0 auto;padding:5px 12px 0;font-size:12.5px;line-height:1.35;color:#ffd97a;max-height:54px;overflow:hidden}",
    "#av-dict-status.on{display:block}",
    "@media(max-width:640px) and (orientation:portrait){#av-chat-launcher{bottom:calc(6px + env(safe-area-inset-bottom,0px));width:calc(100vw - 136px);padding:9px 10px}#av-chat{bottom:calc(58px + env(safe-area-inset-bottom,0px));width:calc(100vw - 20px);height:auto;max-height:62dvh}#av-chat.av-expanded{height:auto}#av-chat.av-tall{height:62dvh}#av-model{flex-basis:118px}#av-chat .av-topbar{gap:5px;padding:7px 8px}#av-chat .av-topbtn{padding:5px 8px}}",
    "@media(max-height:500px) and (orientation:landscape){#av-chat{bottom:calc(58px + env(safe-area-inset-bottom,0px));width:min(calc(100vw - 24px),720px);height:auto;max-height:calc(100dvh - 96px)}#av-chat.av-expanded{height:auto}#av-chat.av-tall{height:min(calc(100dvh - 96px),520px)}#av-settings{max-height:calc(100dvh - 206px)}}",
    "/* Beat styles.css repeated-ID overrides (chat-first sizing) */",
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{overflow:hidden!important;height:auto!important;max-height:min(72dvh,680px)!important}",
    "#av-chat.av-expanded#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:auto!important}#av-chat.av-tall#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:min(72dvh,680px)!important}",
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat>*{flex-shrink:1!important}",
    "#av-log#av-log#av-log#av-log#av-log#av-log#av-log#av-log#av-log{flex:0 1 auto!important;min-height:0!important}",
    "@media(max-width:640px) and (orientation:portrait){#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{width:calc(100vw - 20px)!important;height:auto!important;max-height:62dvh!important;bottom:calc(58px + env(safe-area-inset-bottom,0px))!important}#av-chat.av-expanded#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:auto!important}#av-chat.av-tall#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:62dvh!important}}",
    "#av-chips{display:flex;flex-wrap:wrap;gap:5px;padding:7px 8px 2px;flex:0 0 auto}",
    "#av-chips:empty,#av-chips.av-hide{display:none}",
    "#av-chips button{border:1px solid rgba(232,185,62,.8);background:rgba(255,255,255,.07);color:#ffd97a;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer}",
    "#av-chips button:hover{color:#2fd8e8;border-color:#2fd8e8}",
    "#av-status-dot{width:9px;height:9px;border-radius:50%;flex:0 0 auto;background:#8a94b8;box-shadow:0 0 6px rgba(255,255,255,.35)}",
    "#av-status-dot.av-ok{background:#37e08b;box-shadow:0 0 8px rgba(55,224,139,.8)}",
    "#av-status-dot.av-warn{background:#f0b93e;box-shadow:0 0 8px rgba(240,185,62,.8)}",
    "#av-chat input[type=email]{background:#101f49;color:#fff;border:2px solid rgba(232,185,62,.75);border-radius:10px;padding:6px;max-width:100%}",
    "/* Themed popups (Arin 2026-12-31): NO white native popups — custom dropdowns/dialogs in tab colors: dark navy glass, gold outline, gold text, cyan hover. */",
    "#av-chat,.av-dd-menu,.av-modal-overlay{color-scheme:dark}",
    "#av-chat select option{background:#101f49;color:#ffd97a}",
    ".av-dd-btn{border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;-webkit-text-fill-color:#ffd97a;border-radius:999px;padding:5px 10px;font:800 12.5px system-ui;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;min-width:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}",
    ".av-dd-btn:hover,.av-dd-btn:focus-visible{background:" + TAB_BG_HOVER + ";color:#2fd8e8;-webkit-text-fill-color:#2fd8e8;outline:2px solid #2fd8e8;outline-offset:1px}",
    ".av-dd-av-model{flex:1 1 150px;max-width:280px}.av-dd-av-mode{flex:0 1 104px}",
    "@media(max-width:640px) and (orientation:portrait){.av-dd-av-model{flex-basis:118px}}",
    ".av-dd-menu{position:fixed;z-index:2147483002;display:none;flex-direction:column;gap:2px;padding:6px;border-radius:16px;border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 18px rgba(47,216,232,.35),0 18px 44px rgba(0,0,0,.7);overflow-y:auto;scrollbar-width:none;font:700 13.5px/1.35 system-ui}",
    ".av-dd-menu.open{display:flex}.av-dd-menu::-webkit-scrollbar{display:none}",
    ".av-dd-opt{display:flex;align-items:center;gap:8px;width:100%;text-align:start;border:1px solid transparent;background:rgba(255,255,255,.05);color:#ffd97a;-webkit-text-fill-color:#ffd97a;border-radius:11px;padding:9px 11px;font:inherit;cursor:pointer;box-sizing:border-box}",
    ".av-dd-opt:hover:not(:disabled),.av-dd-opt:focus-visible{background:" + TAB_BG_HOVER + ";color:#2fd8e8;-webkit-text-fill-color:#2fd8e8;outline:none;border-color:rgba(47,216,232,.6)}",
    ".av-dd-opt[aria-selected=true]{background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%);color:#0a1433;-webkit-text-fill-color:#0a1433}",
    ".av-dd-opt:disabled{color:rgba(255,217,122,.42);-webkit-text-fill-color:rgba(255,217,122,.42);cursor:not-allowed}",
    ".av-dd-opt .av-dd-radio{flex:0 0 auto;width:14px;height:14px;border-radius:50%;border:2px solid rgba(232,185,62,.9);box-sizing:border-box}",
    ".av-dd-opt[aria-selected=true] .av-dd-radio{background:#0a1433;border-color:#0a1433;box-shadow:inset 0 0 0 2.5px #ffd97a}",
    ".av-modal-overlay{position:fixed;inset:0;z-index:2147483003;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(4,8,24,.55);box-sizing:border-box}",
    ".av-modal{width:min(440px,94vw);max-height:86dvh;overflow-y:auto;scrollbar-width:none;border-radius:20px;border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#eaf0ff;font:14px/1.5 system-ui;padding:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 22px rgba(47,216,232,.35),0 24px 60px rgba(0,0,0,.7);box-sizing:border-box}",
    ".av-modal::-webkit-scrollbar{display:none}",
    ".av-modal-msg{color:#ffd97a;font-weight:700;margin:0 0 12px;white-space:pre-wrap;word-break:break-word}",
    ".av-modal input,.av-modal textarea{width:100%;box-sizing:border-box;border:2px solid rgba(232,185,62,.75);border-radius:12px;background:#0a1433;color:#fff;-webkit-text-fill-color:#fff;padding:10px;font:14px system-ui;margin-bottom:14px}",
    ".av-modal input:focus,.av-modal textarea:focus{outline:2px solid #2fd8e8;border-color:#2fd8e8}",
    ".av-modal-btns{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}",
    ".av-modal-btns button{border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;-webkit-text-fill-color:#ffd97a;border-radius:999px;padding:8px 18px;font:800 13.5px system-ui;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}",
    ".av-modal-btns button:hover,.av-modal-btns button:focus-visible{background:" + TAB_BG_HOVER + ";color:#2fd8e8;-webkit-text-fill-color:#2fd8e8;outline:none}",
    ".av-modal-btns .av-modal-ok{background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%);color:#0a1433;-webkit-text-fill-color:#0a1433}",
    "@media(max-height:500px) and (orientation:landscape){#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:auto!important;max-height:calc(100dvh - 96px)!important;bottom:calc(58px + env(safe-area-inset-bottom,0px))!important}#av-chat.av-expanded#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:auto!important}#av-chat.av-tall#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:min(calc(100dvh - 96px),520px)!important}}",
    /* Last message never hides under composer/keys (Arin 2026-12-31
       screenshot): panel itself does NOT scroll; only #av-log
       scrolls, with bottom padding + scroll-padding so the final
       bubble sits fully above the composer. Composer is a normal
       flex row (not sticky overlay). Launcher hides while panel
       open — no duplicate Chat launcher underneath. */
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{overflow:hidden!important;display:none}",
    "#av-chat.open#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{display:flex!important}",
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat>*{flex-shrink:0!important;min-height:0!important}",
    "#av-log#av-log#av-log#av-log#av-log#av-log#av-log#av-log#av-log{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important;padding:8px 8px 22px!important;scroll-padding-bottom:22px!important}",
    "#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat form{position:static!important;flex:0 0 auto!important;z-index:auto!important}",
    "body.av-panel-open #av-chat-launcher{display:none!important}",
    /* Keyboard (Arin 2026-12-31): panel/composer anchored above
       keyboard, no jump/gap. --av-kb set from visualViewport;
       0 when resizes-content shrank layout viewport already. */
    ":root{--av-kb:0px;--av-vvh:100dvh}",
    "#av-chat,#av-chat-launcher{transition:bottom .18s ease}",
    "body.av-kb-open #av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{bottom:calc(58px + var(--av-kb) + env(safe-area-inset-bottom,0px))!important;max-height:calc(var(--av-vvh) - 66px)!important}",
    "body.av-kb-open #av-chat.av-tall#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:calc(var(--av-vvh) - 66px)!important}",
    "body.av-panel-open #av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{bottom:calc(6px + env(safe-area-inset-bottom,0px))!important;max-height:calc(var(--av-vvh) - 76px)!important}",
    "body.av-kb-open.av-panel-open #av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{bottom:var(--av-kb)!important;max-height:calc(var(--av-vvh) - 70px)!important}",
    "body.av-kb-open.av-panel-open #av-chat.av-tall#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat#av-chat{height:calc(var(--av-vvh) - 70px)!important}",
    "body.av-kb-open #av-chat-launcher{bottom:calc(6px + var(--av-kb) + env(safe-area-inset-bottom,0px))!important}",
    "body.av-kb-open .av-modal{max-height:calc(var(--av-vvh) - 32px)}",
    /* Sources (Arin 2027-01-01): one clean localized line under the
       answer; hover/click opens navy/gold side popup with details. */
    "#av-log .av-sources-line{display:block;margin-top:7px;line-height:1}",
    "#av-log .av-sources-btn{border:1px solid rgba(232,185,62,.85)!important;background:" + TAB_BG + "!important;color:#ffd97a!important;-webkit-text-fill-color:#ffd97a!important;border-radius:999px;padding:4px 11px;font:800 12.5px system-ui;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.45)}",
    "#av-log .av-sources-btn:hover,#av-log .av-sources-btn:focus-visible{background:" + TAB_BG_HOVER + "!important;color:#2fd8e8!important;-webkit-text-fill-color:#2fd8e8!important;outline:2px solid #2fd8e8;outline-offset:1px}",
    ".av-sources-popup{position:fixed;z-index:2147483004;display:none;width:min(370px,calc(100vw - 24px));max-height:min(68dvh,560px);overflow-y:auto;scrollbar-width:none;box-sizing:border-box;padding:12px;border-radius:18px;border:2px solid rgba(232,185,62,.95);background:" + TAB_BG + ";color:#eaf0ff;font:13.5px/1.45 system-ui;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 20px rgba(47,216,232,.35),0 20px 52px rgba(0,0,0,.72)}",
    ".av-sources-popup.open{display:block}.av-sources-popup::-webkit-scrollbar{display:none}",
    ".av-sources-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}",
    ".av-sources-title{font-weight:900;color:#ffd97a;-webkit-text-fill-color:#ffd97a;font-size:15px}",
    ".av-sources-close{flex:0 0 auto;width:32px;height:32px;border-radius:50%;border:2px solid rgba(232,185,62,.9);background:" + TAB_BG + ";color:#ffd97a;-webkit-text-fill-color:#ffd97a;font:900 16px system-ui;cursor:pointer}",
    ".av-sources-close:hover,.av-sources-close:focus-visible{background:" + TAB_BG_HOVER + ";color:#2fd8e8;-webkit-text-fill-color:#2fd8e8;outline:2px solid #2fd8e8}",
    ".av-sources-list{display:flex;flex-direction:column;gap:7px;margin:0;padding:0;list-style:none}",
    ".av-sources-item{border:1px solid rgba(232,185,62,.55);border-radius:13px;background:rgba(255,255,255,.06);padding:9px 11px;word-break:break-word}",
    ".av-sources-item a{color:#2fd8e8;-webkit-text-fill-color:#2fd8e8;font-weight:800;text-decoration:none}",
    ".av-sources-item a:hover,.av-sources-item a:focus-visible{text-decoration:underline;outline:none}",
    ".av-sources-detail{display:block;margin-top:3px;color:#dbe6ff}",
    ".av-sources-url{display:block;margin-top:3px;color:#9fb4e8;font-size:12px;direction:ltr;text-align:left;word-break:break-all}",
    ".av-sources-popup[dir=rtl]{direction:rtl;text-align:right}",
    "@media(max-height:500px) and (orientation:landscape){.av-sources-popup{max-height:calc(100dvh - 24px);width:min(430px,calc(100vw - 24px))}}",
    /* One-line squeezed top bar + History expand/squeeze + X corner
       (Arin 2027-01-01 screenshots). Grid with reserved columns for
       gear + X: X sits in flow at top-right, never absolute over the
       settings gear; model/mode/History shrink with ellipsis. */
    "#av-chat .av-topbar{display:grid!important;grid-template-columns:auto 9px minmax(0,1fr) minmax(0,76px) auto auto 30px 34px;align-items:center;gap:4px;padding:6px 6px 6px 7px;position:relative;overflow:hidden;box-sizing:border-box;width:100%}",
    "#av-chat .av-topbar>*{box-sizing:border-box;min-width:0}",
    "#av-chat .av-topbar .av-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#av-chat .av-topbar .av-dd-btn{padding:5px 7px;font-size:12px;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".av-dd-av-model{max-width:280px}.av-dd-av-mode{max-width:76px}",
    "#av-chat .av-topbtn{padding:5px 7px;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#av-settings-btn{width:30px;height:30px;padding:0!important;border-radius:50%!important;font-size:14px!important;line-height:1;text-align:center}",
    "#av-close{position:static!important;width:34px;height:34px;padding:0!important;border-radius:50%!important;font-size:15px!important;line-height:1;text-align:center;background:radial-gradient(circle at 35% 30%,#ff5a5a,#c8102e 70%)!important;color:#fff!important;border:2px solid #7f0d20!important;box-shadow:0 0 8px rgba(200,16,46,.75)!important;font-weight:700}",
    "#av-close:hover,#av-close:focus-visible,#av-close:active{background:radial-gradient(circle at 35% 30%,#ff7a7a,#e01434 70%)!important;color:#fff!important}",
    "#av-history-btn[aria-pressed=true]{background:linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%)!important;color:#0a1433!important}",
    "@media(max-width:640px) and (orientation:portrait){#av-chat .av-topbar{grid-template-columns:minmax(0,1fr) minmax(0,58px) 26px minmax(0,auto) 28px 32px;gap:3px;padding:6px}#av-chat .av-topbar .av-title,#av-chat .av-topbar #av-status-dot{display:none}.av-dd-av-mode{max-width:58px}#av-chat .av-topbtn{padding:5px 5px;font-size:11.5px}#av-chat .av-topbar .av-dd-btn{padding:5px 5px;font-size:11.5px}#av-settings-btn{width:28px;height:28px}#av-close{width:32px;height:32px}}",
    /* Compact chat (Arin 2026-12-31 17:34): always small, one
       paragraph/last conversation; scroll up expands bigger box
       for previous messages, scroll back to bottom collapses. */
    "#av-chat.av-compact #av-log{max-height:104px!important;overflow-y:hidden!important}",
    "#av-chat.av-history #av-log{max-height:none!important;overflow-y:auto!important}",
    "#av-chat{transition:bottom .18s ease,max-height .25s ease}"
  ].join("\n");
  document.head.appendChild(css);

  /* Android keyboard: track visual viewport so chat/composer sit
     directly above keyboard with no empty bar and no jump. */
  (function () {
    var vv = window.visualViewport;
    function applyKb() {
      var kb = 0, vvh = window.innerHeight;
      if (vv) {
        vvh = vv.height;
        kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        if (kb < 80) kb = 0; /* browser chrome, not keyboard */
      }
      document.documentElement.style.setProperty("--av-kb", kb + "px");
      document.documentElement.style.setProperty("--av-vvh", vvh + "px");
      document.body.classList.toggle("av-kb-open", kb > 0 || (vv && window.innerHeight < screen.height * 0.75));
    }
    if (vv) { vv.addEventListener("resize", applyKb); vv.addEventListener("scroll", applyKb); }
    window.addEventListener("resize", applyKb);
    window.addEventListener("orientationchange", function () { setTimeout(applyKb, 60); });
    applyKb();
  })();

  var launcher = document.createElement("button");
  launcher.id = "av-chat-launcher"; launcher.type = "button";
  launcher.textContent = "Chat"; /* Arin 2027-01-01: just "Chat", every language (translators localize the short word; long name overflowed) */ launcher.setAttribute("aria-haspopup", "dialog");

  var panel = document.createElement("section");
  panel.id = "av-chat"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Agent Vahagn chat");
  panel.innerHTML =
    "<header class='av-topbar'><span class='av-title'>Agent Vahagn</span><span id='av-status-dot' role='status' aria-label='Checking Agent Vahagn Cloud status' title='Checking Agent Vahagn Cloud status…'></span>" +
    "<select id='av-model' aria-label='Model'></select>" +
    "<select id='av-mode' aria-label='Mode'></select>" +
    "<button type='button' class='av-topbtn' id='av-new' title='New chat' aria-label='New chat'>＋</button>" +
    "<button type='button' class='av-topbtn' id='av-history-btn' title='Expand chat history' aria-label='Expand or squeeze chat history' aria-pressed='false'>History ⤢</button>" +
    "<button type='button' class='av-topbtn' id='av-settings-btn' title='Settings' aria-label='Settings' aria-expanded='false'>⚙</button>" +
    "<button type='button' class='av-topbtn' id='av-close' title='Close chat' aria-label='Close chat' style='background:radial-gradient(circle at 35% 30%,#ff5a5a,#c8102e 70%)!important;color:#fff!important;border:2px solid #7f0d20!important;box-shadow:0 0 8px rgba(200,16,46,.75)!important'>✕</button></header>" +
    "<div id='av-log' aria-live='polite'></div>" +
    "<div id='av-chips' aria-label='Try asking'>" +
    "<button type='button' data-av-prompt='What is Agent Vahagn?'>What is Agent Vahagn?</button>" +
    "<button type='button' data-av-prompt='Write a poem'>Write a poem</button>" +
    "<button type='button' data-av-prompt='Explain AI simply'>Explain AI simply</button>" +
    "<button type='button' data-av-prompt='Help me code'>Help me code</button></div>" +
    "<div id='av-attach'></div>" +
    "<div id='av-canvas'><strong>Canvas / artifact</strong> <button type='button' id='av-canvas-close'>✕</button><div id='av-canvas-body'></div></div>" +
    "<div id='av-settings' role='group' aria-label='Settings'><div class='av-set-title'>Settings <span style='font-size:10px;opacity:.75'>build voicediag1</span></div>" +
    "<div class='av-toolbar'><button type='button' id='av-saved-btn'>Saved chats</button><span>✓ on a message = saved on this device</span></div>" +
    "<div class='av-row'><label><input type='checkbox' id='av-search' checked> Online search</label><label><input type='checkbox' id='av-deep'> Deep research</label>" +
    "<span id='av-thinking-wrap'><button type='button' id='av-thinking-btn' aria-haspopup='menu' aria-expanded='false'>Thinking: Off ▾</button>" +
    "<span id='av-thinking-menu' role='menu' aria-label='Thinking level'></span></span>" +
    "</div>" +
    "<div class='av-row'><label>Voice gender <select id='av-gender'><option value='any'>Any</option><option value='female'>Female</option><option value='male'>Male</option></select></label>" +
    "<label>Voice <select id='av-voice'></select></label><button type='button' id='av-test-voice'>Test voice</button>" +
    "<label><input type='checkbox' id='av-talk' checked> Talk back</label>" +
    "<div id='av-voice-status' role='status' aria-live='polite'></div></div>" +
    "<details><summary>Connections (preconfigured)</summary>" +
    "<div id='av-connections' role='status' aria-live='polite'>Checking server connections…</div>" +
    "<div>Everything above is already set up server-side — visitors configure nothing and no API keys ever go in this page. " +
    "Personal connectors (your own API / MCP / Hugging Face) will be available after account sign-in, stored in a secure vault — coming later.</div></details></div>" +
    "<div id='av-dict-status' role='status' aria-live='polite'></div>" +
    "<form id='av-form'>" +
    "<button type='button' id='av-attach-btn' title='Attach picture, audio, video or file' aria-label='Attach picture, audio, video or file'>＋ 📎</button>" +
    "<input type='file' id='av-file' hidden multiple accept='image/*,audio/*,video/*,.txt,.md,.csv,.json,.js,.py,.html,.css,.pdf,.doc,.docx,.zip'>" +
    "<button type='button' id='av-upload-btn' title='Upload attached files' aria-label='Upload attached files'>⬆</button>" +
    "<button type='button' id='av-mic' title='Dictation' aria-label='Dictation'>🎤</button>" +
    "<textarea id='av-input' rows='1' placeholder='Chat…'></textarea>" +
    "<button type='button' id='av-stop' title='Stop generating' aria-label='Stop generating'>■ Stop</button>" +
    "<button type='submit'>Send</button></form>";
  document.body.appendChild(launcher); document.body.appendChild(panel);

  /* ---- Themed popups (Arin 2026-12-31) ----
     Native <select> popups and window.prompt/confirm render WHITE on
     Android, clashing with the site. Replace every chat popup with a
     custom navy/gold glass menu/dialog matching the top tabs. The
     hidden native select stays the value store, so all existing
     .value reads and change listeners keep working unchanged. */

  /* styles.css has a nuclear see-through rule (*:not(...) with many
     IDs, !important) that strips popup backgrounds. Inline !important
     paint beats it — same reason #av-chat repeats its ID 9 times. */
  function paint(el, props) {
    for (var k in props) el.style.setProperty(k, props[k], "important");
  }
  var PAINT_BOX = { background: TAB_BG, border: "2px solid rgba(232,185,62,.9)",
    "box-shadow": "inset 0 1px 0 rgba(255,255,255,.45),0 0 18px rgba(47,216,232,.35),0 18px 44px rgba(0,0,0,.7)" };
  function themedDialog(message, inputValue, okText) {
    return new Promise(function (resolve) {
      var overlay = document.createElement("div");
      overlay.className = "av-modal-overlay";
      var box = document.createElement("div");
      box.className = "av-modal"; box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", message);
      if (panel.getAttribute("dir")) box.setAttribute("dir", panel.getAttribute("dir"));
      var msg = document.createElement("p"); msg.className = "av-modal-msg"; msg.textContent = message;
      box.appendChild(msg);
      var field = null;
      if (inputValue !== undefined) {
        var long = String(inputValue).length > 60 || /\n/.test(String(inputValue));
        field = document.createElement(long ? "textarea" : "input");
        if (!long) field.type = "text"; else field.rows = 5;
        field.value = inputValue; field.setAttribute("aria-label", message);
        box.appendChild(field);
      }
      var btns = document.createElement("div"); btns.className = "av-modal-btns";
      var cancel = document.createElement("button"); cancel.type = "button"; cancel.textContent = "Cancel";
      var ok = document.createElement("button"); ok.type = "button"; ok.className = "av-modal-ok";
      ok.textContent = okText || "OK";
      btns.appendChild(cancel); btns.appendChild(ok); box.appendChild(btns);
      paint(overlay, { background: "rgba(4,8,24,.55)" });
      paint(box, PAINT_BOX);
      paint(msg, { color: "#f5d67a", "-webkit-text-fill-color": "#f5d67a", opacity: "1" });
      if (field) paint(field, { background: "#0a1433", border: "2px solid rgba(232,185,62,.75)", color: "#fff", "-webkit-text-fill-color": "#fff" });
      paint(cancel, Object.assign({}, PAINT_BOX, { color: "#f5d67a", "-webkit-text-fill-color": "#f5d67a", opacity: "1" }));
      paint(ok, { background: "linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%)",
        border: "2px solid rgba(232,185,62,.9)", color: "#0a1433", "-webkit-text-fill-color": "#0a1433", opacity: "1" });
      overlay.appendChild(box); document.body.appendChild(overlay);
      var prevFocus = document.activeElement;
      function done(val) {
        overlay.remove();
        document.removeEventListener("keydown", onKey, true);
        if (prevFocus && prevFocus.focus) prevFocus.focus();
        resolve(val);
      }
      function onKey(e) {
        if (e.key === "Escape") { e.preventDefault(); done(inputValue !== undefined ? null : false); }
        else if (e.key === "Enter" && field && field.tagName === "INPUT") { e.preventDefault(); done(field.value); }
        else if (e.key === "Enter" && !field) { e.preventDefault(); done(true); }
      }
      document.addEventListener("keydown", onKey, true);
      cancel.addEventListener("click", function () { done(inputValue !== undefined ? null : false); });
      ok.addEventListener("click", function () { done(inputValue !== undefined ? field.value : true); });
      overlay.addEventListener("pointerdown", function (e) {
        if (e.target === overlay) done(inputValue !== undefined ? null : false);
      });
      (field || ok).focus();
      if (field && field.select) field.select();
    });
  }
  function themedPrompt(message, value) { return themedDialog(message, value == null ? "" : value, "OK"); }
  function themedConfirm(message) { return themedDialog(message, undefined, "Approve"); }
  window.__avThemedPrompt = themedPrompt;

  var openMenu = null;
  function closeMenus() {
    if (openMenu) {
      openMenu.menu.classList.remove("open");
      openMenu.btn.setAttribute("aria-expanded", "false");
      openMenu = null;
    }
  }
  function enhanceSelect(sel) {
    if (!sel || sel.dataset.avDd) return;
    sel.dataset.avDd = "1";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "av-dd-btn av-dd-" + sel.id;
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    if (sel.getAttribute("aria-label")) btn.setAttribute("aria-label", sel.getAttribute("aria-label"));
    var menu = document.createElement("div");
    menu.className = "av-dd-menu"; menu.setAttribute("role", "listbox");
    if (sel.getAttribute("aria-label")) menu.setAttribute("aria-label", sel.getAttribute("aria-label"));
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    paint(btn, PAINT_BOX);
    paint(menu, PAINT_BOX);
    document.body.appendChild(menu);
    sel.style.display = "none"; sel.setAttribute("aria-hidden", "true"); sel.tabIndex = -1;
    sel.addEventListener("click", function (e) { e.preventDefault(); });
    function label() {
      var o = sel.options[sel.selectedIndex];
      btn.textContent = (o ? o.textContent : "Select") + " \u25be";
      btn.title = o ? o.textContent : "";
    }
    function build() {
      menu.innerHTML = "";
      if (panel.getAttribute("dir")) menu.setAttribute("dir", panel.getAttribute("dir"));
      Array.prototype.forEach.call(sel.options, function (o) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "av-dd-opt"; b.setAttribute("role", "option");
        b.setAttribute("aria-selected", o.selected ? "true" : "false");
        b.disabled = !!o.disabled;
        var r = document.createElement("span"); r.className = "av-dd-radio"; r.setAttribute("aria-hidden", "true");
        var t = document.createElement("span"); t.textContent = o.textContent;
        paint(b, o.selected
          ? { background: "linear-gradient(90deg,#f0b93e 0%,#a8d8a8 55%,#2fd8e8 100%)", color: "#0a1433" }
          : { background: "rgba(255,255,255,.05)", color: o.disabled ? "rgba(255,217,122,.42)" : "#ffd97a" });
        paint(r, { border: "2px solid " + (o.selected ? "#0a1433" : "rgba(232,185,62,.9)"),
          background: o.selected ? "#0a1433" : "transparent" });
        b.appendChild(r); b.appendChild(t);
        b.addEventListener("click", function () {
          if (o.disabled) return;
          sel.value = o.value; label(); closeMenus(); btn.focus();
          sel.dispatchEvent(new Event("input", { bubbles: true }));
          sel.dispatchEvent(new Event("change", { bubbles: true }));
        });
        menu.appendChild(b);
      });
    }
    function open() {
      var wasOpen = openMenu && openMenu.menu === menu;
      closeMenus();
      if (wasOpen) return;
      build(); label();
      var rect = btn.getBoundingClientRect();
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var width = Math.min(Math.max(rect.width, 230), vw - 16);
      menu.style.width = width + "px";
      menu.style.left = Math.max(8, Math.min(rect.left, vw - width - 8)) + "px";
      menu.classList.add("open");
      var mh = Math.min(menu.scrollHeight, Math.floor(vh * 0.62));
      menu.style.maxHeight = mh + "px";
      var below = vh - rect.bottom - 10, above = rect.top - 10;
      if (below >= mh || (below >= 180 && below >= above)) menu.style.top = (rect.bottom + 6) + "px";
      else menu.style.top = Math.max(8, rect.top - mh - 6) + "px";
      btn.setAttribute("aria-expanded", "true");
      openMenu = { menu: menu, btn: btn };
      var cur = menu.querySelector("[aria-selected=true]:not(:disabled)") ||
                menu.querySelector(".av-dd-opt:not(:disabled)");
      if (cur) cur.focus();
    }
    btn.addEventListener("click", open);
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); }
    });
    menu.addEventListener("keydown", function (e) {
      var items = Array.prototype.filter.call(
        menu.querySelectorAll(".av-dd-opt"), function (b) { return !b.disabled; });
      var i = items.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); closeMenus(); btn.focus(); }
      else if (e.key === "Tab") { closeMenus(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); (items[i + 1] || items[0]).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (items[i - 1] || items[items.length - 1]).focus(); }
      else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
    });
    sel.addEventListener("change", label);
    if (window.MutationObserver) {
      new MutationObserver(label).observe(sel, { childList: true, subtree: true, attributes: true });
    }
    setInterval(label, 700);
    label();
  }
  document.addEventListener("pointerdown", function (e) {
    if (openMenu && !openMenu.menu.contains(e.target) && e.target !== openMenu.btn) closeMenus();
  }, true);
  window.addEventListener("resize", closeMenus);
  window.addEventListener("scroll", function (e) {
    if (openMenu && !openMenu.menu.contains(e.target)) closeMenus();
  }, true);
  ["#av-model", "#av-mode", "#av-gender", "#av-voice"].forEach(function (q) {
    enhanceSelect(panel.querySelector(q));
  });

  document.body.style.paddingBottom = "84px";

  var mode = "Chat", attachments = []; /* {file,text,url} */
  var log = panel.querySelector("#av-log"), input = panel.querySelector("#av-input");
  var modelSel = panel.querySelector("#av-model"), voiceSel = panel.querySelector("#av-voice");
  var genderSel = panel.querySelector("#av-gender"), talkBox = panel.querySelector("#av-talk");
  var attachBox = panel.querySelector("#av-attach"), fileInput = panel.querySelector("#av-file");
  /* Minimal idle panel (Arin 2026-12-31): compact topbar + composer
     only when empty; expands upward for typing with text, recording/
     transcribing, attachments, settings/canvas, or real messages.
     Status is ONE replaceable compact line above the composer —
     never chat bubbles, never duplicates. */
  var statusEl = panel.querySelector("#av-dict-status");
  var voiceBusy = false;
  function setStatus(msg) {
    if (statusEl) {
      statusEl.textContent = msg || "";
      statusEl.classList.toggle("on", !!msg);
    }
    refreshPanelSize();
  }
  function refreshPanelSize() {
    /* Shrink to minimal content height (Arin 2026-12-31): one short
       message = header + message + composer only, no huge empty navy
       space. Panel grows upward as content needs, capped by
       max-height (62dvh portrait / ~75% landscape); log scrolls
       inside only at the cap. Settings is in-flow content height
       (Arin 2027-01-01): panel = topbar + settings + composer only,
       no empty bottom, chat log hidden while settings open. */
    var tall = !!(panel.querySelector("#av-canvas.open") ||
      panel.classList.contains("av-history"));
    var expanded = !!(
      (log && log.children.length) ||
      (input && input.value.trim()) ||
      attachments.length || voiceBusy || tall
    );
    var wasOpen = panel.classList.contains("open");
    var oldH = wasOpen ? panel.getBoundingClientRect().height : 0;
    panel.style.removeProperty("height");
    panel.classList.toggle("av-expanded", expanded);
    panel.classList.toggle("av-tall", tall);
    if (expanded && log && !panel.classList.contains("av-history")) log.scrollTop = log.scrollHeight;
    if (wasOpen && oldH) {
      var newH = panel.getBoundingClientRect().height;
      if (Math.abs(newH - oldH) > 4) {
        panel.style.setProperty("height", oldH + "px", "important");
        void panel.offsetHeight;
        panel.style.setProperty("height", newH + "px", "important");
        clearTimeout(panel._avSizeT);
        panel._avSizeT = setTimeout(function () { panel.style.removeProperty("height"); }, 300);
        if (log && !panel.classList.contains("av-history")) log.scrollTop = log.scrollHeight;
      }
    }
  }

  /* Compact/history scroll intent (Arin 17:34). */
  panel.classList.add("av-compact");
  function setHistory(on) {
    if (panel.querySelector("#av-canvas.open")) on = true;
    var was = panel.classList.contains("av-history");
    panel.classList.toggle("av-history", !!on);
    panel.classList.toggle("av-compact", !on);
    var hb = panel.querySelector("#av-history-btn");
    if (hb) { hb.textContent = on ? "History \u2921" : "History \u2922";
      hb.setAttribute("aria-pressed", on ? "true" : "false");
      hb.title = on ? "Squeeze chat history" : "Expand chat history"; }
    if (on && !was && log) { var st = log.scrollTop; requestAnimationFrame(function(){ log.scrollTop = Math.max(0, st - 40); }); }
    if (!on && log) log.scrollTop = log.scrollHeight;
    refreshPanelSize();
  }
  if (log) {
    log.addEventListener("wheel", function (e) {
      if (e.deltaY < -4) setHistory(true);
      else if (e.deltaY > 4 && log.scrollHeight - log.scrollTop - log.clientHeight < 24) setHistory(false);
    }, { passive: true });
    var touchY = null;
    log.addEventListener("touchstart", function (e) { touchY = e.touches[0].clientY; }, { passive: true });
    log.addEventListener("touchmove", function (e) {
      if (touchY == null) return;
      var dy = e.touches[0].clientY - touchY;
      if (dy > 24) { setHistory(true); touchY = e.touches[0].clientY; }
      else if (dy < -24 && log.scrollHeight - log.scrollTop - log.clientHeight < 24) { setHistory(false); touchY = e.touches[0].clientY; }
    }, { passive: true });
    log.addEventListener("scroll", function () {
      if (panel.classList.contains("av-history") &&
          log.scrollHeight - log.scrollTop - log.clientHeight < 8 && panel._avHistScroll) setHistory(false);
    }, { passive: true });
  }
  panel.addEventListener("wheel", function (e) { if (e.deltaY < -4 && log && log.children.length > 1) setHistory(true); }, { passive: true });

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
    o.textContent = m.name + " — " + m.role + (m.cloud ? " — Cloud" : " — Local");
    modelSel.appendChild(o);
  });
  var modeSel = panel.querySelector("#av-mode");
  MODES.forEach(function (name) {
    var o = document.createElement("option"); o.value = name; o.textContent = name;
    modeSel.appendChild(o);
  });
  modeSel.value = mode;
  /* Mode -> server model (Arin 2026-12-31 NO device download):
     Chat=small server model, Code/Plan/Act=server code/chat,
     Generate=cloud generate. No consent/download ever. */
  var MODE_MODEL = { Chat: "cloud-small", Code: "cloud-code",
    Plan: "cloud-code", Act: "cloud-chat", Generate: "cloud-flux" };
  var prevChatModel = MODE_MODEL[mode] || "cloud-small";
  modelSel.value = prevChatModel;
  function genKindOf(id){ var m=MODELS.filter(function(x){return x.id===id;})[0]; return m&&m.genKind?m.genKind:null; }
  modelSel.addEventListener("change", function () {
    prevChatModel = modelSel.value;
    if (genKindOf(modelSel.value)) { mode="Generate"; modeSel.value=mode; }
    else if (mode==="Generate") { mode="Chat"; modeSel.value=mode; }
  });
  function applyModeModel() {
    var id = MODE_MODEL[mode] || "cloud-small";
    modelSel.value = id; prevChatModel = id;
    var m = MODELS.filter(function (x) { return x.id === id; })[0];
    setStatus("Mode: " + mode + " — model: " + (m ? m.name : id) +
      (mode === "Generate" ? " — pick Picture, Audio or Video model above." :
       mode === "Act" ? ". You will be asked to approve before anything is sent." : "."));
  }
  modeSel.addEventListener("change", function () {
    mode = modeSel.value;
    applyModeModel();
  });
  var settingsBox = panel.querySelector("#av-settings");
  var settingsBtn = panel.querySelector("#av-settings-btn");
  settingsBtn.addEventListener("click", function () {
    var open = settingsBox.classList.toggle("open");
    panel.classList.toggle("av-settings-open", open);
    settingsBtn.setAttribute("aria-expanded", open ? "true" : "false");
    refreshPanelSize();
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
  /* Sources popup: answer stays clean with one localized Sources
     line; details live in a side popup, links open a new page. */
  var SOURCES_LABELS = { en:"Sources", hy:"Աղբյուրներ", fa:"منابع", es:"Fuentes",
    fr:"Sources", de:"Quellen", ru:"Источники", ar:"المصادر", zh:"来源",
    ja:"出典", hi:"स्रोत", pt:"Fontes", it:"Fonti", ko:"출처",
    tr:"Kaynaklar", nl:"Bronnen", pl:"Źródła", uk:"Джерела",
    vi:"Nguồn", th:"แหล่งที่มา" };
  function sourcesLabel() {
    var lang = String(siteLang() || "en").toLowerCase().split("-")[0];
    return SOURCES_LABELS[lang] || SOURCES_LABELS.en;
  }
  function normalizeSources(cites) {
    if (!Array.isArray(cites)) return [];
    var seen = {}, out = [];
    cites.forEach(function (c) {
      var url = "", title = "", detail = "";
      if (typeof c === "string") { url = c; title = c; }
      else if (c && typeof c === "object") {
        url = String(c.url || c.link || c.href || "");
        title = String(c.title || c.name || c.label || url || "");
        detail = String(c.snippet || c.description || c.detail || c.text || "");
      }
      url = url.trim(); title = title.trim(); detail = detail.trim();
      if (!/^https?:\/\//i.test(url)) url = "";
      if (!title && !url && !detail) return;
      var key = (url || title) + "\n" + detail;
      if (seen[key]) return; seen[key] = 1;
      out.push({ title: (title || url).slice(0, 500), url: url.slice(0, 2000),
        detail: detail.slice(0, 1200) });
    });
    return out.slice(0, 50);
  }
  function parseLegacySources(text) {
    var t = String(text || "").trim();
    if (!/^Sources\s*:/i.test(t)) return null;
    var body = t.replace(/^Sources\s*:\s*/i, ""), cites = [];
    body.split(/\n+/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var m = /^\[(\d+)\]\s*\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*(.*)$/.exec(line);
      if (m) { cites.push({ title: m[2], url: m[3], detail: m[4] || "" }); return; }
      m = /^\[(\d+)\]\s*(https?:\/\/\S+)\s*(.*)$/.exec(line);
      if (m) { cites.push({ title: m[2], url: m[2], detail: m[3] || "" }); return; }
      m = /^\[(\d+)\]\s*(.+)$/.exec(line);
      if (m) cites.push({ title: m[2] });
      else if (cites.length) cites[cites.length - 1].detail =
        ((cites[cites.length - 1].detail || "") + " " + line).trim();
    });
    cites = normalizeSources(cites);
    return cites.length ? cites : null;
  }
  function cleanHistorySources(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (h) {
      if (!h || typeof h.t !== "string") return;
      var legacy = !h.me ? parseLegacySources(h.t) : null;
      if (legacy) {
        for (var i = out.length - 1; i >= 0; i--) {
          if (!out[i].me) { out[i].sources = normalizeSources((out[i].sources || []).concat(legacy)); break; }
        }
        return; /* full Sources bubble never returns to chat/history */
      }
      var item = { t: h.t, me: !!h.me };
      var src = normalizeSources(h.sources || h.citations);
      if (src.length && !item.me) item.sources = src;
      out.push(item);
    });
    return out;
  }
  var sourcesPopup = null, sourcesAnchor = null, sourcesPinned = false,
      sourcesCloseTimer = null, sourcesCurrent = [];
  function ensureSourcesPopup() {
    if (sourcesPopup) return sourcesPopup;
    sourcesPopup = document.createElement("aside");
    sourcesPopup.className = "av-sources-popup";
    sourcesPopup.setAttribute("role", "dialog");
    sourcesPopup.setAttribute("aria-modal", "false");
    sourcesPopup.innerHTML =
      "<div class='av-sources-head'><span class='av-sources-title'></span>" +
      "<button type='button' class='av-sources-close' aria-label='Close'>×</button></div>" +
      "<ol class='av-sources-list'></ol>";
    document.body.appendChild(sourcesPopup);
    sourcesPopup.querySelector(".av-sources-close").addEventListener("click", closeSourcesPopup);
    sourcesPopup.addEventListener("mouseenter", function () {
      if (sourcesCloseTimer) clearTimeout(sourcesCloseTimer);
    });
    sourcesPopup.addEventListener("mouseleave", scheduleSourcesClose);
    sourcesPopup.addEventListener("focusin", function () {
      if (sourcesCloseTimer) clearTimeout(sourcesCloseTimer);
    });
    sourcesPopup.addEventListener("focusout", scheduleSourcesClose);
    document.addEventListener("click", function (e) {
      if (!sourcesPopup.classList.contains("open")) return;
      if (sourcesPopup.contains(e.target) || (sourcesAnchor && sourcesAnchor.contains(e.target))) return;
      closeSourcesPopup();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sourcesPopup.classList.contains("open")) closeSourcesPopup();
    });
    window.addEventListener("resize", function () {
      if (sourcesPopup.classList.contains("open") && sourcesAnchor) positionSourcesPopup(sourcesAnchor);
    });
    return sourcesPopup;
  }
  function positionSourcesPopup(anchor) {
    var pop = ensureSourcesPopup(), r = anchor.getBoundingClientRect();
    var w = Math.min(370, window.innerWidth - 24);
    if (window.innerWidth > window.innerHeight && window.innerHeight <= 500)
      w = Math.min(430, window.innerWidth - 24);
    pop.style.width = w + "px";
    /* Side popup: beside the Sources line when room, otherwise the
       nearest screen side, always fully inside the viewport. */
    var left = r.right + 10;
    if (left + w > window.innerWidth - 12) left = r.left - w - 10;
    if (left < 12) left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left));
    pop.style.left = left + "px";
    pop.style.right = "auto";
    var h = Math.min(pop.scrollHeight || 320, window.innerHeight - 24);
    var top = Math.max(12, Math.min(r.top, window.innerHeight - h - 12));
    pop.style.top = top + "px";
  }
  function openSourcesPopup(anchor, cites, pinned) {
    var pop = ensureSourcesPopup();
    if (sourcesCloseTimer) clearTimeout(sourcesCloseTimer);
    sourcesAnchor = anchor; sourcesCurrent = normalizeSources(cites);
    sourcesPinned = !!pinned;
    var lang = siteLang();
    pop.lang = lang;
    pop.dir = RTL_LANGS[String(lang).toLowerCase().split("-")[0]] ? "rtl" : "ltr";
    pop.setAttribute("aria-label", sourcesLabel());
    pop.querySelector(".av-sources-title").textContent = sourcesLabel();
    var list = pop.querySelector(".av-sources-list"); list.innerHTML = "";
    sourcesCurrent.forEach(function (c, i) {
      var li = document.createElement("li"); li.className = "av-sources-item";
      var head = document.createElement(c.url ? "a" : "span");
      head.textContent = "[" + (i + 1) + "] " + c.title;
      if (c.url) {
        head.href = c.url; head.target = "_blank";
        head.rel = "noopener noreferrer";
      }
      li.appendChild(head);
      if (c.detail && c.detail !== c.title) {
        var d = document.createElement("span"); d.className = "av-sources-detail";
        d.textContent = c.detail; li.appendChild(d);
      }
      if (c.url && c.title !== c.url) {
        var u = document.createElement("span"); u.className = "av-sources-url";
        u.textContent = c.url; li.appendChild(u);
      }
      list.appendChild(li);
    });
    pop.classList.add("open");
    if (anchor) anchor.setAttribute("aria-expanded", "true");
    positionSourcesPopup(anchor);
  }
  function closeSourcesPopup() {
    if (sourcesCloseTimer) clearTimeout(sourcesCloseTimer);
    if (sourcesPopup) sourcesPopup.classList.remove("open");
    if (sourcesAnchor) sourcesAnchor.setAttribute("aria-expanded", "false");
    sourcesPinned = false;
  }
  function scheduleSourcesClose() {
    if (sourcesPinned) return;
    if (sourcesCloseTimer) clearTimeout(sourcesCloseTimer);
    sourcesCloseTimer = setTimeout(function () {
      if (!sourcesPinned) closeSourcesPopup();
    }, 220);
  }
  function attachSources(msgEl, cites) {
    var src = normalizeSources(cites);
    var old = msgEl.querySelector(".av-sources-line");
    if (old) old.remove();
    if (!src.length) return null;
    msgEl._avSources = src;
    var line = document.createElement("span"); line.className = "av-sources-line";
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "av-sources-btn";
    btn.textContent = sourcesLabel();
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("mouseenter", function () { openSourcesPopup(btn, src, sourcesPinned); });
    btn.addEventListener("mouseleave", scheduleSourcesClose);
    btn.addEventListener("focus", function () { openSourcesPopup(btn, src, sourcesPinned); });
    btn.addEventListener("blur", scheduleSourcesClose);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (sourcesPopup && sourcesPopup.classList.contains("open") &&
          sourcesAnchor === btn && sourcesPinned) closeSourcesPopup();
      else openSourcesPopup(btn, src, true);
    });
    line.appendChild(btn); msgEl.appendChild(line);
    return line;
  }
  function updateSourcesLabels() {
    log.querySelectorAll(".av-sources-btn").forEach(function (b) {
      b.textContent = sourcesLabel();
    });
    if (sourcesPopup && sourcesPopup.classList.contains("open") && sourcesAnchor)
      openSourcesPopup(sourcesAnchor, sourcesCurrent, sourcesPinned);
  }
  var chipsBox = panel.querySelector("#av-chips");
  function refreshChips() {
    if (chipsBox) chipsBox.classList.toggle("av-hide", !!(log && log.children.length));
  }
  /* ✓ = this message is saved in History on this device (Arin
     2027-01-01). Regenerate lives on the answer itself, not in
     Settings; it re-asks the user message right before that answer. */
  function addSavedCheck(d) {
    if (d.querySelector(".av-saved-check")) return;
    var c = document.createElement("span"); c.className = "av-saved-check";
    c.textContent = "✓"; c.title = "Saved on this device";
    c.setAttribute("aria-label", "Saved on this device");
    d.appendChild(c);
  }
  function addMsgTools(d, mine) {
    var tb = document.createElement("span"); tb.className = "av-tools";
    if (mine) {
      var eb = document.createElement("button"); eb.type = "button"; eb.textContent = "✎ Edit";
      eb.addEventListener("click", function () { input.value = d.dataset.avOrig; input.focus(); });
      tb.appendChild(eb);
    } else {
      var rb = document.createElement("button"); rb.type = "button"; rb.textContent = "↻ Regenerate";
      rb.title = "Regenerate this answer";
      rb.addEventListener("click", function () {
        if (aborter || genPoll) { setStatus("Wait for the current answer, or tap ■ Stop first."); return; }
        var prompt = "", n = d.previousElementSibling;
        while (n) { if (n.classList.contains("me")) { prompt = n.dataset.avOrig || ""; break; } n = n.previousElementSibling; }
        if (!prompt) prompt = lastUserText;
        if (!prompt) { setStatus("Nothing to regenerate yet."); return; }
        sendMessage(prompt, true);
      });
      tb.appendChild(rb);
    }
    d.appendChild(tb);
  }
  function say(text, mine, restoring, sources) {
    var d = document.createElement("div"); d.className = "av-msg" + (mine ? " me" : "");
    d.dataset.avOrig = text; d.innerHTML = renderMarkdown(text);
    if (!mine && sources) attachSources(d, sources);
    if (text !== "…") { addSavedCheck(d); addMsgTools(d, mine); }
    log.appendChild(d); log.scrollTop = log.scrollHeight; refreshChips();
    if (!restoring) {
      var item = { t: text, me: !!mine };
      var src = normalizeSources(sources);
      if (src.length && !mine) item.sources = src;
      history.push(item); saveHistory();
    }
    refreshPanelSize();
    translateEl(d);
    return d;
  }
  function updateMsg(d, text, final){
    d.dataset.avOrig=text; d.innerHTML=renderMarkdown(text);
    if (d._avSources) attachSources(d, d._avSources);
    if (final && text !== "…") { addSavedCheck(d); if (!d.classList.contains("me")) addMsgTools(d, false); }
    refreshPanelSize();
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
    /* Preserve generated media / progress / tool children across
       translation re-renders (they are not part of the text). */
    function setText(html) {
      var keep = [];
      el.querySelectorAll("video,audio,img,.av-gen-progress,.av-gen-note,.av-tools,.av-sources-line,.av-saved-check")
        .forEach(function (n) { keep.push(n); });
      el.innerHTML = html;
      keep.forEach(function (n) { el.appendChild(n); });
    }
    if (lang === "en") { setText(renderMarkdown(orig)); el.removeAttribute("title"); return; }
    translateText(orig, lang).then(function (out) {
      if (siteLang() !== lang) return;
      setText(renderMarkdown(out));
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
    updateSourcesLabels();
  }
  var lastLang = siteLang();
  setInterval(function () {
    var l = siteLang();
    if (l !== lastLang) { lastLang = l; applyChatDir(); translateChat(); fillVoices(); }
  }, 500);
  /* Restore history + draft across selector reload, then translate. */
  var INTERNAL_RE = /^(Agent Vahagn, Step \d|Listening\b|Attach a picture|Mode: |Thinking: |New chat\.|History: |Memory (saved|cleared)|Exported |Code copied\.|Voice test|Dictation\b|Upload|Text extracted from|Received in |Act mode:|Generate \(|Share unavailable|Chat copied|Nothing to regenerate|Canvas is empty|.*attached \(|.*attached locally only|.*selected, not loaded)/;
  history = cleanHistorySources(history);
  history = history.filter(function (h, i) {
    if (!h.me && INTERNAL_RE.test(String(h.t || ""))) return false;
    if (i && history[i-1].t === h.t && history[i-1].me === h.me) return false;
    return true;
  });
  saveHistory();
  history.forEach(function (h) { say(h.t, h.me, true, h.sources); });
  try { input.value = sessionStorage.getItem("av-chat-draft") || ""; } catch (e) {}
  input.addEventListener("input", function () {
    try { sessionStorage.setItem("av-chat-draft", input.value); } catch (e) {}
    refreshPanelSize();
  });
  input.addEventListener("focus", refreshPanelSize);
  input.addEventListener("blur", refreshPanelSize);
  refreshPanelSize();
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
  var voiceStatus = panel.querySelector("#av-voice-status");
  function setVoiceStatus(msg) { if (voiceStatus) voiceStatus.textContent = msg; }
  function genderOf(v) {
    var n = String((v && v.name) || "").toLowerCase();
    if (/\bfemale\b|woman/.test(n)) return "female";
    if (/\bmale\b|\bman\b/.test(n)) return "male";
    if (FEMALE.test(n)) return "female";
    if (MALE.test(n)) return "male";
    return "any"; /* unknown — Android/Google/Samsung often give no gender */
  }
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
  function genderRank(v, want) {
    if (want === "any") return 0;
    var g = genderOf(v);
    return g === want ? 0 : g === "any" ? 1 : 2;
  }
  function allVoices() {
    try { return ("speechSynthesis" in window && speechSynthesis.getVoices()) || []; }
    catch (e) { return []; }
  }
  /* Best usable voice: selected language first, exact gender first,
     unknown-gender next, opposite-gender last — never empty when the
     browser has any voice for the language. */
  function sortedVoices(lang, want) {
    var voices = allVoices();
    var inLang = voices.filter(function (v) { return voiceLangMatches(v.lang, lang); });
    var pool = inLang.length ? inLang : voices.slice();
    return pool.sort(function (a, b) {
      var d = genderRank(a, want) - genderRank(b, want);
      if (d) return d;
      return (b.default ? 1 : 0) - (a.default ? 1 : 0);
    });
  }
  function describeVoice(v, lang, want) {
    if (!("speechSynthesis" in window)) return "Voice is not available in this browser.";
    if (!v) return "Server voice ready for this language — Test voice and talk-back use it.";
    var label = v.name + " (" + v.lang + ")";
    if (want === "any") return "Voice: " + label + ".";
    if (genderOf(v) === want) return (want === "male" ? "Male" : "Female") + " voice: " + label + ".";
    /* Arin 2026-12-31: pitch-shifted female still sounded female.
       Never promise pitch again — English/Spanish use a real distinct
       server voice; other languages honestly say device limitation. */
    var base = String(lang || "").toLowerCase().split("-")[0];
    if (base === "en" || base === "es") return (want === "male" ? "Male" : "Female") +
      " server voice (real distinct voice) — Test voice and talk-back use it.";
    return "Server voice for this language — Test voice and talk-back use it.";
  }
  /* Restore gender/voice/talk-back across selector reload. */
  try {
    var savedGender = sessionStorage.getItem("av-gender");
    if (savedGender === "female" || savedGender === "male" || savedGender === "any") genderSel.value = savedGender;
    var savedTalk = sessionStorage.getItem("av-talk");
    if (savedTalk != null) talkBox.checked = savedTalk === "1";
  } catch (e) {}
  function fillVoices() {
    var want = genderSel.value, keep = voiceSel.value;
    try { keep = keep || sessionStorage.getItem("av-voice") || ""; } catch (e) {}
    var lang = siteLang();
    var list = sortedVoices(lang, want);
    voiceSel.innerHTML = "";
    /* Distinct male/female choices first (Arin 2026-12-31): real
       server voices en/es, Piper bank voice for other languages.
       Clear labels only: Male/Female + language + voice name.
       No "unknown"/garbled text, no same voice labeled both. */
    var LANG_LABEL = { en: "English", hy: "Armenian", fa: "Persian", es: "Spanish",
      fr: "French", de: "German", ru: "Russian", ar: "Arabic", zh: "Chinese",
      ja: "Japanese", hi: "Hindi", pt: "Portuguese", it: "Italian", ko: "Korean",
      tr: "Turkish", nl: "Dutch", pl: "Polish", uk: "Ukrainian", vi: "Vietnamese", th: "Thai" };
    var base = baseLangCode(lang);
    /* Selectable distinct SERVER voices, no visitor download (Arin
       2026-12-31: at least 4 male + 4 female English). Aura+Orpheus. */
    var SERVER_VOICES = {
      en: { male: ["Orion","Arcas","Perseus","Angus","Orpheus","Helios","Zeus"],
            female: ["Asteria","Luna","Stella","Athena","Hera"] },
      es: { male: ["Alvaro","Sirio","Nestor","Javier"],
            female: ["Diana","Carina","Celeste","Aquila","Selena","Estrella"] }
    };
    var distinct = [];
    if (SERVER_VOICES[base]) {
      ["male","female"].forEach(function (g) {
        SERVER_VOICES[base][g].forEach(function (name, i) {
          var provider = "aura";
          distinct.push([g, (g === "male" ? "Male" : "Female") + " — " +
            LANG_LABEL[base] + " — " + name + " (server)",
            "__server_" + provider + ":" + name.toLowerCase()]);
        });
      });
    }
    /* Other languages: real server Piper voice first (Worker /tts,
       all 20 languages, no visitor download — Arin 2027-01-01:
       talk-back was silent because only en/es/ar reached the server). */
    if (!SERVER_VOICES[base]) {
      distinct.push(["any", (LANG_LABEL[base] || base) + " — Piper (server)",
        "__server_piper:" + base]);
    }
    if (want === "male" || want === "female")
      distinct = distinct.filter(function (pair) {
        return pair[0] === want || pair[0] === "any"; });
    distinct.forEach(function (pair) {
      var o = document.createElement("option");
      o.value = pair[2]; o.textContent = pair[1];
      voiceSel.appendChild(o);
    });
    list.filter(function (v) {
      var g = genderOf(v);
      return voiceLangMatches(v.lang, lang) && g !== "any" &&
        (want === "any" || g === want);
    }).forEach(function (v) {
      var o = document.createElement("option"); o.value = v.name;
      var g = genderOf(v);
      var gLabel = g === "male" ? "Male — " : "Female — ";
      o.textContent = gLabel + (LANG_LABEL[baseLangCode(v.lang)] || v.lang) +
        " — " + v.name + " (" + v.lang + ")";
      voiceSel.appendChild(o);
    });
    if (!voiceSel.children.length) {
      var o = document.createElement("option"); o.value = ""; o.textContent = "Default browser voice"; voiceSel.appendChild(o);
    }
    var keepOk = list.some(function (v) {
        return v.name === keep && voiceLangMatches(v.lang, lang); }) ||
      (SERVER_VOICES[base] && /^__server_(aura|orpheus):[a-z]+$/.test(keep || "")) ||
      keep === "__server_piper:" + base;
    var firstServer = distinct.length ? distinct[0][2] : "";
    voiceSel.value = keepOk ? keep : (firstServer || (list.length ? list[0].name : ""));
    if (!voiceSel.value && voiceSel.children.length) voiceSel.selectedIndex = 0;
    var chosen = list.filter(function (v) { return v.name === voiceSel.value; })[0] || list[0] || null;
    setVoiceStatus(describeVoice(chosen, lang, want));
    try {
      sessionStorage.setItem("av-gender", genderSel.value);
      sessionStorage.setItem("av-voice", voiceSel.value);
      sessionStorage.setItem("av-talk", talkBox.checked ? "1" : "0");
    } catch (e) {}
  }
  genderSel.addEventListener("change", fillVoices);
  voiceSel.addEventListener("change", function () {
    var dm = /^__server_(aura|orpheus):([a-z]+)$/.exec(voiceSel.value || "");
    if (dm) { var lbl = voiceSel.options[voiceSel.selectedIndex].textContent;
      genderSel.value = /^Female/.test(lbl) ? "female" : "male"; }
    try { sessionStorage.setItem("av-voice", voiceSel.value);
      sessionStorage.setItem("av-gender", genderSel.value); } catch (e) {}
    var lang = siteLang(), want = genderSel.value;
    var v = allVoices().filter(function (x) { return x.name === voiceSel.value; })[0] || null;
    setVoiceStatus(describeVoice(v, lang, want));
  });
  talkBox.addEventListener("change", function () {
    try { sessionStorage.setItem("av-talk", talkBox.checked ? "1" : "0"); } catch (e) {}
  });
  if ("speechSynthesis" in window) {
    fillVoices();
    /* Voices load async on Android/Chrome: refill when they arrive,
       plus timed retries for browsers that never fire the event. */
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", fillVoices);
    else speechSynthesis.onvoiceschanged = fillVoices;
    setTimeout(fillVoices, 300); setTimeout(fillVoices, 1200);
  } else {
    fillVoices();
  }
  function pickVoice(lang, want) {
    var list = sortedVoices(lang, want);
    return list.filter(function (v) { return v.name === voiceSel.value; })[0] || list[0] || null;
  }
  var serverAudio = null, serverAudioUrl = "";
  /* One persistent audio element, unlocked inside the mic/Test tap,
     so talk-back play() is not rejected as autoplay after the long
     chat+TTS fetch chain on Android (Arin 2027-01-01). */
  function primeServerAudio() {
    try {
      if (!serverAudio) serverAudio = new Audio();
      if (!serverAudio.paused) return;
      var wasMuted = serverAudio.muted;
      serverAudio.muted = true;
      serverAudio.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
      var pr = serverAudio.play();
      if (pr && pr.then) pr.then(function () {
        try { serverAudio.pause(); serverAudio.currentTime = 0; } catch (e) {}
        serverAudio.muted = wasMuted;
      }).catch(function () { serverAudio.muted = wasMuted; });
      else serverAudio.muted = wasMuted;
    } catch (e) {}
  }
  var lastWarm = 0;
  function warmVoiceServer() {
    var now = Date.now();
    if (now - lastWarm < 240000) return;
    lastWarm = now;
    try { fetch("https://agent-vahagn-piper.onrender.com/health",
      { mode: "no-cors", cache: "no-store" }).catch(function () {}); } catch (e) {}
  }
  /* Preload the Piper voice for the current language in parallel
     with listening, so the first talk-back does not wait 7-14s for
     the voice model to load/switch on the free server. */
  var lastTtsWarm = 0, lastTtsWarmLang = "";
  function warmTtsVoice(langOverride) {
    var lang = String(langOverride || siteLang() || "en").toLowerCase().split("-")[0];
    if (lang === "en" || lang === "es") return; /* Aura is already fast */
    var now = Date.now();
    if (lang === lastTtsWarmLang && now - lastTtsWarm < 240000) return;
    lastTtsWarm = now; lastTtsWarmLang = lang;
    try {
      fetch(VOICE_ENDPOINT + "/tts", { method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: ".", language: lang }) })
        .then(function (r) { return r.arrayBuffer(); }).catch(function () {});
    } catch (e) {}
  }
  function pauseMusicForSpeech() {
    if (window.__avMusicControl) window.__avMusicControl.pauseForDictation();
  }
  function resumeMusicAfterSpeech() {
    if (typeof voiceMode !== "undefined" && voiceMode) return; /* stay paused whole voice session */
    if (window.__avMusicControl) window.__avMusicControl.resumeAfterDictation();
  }
  /* Server voice for ALL 20 languages (Worker /tts: Aura en/es,
     Piper other 18, Orpheus ar fallback). Returns true when server
     audio is playing; false -> browser voice fallback. */
  function speakServer(spoken, lang, want, force, done) {
    var base = String(lang || "").toLowerCase().split("-")[0];
    var TTS_LANGS = ["en","hy","fa","es","fr","de","ru","ar","zh","ja","hi",
      "pt","it","ko","tr","nl","pl","uk","vi","th"];
    if (TTS_LANGS.indexOf(base) < 0) return Promise.resolve(false);
    if (typeof fetch === "undefined") return Promise.resolve(false);
    var sel = /^__server_((?:aura|orpheus):[a-z]+)$/.exec(voiceSel.value || "");
    if (sel && base !== "en" && base !== "es") sel = null;
    if (!sel && voiceSel.value && !/^__server_piper:/.test(voiceSel.value)) {
      /* Explicit browser voice: respect it only if it matches the
         spoken language; a stale other-language pick must not
         silence talk-back after detection switches language. */
      var chosen = allVoices().filter(function (v) {
        return v.name === voiceSel.value; })[0];
      if (chosen && voiceLangMatches(chosen.lang, lang)) return Promise.resolve(false);
    }
    setVoiceStatus("Preparing voice…");
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 45000) : null;
    return fetch(VOICE_ENDPOINT + "/tts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      signal: ctrl ? ctrl.signal : undefined,
      body: JSON.stringify({ text: String(spoken || "").slice(0, 600), language: base, gender: want, voice: sel ? sel[1] : "" })
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) { setVoiceStatus("Server voice unavailable (HTTP " + res.status + ") — trying browser voice."); return false; }
      var voiceName = res.headers.get("X-Agent-Vahagn-Voice") || "server voice";
      return res.blob().then(function (blob) {
        if (!blob.size) return false;
        if (!serverAudio) serverAudio = new Audio();
        try { serverAudio.pause(); } catch (e) {}
        if ("speechSynthesis" in window) { try { speechSynthesis.cancel(); } catch (e) {} }
        pauseMusicForSpeech();
        if (serverAudioUrl) { try { URL.revokeObjectURL(serverAudioUrl); } catch (e) {} }
        serverAudioUrl = URL.createObjectURL(blob);
        serverAudio.muted = false;
        serverAudio.src = serverAudioUrl;
        var label = (want === "male" ? "Male" : want === "female" ? "Female" : "Server") +
          " server voice (" + voiceName + ")";
        serverAudio.onended = function () { resumeMusicAfterSpeech(); setVoiceStatus(label + "."); if (done) done(); };
        serverAudio.onerror = function () { resumeMusicAfterSpeech(); if (done) done(); };
        setVoiceStatus(label + " — speaking…");
        return serverAudio.play().then(function () { return true; })
          .catch(function (e) {
            resumeMusicAfterSpeech();
            setVoiceStatus("Voice playback blocked (" + ((e && e.name) || e) +
              ") — trying browser voice.");
            return false; });
      });
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      setVoiceStatus("Server voice unreachable — trying browser voice.");
      return false; });
  }
  function speak(text, force, langOverride) {
    /* Returns a promise resolving when speech ENDS (or fails), so the
       hands-free voice loop never listens while speaking (echo).
       langOverride = detected language for reply talk-back. */
    return new Promise(function (resolve) {
      var finished = false;
      function done() { if (!finished) { finished = true; resolve(); } }
      /* Safety: never hang the voice loop on a stuck utterance. */
      setTimeout(done, 60000);
      if (!force && !talkBox.checked) { done(); return; }
      var lang = langOverride || siteLang(), want = genderSel.value;
      /* Translate first, but never let a slow/blocked translator make
         Test voice silently do nothing — fall back to the original.
         Reply already in detected language: translateText is a no-op
         pass when it cannot improve it. */
      var clean = String(text || "")
        .replace(/https?:\/\/\S+/g, "")
        .replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();
      /* langOverride = reply already written in the detected
         language; re-translating it only delays/mangles speech. */
      var translated = langOverride ? Promise.resolve(clean)
        : Promise.race([
            translateText(clean, lang),
            new Promise(function (res) { setTimeout(function () { res(clean); }, 2500); })
          ]).catch(function () { return clean; });
      translated.then(function (spoken) {
        if (!force && !talkBox.checked) { done(); return; }
        /* Sentence chunks: first short chunk reaches Piper first, so
           first audio starts sooner on the slow free server instead
           of waiting for the whole reply to synthesize. */
        var chunks = String(spoken || clean).split(/(?<=[.!?。！？])\s+/)
          .filter(Boolean);
        if (!chunks.length) chunks = [spoken || clean];
        var ci = 0;
        (function nextChunk() {
          if (ci >= chunks.length) { done(); return; }
          var chunk = chunks[ci++];
          var chunkDone = ci >= chunks.length ? done : nextChunk;
          speakServer(chunk, lang, want, force, chunkDone).then(function (played) {
            if (played) return;
            speakBrowser(chunk, lang, want, force, chunkDone);
          });
        })();
      });
    });
  }

  function speakBrowser(spoken, lang, want, force, done) {
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        setVoiceStatus("Voice is not available in this browser and server voice was unavailable.");
        if (force) setStatus("Voice test: speech is not available in this browser.");
        if (done) done();
        return;
      }
      try {
        var v = pickVoice(lang, want);
        /* Armenian text read by English voice = gibberish (Arin
           2026-12-31 17:31). Never speak with wrong-language voice;
           honest status until server Piper / device voice exists. */
        if (v && !voiceLangMatches(v.lang, lang)) {
          setVoiceStatus("No " + lang + " voice available — server and browser voice both unavailable for this language.");
          if (done) done();
          return;
        }
        var u = new SpeechSynthesisUtterance(spoken || text);
        if (v) { u.voice = v; u.lang = v.lang; }
        else u.lang = SPEECH_LANGS[lang] || lang || "en-US";
        u.pitch = 1; u.rate = 1; /* no pitch gender promise (Arin 2026-12-31) */
        pauseMusicForSpeech();
        var started = false;
        u.onstart = function () {
          started = true;
          setVoiceStatus(describeVoice(v, lang, want).replace(/\.$/, "") + " — speaking…");
        };
        u.onend = function () { resumeMusicAfterSpeech(); setVoiceStatus(describeVoice(v, lang, want)); if (done) done(); };
        u.onerror = function (ev) {
          var err = (ev && ev.error) || "unknown";
          resumeMusicAfterSpeech();
          if (done) done();
          if (err === "interrupted" || err === "canceled") return;
          setVoiceStatus("Voice error: " + err + ". Check device volume and text-to-speech settings.");
          if (force) setStatus("Voice test failed: " + err + ". Check device volume and text-to-speech settings.");
        };
        setVoiceStatus(describeVoice(v, lang, want).replace(/\.$/, "") + " — starting…");
        try { speechSynthesis.resume(); } catch (e) {}
        var go = function () {
          try { speechSynthesis.resume(); } catch (e) {}
          speechSynthesis.speak(u);
          /* Android Chrome/Brave sometimes drops the first utterance
             after cancel(): retry once if nothing started. */
          setTimeout(function () {
            if (!started && !speechSynthesis.speaking && !speechSynthesis.pending) {
              try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) {}
            }
          }, 700);
        };
        if (speechSynthesis.speaking || speechSynthesis.pending) {
          speechSynthesis.cancel();
          setTimeout(go, 150); /* cancel()+speak() same tick drops speech on Android */
        } else go();
      } catch (e) {
        resumeMusicAfterSpeech();
        setVoiceStatus("Voice error: " + (e && e.message ? e.message : e));
        if (force) setStatus("Voice test failed: " + (e && e.message ? e.message : e));
        if (done) done();
      }
  }
  panel.querySelector("#av-test-voice").addEventListener("click", function () {
    /* Force: test must work even when Talk back is unchecked. The old
       code restored the checkbox before async translation finished,
       so the test silently no-oped. */
    var want = genderSel.value;
    primeServerAudio(); warmVoiceServer();
    speak("Hello, I am Agent Vahagn. This is the " +
      (want === "any" ? "" : want + " ") + "voice test.", true);
  });

  function syncPanelH() {
    document.documentElement.style.setProperty("--av-panel-h", Math.round(panel.getBoundingClientRect().height) + "px");
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(syncPanelH).observe(panel);
  function syncLauncher() {
    document.body.classList.toggle("av-panel-open", panel.classList.contains("open"));
    syncPanelH();
    if (panel.classList.contains("open") && log) {
      requestAnimationFrame(function () { log.scrollTop = log.scrollHeight; });
    }
  }
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(syncLauncher).observe(panel, { attributes: true, attributeFilter: ["class"] });
  }
  launcher.addEventListener("click", function () {
    panel.classList.toggle("open"); syncLauncher();
    refreshPanelSize();
    if (panel.classList.contains("open")) input.focus();
  });
  panel.querySelector("#av-close").addEventListener("click", function () { panel.classList.remove("open"); syncLauncher(); });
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
    refreshPanelSize();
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
        f.text().then(function (t) { a.text = t.slice(0, 200000); setStatus("Text extracted from " + f.name + " (" + t.length + " chars)."); }).catch(function () {});
      } else {
        setStatus(f.name + " attached. Nothing uploaded yet.");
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

  /* Connections are preconfigured server-side (Arin 2027-01-01):
     visitors never enter endpoints or keys. Attachments ride with
     the chat message to the Worker; there is no separate upload
     endpoint and no visitor-typed URL is ever fetched. */
  panel.querySelector("#av-upload-btn").addEventListener("click", function () {
    if (!attachments.length) { setStatus("Attach a picture, audio, video or file first."); return; }
    setStatus(attachments.length + " file(s) attached — they are sent with your message when you press Send. Nothing to configure.");
  });

  /* Dictation: MediaRecorder -> Agent Vahagn voice Worker /stt
     (Whisper large-v3-turbo server-side, all 20 selector languages
     incl. Armenian hy + Persian fa). Browser SpeechRecognition is
     only a fallback where recording is unavailable — Chrome/Brave
     do not support hy-AM recognition and fail silently/generically,
     which is why Armenian/Persian dictation wrote nothing. Worker
     returns honest 503 stt_not_configured until the GROQ_API_KEY
     secret is set in Cloudflare; that exact status is shown, never
     a fake transcript. Transcript goes to the composer for Send. */
  var VOICE_ENDPOINT = "https://agent-vahagn-voice.arinmn.workers.dev";
  function setDictStatus(msg) {
    voiceBusy = /^(Listening|Transcribing|Asking for microphone)/.test(msg || "");
    setStatus(msg);
  }
  var mediaRec = null, mediaStream = null, mediaChunks = [], mediaTimer = null, browserRec = null;
  /* Music dictation hold (Arin 2026-12-31): pause music the moment
     dictate is clicked; resume only after dictation/transcription
     finishes, and only if site-extras recorded it was playing and
     not manually paused/muted. Every exit path below (success,
     empty, permission denied, error, cancel/stop, timeout) calls
     resumeMusicAfterDictation(), which is idempotent. */
  function pauseMusicForDictation() {
    if (window.__avMusicControl) window.__avMusicControl.pauseForDictation();
  }
  function resumeMusicAfterDictation() {
    if (voiceMode) return; /* endVoiceMode clears voiceMode first, then resumes */
    if (window.__avMusicControl) window.__avMusicControl.resumeAfterDictation();
  }
  /* Persistent mic stream + AudioContext for the whole voice session
     (Arin 2027-01-01: answer took 3-4 repeats). Root cause: a NEW
     AudioContext was created per turn inside the getUserMedia promise,
     outside any user gesture — on Android it starts "suspended", the
     analyser reads flat silence (rms=0), speech is never detected, and
     every turn recorded the full 20s no-speech window before STT even
     started. Repeats during those 20s landed in the same recording;
     only the first question got answered. Fix: create/resume the
     context inside the 🎤 tap, keep stream+analyser alive across
     turns, and only restart the MediaRecorder per turn. */
  var voiceStream = null, voiceCtx = null, voiceAnalyser = null;
  function ensureVoiceCtx() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!voiceCtx || voiceCtx.state === "closed") voiceCtx = new AC();
      if (voiceCtx.state === "suspended" && voiceCtx.resume) voiceCtx.resume();
      return voiceCtx;
    } catch (e) { return null; }
  }
  function stopStream() {
    /* Per-turn stop: timer only. The mic stream stays open for the
       next turn (no getUserMedia latency, no clipped first words). */
    if (mediaTimer) { clearTimeout(mediaTimer); mediaTimer = null; }
  }
  function releaseVoiceStream() {
    if (voiceStream) { voiceStream.getTracks().forEach(function (t) { t.stop(); }); voiceStream = null; }
    mediaStream = null; voiceAnalyser = null;
  }
  /* ---- Auto-language hands-free voice (Arin 2026-12-31) ----
     Press 🎤 once: listen in ANY language (Whisper auto-detect, no
     forced selector language), silence ends the turn, transcript
     auto-sends (no second 🎤 press, no Send press), answer talks
     back in the detected language, then listening resumes. Tap ⏹
     to end voice mode. Music pauses for the whole voice session and
     resumes after only if it was playing. Never listens while
     speaking (echo). Manual typing/Send unchanged outside voice. */
  var LANG_NAME_TO_CODE = { english: "en", armenian: "hy", persian: "fa", farsi: "fa",
    spanish: "es", french: "fr", german: "de", russian: "ru", arabic: "ar",
    chinese: "zh-CN", mandarin: "zh-CN", cantonese: "zh-CN", japanese: "ja",
    hindi: "hi", portuguese: "pt", italian: "it", korean: "ko", turkish: "tr",
    dutch: "nl", polish: "pl", ukrainian: "uk", vietnamese: "vi", thai: "th" };
  var SELECTOR_LANGS = ["en","hy","fa","es","fr","de","ru","ar","zh-CN","ja",
    "hi","pt","it","ko","tr","nl","pl","uk","vi","th"];
  function normalizeDetectedLang(value) {
    var v = String(value || "").trim().toLowerCase().replace(/_/g, "-");
    if (!v) return "";
    if (v === "zh" || v.indexOf("zh-") === 0) return "zh-CN";
    var base = v.split("-")[0];
    if (SELECTOR_LANGS.indexOf(base) >= 0) return base;
    return LANG_NAME_TO_CODE[v] || "";
  }
  function setActiveLanguage(code) {
    code = normalizeDetectedLang(code);
    if (!code) return siteLang();
    if (window.__avSetSiteLang) window.__avSetSiteLang(code);
    else { try { localStorage.setItem("site-lang", code); } catch (e) {} }
    applyChatDir();
    /* lastLang interval in translate section also fires; call now so
       reply/voice use the detected language immediately. */
    if (typeof translateChat === "function") translateChat();
    if (typeof fillVoices === "function") fillVoices();
    return code;
  }
  var voiceMode = false, voiceFailures = 0, voiceGen = 0, voiceTurnActive = false;
  var voiceTiming = {}; /* diagnostic readout per turn (Arin 2027-01-01) */
  /* Session language lock: selector language at mic start (if not
     English) or first detected language locks the session; turns
     transcribe forced in it so detection cannot jump ja/ru/fa/en
     between repeats (Arin 2027-01-01, Armenian president x6). */
  var voiceLockLang = "";
  var micBtn = panel.querySelector("#av-mic");
  function paintMic() {
    micBtn.textContent = voiceMode ? "⏹" : "🎤";
    micBtn.title = voiceMode ? "End voice mode" : "Voice mode — speak any language";
    micBtn.setAttribute("aria-label", micBtn.title);
    micBtn.classList.toggle("listening", voiceMode);
  }
  function endVoiceMode(msg) {
    if (!voiceMode) return;
    voiceMode = false; voiceGen++; voiceTurnActive = false;
    if (mediaRec && mediaRec.state !== "inactive") { try { mediaRec.stop(); } catch (e) {} }
    if (browserRec) { try { browserRec.stop(); } catch (e) {} browserRec = null; }
    try { if (serverAudio) serverAudio.pause(); } catch (e) {}
    if ("speechSynthesis" in window) { try { speechSynthesis.cancel(); } catch (e) {} }
    stopStream(); releaseVoiceStream(); paintMic();
    resumeMusicAfterDictation();
    setDictStatus(msg || "Voice mode ended.");
  }
  function voiceTurnDone(gen) {
    /* Single-flight: next listen starts ONLY after this turn fully
       ends (STT+chat+TTS), so questions can never stack in a queue. */
    voiceTurnActive = false;
    if (!voiceMode || gen !== voiceGen) return;
    setTimeout(function () {
      if (voiceMode && gen === voiceGen && !voiceTurnActive) listenOnce(gen);
    }, 250);
  }
  function scriptLanguage(t) {
    t = String(t || "");
    var n = function (re) { return (t.match(re) || []).length; };
    if (n(/[԰-֏]/g) >= 2) return "hy";
    if (n(/[Ѐ-ӿ]/g) >= 2) return /[іїєґІЇЄҐ]/.test(t) ? "uk" : "ru";
    if (n(/[؀-ۿ]/g) >= 2) return /[پچژگ]/.test(t) || /[یک]/.test(t) ? "fa" : "ar";
    if (n(/[ऀ-ॿ]/g) >= 2) return "hi";
    if (n(/[฀-๿]/g) >= 2) return "th";
    if (n(/[가-힣]/g) >= 2) return "ko";
    if (n(/[぀-ヿ]/g) >= 2) return "ja";
    if (n(/[一-鿿]/g) >= 2) return "zh-CN";
    return "";
  }
  function onVoiceTranscript(text, detectedRaw, gen) {
    var clean = String(text || "").trim();
    if (!voiceMode || gen !== voiceGen) return;
    if (!clean) {
      voiceTurnActive = false;
      voiceFailures++;
      if (voiceFailures >= 6) { endVoiceMode("Voice mode ended — no speech heard. Tap 🎤 to try again."); return; }
      setDictStatus("Heard no words. Listening again — speak any language…");
      voiceTurnDone(gen); return;
    }
    /* Garbage guard: locked script language but transcript mostly
       other scripts = mis-heard. Ask again, never answer unrelated. */
    if (voiceLockLang && ["hy","fa","ru","ar","uk","hi","th","ko","ja","zh-CN"].indexOf(voiceLockLang) >= 0) {
      var letters = clean.replace(/[^\p{L}]/gu, "");
      var scriptRe = { hy:/[԰-֏]/g, fa:/[؀-ۿ]/g, ar:/[؀-ۿ]/g, ru:/[Ѐ-ӿ]/g, uk:/[Ѐ-ӿ]/g,
        hi:/[ऀ-ॿ]/g, th:/[฀-๿]/g, ko:/[가-힣]/g, ja:/[぀-ヿ]/g, "zh-CN":/[一-鿿]/g }[voiceLockLang];
      var inScript = scriptRe ? (clean.match(scriptRe) || []).length : 0;
      if (letters.length >= 4 && inScript / letters.length < 0.5) {
        voiceFailures++;
        if (voiceFailures >= 6) { endVoiceMode("Voice mode ended — could not hear clearly. Tap 🎤 to try again."); return; }
        setDictStatus("Heard unclear — listening again, please repeat…");
        voiceTurnDone(gen); return;
      }
    }
    var scriptLang = scriptLanguage(clean);
    var detected = normalizeDetectedLang(detectedRaw);
    var chosen = scriptLang || detected;
    /* Unknown detection (e.g. Armenian heard as Hebrew): never guess
       English and answer gibberish — ask to repeat instead. */
    if (!chosen && !voiceLockLang) {
      voiceFailures++;
      if (voiceFailures >= 6) { endVoiceMode("Voice mode ended — could not detect language. Tap 🎤 to try again."); return; }
      setDictStatus("Heard unclear — listening again, please repeat…");
      voiceTurnDone(gen); return;
    }
    if (voiceTurnActive) return; /* drop duplicates, never queue */
    voiceTurnActive = true;
    voiceFailures = 0;
    /* No jumping: if locked and neither script nor Worker lock-switch
       confirms a new language, stay locked. Worker only returns a
       different language on a clear-margin switch, so trust it then. */
    if (voiceLockLang && chosen && chosen !== voiceLockLang && !scriptLang && detected === voiceLockLang) chosen = voiceLockLang;
    var lang = setActiveLanguage(chosen || voiceLockLang) || siteLang();
    /* Never hard-lock English: next turn auto-detects again so the
       user can switch to Armenian/Persian/Russian freely. */
    voiceLockLang = lang === "en" ? "" : lang;
    warmVoiceServer(); warmTtsVoice(lang); /* Piper loads while chat answers */
    say(clean, true);
    input.value = "";
    try { sessionStorage.removeItem("av-chat-draft"); } catch (e) {}
    refreshPanelSize();
    setDictStatus("Heard (" + lang + (voiceTiming.stt ? ", detect " + voiceTiming.stt + "s" : "") + ") — answering, please wait…");
    /* sendMessage is defined below; hoisted function declaration. */
    Promise.resolve(sendMessage(clean, false, false, { lang: lang, voiceLoop: true }))
      .catch(function () {})
      .then(function () { voiceTurnDone(gen); });
  }
  function onVoiceError(msg, gen, fatal) {
    voiceTurnActive = false;
    if (!voiceMode || gen !== voiceGen) return;
    voiceFailures++;
    if (fatal || voiceFailures >= 6) { endVoiceMode(msg); return; }
    setDictStatus(msg + " Listening again…");
    voiceTurnDone(gen);
  }
  var WHISPER_LANG_NAMES = { en: "english", hy: "armenian", fa: "persian", es: "spanish",
    fr: "french", de: "german", ru: "russian", ar: "arabic", "zh-CN": "chinese", ja: "japanese",
    hi: "hindi", pt: "portuguese", it: "italian", ko: "korean", tr: "turkish", nl: "dutch",
    pl: "polish", uk: "ukrainian", vi: "vietnamese", th: "thai" };
  function transcribeLocalFallback(blob, gen, cloudErr) { onVoiceError(cloudErr, gen); }
  function transcribeBlob(blob, mime, gen) {
    var ext = mime.indexOf("mp4") >= 0 ? "m4a" : mime.indexOf("ogg") >= 0 ? "ogg" : "webm";
    var fd = new FormData();
    fd.append("file", blob, "dictation." + ext);
    fd.append("language", voiceLockLang || "auto");
    /* Preferred only from a real non-English lock; English selector
       default must not bias detection toward English. */
    fd.append("preferred", voiceLockLang || "");
    fd.append("allow_switch", "1");
    fd.append("task", "transcribe");
    voiceTiming.sttStart = Date.now();
    setDictStatus("Transcribing — detecting language…");
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var fetchTimer = ctrl ? setTimeout(function () { ctrl.abort(); }, 30000) : null;
    fetch(VOICE_ENDPOINT + "/stt", { method: "POST", body: fd,
      signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (r.ok && data && data.ok) {
          voiceTiming.stt = ((Date.now() - voiceTiming.sttStart) / 1000).toFixed(1);
          voiceTiming.provider = data.provider || "";
          onVoiceTranscript(data.text, data.language || data.detected_language, gen);
          return;
        }
        var err = (data && data.error) || {};
        transcribeLocalFallback(blob, gen,
          err.message || ("Dictation failed: HTTP " + r.status + "."));
      });
    }).catch(function (e) {
      transcribeLocalFallback(blob, gen, (e && e.name === "AbortError")
        ? "Dictation timed out."
        : "Dictation service unreachable (" + (e && e.message ? e.message : e) + ").");
    }).then(function () { if (fetchTimer) clearTimeout(fetchTimer); });
  }
  function startBrowserVoice(gen) {
    /* Fallback only where recording is unavailable. Browser
       recognition cannot auto-detect; it uses the active language
       and says so honestly. Silence end = recognition onend. */
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      endVoiceMode("Voice unavailable: this browser cannot record audio and has no speech recognition.");
      return;
    }
    var lang = siteLang();
    browserRec = new SR(); browserRec.interimResults = true; browserRec.continuous = false;
    browserRec.lang = SPEECH_LANGS[lang] || lang || "en-US";
    var heard = "";
    browserRec.onresult = function (e) {
      heard = ""; for (var i = 0; i < e.results.length; i++) heard += e.results[i][0].transcript;
    };
    browserRec.onend = function () {
      browserRec = null;
      if (!voiceMode || gen !== voiceGen) return;
      onVoiceTranscript(heard, lang, gen);
    };
    browserRec.onerror = function (e) {
      var code = (e && e.error) || "unknown";
      if (code === "aborted") return;
      onVoiceError(code === "not-allowed" || code === "service-not-allowed"
        ? "Microphone permission was denied. Allow microphone access for this site, then tap 🎤."
        : code === "language-not-supported"
          ? "Browser recognition does not support " + browserRec.lang + "."
          : "Dictation stopped: " + code + ".", gen,
        code === "not-allowed" || code === "service-not-allowed");
    };
    try {
      browserRec.start();
      setDictStatus("Listening (" + browserRec.lang + ", browser recognition — no auto-detect)… tap ⏹ to end.");
    } catch (e) {
      browserRec = null;
      onVoiceError("Dictation could not start: " + (e && e.message ? e.message : e), gen, true);
    }
  }
  var LISTEN_MSG = "Listening — speak any language. I answer out loud, then keep listening. Tap ⏹ to end.";
  function listenOnce(gen) {
    if (!voiceMode || gen !== voiceGen || voiceTurnActive) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia ||
        typeof MediaRecorder === "undefined") {
      startBrowserVoice(gen); return;
    }
    ensureVoiceCtx();
    var haveStream = voiceStream && voiceStream.getAudioTracks().some(function (t) { return t.readyState === "live"; });
    if (!haveStream) setDictStatus("Starting microphone…");
    var streamP = haveStream ? Promise.resolve(voiceStream)
      : navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    streamP.then(function (stream) {
      if (!voiceMode || gen !== voiceGen) {
        if (stream !== voiceStream) stream.getTracks().forEach(function (t) { t.stop(); });
        return;
      }
      voiceStream = stream; mediaStream = stream; mediaChunks = [];
      var mime = ["audio/ogg;codecs=opus", "audio/ogg", "audio/mp4", "audio/webm;codecs=opus", "audio/webm"]
        .filter(function (m) { return !MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(m); })[0] || "";
      try { mediaRec = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 }) : new MediaRecorder(stream, { audioBitsPerSecond: 32000 }); }
      catch (e) { mediaRec = new MediaRecorder(stream); }
      var usedMime = mediaRec.mimeType || mime || "audio/webm";
      mediaRec.ondataavailable = function (e) { if (e.data && e.data.size) mediaChunks.push(e.data); };
      mediaRec.onerror = function (e) {
        stopStream(); mediaRec = null;
        onVoiceError("Recording failed: " + ((e && e.error && e.error.message) || "unknown error") + ".", gen);
      };
      mediaRec.onstop = function () {
        var blob = new Blob(mediaChunks, { type: usedMime });
        mediaRec = null; stopStream();
        if (!voiceMode || gen !== voiceGen) return;
        if (!blob.size) { onVoiceTranscript("", "", gen); return; }
        transcribeBlob(blob, usedMime, gen);
      };
      /* Analyser on the persistent, gesture-resumed context. */
      var analyser = voiceAnalyser;
      if (!analyser) {
        try {
          var actx = ensureVoiceCtx();
          if (actx) {
            var srcNode = actx.createMediaStreamSource(stream);
            analyser = actx.createAnalyser(); analyser.fftSize = 2048;
            srcNode.connect(analyser);
            voiceAnalyser = analyser;
          }
        } catch (e) { analyser = null; }
      }
      mediaRec.start(250);
      setDictStatus(LISTEN_MSG);
      /* End-of-speech: adaptive RMS threshold. Speech, then ~0.9s
         quiet ends the turn. No speech in 12s ends the turn (loop
         retries, then stops). 30s hard cap. Flat analyser (rms
         exactly 0, suspended context) caps the turn at 10s instead
         of silently recording the full window. */
      var startedAt = Date.now(), speechAt = 0, loudTicks = 0;
      voiceTiming.recordStart = startedAt;
      var floor = 0.002, flatSince = 0;
      var levelData = analyser ? new Uint8Array(analyser.fftSize) : null;
      var tick = setInterval(function () {
        if (!mediaRec || mediaRec.state === "inactive" || !voiceMode || gen !== voiceGen) {
          clearInterval(tick); return;
        }
        var now = Date.now(), elapsed = now - startedAt;
        if (elapsed > 25000) { mediaRec.stop(); return; }
        if (!analyser) { if (elapsed > 8000) mediaRec.stop(); return; }
        if (voiceCtx && voiceCtx.state === "suspended" && voiceCtx.resume) voiceCtx.resume();
        analyser.getByteTimeDomainData(levelData);
        var sum = 0;
        for (var i = 0; i < levelData.length; i++) {
          var v = (levelData[i] - 128) / 128; sum += v * v;
        }
        var rms = Math.sqrt(sum / levelData.length);
        var peak = 0;
        for (var j = 0; j < levelData.length; j += 8) {
          var pv = Math.abs(levelData[j] - 128) / 128; if (pv > peak) peak = pv;
        }
        if (rms === 0 && peak === 0) {
          /* Analyser flat (suspended context) but recorder may still
             capture: stop at 5s and transcribe, never hold 10-12s
             while the user repeats into one recording. */
          if (!flatSince) flatSince = now;
          if (now - flatSince > 5000) { mediaRec.stop(); return; }
        } else flatSince = 0;
        /* Sensitive VAD (diagnostic 2027-01-01): old 0.010 RMS floor
           missed quiet/far speech (TV/phone), so turns ran the full
           12s no-speech window with repeats inside one recording. */
        var threshold = Math.max(0.0035, Math.min(0.016, floor * 2.2));
        if (rms > threshold || peak > 0.07) {
          if (++loudTicks >= 2) speechAt = now;
        } else {
          loudTicks = 0;
          if (rms > 0 && rms < floor) floor = rms;
          else if (rms > 0) floor = floor * 0.98 + rms * 0.02;
          if (speechAt && now - speechAt > 750 && elapsed > 1100) { mediaRec.stop(); return; }
          if (!speechAt && elapsed > 8000) { mediaRec.stop(); return; }
        }
      }, 100);
      mediaTimer = setTimeout(function () {
        if (mediaRec && mediaRec.state !== "inactive") mediaRec.stop();
      }, 27000);
    }).catch(function (e) {
      var name = (e && e.name) || "";
      var fatal = name === "NotAllowedError" || name === "SecurityError" || name === "NotFoundError";
      onVoiceError(name === "NotAllowedError" || name === "SecurityError"
        ? "Microphone permission was denied. Allow microphone access for this site, then tap 🎤."
        : name === "NotFoundError" ? "No microphone was found on this device."
        : "Microphone could not start: " + ((e && e.message) || name || e) + ".", gen, fatal);
    });
  }
  micBtn.addEventListener("click", function () {
    if (voiceMode) { endVoiceMode("Voice mode ended."); return; }
    voiceMode = true; voiceFailures = 0;
    var startLang = normalizeDetectedLang(siteLang());
    voiceLockLang = (startLang && startLang !== "en") ? startLang : "";
    var gen = ++voiceGen;
    /* Inside the tap gesture: resume the persistent AudioContext so
       the analyser actually reads levels on later turns too. */
    ensureVoiceCtx();
    primeServerAudio(); warmVoiceServer(); warmTtsVoice();
    pauseMusicForDictation();
    panel.classList.add("open");
    paintMic(); refreshPanelSize();
    /* Talk-back is part of voice mode even if checkbox was off. */
    listenOnce(gen);
  });
  paintMic();

  /* ---- Extras: thinking popup, saved chats, code preview,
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
      setStatus("Thinking: "+pair[1]+(thinking==="off"?"":". Only models that support thinking use it."));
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

  panel.querySelector("#av-new").addEventListener("click",function(){
    try{
      var all=JSON.parse(localStorage.getItem("av-chats")||"[]");
      if(history.length) all.push({at:new Date().toISOString(),messages:history});
      localStorage.setItem("av-chats",JSON.stringify(all.slice(-20)));
    }catch(e){}
    history=[]; saveHistory(); log.innerHTML=""; input.value=""; refreshChips();
    try{sessionStorage.removeItem("av-chat-draft");}catch(e){}
    setStatus("New chat. Previous chat saved in History."); refreshPanelSize();
  });
  panel.querySelector("#av-history-btn").addEventListener("click",function(){
    setHistory(!panel.classList.contains("av-history"));
  });
  panel.querySelector("#av-saved-btn").addEventListener("click",function(){
    var all=[]; try{all=JSON.parse(localStorage.getItem("av-chats")||"[]");}catch(e){}
    if(!all.length){ setStatus("History: no saved chats yet. Current chat is kept on this device ("+history.length+" messages)."); return; }
    setStatus("History: "+all.length+" saved chat(s) on this device. Latest: "+
      all.slice(-3).map(function(c){return c.at.slice(0,10)+" ("+c.messages.length+" msgs)";}).join(", ")+
      ". Pick a number to restore it.");
    themedPrompt("Restore saved chat number 1-"+all.length+" (blank = cancel):","").then(function(pick){
      var n=parseInt(pick,10);
      if(n>=1&&n<=all.length){
        history=cleanHistorySources(all[n-1].messages.slice()); saveHistory(); log.innerHTML="";
        history.forEach(function(h){say(h.t,h.me,true,h.sources);}); translateChat(); refreshChips(); refreshPanelSize();
      }
    });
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
    refreshPanelSize(); canvasBox.scrollIntoView({block:"nearest"});
  }
  panel.querySelector("#av-canvas-close").addEventListener("click",function(){canvasBox.classList.remove("open");refreshPanelSize();});
  log.addEventListener("click",function(e){
    var btn=e.target.closest("[data-av-act]"); if(!btn) return;
    var pre=btn.closest(".av-msg").querySelector("pre"); if(!pre) return;
    var code=pre.textContent, lang=pre.dataset.lang||"";
    if(btn.dataset.avAct==="copy"&&navigator.clipboard) navigator.clipboard.writeText(code).then(function(){setStatus("Code copied.");});
    if(btn.dataset.avAct==="run"||btn.dataset.avAct==="canvas") openCanvas(code,lang);
  });

  var aborter=null, lastUserText="", genPoll=null;
  var stopBtn=panel.querySelector("#av-stop");
  stopBtn.addEventListener("click",function(){
    if(genPoll){ genPoll.cancelled=true; if(genPoll._wake) genPoll._wake(); }
    if(aborter) aborter.abort();
  });

  function renderCitations(cites, target){
    var src=normalizeSources(cites);
    if(!src.length) return;
    var msg=target;
    if(!msg){
      var msgs=log.querySelectorAll(".av-msg:not(.me)");
      msg=msgs.length?msgs[msgs.length-1]:null;
    }
    if(msg) attachSources(msg,src);
  }
  function mediaUrl(j){
    return j.media_url||j.image_url||j.video_url||j.audio_url||j.url||j.image_data_url||
      (j.data&&j.data[0]&&(j.data[0].url||(j.data[0].b64_json?"data:image/png;base64,"+j.data[0].b64_json:"")))||"";
  }
  function mediaKind(j){
    var k=String((j&&j.kind)||(genKindOf(modelSel.value)||"image")||"image").toLowerCase();
    return k==="picture"||k==="photo"?"image":k;
  }
  function appendMedia(d,j){
    var url=mediaUrl(j); if(!url) return false;
    var kind=mediaKind(j);
    var el=document.createElement(kind==="video"?"video":kind==="audio"?"audio":"img");
    el.src=url; if(kind!=="image"){ el.controls=true; el.preload="metadata"; }
    if(kind==="image") el.alt="Generated picture";
    el.style.maxWidth="100%"; el.style.borderRadius="10px"; el.style.display="block"; el.style.marginTop="6px";
    d.appendChild(el); refreshPanelSize(); log.scrollTop=log.scrollHeight;
    return true;
  }
  function renderMedia(j){
    var url=mediaUrl(j); if(!url) return false;
    var d=say("Generated "+mediaKind(j)+": "+url);
    return appendMedia(d,j);
  }
  /* Generate polling (Arin 2026-12-31): Worker /generate audio/video
     may return 202 {pending:true, job_id}. Poll /generate-status with
     themed progress in the placeholder bubble until audio_url/
     video_url arrives; honest busy/error; Stop cancels checking. */
  function genProgressPct(j, elapsedMs){
    var p=j?Number(j.progress):NaN;
    if(isFinite(p)&&p>0) return Math.max(4,Math.min(98,p<=1?p*100:p));
    /* No upstream %: creep toward 92% over ~4 minutes, never fake 100. */
    return Math.min(92, 8 + (elapsedMs/240000)*84);
  }
  function showGenProgress(out,kind,j,elapsedMs,note){
    var secs=Math.round(elapsedMs/1000);
    var pct=Math.round(genProgressPct(j,elapsedMs));
    var label="Generating "+kind+"… "+pct+"% · "+secs+"s — free queue, please wait. Stop cancels checking.";
    out.dataset.avOrig=label;
    out.innerHTML="";
    var t=document.createElement("div"); t.textContent=label; out.appendChild(t);
    var bar=document.createElement("div"); bar.className="av-gen-progress";
    bar.setAttribute("role","progressbar"); bar.setAttribute("aria-valuemin","0");
    bar.setAttribute("aria-valuemax","100"); bar.setAttribute("aria-valuenow",String(pct));
    bar.setAttribute("aria-label","Generating "+kind);
    var fill=document.createElement("i"); fill.style.width=pct+"%"; bar.appendChild(fill);
    out.appendChild(bar);
    if(note){ var n=document.createElement("div"); n.className="av-gen-note"; n.textContent=note; out.appendChild(n); }
    setStatus(label);
    refreshPanelSize(); log.scrollTop=log.scrollHeight;
  }
  function pollGenerate(initial,kind,statusUrl,out){
    var jobId=String(initial.job_id||initial.id||"");
    var started=Date.now(), failures=0;
    var state={cancelled:false}; genPoll=state;
    showGenProgress(out,kind,initial,0,initial.limits||"");
    function wait(ms){
      return new Promise(function(res){
        var t=setTimeout(res,ms);
        state._wake=function(){ clearTimeout(t); res(); };
      });
    }
    function step(){
      if(state.cancelled) throw {name:"AbortError",message:"cancelled"};
      if(Date.now()-started>12*60*1000){
        throw new Error("Still generating after 12 minutes (free queue). Job "+jobId+
          " may still finish upstream — try Generate again later. Nothing was faked.");
      }
      return wait(4000).then(function(){
        if(state.cancelled) throw {name:"AbortError",message:"cancelled"};
        showGenProgress(out,kind,initial,Date.now()-started,initial.limits||"");
        aborter=("AbortController" in window)?new AbortController():null;
        return fetch(statusUrl,{method:"POST",
          headers:{"Content-Type":"application/json","Accept":"application/json"},
          body:JSON.stringify({kind:kind,job_id:jobId}),
          signal:aborter?aborter.signal:undefined});
      }).then(function(r){
        return r.text().then(function(t){
          var j=null; try{ j=JSON.parse(t); }catch(e){}
          if(state.cancelled) throw {name:"AbortError",message:"cancelled"};
          if(!r.ok){
            var m=(j&&j.error&&j.error.message)||(j&&j.message)||("HTTP "+r.status);
            var busy=r.status===429||r.status===503;
            if(!busy&&r.status>=500&&++failures<3){
              showGenProgress(out,kind,initial,Date.now()-started,
                "Status check hiccup ("+m+") — retrying…");
              return step();
            }
            throw new Error(busy?("Generate is busy: "+m):m);
          }
          failures=0;
          if(j&&(j.pending||(!mediaUrl(j)&&j.ok!==false))){
            initial=j; showGenProgress(out,kind,j,Date.now()-started,j.limits||"");
            return step();
          }
          if(j&&mediaUrl(j)) return j;
          throw new Error((j&&j.error&&j.error.message)||"Generation finished without a media file. Nothing was generated.");
        });
      }).catch(function(err){
        if(state.cancelled||(err&&err.name==="AbortError")) throw {name:"AbortError",message:"cancelled"};
        if(err&&/Still generating|Generate is busy|without a media/.test(err.message)) throw err;
        if(++failures<3){
          showGenProgress(out,kind,initial,Date.now()-started,
            "Connection hiccup — retrying status check…");
          return step();
        }
        throw new Error("Generate status check failed: "+(err&&err.message||err));
      });
    }
    return step().then(function(j){ if(genPoll===state) genPoll=null; return j; },
      function(err){ if(genPoll===state) genPoll=null; throw err; });
  }
  function extractReply(j){
    return j.reply||j.output||j.message||j.text||
      (j.choices&&j.choices[0]&&((j.choices[0].message&&j.choices[0].message.content)||(j.choices[0].delta&&j.choices[0].delta.content)))||"";
  }

  var sendInFlight=false;
  function sendMessage(text,isRegen,actApproved,opts){ opts=opts||{}; var replyLang=opts.lang||siteLang();
    if(sendInFlight&&!actApproved){ setStatus("Answering — please wait, one question at a time."); return Promise.resolve(); }
    sendInFlight=true;
    var _done=function(){sendInFlight=false;};
    return sendMessageInner(text,isRegen,actApproved,opts).then(_done,_done); }
  function sendMessageInner(text,isRegen,actApproved,opts){ opts=opts||{}; var replyLang=opts.lang||siteLang();
    if(genPoll){ genPoll.cancelled=true; if(genPoll._wake) genPoll._wake(); }
    if(text&&!isRegen) lastUserText=text;
    var searchOn=!opts.voiceLoop&&panel.querySelector("#av-search").checked;
    var deep=!opts.voiceLoop&&panel.querySelector("#av-deep").checked;
    /* Preconfigured server-side only: Worker /chat or /generate. */
    var isGen=!!genKindOf(modelSel.value); var url=isGen?(VOICE_ENDPOINT+"/generate"):(VOICE_ENDPOINT+"/chat");
    if(mode==="Act"&&!actApproved){
      return themedConfirm("Approve sending this Act request to the server?").then(function(ok){
        if(ok) return sendMessageInner(text,isRegen,true,opts);
        setStatus("Act cancelled by you. Nothing sent.");
      });
    }
    var msgs=history.slice(opts.voiceLoop?-6:-20).map(function(h){return {role:h.me?"user":"assistant",content:h.t};});
    if(text&&(!msgs.length||msgs[msgs.length-1].content!==text||msgs[msgs.length-1].role!=="user"))
      msgs.push({role:"user",content:text});
    var payload={
      mode:mode, model:modelSel.value, message:text, messages:msgs, stream:true,
      language:replyLang, thinking:opts.voiceLoop?"off":thinking, voice_fast:!!opts.voiceLoop,
      web_search:searchOn||undefined,
      deep_research:deep||undefined,
      generate:isGen?{kind:genKindOf(modelSel.value),prompt:text}:undefined,
      history:history.slice(-20),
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
    return fetch(url,{method:"POST",headers:{"Content-Type":"application/json","Accept":"text/event-stream, application/json"},
      body:JSON.stringify(payload),signal:aborter?aborter.signal:undefined})
    .then(function(r){
      if(!r.ok) return r.text().then(function(t){
        var m="HTTP "+r.status;
        try{var j=JSON.parse(t); m=(j.error&&j.error.message)||j.message||m;}catch(e){ if(t) m+=": "+t.slice(0,300); }
        throw new Error(m);
      });
      var ct=r.headers.get("content-type")||"";
      if(r.body&&r.body.getReader&&(/event-stream|text\/plain/.test(ct))){
        var reader=r.body.getReader(), dec=new TextDecoder(), buf="";
        function pump(){
          return reader.read().then(function(res){
            if(res.done) return;
            buf+=dec.decode(res.value,{stream:true});
            var lines=buf.split("\n"); buf=lines.pop();
            lines.forEach(function(line){
              line=line.trim();
              /* SSE framing never enters the bubble (Arin screenshot:
                 "event: citationsevent: citations" leaked twice). */
              if(!line||line==="[DONE]"||/^(event|id|retry):/.test(line)) return;
              line=line.replace(/^data:\s*/,"").trim();
              if(!line||line==="[DONE]"||/^(event|id|retry):/.test(line)) return;
              try{ var j=JSON.parse(line); acc+=extractReply(j)||""; if(j.citations||j.sources) finalJson=j; }
              catch(e){ acc+=line.replace(/event:\s*citations/g,""); }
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
      /* 202 pending audio/video: poll /generate-status (themed
         progress, Stop cancels) instead of showing the poll
         instruction as the final reply. */
      if(isGen&&finalJson&&finalJson.pending&&(finalJson.job_id||finalJson.id)){
        var gkind=mediaKind(finalJson);
        if(gkind==="audio"||gkind==="video"){
          var statusUrl=/\/generate\/?$/.test(url)?url.replace(/\/generate\/?$/,"/generate-status")
            :(VOICE_ENDPOINT+"/generate-status");
          acc="";
          return pollGenerate(finalJson,gkind,statusUrl,out).then(function(done){
            finalJson=done;
            acc=String(extractReply(done)||("Generated "+gkind+": "+mediaUrl(done)));
          });
        }
      }
    })
    .then(function(){
      stopBtn.classList.remove("on"); aborter=null;
      acc=String(acc||"").replace(/event:\s*citations/g,"").trim();
      var embeddedSources=null, embeddedAt=acc.search(/\n\s*Sources\s*:\s*\n\s*\[1\]/i);
      if(embeddedAt>0){
        embeddedSources=parseLegacySources(acc.slice(embeddedAt).trim());
        if(embeddedSources) acc=acc.slice(0,embeddedAt).trim();
      }
      if(!acc) acc="(empty reply from endpoint)";
      updateMsg(out,acc,true);
      var answer={t:acc,me:false};
      var answerSources=normalizeSources(
        (finalJson?(finalJson.citations||finalJson.sources)||[]:[]).concat(embeddedSources||[]));
      if(answerSources.length) answer.sources=answerSources;
      history.push(answer); saveHistory();
      if(answerSources.length) renderCitations(answerSources,out);
      translateEl(out);
      var hadMedia=false;
      if(finalJson){
        hadMedia=appendMedia(out,finalJson)||renderMedia(finalJson); }
      if(hadMedia) setStatus("Generated "+mediaKind(finalJson)+" ready.");
      return speak(hadMedia?("Generated "+mediaKind(finalJson)+" ready."):(opts.voiceLoop?acc.split(/(?<=[.!?。！？])\s+/).slice(0,2).join(" ").slice(0,170):acc.slice(0,600)),
        !!opts.voiceLoop, replyLang);
    })
    .catch(function(err){
      stopBtn.classList.remove("on"); aborter=null;
      var wasGen=isGen&&finalJson&&finalJson.pending;
      var msg=(err&&err.name==="AbortError")
        ?(wasGen?"Generation checking cancelled by you. The upstream job may still finish, but this page stopped checking."
                 :("Stopped."+(acc?" Partial reply kept above.":"")))
        :("Send failed: "+err.message);
      if(acc&&!wasGen){ updateMsg(out,acc,true); history.push({t:acc,me:false}); saveHistory(); }
      else { updateMsg(out,msg,true); history.push({t:msg,me:false}); saveHistory(); }
      setStatus(msg);
    });
  }

  /* Demo prompt chips: empty state only, vanish after first message.
     Labels translate with the chat UI; the original prompt is sent
     and the bubble itself is translated for display. */
  if (chipsBox) chipsBox.addEventListener("click", function (e) {
    var b = e.target.closest("[data-av-prompt]"); if (!b) return;
    input.value = b.getAttribute("data-av-prompt");
    var form = panel.querySelector("#av-form");
    if (form.requestSubmit) form.requestSubmit();
    else form.dispatchEvent(new Event("submit", { cancelable: true }));
  });
  refreshChips();
  /* Status dot + read-only Connections list: Worker /health flags.
     Display only — no visitor configuration (Arin 2027-01-01). */
  var statusDot = panel.querySelector("#av-status-dot");
  function renderConnections(j) {
    var box = panel.querySelector("#av-connections");
    if (!box) return;
    if (!j) { box.textContent = "Server connections unreachable right now — nothing for you to configure."; return; }
    var c = j.connections || {}, f = j.configured || {};
    function on(v) { return v ? "✅ on" : "— not connected yet"; }
    var rows = [
      ["Chat API (cloud models)", on(c.chat_api !== undefined ? c.chat_api : f.chat)],
      ["Small Local models (server)", on(c.small_local_models !== undefined ? c.small_local_models : f.small_models)],
      ["Web search", on(c.web_search !== undefined ? c.web_search : f.search)],
      ["Picture generate (Cloudflare / Hugging Face)", on(c.picture_generate !== undefined ? c.picture_generate : f.generate)],
      ["Audio generate (Hugging Face)", on(c.audio_generate !== undefined ? c.audio_generate : f.generate_audio)],
      ["Video generate", on(c.video_generate !== undefined ? c.video_generate : f.generate_video)],
      ["Dictation + talk-back voice", on((c.dictation !== undefined ? c.dictation : f.stt) && (c.talk_back !== undefined ? c.talk_back : f.tts))],
      ["Translator", on(c.translator !== undefined ? c.translator : f.translator)],
      ["MCP tools", "— coming later with account sign-in"],
      ["File attachments", "✅ sent with your message"]
    ];
    box.innerHTML = "";
    rows.forEach(function (r) {
      var d = document.createElement("div");
      d.textContent = r[0] + ": " + r[1];
      box.appendChild(d);
    });
  }
  function checkHealth() {
    if (!statusDot || !window.fetch) return;
    fetch(VOICE_ENDPOINT + "/health", { headers: { "Accept": "application/json" } })
      .then(function (r) { return r.json().catch(function () { return { ok: r.ok }; }); })
      .then(function (j) {
        var svc = j.services || j.features || j;
        function flag() {
          for (var i = 0; i < arguments.length; i++)
            if (svc[arguments[i]] !== undefined) return !!svc[arguments[i]];
          return null;
        }
        var parts = [["Chat", flag("chat", "chat_ok")], ["Voice", flag("voice", "stt", "tts")],
                     ["Search", flag("search", "web_search")]];
        var known = parts.filter(function (p) { return p[1] !== null; });
        var allOk = j.ok !== false && known.every(function (p) { return p[1]; });
        var label = "Agent Vahagn Cloud: " + (known.length
          ? parts.map(function (p) { return p[0] + " " + (p[1] === null ? "?" : p[1] ? "on" : "off"); }).join(" \u00b7 ")
          : (j.ok === false ? "unavailable" : "online"));
        statusDot.className = allOk ? "av-ok" : "av-warn";
        statusDot.title = label; statusDot.setAttribute("aria-label", label);
        renderConnections(j);
      })
      .catch(function () {
        renderConnections(null);
        statusDot.className = "av-warn";
        var label = "Agent Vahagn Cloud: unreachable (offline or Worker down)";
        statusDot.title = label; statusDot.setAttribute("aria-label", label);
      });
  }
  checkHealth();
  setInterval(checkHealth, 90000);
  launcher.addEventListener("click", checkHealth);
  /* Shared chat link: #chat=<base64url transcript> loads on open. */
  (function loadSharedChat() {
    var m = /[#&]chat=([A-Za-z0-9_-]+)/.exec(location.hash || "");
    if (!m || m[1].length > 120000) return;
    try {
      var b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var shared = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(shared) || !shared.length) return;
      shared = cleanHistorySources(shared.filter(function (h) { return h && typeof h.t === "string"; })
                     .slice(-100).map(function (h) {
                       return { t: h.t.slice(0, 4000), me: !!h.me,
                         sources: h.sources || h.citations };
                     }));
      if (!shared.length) return;
      function applyShared() {
        history = shared; saveHistory(); log.innerHTML = "";
        history.forEach(function (h) { say(h.t, h.me, true, h.sources); });
        translateChat(); refreshChips(); refreshPanelSize();
        panel.classList.add("open");
        setStatus("Shared chat loaded from link.");
      }
      if (history.length && JSON.stringify(history) !== JSON.stringify(shared)) {
        themedConfirm("Open the shared Agent Vahagn chat? It replaces the chat saved on this device (your current chat will be replaced).")
          .then(function (ok) { if (ok) applyShared(); });
      } else applyShared();
    } catch (e) { setStatus("That shared chat link could not be read."); }
  })();

  panel.querySelector("#av-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text && !attachments.length) return;
    if (text) say(text, true);
    input.value = "";
    try { sessionStorage.removeItem("av-chat-draft"); } catch (e) {}
    refreshPanelSize();
    sendMessage(text,false);
  });
})();
