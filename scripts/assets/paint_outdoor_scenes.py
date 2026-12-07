#!/usr/bin/env python3
"""Paint the meadow and forest source plates (1280×768) that had only flat placeholder shapes.

These are interim painterly sources in the same warm late-afternoon light as the other legacy scenes,
so after `convert_legacy_art.py` snaps them onto HOPPER_40 they share one pixel density and mood.
Hopper-like choices: one lone tree, broad flat fields, long hard-edged cloud and tree shadows, warm
light raking in from the left. Deterministic (fixed seeds). PixelLab redraws replace them later.

    python3 scripts/assets/paint_outdoor_scenes.py   # writes public/scenes/scene_{meadow,forest}.jpg
"""

from __future__ import annotations

import pathlib

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1280, 768


def hexc(h: str) -> np.ndarray:
    h = h.lstrip("#")
    return np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)])


# HOPPER_40 anchors (the converter snaps everything anyway; painting near them keeps ΔE low)
C = {k: hexc(v) for k, v in {
    "sky_steel": "#6F8FA6", "sky_pale": "#9DB7C4", "sky_haze": "#C9D6D3", "cream": "#F1E3C2",
    "ochre_light": "#E5CC97", "ochre": "#D9B26F", "deep_ochre": "#B98A4A", "umber": "#8C6A3C",
    "deep_green": "#2F4A3A", "sage_dark": "#46624A", "sage": "#6E8B5E", "sage_light": "#9CAF7E",
    "pale_grass": "#C5C99A", "teal": "#3C6B6B", "teal_light": "#5C8F8A", "night_green": "#2E3A3A",
    "dark_wood": "#4A3226", "wood": "#6E4B33", "light_wood": "#93694A", "salmon": "#D98A5E",
    "terracotta": "#C2633F", "shirt_white": "#E9E4D8", "lamp_glow": "#FFE9A8", "slate": "#46525A",
}.items()}


def noise(h: int, w: int, cell: float, seed: int, octaves: int = 4, stretch=(1.0, 1.0)) -> np.ndarray:
    """Fractal value noise in 0..1 (bicubic-upsampled random grids)."""
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w))
    amp, total = 1.0, 0.0
    for o in range(octaves):
        c = cell / (2**o)
        gh = max(2, int(h / (c * stretch[0])) + 2)
        gw = max(2, int(w / (c * stretch[1])) + 2)
        grid = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8))
        out += amp * np.asarray(grid.resize((w, h), Image.BICUBIC), dtype=float) / 255
        total += amp
        amp *= 0.5
    out /= total
    return (out - out.min()) / (out.max() - out.min() + 1e-9)


