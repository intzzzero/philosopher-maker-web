/**
 * Pixelcore-Powered Floor-to-Ceiling Philosopher's Library Study Baker (480×360).
 *
 * Composed strictly from Pixelcore primitives (`PixelBuf`, `paintSurface`, `formPlane`,
 * `formRound`, `patternOf`, `shapePoly`, `shapeEllipse`, `bakeOcclusion`)
 * inspired by a lived-in European philosopher's library:
 *  - Cleanly aligned 5-bay × 6-tier right-wall & wrap-around left-wall honey-oak bookcases
 *    with zero corner overlap, framed recessed alcoves, and non-repeating book spines
 *  - Properly oriented vintage brocade reading armchair facing SE (+u) toward the rug & table,
 *    paired with a classical antique-brass parchment-shaded floor lamp tucked cleanly beside it
 *  - Proportionally scaled honey-oak study table (`z = 0.205`) and walnut study chair (`v = 0.24..0.35`),
 *    split into a back room buffer and a foreground study-table buffer so seated characters tuck
 *    their legs cleanly underneath the desk while writing over the blotter
 */

import { OCC_CAST, PixelBuf } from './pixelcore-vendor/gfx/pixelbuf.js';
import { formPlane, formRound } from './pixelcore-vendor/paint/form-frame.js';
import { patternOf } from './pixelcore-vendor/paint/form-material.js';
import { shapeEllipse, shapePoly } from './pixelcore-vendor/paint/form-shape.js';
import { paintSurface } from './pixelcore-vendor/paint/form-surface.js';
import { bakeOcclusion } from './pixelcore-vendor/paint/rimbake.js';
import { isoPoint } from './hitboxes';
import { RAMPS } from './pixelcore-scene';
import { DIORAMA_HEIGHT, DIORAMA_WIDTH } from './types';

const FORM_FLOOR = formPlane({ origin: [240, 234], pitch: 54, yaw: 0, roll: 0 });
const FORM_LEFT_WALL = formPlane({ origin: [166, 138], pitch: 4, yaw: -40, roll: -26.5 });
const FORM_RIGHT_WALL = formPlane({ origin: [314, 138], pitch: 4, yaw: 40, roll: 26.5 });
const FORM_TOP = formPlane({ origin: [240, 210], pitch: 58, yaw: 0, roll: 0 });

const PAT_PLANKS = patternOf('boards', { cell: [32, 7], joint: 1, jitter: 0.24, seed: 11 });
const PAT_PLASTER = patternOf('grain', { cell: [12, 12], jitter: 0.3, seed: 23 });
const PAT_WEAVE = patternOf('weave', { cell: [4, 4], seed: 41 });
const PAT_WOOD = patternOf('grain', { cell: [14, 5], seed: 53 });
const PAT_BROCADE = patternOf('weave', { cell: [6, 5], seed: 89 });

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintIsoBox(
  pb: PixelBuf,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z0: number,
  z1: number,
  ramp: readonly number[],
  opts: {
    zDepth: number;
    pattern?: ReturnType<typeof patternOf> | null;
    topBody?: number;
    leftBody?: number;
    rightBody?: number;
    wear?: number;
    occ?: number;
    seed?: number;
    edgeHi?: boolean;
  },
): void {
  const p001 = isoPoint(u0, v0, z1);
  const p101 = isoPoint(u1, v0, z1);
  const p111 = isoPoint(u1, v1, z1);
  const p011 = isoPoint(u0, v1, z1);
  const p100 = isoPoint(u1, v0, z0);
  const p110 = isoPoint(u1, v1, z0);
  const p010 = isoPoint(u0, v1, z0);

  const pat = opts.pattern === undefined ? PAT_WOOD : opts.pattern;
  const occ = opts.occ ?? OCC_CAST;
  const wear = opts.wear ?? 0.07;
  const seed = opts.seed ?? 7;

  const leftFace = shapePoly([p011, p111, p110, p010]);
  paintSurface(
    pb,
    leftFace,
    FORM_RIGHT_WALL,
    {
      ramp,
      body: opts.leftBody ?? Math.min(ramp.length - 1, 2),
      pattern: pat,
      wear,
      occ,
      seed: seed + 1,
    },
    { z: opts.zDepth, ztest: false },
  );

  const rightFace = shapePoly([p111, p101, p100, p110]);
  paintSurface(
    pb,
    rightFace,
    FORM_LEFT_WALL,
    {
      ramp,
      body: opts.rightBody ?? Math.max(0, 1),
      pattern: pat,
      wear,
      occ,
      seed: seed + 2,
    },
    { z: opts.zDepth, ztest: false },
  );

  const topFace = shapePoly([p001, p101, p111, p011]);
  paintSurface(
    pb,
    topFace,
    FORM_TOP,
    {
      ramp,
      body: opts.topBody ?? Math.min(ramp.length - 1, 3),
      pattern: pat,
      wear: wear * 0.6,
      occ,
      seed,
    },
    { z: Math.max(0.05, opts.zDepth - 0.01), ztest: false },
  );

  if (opts.edgeHi !== false) {
    const hi = ramp[Math.min(ramp.length - 1, (opts.topBody ?? 3) + 1)]!;
    const dark = ramp[0]!;
    pb.brush({ z: Math.max(0.05, opts.zDepth - 0.014), ztest: false, occ: 0 });
    pb.line(p011[0], p011[1], p111[0], p111[1], hi, 1);
    pb.line(p111[0], p111[1], p101[0], p101[1], hi, 1);
    pb.line(p111[0], p111[1] + 1, p110[0], p110[1], dark, 1);
  }
}

function pickBookRamp(rng: () => number): readonly number[] {
  const r = rng();
  if (r < 0.34) return RAMPS.bookIvory;
  if (r < 0.50) return RAMPS.bookCharcoal;
  if (r < 0.65) return RAMPS.bookCrimson;
  if (r < 0.78) return RAMPS.bookNavy;
  if (r < 0.89) return RAMPS.bookForest;
  return RAMPS.bookOchre;
}

/**
 * Paints a densely-packed isometric shelf row on the RIGHT back wall (`v = 0.070`).
 */
