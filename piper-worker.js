/* Agent Vahagn browser Piper worker (Arin 2026-12-31).
   Runs ONE consented Piper voice on-device: espeak-ng WASM phonemizer
   (@diffusionstudio/piper-wasm, jsDelivr) + ONNX Runtime Web WASM.
   Voice .onnx + config come from the GitHub Release voices-v1 bank via
   the Worker /voice-file proxy and are cached in OPFS by piper-voices.js
   only after explicit visitor consent. Nothing downloads here except
   the WASM runtime libraries from jsDelivr on first speak.
   phoneme_type espeak + text (uk) supported; pinyin/japanese/thai need
   server phonemizers and are rejected honestly. */
"use strict";
var ORT_BASE = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
var PHON_BASE = "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize";
var runtimeReady = null;
var session = null; /* {voice, ortSession, config} */

function loadRuntime() {
  if (runtimeReady) return runtimeReady;
  runtimeReady = (async function () {
    importScripts(PHON_BASE + ".js");
    importScripts(ORT_BASE + "ort.wasm.min.js");
    if (typeof createPiperPhonemize !== "function") throw new Error("Phonemizer failed to load.");
    if (typeof ort === "undefined") throw new Error("ONNX Runtime failed to load.");
    ort.env.wasm.wasmPaths = ORT_BASE;
    ort.env.wasm.numThreads = 1; /* GitHub Pages has no COOP/COEP */
    ort.env.wasm.simd = true;
    return true;
  })();
  return runtimeReady;
}

async function readOpfs(name) {
  var root = await navigator.storage.getDirectory();
  var dir = await root.getDirectoryHandle("av-piper");
  var fh = await dir.getFileHandle(name);
  return fh.getFile();
}

async function ensureSession(voice, config) {
  if (session && session.voice === voice) return session;
  await loadRuntime();
  var modelFile = await readOpfs(voice + ".onnx");
  var buf = await modelFile.arrayBuffer();
  var ortSession = await ort.InferenceSession.create(buf, {
    executionProviders: ["wasm"],
    graphOptimizationLevel: "all"
  });
  session = { voice: voice, ortSession: ortSession, config: config };
  return session;
}

function phonemeIdsEspeak(config, text) {
  return new Promise(function (resolve, reject) {
    var settled = false;
    createPiperPhonemize({
      print: function (data) {
        if (settled) return; settled = true;
        try { resolve(JSON.parse(data).phoneme_ids || []); }
        catch (e) { reject(e); }
      },
      printErr: function (message) {
        if (!settled) { settled = true; reject(new Error(String(message))); }
      },
      locateFile: function (url) {
        if (url.endsWith(".wasm")) return PHON_BASE + ".wasm";
        if (url.endsWith(".data")) return PHON_BASE + ".data";
        return url;
      }
    }).then(function (module) {
      module.callMain([
        "-l", (config.espeak && config.espeak.voice) || "en",
        "--input", JSON.stringify([{ text: text }]),
        "--espeak_data", "/espeak-ng-data"
      ]);
    }).catch(reject);
  });
}

function phonemeIdsText(config, text) {
  /* uk_UA-ukrainian_tts: character phonemes via phoneme_id_map. */
  var map = config.phoneme_id_map || {};
  var ids = [];
  var bos = map["^"], eos = map["$"], pad = map["_"];
  if (bos) ids.push(bos[0]);
  for (var ch of text.toLowerCase()) {
    var v = map[ch];
    if (v) { ids.push(v[0]); if (pad) ids.push(pad[0]); }
  }
  if (eos) ids.push(eos[0]);
  return ids;
}

async function speak(msg) {
  var config = msg.config;
  var type = config.phoneme_type || "espeak";
  if (type !== "espeak" && type !== "text") {
    throw new Error("This voice needs a server phonemizer (" + type + "); browser Piper cannot speak it yet.");
  }
  var s = await ensureSession(msg.voice, config);
  var text = String(msg.text || "").trim().slice(0, 600);
  if (!text) throw new Error("No text to speak.");
  var ids = type === "text" ? phonemeIdsText(config, text)
    : await phonemeIdsEspeak(config, text);
  /* Drop ids this voice was never trained on (retrain map drift). */
  var maxId = 0;
  var map = config.phoneme_id_map || {};
  for (var k in map) for (var v of map[k]) if (v > maxId) maxId = v;
  ids = ids.filter(function (id) { return id >= 0 && id <= maxId; });
  if (!ids.length) throw new Error("Phonemizer produced no sounds for this text.");
  var inf = config.inference || {};
  var feeds = {
    input: new ort.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor("float32", Float32Array.from([
      inf.noise_scale != null ? inf.noise_scale : 0.667,
      inf.length_scale != null ? inf.length_scale : 1.0,
      inf.noise_w != null ? inf.noise_w : 0.8
    ]), [3])
  };
  if (config.num_speakers > 1 || Object.keys(config.speaker_id_map || {}).length) {
    feeds.sid = new ort.Tensor("int64",
      BigInt64Array.from([BigInt(msg.speakerId || 0)]), [1]);
  }
  var out = await s.ortSession.run(feeds);
  var pcm = out.output.data; /* Float32Array */
  var rate = (config.audio && config.audio.sample_rate) || 22050;
  var copy = new Float32Array(pcm);
  self.postMessage({ type: "spoken", id: msg.id, samplingRate: rate,
    audio: copy.buffer }, [copy.buffer]);
}

self.onmessage = async function (e) {
  var msg = e.data || {};
  try {
    if (msg.type === "speak") { await speak(msg); return; }
    if (msg.type === "unload") { session = null; self.postMessage({ type: "unloaded", id: msg.id }); return; }
    throw new Error("Unknown Piper worker message.");
  } catch (err) {
    self.postMessage({ type: "error", id: msg.id,
      message: String((err && err.message) || err) });
  }
};
