"""Reproducible HTML bundle. The server and standalone demo share one renderer."""

import base64
import json
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def load_pool():
    bits = zlib.decompress(base64.b64decode((ROOT / "shapes.txt").read_text()))
    assert len(bits) == 49152
    return [
        [j for j in range(65536) if bits[8192 * i + j // 8] & (1 << (j % 8))]
        for i in range(6)
    ]


def bundle():
    web = ROOT / "web"
    parts = "catalog stories walk legacy shapes anatomy lineage references questionnaire account sample village studio orbit bootstrap".split()
    js = "\n".join((web / (name + ".js")).read_text(encoding="utf8") for name in parts)
    js = js.replace("__SHAPES__", json.dumps(load_pool(), separators=(",", ":")))
    return (
        (web / "index.html")
        .read_text(encoding="utf8")
        .replace("/*bundle*/", js)
        .encode()
    )


if __name__ == "__main__":
    (ROOT / "Orbit.html").write_bytes(bundle())