function paintRightWallBookRow(
  pb: PixelBuf,
  uStart: number,
  uEnd: number,
  zBottom: number,
  zTop: number,
  seed: number,
): void {
  const rng = createRng(seed);
  const vRecess = 0.056;
  const vFace = 0.070;

  const recess = shapePoly([
    isoPoint(uStart, vRecess, zTop),
    isoPoint(uEnd, vRecess, zTop),
    isoPoint(uEnd, vRecess, zBottom),
    isoPoint(uStart, vRecess, zBottom),
  ]);
  paintSurface(
    pb,
    recess,
    FORM_RIGHT_WALL,
    { ramp: RAMPS.bookRecess, body: 0, occ: 0 },
    { z: 0.456, ztest: false },
  );

  let u = uStart + 0.003;
  const maxH = zTop - zBottom - 0.008;

  while (u < uEnd - 0.011) {
    if (rng() < 0.13 && uEnd - u > 0.052) {
      const stackW = Math.min(uEnd - u - 0.005, 0.040 + rng() * 0.014);
      const count = 3 + Math.floor(rng() * 2);
      const bookH = Math.min(0.024, (maxH * 0.86) / count);
      for (let b = 0; b < count; b++) {
        const ramp = pickBookRamp(rng);
        const zb = zBottom + b * bookH;
        const zt = zb + bookH - 0.003;
        const p0 = isoPoint(u, vFace, zt);
        const p1 = isoPoint(u + stackW, vFace, zt);
        const p2 = isoPoint(u + stackW, vFace, zb);
        const p3 = isoPoint(u, vFace, zb);
        pb.brush({ z: 0.448, ztest: false, occ: 0, nx: -0.4, ny: -0.1 });
        pb.poly([p0, p1, p2, p3], ramp[Math.min(ramp.length - 1, 2)]!);
        const m0 = isoPoint(u + 0.004, vFace + 0.002, zb + bookH * 0.48);
        const m1 = isoPoint(u + stackW - 0.004, vFace + 0.002, zb + bookH * 0.48);
        pb.line(m0[0], m0[1], m1[0], m1[1], RAMPS.bookIvory[4]!, 1);
      }
      u += stackW + 0.006;
      continue;
    }

    const bw = Math.min(uEnd - u - 0.002, 0.018 + rng() * 0.015);
    const bh = maxH * (0.76 + rng() * 0.22);
    const ramp = pickBookRamp(rng);
    const lean = rng() < 0.07 && uEnd - u > 0.035 ? 0.008 : 0;

    const pTL = isoPoint(u + lean, vFace, zBottom + bh);
    const pTR = isoPoint(u + bw + lean, vFace, zBottom + bh);
    const pBR = isoPoint(u + bw, vFace, zBottom);
    const pBL = isoPoint(u, vFace, zBottom);

    const bodyTone =
      ramp === RAMPS.bookIvory
        ? ramp[rng() < 0.45 ? 3 : 4]!
        : ramp[Math.min(ramp.length - 1, rng() < 0.4 ? 2 : 3)]!;

    pb.brush({ z: 0.448, ztest: false, occ: 0, nx: -0.45, ny: -0.1 });
    pb.poly([pTL, pTR, pBR, pBL], bodyTone);

    if (bw >= 0.022) {
      pb.line(pTR[0], pTR[1], pBR[0], pBR[1], ramp[0]!, 1);
    }
    if (bw >= 0.020 && rng() < 0.68) {
      const bandZ = zBottom + bh * (0.64 + rng() * 0.16);
      const bA = isoPoint(u + 0.003 + lean * 0.7, vFace + 0.002, bandZ);
      const bB = isoPoint(u + bw - 0.003 + lean * 0.7, vFace + 0.002, bandZ);
      const bandCol =
        ramp === RAMPS.bookIvory
          ? rng() < 0.5
            ? RAMPS.bookCrimson[2]!
            : RAMPS.bookCharcoal[1]!
          : RAMPS.brass[3]!;
      pb.line(bA[0], bA[1], bB[0], bB[1], bandCol, 1);
    }

    u += bw + (lean > 0 ? 0.007 : 0.003);
  }
}

/**
 * Paints a densely-packed isometric shelf row on the LEFT back wall (`u = 0.070`).
 */
function paintLeftWallBookRow(
  pb: PixelBuf,
  vStart: number,
  vEnd: number,
  zBottom: number,
  zTop: number,
  seed: number,
): void {
  const rng = createRng(seed);
  const uRecess = 0.056;
  const uFace = 0.070;

  const recess = shapePoly([
    isoPoint(uRecess, vEnd, zTop),
    isoPoint(uRecess, vStart, zTop),
    isoPoint(uRecess, vStart, zBottom),
    isoPoint(uRecess, vEnd, zBottom),
  ]);
  paintSurface(
    pb,
    recess,
    FORM_LEFT_WALL,
    { ramp: RAMPS.bookRecess, body: 0, occ: 0 },
    { z: 0.456, ztest: false },
  );

  let v = vStart + 0.004;
  const maxH = zTop - zBottom - 0.008;
  while (v < vEnd - 0.012) {
    const bw = Math.min(vEnd - v - 0.002, 0.019 + rng() * 0.014);
    const bh = maxH * (0.76 + rng() * 0.22);
    const ramp = pickBookRamp(rng);
    const pTL = isoPoint(uFace, v + bw, zBottom + bh);
    const pTR = isoPoint(uFace, v, zBottom + bh);
    const pBR = isoPoint(uFace, v, zBottom);
    const pBL = isoPoint(uFace, v + bw, zBottom);

    const bodyTone =
      ramp === RAMPS.bookIvory
        ? ramp[rng() < 0.45 ? 3 : 4]!
        : ramp[Math.min(ramp.length - 1, rng() < 0.4 ? 2 : 3)]!;

    pb.brush({ z: 0.448, ztest: false, occ: 0, nx: 0.45, ny: -0.1 });
    pb.poly([pTL, pTR, pBR, pBL], bodyTone);
    if (bw >= 0.022) {
      pb.line(pBL[0], pBL[1], pTL[0], pTL[1], ramp[0]!, 1);
    }
    if (bw >= 0.020 && rng() < 0.68) {
      const bandZ = zBottom + bh * 0.7;
      const bA = isoPoint(uFace + 0.002, v + bw - 0.003, bandZ);
      const bB = isoPoint(uFace + 0.002, v + 0.003, bandZ);
      pb.line(
        bA[0],
        bA[1],
        bB[0],
        bB[1],
        ramp === RAMPS.bookIvory ? RAMPS.bookNavy[2]! : RAMPS.brass[3]!,
        1,
      );
    }
    v += bw + 0.003;
  }
}

/**
 * Draws a staggered horizontal book stack with bright ivory page edges.
 */
function paintStaggeredBookStack(
  pb: PixelBuf,
  baseU: number,
  baseV: number,
  baseZ: number,
  wU: number,
  wV: number,
  books: readonly {
    ramp: readonly number[];
    thick: number;
    du?: number;
    dv?: number;
    scale?: number;
  }[],
  zDepthBase: number,
  seedBase: number,
): void {
  let z = baseZ;
  books.forEach((b, idx) => {
    const sc = b.scale ?? 1;
    const du = b.du ?? 0;
    const dv = b.dv ?? 0;
    const u0 = baseU + du;
    const u1 = u0 + wU * sc;
    const v0 = baseV + dv;
    const v1 = v0 + wV * sc;
    const zNext = z + b.thick;
    const depth = Math.max(0.08, zDepthBase - idx * 0.004);

    paintIsoBox(pb, u0, u1, v0, v1, z, zNext, b.ramp, {
      zDepth: depth,
      pattern: null,
      topBody: Math.min(b.ramp.length - 1, 3),
      leftBody: Math.min(b.ramp.length - 1, 2),
      rightBody: 1,
      wear: 0.03,
      seed: seedBase + idx * 7,
      edgeHi: false,
    });

    const pageZ0 = z + b.thick * 0.22;
    const pageZ1 = zNext - b.thick * 0.22;
    if (pageZ1 > pageZ0) {
      const pL0 = isoPoint(u0 + 0.006, v1 + 0.002, pageZ1);
      const pL1 = isoPoint(u1 - 0.004, v1 + 0.002, pageZ1);
      const pL2 = isoPoint(u1 - 0.004, v1 + 0.002, pageZ0);
      const pL3 = isoPoint(u0 + 0.006, v1 + 0.002, pageZ0);
      const pR0 = isoPoint(u1 + 0.002, v1 - 0.004, pageZ1);
      const pR1 = isoPoint(u1 + 0.002, v0 + 0.006, pageZ1);
      const pR2 = isoPoint(u1 + 0.002, v0 + 0.006, pageZ0);
      const pR3 = isoPoint(u1 + 0.002, v1 - 0.004, pageZ0);
      pb.brush({ z: depth - 0.002, ztest: false, occ: 0 });
      pb.poly([pL0, pL1, pL2, pL3], RAMPS.bookIvory[4]!);
      pb.poly([pR0, pR1, pR2, pR3], RAMPS.bookIvory[3]!);
    }

    z = zNext;
  });
}

