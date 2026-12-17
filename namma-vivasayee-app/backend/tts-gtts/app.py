"""Namma Vivasayee voice-over service: text → MP3 with gTTS (no API key).

The Go server calls this service for POST /api/tts, so phones and browsers never talk to it directly.

    POST /synthesize   {"text": "...", "lang": "ta"}  → audio/mpeg
    GET  /health       → {"ok": true}

Languages: en, ta, hi, kn, ml (the app's five languages). English uses the Indian accent (tld co.in).
gTTS reads text with the voice of Google Translate. It needs no key, but it is not an official Google API:
Google may rate-limit or change it, so the Go server caches every result in Redis and the app falls back to
the phone's own voice when this service fails.

Settings (environment variables):
    GTTS_HOST   default 127.0.0.1 (keep it private; the Go server runs on the same machine or network)
    GTTS_PORT   default 5005
    GTTS_TOKEN  optional shared secret; when set, requests must send the header  X-TTS-Token: <token>
"""
import io
import json
import logging
import os
import hmac
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from gtts import gTTS
from gtts.tts import gTTSError

# App language → (gTTS language, Google Translate domain for the accent)
VOICES = {
    "en": ("en", "co.in"),
    "ta": ("ta", "com"),
    "hi": ("hi", "com"),
    "kn": ("kn", "com"),
    "ml": ("ml", "com"),
}
MAX_CHARS = 3000          # same limit as the Go server
MAX_BODY = 64 * 1024      # request size limit in bytes
TOKEN = os.environ.get("GTTS_TOKEN", "")

log = logging.getLogger("tts-gtts")


def synthesize(text: str, lang: str) -> bytes:
    """Returns MP3 bytes. gTTS splits long text into short pieces and joins the audio itself."""
    code, tld = VOICES[lang]
    buf = io.BytesIO()
    gTTS(text=text, lang=code, tld=tld, slow=False, lang_check=False, timeout=20).write_to_fp(buf)
    return buf.getvalue()


class Handler(BaseHTTPRequestHandler):
    server_version = "nv-tts-gtts/1.0"

    def _json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            return self._json(200, {"ok": True, "languages": sorted(VOICES)})
        self._json(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/synthesize":
            return self._json(404, {"error": "not found"})
        if TOKEN and not hmac.compare_digest(self.headers.get("X-TTS-Token", ""), TOKEN):
            return self._json(401, {"error": "unauthorized"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            return self._json(400, {"error": "invalid request size"})
        try:
            req = json.loads(self.rfile.read(length))
            text = " ".join(str(req.get("text", "")).split())
            lang = str(req.get("lang", ""))
        except (ValueError, AttributeError):
            return self._json(400, {"error": "invalid JSON"})
        if lang not in VOICES or not text:
            return self._json(400, {"error": "text and a supported language (en, ta, hi, kn, ml) are required"})
        if len(text) > MAX_CHARS:
            return self._json(400, {"error": f"text is longer than {MAX_CHARS} characters"})
        try:
            audio = synthesize(text, lang)
        except (gTTSError, OSError) as err:
            log.warning("gTTS failed for lang=%s: %s", lang, err)
            return self._json(502, {"error": "the voice service did not answer"})
        if not audio:
            return self._json(502, {"error": "no audio returned"})
        self.send_response(200)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Content-Length", str(len(audio)))
        self.end_headers()
        self.wfile.write(audio)

    def log_message(self, fmt, *args):  # one short line per request, without the text itself
        log.info("%s %s", self.command, self.path)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    host = os.environ.get("GTTS_HOST", "127.0.0.1")
    port = int(os.environ.get("GTTS_PORT", "5005"))
    log.info("listening on %s:%d", host, port)
    ThreadingHTTPServer((host, port), Handler).serve_forever()


if __name__ == "__main__":
    main()
