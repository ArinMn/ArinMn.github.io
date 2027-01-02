#!/usr/bin/env python3
"""Piper talk-back server for Agent Vahagn (deploy-ready, stdlib only).

Contract with the Cloudflare Worker (src/worker.js handleTts):
  POST /tts  header X-Agent-Vahagn-Secret: <PIPER_SHARED_SECRET>
             JSON {text, language, voice, gender, format:"wav"}
             -> audio/wav
  GET  /health -> {ok, voices_cached, languages}

Voices download lazily from the GitHub Release voices-v1 bank on first
use per voice (~63 MB each, cached in VOICE_DIR). Nothing is logged
except status lines without user text. One synthesis at a time (free-tier
512 MB hosts cannot parallel-load medium voices safely).
"""
import os as _os
# Render free is 0.1 CPU: many onnxruntime threads thrash and warm
# synthesis measured 11-17 s (diagnostic 2027-01-01). One thread.
for _v in ("OMP_NUM_THREADS","OPENBLAS_NUM_THREADS","MKL_NUM_THREADS","ORT_NUM_THREADS"):
    _os.environ.setdefault(_v, "1")
import hmac
import json
import os
import subprocess
import tempfile
import threading
import io
import wave
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = int(os.environ.get("PORT", "8080"))
SECRET = os.environ.get("PIPER_SHARED_SECRET", "")
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/tmp/piper-voices"))
MAX_CHARS = 1000
RELEASE_BASE = "https://github.com/ArinMn/arinmn.github.io/releases/download/voices-v1"

# language -> gender -> (voice id, speaker_id or None). Mirrors the
# GitHub Release voices-v1 bank (src/voices.js PIPER_BANK).
VOICES = {'en': {'male': ('en_US-joe-medium', None), 'female': ('en_US-kristin-medium', None)}, 'hy': {'male': ('hy_AM-gor-medium', None)}, 'fa': {'male': ('fa_IR-amir-medium', None)}, 'es': {'male': ('es_ES-davefx-medium', None), 'female': ('es_ES-sharvard-medium', 1)}, 'fr': {'male': ('fr_FR-gilles-medium', None), 'female': ('fr_FR-siwis-medium', None)}, 'de': {'male': ('de_DE-thorsten-medium', None), 'female': ('de_DE-kerstin-medium', None)}, 'ru': {'male': ('ru_RU-denis-medium', None), 'female': ('ru_RU-natasha-medium', None)}, 'ar': {'male': ('ar_JO-clartts-medium', None)}, 'zh': {'male': ('zh_CN-chaowen-medium', None), 'female': ('zh_CN-huayan-medium', None)}, 'ja': {'any': ('ja_JP-kokoro-medium', None), 'female': ('ja_JP-hi_fi_captain-medium', 0), 'male': ('ja_JP-hi_fi_captain-medium', 1)}, 'hi': {'male': ('hi_IN-rasa_male-medium', None), 'female': ('hi_IN-rasa_female-medium', None)}, 'pt': {'male': ('pt_BR-cadu-medium', None)}, 'it': {'female': ('it_IT-paola-medium', None), 'male': ('it_IT-riccardo-x_low', None)}, 'ko': {'female': ('ko_KR-kss-medium', None)}, 'tr': {'male': ('tr_TR-dfki-medium', None)}, 'nl': {'male': ('nl_NL-alex-medium', None), 'female': ('nl_BE-nathalie-medium', None)}, 'pl': {'male': ('pl_PL-darkman-medium', None), 'female': ('pl_PL-gosia-medium', None)}, 'uk': {'female': ('uk_UA-ukrainian_tts-medium', 0), 'male': ('uk_UA-ukrainian_tts-medium', 1)}, 'vi': {'female': ('vi_VN-vais1000-medium', None)}, 'th': {'female': ('th_TH-tsync2-medium', None)}}
_lock = threading.Lock()


def pick_voice(language: str, gender: str):
    entries = VOICES[language]
    return entries.get(gender) or entries.get("any") or next(iter(entries.values()))


def ensure_voice(voice_id: str) -> Path:
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    onnx = VOICE_DIR / f"{voice_id}.onnx"
    cfg = VOICE_DIR / f"{voice_id}.onnx.json"
    for dest, name in ((onnx, f"{voice_id}.onnx"), (cfg, f"{voice_id}.onnx.json")):
        if dest.exists() and dest.stat().st_size > 0:
            continue
        tmp = dest.with_suffix(dest.suffix + ".part")
        urllib.request.urlretrieve(f"{RELEASE_BASE}/{name}", tmp)
        tmp.replace(dest)
    return onnx