/**
 * 12-pane classical European wooden window on the left wall (v: 0.22..0.76, z: 0.28..0.86)
 * framed cleanly between the two floor-to-ceiling bookcase columns.
 */
function carveLibraryWindow(pb: PixelBuf): void {
  const vL = 0.76;
  const vR = 0.22;
  const zB = 0.28;
  const zT = 0.86;

  const outer = shapePoly([
    isoPoint(0, vL + 0.022, zT + 0.035),
    isoPoint(0, vR - 0.022, zT + 0.035),
    isoPoint(0, vR - 0.022, zB - 0.03),
    isoPoint(0, vL + 0.022, zB - 0.03),
  ]);
  paintSurface(
    pb,
    outer,
    FORM_LEFT_WALL,
    { ramp: RAMPS.walnut, body: 1, pattern: PAT_WOOD, wear: 0.05, occ: OCC_CAST, seed: 101 },
    { z: 0.50, ztest: false },
  );

  // Carve transparent glass opening so dynamic sky & growing tree shine through
  const opening = shapePoly([
    isoPoint(0, vL, zT),
    isoPoint(0, vR, zT),
    isoPoint(0, vR, zB),
    isoPoint(0, vL, zB),
  ]);
  for (let j = 0; j < opening.h; j++) {
    for (let i = 0; i < opening.w; i++) {
      if (opening.m[j * opening.w + i]) {
        pb.erase(opening.x + i, opening.y + j);
      }
    }
  }

  // Recessed top reveal shadow
  const revealTop = shapePoly([
    isoPoint(0, vL, zT),
    isoPoint(0, vR, zT),
    isoPoint(0.028, vR, zT - 0.032),
    isoPoint(0.028, vL, zT - 0.032),
  ]);
  paintSurface(
    pb,
    revealTop,
    FORM_TOP,
    { ramp: RAMPS.walnut, body: 0, occ: OCC_CAST },
    { z: 0.49, ztest: false },
  );

  // 12-pane classical mullions (4 columns × 3 rows)
  pb.brush({ z: 0.48, ztest: false, occ: OCC_CAST, nx: 0.45, ny: 0.1 });
  for (const vm of [0.625, 0.49, 0.355]) {
    const t = isoPoint(0, vm, zT);
    const b = isoPoint(0, vm, zB);
    pb.line(t[0], t[1], b[0], b[1], RAMPS.walnut[2]!, 2);
    pb.line(t[0] + 1, t[1], b[0] + 1, b[1], RAMPS.walnut[0]!, 1);
  }
  for (const zm of [0.67, 0.47]) {
    const hL = isoPoint(0, vL, zm);
    const hR = isoPoint(0, vR, zm);
    pb.line(hL[0], hL[1], hR[0], hR[1], RAMPS.walnut[2]!, 2);
    pb.line(hL[0], hL[1] + 1, hR[0], hR[1] + 1, RAMPS.walnut[0]!, 1);
  }
  const latch = isoPoint(0, 0.49, 0.47);
  pb.brush({ z: 0.475, ztest: false });
  pb.rect(latch[0] - 1, latch[1] - 1, 3, 3, RAMPS.brass[3]!);

  // Deep honey-oak window sill
  paintIsoBox(pb, 0.0, 0.092, vR - 0.015, vL + 0.015, zB - 0.042, zB + 0.012, RAMPS.honeyOak, {
    zDepth: 0.465,
    topBody: 4,
    leftBody: 2,
    rightBody: 1,
    wear: 0.05,
    seed: 109,
  });
}

/**
 * Cleanly aligned Floor-to-Ceiling Honey-Oak Library Bookcases:
 *  - Right wall: 5 bays × 6 tiers (`u: 0.02..0.97, v: 0.0..0.074, z: 0.0..0.935`)
 *  - Left wall rear column: starts strictly AFTER right bookcase depth (`v: 0.095..0.195`) — ZERO corner overlap!
 *  - Left wall front column: (`v: 0.785..0.960`) matching exact tier heights
 *  - Vertical stiles drawn LAST so recessed alcoves & shelf planks sit cleanly INSIDE each bay
 */