def ridge(w: int, base: float, amp: float, cell: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    pts = rng.random(int(w / cell) + 3)
    line = np.asarray(Image.fromarray((pts * 255).astype(np.uint8)[None, :]).resize((w, 1), Image.BICUBIC), float)[0]
    return base + (line / 255 - 0.5) * 2 * amp


def mix(a, b, t):
    t = np.clip(np.asarray(t, dtype=float), 0, 1)
    t = t[..., None] if t.ndim else t
    return a * (1 - t) + b * t


def put(img, mask, color):
    m = np.clip(np.asarray(mask, dtype=float), 0, 1)[..., None]
    img[:] = img * (1 - m) + np.asarray(color, dtype=float) * m


def golden(img, amount: float = 0.24):
    """Late-afternoon grade shared with the legacy plates: warm the mids, keep shadows green-teal."""
    lum = img.mean(axis=2, keepdims=True)
    warmed = img * np.array([1.06, 1.0, 0.86]) + np.array([0.03, 0.02, -0.01])
    return mix(img, warmed, np.clip(lum[..., 0] * 1.4, 0, 1) * amount / 0.24)


def yy_xx():
    return np.mgrid[0:H, 0:W].astype(float)


def blob_tree(img, cx, cy, r, seed, light_dir=(-0.7, -0.6), shadow=C["deep_green"], mid=C["sage"], lit=C["pale_grass"]):
    """A canopy as a cluster of noisy lobes, lit from the upper left with hard-ish terminator bands."""
    yy, xx = yy_xx()
    rng = np.random.default_rng(seed)
    n = noise(H, W, r * 0.35, seed + 1, 3)
    lobes = [(cx, cy, r)] + [
        (cx + rng.uniform(-0.75, 0.75) * r, cy + rng.uniform(-0.55, 0.45) * r, r * rng.uniform(0.45, 0.7)) for _ in range(9)
    ]
    canopy = np.zeros((H, W))
    shade = np.full((H, W), -1.0)
    for lx, ly, lr in lobes:
        d = np.sqrt((xx - lx) ** 2 + (yy - ly) ** 2) / lr
        inside = d < 0.85 + (n - 0.5) * 0.55
        canopy = np.maximum(canopy, inside)
        # per-lobe lighting: dot of the surface normal guess with the light direction
        nx, ny = (xx - lx) / lr, (yy - ly) / lr
        lam = -(nx * light_dir[0] + ny * light_dir[1])
        shade = np.where(inside, np.maximum(shade, lam), shade)
    tex = noise(H, W, max(4, r * 0.08), seed + 2, 2)
    s = shade + (tex - 0.5) * 0.5
    col = np.where((s > 0.35)[..., None], lit, np.where((s > -0.15)[..., None], mid, shadow))
    col = np.where(((s > 0.05) & (s <= 0.35) & (tex > 0.62))[..., None], C["sage_light"], col)
    put(img, canopy.astype(float), 0)  # clear underneath
    img += col * canopy[..., None]
    return canopy


def paint_meadow() -> Image.Image:
    yy, xx = yy_xx()
    img = np.zeros((H, W, 3))
    horizon = 0.50 * H
    # sky: steel-blue zenith → warm cream haze at the horizon
    t = np.clip(yy / horizon, 0, 1) ** 1.3
    img[:] = mix(mix(C["sky_pale"], C["sky_haze"], t), C["cream"], np.clip((t - 0.7) / 0.3, 0, 1) * 0.8)
    # clouds: long flat strata, cream tops, slate-blue bellies
    cn = noise(H, W, 220, 11, 5, stretch=(0.35, 1.6))
    band = np.exp(-(((yy / H) - 0.2) / 0.11) ** 2) + 0.6 * np.exp(-(((yy / H) - 0.34) / 0.05) ** 2)
    dens = np.clip((cn * band - 0.36) / 0.22, 0, 1) * (yy < horizon)
    under = np.clip((np.roll(cn * band, -26, axis=0) - cn * band) * 6, 0, 1)
    ccol = mix(C["cream"], mix(C["sky_haze"], C["sky_pale"], 0.5), under)
    img[:] = mix(img, ccol, dens)

    # far hills, blue-hazed, with a soft tree line
    far = ridge(W, horizon - 22, 24, 180, 3)
    tl = far - 8 - noise(1, W, 10, 4, 3)[0] * 18 * (noise(1, W, 140, 5, 2)[0] > 0.45)
    put(img, yy > tl[None, :], mix(C["teal_light"], C["sky_haze"], 0.45))
    put(img, yy > far[None, :], mix(C["sage"], C["sky_haze"], 0.4))
    # mid hill sweeping up to the right, where the lone tree stands
    crest = horizon + 40 - 120 * np.exp(-((xx[0] - 0.36 * W) / (0.3 * W)) ** 2) + ridge(W, 0, 6, 120, 7)
    field = yy > crest[None, :]
    gn = noise(H, W, 90, 21, 5)
    blades = noise(H, W, 3, 22, 2, stretch=(4.0, 0.6))
    depth = np.clip((yy - horizon) / (H - horizon), 0, 1)
    base = mix(C["sage_light"], C["sage"], depth * 0.9 + (gn - 0.5) * 0.4)
    base = mix(base, C["pale_grass"], np.clip((gn - 0.55) * 2.2, 0, 1) * (1 - depth))
    base = mix(base, C["sage_dark"], (blades > 0.62) * (0.25 + depth * 0.6))
    base = mix(base, C["ochre_light"], (blades < 0.22) * (0.5 - depth * 0.3))
    put(img, field, base)
    # long hard-edged cloud shadows drifting over the field (Hopper's flat shadow planes)
    sh = noise(H, W, 260, 31, 2, stretch=(0.5, 1.8)) > 0.6
    put(img, field & sh, mix(C["sage_dark"], C["teal"], 0.3) * 0.4 + base * 0.6)

    # dirt path from the lower left up to the tree
    u = np.clip((yy - crest[int(0.4 * W)]) / (H - crest[int(0.4 * W)]), 0, 1)
    centre = 0.4 * W + u**1.4 * 0.3 * W + np.sin(u * 5.5) * 30 * u
    half = 4 + u**1.6 * 120
    edge = noise(H, W, 14, 41, 2) * 14 * u
    path = field & (np.abs(xx - centre) < half + edge - 4) & (yy > crest[None, :] + 6)
    pn = noise(H, W, 6, 42, 2, stretch=(0.5, 2.0))
    pcol = mix(C["ochre_light"], C["deep_ochre"], np.clip(np.abs(xx - centre) / (half + 1), 0, 1) * 0.7 + (pn - 0.5) * 0.5)
    put(img, path, pcol)
    rut = path & (np.abs(np.abs(xx - centre) - half * 0.38) < 1 + u * 4) & (pn > 0.4)
    put(img, rut, C["umber"])

    # lone tree on the crest, left of centre so the talk/command windows never cover it
    tx, ty = 0.36 * W, crest[int(0.36 * W)] + 4
    shadow = ((xx - (tx + 170)) / 210) ** 2 + ((yy - (ty + 26)) / 20) ** 2 < 1
    put(img, shadow & field, mix(C["sage_dark"], C["deep_green"], 0.4))
    trunk = (np.abs(xx - tx - (ty - yy) * 0.05) < 11 + (yy - (ty - 120)) * 0.06) & (yy > ty - 130) & (yy < ty + 4)
    put(img, trunk, C["dark_wood"])
    put(img, trunk & (xx < tx - 2 + (ty - yy) * 0.05), C["wood"])
    put(img, trunk & (xx < tx - 6 + (ty - yy) * 0.05), C["light_wood"])
    for bx, by, ex, ey in [(tx, ty - 95, tx - 70, ty - 150), (tx, ty - 105, tx + 80, ty - 160), (tx, ty - 120, tx + 10, ty - 190)]:
        for k in np.linspace(0, 1, 60):
            px, py = bx + (ex - bx) * k, by + (ey - by) * k
            put(img, (xx - px) ** 2 + (yy - py) ** 2 < (6 - 4 * k) ** 2, C["dark_wood"])
    blob_tree(img, tx, ty - 165, 138, 51)

    # a fence line and a few posts along the path
    for i, px in enumerate(np.linspace(0.02 * W, 0.24 * W, 7)):
        base_y = crest[int(px)] + 70 + i * 34
        hgt = 26 + i * 7
        put(img, (np.abs(xx - px) < 2 + i * 0.6) & (yy > base_y - hgt) & (yy < base_y), C["wood"])
        put(img, (np.abs(xx - px + 1) < 1 + i * 0.3) & (yy > base_y - hgt) & (yy < base_y), C["light_wood"])
    rail = np.interp(xx[0], np.linspace(0.02 * W, 0.24 * W, 7), [crest[int(p)] + 70 + i * 34 - (26 + i * 7) * 0.7 for i, p in enumerate(np.linspace(0.02 * W, 0.24 * W, 7))])
    put(img, (np.abs(yy - rail[None, :]) < 2) & (xx > 0.02 * W) & (xx < 0.24 * W), C["wood"])

    # foreground wildflowers and tall grass tufts
    rng = np.random.default_rng(61)
    for _ in range(420):
        fx, fy = rng.uniform(0, W), rng.uniform(H * 0.72, H)
        if abs(fx - np.interp(fy, yy[:, 0], centre[:, 0])) < np.interp(fy, yy[:, 0], half[:, 0]) + 10:
            continue
        r = 1.5 + (fy - H * 0.72) / (H * 0.28) * 3
        col = [C["cream"], C["salmon"], C["ochre"], C["shirt_white"]][rng.integers(4)]
        put(img, (xx - fx) ** 2 + (yy - fy) ** 2 < r * r, col)
    fg = (yy > H - 60 - noise(1, W, 8, 71, 3)[0] * 80)
    put(img, fg & (blades > 0.45), C["sage_dark"])
    put(img, fg & (blades > 0.7), C["deep_green"])
    # warm low sun from the left: a broad light band across the field
    warm = np.clip(1 - xx / W, 0, 1) ** 2 * 0.22
    img[:] = mix(img, C["lamp_glow"], warm * (yy > horizon - 60))
    ground = (yy > horizon - 60)[..., None]
    img[:] = np.where(ground, golden(img), img)
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))