_voice_cache = {}
_diag = {"path": None, "error": None, "load_s": None, "synth_s": None}

def _synthesize_warm(model, speaker_id, text):
    """Keep ONE Piper voice loaded in memory. Reloading the 63 MB
    model in a fresh subprocess per reply took 11-14 s on Render
    free 0.1 CPU (measured 2027-01-01); warm synthesis is ~1-3 s."""
    from piper import PiperVoice
    key = str(model)
    import time as _t
    voice = _voice_cache.get(key)
    if voice is None:
        _voice_cache.clear()
        _t0 = _t.time(); voice = PiperVoice.load(key); _diag["load_s"] = round(_t.time()-_t0,2)
        _voice_cache[key] = voice
    else:
        _diag["load_s"] = 0
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        try:
            from piper.config import SynthesisConfig
            cfg = SynthesisConfig(speaker_id=speaker_id, length_scale=0.85)
            voice.synthesize_wav(text, wf, syn_config=cfg)
        except TypeError:
            voice.synthesize_wav(text, wf)
    _diag["synth_s"] = round(_t.time()-_t0,2) if "_t0" in dir() else None
    _diag["path"] = "warm"; _diag["error"] = None
    return buf.getvalue()

def synthesize(language: str, gender: str, text: str) -> tuple[bytes, str]:
    voice_id, speaker_id = pick_voice(language, gender)
    model = ensure_voice(voice_id)
    try:
        return _synthesize_warm(model, speaker_id, text), voice_id
    except Exception as exc:
        _diag["path"] = "subprocess"; _diag["error"] = type(exc).__name__ + ": " + str(exc)[:160]
        _voice_cache.clear()  # fall through to subprocess path
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as fh:
        out = fh.name
    try:
        cmd = [os.environ.get("PIPER_BIN", "piper"), "-m", str(model), "-f", out]
        if speaker_id is not None:
            cmd += ["-s", str(speaker_id)]
        proc = subprocess.run(
            cmd,
            input=text.encode("utf-8"), capture_output=True, timeout=120,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"piper_exit_{proc.returncode}")
        return Path(out).read_bytes(), voice_id
    finally:
        Path(out).unlink(missing_ok=True)


class Handler(BaseHTTPRequestHandler):
    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            cached = sorted(p.stem for p in VOICE_DIR.glob("*.onnx")) if VOICE_DIR.exists() else []
            self._json(200, {"ok": True, "version": "threads1", "languages": sorted(VOICES), "voices_cached": cached, "diag": _diag})
        else:
            self._json(404, {"error": "not_found"})

    def do_POST(self):
        if self.path != "/tts":
            return self._json(404, {"error": "not_found"})
        if SECRET and not hmac.compare_digest(self.headers.get("X-Agent-Vahagn-Secret", ""), SECRET):
            return self._json(403, {"error": "forbidden"})
        try:
            length = min(int(self.headers.get("Content-Length", "0")), 65536)
            data = json.loads(self.rfile.read(length) or b"{}")
        except Exception:
            return self._json(400, {"error": "bad_json"})
        language = str(data.get("language", "")).lower().split("-")[0]
        gender = str(data.get("gender", "any")).lower()
        text = str(data.get("text", "")).strip()
        if language not in VOICES:
            return self._json(400, {"error": "bad_language"})
        if not text or len(text) > MAX_CHARS:
            return self._json(400, {"error": "bad_text"})
        with _lock:  # serialize: one medium voice at a time on small hosts
            try:
                audio, voice_id = synthesize(language, gender, text)
            except Exception as exc:  # never echo user text in errors/logs
                return self._json(502, {"error": "tts_failed", "detail": type(exc).__name__})
        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(len(audio)))
        self.send_header("X-Agent-Vahagn-Voice", voice_id)
        self.end_headers()
        self.wfile.write(audio)

    def log_message(self, fmt, *args):  # status only, no text
        print("%s %s" % (self.command, self.path), flush=True)


if __name__ == "__main__":
    print(f"piper-server on :{PORT}, secret={'set' if SECRET else 'UNSET'}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