function paintFloorToCeilingLibrary(pb: PixelBuf): void {
  const tiers = [0.05, 0.195, 0.34, 0.485, 0.63, 0.775, 0.91] as const;

  // ── 1. Right-wall 5-Bay × 6-Tier Floor-to-Ceiling Bookcase (painted FIRST, deeper in corner) ──
  paintIsoBox(pb, 0.02, 0.97, 0.0, 0.074, 0.0, 0.92, RAMPS.honeyOak, {
    zDepth: 0.49,
    topBody: 4,
    leftBody: 3,
    rightBody: 1,
    wear: 0.05,
    seed: 700,
  });

  const bays: readonly { u0: number; u1: number; id: number }[] = [
    { u0: 0.036, u1: 0.175, id: 0 }, // Corner books (all 6 tiers)
    { u0: 0.195, u1: 0.335, id: 1 }, // Wall clock alcove in tiers 4-5, books in tiers 0-3
    { u0: 0.355, u1: 0.555, id: 2 }, // Slot 1 & Slot 2 collector showcase in tier 3, books in tiers 0-2, 4-5
    { u0: 0.575, u1: 0.815, id: 3 }, // Slot 5 recessed gallery frame in tiers 3-4, books in tiers 0-2 & 5
    { u0: 0.835, u1: 0.955, id: 4 }, // Front-right corner books (all 6 tiers)
  ];

  // 1a. Recessed warm walnut alcoves (painted strictly inside bay cavities BEFORE dividers!)
  const clockAlcove = shapePoly([
    isoPoint(0.195, 0.060, 0.908),
    isoPoint(0.336, 0.060, 0.908),
    isoPoint(0.336, 0.060, 0.642),
    isoPoint(0.195, 0.060, 0.642),
  ]);
  paintSurface(
    pb,
    clockAlcove,
    FORM_RIGHT_WALL,
    { ramp: RAMPS.walnut, body: 1, pattern: PAT_WOOD, occ: 0, seed: 801 },
    { z: 0.454, ztest: false },
  );

  // Bay 2 Collector Showcase cavity (tier 3: z = 0.495..0.630)
  const showcaseBack = shapePoly([
    isoPoint(0.355, 0.060, 0.630),
    isoPoint(0.556, 0.060, 0.630),
    isoPoint(0.556, 0.060, 0.496),
    isoPoint(0.355, 0.060, 0.496),
  ]);
  paintSurface(
    pb,
    showcaseBack,
    FORM_RIGHT_WALL,
    { ramp: RAMPS.walnut, body: 1, pattern: PAT_WOOD, occ: 0, seed: 802 },
    { z: 0.454, ztest: false },
  );

  // Bay 3 Framed Gallery cavity (tiers 3-4: z = 0.496..0.772)
  const frameOuter = shapePoly([
    isoPoint(0.576, 0.064, 0.770),
    isoPoint(0.814, 0.064, 0.770),
    isoPoint(0.814, 0.064, 0.498),
    isoPoint(0.576, 0.064, 0.498),
  ]);
  paintSurface(
    pb,
    frameOuter,
    FORM_RIGHT_WALL,
    { ramp: RAMPS.walnut, body: 1, pattern: PAT_WOOD, occ: 0, seed: 804 },
    { z: 0.452, ztest: false },
  );
  const frameMat = shapePoly([
    isoPoint(0.594, 0.066, 0.752),
    isoPoint(0.796, 0.066, 0.752),
    isoPoint(0.796, 0.066, 0.514),
    isoPoint(0.594, 0.066, 0.514),
  ]);
  paintSurface(
    pb,
    frameMat,
    FORM_RIGHT_WALL,
    { ramp: RAMPS.plasterLeft, body: 4, pattern: null, wear: 0.03, occ: 0, seed: 805 },
    { z: 0.448, ztest: false },
  );

  // 1b. Non-repeating books in all non-alcove tiers
  for (const bay of bays) {
    for (let t = 0; t < 6; t++) {
      const zb = tiers[t]! + 0.013;
      const zt = tiers[t + 1]! - 0.004;

      if (bay.id === 1 && (t === 4 || t === 5)) continue;
      if (bay.id === 2 && t === 3) continue;
      if (bay.id === 3 && (t === 3 || t === 4)) continue;

      paintRightWallBookRow(pb, bay.u0, bay.u1, zb, zt, 1200 + bay.id * 113 + t * 31);
    }

    // 1c. Crisp flush horizontal oak shelf planks separating each tier cleanly
    for (let t = 0; t < 6; t++) {
      if (bay.id === 1 && t === 5) continue;
      if (bay.id === 3 && t === 4) continue;
      const shelfZ = tiers[t]! + 0.011;
      const sL = isoPoint(bay.u0 - 0.002, 0.074, shelfZ);
      const sR = isoPoint(bay.u1 + 0.002, 0.074, shelfZ);
      pb.brush({ z: 0.444, ztest: false, occ: 0 });
      const isShowcaseBottom = bay.id === 2 && t === 3;
      pb.line(sL[0], sL[1], sR[0], sR[1], RAMPS.honeyOak[isShowcaseBottom ? 5 : 4]!, isShowcaseBottom ? 3 : 2);
      pb.line(sL[0], sL[1] + (isShowcaseBottom ? 3 : 2), sR[0], sR[1] + (isShowcaseBottom ? 3 : 2), RAMPS.honeyOak[1]!, 1);
    }
  }

  // 1d. Vertical honey-oak upright dividers drawn LAST so every bay & alcove sits cleanly inside!
  for (const uDiv of [0.026, 0.185, 0.345, 0.565, 0.825, 0.964]) {
    const topP = isoPoint(uDiv, 0.075, 0.92);
    const botP = isoPoint(uDiv, 0.075, 0.02);
    pb.brush({ z: 0.44, ztest: false, occ: OCC_CAST });
    pb.line(topP[0], topP[1], botP[0], botP[1], RAMPS.honeyOak[2]!, 3);
    pb.line(topP[0] - 1, topP[1], botP[0] - 1, botP[1], RAMPS.honeyOak[4]!, 1);
    pb.line(topP[0] + 1, topP[1], botP[0] + 1, botP[1], RAMPS.honeyOak[0]!, 1);
  }

  // Slim molded cap atop right bookcase (tucked cleanly beneath room wall cornice z=0.99)
  paintIsoBox(pb, 0.016, 0.974, 0.0, 0.080, 0.915, 0.940, RAMPS.honeyOak, {
    zDepth: 0.438,
    topBody: 5,
    leftBody: 3,
    rightBody: 2,
    seed: 808,
  });

  // ── 2. Left-wall flanking bookcase columns (rear column starts at v=0.095 > 0.080 → ZERO overlap!) ──
  const leftCols: readonly [number, number, number][] = [
    [0.095, 0.195, 501],
    [0.785, 0.960, 601],
  ];
  for (const [v0, v1, seedBase] of leftCols) {
    paintIsoBox(pb, 0.0, 0.074, v0 - 0.008, v1 + 0.008, 0.0, 0.92, RAMPS.honeyOak, {
      zDepth: 0.46,
      topBody: 4,
      leftBody: 3,
      rightBody: 1,
      wear: 0.05,
      seed: seedBase,
    });
    for (let t = 0; t < 6; t++) {
      paintLeftWallBookRow(pb, v0, v1, tiers[t]! + 0.013, tiers[t + 1]! - 0.004, seedBase + t * 19);
      const sL = isoPoint(0.074, v1 + 0.002, tiers[t]! + 0.011);
      const sR = isoPoint(0.074, v0 - 0.002, tiers[t]! + 0.011);
      pb.brush({ z: 0.442, ztest: false, occ: 0 });
      pb.line(sL[0], sL[1], sR[0], sR[1], RAMPS.honeyOak[4]!, 2);
      pb.line(sL[0], sL[1] + 2, sR[0], sR[1] + 2, RAMPS.honeyOak[1]!, 1);
    }
    // Left & right crisp honey-oak side stiles
    for (const vStile of [v0 - 0.006, v1 + 0.006]) {
      const topP = isoPoint(0.075, vStile, 0.92);
      const botP = isoPoint(0.075, vStile, 0.02);
      pb.brush({ z: 0.439, ztest: false, occ: OCC_CAST });
      pb.line(topP[0], topP[1], botP[0], botP[1], RAMPS.honeyOak[3]!, 3);
      pb.line(topP[0] + 1, topP[1], botP[0] + 1, botP[1], RAMPS.honeyOak[5]!, 1);
    }
    paintIsoBox(pb, 0.0, 0.080, v0 - 0.010, v1 + 0.010, 0.915, 0.940, RAMPS.honeyOak, {
      zDepth: 0.436,
      topBody: 5,
      leftBody: 3,
      rightBody: 2,
      seed: seedBase + 99,
    });
  }
}

/**
 * Properly oriented Vintage Brocade Reading Armchair (`u: 0.14..0.34, v: 0.58..0.82`)
 * facing SE (`+u`, down-right) toward the Persian rug and study table — matching `char_sit_read`!
 * Paired with a classical antique-brass & warm parchment floor reading lamp tucked cleanly
 * beside the chair's SW corner (`u: 0.14, v: 0.88`), completely clear of the window and bookcase.
 */
