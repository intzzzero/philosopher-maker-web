/**
 * High-Detail 480×360 16-bit Painterly Isometric Floating Cutaway Scene Baker (Pixelcore MIT).
 *
 * Uses Pixelcore's PixelBuf, paintSurface, formPlane, formRound, patternOf,
 * bakeOcclusion, and rampFrom to bake rich 480×360 isometric G-buffers
 * (2.25× pixel density over 320×240; scales by exact integer 2× = 960×720).
 */

import { buildPalette, rampFrom } from './pixelcore-vendor/gfx/palette.js';
import { OCC_CAST, PixelBuf } from './pixelcore-vendor/gfx/pixelbuf.js';
import { formFlat, formPlane, formRound } from './pixelcore-vendor/paint/form-frame.js';
import { patternOf } from './pixelcore-vendor/paint/form-material.js';
import { shapeEllipse, shapeOp, shapePoly, type Shape } from './pixelcore-vendor/paint/form-shape.js';
import { paintSurface } from './pixelcore-vendor/paint/form-surface.js';
import { bakeOcclusion } from './pixelcore-vendor/paint/rimbake.js';
import { isoPoint } from './hitboxes';
import {
  bakeLibraryStudyBackBuffer,
  bakeLibraryStudyDeskForegroundBuffer,
  bakeLibraryStudyRoomBuffer,
} from './pixelcore-library-room';
import { DIORAMA_HEIGHT, DIORAMA_WIDTH, type SeasonCycleName } from './types';

// ── Warm Classical Philosopher's Library Ramps (derived from reference photo + Edward Hopper tones) ──
export const RAMPS = {
  plasterLeft: rampFrom([0x695f52, 0x998b74, 0xc3b295, 0xd9cbb0, 0xe9dfc8], 6),
  plasterRight: rampFrom([0x534c47, 0x7e7366, 0xa89b85, 0xc6b89e, 0xd8ccb4], 6),
  oakFloor: rampFrom([0x2d1d13, 0x4b311f, 0x6c482e, 0x8f623f, 0xb08057], 6),
  walnut: rampFrom([0x1f140d, 0x382417, 0x563925, 0x795135, 0x9b6d49], 6),
  honeyOak: rampFrom([0x28160b, 0x523118, 0x845128, 0xb5773d, 0xd69e5f, 0xe9c286], 6),
  cornice: rampFrom([0x3b2516, 0x674328, 0x94643c, 0xba8858, 0xd7ae7d], 6),
  plinthStone: rampFrom([0x14191a, 0x202a2b, 0x303f3e, 0x455654], 5),
  sageDoor: rampFrom([0x23312a, 0x34473d, 0x4e6354, 0x66765b, 0x859476], 6),
  linen: rampFrom([0x595248, 0x877e6e, 0xb6ab96, 0xd6c5a0, 0xe9dfc8], 6),
  armchairBrocade: rampFrom([0x292520, 0x4e473e, 0x786f62, 0x9f9586, 0xc2b8a8], 5),
  blanket: rampFrom([0x422322, 0x6c3832, 0x965143, 0xb8705b], 5),
  rug: rampFrom([0x2a1416, 0x4d2324, 0x733531, 0x9c5545, 0xc99c72], 6),
  brass: rampFrom([0x42301b, 0x75572e, 0xab8246, 0xdab66e, 0xf3dca6], 5),
  steelChrome: rampFrom([0x272a2f, 0x525760, 0x868c96, 0xbdc3cc, 0xe3e8ee], 5),
  lampShade: rampFrom([0x69543c, 0x9f825b, 0xd4b98d, 0xefe0be, 0xfff4d8], 5),
  bookRecess: rampFrom([0x0c0705, 0x170f0b, 0x241812], 3),
  bookIvory: rampFrom([0x4f4538, 0x8e826e, 0xc7bba4, 0xe6ddc9, 0xf6f0e2], 5),
  bookCrimson: rampFrom([0x2e0e0d, 0x681f1b, 0x9d342a, 0xc5574a], 4),
  bookNavy: rampFrom([0x101926, 0x223854, 0x3b5c80, 0x6788aa], 4),
  bookForest: rampFrom([0x132218, 0x294633, 0x476c50, 0x729577], 4),
  bookOchre: rampFrom([0x38210d, 0x7a4a1c, 0xb57732, 0xdba058], 4),
  bookCharcoal: rampFrom([0x131418, 0x26282e, 0x434852, 0x6a707c], 4),
  glassBottle: rampFrom([0x13261b, 0x274534, 0x4b705a, 0x8aa896, 0xd6e6dc], 5),
  foliageSpring: rampFrom([0x263529, 0x3c543e, 0x66765b, 0x91a677, 0xc0cfa0], 5),
  foliageSummer: rampFrom([0x1b2823, 0x2a3e34, 0x3b5545, 0x5a735c, 0x7f9576], 5),
  foliageAutumn: rampFrom([0x3b221a, 0x6d3b2b, 0xa65a48, 0xc98c5b, 0xdfb27c], 5),
  snow: rampFrom([0x5a6977, 0x8c9ba8, 0xb8c5ce, 0xdce2e6, 0xedf2f4], 5),
  brick: rampFrom([0x3e2520, 0x663c32, 0x8c5545, 0xb2755e, 0xce967c], 5),
  cobble: rampFrom([0x2a2b2d, 0x46484b, 0x646566, 0x84827d, 0xa8a397], 5),
  water: rampFrom([0x1a2630, 0x293b49, 0x3d5464, 0x5a7585], 4),
} as const;

