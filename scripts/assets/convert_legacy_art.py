#!/usr/bin/env python3
"""Interim step: convert the existing painted JPGs into HOPPER_40 pixel art so the game is pixel-first today.

    python3 scripts/assets/convert_legacy_art.py

Writes public/pixel/{scenes,faces,endings}/*.png and records each file in scripts/asset_manifest.json with
source "legacy-conversion". PixelLab redraws (scripts/generate-pixellab-hopper.mjs) replace these one by one;
their manifest entries then switch to source "pixellab".
"""

from __future__ import annotations

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from hopper_palette import Palette  # noqa: E402
from quantize_2d import fit_cover, quantize  # noqa: E402

from PIL import Image, ImageEnhance  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "public"
LEGACY_SRC = ROOT / "assets-raw" / "legacy"
MANIFEST = ROOT / "scripts" / "asset_manifest.json"

FINAL_SOURCES = {"pixellab", "pixelcore"}  # redraws the legacy conversion never overwrites
SCENE_SIZE = (480, 288)
ENDING_SIZE = (480, 360)
FACE_SIZE = (160, 160)


def push(image: Image.Image, contrast: float = 1.12, saturation: float = 0.92) -> Image.Image:
    rgb = image.convert("RGB")
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    rgb = ImageEnhance.Color(rgb).enhance(saturation)
    return rgb.convert("RGBA")


def convert_one(src: pathlib.Path, dst: pathlib.Path, size, palette: Palette, crop=None, clean: int = 0) -> dict:
    image = Image.open(src).convert("RGBA")
    if crop:
        w, h = image.size
        image = image.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    image = push(fit_cover(image, size))
    result, stats = quantize(image, palette, 128, None, clean)
    dst.parent.mkdir(parents=True, exist_ok=True)
    result.save(dst, optimize=True)
    print(f"{dst.relative_to(ROOT)}: {stats['colors']} colours, mean ΔE {stats['meanDeltaE']}")
    return {
        "path": str(dst.relative_to(ROOT)),
        "size": list(size),
        "source": "legacy-conversion",
        "from": str(src.relative_to(ROOT)),
        "palette": "HOPPER_40",
        "palette_locked": True,
    }


def main() -> None:
    palette = Palette.load()
    existing = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {"assets": []}
    by_path = {e["path"]: e for e in existing.get("assets", [])}
    redrawn = {p for p, e in by_path.items() if e.get("source") in FINAL_SOURCES}
    entries = []

    def convert(src, dst, size, palette, crop=None, clean=0):  # noqa: F811 - skip PixelLab redraws
        if str(dst.relative_to(ROOT)) in redrawn:
            print(f"{dst.relative_to(ROOT)}: kept {by_path[str(dst.relative_to(ROOT))]['source']} redraw")
            return by_path[str(dst.relative_to(ROOT))]
        return convert_one(src, dst, size, palette, crop, clean)

    for src in sorted((LEGACY_SRC / "scenes").glob("scene_*.jpg")):
        entries.append(convert(src, PUBLIC / "pixel" / "scenes" / f"{src.stem}.png", SCENE_SIZE, palette))
    for src in sorted((LEGACY_SRC / "endings").glob("ending_*.jpg")):
        entries.append(convert(src, PUBLIC / "pixel" / "endings" / f"{src.stem}.png", ENDING_SIZE, palette))
    # Faces: crop the head-and-shoulders square, then snap. Expressions beyond neutral come from PixelLab.
    for i in range(4):
        src = LEGACY_SRC / "portraits" / f"portrait_stage_{i}.jpg"
        if not src.exists():
            continue
        dst = PUBLIC / "pixel" / "faces" / f"child_{i}_neutral.png"
        entries.append(convert(src, dst, FACE_SIZE, palette, crop=(0.08, 0.0, 0.92, 0.84), clean=0))

    for e in entries:
        by_path[e["path"]] = e
    MANIFEST.write_text(json.dumps({"assets": sorted(by_path.values(), key=lambda e: e["path"])}, indent=2,
                                   ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