function paintReadingArmchairAndFloorLamp(pb: PixelBuf): void {
  // ── 1. Vintage Upholstered Reading Armchair (facing SE +u) ──
  // 4 tapered walnut feet
  paintIsoBox(pb, 0.15, 0.18, 0.59, 0.62, 0.0, 0.05, RAMPS.walnut, { zDepth: 0.34, seed: 340 });
  paintIsoBox(pb, 0.31, 0.34, 0.59, 0.62, 0.0, 0.05, RAMPS.walnut, { zDepth: 0.33, seed: 341 });
  paintIsoBox(pb, 0.15, 0.18, 0.78, 0.81, 0.0, 0.05, RAMPS.walnut, { zDepth: 0.32, seed: 342 });
  paintIsoBox(pb, 0.31, 0.34, 0.78, 0.81, 0.0, 0.05, RAMPS.walnut, { zDepth: 0.31, seed: 343 });

  // Lower walnut frame apron
  paintIsoBox(pb, 0.15, 0.34, 0.59, 0.81, 0.04, 0.085, RAMPS.walnut, {
    zDepth: 0.305,
    topBody: 2,
    leftBody: 2,
    rightBody: 1,
    seed: 344,
  });

  // Tall upholstered backrest along the NW (u = 0.14..0.20) edge — cleanly behind seated character!
  paintIsoBox(pb, 0.14, 0.205, 0.58, 0.82, 0.08, 0.325, RAMPS.armchairBrocade, {
    zDepth: 0.295,
    pattern: PAT_BROCADE,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    wear: 0.05,
    seed: 345,
  });
  // Soft inner backrest cushion pad with subtle tufting buttons
  paintIsoBox(pb, 0.195, 0.225, 0.615, 0.785, 0.145, 0.305, RAMPS.armchairBrocade, {
    zDepth: 0.290,
    pattern: PAT_BROCADE,
    topBody: 4,
    leftBody: 4,
    rightBody: 3,
    wear: 0.04,
    seed: 346,
    edgeHi: false,
  });
  pb.brush({ z: 0.286, ztest: false });
  for (const bv of [0.66, 0.74]) {
    const b1 = isoPoint(0.226, bv, 0.245);
    const b2 = isoPoint(0.226, bv, 0.195);
    pb.rect(b1[0] - 1, b1[1] - 1, 2, 2, RAMPS.armchairBrocade[1]!);
    pb.rect(b2[0] - 1, b2[1] - 1, 2, 2, RAMPS.armchairBrocade[1]!);
  }

  // Far (NE, v = 0.57..0.62) upholstered armrest + refined walnut armcap
  paintIsoBox(pb, 0.155, 0.34, 0.57, 0.618, 0.08, 0.20, RAMPS.armchairBrocade, {
    zDepth: 0.288,
    pattern: PAT_BROCADE,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    seed: 347,
  });
  paintIsoBox(pb, 0.155, 0.342, 0.57, 0.62, 0.196, 0.212, RAMPS.walnut, {
    zDepth: 0.285,
    pattern: PAT_WOOD,
    topBody: 4,
    leftBody: 3,
    rightBody: 1,
    seed: 348,
  });

  // Plump upholstered seat cushion (`z: 0.08..0.155`) open cleanly on the SE (+u) side!
  paintIsoBox(pb, 0.20, 0.35, 0.615, 0.785, 0.08, 0.155, RAMPS.armchairBrocade, {
    zDepth: 0.280,
    pattern: PAT_BROCADE,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    wear: 0.05,
    seed: 349,
  });

  // Near (SW, v = 0.78..0.828) refined low-profile upholstered armrest + slim walnut armcap
  paintIsoBox(pb, 0.155, 0.335, 0.782, 0.828, 0.08, 0.18, RAMPS.armchairBrocade, {
    zDepth: 0.270,
    pattern: PAT_BROCADE,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    seed: 350,
  });
  paintIsoBox(pb, 0.155, 0.338, 0.78, 0.83, 0.176, 0.192, RAMPS.walnut, {
    zDepth: 0.268,
    pattern: PAT_WOOD,
    topBody: 4,
    leftBody: 3,
    rightBody: 1,
    seed: 351,
  });

  // ── 2. Classical Antique-Brass & Warm Parchment Floor Lamp (`u: 0.16, v: 0.87`, clear of window & bookcase!) ──
  const base = isoPoint(0.16, 0.87, 0.0);
  const stemTop = isoPoint(0.16, 0.87, 0.44);
  pb.brush({ z: 0.245, ztest: false, occ: OCC_CAST });
  // Weighted stepped antique-brass base
  pb.ellipse(base[0], base[1], 7, 3, RAMPS.brass[0]!);
  pb.ellipse(base[0], base[1] - 1, 6, 3, RAMPS.brass[2]!);
  pb.ellipse(base[0], base[1] - 2, 4, 2, RAMPS.brass[3]!);
  // Slender turned brass stem with specular highlight
  pb.line(base[0], base[1] - 2, stemTop[0], stemTop[1], RAMPS.brass[1]!, 3);
  pb.line(base[0] - 1, base[1] - 2, stemTop[0] - 1, stemTop[1], RAMPS.brass[3]!, 1);
  // Subtle decorative brass collar halfway up
  const midStem = isoPoint(0.16, 0.87, 0.22);
  pb.rect(midStem[0] - 2, midStem[1] - 1, 5, 2, RAMPS.brass[3]!);

  // Warm pleated cream parchment truncated-cone lampshade
  const shadeTopY = stemTop[1] - 11;
  const shadeBotY = stemTop[1] + 5;
  const shadePoly = shapePoly([
    [stemTop[0] - 6, shadeTopY],
    [stemTop[0] + 6, shadeTopY],
    [stemTop[0] + 11, shadeBotY],
    [stemTop[0] - 11, shadeBotY],
  ]);
  paintSurface(
    pb,
    shadePoly,
    formRound({ of: 'cone', box: [stemTop[0] - 11, shadeTopY, 22, shadeBotY - shadeTopY], bands: 5 }),
    { ramp: RAMPS.lampShade, body: 3, emis: 120, occ: 0 },
    { z: 0.238, ztest: false },
  );
  // Brass finial & rim trim + glowing underside
  pb.brush({ z: 0.235, ztest: false });
  pb.hline(stemTop[0] - 6, stemTop[0] + 6, shadeTopY, RAMPS.brass[3]!);
  pb.rect(stemTop[0] - 1, shadeTopY - 3, 2, 3, RAMPS.brass[4]!);
  pb.brush({ z: 0.234, ztest: false, emis: 138 });
  pb.hline(stemTop[0] - 9, stemTop[0] + 9, shadeBotY, RAMPS.lampShade[4]!);
}

/**
 * Walnut Study Chair tucked cleanly behind the NE side of the study table (`u: 0.60..0.73, v: 0.24..0.35`).
 * Baked into the BACK room layer so the seated character sits naturally ON the chair while the
 * foreground study table occludes the character's legs underneath!
 */
