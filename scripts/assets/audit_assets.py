#!/usr/bin/env python3
"""Asset gate: every PNG under public/pixel/ is listed in scripts/asset_manifest.json, has the listed size,
uses HOPPER_40 colours only, and has binary alpha. Also reports which PixelLab batch items still run on a
legacy conversion (or are missing), so the pending art is always visible.

    python3 scripts/assets/audit_assets.py
"""

from __future__ import annotations

import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from hopper_palette import Palette  # noqa: E402

from PIL import Image  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]


def main() -> int:
    palette = {c.rgb8 for c in Palette.load().colors}
    manifest = json.loads((ROOT / "scripts/asset_manifest.json").read_text())
    entries = {e["path"]: e for e in manifest["assets"]}
    errors: list[str] = []

    shipped = sorted(str(p.relative_to(ROOT)) for p in (ROOT / "public/pixel").rglob("*.png"))
    for rel in shipped:
        entry = entries.get(rel)
        if not entry:
            errors.append(f"{rel}: not in asset_manifest.json")
            continue
        image = Image.open(ROOT / rel).convert("RGBA")
        if list(image.size) != list(entry["size"]):
            errors.append(f"{rel}: size {image.size} != manifest {entry['size']}")
        off_palette = set()
        soft_alpha = 0
        for r, g, b, a in image.getdata():
            if a not in (0, 255):
                soft_alpha += 1
            elif a == 255 and (r, g, b) not in palette:
                off_palette.add((r, g, b))
        if off_palette:
            errors.append(f"{rel}: {len(off_palette)} colours outside HOPPER_40")
        if soft_alpha:
            errors.append(f"{rel}: {soft_alpha} semi-transparent pixels")
    for rel in entries:
        if not (ROOT / rel).exists():
            errors.append(f"{rel}: listed in manifest but missing")

    batch = json.loads((ROOT / "scripts/assets/hopper_batch.json").read_text())
    pending = {}
    for item in batch["items"]:
        source = entries.get(item["out"], {}).get("source")
        if source not in ("pixellab", "pixelcore"):
            pending.setdefault(item["category"], []).append(f"{item['name']}({source or 'missing'})")

    print(f"audit_assets: {len(shipped)} shipped PNGs checked against HOPPER_40")
    for cat, names in pending.items():
        print(f"  pending redraw (Pixelcore/PixelLab) {cat}: {len(names)} — {', '.join(names[:6])}{' …' if len(names) > 6 else ''}")
    if errors:
        print(f"FAILED with {len(errors)} error(s):", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
