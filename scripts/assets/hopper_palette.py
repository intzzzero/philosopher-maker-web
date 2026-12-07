#!/usr/bin/env python3
"""HOPPER_40 — the single master palette for every in-diorama pixel (scenes, sprites, faces, endings, portraits).

Adapted from ihateovertime's ot_palette.py. Pure standard library + optional Pillow for the swatch PNG.

    python3 scripts/assets/hopper_palette.py            # writes src/assets/palette/hopper_40.{json,png}

Design notes (style described, never copied): flat planes of warm ochre and cream wall light, long diagonal
sun bands, slate-teal and deep green-navy shadows instead of grey, a few brick / wine accents, lamp-yellow for
night windows. No pure black: the darkest ink is a warm blue-black. Colours compare in CIE Lab (D65), ΔE76.
"""

from __future__ import annotations

import json
import pathlib
from typing import Dict, List, Optional, Sequence, Tuple

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
PALETTE_DIR = REPO_ROOT / "src" / "assets" / "palette"
PALETTE_JSON = PALETTE_DIR / "hopper_40.json"

# (group, name, hex)
HOPPER_40: List[Tuple[str, str, str]] = [
    # ink & night
    ("ink", "ink_blue_black", "#1B1E23"),
    ("ink", "deep_slate", "#262D33"),
    ("ink", "night_green_shadow", "#2E3A3A"),
    ("ink", "night_navy", "#1F2A3A"),
    ("ink", "night_blue", "#2B3B52"),
    ("ink", "dusk_blue", "#3E5670"),
    ("ink", "slate", "#46525A"),
    # sky
    ("sky", "sky_steel", "#6F8FA6"),
    ("sky", "sky_pale", "#9DB7C4"),
    ("sky", "sky_haze", "#C9D6D3"),
    # wall light
    ("light", "sunlit_cream", "#F1E3C2"),
    ("light", "ochre_light", "#E5CC97"),
    ("light", "ochre", "#D9B26F"),
    ("light", "deep_ochre", "#B98A4A"),
    ("light", "umber", "#8C6A3C"),
    # greens & teal
    ("green", "deep_green", "#2F4A3A"),
    ("green", "sage_dark", "#46624A"),
    ("green", "sage", "#6E8B5E"),
    ("green", "sage_light", "#9CAF7E"),
    ("green", "pale_grass", "#C5C99A"),
    ("green", "teal", "#3C6B6B"),
    ("green", "teal_light", "#5C8F8A"),
    # brick & wine accents
    ("accent", "dark_brick", "#6B2E26"),
    ("accent", "brick", "#9A4234"),
    ("accent", "terracotta", "#C2633F"),
    ("accent", "salmon", "#D98A5E"),
    ("accent", "wine", "#8E3B46"),
    # wood
    ("wood", "dark_wood", "#4A3226"),
    ("wood", "wood", "#6E4B33"),
    ("wood", "light_wood", "#93694A"),
    # skin & hair
    ("figure", "skin_light", "#F2C9A0"),
    ("figure", "skin_mid", "#D9A27A"),
    ("figure", "skin_shadow", "#A8714F"),
    ("figure", "hair_dark", "#3A2A22"),
    ("figure", "hair_chestnut", "#7A4E2E"),
    # cloth
    ("cloth", "cloth_blue", "#3D4F6B"),
    ("cloth", "cloth_blue_light", "#6C7FA0"),
    ("cloth", "shirt_white", "#E9E4D8"),
    # lamp
    ("lamp", "lamp_glow", "#FFE9A8"),
    ("lamp", "lamp_mid", "#F7C766"),
]

RGB = Tuple[float, float, float]


def hex_to_srgb(hex_color: str) -> RGB:
    h = hex_color.lstrip("#")
    return int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0


def _lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def srgb_to_lab(srgb: Sequence[float]) -> RGB:
    r, g, b = (_lin(min(max(x, 0.0), 1.0)) for x in srgb[:3])
    x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047
    y = (0.2126729 * r + 0.7151522 * g + 0.0721750 * b) / 1.00000
    z = (0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883

    def f(t: float) -> float:
        return t ** (1.0 / 3.0) if t > 216.0 / 24389.0 else (24389.0 / 27.0 * t + 16.0) / 116.0

    fx, fy, fz = f(x), f(y), f(z)
    return 116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)


def delta_e76(a: Sequence[float], b: Sequence[float]) -> float:
    return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) ** 0.5


class PaletteColor:
    __slots__ = ("index", "group", "name", "hex", "rgb8", "lab")

    def __init__(self, index: int, group: str, name: str, hex_color: str) -> None:
        self.index = index
        self.group = group
        self.name = name
        self.hex = hex_color.upper()
        self.rgb8 = tuple(int(self.hex[k:k + 2], 16) for k in (1, 3, 5))
        self.lab = srgb_to_lab(hex_to_srgb(hex_color))


class Palette:
    def __init__(self, colors: List[PaletteColor]) -> None:
        self.colors = colors

    @classmethod
    def load(cls, path: Optional[pathlib.Path] = None) -> "Palette":
        p = path or PALETTE_JSON
        if p.exists():
            data = json.loads(p.read_text(encoding="utf-8"))
            return cls([PaletteColor(c["index"], c["group"], c["name"], c["hex"]) for c in data["colors"]])
        return cls([PaletteColor(i, g, n, h) for i, (g, n, h) in enumerate(HOPPER_40)])

    def nearest(self, lab: Sequence[float]) -> Tuple[PaletteColor, float]:
        best = min(self.colors, key=lambda c: delta_e76(lab, c.lab))
        return best, delta_e76(lab, best.lab)

    def by_index(self) -> Dict[int, PaletteColor]:
        return {c.index: c for c in self.colors}


def write_palette() -> None:
    PALETTE_DIR.mkdir(parents=True, exist_ok=True)
    colors = [{"index": i, "group": g, "name": n, "hex": h.upper()} for i, (g, n, h) in enumerate(HOPPER_40)]
    PALETTE_JSON.write_text(json.dumps({"name": "HOPPER_40", "colors": colors}, indent=2) + "\n", encoding="utf-8")
    try:
        from PIL import Image
    except ImportError:
        print("Pillow missing: skipped swatch PNG")
        return
    # 1px-per-colour strip: also usable as PixelLab `color_image` (forced palette input).
    strip = Image.new("RGB", (len(HOPPER_40), 1))
    strip.putdata([PaletteColor(0, "", "", h).rgb8 for _, _, h in HOPPER_40])
    strip.save(PALETTE_DIR / "hopper_40.png")
    print(f"wrote {PALETTE_JSON.relative_to(REPO_ROOT)} and hopper_40.png ({len(HOPPER_40)} colours)")


if __name__ == "__main__":
    write_palette()