function paintStudyChair(pb: PixelBuf): void {
  // 4 tapered walnut legs (`z: 0.0..0.115`)
  paintIsoBox(pb, 0.605, 0.63, 0.245, 0.27, 0.0, 0.115, RAMPS.walnut, { zDepth: 0.41, seed: 410 });
  paintIsoBox(pb, 0.70, 0.725, 0.245, 0.27, 0.0, 0.115, RAMPS.walnut, { zDepth: 0.405, seed: 411 });
  paintIsoBox(pb, 0.605, 0.63, 0.32, 0.345, 0.0, 0.115, RAMPS.walnut, { zDepth: 0.40, seed: 412 });
  paintIsoBox(pb, 0.70, 0.725, 0.32, 0.345, 0.0, 0.115, RAMPS.walnut, { zDepth: 0.395, seed: 413 });

  // Upholstered brocade seat (`z: 0.11..0.145`, realistic ~44cm seat height)
  paintIsoBox(pb, 0.595, 0.735, 0.24, 0.35, 0.11, 0.145, RAMPS.armchairBrocade, {
    zDepth: 0.39,
    pattern: PAT_BROCADE,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    seed: 414,
  });

  // Framed walnut backrest along the NE (v = 0.23..0.255) side
  paintIsoBox(pb, 0.595, 0.735, 0.23, 0.255, 0.145, 0.295, RAMPS.walnut, {
    zDepth: 0.385,
    topBody: 4,
    leftBody: 2,
    rightBody: 1,
    seed: 415,
  });
}

/**
 * Wide Honey-Oak Study Table (`u: 0.49..0.87, v: 0.37..0.69, z: 0.0..0.205`) + tabletop items.
 * Baked onto its own foreground PixelBuf so `desk_write` characters tuck legs cleanly under the desk!
 */
function paintStudyTableForeground(pb: PixelBuf): void {
  // 4 sturdy tapered walnut legs (`z: 0.0..0.175`)
  paintIsoBox(pb, 0.51, 0.54, 0.39, 0.42, 0.0, 0.175, RAMPS.walnut, { zDepth: 0.36, seed: 420 });
  paintIsoBox(pb, 0.825, 0.855, 0.39, 0.42, 0.0, 0.175, RAMPS.walnut, { zDepth: 0.35, seed: 421 });
  paintIsoBox(pb, 0.51, 0.54, 0.645, 0.675, 0.0, 0.175, RAMPS.walnut, { zDepth: 0.33, seed: 422 });
  paintIsoBox(pb, 0.825, 0.855, 0.645, 0.675, 0.0, 0.175, RAMPS.walnut, { zDepth: 0.31, seed: 423 });

  // Under-table apron (`z: 0.145..0.18`)
  paintIsoBox(pb, 0.51, 0.855, 0.39, 0.675, 0.145, 0.18, RAMPS.honeyOak, {
    zDepth: 0.32,
    topBody: 3,
    leftBody: 2,
    rightBody: 1,
    seed: 424,
  });

  // Warm golden honey-oak tabletop (`z: 0.175..0.205`, realistic ~75cm desk height!)
  paintIsoBox(pb, 0.49, 0.87, 0.37, 0.69, 0.175, 0.205, RAMPS.honeyOak, {
    zDepth: 0.30,
    pattern: PAT_WOOD,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    wear: 0.05,
    seed: 425,
  });

  // Green leather desk blotter pad directly in front of the study chair (`u: 0.60..0.75, v: 0.39..0.51`)
  const blotter = shapePoly([
    isoPoint(0.60, 0.39, 0.207),
    isoPoint(0.75, 0.39, 0.207),
    isoPoint(0.75, 0.51, 0.207),
    isoPoint(0.60, 0.51, 0.207),
  ]);
  paintSurface(
    pb,
    blotter,
    FORM_TOP,
    { ramp: RAMPS.sageDoor, body: 1, pattern: null, occ: 0 },
    { z: 0.292, ztest: false },
  );

  // Tasteful staggered book stacks on left side of table (proportionally lower so desk stays breathable)
  paintStaggeredBookStack(
    pb,
    0.505,
    0.495,
    0.205,
    0.088,
    0.078,
    [
      { ramp: RAMPS.bookNavy, thick: 0.024 },
      { ramp: RAMPS.bookIvory, thick: 0.026, du: 0.004, dv: -0.003 },
      { ramp: RAMPS.bookCrimson, thick: 0.022, du: -0.003, dv: 0.003, scale: 0.93 },
    ],
    0.278,
    901,
  );
  paintStaggeredBookStack(
    pb,
    0.518,
    0.585,
    0.205,
    0.092,
    0.082,
    [
      { ramp: RAMPS.bookOchre, thick: 0.024 },
      { ramp: RAMPS.bookIvory, thick: 0.028, du: 0.004, dv: -0.002 },
      { ramp: RAMPS.bookNavy, thick: 0.022, du: -0.002, dv: 0.003, scale: 0.94 },
      { ramp: RAMPS.bookIvory, thick: 0.025, du: 0.003, dv: -0.002, scale: 0.89 },
    ],
    0.265,
    951,
  );

  // Back-right refreshments cluster (ceramic mug + glass carafe + dark green bottle)
  const mp = isoPoint(0.785, 0.415, 0.206);
  const mugShape = shapePoly([
    [mp[0] - 3, mp[1] - 7],
    [mp[0] + 4, mp[1] - 7],
    [mp[0] + 4, mp[1]],
    [mp[0] - 3, mp[1]],
  ]);
  paintSurface(
    pb,
    mugShape,
    formRound({ of: 'cylinder', box: [mp[0] - 3, mp[1] - 7, 7, 7], bands: 4 }),
    { ramp: RAMPS.bookIvory, body: 3, occ: OCC_CAST },
    { z: 0.274, ztest: false },
  );
  pb.brush({ z: 0.27, ztest: false });
  pb.ellipse(mp[0], mp[1] - 7, 3, 2, RAMPS.bookIvory[4]!);
  pb.ellipse(mp[0], mp[1] - 7, 2, 1, RAMPS.walnut[1]!);
  pb.line(mp[0] + 4, mp[1] - 5, mp[0] + 5, mp[1] - 3, RAMPS.bookIvory[3]!, 1);

  const cf = isoPoint(0.822, 0.455, 0.206);
  const carafeBody = shapePoly([
    [cf[0] - 3, cf[1] - 10],
    [cf[0] + 4, cf[1] - 10],
    [cf[0] + 4, cf[1]],
    [cf[0] - 3, cf[1]],
  ]);
  paintSurface(
    pb,
    carafeBody,
    formRound({ of: 'cylinder', box: [cf[0] - 3, cf[1] - 10, 7, 10], bands: 4 }),
    { ramp: RAMPS.glassBottle, body: 4, occ: OCC_CAST },
    { z: 0.27, ztest: false },
  );
  pb.brush({ z: 0.266, ztest: false });
  pb.rect(cf[0] - 1, cf[1] - 15, 3, 5, RAMPS.glassBottle[4]!);
  pb.rect(cf[0] - 2, cf[1] - 7, 5, 3, RAMPS.bookIvory[4]!);
  pb.line(cf[0] - 1, cf[1] - 9, cf[0] - 1, cf[1] - 2, RAMPS.snow[4]!, 1);

  const bt = isoPoint(0.848, 0.405, 0.206);
  const bottleBody = shapePoly([
    [bt[0] - 3, bt[1] - 12],
    [bt[0] + 4, bt[1] - 12],
    [bt[0] + 4, bt[1]],
    [bt[0] - 3, bt[1]],
  ]);
  paintSurface(
    pb,
    bottleBody,
    formRound({ of: 'cylinder', box: [bt[0] - 3, bt[1] - 12, 7, 12], bands: 4 }),
    { ramp: RAMPS.glassBottle, body: 1, occ: OCC_CAST },
    { z: 0.272, ztest: false },
  );
  pb.brush({ z: 0.268, ztest: false });
  pb.rect(bt[0] - 1, bt[1] - 18, 3, 6, RAMPS.glassBottle[1]!);
  pb.rect(bt[0] - 2, bt[1] - 8, 5, 3, RAMPS.brass[3]!);
  pb.line(bt[0] - 1, bt[1] - 11, bt[0] - 1, bt[1] - 2, RAMPS.glassBottle[3]!, 1);

  // Front-right open art journal spread
  const mag = shapePoly([
    isoPoint(0.74, 0.59, 0.207),
    isoPoint(0.84, 0.59, 0.207),
    isoPoint(0.84, 0.665, 0.207),
    isoPoint(0.74, 0.665, 0.207),
  ]);
  paintSurface(
    pb,
    mag,
    FORM_TOP,
    { ramp: RAMPS.bookIvory, body: 4, pattern: null, occ: 0 },
    { z: 0.276, ztest: false },
  );
  const magArt = shapePoly([
    isoPoint(0.758, 0.605, 0.209),
    isoPoint(0.822, 0.605, 0.209),
    isoPoint(0.822, 0.642, 0.209),
    isoPoint(0.758, 0.642, 0.209),
  ]);
  paintSurface(
    pb,
    magArt,
    FORM_TOP,
    { ramp: RAMPS.bookNavy, body: 2, pattern: null, occ: 0 },
    { z: 0.273, ztest: false },
  );
  pb.brush({ z: 0.271, ztest: false });
  const mRedA = isoPoint(0.75, 0.65, 0.209);
  const mRedB = isoPoint(0.825, 0.65, 0.209);
  pb.line(mRedA[0], mRedA[1], mRedB[0], mRedB[1], RAMPS.bookCrimson[2]!, 2);

  // Warm Brass & Emerald Banker's Table Lamp at back-left corner of study table (`u: 0.535, v: 0.41`)
  const lp = isoPoint(0.535, 0.41, 0.206);
  pb.brush({ z: 0.282, ztest: false, occ: OCC_CAST });
  pb.ellipse(lp[0], lp[1], 5, 3, RAMPS.brass[1]!);
  pb.ellipse(lp[0], lp[1] - 1, 4, 2, RAMPS.brass[3]!);
  pb.line(lp[0], lp[1] - 2, lp[0], lp[1] - 15, RAMPS.brass[3]!, 2);
  const lampDome = shapeEllipse(lp[0], lp[1] - 16, 8, 5);
  paintSurface(
    pb,
    lampDome,
    formRound({ of: 'dome', box: [lp[0] - 8, lp[1] - 21, 16, 10], bands: 5 }),
    { ramp: RAMPS.sageDoor, body: 2, occ: OCC_CAST },
    { z: 0.278, ztest: false },
  );
  pb.brush({ z: 0.275, ztest: false, emis: 122 });
  pb.hline(lp[0] - 5, lp[0] + 5, lp[1] - 13, RAMPS.lampShade[4]!);
}

