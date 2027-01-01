/* Agent Vahagn Piper voice bank (Arin 2026-12-31).
   All 20 selector languages, male+female where Piper has both, stored
   in GitHub Release voices-v1. Visitor downloads ONLY the selected
   language/gender voice (~63 MB medium) after explicit consent in the
   navy/gold dialog; cached in OPFS on this device, deletable anytime.
   Download goes through the Worker /voice-file proxy because GitHub
   Release assets send no CORS header (verified 2026-12-31); storage
   stays in the Release. First speak also loads ~30 MB WASM runtime
   (espeak phonemizer + ONNX Runtime) from jsDelivr. zh/ja/th voices
   need server phonemizers: banked for Render/self-host, browser
   talk-back falls back honestly for them. */
(function () {
  "use strict";
  var ENDPOINT = "https://agent-vahagn-voice.arinmn.workers.dev";
  var RELEASE = "https://github.com/ArinMn/arinmn.github.io/releases/download/voices-v1/";
  var BANK = [
  {
    "lang": "en",
    "gender": "male",
    "voice": "en_US-joe-medium",
    "file": "en_US-joe-medium.onnx",
    "config_file": "en_US-joe-medium.onnx.json",
    "bytes": 63221984,
    "md5": "8dd388e2a102cbde27ca3fba4e78f488",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "en-us"
  },
  {
    "lang": "en",
    "gender": "female",
    "voice": "en_US-kristin-medium",
    "file": "en_US-kristin-medium.onnx",
    "config_file": "en_US-kristin-medium.onnx.json",
    "bytes": 63531379,
    "md5": "5fed42d2296baca042e2bf74785db725",
    "license": "Public domain",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "en"
  },
  {
    "lang": "hy",
    "gender": "male",
    "voice": "hy_AM-gor-medium",
    "file": "hy_AM-gor-medium.onnx",
    "config_file": "hy_AM-gor-medium.onnx.json",
    "bytes": 63511038,
    "md5": "fd726714c656f1cad828bcf102059aa1",
    "license": "GPL-2.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "hy",
    "note": "only Armenian voice; Eastern Armenian; GPL credit/copyleft"
  },
  {
    "lang": "fa",
    "gender": "male",
    "voice": "fa_IR-amir-medium",
    "file": "fa_IR-amir-medium.onnx",
    "config_file": "fa_IR-amir-medium.onnx.json",
    "bytes": 63221984,
    "md5": "0cfeb811a08d52261882ee03f3f1d6e8",
    "license": "CC0 label, consent undocumented",
    "commercial_ok": false,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "fa",
    "note": "no verified female Persian voice"
  },
  {
    "lang": "es",
    "gender": "male",
    "voice": "es_ES-davefx-medium",
    "file": "es_ES-davefx-medium.onnx",
    "config_file": "es_ES-davefx-medium.onnx.json",
    "bytes": 63221984,
    "md5": "0e0aa6d60c4cf692f86c27ee31801e01",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "es"
  },
  {
    "lang": "es",
    "gender": "female",
    "voice": "es_ES-sharvard-medium",
    "file": "es_ES-sharvard-medium.onnx",
    "config_file": "es_ES-sharvard-medium.onnx.json",
    "bytes": 76753841,
    "md5": "f1c228def498dbfefe3b946369510748",
    "license": "CC BY 3.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "es",
    "speaker_id": 1,
    "note": "2-speaker M=0 F=1"
  },
  {
    "lang": "fr",
    "gender": "male",
    "voice": "fr_FR-gilles-medium",
    "file": "fr_FR-gilles-medium.onnx",
    "config_file": "fr_FR-gilles-medium.onnx.json",
    "bytes": 63221984,
    "md5": "2e7bb19505065fe3bb35a5c57b91d7ae",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "fr"
  },
  {
    "lang": "fr",
    "gender": "female",
    "voice": "fr_FR-siwis-medium",
    "file": "fr_FR-siwis-medium.onnx",
    "config_file": "fr_FR-siwis-medium.onnx.json",
    "bytes": 63221984,
    "md5": "bb8456dcd54ce8143ee62c19bf2d4b41",
    "license": "CC BY 4.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "fr"
  },
  {
    "lang": "de",
    "gender": "male",
    "voice": "de_DE-thorsten-medium",
    "file": "de_DE-thorsten-medium.onnx",
    "config_file": "de_DE-thorsten-medium.onnx.json",
    "bytes": 63221984,
    "md5": "e2fe077168bfe802e951e717dfa85873",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "de"
  },
  {
    "lang": "de",
    "gender": "female",
    "voice": "de_DE-kerstin-medium",
    "file": "de_DE-kerstin-medium.onnx",
    "config_file": "de_DE-kerstin-medium.onnx.json",
    "bytes": 63221984,
    "md5": "0013e471e4790f35b89d140b7fec8706",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "de"
  },
  {
    "lang": "ru",
    "gender": "male",
    "voice": "ru_RU-denis-medium",
    "file": "ru_RU-denis-medium.onnx",
    "config_file": "ru_RU-denis-medium.onnx.json",
    "bytes": 63221984,
    "md5": "0fdddcfaf23c01e9804bab8004e7d725",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "ru"
  },
  {
    "lang": "ru",
    "gender": "female",
    "voice": "ru_RU-natasha-medium",
    "file": "ru_RU-natasha-medium.onnx",
    "config_file": "ru_RU-natasha-medium.onnx.json",
    "bytes": 63221984,
    "md5": "6df7d9f7b24daefa589c92bc83eea408",
    "license": "CC BY 4.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "ru"
  },
  {
    "lang": "ar",
    "gender": "male",
    "voice": "ar_JO-clartts-medium",
    "file": "ar_JO-clartts-medium.onnx",
    "config_file": "ar_JO-clartts-medium.onnx.json",
    "bytes": 63221984,
    "md5": "015df36143e7a9dc74d9623477cdbe2b",
    "license": "CC BY 4.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "ar",
    "note": "no female; needs tashkeel diacritizer server-side, browser espeak may mispronounce undiacritized"
  },
  {
    "lang": "zh",
    "gender": "male",
    "voice": "zh_CN-chaowen-medium",
    "file": "zh_CN-chaowen-medium.onnx",
    "config_file": "zh_CN-chaowen-medium.onnx.json",
    "bytes": 63221984,
    "md5": "6a5fa2ac1cdacad3deb10eb60844a35d",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "pinyin",
    "browser_piper": false,
    "espeak_voice": "cmn",
    "note": "pinyin phonemes; browser espeak not sufficient"
  },
  {
    "lang": "zh",
    "gender": "female",
    "voice": "zh_CN-huayan-medium",
    "file": "zh_CN-huayan-medium.onnx",
    "config_file": "zh_CN-huayan-medium.onnx.json",
    "bytes": 63221984,
    "md5": "3a41d97928e636ce5b900b8aff3944d1",
    "license": "Unknown",
    "commercial_ok": false,
    "phoneme_type": "pinyin",
    "browser_piper": false,
    "espeak_voice": "cmn",
    "note": "pinyin phonemes"
  },
  {
    "lang": "ja",
    "gender": "any",
    "voice": "ja_JP-kokoro-medium",
    "file": "ja_JP-kokoro-medium.onnx",
    "config_file": "ja_JP-kokoro-medium.onnx.json",
    "bytes": 63221984,
    "md5": "3e387f5de071665a2184e689711b11c3",
    "license": "CC0/Public domain",
    "commercial_ok": true,
    "phoneme_type": "japanese",
    "browser_piper": false,
    "espeak_voice": "ja",
    "note": "gender unrecorded; japanese phonemes"
  },
  {
    "lang": "ja",
    "gender": "female",
    "voice": "ja_JP-hi_fi_captain-medium",
    "file": "ja_JP-hi_fi_captain-medium.onnx",
    "config_file": "ja_JP-hi_fi_captain-medium.onnx.json",
    "bytes": 76753841,
    "md5": "40d8742b895e8bfe685d8f343f028a35",
    "license": "CC BY-NC-SA",
    "commercial_ok": false,
    "phoneme_type": "japanese",
    "browser_piper": false,
    "espeak_voice": "ja",
    "speaker_id": 0,
    "note": "2-speaker female=0 male=1; japanese phonemes"
  },
  {
    "lang": "ja",
    "gender": "male",
    "voice": "ja_JP-hi_fi_captain-medium",
    "file": "ja_JP-hi_fi_captain-medium.onnx",
    "config_file": "ja_JP-hi_fi_captain-medium.onnx.json",
    "bytes": 76753841,
    "md5": "40d8742b895e8bfe685d8f343f028a35",
    "license": "CC BY-NC-SA",
    "commercial_ok": false,
    "phoneme_type": "japanese",
    "browser_piper": false,
    "espeak_voice": "ja",
    "speaker_id": 1,
    "note": "same file as female"
  },
  {
    "lang": "hi",
    "gender": "male",
    "voice": "hi_IN-rasa_male-medium",
    "file": "hi_IN-rasa_male-medium.onnx",
    "config_file": "hi_IN-rasa_male-medium.onnx.json",
    "bytes": 63221984,
    "md5": "93a272a34aa4b08667ea4b7c0c86e960",
    "license": "CC BY 4.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "hi"
  },
  {
    "lang": "hi",
    "gender": "female",
    "voice": "hi_IN-rasa_female-medium",
    "file": "hi_IN-rasa_female-medium.onnx",
    "config_file": "hi_IN-rasa_female-medium.onnx.json",
    "bytes": 63221984,
    "md5": "8c961a2e134941f17c974e630593fd04",
    "license": "CC BY 4.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "hi"
  },
  {
    "lang": "pt",
    "gender": "male",
    "voice": "pt_BR-cadu-medium",
    "file": "pt_BR-cadu-medium.onnx",
    "config_file": "pt_BR-cadu-medium.onnx.json",
    "bytes": 63221984,
    "md5": "323b2ccfbe2d82de949cac94813855e7",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "pt-br",
    "note": "no female Portuguese voice"
  },
  {
    "lang": "it",
    "gender": "female",
    "voice": "it_IT-paola-medium",
    "file": "it_IT-paola-medium.onnx",
    "config_file": "it_IT-paola-medium.onnx.json",
    "bytes": 63221984,
    "md5": "a30ce2075673dad72e1b80847ba47543",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "it"
  },
  {
    "lang": "it",
    "gender": "male",
    "voice": "it_IT-riccardo-x_low",
    "file": "it_IT-riccardo-x_low.onnx",
    "config_file": "it_IT-riccardo-x_low.onnx.json",
    "bytes": 28130791,
    "md5": "2c564b67f6bfaf3ad02d28ab528929b8",
    "license": "See URL (M-AILABS)",
    "commercial_ok": false,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "it",
    "note": "only male, x_low 16kHz"
  },
  {
    "lang": "ko",
    "gender": "female",
    "voice": "ko_KR-kss-medium",
    "file": "ko_KR-kss-medium.onnx",
    "config_file": "ko_KR-kss-medium.onnx.json",
    "bytes": 63221984,
    "md5": "5af4e532e1845ff15d856c2cb05f5c3d",
    "license": "CC BY-NC-SA 4.0",
    "commercial_ok": false,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "ko",
    "note": "only Korean voice"
  },
  {
    "lang": "tr",
    "gender": "male",
    "voice": "tr_TR-dfki-medium",
    "file": "tr_TR-dfki-medium.onnx",
    "config_file": "tr_TR-dfki-medium.onnx.json",
    "bytes": 63221984,
    "md5": "fb614e65cc49fb2041bb2896f6fb0f25",
    "license": "CC BY-NC-SA 4.0",
    "commercial_ok": false,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "tr",
    "note": "only Turkish voice"
  },
  {
    "lang": "nl",
    "gender": "male",
    "voice": "nl_NL-alex-medium",
    "file": "nl_NL-alex-medium.onnx",
    "config_file": "nl_NL-alex-medium.onnx.json",
    "bytes": 63221984,
    "md5": "545acf824c7831c68dbf998c225c64e4",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "nl"
  },
  {
    "lang": "nl",
    "gender": "female",
    "voice": "nl_BE-nathalie-medium",
    "file": "nl_BE-nathalie-medium.onnx",
    "config_file": "nl_BE-nathalie-medium.onnx.json",
    "bytes": 63221984,
    "md5": "4d98134852e26058c04b7f2a57860420",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "nl",
    "note": "Flemish"
  },
  {
    "lang": "pl",
    "gender": "male",
    "voice": "pl_PL-darkman-medium",
    "file": "pl_PL-darkman-medium.onnx",
    "config_file": "pl_PL-darkman-medium.onnx.json",
    "bytes": 63221984,
    "md5": "6d3766f4c48a16e02a6f4ac107c484eb",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "pl"
  },
  {
    "lang": "pl",
    "gender": "female",
    "voice": "pl_PL-gosia-medium",
    "file": "pl_PL-gosia-medium.onnx",
    "config_file": "pl_PL-gosia-medium.onnx.json",
    "bytes": 63221984,
    "md5": "5c52ba9b689945eb1b4efa7531d6cb49",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "pl"
  },
  {
    "lang": "uk",
    "gender": "female",
    "voice": "uk_UA-ukrainian_tts-medium",
    "file": "uk_UA-ukrainian_tts-medium.onnx",
    "config_file": "uk_UA-ukrainian_tts-medium.onnx.json",
    "bytes": 76735663,
    "md5": "3366c3d4f31cb77966fb14d042956b4f",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "text",
    "browser_piper": true,
    "espeak_voice": "uk",
    "speaker_id": 0,
    "note": "text phonemes; speakers lada=0 mykyta=1 tetiana=2"
  },
  {
    "lang": "uk",
    "gender": "male",
    "voice": "uk_UA-ukrainian_tts-medium",
    "file": "uk_UA-ukrainian_tts-medium.onnx",
    "config_file": "uk_UA-ukrainian_tts-medium.onnx.json",
    "bytes": 76735663,
    "md5": "3366c3d4f31cb77966fb14d042956b4f",
    "license": "CC0",
    "commercial_ok": true,
    "phoneme_type": "text",
    "browser_piper": true,
    "espeak_voice": "uk",
    "speaker_id": 1,
    "note": "same file as female"
  },
  {
    "lang": "vi",
    "gender": "female",
    "voice": "vi_VN-vais1000-medium",
    "file": "vi_VN-vais1000-medium.onnx",
    "config_file": "vi_VN-vais1000-medium.onnx.json",
    "bytes": 63221984,
    "md5": "8a5a85614964fd22ff77694a99048d12",
    "license": "CC BY 4.0",
    "commercial_ok": true,
    "phoneme_type": "espeak",
    "browser_piper": true,
    "espeak_voice": "vi",
    "note": "no male medium"
  },
  {
    "lang": "th",
    "gender": "female",
    "voice": "th_TH-tsync2-medium",
    "file": "th_TH-tsync2-medium.onnx",
    "config_file": "th_TH-tsync2-medium.onnx.json",
    "bytes": 63221984,
    "md5": "374c795d4c3d7a87f26cdde51507a1e8",
    "license": "CC BY-NC-SA 3.0",
    "commercial_ok": false,
    "phoneme_type": "thai",
    "browser_piper": false,
    "espeak_voice": "th",
    "note": "only Thai voice; thai phonemes"
  }
];
  var TAB_BG = "linear-gradient(180deg,#1c2f63 0%,#101f49 50%,#0a1433 100%)";
  var statusFn = function () {};
  var worker = null, pending = {}, seq = 0;
  var configCache = {};

  function entryFor(lang, gender) {
    var list = BANK.filter(function (e) { return e.lang === lang; });
    if (!list.length) return null;
    return list.filter(function (e) { return e.gender === gender; })[0]
      || list.filter(function (e) { return e.gender === "any"; })[0]
      || list[0];
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mb(bytes) { return Math.round(bytes / 1048576); }

  async function opfsDir(create) {
    var root = await navigator.storage.getDirectory();
    return root.getDirectoryHandle("av-piper", { create: !!create });
  }
  async function isCached(entry) {
    if (!entry || !navigator.storage || !navigator.storage.getDirectory) return false;
    try {
      var dir = await opfsDir(false);
      var fh = await dir.getFileHandle(entry.file);
      var f = await fh.getFile();
      return f.size === entry.bytes;
    } catch (e) { return false; }
  }
  async function writeOpfs(name, blob) {
    var dir = await opfsDir(true);
    var fh = await dir.getFileHandle(name, { create: true });
    var w = await fh.createWritable();
    await w.write(blob); await w.close();
  }
  async function deleteCached(entry) {
    try {
      var dir = await opfsDir(false);
      await dir.removeEntry(entry.file).catch(function () {});
      await dir.removeEntry(entry.config_file).catch(function () {});
      delete configCache[entry.voice];
      statusFn("Piper voice " + entry.voice + " deleted from this browser.");
      return true;
    } catch (e) { return false; }
  }

  function dialog(html) {
    closeDialog();
    var wrap = document.createElement("div");
    wrap.id = "av-piper-dialog";
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true");
    wrap.style.cssText = "position:fixed;inset:0;z-index:2147483006;display:flex;align-items:center;justify-content:center;background:rgba(4,8,24,.72);padding:16px;box-sizing:border-box";
    var box = document.createElement("div");
    box.style.cssText = "max-width:460px;width:100%;max-height:88dvh;overflow-y:auto;scrollbar-width:none;border:2px solid rgba(232,185,62,.95);border-radius:20px;background:" + TAB_BG +
      ";color:#eaf0ff;font:14px/1.5 system-ui;padding:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 22px rgba(47,216,232,.35),0 24px 60px rgba(0,0,0,.65);box-sizing:border-box";
    box.innerHTML = html;
    wrap.appendChild(box); document.body.appendChild(wrap);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) closeDialog(); });
    return box;
  }
  function closeDialog() {
    var d = document.getElementById("av-piper-dialog");
    if (d) d.remove();
  }
  function btn(id, label, primary) {
    return "<button type='button' id='" + id + "' style='border:2px solid rgba(232,185,62,.95);border-radius:999px;padding:9px 16px;font-weight:800;cursor:pointer;background:" +
      (primary ? "linear-gradient(90deg,#f0b93e,#a8d8a8 55%,#2fd8e8);color:#0a1433" : TAB_BG + ";color:#ffd97a") + "'>" + label + "</button>";
  }

  async function fetchWithProgress(name, signal, onProgress) {
    var res = await fetch(ENDPOINT + "/voice-file?name=" + encodeURIComponent(name),
      { signal: signal });
    if (!res.ok) throw new Error("Voice download failed (HTTP " + res.status + ").");
    var total = Number(res.headers.get("Content-Length") || 0);
    if (!res.body || !res.body.getReader) return res.blob();
    var reader = res.body.getReader(), chunks = [], loaded = 0;
    for (;;) {
      var part = await reader.read();
      if (part.done) break;
      chunks.push(part.value); loaded += part.value.length;
      if (onProgress) onProgress(loaded, total);
    }
    return new Blob(chunks);
  }

  /* Consent first: resolves true only after the voice is cached. */
  function consentDownload(entry) {
    if (!entry.browser_piper) {
      var b0 = dialog("<h3 style='margin:0 0 8px;color:#ffd97a'>Piper voice banked, server phonemizer needed</h3>" +
        "<p><strong>" + esc(entry.voice) + "</strong> (" + esc(entry.lang) + ", " + esc(entry.gender) +
        ") is in the GitHub Release voice bank, but its " + esc(entry.phoneme_type) +
        " phonemes need a server phonemizer. Browser talk-back keeps using Kokoro/server/browser voice for this language until the Piper server (Render/self-host) is approved.</p>" +
        "<div style='display:flex;gap:8px'>" + btn("av-piper-ok", "OK", true) + "</div>");
      b0.querySelector("#av-piper-ok").addEventListener("click", closeDialog);
      return Promise.resolve(false);
    }
    var size = mb(entry.bytes);
    var box = dialog(
      "<h3 style='margin:0 0 8px;color:#ffd97a'>Download Piper voice?</h3>" +
      "<p><strong>Voice:</strong> " + esc(entry.voice) + " (" + esc(entry.lang) + ", " + esc(entry.gender) + ")<br>" +
      "<strong>License:</strong> " + esc(entry.license) + "<br>" +
      "<strong>Download:</strong> about <strong>" + size + " MB</strong> from the GitHub Release voice bank (voices-v1)" +
      (entry.note ? "<br>" + esc(entry.note) : "") + "</p>" +
      "<p>First speak also loads about 30 MB of WASM runtime (espeak phonemizer + ONNX Runtime) from jsDelivr. " +
      "The voice is stored in this browser on this device until you delete it. Nothing downloads unless you press Download.</p>" +
      "<div id='av-piper-progress' style='display:none;margin:10px 0'>" +
      "<div style='height:12px;border:1px solid rgba(232,185,62,.9);border-radius:999px;overflow:hidden;background:#0a1433'>" +
      "<div id='av-piper-bar' style='height:100%;width:0;background:linear-gradient(90deg,#f0b93e,#2fd8e8)'></div></div>" +
      "<div id='av-piper-progress-text' style='font-size:12.5px;color:#b9c6ee;margin-top:6px'>Starting…</div></div>" +
      "<div style='display:flex;gap:8px;flex-wrap:wrap'>" +
      btn("av-piper-download", "Download voice (" + size + " MB)", true) +
      btn("av-piper-cancel", "Cancel", false) + "</div>");
    return new Promise(function (resolve) {
      var ctrl = null;
      box.querySelector("#av-piper-cancel").addEventListener("click", function () {
        if (ctrl) ctrl.abort();
        closeDialog();
        statusFn("Piper voice download cancelled. Nothing marked loaded.");
        resolve(false);
      });
      box.querySelector("#av-piper-download").addEventListener("click", async function () {
        this.disabled = true; this.textContent = "Downloading…";
        box.querySelector("#av-piper-progress").style.display = "block";
        ctrl = new AbortController();
        try {
          var blob = await fetchWithProgress(entry.file, ctrl.signal, function (loaded, total) {
            var pct = total ? Math.min(100, Math.round(loaded / total * 100)) : 0;
            var bar = document.getElementById("av-piper-bar");
            var txt = document.getElementById("av-piper-progress-text");
            if (bar) bar.style.width = pct + "%";
            if (txt) txt.textContent = "Downloading " + entry.file + " — " + pct + "% (" +
              mb(loaded) + " / " + mb(total || entry.bytes) + " MB)";
            statusFn("Downloading Piper voice… " + pct + "%");
          });
          if (blob.size !== entry.bytes) throw new Error("Downloaded size mismatch; voice not saved.");
          await writeOpfs(entry.file, blob);
          var cfgBlob = await fetchWithProgress(entry.config_file, ctrl.signal, null);
          await writeOpfs(entry.config_file, cfgBlob);
          configCache[entry.voice] = JSON.parse(await cfgBlob.text());
          closeDialog();
          statusFn("Piper voice " + entry.voice + " downloaded. Talk-back uses it for " + entry.lang + ".");
          resolve(true);
        } catch (e) {
          closeDialog();
          if (e && e.name === "AbortError") { resolve(false); return; }
          statusFn("Piper voice download failed: " + (e.message || e));
          resolve(false);
        }
      });
    });
  }

  function ensureWorker() {
    if (worker) return worker;
    worker = new Worker("piper-worker.js");
    worker.onmessage = function (e) {
      var m = e.data || {}, p = pending[m.id];
      if (!p) return;
      delete pending[m.id];
      if (m.type === "error") p.reject(new Error(m.message));
      else p.resolve(m);
    };
    worker.onerror = function (e) {
      var msg = "Piper worker failed: " + (e.message || "unknown error");
      Object.keys(pending).forEach(function (k) { pending[k].reject(new Error(msg)); delete pending[k]; });
      worker = null;
    };
    return worker;
  }
  async function loadConfig(entry) {
    if (configCache[entry.voice]) return configCache[entry.voice];
    var dir = await opfsDir(false);
    var fh = await dir.getFileHandle(entry.config_file);
    var f = await fh.getFile();
    configCache[entry.voice] = JSON.parse(await f.text());
    return configCache[entry.voice];
  }
  /* Speak only if already consented+cached; never downloads here. */
  async function speak(text, lang, gender) {
    var entry = entryFor(lang, gender);
    if (!entry || !entry.browser_piper) return null;
    if (!(await isCached(entry))) return null;
    var config = await loadConfig(entry);
    var id = "piper" + (++seq);
    var result = await new Promise(function (resolve, reject) {
      pending[id] = { resolve: resolve, reject: reject };
      ensureWorker().postMessage({ type: "speak", id: id, text: String(text).slice(0, 600),
        voice: entry.voice, config: config, speakerId: entry.speaker_id || 0 });
    });
    return { entry: entry, samplingRate: result.samplingRate, audio: result.audio };
  }

  window.__avPiper = {
    bank: BANK, release: RELEASE,
    setStatusFn: function (fn) { statusFn = fn || statusFn; },
    entryFor: entryFor, isCached: isCached,
    consentDownload: consentDownload, deleteCached: deleteCached,
    speak: speak
  };
})();
