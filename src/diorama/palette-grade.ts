import hopperPalette from '../assets/palette/hopper_40.json';
import type { LocationId } from '../engine/types';
import { getSeasonFromProgress, smoothstep } from './clock';
import { lerp, lerpRgb } from './lighting';
import { SCENE_LIGHTING, type PixelPolygon } from './scene-lighting';
import type { LightingSample, RGB, SeasonCycleName } from './types';

export const BIT_SKY = 1;
export const BIT_WINDOW_GLASS = 2;
export const BIT_VEGETATION = 4;
export const BIT_WATER = 8;
export const BIT_SUNLIT_SURFACE = 16;
export const BIT_CLOUD = 32;

export interface PaletteColorEntry {
  readonly index: number;
  readonly group: string;
  readonly name: string;
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly luma: number;
}

function parseHexRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

export const HOPPER_40: readonly PaletteColorEntry[] = hopperPalette.colors.map((c) => {
  const { r, g, b } = parseHexRgb(c.hex);
  const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return { index: c.index, group: c.group, name: c.name, r, g, b, luma };
});

const RGB_TO_PALETTE_INDEX = new Map<number, number>(
  HOPPER_40.map((c) => [(c.r << 16) | (c.g << 8) | c.b, c.index]),
);

function findPaletteIndex(r: number, g: number, b: number): number {
  const exact = RGB_TO_PALETTE_INDEX.get((r << 16) | (g << 8) | b);
  if (exact !== undefined) return exact;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < HOPPER_40.length; i++) {
    const c = HOPPER_40[i]!;
    const dr = r - c.r;
    const dg = g - c.g;
    const db = b - c.b;
    const d = dr * dr + dg * dg + db * db;
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/** 4×4 ordered Bayer dither matrix normalized to [-0.5, 0.5]. */
const BAYER4 = new Float32Array([
  0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5,
]).map((v) => v / 16 - 0.5);

/** 4-stop painterly foliage ramps (shadow → mid-dark → mid-lit → sunlit highlight) per season. */
const SEASON_FOLIAGE_RAMPS: Record<SeasonCycleName, readonly [RGB, RGB, RGB, RGB]> = {
  spring: [
    { r: 42, g: 68, b: 54 },
    { r: 94, g: 132, b: 86 },
    { r: 158, g: 186, b: 118 },
    { r: 232, g: 214, b: 184 },
  ],
  summer: [
    { r: 26, g: 52, b: 42 },
    { r: 52, g: 92, b: 64 },
    { r: 100, g: 138, b: 84 },
    { r: 184, g: 198, b: 132 },
  ],
  autumn: [
    { r: 64, g: 38, b: 36 },
    { r: 148, g: 64, b: 44 },
    { r: 204, g: 106, b: 58 },
    { r: 232, g: 180, b: 96 },
  ],
  winter: [
    { r: 44, g: 54, b: 64 },
    { r: 80, g: 96, b: 106 },
    { r: 142, g: 162, b: 174 },
    { r: 214, g: 224, b: 228 },
  ],
};

interface SeasonAirProfile {
  readonly tint: RGB;
  readonly strength: number;
  readonly saturation: number;
}

const SEASON_AIR: Record<SeasonCycleName, SeasonAirProfile> = {
  spring: { tint: { r: 242, g: 222, b: 206 }, strength: 0.08, saturation: 1.04 },
  summer: { tint: { r: 222, g: 236, b: 208 }, strength: 0.07, saturation: 1.08 },
  autumn: { tint: { r: 234, g: 172, b: 116 }, strength: 0.16, saturation: 1.06 },
  winter: { tint: { r: 168, g: 194, b: 216 }, strength: 0.19, saturation: 0.80 },
};

function sampleRamp4(ramp: readonly [RGB, RGB, RGB, RGB], t: number): RGB {
  const clamped = Math.max(0, Math.min(1, t)) * 3;
  const idx = Math.min(2, Math.floor(clamped));
  const frac = clamped - idx;
  return lerpRgb(ramp[idx]!, ramp[idx + 1]!, frac);
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

export interface GradeParams {
  readonly timeOfDay: number;
  readonly seasonProgress: number;
  readonly stormy: boolean;
  readonly isInterior: boolean;
  readonly light: LightingSample;
}

export interface GradingLuts {
  /** 40 * 3 RGB bytes for normal architectural/ground pixels. */
  readonly base: Uint8Array;
  /** 40 * 3 RGB bytes for vegetation pixels shifted by season. */
  readonly foliage: Uint8Array;
  /** 40 * 3 RGB bytes for bright interior sunlit surfaces that fade out at night. */
  readonly sunlitSurface: Uint8Array;
  /** Smooth night strength in [0, 1]. */
  readonly night: number;
  /** Smooth dawn peak in [0, 1]. */
  readonly dawn: number;
  /** Smooth copper dusk peak in [0, 1]. */
  readonly dusk: number;
  /** Smooth twilight/blue-hour peak in [0, 1]. */
  readonly blueHour: number;
  /** Current season name and blend factor toward nextSeason. */
  readonly season: SeasonCycleName;
  readonly nextSeason: SeasonCycleName;
  readonly seasonBlend: number;
  /** Winter accumulation factor in [0, 1]. */
  readonly winterAmount: number;
  /** Spring blossom factor in [0, 1]. */
  readonly springAmount: number;
  /** Autumn factor in [0, 1]. */
  readonly autumnAmount: number;
  /** Summer factor in [0, 1]. */
  readonly summerAmount: number;
}

export function computeSeasonWeights(seasonProgress: number): {
  season: SeasonCycleName;
  nextSeason: SeasonCycleName;
  seasonBlend: number;
  springAmount: number;
  summerAmount: number;
  autumnAmount: number;
  winterAmount: number;
} {
  const season = getSeasonFromProgress(seasonProgress);
  const nextSeason = getSeasonFromProgress(seasonProgress + 1);
  const frac = ((seasonProgress % 1) + 1) % 1;
  // Pure canonical season at integer milestones (0, 1, 2, 3), smooth morph across transitions.
  const seasonBlend = smoothstep((frac - 0.35) / 0.65);

  const amountFor = (target: SeasonCycleName): number =>
    (season === target ? 1 - seasonBlend : 0) + (nextSeason === target ? seasonBlend : 0);

  return {
    season,
    nextSeason,
    seasonBlend,
    springAmount: amountFor('spring'),
    summerAmount: amountFor('summer'),
    autumnAmount: amountFor('autumn'),
    winterAmount: amountFor('winter'),
  };
}

/**
 * Builds 40-color split-tone day/night + seasonal LUTs for HOPPER_40 plates.
 * Pure, deterministic, and runs in microseconds per frame.
 */
export function buildGradingLuts(params: GradeParams): GradingLuts {
  const { timeOfDay, seasonProgress, stormy, isInterior, light } = params;
  const t = ((timeOfDay % 1) + 1) % 1;
  const weights = computeSeasonWeights(seasonProgress);
  const { season, nextSeason, seasonBlend } = weights;

  const night = smoothstep((light.nightFactor - 0.14) / 0.78);
  const dawn = Math.exp(-(((t - 0.24) / 0.085) ** 2)) * (stormy ? 0.45 : 1);
  const dusk = Math.exp(-(((t - 0.70) / 0.095) ** 2)) * (stormy ? 0.4 : 1);
  const blueHour =
    Math.min(
      1,
      Math.exp(-(((t - 0.79) / 0.065) ** 2)) + Math.exp(-(((t - 0.17) / 0.06) ** 2)) * 0.85,
    ) * (stormy ? 0.7 : 1);

  const airFrom = SEASON_AIR[season];
  const airTo = SEASON_AIR[nextSeason];
  const airTint = lerpRgb(airFrom.tint, airTo.tint, seasonBlend);
  const airStrength = lerp(airFrom.strength, airTo.strength, seasonBlend) * (1 - night * 0.55);
  const airSat = lerp(airFrom.saturation, airTo.saturation, seasonBlend) * (stormy ? 0.68 : 1);

  const base = new Uint8Array(HOPPER_40.length * 3);
  const foliage = new Uint8Array(HOPPER_40.length * 3);
  const sunlitSurface = new Uint8Array(HOPPER_40.length * 3);

  const rampA = SEASON_FOLIAGE_RAMPS[season];
  const rampB = SEASON_FOLIAGE_RAMPS[nextSeason];

  const applyTimeAndAirGrade = (
    inR: number,
    inG: number,
    inB: number,
    luma: number,
    extraHighlightCompress: boolean,
  ): [number, number, number] => {
    // 1. Seasonal air saturation + tint
    const gray = 0.2126 * inR + 0.7152 * inG + 0.0722 * inB;
    let r = gray + (inR - gray) * airSat;
    let g = gray + (inG - gray) * airSat;
    let b = gray + (inB - gray) * airSat;

    r = lerp(r, airTint.r, airStrength);
    g = lerp(g, airTint.g, airStrength);
    b = lerp(b, airTint.b, airStrength);

    // 2. Stormy cool overcast grade
    if (stormy) {
      const stormLuma = lerp(luma * 0.86, luma * 0.72, luma);
      const scale = luma > 0.01 ? stormLuma / luma : 1;
      r = lerp(r * scale, 64, 0.24);
      g = lerp(g * scale, 82, 0.24);
      b = lerp(b * scale, 98, 0.24);
    }

    // 3. Split-tone Dawn (cool violet shadows + soft rose-peach sunlit highlights)
    if (dawn > 0.005) {
      const shadowW = (1 - smoothstep(luma / 0.55)) * dawn * 0.34;
      const hiW = smoothstep((luma - 0.35) / 0.55) * dawn * 0.32;
      r = lerp(r, 56, shadowW);
      g = lerp(g, 58, shadowW);
      b = lerp(b, 88, shadowW);
      r = lerp(r, 242, hiW);
      g = lerp(g, 188, hiW);
      b = lerp(b, 154, hiW);
    }

    // 4. Split-tone Golden Hour / Copper Dusk (deep teal-plum shadows + luminous copper highlights)
    if (dusk > 0.005) {
      const shadowW = (1 - smoothstep(luma / 0.5)) * dusk * 0.36;
      const hiW = smoothstep((luma - 0.32) / 0.55) * dusk * 0.44;
      r = lerp(r, 48, shadowW);
      g = lerp(g, 46, shadowW);
      b = lerp(b, 72, shadowW);
      r = lerp(r, 238, hiW);
      g = lerp(g, 148, hiW);
      b = lerp(b, 92, hiW);
    }

    // 5. Blue Hour twilight veil
    if (blueHour > 0.005) {
      const bw = blueHour * 0.28;
      r = lerp(r, 44, bw);
      g = lerp(g, 62, bw);
      b = lerp(b, 96, bw);
    }

    // 6. Night split-tone with smooth continuous highlight roll-off (zero seams on painted walls!)
    if (night > 0.005) {
      const hiRoll = extraHighlightCompress ? smoothstep((luma - 0.62) / 0.34) : 0;
      const baseGamma = isInterior ? 1.24 : 1.32;
      const gamma = lerp(baseGamma, 1.68, hiRoll);
      const targetLuma = Math.pow(Math.max(0.02, luma), gamma);
      const gainFloor = lerp(0.72, 0.56, hiRoll);
      const gain = lerp(1, (targetLuma / Math.max(0.02, luma)) * gainFloor, night);

      r *= gain;
      g *= gain;
      b *= gain;

      // Nocturnal Hopper indigo-navy shadow/midtone/moonlight tint
      const nightTintR = isInterior ? 34 : 26;
      const nightTintG = isInterior ? 44 : 40;
      const nightTintB = isInterior ? 66 : 68;
      const tintAmt = night * lerp(isInterior ? 0.50 : 0.56, 0.62, hiRoll);

      // Multiply + gentle ambient floor so shadows stay luminous deep navy rather than flat black
      const multR = (r * (nightTintR + 96)) / 255;
      const multG = (g * (nightTintG + 104)) / 255;
      const multB = (b * (nightTintB + 128)) / 255;

      r = lerp(r, multR + (isInterior ? 8 : 6), tintAmt);
      g = lerp(g, multG + (isInterior ? 11 : 10), tintAmt);
      b = lerp(b, multB + (isInterior ? 18 : 20), tintAmt);
    }

    return [clampByte(r), clampByte(g), clampByte(b)];
  };

  for (let i = 0; i < HOPPER_40.length; i++) {
    const c = HOPPER_40[i]!;
    const o = i * 3;

    // Base LUT (smooth continuous highlight roll-off on interiors so walls stay seamless)
    const [br, bg, bb] = applyTimeAndAirGrade(c.r, c.g, c.b, c.luma, isInterior);
    base[o] = br;
    base[o + 1] = bg;
    base[o + 2] = bb;

    // Sunlit surface LUT (identical smooth curve — prevents any step boundary seams)
    sunlitSurface[o] = br;
    sunlitSurface[o + 1] = bg;
    sunlitSurface[o + 2] = bb;

    // Seasonal foliage LUT
    const rampLuma = Math.max(0, Math.min(1, (c.luma - 0.14) / 0.72));
    const colA = sampleRamp4(rampA, rampLuma);
    const colB = sampleRamp4(rampB, rampLuma);
    const targetFoliage = lerpRgb(colA, colB, seasonBlend);

    // Keep slight warmth/character of original pixel while committing decisively to season colors
    const foliageMix = c.group === 'green' ? 0.86 : 0.74;
    let fr = lerp(c.r, targetFoliage.r, foliageMix);
    let fg = lerp(c.g, targetFoliage.g, foliageMix);
    let fb = lerp(c.b, targetFoliage.b, foliageMix);

    // Subtle spring blossom blush on bright canopy highlights
    if (weights.springAmount > 0.05 && rampLuma > 0.72) {
      const blush = weights.springAmount * smoothstep((rampLuma - 0.72) / 0.28) * 0.34;
      fr = lerp(fr, 238, blush);
      fg = lerp(fg, 198, blush);
      fb = lerp(fb, 186, blush);
    }

    // Organic pixel-level winter frost on sunlit grass & foliage highlights
    if (weights.winterAmount > 0.05 && rampLuma > 0.62) {
      const frost = weights.winterAmount * smoothstep((rampLuma - 0.62) / 0.34) * 0.62;
      fr = lerp(fr, 224, frost);
      fg = lerp(fg, 232, frost);
      fb = lerp(fb, 236, frost);
    }

    const fLuma = (0.2126 * fr + 0.7152 * fg + 0.0722 * fb) / 255;
    const [gfr, gfg, gfb] = applyTimeAndAirGrade(fr, fg, fb, fLuma, false);
    foliage[o] = gfr;
    foliage[o + 1] = gfg;
    foliage[o + 2] = gfb;
  }

  return {
    base,
    foliage,
    sunlitSurface,
    night,
    dawn,
    dusk,
    blueHour,
    ...weights,
  };
}

export interface PlateAnalysis {
  readonly width: number;
  readonly height: number;
  readonly paletteIdx: Uint8Array;
  readonly regionMask: Uint8Array;
  readonly skyMinY: number;
  readonly skyMaxY: number;
  readonly waterMinY: number;
  readonly waterMaxY: number;
  /** Opaque white strictly on sky + window glass pixels (wooden mullions & silhouettes stay transparent). */
  readonly skyClipCanvas: HTMLCanvasElement;
  /** Opaque white strictly on interior window glass pixels (for frost & raindrop trails). */
  readonly windowGlassCanvas: HTMLCanvasElement | null;
}

const analysisCache = new WeakMap<HTMLImageElement, Map<LocationId, PlateAnalysis>>();

function rasterizePolygonsMask(
  width: number,
  height: number,
  polygons: readonly PixelPolygon[] | undefined,
): Uint8Array | null {
  if (!polygons || polygons.length === 0) return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (const poly of polygons) {
    const first = poly[0]!;
    ctx.moveTo(first[0], first[1]);
    for (let i = 1; i < poly.length; i++) {
      const [x, y] = poly[i]!;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  ctx.fill();
  const data = ctx.getImageData(0, 0, width, height).data;
  const out = new Uint8Array(width * height);
  for (let i = 0; i < out.length; i++) {
    out[i] = data[i * 4 + 3]! > 127 ? 1 : 0;
  }
  return out;
}

export function getOrAnalyzePlate(
  image: HTMLImageElement,
  location: LocationId,
  width: number,
  height: number,
): PlateAnalysis | null {
  let byLoc = analysisCache.get(image);
  if (!byLoc) {
    byLoc = new Map();
    analysisCache.set(image, byLoc);
  }
  const cached = byLoc.get(location);
  if (cached) return cached;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) return null;
  srcCtx.imageSmoothingEnabled = false;
  srcCtx.drawImage(image, 0, 0, width, height);
  const srcData = srcCtx.getImageData(0, 0, width, height).data;

  const scene = SCENE_LIGHTING[location];
  const winMask = rasterizePolygonsMask(width, height, scene.windows);
  const skyMask = rasterizePolygonsMask(width, height, scene.skylines);
  const vegMask = rasterizePolygonsMask(width, height, scene.vegetation);
  const waterMask = rasterizePolygonsMask(width, height, scene.water);

  const count = width * height;
  const paletteIdx = new Uint8Array(count);
  const regionMask = new Uint8Array(count);

  const skyClipCanvas = document.createElement('canvas');
  skyClipCanvas.width = width;
  skyClipCanvas.height = height;
  const skyClipCtx = skyClipCanvas.getContext('2d')!;
  const skyClipImg = skyClipCtx.createImageData(width, height);
  const skyClipData = skyClipImg.data;

  let windowGlassCanvas: HTMLCanvasElement | null = null;
  let winGlassImg: ImageData | null = null;
  let winGlassCtx: CanvasRenderingContext2D | null = null;
  if (scene.windows && scene.windows.length > 0) {
    windowGlassCanvas = document.createElement('canvas');
    windowGlassCanvas.width = width;
    windowGlassCanvas.height = height;
    winGlassCtx = windowGlassCanvas.getContext('2d')!;
    winGlassImg = winGlassCtx.createImageData(width, height);
  }

  let skyMinY = height;
  let skyMaxY = 0;
  let waterMinY = height;
  let waterMaxY = 0;

  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const r = srcData[o]!;
    const g = srcData[o + 1]!;
    const b = srcData[o + 2]!;
    const idx = findPaletteIndex(r, g, b);
    paletteIdx[i] = idx;
    const entry = HOPPER_40[idx]!;
    const y = Math.floor(i / width);

    let bits = 0;

    // 1. Interior window glass (excludes dark wood/metal mullions so frames stay razor-sharp!)
    if (winMask && winMask[i]) {
      const isGlass = entry.luma >= 0.54 || entry.group === 'sky';
      if (isGlass) {
        bits |= BIT_SKY | BIT_WINDOW_GLASS;
        // In school_corridor, outside autumn-toned trees are visible through the glass panes.
        if (location === 'school_corridor' && r - b > 46 && entry.luma < 0.86) {
          bits |= BIT_VEGETATION;
        }
      }
    }

    // 2. Outdoor sky (excludes dark roof silhouettes, tree boughs, and willow branches)
    if (skyMask && skyMask[i]) {
      const isSkyPixel = entry.luma >= 0.34 || entry.group === 'sky';
      if (isSkyPixel) {
        bits |= BIT_SKY;
        // Detect painted clouds inside outdoor sky so clouds catch dawn/dusk/moonlight!
        const isCloudColor =
          entry.name === 'sunlit_cream' ||
          entry.name === 'ochre_light' ||
          entry.name === 'ochre' ||
          entry.name === 'lamp_glow' ||
          entry.name === 'lamp_mid' ||
          entry.name === 'shirt_white' ||
          entry.name === 'sky_haze' ||
          entry.name === 'skin_light' ||
          entry.name === 'skin_mid' ||
          entry.name === 'skin_shadow' ||
          entry.name === 'salmon' ||
          entry.name === 'light_wood';
        if (isCloudColor) {
          bits |= BIT_CLOUD;
        }
      }
    }

    // 3. Water surfaces (excludes dark wooden pier posts & brown reeds)
    if (waterMask && waterMask[i] && !(bits & BIT_SKY)) {
      const isDarkWood =
        (entry.group === 'wood' || entry.name === 'hair_dark' || entry.name === 'umber') &&
        entry.luma < 0.45;
      const isPierTimber = location === 'lakeside' && entry.r - entry.b > 36 && entry.luma < 0.54;
      if (!isDarkWood && !isPierTimber && entry.luma > 0.16) {
        bits |= BIT_WATER;
        if (y < waterMinY) waterMinY = y;
        if (y > waterMaxY) waterMaxY = y;
      }
    }

    // 4. Vegetation (foliage & grass)
    if (vegMask && vegMask[i] && !(bits & BIT_SKY) && !(bits & BIT_WATER)) {
      if (scene.foliageGreenOnly) {
        if (entry.group === 'green' || entry.name === 'night_green_shadow') {
          bits |= BIT_VEGETATION;
        }
      } else if (entry.luma > 0.15 && entry.group !== 'sky') {
        bits |= BIT_VEGETATION;
      }
    }

    // 5. Baked daytime sunlit floor/wall surfaces in interiors (recede realistically at night)
    if (
      scene.isInterior &&
      !(bits & BIT_WINDOW_GLASS) &&
      entry.luma >= 0.76 &&
      (entry.group === 'light' || entry.group === 'lamp' || entry.group === 'cloth' || entry.name === 'sky_haze')
    ) {
      bits |= BIT_SUNLIT_SURFACE;
    }

    regionMask[i] = bits;

    if (bits & BIT_SKY) {
      if (y < skyMinY) skyMinY = y;
      if (y > skyMaxY) skyMaxY = y;
      skyClipData[o] = 255;
      skyClipData[o + 1] = 255;
      skyClipData[o + 2] = 255;
      skyClipData[o + 3] = 255;
    }
    if (winGlassImg && bits & BIT_WINDOW_GLASS) {
      winGlassImg.data[o] = 255;
      winGlassImg.data[o + 1] = 255;
      winGlassImg.data[o + 2] = 255;
      winGlassImg.data[o + 3] = 255;
    }
  }

  skyClipCtx.putImageData(skyClipImg, 0, 0);
  if (winGlassCtx && winGlassImg) {
    winGlassCtx.putImageData(winGlassImg, 0, 0);
  }

  const analysis: PlateAnalysis = {
    width,
    height,
    paletteIdx,
    regionMask,
    skyMinY: skyMinY < height ? skyMinY : 0,
    skyMaxY: skyMaxY > skyMinY ? skyMaxY : height,
    waterMinY: waterMinY < height ? waterMinY : Math.floor(height * 0.4),
    waterMaxY: waterMaxY > waterMinY ? waterMaxY : Math.floor(height * 0.85),
    skyClipCanvas,
    windowGlassCanvas,
  };
  byLoc.set(location, analysis);
  return analysis;
}

// Reusable scratch ImageData buffer (zero per-frame allocations)
let sharedFrameCanvas: HTMLCanvasElement | null = null;
let sharedFrameCtx: CanvasRenderingContext2D | null = null;
let sharedFrameImg: ImageData | null = null;

function ensureFrameBuffer(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  img: ImageData;
} | null {
  if (!sharedFrameCanvas || sharedFrameCanvas.width !== width || sharedFrameCanvas.height !== height) {
    sharedFrameCanvas = document.createElement('canvas');
    sharedFrameCanvas.width = width;
    sharedFrameCanvas.height = height;
    sharedFrameCtx = sharedFrameCanvas.getContext('2d');
    if (!sharedFrameCtx) return null;
    sharedFrameImg = sharedFrameCtx.createImageData(width, height);
  }
  if (!sharedFrameCtx || !sharedFrameImg) return null;
  return { canvas: sharedFrameCanvas, ctx: sharedFrameCtx, img: sharedFrameImg };
}

function sampleSkyRowColor(light: LightingSample, ny: number): RGB {
  if (ny < 0.52) {
    return lerpRgb(light.skyTop, light.skyMid, ny / 0.52);
  }
  return lerpRgb(light.skyMid, light.skyHorizon, (ny - 0.52) / 0.48);
}

/**
 * Renders the pixel-graded HOPPER_40 scene plate (split-tone day/night, 4×4 Bayer-dithered sky,
 * cloud rim lighting, seasonal foliage shift, and sky-mirroring water) onto `ctx`.
 */
export function renderGradedPlate(
  ctx: CanvasRenderingContext2D,
  analysis: PlateAnalysis,
  luts: GradingLuts,
  light: LightingSample,
  stormy: boolean,
): void {
  const { width, height, paletteIdx, regionMask, skyMinY, skyMaxY, waterMinY, waterMaxY } = analysis;
  const buf = ensureFrameBuffer(width, height);
  if (!buf) return;

  const out = buf.img.data;
  const { base, foliage, sunlitSurface, night, dawn, dusk } = luts;
  const skySpan = Math.max(1, skyMaxY - skyMinY);
  const waterSpan = Math.max(1, waterMaxY - waterMinY);

  // Precompute cloud lighting palette for this frame (dawn coral, midday cream, dusk copper, night silver-indigo)
  const cloudWarm = Math.max(dawn * 0.85, dusk);
  let cloudLitR = lerp(240, 246, cloudWarm);
  let cloudLitG = lerp(230, 174, cloudWarm);
  let cloudLitB = lerp(208, 132, cloudWarm);
  let cloudShadR = lerp(172, 132, cloudWarm);
  let cloudShadG = lerp(180, 96, cloudWarm);
  let cloudShadB = lerp(184, 114, cloudWarm);

  if (stormy) {
    cloudLitR = lerp(cloudLitR, 112, 0.72);
    cloudLitG = lerp(cloudLitG, 126, 0.72);
    cloudLitB = lerp(cloudLitB, 138, 0.72);
    cloudShadR = lerp(cloudShadR, 58, 0.76);
    cloudShadG = lerp(cloudShadG, 70, 0.76);
    cloudShadB = lerp(cloudShadB, 82, 0.76);
  }
  if (night > 0.01) {
    cloudLitR = lerp(cloudLitR, 76, night * 0.86);
    cloudLitG = lerp(cloudLitG, 94, night * 0.86);
    cloudLitB = lerp(cloudLitB, 124, night * 0.86);
    cloudShadR = lerp(cloudShadR, 34, night * 0.9);
    cloudShadG = lerp(cloudShadG, 44, night * 0.9);
    cloudShadB = lerp(cloudShadB, 66, night * 0.9);
  }

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    const bayerRow = (y & 3) << 2;

    // Precompute vertical sky coordinate for this scanline
    const rawNy = Math.max(0, Math.min(1, (y - skyMinY) / skySpan));
    const skyContinuous = sampleSkyRowColor(light, rawNy);
    // Dithered banded sky sample (9 crisp 16-bit bands)
    const bandT = rawNy * 8;
    const bandA = sampleSkyRowColor(light, Math.floor(bandT) / 8);
    const bandB = sampleSkyRowColor(light, Math.min(1, (Math.floor(bandT) + 1) / 8));
    const bandFrac = bandT - Math.floor(bandT);

    // Precompute reflected sky row for water pixels (horizon near top of lake, deeper zenith near bottom)
    const waterNy = Math.max(0, Math.min(1, (y - waterMinY) / waterSpan));
    const reflSky = sampleSkyRowColor(light, 1 - waterNy * 0.75);

    for (let x = 0; x < width; x++) {
      const i = rowOff + x;
      const mask = regionMask[i]!;
      const pIdx = paletteIdx[i]!;
      const lo = pIdx * 3;
      const o = i * 4;

      if (mask & BIT_SKY) {
        if (mask & BIT_VEGETATION) {
          // Outdoor trees glimpsed through interior windows (e.g. school_corridor)
          out[o] = foliage[lo]!;
          out[o + 1] = foliage[lo + 1]!;
          out[o + 2] = foliage[lo + 2]!;
          out[o + 3] = 255;
          continue;
        }

        const dither = BAYER4[bayerRow | (x & 3)]!;
        const pickUpper = bandFrac + dither * 0.82 >= 0.5;
        const ditheredR = pickUpper ? bandB.r : bandA.r;
        const ditheredG = pickUpper ? bandB.g : bandA.g;
        const ditheredB = pickUpper ? bandB.b : bandA.b;

        // Blend 58% crisp Bayer-banded sky + 42% continuous sky for smooth 60fps transitions
        let sr = ditheredR * 0.58 + skyContinuous.r * 0.42;
        let sg = ditheredG * 0.58 + skyContinuous.g * 0.42;
        let sb = ditheredB * 0.58 + skyContinuous.b * 0.42;

        if (mask & BIT_CLOUD) {
          // Preserve painted cloud texture with dynamic dawn/dusk/night cloud shading
          const entry = HOPPER_40[pIdx]!;
          const cLuma = Math.max(0, Math.min(1, (entry.luma - 0.42) / 0.48));
          const cr = lerp(cloudShadR, cloudLitR, cLuma);
          const cg = lerp(cloudShadG, cloudLitG, cLuma);
          const cb = lerp(cloudShadB, cloudLitB, cLuma);
          const cloudBlend = lerp(0.76, 0.52, night);
          sr = lerp(sr, cr, cloudBlend);
          sg = lerp(sg, cg, cloudBlend);
          sb = lerp(sb, cb, cloudBlend);
        } else if (mask & BIT_WINDOW_GLASS) {
          // Subtle warm interior window-glass reflection over outside sky during bright day
          const glassBlend = lerp(0.84, 0.94, night);
          sr = lerp(base[lo]!, sr, glassBlend);
          sg = lerp(base[lo + 1]!, sg, glassBlend);
          sb = lerp(base[lo + 2]!, sb, glassBlend);
        }

        out[o] = clampByte(sr);
        out[o + 1] = clampByte(sg);
        out[o + 2] = clampByte(sb);
        out[o + 3] = 255;
        continue;
      }

      if (mask & BIT_WATER) {
        const entry = HOPPER_40[pIdx]!;
        // Bright open water reflects the sky strongly; darker reflected bank silhouettes preserve depth
        const reflStrength = smoothstep((entry.luma - 0.25) / 0.55) * lerp(0.54, 0.68, Math.max(night, dusk));
        let wr = lerp(base[lo]!, reflSky.r * 0.92, reflStrength);
        let wg = lerp(base[lo + 1]!, reflSky.g * 0.94, reflStrength);
        let wb = lerp(base[lo + 2]!, reflSky.b * 1.02, reflStrength);
        // Subtle cool icy sheen in deep winter
        if (luts.winterAmount > 0.05) {
          const ice = luts.winterAmount * 0.22 * (1 - night * 0.4);
          wr = lerp(wr, 198, ice);
          wg = lerp(wg, 214, ice);
          wb = lerp(wb, 224, ice);
        }
        out[o] = clampByte(wr);
        out[o + 1] = clampByte(wg);
        out[o + 2] = clampByte(wb);
        out[o + 3] = 255;
        continue;
      }

      if (mask & BIT_VEGETATION) {
        out[o] = foliage[lo]!;
        out[o + 1] = foliage[lo + 1]!;
        out[o + 2] = foliage[lo + 2]!;
        out[o + 3] = 255;
        continue;
      }

      if (mask & BIT_SUNLIT_SURFACE) {
        out[o] = sunlitSurface[lo]!;
        out[o + 1] = sunlitSurface[lo + 1]!;
        out[o + 2] = sunlitSurface[lo + 2]!;
        out[o + 3] = 255;
        continue;
      }

      out[o] = base[lo]!;
      out[o + 1] = base[lo + 1]!;
      out[o + 2] = base[lo + 2]!;
      out[o + 3] = 255;
    }
  }

  buf.ctx.putImageData(buf.img, 0, 0);
  ctx.drawImage(buf.canvas, 0, 0);
}