/**
 * Rich woven Persian library rug + casual floor books beside the reading armchair.
 */
function paintLibraryRugAndFloorBooks(pb: PixelBuf): void {
  const rugOuter = shapePoly([
    isoPoint(0.20, 0.24, 0),
    isoPoint(0.82, 0.24, 0),
    isoPoint(0.82, 0.80, 0),
    isoPoint(0.20, 0.80, 0),
  ]);
  paintSurface(
    pb,
    rugOuter,
    FORM_FLOOR,
    { ramp: RAMPS.rug, body: 2, pattern: PAT_WEAVE, wear: 0.08, occ: 0, seed: 300 },
    { z: 0.56, ztest: false },
  );
  const rugBorder = shapePoly([
    isoPoint(0.25, 0.29, 0),
    isoPoint(0.77, 0.29, 0),
    isoPoint(0.77, 0.75, 0),
    isoPoint(0.25, 0.75, 0),
  ]);
  paintSurface(
    pb,
    rugBorder,
    FORM_FLOOR,
    { ramp: RAMPS.rug, body: 3, pattern: PAT_WEAVE, wear: 0.06, occ: 0, seed: 301 },
    { z: 0.555, ztest: false },
  );
  const rugInner = shapePoly([
    isoPoint(0.30, 0.34, 0),
    isoPoint(0.72, 0.34, 0),
    isoPoint(0.72, 0.70, 0),
    isoPoint(0.30, 0.70, 0),
  ]);
  paintSurface(
    pb,
    rugInner,
    FORM_FLOOR,
    { ramp: RAMPS.rug, body: 1, pattern: PAT_WEAVE, wear: 0.07, occ: 0, seed: 302 },
    { z: 0.55, ztest: false },
  );
  pb.brush({ z: 0.548, ztest: false });
  for (let i = 0; i < 12; i++) {
    const f = 0.22 + i * 0.052;
    const p1 = isoPoint(f, 0.80, 0);
    const p2 = isoPoint(f, 0.822, 0);
    pb.line(p1[0], p1[1], p2[0], p2[1], RAMPS.bookIvory[3]!, 1);
  }

  // Subtle floor shadow under the study table footprint (`u: 0.50..0.86, v: 0.38..0.68`)
  const tableShadow = shapePoly([
    isoPoint(0.51, 0.39, 0),
    isoPoint(0.855, 0.39, 0),
    isoPoint(0.855, 0.675, 0),
    isoPoint(0.51, 0.675, 0),
  ]);
  paintSurface(
    pb,
    tableShadow,
    FORM_FLOOR,
    { ramp: RAMPS.rug, body: 0, pattern: PAT_WEAVE, wear: 0.04, occ: 0, seed: 309 },
    { z: 0.545, ztest: false },
  );

  // Cozy floor book stack & open book resting neatly in front-left beside armchair & floor lamp
  paintStaggeredBookStack(
    pb,
    0.26,
    0.865,
    0.0,
    0.085,
    0.075,
    [
      { ramp: RAMPS.bookCharcoal, thick: 0.024 },
      { ramp: RAMPS.bookIvory, thick: 0.028, du: 0.005, dv: -0.004 },
      { ramp: RAMPS.bookNavy, thick: 0.022, du: -0.003, dv: 0.004, scale: 0.92 },
    ],
    0.24,
    980,
  );
  const openFloorBook = shapePoly([
    isoPoint(0.37, 0.88, 0.006),
    isoPoint(0.45, 0.88, 0.006),
    isoPoint(0.45, 0.945, 0.006),
    isoPoint(0.37, 0.945, 0.006),
  ]);
  paintSurface(
    pb,
    openFloorBook,
    FORM_FLOOR,
    { ramp: RAMPS.bookIvory, body: 4, pattern: null, occ: 0 },
    { z: 0.245, ztest: false },
  );
  pb.brush({ z: 0.242, ztest: false });
  const spineA = isoPoint(0.41, 0.88, 0.008);
  const spineB = isoPoint(0.41, 0.945, 0.008);
  pb.line(spineA[0], spineA[1], spineB[0], spineB[1], RAMPS.walnut[2]!, 1);
}

