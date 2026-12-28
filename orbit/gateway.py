"""JSON gateway. The public listener sits behind a TLS reverse proxy."""

import json
import logging
import os
from collections import defaultdict, deque
from pathlib import Path
from time import monotonic
from threading import Lock

from build import bundle


class Attempts:
    def __init__(self):
        self.recent = defaultdict(deque)
        self.lock = Lock()

    def allow(self, alias):
        with self.lock:
            return self._allow(alias)

    def _allow(self, alias):
        now = monotonic()
        if len(self.recent) > 256:
            self.recent = defaultdict(
                deque, {k: q for k, q in self.recent.items() if q and q[-1] > now - 60}
            )
        for key, limit in [(None, 120), (alias, 10)]:
            q = self.recent[key]
            while q and q[0] < now - 60:
                q.popleft()
            if len(q) >= limit:
                return False
            q.append(now)
        return True


class Gateway:
    def __init__(self, dispatch, port):
        self.dispatch = dispatch
        self.limiter = Attempts()
        self.origin = os.getenv("TB_ORIGIN", f"http://127.0.0.1:{port}").rstrip("/")
        if os.getenv(
            "TB_BIND", "127.0.0.1"
        ) != "127.0.0.1" and not self.origin.startswith("https://"):
            raise ValueError("외부 접속은 HTTPS 주소가 필요합니다.")
        self.assets = {
            "/": ("text/html; charset=utf-8", bundle()),
            "/app.webmanifest": (
                "application/manifest+json",
                Path("app.webmanifest").read_bytes(),
            ),
            "/health": ("text/plain", b"ok"),
        }

    def __call__(self, env, respond):
        def reply(status, data, kind="application/json; charset=utf-8"):
            raw = (
                data
                if isinstance(data, bytes)
                else json.dumps(data, ensure_ascii=False).encode()
            )
            respond(
                status,
                [
                    ("Content-Type", kind),
                    ("Content-Length", str(len(raw))),
                    ("Cache-Control", "no-store"),
                    ("X-Content-Type-Options", "nosniff"),
                    ("X-Frame-Options", "DENY"),
                    ("Referrer-Policy", "no-referrer"),
                    (
                        "Content-Security-Policy",
                        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
                    ),
                ],
            )
            return [raw]

        path = env["PATH_INFO"]
        if env["REQUEST_METHOD"] == "GET" and path in self.assets:
            kind, data = self.assets[path]
            return reply("200 OK", data, kind)
        if (
            env["REQUEST_METHOD"] != "POST"
            or env.get("CONTENT_TYPE", "").split(";")[0] != "application/json"
            or env.get("HTTP_ORIGIN", self.origin) != self.origin
        ):
            return reply("403 Forbidden", dict(error="주소를 확인해 줘."))
        try:
            size = int(env.get("CONTENT_LENGTH") or 0)
            if not 0 < size <= 500000:
                raise ValueError("요청 크기 오류")
            d = json.loads(env["wsgi.input"].read(size))
            if not isinstance(d, dict):
                raise TypeError()
            if path == "/rotate" and not self.limiter.allow(
                ("rotate", env.get("HTTP_AUTHORIZATION"))
            ):
                return reply("429 Too Many Requests", dict(error="잠시 후 다시 시도해 줘."))
            if path in ("/join", "/login") and not self.limiter.allow(
                str(d.get("alias"))[:16]
            ):
                return reply(
                    "429 Too Many Requests", dict(error="잠시 후 다시 시도해 줘.")
                )
            ans = self.dispatch(path[1:], d, env.get("HTTP_AUTHORIZATION"))
            return reply("401 Unauthorized" if ans.get("login") else "200 OK", ans)
        except (ValueError, TypeError, KeyError, IndexError, OverflowError) as exc:
            return reply(
                "400 Bad Request",
                dict(
                    error=str(exc)
                    if type(exc) is ValueError
                    and str(exc)[:1].isalpha()
                    and not str(exc).isascii()
                    else "입력을 확인해 줘."
                ),
            )
        except Exception:
            logging.exception("Request failed")
            return reply(
                "500 Internal Server Error",
                dict(error="저장하지 못했어. 다시 시도해 줘."),
            )
