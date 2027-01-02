(function () {
  "use strict";
  /* Umami analytics placeholder: add website ID from cloud.umami.is to enable.
     <script defer src="https://cloud.umami.is/script.js" data-website-id="REPLACE_ME"></script> */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js?v=20270101sharescroll2").then(function(r){r.update(); if(navigator.serviceWorker.controller){var _rl=false;navigator.serviceWorker.addEventListener("controllerchange",function(){if(_rl)return;_rl=true;location.reload();});}}).catch(function () {});
    });
  }
  /* Translate: persists in localStorage + googtrans cookie, all pages. */
  /* Custom glossy language selector (native dropdown was white and
     boxy, Arin 2026-12-30): rounded pill button + rounded glossy
     drop-down menu matching the site. */
  var LANGS = [["en", "English"], ["hy", "\u0540\u0561\u0575\u0565\u0580\u0565\u0576"], ["fa", "\u0641\u0627\u0631\u0633\u06cc"], ["es", "Espa\u00f1ol"],
   ["fr", "Fran\u00e7ais"], ["de", "Deutsch"], ["ru", "\u0420\u0443\u0441\u0441\u043a\u0438\u0439"], ["ar", "\u0627\u0644\u0639\u0631\u0628\u064a\u0629"],
   ["zh-CN", "\u4e2d\u6587"], ["ja", "\u65e5\u672c\u8a9e"],
   ["hi", "\u0939\u093f\u0928\u094d\u0926\u0940"], ["pt", "Portugu\u00eas"], ["it", "Italiano"], ["ko", "\ud55c\uad6d\uc5b4"],
   ["tr", "T\u00fcrk\u00e7e"], ["nl", "Nederlands"], ["pl", "Polski"], ["uk", "\u0423\u043a\u0440\u0430\u0457\u043d\u0441\u044c\u043a\u0430"],
   ["vi", "Ti\u1ebfng Vi\u1ec7t"], ["th", "\u0e44\u0e17\u0e22"]];
  var saved = "en";
  try { saved = localStorage.getItem("site-lang") || "en"; } catch (e) {}
  var sel = document.createElement("button");
  sel.id = "lang-select"; sel.type = "button";
  sel.setAttribute("aria-label", "Language");
  sel.style.cssText = "position:fixed;top:70px;right:14px;z-index:2147483000;background:linear-gradient(180deg,#1c2f63,#0a1433);color:#ffd97a;-webkit-text-fill-color:#ffd97a;border:2px solid rgba(232,185,62,.9);border-radius:999px;padding:8px 18px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 14px rgba(47,216,232,.30),0 8px 22px rgba(0,0,0,.55)";
  function langName(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === code) return LANGS[i][1];
    return "English";
  }
  sel.textContent = langName(saved) + " \u25be";
  var langMenu = document.createElement("div");
  langMenu.id = "lang-menu";
  langMenu.style.cssText = "position:fixed;top:118px;right:14px;left:auto;z-index:2147483001;display:none;flex-direction:row;flex-wrap:wrap;gap:4px;background:linear-gradient(180deg,#1c2f63,#0a1433);border:2px solid rgba(232,185,62,.9);border-radius:20px;padding:10px;box-shadow:0 0 18px rgba(47,216,232,.35),0 14px 36px rgba(0,0,0,.7);width:min(300px,86vw)";
  LANGS.forEach(function (o) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = o[1]; b.dataset.lang = o[0];
    b.style.cssText = "background:" + (o[0] === saved ? "linear-gradient(90deg,#f0b93e,#2fd8e8)" : "rgba(255,255,255,.07)") + ";color:#ffffff;-webkit-text-fill-color:#ffffff;border:1px solid rgba(232,185,62,.55);border-radius:999px;padding:6px 10px;font-size:14px;font-weight:700;cursor:pointer;text-align:center;flex:1 1 42%";
    b.addEventListener("mouseenter", function () {
      if (o[0] !== saved) { b.style.color = "#2fd8e8"; b.style.webkitTextFillColor = "#2fd8e8"; }
    });
    b.addEventListener("mouseleave", function () {
      if (o[0] !== saved) { b.style.color = "#ffd97a"; b.style.webkitTextFillColor = "#ffd97a"; }
    });
    b.addEventListener("click", function () {
      langMenu.style.display = "none";
      chooseLang(o[0]);
    });
    langMenu.appendChild(b);
  });
  sel.addEventListener("click", function () {
    langMenu.style.display = (langMenu.style.display === "flex") ? "none" : "flex";
  });
  sel.addEventListener("mouseenter", function () { langMenu.style.display = "flex"; });
  langMenu.addEventListener("mouseleave", function () { langMenu.style.display = "none"; });
  document.addEventListener("pointerdown", function (e) {
    if (langMenu.style.display === "flex" && !langMenu.contains(e.target) && e.target !== sel) {
      langMenu.style.display = "none";
    }
  }, true);
  document.body.appendChild(sel);
  document.body.appendChild(langMenu);
  var gt = document.createElement("div");
  gt.id = "google_translate_element"; gt.style.display = "none";
  document.body.appendChild(gt);
  function applyDir(l) {
    document.documentElement.dir = (l === "fa" || l === "ar") ? "rtl" : "ltr";
  }
  applyDir(saved);

  /* Top tabs auto-fit (Arin 2027-01-01): long translated words
     (Armenian etc.) stuck out of the squeezed circle pills.
     Shrink each tab font until its text fits inside its pill,
     wrapping long words; refit on translation/resize/text-size. */
  var fitTimer=null;
  function fitTabs(){
    var nav=document.querySelector("header nav"); if(!nav)return;
    var scale=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--av-text-scale"))||1;
    var mobile=window.innerWidth<=700;
    var base=Math.min(14,(mobile?12:14)*scale);
    nav.querySelectorAll("a").forEach(function(a){
      var size=base;
      a.style.setProperty("font-size",size+"px","important");
      var guard=0;
      while(guard++<24&&size>6){
        var over=mobile?(a.scrollHeight>56||a.scrollWidth>a.clientWidth+1)
                       :(a.scrollWidth>a.clientWidth+1);
        if(!over)break;
        size-=0.5;
        a.style.setProperty("font-size",size+"px","important");
      }
    });
    if(!mobile){
      var guard2=0;
      while(guard2++<16&&nav.scrollWidth>nav.clientWidth+1){
        var shrunk=false;
        nav.querySelectorAll("a").forEach(function(a){
          var cur=parseFloat(a.style.fontSize)||base;
          if(cur>8){a.style.setProperty("font-size",(cur-0.5)+"px","important");shrunk=true;}
        });
        if(!shrunk)break;
      }
    }
  }
  function fitTabsSoon(){clearTimeout(fitTimer);fitTimer=setTimeout(fitTabs,60);}
  window.__avFitTabs=fitTabs;
  fitTabsSoon();
  window.addEventListener("resize",fitTabsSoon);
  window.addEventListener("orientationchange",fitTabsSoon);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitTabsSoon);
  var navEl=document.querySelector("header nav");
  if(navEl)new MutationObserver(fitTabsSoon).observe(navEl,{childList:true,subtree:true,characterData:true});
  new MutationObserver(fitTabsSoon).observe(document.documentElement,{attributes:true,attributeFilter:["style","lang","dir"]});
  /* Own page translator (Google widget never translated, Arin
     2026-12-30): batch every visible text node through the free
     Google translate endpoint and replace in place. */
  try{Object.keys(localStorage).forEach(function(k){if(/^tr-cache[^-]/.test(k)||/^tr-cache[12]-/.test(k))localStorage.removeItem(k);});}catch(e){}
  function stripMarkers(){var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){var n=w.currentNode;if(/\[\[+\s*\d+\s*\]+/.test(n.nodeValue))n.nodeValue=n.nodeValue.replace(/\[\[+\s*\d+\s*\]+\]?/g," ").replace(/\s+/g," ");}document.querySelectorAll("[title],[aria-label],[placeholder],[alt]").forEach(function(el){["title","aria-label","placeholder","alt"].forEach(function(a){var v=el.getAttribute(a);if(v&&/\[\[+\s*\d+\s*\]+/.test(v))el.setAttribute(a,v.replace(/\[\[+\s*\d+\s*\]+\]?/g," ").trim());});});}
  var trSeen = new WeakMap(), trBusy = false, trPendingLang = null, trGen = 0;
  /* Original English text/attributes/title, so switching language
     mid-session (spoken-language detection, Arin 2027-01-01) always
     translates FROM the original, never from a translation, and
     English restores exactly. Top tabs included. */
  var trOriginals = new WeakMap(), trApplied = new WeakMap();
  var trAttrOriginals = new WeakMap(), trAttrApplied = new WeakMap();
  var trTitleOriginal = null;
  function trSkipEl(el) {
    return !el || /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/.test(el.tagName) ||
      el.closest("#lang-menu,#google_translate_element,.av-msg,.av-log,[data-no-translate]");
  }
  function restoreOriginals() {
    trGen++;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      var n = w.currentNode, orig = trOriginals.get(n);
      if (orig != null && n.nodeValue !== orig) n.nodeValue = orig;
      trSeen.delete(n); trApplied.delete(n);
    }
    document.querySelectorAll("[title],[aria-label],[placeholder],[alt]").forEach(function (el) {
      var origs = trAttrOriginals.get(el); if (!origs) return;
      Object.keys(origs).forEach(function (a) { el.setAttribute(a, origs[a]); });
      trAttrApplied.delete(el);
      if (el.dataset) delete el.dataset.trSeen;
    });
    if (trTitleOriginal != null) document.title = trTitleOriginal;
    trSeen.delete(document);
  }
  function applyLang(l) {
    if (!l) return;
    if (l === "en") { restoreOriginals(); return; }
    if (trBusy) { trPendingLang = l; return; }
    trBusy = true;
    var gen = ++trGen;
    var items = []; /* {get,set,src} text nodes + attributes */
    function skipEl(el) { return trSkipEl(el); }
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (!trOriginals.has(n) && !/[A-Za-z]/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        return skipEl(n.parentElement) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) (function (n) {
      var orig = trOriginals.get(n), applied = trApplied.get(n);
      if (orig != null && applied != null && n.nodeValue !== applied &&
          /[A-Za-z]/.test(n.nodeValue) && n.nodeValue.trim() !== orig.trim()) {
        orig = n.nodeValue; trOriginals.set(n, orig); trSeen.delete(n);
      }
      if (orig == null) { orig = n.nodeValue; trOriginals.set(n, orig); }
      if (trSeen.get(n) === l) return;
      var src = orig.trim();
      if (!src || /^[\w.+-]+@[\w.-]+$/.test(src) || /^https?:/.test(src)) return;
      var at = orig.indexOf(src);
      var lead = orig.slice(0, at), trail = orig.slice(at + src.length);
      items.push({ src: src, set: function (dst) {
        n.nodeValue = lead + dst + trail;
        trSeen.set(n, l); trApplied.set(n, n.nodeValue); } });
    })(walker.currentNode);
    document.querySelectorAll("[title],[aria-label],[placeholder],[alt]").forEach(function (el) {
      if (skipEl(el)) return;
      ["title","aria-label","placeholder","alt"].forEach(function (a) {
        var cur = el.getAttribute(a) || "";
        var origs = trAttrOriginals.get(el) || {};
        var applieds = trAttrApplied.get(el) || {};
        if (origs[a] != null && applieds[a] != null && cur !== applieds[a] &&
            /[A-Za-z]/.test(cur) && cur.trim() !== origs[a].trim()) {
          origs[a] = cur; delete applieds[a];
          trAttrOriginals.set(el, origs); trAttrApplied.set(el, applieds);
          if (el.dataset) delete el.dataset.trSeen;
        }
        if (origs[a] == null) {
          if (!cur.trim() || !/[A-Za-z]/.test(cur)) return;
          origs[a] = cur; trAttrOriginals.set(el, origs);
        }
        var src = origs[a].trim();
        if (!src) return;
        var key = a + ":" + src;
        if (el.dataset && el.dataset.trSeen === l + "|" + key) return;
        items.push({ src: src, set: function (dst) {
          el.setAttribute(a, dst);
          var ap = trAttrApplied.get(el) || {}; ap[a] = dst; trAttrApplied.set(el, ap);
          if (el.dataset) el.dataset.trSeen = l + "|" + key; } });
      });
    });
    if (trTitleOriginal == null && document.title && /[A-Za-z]/.test(document.title))
      trTitleOriginal = document.title;
    if (trTitleOriginal && trSeen.get(document) !== l) {
      var tsrc = trTitleOriginal.trim();
      items.push({ src: tsrc, set: function (dst) { document.title = dst; trSeen.set(document, l); } });
    }
    var cache = {};
    try { cache = JSON.parse(localStorage.getItem("tr-cache4-" + l) || "{}"); } catch (e) {}
    var BRAND={fa:{X:"ایکس",WhatsApp:"واتس‌اپ",Reddit:"ردیت",Pinterest:"پینترست",Bluesky:"بلواسکای",Mastodon:"ماستودون",Discord:"دیسکورد",GitHub:"گیت‌هاب",Facebook:"فیسبوک",LinkedIn:"لینکدین",Telegram:"تلگرام",Threads:"تردز"},ar:{X:"إكس",WhatsApp:"واتساب",Reddit:"ريديت",Pinterest:"بينترست",Bluesky:"بلوسكاي",Mastodon:"ماستودون",Discord:"ديسكورد",GitHub:"غيت هاب",Facebook:"فيسبوك",LinkedIn:"لينكدإن",Telegram:"تيليغرام",Threads:"ثريدز"},hy:{X:"Էքս",WhatsApp:"Վոթսափ",Reddit:"Ռեդիթ",Pinterest:"Փինթերեսթ",Bluesky:"Բլուսկայ",Mastodon:"Մաստոդոն",Discord:"Դիսքորդ",GitHub:"Գիթհաբ",Facebook:"Ֆեյսբուք",LinkedIn:"Լինքդին",Telegram:"Թելեգրամ",Threads:"Թրեդս"},ru:{X:"Икс",WhatsApp:"Ватсап",Reddit:"Реддит",Pinterest:"Пинтерест",Bluesky:"Блюскай",Mastodon:"Мастодон",Discord:"Дискорд",GitHub:"Гитхаб",Facebook:"Фейсбук",LinkedIn:"Линкедин",Telegram:"Телеграм",Threads:"Тредс"},zh:{X:"X平台",WhatsApp:"WhatsApp通讯",Reddit:"Reddit论坛",Pinterest:"Pinterest图片",Bluesky:"Bluesky社交",Mastodon:"Mastodon社交",Discord:"Discord社区",GitHub:"GitHub代码",Facebook:"Facebook社交",LinkedIn:"LinkedIn领英",Telegram:"Telegram电报",Threads:"Threads社交"}};
    function brandify(t){var m=BRAND[l]; if(!m)return t; Object.keys(m).sort(function(a,b){return b.length-a.length;}).forEach(function(k){t=t.replace(new RegExp("\\b"+k+"\\b","g"),m[k]);}); return t;}
    var OVERRIDE={};
    var bySrc = {};
    items.forEach(function (it) {
      var dst = cache[it.src]; if(dst && /\[\[?\d+\]?\]/.test(dst)) dst=null;
      if (dst) it.set(dst);
      else (bySrc[it.src] = bySrc[it.src] || []).push(it);
    });
    var uniq = Object.keys(bySrc), idx = 0;
    function done() {
      try { localStorage.setItem("tr-cache4-" + l, JSON.stringify(cache)); } catch (e) {}
      stripMarkers(); trBusy = false;
      var pending = trPendingLang; trPendingLang = null;
      if (pending && pending !== l) applyLang(pending);
      else if (pending === l && gen !== trGen) applyLang(l);
    }
    function applyBatch(srcs, dsts) {
      if (gen !== trGen || saved !== l) return; /* language changed mid-batch */
      srcs.forEach(function (src, i) {
        var dst = brandify(cleanDst(dsts[i] || ""));
        if (dst && dst !== src) { cache[src] = dst; bySrc[src].forEach(function (it) { it.set(dst); }); }
        else if (dst) bySrc[src].forEach(function (it) { it.set(dst); });
      });
    }
    function cleanDst(t){return String(t).replace(/\[\[+\s*\d+\s*\]+\]?/g," ").replace(/\[\s*\d+\s*\]/g," ").replace(/\s+/g," ").trim();}
    function parseMarked(out,srcs){var dsts=srcs.map(function(){return "";});var re=/\[\[+\s*(\d+)\s*\]+\]?|\[\s*(\d+)\s*\]/g,m,last=null,lastEnd=0;while((m=re.exec(out))){if(last!==null&&dsts[last]!==undefined)dsts[last]=out.slice(lastEnd,m.index);last=+(m[1]!==undefined?m[1]:m[2]);lastEnd=re.lastIndex;}if(last!==null&&dsts[last]!==undefined)dsts[last]=out.slice(lastEnd);return dsts.map(function(d,i){d=cleanDst(d);var brands=["Share on WhatsApp","Reddit","Pinterest","Bluesky","Mastodon","Discord","Facebook","LinkedIn","Telegram","Threads","GitHub"];for(var j=0;j<brands.length;j++){if(d.indexOf(brands[j])>=0&&srcs[i].indexOf(brands[j])<0)return "";}return d;});}
    function perString(srcs){return Promise.all(srcs.map(function(src){var u="https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl="+encodeURIComponent(l)+"&dt=t&q="+encodeURIComponent(src);return fetch(u).then(function(r){return r.json();}).then(function(data){var out=(data[0]||[]).map(function(seg){return seg[0];}).join("");out=cleanDst(out);if(out&&out!==src)applyBatch([src],[out]);else throw 0;}).catch(function(){return fetch("https://agent-vahagn-voice.arinmn.workers.dev/translate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:src,source:"en",target:l==="zh-CN"?"zh":l})}).then(function(r){return r.json();}).then(function(d){if(d.text)applyBatch([src],[cleanDst(d.text)]);}).catch(function(){});});}));}
    function workerBatch(srcs) {
      /* Worker fallback: one marked block, alignment verified. */
      var marked = srcs.map(function (s, i) { return "[[[" + i + "]]] " + s; }).join("\n");
      return fetch("https://agent-vahagn-voice.arinmn.workers.dev/translate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: marked, source: "en", target: l === "zh-CN" ? "zh" : l })
      }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var dsts = parseMarked(String(d.text || ""), srcs);
        applyBatch(srcs, dsts);
        var missing = srcs.filter(function (s2, i) { return !dsts[i]; });
        if (!missing.length) return;
        return perString(missing);
      });
    }
    function batch() {
      if (gen !== trGen || saved !== l) { done(); return; }
      if (idx >= uniq.length) { done(); return; }
      var srcs = uniq.slice(idx, idx + 20); idx += 20;
      var marked = srcs.map(function (s, i) { return "[[[" + i + "]]] " + s.replace(/\n/g, " "); }).join("\n");
      var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
        encodeURIComponent(l) + "&dt=t&q=" + encodeURIComponent(marked);
      fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        var out = (data[0] || []).map(function (seg) { return seg[0]; }).join("");
        var dsts = parseMarked(out, srcs);
        applyBatch(srcs, dsts);
        var missing = srcs.filter(function (s2, i) { return !dsts[i]; });
        if (missing.length) workerBatch(missing).then(batch).catch(batch);
        else batch();
      }).catch(function () {
        workerBatch(srcs).then(batch).catch(batch);
      });
    }
    batch();
  }
  function chooseLang(l) {
    saved = l;
    sel.textContent = langName(l) + " \u25be";
    try { localStorage.setItem("site-lang", l); } catch (e) {}
    document.cookie = "googtrans=/en/" + l + ";path=/";
    document.cookie = "googtrans=/en/" + l + ";path=/;domain=" + location.hostname;
    applyDir(l);
    /* Always reload: translating already-translated text mixes
       languages (Arin 2026-12-30). Fresh page is English original,
       saved language applies on load. */
    location.reload();
  }
  /* Auto-detected voice language: update selector, storage and
     direction WITHOUT reload — a reload would kill the hands-free
     voice loop — and translate the page INCLUDING top tabs right
     now from preserved English originals (Arin 2027-01-01: tabs
     stayed English after spoken detection). Manual selector choice
     still reloads via chooseLang and overrides. */
  window.__avSetSiteLang = function (code) {
    var ok = LANGS.some(function (o) { return o[0] === code; });
    if (!ok) return saved;
    saved = code;
    sel.textContent = langName(code) + " \u25be";
    langMenu.querySelectorAll("button[data-lang]").forEach(function (b) {
      b.style.background = (b.dataset.lang === code)
        ? "linear-gradient(90deg,#f0b93e,#2fd8e8)" : "rgba(255,255,255,.07)";
    });
    try { localStorage.setItem("site-lang", code); } catch (e) {}
    document.cookie = "googtrans=/en/" + code + ";path=/";
    applyDir(code);
    document.documentElement.lang = code;
    applyLang(code);
    return saved;
  };
  if (saved !== "en") setTimeout(function () { applyLang(saved); }, 300);
  /* Dynamic/late text (chat/share/music/T/B built after load):
     observe ALWAYS — starting in English then detecting a spoken
     language must still translate late nodes (Arin 2027-01-01). */
  var trTimer = null;
  new MutationObserver(function () {
    if (saved === "en") return;
    clearTimeout(trTimer);
    trTimer = setTimeout(function () { stripMarkers(); applyLang(saved); }, 600);
  }).observe(document.body, { childList: true, subtree: true,
    attributes: true, attributeFilter: ["title","aria-label","placeholder","alt"] });
  var gs = document.createElement("script");
  gs.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  document.body.appendChild(gs);
  /* Music playlist: Arin's one-hour mix cut at bass-stop slowdowns
     into 16 numbered tracks (2026-12-30). Drop-up selector shows
     numbers only; selecting a number plays it from its beginning;
     at track end the next number plays automatically, wrapping
     from 16 back to 1. Continues across tabs at same track and
     position. Autoplay unmuted, volume middle, Pause/Mute only. */
  var TRACKS = [];
  for (var ti = 1; ti <= 16; ti++) {
    TRACKS.push("https://github.com/ArinMn/ArinMn.github.io/releases/download/backgrounds-v1/track-" + (ti < 10 ? "0" : "") + ti + ".mp3");
  }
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
  var trackBtn = document.createElement("button");
  trackBtn.id = "music-track"; trackBtn.type = "button";
  trackBtn.setAttribute("aria-label", "Select music track number");
  trackBtn.style.cssText = btnStyle;
  var trackMenu = document.createElement("div");
  trackMenu.id = "music-track-menu";
  trackMenu.style.cssText = "position:fixed;left:14px;bottom:112px;z-index:2147483001;display:none;grid-template-columns:repeat(4,44px);gap:6px;background:linear-gradient(180deg,#1c2f63,#0a1433);border:2px solid rgba(232,185,62,.9);border-radius:16px;padding:10px;box-shadow:0 12px 32px rgba(0,0,0,.7)";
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
  wrap.appendChild(pauseBtn); wrap.appendChild(trackBtn); wrap.appendChild(muteBtn); wrap.appendChild(vol);
  document.body.appendChild(wrap);
  /* Player opens UPWARD (Arin 2026-12-31): body.music-open lifts
     the language selector with it; closing returns it. */
  function setMusicOpen(on) { document.body.classList.toggle("music-open", !!on); }
  /* Open/close is owned by the bottom-keys controller below
     (hover open, click toggle close); it calls setMusicOpen via
     body.music-open sync. No hover/focus handlers here — they
     kept the player open after a click-close (Arin 2027-01-01). */
  document.body.appendChild(trackMenu);
  var audio = null;
  var musicState = null;
  try { musicState = JSON.parse(localStorage.getItem("music-state") || "null"); } catch (e) {}
  var wantPaused = false; /* autoplay every load, Arin 2026-12-30 */
  var wantMuted = false; /* autoplay unmuted, Arin rule */
  /* Dictation hold (Arin 2026-12-31): clicking dictate pauses music
     immediately; it resumes after dictation/transcription only if it
     was audibly playing before and the user has not since paused or
     muted manually. Manual pause/mute/track choices made during
     dictation are remembered and applied when dictation ends. */
  var dictationHold = false;
  var resumeAfterDictation = false;
  function pauseMusicForDictation() {
    if (dictationHold) return;
    dictationHold = true;
    resumeAfterDictation = !!(audio && !audio.paused && !wantPaused &&
      !wantMuted && Number(vol.value) > 0);
    if (audio && !audio.paused) audio.pause();
    saveMusicState();
  }
  function resumeMusicAfterDictation() {
    if (!dictationHold) return;
    dictationHold = false;
    var shouldResume = resumeAfterDictation;
    resumeAfterDictation = false;
    if (shouldResume && audio && !wantPaused && !wantMuted &&
        Number(vol.value) > 0) {
      audio.muted = false;
      audio.volume = Number(vol.value) / 100;
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
    }
    saveMusicState();
  }
  window.__avMusicControl = {
    pauseForDictation: pauseMusicForDictation,
    resumeAfterDictation: resumeMusicAfterDictation,
    isDictationHold: function () { return dictationHold; }
  };
  /* Pause on the mic press itself, before the click handler asks for
     microphone permission or starts recording. Capture phase also
     runs before the first-gesture autoplay handlers below. */
  document.addEventListener("pointerdown", function (e) {
    if (e.target && e.target.closest && e.target.closest("#av-mic")) {
      pauseMusicForDictation();
    }
  }, true);
  var currentTrack = (musicState && musicState.track >= 1 && musicState.track <= 16) ? musicState.track : 1;
  function saveMusicState() {
    try {
      localStorage.setItem("music-state", JSON.stringify({
        paused: wantPaused, muted: wantMuted, track: currentTrack,
        pos: (audio && audio.currentTime > 0) ? audio.currentTime : (musicState ? musicState.pos || 0 : 0),
        at: Date.now()
      }));
    } catch (e) {}
  }
  function paintButtons() {
    pauseBtn.textContent = wantPaused ? "\u266a Play" : "\u266a Pause";
    muteBtn.textContent = wantMuted ? "Unmute" : "Mute";
    trackBtn.textContent = "\u25b2 " + currentTrack;
    var kids = trackMenu.children;
    for (var i = 0; i < kids.length; i++) {
      kids[i].style.background = (i + 1 === currentTrack) ? "linear-gradient(90deg,#f0b93e,#2fd8e8)" : "rgba(255,255,255,.08)";
      kids[i].style.color = "#ffffff"; kids[i].style.webkitTextFillColor = "#ffffff";
      kids[i].style.webkitTextFillColor = kids[i].style.color;
    }
  }
  for (var n = 1; n <= 16; n++) {
    (function (num) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = String(num);
      b.setAttribute("aria-label", "Play track " + num);
      b.style.cssText = "border:1px solid rgba(232,185,62,.7);border-radius:10px;font-size:16px;font-weight:800;padding:8px 0;cursor:pointer";
      b.addEventListener("click", function () {
        trackMenu.style.display = "none";
        playTrack(num, 0);
      });
      trackMenu.appendChild(b);
    })(n);
  }
  trackBtn.addEventListener("click", function () {
    trackMenu.style.display = (trackMenu.style.display === "grid") ? "none" : "grid";
    paintButtons();
  });
  document.addEventListener("pointerdown", function (e) {
    if (trackMenu.style.display === "grid" && !trackMenu.contains(e.target) && e.target !== trackBtn) {
      trackMenu.style.display = "none";
    }
  }, true);
  paintButtons();
  function ensureAudio() {
    if (audio) return true;
    /* Real <audio autoplay> element in the DOM: several TV browsers
       honour the autoplay attribute / media-engagement allowlist for
       element media but block a detached new Audio() (Arin TV). */
    audio = document.createElement("audio");
    audio.setAttribute("autoplay", "");
    audio.setAttribute("playsinline", "");
    audio.setAttribute("preload", "auto");
    audio.style.display = "none";
    document.body.appendChild(audio);
    audio.loop = false;
    audio.volume = savedVol / 100;
    audio.muted = wantMuted;
    audio.addEventListener("ended", function () {
      playTrack(currentTrack % 16 + 1, 0);
    });
    var lastSave = 0;
    audio.addEventListener("timeupdate", function () {
      var now = Date.now();
      if (now - lastSave > 1000) { lastSave = now; saveMusicState(); }
    });
    window.addEventListener("pagehide", saveMusicState);
    window.addEventListener("beforeunload", saveMusicState);
    return true;
  }
  function armFirstGestureSound() {
    function soundOn() {
      document.removeEventListener("pointerdown", soundOn, true);
      document.removeEventListener("keydown", soundOn, true);
      if (audio && !dictationHold && !wantPaused && !wantMuted) {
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
  /* TV autoplay deep fix (Arin 2027-01-01): unmuted autoplay is
     policy-blocked on a fresh page/tab until the viewer interacts —
     no site can bypass that. What we CAN do: start muted instantly,
     retry unmuted (TV allowlists / media engagement sometimes allow
     it seconds later or on return to the tab), and unmute on the
     FIRST remote click / OK key / any key anywhere, every page.
     Manual pause/mute and dictation hold always win. */
  var musicRetryTimer = null, musicRetries = 0;
  function musicAudible() {
    return !!(audio && !audio.paused && !audio.muted && Number(vol.value) > 0);
  }
  function tryMusicAudible() {
    if (!audio || dictationHold || wantPaused || wantMuted) return;
    if (musicAudible()) { stopMusicRetry(); return; }
    audio.muted = false;
    audio.volume = Number(vol.value) / 100;
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      /* Still blocked: keep it playing muted so unmute is instant. */
      if (!wantMuted && audio.paused) {
        audio.muted = true;
        var p2 = audio.play();
        if (p2 && p2.catch) p2.catch(function () {});
      }
    });
  }
  function stopMusicRetry() {
    if (musicRetryTimer) { clearInterval(musicRetryTimer); musicRetryTimer = null; }
  }
  function armMusicRetry() {
    if (musicRetryTimer) return;
    musicRetries = 0;
    musicRetryTimer = setInterval(function () {
      musicRetries++;
      if (musicAudible() || wantPaused || wantMuted || musicRetries > 20) {
        stopMusicRetry(); return;
      }
      tryMusicAudible();
    }, 2000);
  }
  ["pointerdown","pointerup","mousedown","mouseup","click","keydown",
   "keyup","touchstart","touchend","wheel"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (dictationHold || wantPaused || wantMuted) return;
      if (e.target && e.target.closest && e.target.closest("#av-mic")) return;
      if (audio && (audio.paused || audio.muted)) tryMusicAudible();
    }, true);
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) tryMusicAudible();
  });
  window.addEventListener("pageshow", tryMusicAudible);
  window.addEventListener("focus", tryMusicAudible);
  function playTrack(num, pos) {
    ensureAudio();
    currentTrack = num;
    wantPaused = false;
    audio.src = TRACKS[num - 1];
    audio.muted = wantMuted;
    audio.volume = Number(vol.value) / 100;
    if (dictationHold) {
      /* Track choice during dictation: load it, stay silent, and
         play it when dictation ends (unless muted / volume 0). */
      resumeAfterDictation = !wantMuted && Number(vol.value) > 0;
      paintButtons();
      saveMusicState();
      return;
    }
    if (pos > 1) {
      audio.addEventListener("loadedmetadata", function once() {
        audio.removeEventListener("loadedmetadata", once);
        if (audio.duration && isFinite(audio.duration)) {
          try { audio.currentTime = Math.min(pos, audio.duration - 1); } catch (e) {}
        }
      });
    }
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      if (!wantMuted) {
        audio.muted = true;
        var p2 = audio.play();
        if (p2 && p2.catch) p2.catch(function () {});
        armFirstGestureSound();
        armMusicRetry();
      }
    });
    armMusicRetry();
    paintButtons();
    saveMusicState();
  }
  var started = false;
  function startMusic() {
    if (started) return true;
    started = true;
    var pos = (musicState && musicState.pos > 1) ? musicState.pos : 0;
    if (!wantPaused && musicState && musicState.at && pos > 0) {
      pos += Math.min(30, (Date.now() - musicState.at) / 1000);
    }
    if (wantPaused) {
      ensureAudio();
      audio.src = TRACKS[currentTrack - 1];
      paintButtons();
      return true;
    }
    playTrack(currentTrack, pos);
    return true;
  }
  startMusic();
  ["pointerdown","touchstart","keydown","click"].forEach(function(ev){
    document.addEventListener(ev, function once(e){
      if (dictationHold || (e.target && e.target.closest && e.target.closest("#av-mic"))) return;
      document.removeEventListener(ev, once, true);
      if (audio && audio.paused && !wantPaused) {
        audio.muted = false;
        var p = audio.play(); if (p && p.catch) p.catch(function(){});
      } else if (audio && audio.muted && !wantMuted) {
        audio.muted = false;
      }
    }, true);
  });
  pauseBtn.addEventListener("click", function () {
    ensureAudio();
    wantPaused = !wantPaused;
    if (dictationHold) {
      resumeAfterDictation = !wantPaused && !wantMuted && Number(vol.value) > 0;
      paintButtons();
      saveMusicState();
      return;
    }
    if (wantPaused) audio.pause();
    else {
      if (!audio.src) { playTrack(currentTrack, 0); paintButtons(); return; }
      audio.muted = wantMuted;
      audio.volume = Number(vol.value) / 100;
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
    }
    paintButtons();
    saveMusicState();
  });
  muteBtn.addEventListener("click", function () {
    ensureAudio();
    wantMuted = !wantMuted;
    audio.muted = wantMuted;
    if (dictationHold) {
      resumeAfterDictation = !wantPaused && !wantMuted && Number(vol.value) > 0;
      paintButtons();
      saveMusicState();
      return;
    }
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
      if (dictationHold) {
        resumeAfterDictation = !wantPaused && !wantMuted && savedVol > 0;
      }
    }
  });
  var foot = document.querySelector("footer .wrap") || document.querySelector("footer");
  if (foot && !foot.querySelector('a[href="changelog.html"]')) {
    var p2 = document.createElement("p");
    var a = document.createElement("a");
    a.href = "changelog.html"; a.textContent = "Changelog";
    p2.appendChild(a); foot.appendChild(p2);
  }
})();



