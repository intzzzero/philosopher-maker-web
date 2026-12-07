---
name: pixel-art-asset-pipeline
description: >-
  Guides 16-bit painterly pixel-art production, Edward Hopper-inspired muted
  palette + 4-season lighting variations, integer pixel density (zero mixels),
  binary alpha, 6 prop-slot anchor sheets, 4-stage character growth, Pixelcore
  adoption verification, and layered jazz/acoustic audio specs for Philosopher
  Maker (Web Edition). Use whenever creating, importing, processing, or auditing
  visual or audio assets under src/assets/ or scripts/.
---

# Pixel Art, Pixelcore Gate & Audio Pipeline

## Authoritative References
- Visual, palette, sound & Pixelcore gate: `docs/plan/PLAN_v2.md` (§8)
- Global invariants: `AGENTS.md` (§2.5, §2.6, §2.9)

---

## 0. Current Pipeline — HOPPER_40 (authoritative; supersedes the isometric-room notes below where they conflict)

- **One palette**: `src/assets/palette/hopper_40.json` (written by `scripts/assets/hopper_palette.py`). Flat ochre/cream wall light, long hard sun bands, teal-green/navy shadows, brick/wine accents, lamp yellow; no pure black.
- **Targets** (`scripts/assets/hopper_batch.json`): scenes 480×288 (`public/pixel/scenes/`, PixelLab 400×240 refit), faces 160×160 per growth stage × `neutral|curious|pushback` (`public/pixel/faces/child_<n>_<expr>.png`), endings 480×360 (`public/pixel/endings/`, card draws them at exactly ×2), philosopher portraits generated 192×192 in the endings' storybook look → Lanczos-refit to 96×96 like the endings (`fit: true`; `public/pixel/philosophers/<id>.png`, shown 1:1 on the page and ×2 on the card).
- **Pixelcore scenes (not shipped)**: procedural experiments in `art/pixelcore/<scene>/`; the user preferred the painted plates, so the shipped scenes stay `legacy-conversion`. Ship one only on request with `python3 scripts/assets/import_pixelcore.py <scene>`.
- **Generate** (paid; ask the user to approve the count first): `node scripts/generate-pixellab-hopper.mjs plan` → `run --category <c> --execute --max <calls>` → **look at every candidate in `assets-raw/cand/`** → `pick <name> <a|b>` (quantizes + writes manifest `source: pixellab`). Prompts describe style only — no artist or brand names.
- **Interim**: `pnpm art:convert` palette-converts legacy painted JPGs (`source: legacy-conversion`) and never overwrites a PixelLab pick or a Pixelcore plate.
- **Gate**: `pnpm lint:assets` — manifest coverage, size, HOPPER_40-only colours, binary alpha; prints what is still pending a redraw (Pixelcore or PixelLab).

## 1. Visual Charter (16-Bit Painterly Isometric Cutaway Quietness)

- **Camera & Composition (Locked)**: **Isometric floating cutaway room diorama** (quarter-view miniature room box on a clean floating plinth: two back walls meeting at the top corner, open front sides, large left window + sill + warm floor/table lamps, right door/poster/bookshelf/desk, cozy wood floor & rug — composition reference `docs/design/references/isometric_room_composition_ref.jpg`). Never copy reference textures/furniture; produce original 16-bit painterly pixel art.
- **Mood**: 16-bit pixel-art vocabulary + European classical study textures + Edward Hopper-like quiet light and spatial stillness. Never replicate any copyrighted painting or third-party game screen.
- **No Crude Geometric Placeholders**: Never ship basic `fillRect` geometric boxes as final art. Every room, exterior, prop, and character layer must use authentic painterly pixel art with shading, wood grain, fabric folds, and soft volumetric light pools.
- **Seed Palette (`PLAN_v1` / `PLAN_v2`)**:
  - `#1E2423`, `#34473D`, `#66765B`, `#A6A47D`, `#D6C5A0`, `#E9DFC8`, `#997458`, `#61536E`
  - Keep final palette unified across room, exterior, props, characters, and result card; seasonal shifts and day/night lighting harmonize via controlled light ramps rather than garish neon saturation.
