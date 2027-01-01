# Small server models — Render free 512 MB plan

Arin request 2027-01-01: at least four best-fit models — picture/video
understanding, coder, granite (general chat/instruction), all-around
(LFM2.5-VL-450M). No chat/translation slot: the website translator already
exists (cloud translator chain), so translation is not duplicated here.
Picture/audio/video generation stays cloud (see Honest limits). No visitor
download, no payment/card/identity. Models run server-side only; website
calls them through the Cloudflare Worker with a shared secret (same pattern
as Piper).

## The four slots (verified file sizes, MiB)

| Slot | Model | Files | Total MiB | License |
|---|---|---|---:|---|
| Picture/video understanding | SmolVLM2-256M-Video-Instruct Q8_0 + mmproj Q8_0 | 166.9 + 99.0 | 265.9 | Apache-2.0 |
| Coder | Qwen2.5-Coder-0.5B-Instruct IQ3_M | 326.9 | 326.9 | Apache-2.0 |
| Granite (general chat/instruction) | Granite-4.0-H-350M Q5_K_M | 240.6 | 240.6 | Apache-2.0 |
| All-around | LFM2.5-VL-450M Q4_0 + mmproj Q8_0 | 209.2 + 98.1 | 307.3 | LFM Open v1.0 (<$10M revenue) |

Slot names in `server.py` / Worker contract: `vision`, `coder`, `granite`,
`allround`.

Sources: huggingface.co/ggml-org/SmolVLM2-256M-Video-Instruct-GGUF,
bartowski/Qwen2.5-Coder-0.5B-Instruct-GGUF,
unsloth/granite-4.0-h-350m-GGUF (`granite-4.0-h-350m-Q5_K_M.gguf`,
252,332,320 bytes = 240.6 MiB, downloaded and verified 2027-01-01),
LiquidAI/LFM2.5-VL-450M-GGUF.

## Honest limits

- **Picture/audio/video GENERATION cannot self-host on 512 MB / 0.1 CPU.**
  Smallest diffusion ~0.77 GB, audio bundles 379–698 MiB before activations,
  video ≥2.84 GB. Generation stays cloud: Cloudflare FLUX (picture),
  HF Stable Audio 3 (audio), Agnes (video). Slot 1 is image/video-frame
  *understanding* only, English only, weak quality.
- All four are **fallback tier**, far below current cloud lineup
  (Cloudflare Llama 3.1 8B / Groq Qwen3.8-27B / GPT-OSS-120B).
- LFM2.5-VL: 9 languages, **no Armenian/Persian**. Granite-4.0-H-350M is a
  general English/major-language chat/instruction fallback; it is **not**
  wired for Armenian/Persian or translation — the existing website
  translator / cloud translator chain stays primary for that.
- Coder: HumanEval 61.6 full precision; simple snippets only, 1–2K context.
- 0.1 CPU: expect roughly 0.5–3 tok/s on Render (local 1-core test was
  ~38–43 tok/s generation for LFM; Render is 1/10 core). Must measure live.

## Architecture: ONE Render free service, model swapping

Not four services: 750 free instance-hours/month are shared across ALL free
services in the workspace, Piper included. Four model services + Piper kept
awake exhaust the pool in ~6 days and suspend everything. No keep-alive
pinging, ever.

- One web service `agent-vahagn-models`, plan free, Docker.
- Models baked into the image (total ~1.11 GiB + llama.cpp). Download-on-wake
  rejected: ~300 MB per wake on top of ~1 min Render wake, plus Render's
  service-initiated-traffic suspension clause.
- `server.py` supervisor (stdlib Python): shared-secret auth, one request at
  a time, spawns `llama-server` child for the requested slot, kills it on
  switch, LFM resident by default. `/health` reports loaded slot.
- Worker routes here only as last-resort fallback with long timeout;
  UI shows honest cold-start state.
- Context caps: granite/allround 1024, vision/coder 2048,
  q8_0 KV cache (`-ctk q8_0 -ctv q8_0`, common to all slots), parallel 1,
  threads 1, batch 128 / ubatch 64.