def paint_forest() -> Image.Image:
    yy, xx = yy_xx()
    img = np.zeros((H, W, 3))
    # deep background: sun-hazed green-gold glow behind the trunks
    glow = np.exp(-(((xx - 0.42 * W) / (0.45 * W)) ** 2 + ((yy - 0.42 * H) / (0.42 * H)) ** 2))
    img[:] = mix(mix(C["teal"], C["sage"], 0.5), C["ochre_light"], glow * 0.85)
    leaf = noise(H, W, 40, 5, 5)
    put(img, (leaf > 0.55) & (yy < 0.62 * H), mix(C["sage"], C["pale_grass"], glow))
    put(img, (leaf < 0.35) & (yy < 0.55 * H), mix(C["teal"], C["sage_dark"], 0.5))

    ground_y = 0.6 * H
    gn = noise(H, W, 60, 7, 5)
    ground = yy > ground_y + (noise(1, W, 60, 8, 2)[0] - 0.5) * 20
    put(img, ground, mix(C["sage"], C["sage_dark"], np.clip((yy - ground_y) / (H - ground_y), 0, 1) * 0.8 + (gn - 0.5) * 0.4))

    # three depth ranks of trunks: far (hazed), mid, near (dark, with a lit left edge)
    rng = np.random.default_rng(13)
    for rank, (count, wmin, wmax, far_mix, col, lit) in enumerate([
        (22, 6, 12, 0.55, mix(C["sage"], C["ochre_light"], 0.4), C["ochre_light"]),
        (12, 16, 28, 0.25, C["wood"], C["ochre"]),
        (6, 40, 70, 0.0, C["dark_wood"], C["deep_ochre"]),
    ]):
        for _ in range(count):
            x0 = rng.uniform(-40, W + 40)
            if rank == 2 and 0.3 * W < x0 < 0.62 * W:
                continue  # keep the path open
            tw = rng.uniform(wmin, wmax)
            foot = ground_y + 10 + rank * 40 + rng.uniform(0, 30)
            lean = rng.uniform(-0.03, 0.03)
            cx = x0 + (foot - yy) * lean
            bark = noise(H, W, 5, int(x0) + rank, 2, stretch=(6.0, 0.6))
            trunk = (np.abs(xx - cx) < tw / 2) & (yy < foot)
            tcol = mix(col, C["sky_haze"], far_mix)
            put(img, trunk, mix(tcol, C["night_green"], (bark > 0.65) * 0.35))
            put(img, trunk & (xx < cx - tw / 2 + tw * 0.28), mix(lit, C["sky_haze"], far_mix))
            if rank == 2:
                put(img, trunk & (xx > cx + tw * 0.25), C["night_green"])
                roots = (np.abs(xx - cx) < tw / 2 + (yy - foot + 24) * 0.9) & (yy > foot - 24) & (yy < foot)
                put(img, roots, C["dark_wood"])

    # path: warm packed earth narrowing into the glow
    u = np.clip((yy - ground_y) / (H - ground_y), 0, 1)
    centre = 0.46 * W + np.sin(u * 3.2) * 50 * u
    half = 10 + u**1.5 * 210
    edge = noise(H, W, 18, 17, 2) * 22 * u
    path = ground & (np.abs(xx - centre) < half + edge)
    pn = noise(H, W, 7, 18, 2, stretch=(0.5, 2))
    put(img, path, mix(C["ochre_light"], C["deep_ochre"], np.clip(np.abs(xx - centre) / half, 0, 1) * 0.6 + (pn - 0.5) * 0.5))

    # long diagonal shafts of sun: hard-edged bands from the upper left
    shafts = np.zeros((H, W), bool)
    for s0, sw in [(0.18, 26), (0.33, 40), (0.47, 18), (0.58, 30)]:
        d = (xx - s0 * W) - (yy * 0.55)
        shafts |= np.abs(d) < sw
    img[:] = mix(img, C["lamp_glow"], shafts * (0.22 + 0.18 * glow))
    # dappled sunlight on the floor: hard-edged coins of light
    dap = (noise(H, W, 26, 23, 3, stretch=(0.45, 1.4)) > 0.68) & ground
    put(img, dap, mix(C["ochre_light"], C["pale_grass"], ~path * 0.7))

    # ferns and undergrowth in the foreground corners
    fern = noise(H, W, 9, 29, 3, stretch=(1.6, 0.7))
    corner = np.clip(np.abs(xx - 0.46 * W) / (0.5 * W), 0, 1) * np.clip((yy - 0.62 * H) / (0.38 * H), 0, 1)
    put(img, (fern + corner * 0.9 > 1.05) & ground & ~path, C["sage_dark"])
    put(img, (fern + corner * 0.9 > 1.25) & ground & ~path, C["deep_green"])
    put(img, (fern > 0.8) & (corner > 0.25) & ground & ~path, C["sage_light"])
    # canopy across the top, dark with lit leaf clusters
    top = yy < 70 + noise(1, W, 50, 31, 3)[0] * 90
    tex = noise(H, W, 14, 32, 3)
    put(img, top, mix(C["deep_green"], C["sage_dark"], tex))
    put(img, top & (tex > 0.7), C["sage_light"])
    put(img, (leaf > 0.82) & (yy < 0.3 * H), C["pale_grass"])
    img[:] = golden(img, 0.3)
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))


def main() -> None:
    out = ROOT / "public" / "scenes"
    paint_meadow().save(out / "scene_meadow.jpg", quality=95)
    paint_forest().save(out / "scene_forest.jpg", quality=95)
    print("[paint] public/scenes/scene_meadow.jpg, scene_forest.jpg")


if __name__ == "__main__":
    main()
