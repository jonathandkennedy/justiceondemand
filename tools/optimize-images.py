#!/usr/bin/env python3
"""Convert content images to web-optimized WebP (max 1200px wide, q80).

Reads assets/img/uploads/ originals, writes .webp next to a manifest that
maps original filename -> {webp, width, height}. Originals are then removed
from the repo copy (they remain on the WordPress media library).
"""
import json
import os
from PIL import Image

SRC = "assets/img/uploads"
MAX_W = 1200
manifest = {}
total_in = total_out = 0

for fname in sorted(os.listdir(SRC)):
    if fname.endswith((".webp", ".json")):
        continue
    path = os.path.join(SRC, fname)
    try:
        im = Image.open(path)
        im.load()
    except Exception as e:
        print("SKIP", fname, e)
        continue
    total_in += os.path.getsize(path)
    if im.mode in ("P", "RGBA"):
        im = im.convert("RGB")
    w, h = im.size
    if w > MAX_W:
        im = im.resize((MAX_W, round(h * MAX_W / w)), Image.LANCZOS)
    stem = os.path.splitext(fname)[0]
    out = os.path.join(SRC, stem + ".webp")
    im.save(out, "WEBP", quality=80, method=6)
    total_out += os.path.getsize(out)
    manifest[fname] = {"webp": stem + ".webp", "width": im.size[0], "height": im.size[1]}
    os.remove(path)

with open(os.path.join(SRC, "manifest.json"), "w") as f:
    json.dump(manifest, f, indent=1)
print(f"{len(manifest)} images: {total_in/1e6:.0f}MB -> {total_out/1e6:.1f}MB")
