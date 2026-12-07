#!/usr/bin/env python3
"""Ship a Pixelcore still (art/pixelcore/<name>/out/still.png) as a HOPPER_40 plate and register it in the manifest.

    python3 scripts/assets/import_pixelcore.py meadow            # → public/pixel/scenes/scene_meadow.png
    python3 scripts/assets/import_pixelcore.py meadow --kind endings --out ending_garden

The still is captured at the plate's own size (one art px = one px), so this is a 1:1 palette snap: every colour the
engine's palette made moves to its nearest HOPPER_40 entry (CIE Lab ΔE76), alpha stays binary.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from hopper_palette import Palette  # noqa: E402
from quantize_2d import quantize  # noqa: E402
from PIL import Image  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "scripts" / "asset_manifest.json"
SIZES = {"scenes": (480, 288), "endings": (480, 360)}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("name", help="the project folder under art/pixelcore/")
    ap.add_argument("--kind", default="scenes", choices=sorted(SIZES))
    ap.add_argument("--out", help="output stem (default scene_<name>)")
    args = ap.parse_args()
    src = ROOT / "art" / "pixelcore" / args.name / "out" / "still.png"
    image = Image.open(src).convert("RGBA")
    if image.size != SIZES[args.kind]:
        sys.exit(f"{src}: {image.size} but {args.kind} plates are {SIZES[args.kind]}; capture at the plate's own size")
    result, stats = quantize(image, Palette.load(), 128, None, 0)
    stem = args.out or f"scene_{args.name}"
    rel = f"public/pixel/{args.kind}/{stem}.png"
    result.save(ROOT / rel, optimize=True)
    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {"assets": []}
    entry = {"path": rel, "size": list(result.size), "source": "pixelcore", "project": f"art/pixelcore/{args.name}",
             "palette": "HOPPER_40", "palette_locked": True, "meanDeltaE": stats["meanDeltaE"]}
    manifest["assets"] = sorted([e for e in manifest["assets"] if e["path"] != rel] + [entry], key=lambda e: e["path"])
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print(f"[pixelcore] {rel}: {stats['colors']} colours, mean ΔE {stats['meanDeltaE']}, worst ΔE {stats['worstDeltaE']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
