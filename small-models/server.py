#!/usr/bin/env python3
"""Small-models supervisor for Agent Vahagn (Render free, 512 MB).

One llama-server child at a time; switching slots kills and respawns it.
Contract with the Cloudflare Worker:
  POST /v1/chat/completions  header X-Agent-Vahagn-Secret: <secret>
       JSON {slot: vision|coder|granite|allround, messages, max_tokens, ...}
       -> proxied OpenAI-compatible response from llama-server
  GET  /health -> {ok, loaded_slot}
Nothing is logged except status lines without user text.
"""
import hmac
import json
import os
import subprocess
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8080"))
SECRET = os.environ.get("MODELS_SHARED_SECRET", "")
LLAMA = os.environ.get("LLAMA_SERVER_BIN", "/opt/llama/llama-server")
MODEL_DIR = os.environ.get("MODEL_DIR", "/opt/models")
CHILD_PORT = 18099

SLOTS = {
    "vision":   ["-m", "smolvlm-Q8_0.gguf", "--mmproj", "smolvlm-mmproj-Q8_0.gguf", "-c", "2048"],
    "coder":    ["-m", "coder-IQ3_M.gguf", "-c", "2048"],
    "granite":  ["-m", "granite-4.0-h-350m-Q5_K_M.gguf", "-c", "1024"],
    "allround": ["-m", "LFM2.5-VL-450M-Q4_0.gguf", "--mmproj", "mmproj-Q8_0.gguf", "-c", "1024"],
}
COMMON = ["--host", "127.0.0.1", "--port", str(CHILD_PORT), "-t", "1",
          "--parallel", "1", "--batch-size", "128", "--ubatch-size", "64",
          "-ctk", "q8_0", "-ctv", "q8_0", "--jinja"]

_lock = threading.Lock()
_child = None
_loaded = None


def ensure_slot(slot):
    global _child, _loaded
    if _loaded == slot and _child and _child.poll() is None:
        return
    if _child and _child.poll() is None:
        _child.terminate()
        try:
            _child.wait(timeout=10)
        except subprocess.TimeoutExpired:
            _child.kill()
    args = [LLAMA] + [os.path.join(MODEL_DIR, a) if a.endswith(".gguf") else a
                      for a in SLOTS[slot]] + COMMON
    _child = subprocess.Popen(args, stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL)
    _loaded = slot
    deadline = time.time() + 120
    while time.time() < deadline:
        if _child.poll() is not None:
            raise RuntimeError(f"llama_exit_{_child.returncode}")
        try:
            with urllib.request.urlopen(
                    f"http://127.0.0.1:{CHILD_PORT}/health", timeout=2) as r:
                if r.status == 200:
                    return
        except Exception:
            time.sleep(1)
    raise RuntimeError("llama_start_timeout")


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
            self._json(200, {"ok": True, "loaded_slot": _loaded,
                             "slots": sorted(SLOTS)})
        else:
            self._json(404, {"error": "not_found"})

    def do_POST(self):
        if self.path != "/v1/chat/completions":
            return self._json(404, {"error": "not_found"})
        given = self.headers.get("X-Agent-Vahagn-Secret", "")
        if not SECRET or not hmac.compare_digest(given, SECRET):
            return self._json(401, {"error": "unauthorized"})
        try:
            payload = json.loads(self.rfile.read(
                int(self.headers.get("Content-Length", "0"))))
        except Exception:
            return self._json(400, {"error": "bad_json"})
        slot = payload.pop("slot", "allround")
        if slot not in SLOTS:
            return self._json(400, {"error": "bad_slot"})
        payload["max_tokens"] = min(int(payload.get("max_tokens", 256)), 512)
        with _lock:  # one request at a time on 0.1 CPU / 512 MB
            try:
                ensure_slot(slot)
                req = urllib.request.Request(
                    f"http://127.0.0.1:{CHILD_PORT}/v1/chat/completions",
                    data=json.dumps(payload).encode(),
                    headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=600) as r:
                    body = r.read()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            except Exception as exc:  # status only, never user text
                self._json(502, {"error": type(exc).__name__})

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