function paintFloatingPlinth(pb: PixelBuf): void {
  paintIsoBox(pb, -0.04, 1.04, -0.04, 1.04, -0.15, -0.04, RAMPS.plinthStone, {
    zDepth: 0.72,
    pattern: PAT_PLASTER,
    topBody: 2,
    leftBody: 1,
    rightBody: 0,
    wear: 0.08,
    seed: 10,
  });
  paintIsoBox(pb, -0.04, 1.04, -0.04, 1.04, -0.04, 0.0, RAMPS.walnut, {
    zDepth: 0.70,
    pattern: PAT_WOOD,
    topBody: 3,
    leftBody: 2,
    rightBody: 1,
    wear: 0.08,
    seed: 11,
  });
}

function paintRoomArchitectureAndBackFurniture(pb: PixelBuf): void {
  paintFloatingPlinth(pb);

  // Aged chestnut oak plank floor
  const floorPoly = shapePoly([
    isoPoint(0, 0, 0),
    isoPoint(1, 0, 0),
    isoPoint(1, 1, 0),
    isoPoint(0, 1, 0),
  ]);
  paintSurface(
    pb,
    floorPoly,
    FORM_FLOOR,
    { ramp: RAMPS.oakFloor, body: 3, pattern: PAT_PLANKS, wear: 0.08, occ: 0, seed: 20 },
    { z: 0.58, ztest: false },
  );

  // Outer architectural walnut cutaway shell
  paintIsoBox(pb, -0.05, 0.0, -0.05, 1.02, 0.0, 1.0, RAMPS.walnut, {
    zDepth: 0.56,
    topBody: 3,
    leftBody: 2,
    rightBody: 1,
    wear: 0.06,
    seed: 50,
  });
  paintIsoBox(pb, -0.05, 1.02, -0.05, 0.0, 0.0, 1.0, RAMPS.walnut, {
    zDepth: 0.56,
    topBody: 3,
    leftBody: 2,
    rightBody: 1,
    wear: 0.06,
    seed: 51,
  });

  // Left back wall plaster & warm wainscoting
  const leftWall = shapePoly([
    isoPoint(0, 1, 1),
    isoPoint(0, 0, 1),
    isoPoint(0, 0, 0),
    isoPoint(0, 1, 0),
  ]);
  paintSurface(
    pb,
    leftWall,
    FORM_LEFT_WALL,
    { ramp: RAMPS.plasterLeft, body: 3, pattern: null, wear: 0.05, occ: OCC_CAST, seed: 30 },
    { z: 0.54, ztest: false },
  );
  const leftWainscot = shapePoly([
    isoPoint(0, 1, 0.25),
    isoPoint(0, 0, 0.25),
    isoPoint(0, 0, 0),
    isoPoint(0, 1, 0),
  ]);
  paintSurface(
    pb,
    leftWainscot,
    FORM_LEFT_WALL,
    { ramp: RAMPS.walnut, body: 2, pattern: PAT_WOOD, wear: 0.05, occ: OCC_CAST, seed: 31 },
    { z: 0.53, ztest: false },
  );

  // Right back wall deep walnut backing behind the towering floor-to-ceiling library
  const rightWall = shapePoly([
    isoPoint(0, 0, 1),
    isoPoint(1, 0, 1),
    isoPoint(1, 0, 0),
    isoPoint(0, 0, 0),
  ]);
  paintSurface(
    pb,
    rightWall,
    FORM_RIGHT_WALL,
    { ramp: RAMPS.walnut, body: 1, pattern: PAT_WOOD, wear: 0.04, occ: OCC_CAST, seed: 40 },
    { z: 0.54, ztest: false },
  );

  // Subtle corner wall seam painted BEFORE bookcases so it never slices through furniture!
  const cornerTop = isoPoint(0, 0, 0.99);
  const cornerBot = isoPoint(0, 0, 0);
  pb.brush({ z: 0.52, ztest: false, ao: 145 });
  pb.line(cornerTop[0], cornerTop[1], cornerBot[0], cornerBot[1], RAMPS.walnut[0]!, 2);

  // Molded warm honey-oak crown cornice atop both cutaway walls
  paintIsoBox(pb, -0.07, 0.02, -0.07, 1.03, 0.99, 1.06, RAMPS.cornice, {
    zDepth: 0.445,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    wear: 0.05,
    seed: 52,
  });
  paintIsoBox(pb, -0.07, 1.03, -0.07, 0.02, 0.99, 1.06, RAMPS.cornice, {
    zDepth: 0.445,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    wear: 0.05,
    seed: 53,
  });

  // Back-to-front study layout
  paintLibraryRugAndFloorBooks(pb);
  carveLibraryWindow(pb);
  paintFloorToCeilingLibrary(pb);
  paintStudyChair(pb);
  paintReadingArmchairAndFloorLamp(pb);
}

/**
 * Bakes the back room architecture + bookcases + reading armchair + floor lamp + study chair
 * (everything behind the honey-oak study table foreground layer).
 */
export function bakeLibraryStudyBackBuffer(): PixelBuf {
  const pb = new PixelBuf(DIORAMA_WIDTH, DIORAMA_HEIGHT);
  paintRoomArchitectureAndBackFurniture(pb);
  bakeOcclusion(pb, { reach: 7, contact: 0.48, crevice: 0.38 });
  return pb;
}

/**
 * Bakes ONLY the honey-oak study table & tabletop objects onto a transparent 480×360 buffer.
 * Composited AFTER characters behind/at the desk so legs tuck naturally under the tabletop!
 */
export function bakeLibraryStudyDeskForegroundBuffer(): PixelBuf {
  const pb = new PixelBuf(DIORAMA_WIDTH, DIORAMA_HEIGHT);
  paintStudyTableForeground(pb);
  bakeOcclusion(pb, { reach: 5, contact: 0.38, crevice: 0.32 });
  return pb;
}

/**
 * Bakes the complete single-plate 480×360 Philosopher's Library Study onto a Pixelcore PixelBuf.
 */
export function bakeLibraryStudyRoomBuffer(): PixelBuf {
  const pb = new PixelBuf(DIORAMA_WIDTH, DIORAMA_HEIGHT);
  paintRoomArchitectureAndBackFurniture(pb);
  paintStudyTableForeground(pb);
  bakeOcclusion(pb, { reach: 7, contact: 0.48, crevice: 0.38 });
  return pb;
}
