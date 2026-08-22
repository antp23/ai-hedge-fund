#!/usr/bin/env python3
"""Package the Expo web export into ONE self-contained HTML file.

Used to publish the app as a zero-setup shareable demo (e.g. a Claude
artifact) where external hosts are blocked: hero images become embedded
JPEG thumbnails and bundled assets (icon font, nav icons) become data URIs.

Usage:
  npx expo export --platform web
  python3 scripts/build_single_file_demo.py out.html
"""
from __future__ import annotations

import base64
import io
import json
import mimetypes
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

APP = Path(__file__).parent.parent
DIST = APP / "dist"


def hero_data_uris() -> dict[str, str]:
    meals = json.loads((APP / "src" / "data" / "meals.json").read_text())
    urls = sorted({m["heroImage"] for m in meals if m["heroImage"]})
    cache = Path(tempfile.gettempdir()) / "in-demo-imgcache"
    cache.mkdir(exist_ok=True)
    out: dict[str, str] = {}
    for u in urls:
        key = base64.urlsafe_b64encode(u.encode()).decode().rstrip("=")[:100]
        path = cache / key
        if not path.exists() or path.stat().st_size == 0:
            subprocess.run(
                ["curl", "-sS", "-L", "--max-time", "30", "-o", str(path), u],
                check=True,
            )
        im = Image.open(path).convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        im = bg.convert("RGB")
        w = 480
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=66, optimize=True)
        out[u] = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
    return out


def main() -> None:
    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else APP / "demo.html"

    js_dir = DIST / "_expo" / "static" / "js" / "web"
    entries = sorted(js_dir.glob("entry-*.js"), key=lambda p: p.stat().st_mtime)
    bundle = entries[-1].read_text()

    for url, datauri in hero_data_uris().items():
        bundle = bundle.replace(url, datauri)

    for ref in sorted(set(re.findall(r'"(/assets/[^"]+)"', bundle))):
        path = DIST / ref.lstrip("/")
        if not path.exists():
            print(f"warning: missing asset {ref}")
            continue
        mime = mimetypes.guess_type(ref)[0] or "application/octet-stream"
        if ref.endswith(".ttf"):
            mime = "font/ttf"
        data = base64.b64encode(path.read_bytes()).decode()
        bundle = bundle.replace(f'"{ref}"', f'"data:{mime};base64,{data}"')

    raw = (DIST / "index.html").read_text()
    styles = re.findall(r"<style[^>]*>.*?</style>", raw, re.S)
    module_script = re.search(
        r'<script type="module">(.*?)</script>', raw, re.S
    ).group(1)
    body_inner = re.search(r"<body[^>]*>(.*)</body>", raw, re.S).group(1)
    body_inner = re.sub(r'<script src="/_expo[^"]*"[^>]*></script>', "", body_inner)

    parts = [
        "<title>Ideal Nutrition</title>",
        '<meta name="viewport" content="width=device-width, initial-scale=1, '
        'shrink-to-fit=no"/>',
        *styles,
        "<style>html,body{height:100%;margin:0;padding:0;background:#faf9f4}"
        "#root{display:flex;height:100%}</style>",
        # expo-router reads location.pathname for the initial route; the demo
        # may be served at an arbitrary path, so normalize before boot.
        "<script>try{history.replaceState(null,'','/')}catch(e){}</script>",
        body_inner,
        f'<script type="module">{module_script}</script>',
        "<script>",
        bundle,
        "</script>",
    ]
    out = "\n".join(parts)
    out_path.write_text(out)
    print(f"wrote {out_path} ({len(out) / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()
