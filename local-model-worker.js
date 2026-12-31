/* Agent Vahagn local model worker (Arin 2026-12-31).
   Runs ONE consented local component at a time in a Web Worker so
   Cancel/Unload can terminate it cleanly. Nothing downloads until
   the main thread sends "load" after the visitor's explicit consent
   in the navy/gold dialog. Models come from Hugging Face ONNX repos;
   runtime libraries from jsDelivr (exact hosts in page CSP). */
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/+esm";

env.allowLocalModels = false;
env.useBrowserCache = true;

let current = null; /* {id, kind, pipe} */

function progress(id) {
  const files = {};
  return (p) => {
    if (!p || !p.file) return;
    if (p.status === "progress" || p.status === "done" || p.status === "initiate") {
      files[p.file] = { loaded: p.loaded || 0, total: p.total || 0, done: p.status === "done" };
      let loaded = 0, total = 0;
      for (const k in files) { loaded += files[k].loaded; total += files[k].total; }
      self.postMessage({ type: "progress", id, file: p.file, loaded, total,
        percent: total ? Math.min(100, Math.round(loaded / total * 100)) : 0 });
    }
  };
}

async function disposeCurrent() {
  if (current && current.pipe && current.pipe.dispose) {
    try { await current.pipe.dispose(); } catch (e) {}
  }
  current = null;
}

async function load(msg) {
  await disposeCurrent();
  const { id, kind, repo, device, dtype } = msg;
  let pipe;
  if (kind === "kokoro") {
    const { KokoroTTS } = await import("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm");
    pipe = await KokoroTTS.from_pretrained(repo, {
      dtype: "q8", device: device === "webgpu" ? "webgpu" : "wasm",
      progress_callback: progress(id)
    });
  } else if (kind === "whisper") {
    pipe = await pipeline("automatic-speech-recognition", repo, {
      device, dtype: { encoder_model: "int8", decoder_model_merged: "int8" },
      progress_callback: progress(id)
    });
  } else {
    pipe = await pipeline("text-generation", repo, {
      device, dtype, progress_callback: progress(id)
    });
  }
  current = { id, kind, pipe };
  self.postMessage({ type: "loaded", id, device, dtype: kind === "kokoro" ? "q8" : dtype });
}

self.onmessage = async (e) => {
  const msg = e.data || {};
  try {
    if (msg.type === "load") { await load(msg); return; }
    if (msg.type === "unload") { await disposeCurrent(); self.postMessage({ type: "unloaded" }); return; }
    if (!current) throw new Error("No local model is loaded.");
    if (msg.type === "generate") {
      const out = await current.pipe(msg.messages, {
        max_new_tokens: msg.maxTokens || 256,
        do_sample: true, temperature: 0.7, top_p: 0.9
      });
      let text = "";
      const gen = out && out[0] && out[0].generated_text;
      if (Array.isArray(gen)) text = (gen[gen.length - 1] || {}).content || "";
      else text = String(gen || "");
      self.postMessage({ type: "generated", id: msg.id, text: text.trim() });
      return;
    }
    if (msg.type === "transcribe") {
      const out = await current.pipe(new Float32Array(msg.audio), {
        language: msg.language || undefined, task: "transcribe",
        chunk_length_s: 30, stride_length_s: 5
      });
      self.postMessage({ type: "transcribed", id: msg.id, text: (out && out.text || "").trim() });
      return;
    }
    if (msg.type === "speak") {
      const audio = await current.pipe.generate(msg.text, { voice: msg.voice });
      const samples = audio.audio; /* Float32Array */
      self.postMessage({ type: "spoken", id: msg.id, samplingRate: audio.sampling_rate,
        audio: samples.buffer }, [samples.buffer]);
      return;
    }
  } catch (err) {
    self.postMessage({ type: "error", id: msg.id, forType: msg.type,
      message: String((err && err.message) || err) });
  }
};