export const HOPPER_PALETTE = buildPalette({
  ramps: [
    RAMPS.plasterLeft,
    RAMPS.plasterRight,
    RAMPS.oakFloor,
    RAMPS.walnut,
    RAMPS.honeyOak,
    RAMPS.cornice,
    RAMPS.plinthStone,
    RAMPS.sageDoor,
    RAMPS.linen,
    RAMPS.armchairBrocade,
    RAMPS.blanket,
    RAMPS.rug,
    RAMPS.brass,
    RAMPS.steelChrome,
    RAMPS.lampShade,
    RAMPS.bookRecess,
    RAMPS.bookIvory,
    RAMPS.bookCrimson,
    RAMPS.bookNavy,
    RAMPS.bookForest,
    RAMPS.bookOchre,
    RAMPS.bookCharcoal,
    RAMPS.glassBottle,
    RAMPS.foliageSpring,
    RAMPS.foliageSummer,
    RAMPS.foliageAutumn,
    RAMPS.snow,
    RAMPS.brick,
    RAMPS.cobble,
    RAMPS.water,
  ],
  colors: [0x1e2423, 0x34473d, 0x66765b, 0xa6a47d, 0xd6c5a0, 0xe9dfc8, 0x997458, 0x61536e, 0x002b72],
  grey: 6,
});

// Shared isometric surface forms scaled to 480×360
const FORM_FLOOR = formPlane({ origin: [240, 234], pitch: 54, yaw: 0, roll: 0 });
const FORM_LEFT_WALL = formPlane({ origin: [166, 138], pitch: 4, yaw: -40, roll: -26.5 });
const FORM_RIGHT_WALL = formPlane({ origin: [314, 138], pitch: 4, yaw: 40, roll: 26.5 });
const FORM_TOP = formPlane({ origin: [240, 210], pitch: 58, yaw: 0, roll: 0 });