- **Single Pixel Density (Zero Mixels)**:
  - Lock one logical diorama resolution (e.g., `320×180` or `240×180` defined in `DESIGN_04_art_audio_spec.md`) and scale strictly with nearest-neighbor (`image-rendering: pixelated`, Canvas `imageSmoothingEnabled = false`).
  - Never mix high-res smooth gradients/blur or mismatched pixel sizes inside the diorama frame.
- **Binary Alpha**: Sprite PNGs (`props`, `characters`, `tree`, `furniture`) must use strict `0` or `255` alpha with zero semi-transparent anti-aliased fringe. Dynamic lighting cones live in the compositor lighting layer, not baked as fuzzy sprite halos.

---

## 2. Asset Families & Modular Reuse

Design assets for **combinatorial depth with small file count**:
1. **Windowed Room Base** (1 anchor composition + seasonal interior overlays: spring curtain/petals, summer fan/raindrops, autumn warm desk items, winter window frost/steaming cup).
2. **Exterior Window View** (growing tree across 4 age stages × 4 seasonal foliage palettes + distant skyline + night emissive mask).
3. **Exterior Expansion Cuts (2 cuts)**: Age 14 vacation scene + Age 20 world experience scene, both authored with matching day/night emissive masks.
4. **Persistent Prop Slots (6 anchor slots)**:
   - `slot1` (8yo wall/shelf — first teacher)
   - `slot2` (10yo bookshelf — first book)
   - `slot3` (12yo window/floor — hobby object)
   - `slot4` (14yo desk corner — vacation postcard/keepsake)
   - `slot5` (16yo wall note/poster — second teacher spark)
   - `slot6` (18yo desk top — folded note/cup/underlined notebook)
   - Author every prop against the room grid anchor so no two slots ever overlap or occlude the character.
5. **Character Growth Silhouettes (4 stages)**: Childhood (8–10) → Early Teen (12–14) → Youth (16–24) → Adult Philosopher (30), each with seasonal outfit swaps and subtle day vs night idle frames.

---

## 3. Pixelcore Evaluation Gate (Required Before Full Production)

Before committing to real-time WebGL2 via [Pixelcore](https://github.com/xikhar/pixelcore) vs pre-rendered 2D layers:
1. Build **1 benchmark slice**: windowed room with continuous day/night lighting (moving window shaft, desk lamp ignition, distant streetlamps) + Spring→Summer leap transition + 2 prop layers + 1 result card.
2. Benchmark on mid-tier Android Chrome, iPhone Safari, and desktop for first-paint time, FPS, thermal/battery load, and pixel crispness.
3. Verify WebGL2-disabled fallback behavior and check MIT license notice and build-pipeline integration cost.
4. **Decision Rule**: If real-time WebGL2 overhead outweighs emotional/visual gain on mobile, use Pixelcore strictly as an **offline pre-rendering asset pipeline** and run the lightweight 8-layer Canvas 2D compositor in production.

---

## 4. Layered Jazz & Acoustic Audio Specs

- **Arrangement**: Restrained piano / acoustic guitar / jazz palette evolving gently with age:
  - Ages 8–14: sparse solo piano or guitar motif + very soft seasonal ambience (breeze/rain).
  - Ages 16–24: warm upright bass + subtle brush rhythm layer fades in smoothly.
  - Common ending: accompaniment clears out to a quiet solo resonance.
- **Web Delivery**:
  - Ship compressed web-friendly loops (`.ogg` / `.mp3` or `.m4a` fallback for Safari compatibility), normalized cleanly (~`-16 LUFS` for music, subtle `-24 LUFS` ambience) with seamless loop points.
  - Initialize `AudioContext` strictly on first user gesture; always honor the global mute toggle immediately.
- **Provenance**: Record tool/source and commercial-safe license for every visual and audio asset; never ship unverified third-party rips.