/* Phase 2 (2026-12-31): compact share/star/install cluster (buttons
   only, nothing posted), PWA install prompt, honest offline note,
   download notify mailto. No signup storage anywhere. */
(function () {
  "use strict";
  var SITE = "https://arinmn.github.io";
  var TEXT = "Meet Agent Vahagn \u2014 The Dragon-Slayer. AI Agent by Arin. Try the website chat with voice in 20 languages: https://arinmn.github.io Download: https://arinmn.github.io/downloads.html";
  var T = encodeURIComponent(TEXT), U = encodeURIComponent(SITE + "/");
  var LINKS = [
    ["Share on X", "https://twitter.com/intent/tweet?text=" + T],
    ["Share on Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + U + "&quote=" + T],
    ["Share on LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url=" + U],
    ["WhatsApp", "https://wa.me/?text=" + T],
    ["Share on Telegram", "https://t.me/share/url?url=" + U + "&text=" + T],
    ["Share on Reddit", "https://www.reddit.com/submit?url=" + U + "&title=" + T],
    ["Pin on Pinterest", "https://pinterest.com/pin/create/button/?url=" + U +
      "&media=" + encodeURIComponent(SITE + "/globe-dog.webp") + "&description=" + T],
    ["Share on Threads", "https://www.threads.com/intent/post?text=" + T + "&url=" + U],
    ["Share on Bluesky", "https://bsky.app/intent/compose?text=" + T],
    ["Share on Mastodon", "https://share.joinmastodon.org/?text=" + T],
    ["Share by Email", "mailto:?subject=" + encodeURIComponent("Meet Agent Vahagn \u2014 The Dragon-Slayer. AI Agent by Arin") + "&body=" + T]
  ];
  var cluster = document.createElement("div");
  cluster.id = "av-share-cluster";
  var panel = document.createElement("div");
  panel.id = "av-share-panel"; panel.setAttribute("role", "menu");
  panel.setAttribute("aria-label", "Share Agent Vahagn");
  /* Scrolling share menu (Arin 2027-01-01): compact box, full
     wording kept, items scroll inside instead of a huge panel. */
  var scrollArea = document.createElement("div");
  scrollArea.className = "av-share-scrollarea";
  LINKS.forEach(function (l) {
    var a = document.createElement("a");
    a.href = l[1]; a.textContent = l[0];
    if (l[1].indexOf("mailto:") !== 0) { a.target = "_blank"; a.rel = "noopener"; }
    scrollArea.appendChild(a);
  });
  var copyBtn = document.createElement("button");
  copyBtn.type = "button"; copyBtn.textContent = "Copy link";
  copyBtn.addEventListener("click", function () {
    function done() { copyBtn.textContent = "Link copied \u2713"; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(TEXT).then(done).catch(function () { if (window.__avThemedPrompt) window.__avThemedPrompt("Copy this link:", TEXT); });
    } else if (window.__avThemedPrompt) window.__avThemedPrompt("Copy this link:", TEXT);
  });
  scrollArea.appendChild(copyBtn);
  var discordBtn = document.createElement("button");
  discordBtn.type = "button"; discordBtn.textContent = "Copy for Discord";
  discordBtn.addEventListener("click", function () {
    function done() { discordBtn.textContent = "Copied for Discord \u2713"; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(TEXT).then(done).catch(function () { if (window.__avThemedPrompt) window.__avThemedPrompt("Copy for Discord:", TEXT); });
    } else if (window.__avThemedPrompt) window.__avThemedPrompt("Copy for Discord:", TEXT);
  });
  scrollArea.appendChild(discordBtn);
  if (navigator.share) {
    var natBtn = document.createElement("button");
    natBtn.type = "button"; natBtn.textContent = "Share\u2026";
    natBtn.addEventListener("click", function () {
      navigator.share({ title: "Agent Vahagn", text: TEXT, url: SITE + "/" }).catch(function () {});
    });
    scrollArea.appendChild(natBtn);
  }
  var star = document.createElement("a");
  star.href = "https://github.com/ArinMn/ArinMn.github.io";
  star.target = "_blank"; star.rel = "noopener";
  star.textContent = "\u2605 Star on GitHub";
  scrollArea.appendChild(star);
  var installBtn = document.createElement("button");
  installBtn.type = "button"; installBtn.id = "av-install-btn";
  installBtn.textContent = "\u2b07 Install app";
  scrollArea.appendChild(installBtn);
  var note = document.createElement("div");
  note.className = "av-offline-note";
  note.textContent = "Offline: cached pages open without internet; chat, voice and music need a connection.";
  scrollArea.appendChild(note);
  var toggle = document.createElement("button");
  toggle.type = "button"; toggle.id = "av-share-toggle";
  toggle.textContent = "\u2709"; toggle.title = "Share Agent Vahagn"; /* mail icon (Arin 2027-01-01: arrow unclear) */
  toggle.setAttribute("aria-label", "Share Agent Vahagn");
  toggle.setAttribute("aria-expanded", "false");
  toggle.addEventListener("click", function () {
    var open = panel.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("pointerdown", function (e) {
    if (panel.classList.contains("open") && !cluster.contains(e.target)) {
      panel.classList.remove("open"); toggle.setAttribute("aria-expanded", "false");
    }
  }, true);
  /* TV share scroll (Arin 2027-01-01): TV mouse has no usable wheel
     over this panel. Sticky More buttons scroll on click AND on
     hover-hold; wheel and D-pad focus scroll too. On wide/TV screens
     styles.css lays the panel out in two columns so it fits with
     no scrolling at all. */
  /* Stable TV scroll (Arin 2027-01-01): click ONLY, one step per
     click. The old hover-hold intervals (mouseenter + pointerenter
     both firing, timers leaking) plus focus scrollIntoView made
     the menu flicker up/down continuously on the TV browser. */
  var scrollBtns = [];
  function paintScrollBtns() {
    var max = Math.max(0, scrollArea.scrollHeight - scrollArea.clientHeight);
    scrollBtns.forEach(function (o) {
      var off = o.dir < 0 ? scrollArea.scrollTop <= 1
                          : scrollArea.scrollTop >= max - 1;
      o.b.setAttribute("aria-disabled", off ? "true" : "false");
      o.b.style.setProperty("opacity", off ? ".45" : "1", "important");
    });
  }
  function makeScrollBtn(dir, label) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "av-share-scroll";
    b.textContent = label;
    b.setAttribute("aria-label", dir < 0 ? "Scroll share menu up" : "Scroll share menu down");
    scrollBtns.push({ b: b, dir: dir });
    /* No focus on pointer press: focusing scrolled the page/panel
       (smooth scrollIntoView) and fought the list on TV. */
    ["pointerdown", "mousedown"].forEach(function (ev) {
      b.addEventListener(ev, function (e) { e.preventDefault(); });
    });
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var page = Math.max(120, Math.floor(scrollArea.clientHeight * 0.75));
      var max = Math.max(0, scrollArea.scrollHeight - scrollArea.clientHeight);
      var next = scrollArea.scrollTop + dir * page;
      scrollArea.scrollTop = Math.max(0, Math.min(max, next));
      paintScrollBtns();
    });
    return b;
  }
  scrollArea.addEventListener("scroll", paintScrollBtns);
  panel.addEventListener("wheel", function (e) {
    scrollArea.scrollTop += (e.deltaY || 0);
    e.preventDefault();
  }, { passive: false });
  panel.addEventListener("focusin", function (e) {
    /* Never scrollIntoView the More bars (outside the list): that
       smooth-scrolled the whole page up/down on TV. List items
       only, instant, inside the scroll area. */
    var t = e.target;
    if (!t || !scrollArea.contains(t)) return;
    var top = t.offsetTop, bottom = top + t.offsetHeight;
    if (top < scrollArea.scrollTop) scrollArea.scrollTop = top;
    else if (bottom > scrollArea.scrollTop + scrollArea.clientHeight)
      scrollArea.scrollTop = bottom - scrollArea.clientHeight;
  });
  /* TV mouse scroll: click the fixed \u25b2 \u25bc bars,
     drag the list, wheel, or D-pad focus. Bars are fixed header/
     footer (not sticky) so TV repaint does not flicker/duplicate. */
  panel.appendChild(makeScrollBtn(-1, "\u25b2 More"));
  panel.appendChild(scrollArea);
  panel.appendChild(makeScrollBtn(1, "\u25bc More"));
  paintScrollBtns();
  (function () {
    var dragY = null, dragTop = 0, dragged = false;
    scrollArea.addEventListener("pointerdown", function (e) {
      dragY = e.clientY; dragTop = scrollArea.scrollTop; dragged = false;
    });
    scrollArea.addEventListener("pointermove", function (e) {
      if (dragY === null) return;
      var dy = e.clientY - dragY;
      if (Math.abs(dy) > 6) dragged = true;
      if (dragged) scrollArea.scrollTop = dragTop - dy;
    });
    ["pointerup","pointercancel","pointerleave"].forEach(function (ev) {
      scrollArea.addEventListener(ev, function () { dragY = null; });
    });
    scrollArea.addEventListener("click", function (e) {
      if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
    }, true);
  })();
  /* Inline !important paint: nuclear see-through rule out-specifies
     stylesheet panel rules, so paint box/pills inline (Arin screenshot). */
  function paint(el, props){ for (var k in props) el.style.setProperty(k, props[k], "important"); }
  paint(cluster, {"z-index":"500","position":"fixed"});
  paint(panel, {"background":"linear-gradient(180deg,#1c2f63 0%,#101f49 55%,#0a1433 100%)",
    "border":"2px solid rgba(232,185,62,.95)","border-radius":"14px","padding":"8px",
    "box-shadow":"inset 0 1px 0 rgba(255,255,255,.35),0 16px 40px rgba(0,0,0,.75)",
    "overflow":"hidden","z-index":"501","opacity":"1"});
  Array.prototype.forEach.call(panel.querySelectorAll("a,button"), function (el) {
    paint(el, {"display":"block","width":"100%","box-sizing":"border-box","text-align":"left",
      "cursor":"pointer","border":"1px solid rgba(232,185,62,.65)","border-radius":"999px",
      "padding":"6px 10px","background":"rgba(10,20,51,.95)","color":"#ffd97a",
      "-webkit-text-fill-color":"#ffd97a","font-size":"13px","font-weight":"700",
      "text-decoration":"none","opacity":"1","visibility":"visible"});
  });
  paint(scrollArea, {"overflow-y":"auto","overflow-x":"hidden","min-height":"0",
    "display":"flex","flex-direction":"column","gap":"5px","scrollbar-width":"thin",
    "scrollbar-color":"#e8b34b #0a1433","-webkit-overflow-scrolling":"touch"});
  Array.prototype.forEach.call(panel.querySelectorAll(".av-share-scroll"), function (el) {
    paint(el, {"text-align":"center","flex":"0 0 auto","font-weight":"900",
      "background":"linear-gradient(180deg,#2a4488,#16265c)"});
  });
  paint(note, {"color":"#b9c6ee","-webkit-text-fill-color":"#b9c6ee","opacity":"1","background":"transparent","border":"0"});
  paint(toggle, {"background":"linear-gradient(180deg,#1c2f63 0%,#101f49 50%,#0a1433 100%)",
    "border":"2px solid rgba(232,185,62,.95)","color":"#ffd97a","-webkit-text-fill-color":"#ffd97a","opacity":"1"});
  cluster.appendChild(panel); cluster.appendChild(toggle);
  document.body.appendChild(cluster);
  /* Footer star/share/install row (compact, in flow, no overlay). */
  var foot = document.querySelector("footer .wrap") || document.querySelector("footer");
  var footInstall = null;
  if (foot && !foot.querySelector(".av-footer-links")) {
    var row = document.createElement("p");
    row.className = "av-footer-links";
    var fs = document.createElement("a");
    fs.href = star.href; fs.target = "_blank"; fs.rel = "noopener";
    fs.textContent = "\u2605 GitHub star";
    var fsh = document.createElement("button");
    fsh.type = "button"; fsh.textContent = "\u2709 Share";
    fsh.addEventListener("click", function () {
      panel.classList.add("open"); toggle.setAttribute("aria-expanded", "true");
      toggle.focus();
    });
    footInstall = document.createElement("button");
    footInstall.type = "button"; footInstall.textContent = "\u2b07 Install app";
    footInstall.style.display = "none";
    row.appendChild(fs); row.appendChild(fsh); row.appendChild(footInstall);
    foot.appendChild(row);
  }
  /* Downloads page duplicate Install app button: always visible under
     the Downloads heading/content, sharing the same deferred prompt. */
  var dlInstall = null, dlInstallNote = null;
  if (/\/downloads\.html$/.test(location.pathname)) {
    var hero = document.querySelector("main .hero") || document.querySelector("main");
    if (hero && !document.getElementById("av-downloads-install-btn")) {
      var dlWrap = document.createElement("div");
      dlWrap.id = "av-downloads-install";
      dlInstall = document.createElement("button");
      dlInstall.type = "button"; dlInstall.id = "av-downloads-install-btn";
      dlInstall.textContent = "\u2b07 Install app";
      dlInstallNote = document.createElement("p");
      dlInstallNote.id = "av-downloads-install-note";
      dlInstallNote.setAttribute("role", "status");
      dlInstallNote.style.display = "none";
      paint(dlWrap, {"margin":"18px auto 4px","text-align":"center","opacity":"1"});
      paint(dlInstall, {"display":"inline-block","cursor":"pointer",
        "background":"linear-gradient(180deg,#1c2f63 0%,#101f49 55%,#0a1433 100%)",
        "border":"2px solid rgba(232,185,62,.95)","border-radius":"999px",
        "padding":"12px 26px","color":"#ffd97a","-webkit-text-fill-color":"#ffd97a",
        "font-size":"16px","font-weight":"800","opacity":"1","visibility":"visible",
        "box-shadow":"inset 0 1px 0 rgba(255,255,255,.35),0 10px 28px rgba(0,0,0,.65)"});
      paint(dlInstallNote, {"margin":"10px auto 0","max-width":"560px","color":"#ffd97a",
        "-webkit-text-fill-color":"#ffd97a","font-size":"13px","font-weight":"700",
        "opacity":"1","background":"rgba(10,20,51,.92)","border":"1px solid rgba(232,185,62,.65)",
        "border-radius":"14px","padding":"10px 14px"});
      dlWrap.appendChild(dlInstall); dlWrap.appendChild(dlInstallNote);
      hero.appendChild(dlWrap);
    }
  }
  /* PWA install: share popup/footer show only when browser offers it;
     Downloads button is always visible with honest fallback steps. */
  var deferredPrompt = null;
  function showInstall(show) {
    installBtn.style.display = show ? "block" : "none";
    if (footInstall) footInstall.style.display = show ? "" : "none";
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferredPrompt = e; showInstall(true);
    if (dlInstallNote) dlInstallNote.style.display = "none";
  });
  window.addEventListener("appinstalled", function () {
    deferredPrompt = null; showInstall(false);
    if (dlInstall) { dlInstall.textContent = "\u2713 Installed"; dlInstall.disabled = true; }
    if (dlInstallNote) dlInstallNote.style.display = "none";
  });
  function doInstall() {
    if (!deferredPrompt) {
      if (dlInstallNote) {
        dlInstallNote.textContent = "Your browser did not offer one-tap install here. Use the browser menu \u2192 Install app / Add to Home screen. On iPhone Safari: Share \u2192 Add to Home Screen.";
        dlInstallNote.style.display = "block";
      }
      return;
    }
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () { deferredPrompt = null; showInstall(false); }).catch(function () {});
  }
  installBtn.addEventListener("click", doInstall);
  if (footInstall) footInstall.addEventListener("click", doInstall);
  if (dlInstall) dlInstall.addEventListener("click", doInstall);
  /* Honest offline/online note. */
  var toast = document.createElement("div");
  toast.id = "av-offline-toast"; toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  var toastTimer = null;
  function showToast(msg, sticky) {
    toast.textContent = msg; toast.style.display = "block";
    if (toastTimer) clearTimeout(toastTimer);
    if (!sticky) toastTimer = setTimeout(function () { toast.style.display = "none"; }, 4000);
  }
  window.addEventListener("offline", function () {
    showToast("You are offline. Cached pages still open; chat and voice need internet.", true);
  });
  window.addEventListener("online", function () { showToast("Back online.", false); });
  if (!navigator.onLine) showToast("You are offline. Cached pages still open; chat and voice need internet.", true);
  /* Download notify (downloads.html): opens visitor's email app to
     the Contact email; nothing stored on this site. */
  var notifyForm = document.getElementById("av-notify-form");
  if (notifyForm) {
    notifyForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = (document.getElementById("av-notify-email") || {}).value || "";
      var body = "Hi Arin,\n\nPlease notify me when Agent Vahagn downloads go live.\n" +
        "My email: " + email + "\nDownload page: https://arinmn.github.io/downloads.html\n";
      location.href = "mailto:arin.menasakanian@yahoo.com?subject=" +
        encodeURIComponent("Notify me: Agent Vahagn download") + "&body=" + encodeURIComponent(body);
    });
  }
})();