// Finer procedural patterns calibrated for 480×360 pixel density
const PAT_PLANKS = patternOf('boards', { cell: [34, 8], joint: 1, jitter: 0.22, seed: 11 });
const PAT_PLASTER = patternOf('grain', { cell: [12, 12], jitter: 0.3, seed: 23 });
const PAT_WEAVE = patternOf('weave', { cell: [5, 5], seed: 41 });
const PAT_WOOD = patternOf('grain', { cell: [14, 5], seed: 53 });
const PAT_COURSES = patternOf('courses', { cell: [16, 7], joint: 1, jitter: 0.22, seed: 67 });
const PAT_COBBLE = patternOf('tiles', { cell: [9, 6], joint: 1, jitter: 0.28, seed: 71 });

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
  const wear = opts.wear ?? 0.08;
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
      wear: wear * 0.65,
      occ,
      seed,
    },
    { z: Math.max(0.05, opts.zDepth - 0.01), ztest: false },
  );

  // Crisp 1px top ridge highlight & front vertical corner seam
  const hi = ramp[Math.min(ramp.length - 1, (opts.topBody ?? 3) + 1)]!;
  const dark = ramp[0]!;
  pb.brush({ z: Math.max(0.05, opts.zDepth - 0.015), ztest: false, occ: 0 });
  pb.line(p011[0], p011[1], p111[0], p111[1], hi, 1);
  pb.line(p111[0], p111[1], p101[0], p101[1], hi, 1);
  pb.line(p111[0], p111[1] + 1, p110[0], p110[1], dark, 1);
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

/**
 * Bakes the high-detail 480×360 isometric cutaway study room onto a Pixelcore PixelBuf.
 */
export function bakeIsometricRoomBuffer(): PixelBuf {
  return bakeLibraryStudyRoomBuffer();
}

/**
 * Bakes the split room back layer (walls, bookcases, rug, armchair, floor lamp, study chair).
 */
export function bakeIsometricRoomBackBuffer(): PixelBuf {
  return bakeLibraryStudyBackBuffer();
}

/**
 * Bakes the split study-table foreground layer (occludes seated writer's legs cleanly under desk).
 */
export function bakeIsometricRoomDeskBuffer(): PixelBuf {
  return bakeLibraryStudyDeskForegroundBuffer();
}

/**
 * High-detail 480×360 Age 14 Winter Vacation isometric train station cutaway.
 */
