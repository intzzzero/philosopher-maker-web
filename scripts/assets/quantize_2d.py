#!/usr/bin/env python3
"""Snap 2D art onto HOPPER_40 so every pixel in the diorama, dialogue faces, endings and portraits shares one light.

Ported from ihateovertime/scripts/assets/quantize_2d.py; adds --fit (cover-crop + box downsample) so painterly
sources can be *converted* into pixel art, and --clean (mode filter) to merge speckles into flat Hopper-like planes.

    # PixelLab output generated at target size (or an integer multiple):
    python3 scripts/assets/quantize_2d.py assets-raw/cand/scene_study__a.png --out public/pixel/scenes --size 320x200
    # Convert an existing painted illustration into a 320x240 pixel ending:
    python3 scripts/assets/quantize_2d.py public/endings/ending_garden.jpg --out public/pixel/endings --fit 320x240 --clean 3
    # Report only:
    python3 scripts/assets/quantize_2d.py public/pixel/endings/*.png --check

Every opaque pixel moves to its nearest palette colour (CIE Lab, ΔE76); alpha becomes 0 or 255.
A worst ΔE above ~25 (for --size inputs) means the palette lacks a colour the source needs: fix the prompt.
Register shipped results in scripts/asset_manifest.json; `node scripts/lint-assets.mjs` re-checks them.
"""

from __future__ import annotations

import argparse
import pathlib
import sys
from collections import Counter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from hopper_palette import Palette, srgb_to_lab  # noqa: E402

try:
    from PIL import Image, ImageEnhance, ImageFilter
except ImportError:  # pragma: no cover
    sys.exit("Pillow is required: python3 -m pip install Pillow")

WARN_DELTA_E = 25.0


def fit_cover(image: Image.Image, size, sharpen: bool = True) -> Image.Image:
    """Cover-crop to the target aspect, unsharp-mask, then Lanczos-downsample.

    Lanczos keeps edges (window bars, dock planks, hair) that a box average smears into mush; the
    unsharp pass before it restores the contrast a painterly source loses when reduced 3-4x.
    """
    tw, th = size
    w, h = image.size
    scale = max(tw / w, th / h)
    cw, ch = round(tw / scale), round(th / scale)
    left, top = (w - cw) // 2, (h - ch) // 2
    image = image.crop((left, top, left + cw, top + ch))
    if sharpen:
        image = image.filter(ImageFilter.UnsharpMask(radius=2, percent=120, threshold=2))
    return image.resize(size, Image.LANCZOS)


def quantize(image: Image.Image, palette: Palette, alpha_threshold: int, max_colors, clean: int):
    image = image.convert("RGBA")
    cache = {}
    counts = Counter()
    total_de = worst_de = 0.0
    opaque = 0
    out = []
    for r, g, b, a in image.getdata():
        if a < alpha_threshold:
            out.append(None)
            continue
        key = (r, g, b)
        if key not in cache:
            cache[key] = palette.nearest(srgb_to_lab((r / 255.0, g / 255.0, b / 255.0)))
        color, de = cache[key]
        counts[color.index] += 1
        total_de += de
        worst_de = max(worst_de, de)
        opaque += 1
        out.append(color.index)

    by_index = palette.by_index()
    if max_colors and len(counts) > max_colors:
        from hopper_palette import delta_e76

        kept = [i for i, _ in counts.most_common(max_colors)]
        fold = {i: min(kept, key=lambda k: delta_e76(by_index[i].lab, by_index[k].lab)) for i in counts if i not in kept}
        out = [fold.get(i, i) if i is not None else None for i in out]

    if clean and clean > 1:
        # Mode filter on the *index* map (an L image), so it only ever picks palette entries already present.
        index_map = Image.new("L", image.size)
        index_map.putdata([255 if i is None else i for i in out])
        filtered = list(index_map.filter(ImageFilter.ModeFilter(clean)).getdata())
        out = [None if i is None else (f if f != 255 else i) for i, f in zip(out, filtered)]

    result = Image.new("RGBA", image.size)
    result.putdata([(0, 0, 0, 0) if i is None else by_index[i].rgb8 + (255,) for i in out])

    final_counts = Counter(px[:3] for px in result.getdata() if px[3] == 255)
    stats = {
        "colors": len(final_counts),
        "meanDeltaE": round(total_de / opaque, 2) if opaque else 0.0,
        "worstDeltaE": round(worst_de, 2),
    }
    return result, stats


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--out", help="Output directory (file stems are kept, always .png)")
    ap.add_argument("--size", help="Nearest-neighbour resize to WxH (source must be an integer multiple)")
    ap.add_argument("--fit", help="Cover-crop + box downsample to WxH (for converting painted sources)")
    ap.add_argument("--contrast", type=float, default=1.0, help="Contrast push before snapping (e.g. 1.15)")
    ap.add_argument("--saturation", type=float, default=1.0, help="Saturation push before snapping")
    ap.add_argument("--max-colors", type=int, default=None)
    ap.add_argument("--clean", type=int, default=0, help="Mode-filter size (3 or 5) to merge speckles into planes")
    ap.add_argument("--alpha-threshold", type=int, default=128)
    ap.add_argument("--check", action="store_true", help="Report only")
    args = ap.parse_args()
    if not args.check and not args.out:
        ap.error("--out is required unless --check")
    if args.size and args.fit:
        ap.error("use either --size or --fit")

    palette = Palette.load()
    parse = lambda v: tuple(int(x) for x in v.lower().split("x"))  # noqa: E731
    size = parse(args.size) if args.size else None
    fit = parse(args.fit) if args.fit else None
    warned = False
    for src in map(pathlib.Path, args.inputs):
        image = Image.open(src).convert("RGBA")
        if size and image.size != size:
            if image.size[0] % size[0] or image.size[1] % size[1]:
                print(f"WARNING {src.name}: {image.size} is not an integer multiple of {size}", file=sys.stderr)
                warned = True
            image = image.resize(size, Image.NEAREST)
        if fit:
            image = fit_cover(image, fit)
        if args.contrast != 1.0 or args.saturation != 1.0:
            alpha = image.getchannel("A")
            rgb = image.convert("RGB")
            rgb = ImageEnhance.Contrast(rgb).enhance(args.contrast)
            rgb = ImageEnhance.Color(rgb).enhance(args.saturation)
            image = rgb.convert("RGBA")
            image.putalpha(alpha)
        result, stats = quantize(image, palette, args.alpha_threshold, args.max_colors, args.clean)
        print(f"[quantize_2d] {src.name}: {result.size[0]}x{result.size[1]}, {stats['colors']} colours, "
              f"mean ΔE {stats['meanDeltaE']}, worst ΔE {stats['worstDeltaE']}")
        if size and stats["worstDeltaE"] > WARN_DELTA_E:
            print(f"WARNING {src.name}: worst ΔE {stats['worstDeltaE']} > {WARN_DELTA_E}", file=sys.stderr)
            warned = True
        if not args.check:
            out_dir = pathlib.Path(args.out)
            out_dir.mkdir(parents=True, exist_ok=True)
            result.save(out_dir / (src.stem + ".png"), optimize=True)
    return 2 if (warned and args.check) else 0


if __name__ == "__main__":
    raise SystemExit(main())