## Local test evidence (2027-01-01, this VM, llama.cpp b13895)

LFM2.5-VL-450M Q4_0 + mmproj Q8_0, ctx 1024, q8 KV, 1 thread:
- llama-server loaded: VmRSS 545 MB = RssAnon 314 MB + RssFile 231 MB
  (mmap file pages, evictable under cgroup pressure). After a chat reply:
  anon 318 MB. **Anonymous RAM fits 512 MB; total RSS exceeds it** — Render
  survival depends on page-cache eviction, unproven until a real deploy.
- Text reply correct ("Hello!"), prompt 82–85 tok/s, generation 38–43 tok/s
  on one full local core (Render 0.1 CPU will be ~10x slower).
- Image test (globe-dog.webp): "A robotic dog with a helmet and glowing
  blue circles on its legs and body." Vision encode ~1.8 s local.

Supervisor swap test, all four slots through `server.py` locally
(1 thread, load + 64-token reply; RSS = total/anon/file kB):

| Slot | Elapsed | Gen tok/s local | RSS total | Anon | Result |
|---|---:|---:|---:|---:|---|
| coder | 10.8 s | 12.7 | 566 MB | 219 MB | Correct Python sum function |
| granite | 9.2 s | 11.4 | 388 MB | 137 MB | Correct Rayleigh-scattering answer, 49 tokens |
| vision | 6.1 s | 39.4 | 368 MB | 177 MB | Fluent but rambling self-introduction |
| allround | 4.6 s | 20.6 | 549 MB | 318 MB | "Hello!" |

Granite row measured 2027-01-01 through `server.py` (slot `granite`,
ctx 1024, q8 KV, 1 thread, load + 64-token-cap reply): elapsed 9.20 s
including load, prompt 23.8 tok/s, generation 11.4 tok/s, RSS total
397,612 kB = anon 140,776 kB + file 256,836 kB. A first short test also
passed (6.10 s incl. load, reply "Hello."). Granite total RSS fits 512 MB
even counting mmap file pages — the only slot besides vision that does.

Anonymous RAM fits 512 MB in every slot; total RSS exceeds it in coder
and allround because mmap file pages are counted. Those pages are
evictable under cgroup pressure, but Render OOM survival is unproven
until a real deploy.
Render 0.1 CPU ≈ 1/10 of these tok/s: coder/granite ~1.1–1.3 tok/s.

**Why Qwen3-0.6B was replaced (2027-01-01):** its chat slot returned
empty at 64 tokens (thinking ate the budget), and Armenian translation
looped nonsense at both Q3_K_M and Q4_0 — a model-size limit, not just
quantization. Translation already exists on the website, so the slot is
now Granite-4.0-H-350M Q5_K_M for general chat/instruction fallback only;
do not wire it for Armenian/Persian translation.

## Deploy steps (need Arin approval + browser for Render dashboard)

1. Push this folder to a repo (or site repo subfolder) — 1 GitHub approval.
2. GitHub Actions builds image → GHCR (public), or Render builds Dockerfile
   directly (build minutes + ~1.2 GB image pull on each deploy).
3. Render dashboard: new Web Service from image, plan Free, env
   `MODELS_SHARED_SECRET` generated. No card.
4. Worker: add `SMALL_MODELS_URL` + secret, fallback route with slot names
   `vision|coder|granite|allround`, health flag. No translation routing
   here — the existing website translator stays as-is; generation stays
   cloud (FLUX / Stable Audio 3 / Agnes).
5. Live test: cold wake time, RSS/OOM, tok/s per slot, swap timing,
   Piper hours audit.
6. Only then add model-list entries on the website, labeled small/server.

## Files

- `Dockerfile` — slim image: llama.cpp release + 4 models baked in.
- `server.py` — supervisor proxy (stdlib only).
- `render.yaml` — free-plan service definition (not yet applied).
- `test/` — local downloads + llama.cpp binary (scratch, deletable).