/* Bottom keys unified open/close (Arin 2027-01-01): T, B, music,
   share and language all behave the same — hover (fine pointer)
   or D-pad focus opens upward, click toggles open/closed, leaving
   closes a hover-open, Escape/outside click closes, and only one
   key is open at a time so pills never mangle/overlap on TV,
   phone or desktop. Expansion is driven ONLY by .av-open (see
   styles.css final block); :hover/:focus-within no longer expand,
   which is why click-close previously did nothing. */
(function () {
  "use strict";
  var fineHover = window.matchMedia &&
    window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  function byId(id) { return document.getElementById(id); }
  var defs = [
    { key: "music", root: byId("music-player") },
    { key: "lang", root: byId("lang-select"), menu: byId("lang-menu") },
    { key: "share", root: byId("av-share-cluster"), menu: byId("av-share-panel"),
      toggle: byId("av-share-toggle") },
    { key: "text", root: byId("font-size-control") },
    { key: "bg", root: byId("bg-toggle") }
  ].filter(function (d) { return d.root; });
  defs.forEach(function (d) {
    d.open = false; d.pinned = false; d.suppressed = false;
    d.hoverEl = d.root;
    if (d.toggle) d.toggle.setAttribute("aria-expanded", "false");
    if (d.key === "lang") d.root.setAttribute("aria-expanded", "false");
  });
  function paint(d) {
    d.root.classList.toggle("av-open", d.open);
    if (d.menu) d.menu.classList.toggle("av-open", d.open);
    if (d.key === "music") {
      document.body.classList.toggle("music-open", d.open);
      if (!d.open) { var tm = byId("music-track-menu");
        if (tm) tm.classList.remove("av-open"); }
    }
    if (d.toggle) d.toggle.setAttribute("aria-expanded", d.open ? "true" : "false");
    if (d.key === "lang") d.root.setAttribute("aria-expanded", d.open ? "true" : "false");
  }
  function close(d, blur) {
    if (!d.open) return;
    d.open = false; d.pinned = false; paint(d);
    if (blur && d.root.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (e) {}
    }
  }
  function open(d, pinned) {
    defs.forEach(function (o) { if (o !== d) close(o, false); });
    d.open = true; d.pinned = !!pinned; d.suppressed = false; paint(d);
  }
  function toggle(d) {
    if (d.open) { close(d, true); d.suppressed = true; }
    else open(d, true);
  }
  defs.forEach(function (d) {
    var els = [d.root]; if (d.menu) els.push(d.menu);
    els.forEach(function (el) {
      if (fineHover && d.key !== "share") {
        el.addEventListener("mouseenter", function () {
          if (!d.suppressed && !d.open) open(d, false);
        });
        el.addEventListener("mouseleave", function () {
          d.suppressed = false;
          /* Moving between the key and its menu is not leaving. */
          setTimeout(function () {
            var hov = els.some(function (x) { return x.matches(":hover"); });
            if (!hov && !d.pinned) close(d, false);
          }, 30);
        });
      }
      el.addEventListener("focusin", function () {
        if (d.key !== "share" && !d.suppressed && !d.open) open(d, false);
      });
      el.addEventListener("focusout", function () {
        setTimeout(function () {
          var inside = els.some(function (x) {
            return x.contains(document.activeElement); });
          if (!inside && !d.pinned) close(d, false);
        }, 30);
      });
    });
  });
  /* Click handling in capture phase so a closed key's first click
     only opens it (B must not pause, music must not pause) and a
     second click closes it, instead of the action firing twice. */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var d = null;
    for (var i = 0; i < defs.length; i++) {
      if (defs[i].root.contains(t) ||
          (defs[i].menu && defs[i].menu.contains(t))) { d = defs[i]; break; }
    }
    if (t.closest("#music-track-menu")) {
      var tm0 = byId("music-track-menu");
      if (tm0) tm0.classList.remove("av-open");
      return; /* track choice acts, player stays open */
    }
    if (!d) { defs.forEach(function (o) { close(o, false); }); return; }
    if (d.key === "bg") {
      if (!d.open) { e.preventDefault(); e.stopPropagation(); open(d, true); }
      else setTimeout(function () { close(d, true); d.suppressed = true; }, 0);
      return;
    }
    if (d.key === "music") {
      if (!d.open) { e.preventDefault(); e.stopPropagation(); open(d, true); return; }
      if (t === d.root) { toggle(d); return; }
      if (t.id === "music-track") {
        var tm = byId("music-track-menu");
        if (tm) tm.classList.toggle("av-open");
        return;
      }
      if (t.closest("#music-track-menu")) {
        var tm2 = byId("music-track-menu");
        if (tm2) tm2.classList.remove("av-open");
      }
      return; /* pause/mute/volume/track act, player stays open */
    }
    if (d.key === "text") {
      if (t.closest(".fs-btn")) {
        if (!d.open) { e.preventDefault(); e.stopPropagation(); open(d, true); }
        return; /* A-/A/A+ act, control stays open */
      }
      toggle(d); return;
    }
    if (d.key === "lang" || d.key === "share") {
      if (d.menu && d.menu.contains(t)) return; /* choice/link acts */
      /* One click opens (Arin 2027-01-01): on TV the first click
         focuses the key first, focusin hover-opens the menu, then
         this click used to toggle it shut — second click needed.
         Pin a hover/focus-open instead of closing it; a click on
         the pinned-open key closes. */
      if (d.open && !d.pinned) { d.pinned = true; paint(d); return; }
      toggle(d); return;
    }
  }, true);
  /* Track menu is a sibling of the player: hovering it must not
     count as leaving the music key. */
  var trackMenuEl = byId("music-track-menu");
  var musicDef = defs.filter(function (d) { return d.key === "music"; })[0];
  if (trackMenuEl && musicDef && fineHover) {
    trackMenuEl.addEventListener("mouseenter", function () {
      if (!musicDef.open && !musicDef.suppressed) open(musicDef, false);
    });
    trackMenuEl.addEventListener("mouseleave", function () {
      setTimeout(function () {
        if (!musicDef.root.matches(":hover") && !musicDef.pinned)
          close(musicDef, false);
      }, 30);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") defs.forEach(function (o) { close(o, true); });
  }, true);
})();

/* Agent Vahagn chat box loader (Step 1, 2026-12-31) */
(function(){var s=document.createElement("script");s.src="agent-chat.js?v=20270101sharescroll2";s.defer=true;document.body.appendChild(s);})();