export function bakeExteriorVacationBuffer(): PixelBuf {
  const pb = new PixelBuf(DIORAMA_WIDTH, DIORAMA_HEIGHT);
  paintFloatingPlinth(pb);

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
    { ramp: RAMPS.snow, body: 3, pattern: PAT_PLASTER, wear: 0.16, occ: 0, seed: 400 },
    { z: 0.58, ztest: false },
  );

  // Wooden station platform deck
  paintIsoBox(pb, 0.02, 0.72, 0.02, 0.98, 0.0, 0.07, RAMPS.oakFloor, {
    zDepth: 0.54,
    pattern: PAT_PLANKS,
    topBody: 2,
    leftBody: 1,
    rightBody: 0,
    seed: 401,
  });

  // Iron railway tracks along front-right edge
  pb.brush({ z: 0.53, ztest: false });
  for (let i = 0; i < 13; i++) {
    const tv = 0.06 + i * 0.074;
    const a = isoPoint(0.76, tv, 0.01);
    const b = isoPoint(0.96, tv, 0.01);
    pb.line(a[0], a[1], b[0], b[1], RAMPS.walnut[0]!, 3);
  }
  const r1a = isoPoint(0.80, 0.03, 0.02);
  const r1b = isoPoint(0.80, 0.97, 0.02);
  const r2a = isoPoint(0.92, 0.03, 0.02);
  const r2b = isoPoint(0.92, 0.97, 0.02);
  pb.line(r1a[0], r1a[1], r1b[0], r1b[1], RAMPS.cobble[4]!, 2);
  pb.line(r2a[0], r2a[1], r2b[0], r2b[1], RAMPS.cobble[4]!, 2);

  // Timber station shelter + wooden bench + vintage suitcase
  paintIsoBox(pb, 0.05, 0.12, 0.14, 0.68, 0.07, 0.62, RAMPS.walnut, {
    zDepth: 0.45,
    pattern: PAT_PLANKS,
    topBody: 2,
    leftBody: 2,
    rightBody: 1,
    seed: 410,
  });
  paintIsoBox(pb, 0.30, 0.34, 0.16, 0.20, 0.07, 0.56, RAMPS.walnut, { zDepth: 0.42, seed: 411 });
  paintIsoBox(pb, 0.30, 0.34, 0.62, 0.66, 0.07, 0.56, RAMPS.walnut, { zDepth: 0.41, seed: 412 });
  // Bench
  paintIsoBox(pb, 0.15, 0.22, 0.24, 0.27, 0.07, 0.15, RAMPS.walnut, { zDepth: 0.44, seed: 413 });
  paintIsoBox(pb, 0.15, 0.22, 0.54, 0.57, 0.07, 0.15, RAMPS.walnut, { zDepth: 0.44, seed: 414 });
  paintIsoBox(pb, 0.14, 0.24, 0.22, 0.59, 0.15, 0.18, RAMPS.cornice, {
    zDepth: 0.43,
    pattern: null,
    wear: 0.05,
    seed: 415,
  });
  // Vintage leather travel suitcase beside bench
  paintIsoBox(pb, 0.18, 0.26, 0.64, 0.72, 0.07, 0.17, RAMPS.blanket, {
    zDepth: 0.40,
    pattern: null,
    topBody: 3,
    seed: 416,
  });
  // Snow-laden roof
  paintIsoBox(pb, 0.02, 0.38, 0.10, 0.72, 0.58, 0.66, RAMPS.walnut, { zDepth: 0.38, seed: 417 });
  paintIsoBox(pb, 0.03, 0.37, 0.11, 0.71, 0.65, 0.72, RAMPS.snow, {
    zDepth: 0.37,
    pattern: PAT_PLASTER,
    topBody: 4,
    leftBody: 3,
    rightBody: 2,
    seed: 418,
  });

  // Vintage iron railway lamp post
  const lp = isoPoint(0.56, 0.14, 0.07);
  pb.brush({ z: 0.40, ztest: false, occ: OCC_CAST });
  pb.line(lp[0], lp[1], lp[0], lp[1] - 72, RAMPS.plinthStone[1]!, 3);
  pb.line(lp[0], lp[1] - 69, lp[0] + 11, lp[1] - 69, RAMPS.plinthStone[1]!, 2);
  pb.brush({ z: 0.39, ztest: false, emis: 130 });
  pb.rect(lp[0] + 8, lp[1] - 67, 7, 9, RAMPS.lampShade[4]!);

  // Two detailed snow-dusted winter pines
  for (const [tu, tv, scale] of [
    [0.39, 0.08, 1.0],
    [0.65, 0.06, 0.82],
  ] as const) {
    const base = isoPoint(tu, tv, 0.07);
    pb.brush({ z: 0.44, ztest: false, occ: OCC_CAST });
    pb.line(base[0], base[1], base[0], base[1] - Math.round(44 * scale), RAMPS.walnut[1]!, 4);
    for (let tier = 0; tier < 4; tier++) {
      const ty = base[1] - Math.round((20 + tier * 13) * scale);
      const tw = Math.round((22 - tier * 4) * scale);
      const tri = shapePoly([
        [base[0], ty - Math.round(16 * scale)],
        [base[0] + tw, ty + 3],
        [base[0] - tw, ty + 3],
      ]);
      paintSurface(
        pb,
        tri,
        formFlat(),
        { ramp: RAMPS.sageDoor, body: 1, pattern: PAT_PLASTER, occ: OCC_CAST },
        { z: 0.42 - tier * 0.01, ztest: false },
      );
      pb.brush({ z: 0.40 - tier * 0.01, ztest: false });
      pb.line(base[0] - tw + 4, ty - 2, base[0], ty - Math.round(15 * scale), RAMPS.snow[3]!, 2);
      pb.line(base[0], ty - Math.round(15 * scale), base[0] + tw - 5, ty - 2, RAMPS.snow[2]!, 2);
    }
  }

  bakeOcclusion(pb, { reach: 5, contact: 0.42, crevice: 0.32 });
  return pb;
}

/**
 * High-detail 480×360 Age 20 Autumn World-Experience isometric harbor café cutaway.
 */
export function bakeExteriorWorldBuffer(): PixelBuf {
  const pb = new PixelBuf(DIORAMA_WIDTH, DIORAMA_HEIGHT);
  paintFloatingPlinth(pb);

  const plaza = shapePoly([
    isoPoint(0, 0, 0),
    isoPoint(0.76, 0, 0),
    isoPoint(0.76, 1, 0),
    isoPoint(0, 1, 0),
  ]);
  paintSurface(
    pb,
    plaza,
    FORM_FLOOR,
    { ramp: RAMPS.cobble, body: 2, pattern: PAT_COBBLE, wear: 0.16, occ: 0, seed: 500 },
    { z: 0.58, ztest: false },
  );

  // Calm deep-slate harbor water strip with subtle ripples
  const harbor = shapePoly([
    isoPoint(0.76, 0, -0.02),
    isoPoint(1.0, 0, -0.02),
    isoPoint(1.0, 1.0, -0.02),
    isoPoint(0.76, 1.0, -0.02),
  ]);
  paintSurface(
    pb,
    harbor,
    FORM_FLOOR,
    { ramp: RAMPS.water, body: 1, pattern: null, wear: 0.04, occ: 0, seed: 505 },
    { z: 0.59, ztest: false },
  );
  pb.brush({ z: 0.58, ztest: false });
  for (let i = 0; i < 8; i++) {
    const rA = isoPoint(0.81 + (i % 2) * 0.06, 0.10 + i * 0.11, -0.02);
    pb.hline(rA[0] - 7, rA[0] + 7, rA[1], RAMPS.water[3]!);
  }

  // Stone quay coping & iron bollards
  paintIsoBox(pb, 0.72, 0.77, 0.0, 1.0, -0.02, 0.04, RAMPS.cobble, { zDepth: 0.54, seed: 506 });
  for (const bv of [0.20, 0.52, 0.84]) {
    paintIsoBox(pb, 0.73, 0.76, bv, bv + 0.04, 0.04, 0.11, RAMPS.plinthStone, { zDepth: 0.45, seed: 507 });
  }

  // Warm brick European corner café facade
  paintIsoBox(pb, 0.0, 0.24, 0.06, 0.78, 0.0, 0.78, RAMPS.brick, {
    zDepth: 0.44,
    pattern: PAT_COURSES,
    topBody: 2,
    leftBody: 3,
    rightBody: 2,
    seed: 510,
  });
  // Forest-green striped awning
  paintIsoBox(pb, 0.22, 0.37, 0.14, 0.72, 0.43, 0.51, RAMPS.sageDoor, {
    zDepth: 0.38,
    pattern: PAT_WEAVE,
    topBody: 3,
    leftBody: 2,
    rightBody: 1,
    seed: 511,
  });

  // Glowing 6-pane café windows with walnut frames
  for (const [v0, v1] of [
    [0.18, 0.40],
    [0.48, 0.70],
  ] as const) {
    const winFrame = shapePoly([
      isoPoint(0.24, v0 - 0.02, 0.42),
      isoPoint(0.24, v1 + 0.02, 0.42),
      isoPoint(0.24, v1 + 0.02, 0.12),
      isoPoint(0.24, v0 - 0.02, 0.12),
    ]);
    paintSurface(
      pb,
      winFrame,
      FORM_LEFT_WALL,
      { ramp: RAMPS.walnut, body: 1, occ: 0 },
      { z: 0.415, ztest: false },
    );
    const pane = shapePoly([
      isoPoint(0.24, v0, 0.40),
      isoPoint(0.24, v1, 0.40),
      isoPoint(0.24, v1, 0.14),
      isoPoint(0.24, v0, 0.14),
    ]);
    paintSurface(
      pb,
      pane,
      FORM_LEFT_WALL,
      { ramp: RAMPS.lampShade, body: 3, emis: 98, occ: 0 },
      { z: 0.41, ztest: false },
    );
    const vMid = (v0 + v1) / 2;
    const tM = isoPoint(0.24, vMid, 0.40);
    const bM = isoPoint(0.24, vMid, 0.14);
    const lM = isoPoint(0.24, v0, 0.27);
    const rM = isoPoint(0.24, v1, 0.27);
    pb.brush({ z: 0.405, ztest: false });
    pb.line(tM[0], tM[1], bM[0], bM[1], RAMPS.walnut[1]!, 2);
    pb.line(lM[0], lM[1], rM[0], rM[1], RAMPS.walnut[1]!, 2);
  }

  // Two slim wooden bistro tables on wrought-iron pedestals
  for (const [tu, tv] of [
    [0.38, 0.42],
    [0.38, 0.72],
  ] as const) {
    paintIsoBox(pb, tu + 0.04, tu + 0.06, tv + 0.04, tv + 0.06, 0.0, 0.14, RAMPS.plinthStone, {
      zDepth: 0.37,
      pattern: null,
      seed: 519,
    });
    paintIsoBox(pb, tu, tu + 0.10, tv, tv + 0.10, 0.13, 0.16, RAMPS.cornice, {
      zDepth: 0.36,
      pattern: null,
      wear: 0.04,
      topBody: 4,
      seed: 520,
    });
  }

  // Stately autumn copper tree
  const tBase = isoPoint(0.52, 0.14, 0.0);
  pb.brush({ z: 0.43, ztest: false, occ: OCC_CAST });
  pb.line(tBase[0], tBase[1], tBase[0], tBase[1] - 52, RAMPS.walnut[1]!, 6);
  const canopyParts: readonly [number, number, number, number][] = [
    [tBase[0] - 12, tBase[1] - 54, 19, 14],
    [tBase[0] + 11, tBase[1] - 52, 18, 13],
    [tBase[0], tBase[1] - 66, 21, 15],
  ];
  for (const [cx, cy, rx, ry] of canopyParts) {
    paintSurface(
      pb,
      shapeEllipse(cx, cy, rx, ry),
      formRound({ of: 'sphere', box: [cx - rx, cy - ry, rx * 2, ry * 2], bands: 5 }),
      { ramp: RAMPS.foliageAutumn, body: 3, pattern: PAT_PLASTER, occ: OCC_CAST },
      { z: 0.39, ztest: false },
    );
  }

  // Classic wrought-iron harbor streetlamp
  const sp = isoPoint(0.66, 0.46, 0.0);
  pb.brush({ z: 0.35, ztest: false, occ: OCC_CAST });
  pb.line(sp[0], sp[1], sp[0], sp[1] - 66, RAMPS.plinthStone[0]!, 3);
  pb.brush({ z: 0.34, ztest: false, emis: 135 });
  pb.rect(sp[0] - 3, sp[1] - 73, 7, 9, RAMPS.lampShade[4]!);

  // Scattered fallen autumn leaves
  const leafCoords: readonly [number, number][] = [
    [0.42, 0.28],
    [0.54, 0.34],
    [0.48, 0.62],
    [0.60, 0.72],
    [0.32, 0.86],
    [0.50, 0.82],
  ];
  pb.brush({ z: 0.52, ztest: false });
  for (const [lu, lv] of leafCoords) {
    const p = isoPoint(lu, lv, 0);
    pb.rect(p[0], p[1], 4, 2, RAMPS.foliageAutumn[2]!);
  }

  bakeOcclusion(pb, { reach: 5, contact: 0.42, crevice: 0.32 });
  return pb;
}

/**
 * Converts a Pixelcore PixelBuf into a crisp 480×360 HTMLCanvasElement with strict binary alpha.
 */
export function rasterizePixelBufToCanvas(
  pb: PixelBuf,
  lightDir: readonly [number, number] = [-0.65, -0.75],
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = pb.w;
  canvas.height = pb.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(pb.w, pb.h);
  const out = img.data;
  const { albedo, aux, mat } = pb;
  const lx = lightDir[0];
  const ly = lightDir[1];

  const bayer = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5,
  ];

  for (let y = 0; y < pb.h; y++) {
    for (let x = 0; x < pb.w; x++) {
      const idx = y * pb.w + x;
      const i4 = idx * 4;
      const zb = aux[i4]!;
      if (zb === 0) {
        out[i4 + 3] = 0;
        continue;
      }

      const nx = (aux[i4 + 2]! - 128) / 127;
      const ny = (aux[i4 + 3]! - 128) / 127;
      const emis = aux[i4 + 1]! / 255;
      const ao = mat ? mat[idx * 2 + 1]! / 255 : 0;

      const ndl = nx * lx + ny * ly;
      const dither = (bayer[(y & 3) * 4 + (x & 3)]! / 16 - 0.5) * 0.035;
      const shade = Math.max(0.62, Math.min(1.16, 0.94 + ndl * 0.16 - ao * 0.28 + emis * 0.22 + dither));

      out[i4] = Math.min(255, Math.max(0, Math.round(albedo[i4]! * shade)));
      out[i4 + 1] = Math.min(255, Math.max(0, Math.round(albedo[i4 + 1]! * shade)));
      out[i4 + 2] = Math.min(255, Math.max(0, Math.round(albedo[i4 + 2]! * shade)));
      out[i4 + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function bakeExteriorWindowBuffer(
  season: SeasonCycleName,
  treeGrowthStage: 0 | 1 | 2 | 3 | 4,
): PixelBuf {
  const pb = new PixelBuf(DIORAMA_WIDTH, DIORAMA_HEIGHT);
  const foliageRamp =
    season === 'spring'
      ? RAMPS.foliageSpring
      : season === 'summer'
        ? RAMPS.foliageSummer
        : season === 'autumn'
          ? RAMPS.foliageAutumn
          : RAMPS.snow;

  const hill = shapePoly([
    [116, 160],
    [154, 140],
    [194, 146],
    [226, 136],
    [226, 196],
    [116, 196],
  ]);
  paintSurface(
    pb,
    hill,
    formFlat(),
    { ramp: season === 'winter' ? RAMPS.snow : RAMPS.sageDoor, body: 1, occ: 0 },
    { z: 0.82, ztest: false },
  );

  const tx = 186;
  const ty = 170;
  const trunkH = [22, 32, 44, 56, 66][treeGrowthStage]!;
  const canopyR = [11, 17, 23, 29, 35][treeGrowthStage]!;

  pb.brush({ z: 0.74, ztest: false, occ: OCC_CAST });
  pb.line(tx, ty, tx, ty - trunkH, RAMPS.walnut[1]!, Math.max(3, treeGrowthStage + 3));

  const cy = ty - trunkH - Math.round(canopyR * 0.25);
  const canopy = shapeOp(
    shapeEllipse(tx, cy, canopyR, Math.round(canopyR * 0.78)),
    shapeEllipse(tx - Math.round(canopyR * 0.5), cy + 4, Math.round(canopyR * 0.65), Math.round(canopyR * 0.55)),
    'or',
  );
  paintSurface(
    pb,
    canopy,
    formRound({ of: 'sphere', box: [tx - canopyR, cy - canopyR, canopyR * 2, canopyR * 2], bands: 5 }),
    { ramp: foliageRamp, body: 3, pattern: PAT_PLASTER, occ: OCC_CAST },
    { z: 0.72, ztest: false },
  );

  return pb;
}

export function bakeBenchmarkPropsBuffer(): PixelBuf {
  const pb = new PixelBuf(DIORAMA_WIDTH, DIORAMA_HEIGHT);
  pb.brush({ z: 0.34, ztest: false, occ: OCC_CAST });
  pb.disc(278, 153, 9, RAMPS.brass[3]!);
  pb.disc(278, 153, 3, RAMPS.walnut[1]!);
  pb.hline(268, 288, 153, RAMPS.brass[4]!);
  pb.vline(278, 143, 163, RAMPS.brass[4]!);

  pb.brush({ z: 0.34, ztest: false, occ: OCC_CAST });
  pb.rect(314, 162, 16, 22, 0x1e314f);
  pb.rect(316, 164, 12, 18, 0x29436b);
  pb.put(320, 168, 0xe9dfc8);
  pb.put(325, 173, 0xe9dfc8);
  pb.put(319, 177, 0xe9dfc8);

  return pb;
}

export type { Shape };
