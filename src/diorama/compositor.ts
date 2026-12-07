/**
 * High-Detail 8-Layer Isometric Floating Cutaway 2D Pixel Compositor (480×360, zero mixels).
 *
 * Combines:
 *  - Pixelcore-baked 480×360 architectural isometric plates (quiet classical study, 14yo snowy station, 20yo autumn harbor)
 *  - Grounded autonomous living character AI (`character-ai.ts`) with zero vertical floating bob, walking across the
 *    rug and performing seated reading, desk writing, window gazing, and bookshelf browsing gestures
 *  - True 2:1 isometric persistent props (`isometric-props.ts`), antique wall clock, tent desk calendar, and
 *    muted Edward Hopper 4-season study vignettes (including realistic European spruce Christmas tree)
 *  - Simultaneous exterior & interior day/night lighting, particles & compressed time cues
 */

import { sampleCharacterMotion, type CharacterMotionSample } from './character-ai';
import { getSeasonFromProgress } from './clock';
import {
  isoPoint,
  ROOM_WINDOW_POLY,
  ROOM_WINDOW_RECT,
} from './hitboxes';
import {
  drawIsometricProp,
  drawIsometricTimeCues,
  drawQuietStudySeasonalDetails,
} from './isometric-props';
import {
  getSeasonPalette,
  lerpRgb,
  resolveEndingSeasonPreset,
  rgbToCss,
  sampleLighting,
  SEED_PALETTE,
} from './lighting';
import {
  bakeExteriorVacationBuffer,
  bakeExteriorWorldBuffer,
  bakeIsometricRoomBackBuffer,
  bakeIsometricRoomDeskBuffer,
  rasterizePixelBufToCanvas,
} from './pixelcore-scene';
import { getLoadedSprite, type DioramaSpriteKey } from './sprite-loader';
import {
  DIORAMA_HEIGHT,
  DIORAMA_WIDTH,
  type DioramaClockState,
  type DioramaSceneInput,
  type LightingSample,
  type SeasonCycleName,
  type SeasonPalette,
} from './types';

let cachedRoomBackPlate: HTMLCanvasElement | null = null;
let cachedRoomDeskPlate: HTMLCanvasElement | null = null;
let cachedVacationPlate: HTMLCanvasElement | null = null;
let cachedWorldPlate: HTMLCanvasElement | null = null;
let lastPlateBakeMs = 0;

function getRoomPlates(): { back: HTMLCanvasElement; desk: HTMLCanvasElement } {
  if (!cachedRoomBackPlate || !cachedRoomDeskPlate) {
    const t0 = performance.now();
    cachedRoomBackPlate = rasterizePixelBufToCanvas(bakeIsometricRoomBackBuffer(), [-0.65, -0.75]);
    cachedRoomDeskPlate = rasterizePixelBufToCanvas(bakeIsometricRoomDeskBuffer(), [-0.65, -0.75]);
    lastPlateBakeMs = Number((performance.now() - t0).toFixed(1));
  }
  return { back: cachedRoomBackPlate, desk: cachedRoomDeskPlate };
}

function getVacationPlate(): HTMLCanvasElement {
  if (!cachedVacationPlate) {
    cachedVacationPlate = rasterizePixelBufToCanvas(bakeExteriorVacationBuffer(), [-0.55, -0.80]);
  }
  return cachedVacationPlate;
}

function getWorldPlate(): HTMLCanvasElement {
  if (!cachedWorldPlate) {
    cachedWorldPlate = rasterizePixelBufToCanvas(bakeExteriorWorldBuffer(), [-0.70, -0.65]);
  }
  return cachedWorldPlate;
}

export function getPreRenderedBakeMs(): number {
  getRoomPlates();
  return lastPlateBakeMs;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}

/**
 * Pixel-stepped concentric circular glow (no harsh rectangular edges, no non-pixelated blur).
 */
function drawPixelHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  r: number,
  g: number,
  b: number,
  peakAlpha: number,
): void {
  const rings: readonly [number, number][] = [
    [1.0, peakAlpha * 0.30],
    [0.68, peakAlpha * 0.38],
    [0.38, peakAlpha * 0.45],
  ];
  for (const [scale, alpha] of rings) {
    const a = Math.max(2, Math.round(rx * scale));
    const bh = Math.max(2, Math.round(ry * scale));
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    for (let dy = -bh; dy <= bh; dy += 2) {
      const ratio = dy / bh;
      const span = Math.round(a * Math.sqrt(Math.max(0, 1 - ratio * ratio)));
      if (span > 0) {
        ctx.fillRect(Math.floor(cx - span), Math.floor(cy + dy), span * 2, 2);
      }
    }
  }
}

function drawBackdropAndFloatingShadow(
  ctx: CanvasRenderingContext2D,
  lighting: LightingSample,
  season: SeasonCycleName,
): void {
  const dayBase =
    season === 'spring'
      ? { r: 64, g: 78, b: 75 }
      : season === 'summer'
        ? { r: 46, g: 64, b: 62 }
        : season === 'autumn'
          ? { r: 68, g: 56, b: 52 }
          : { r: 54, g: 64, b: 74 };
  const nightBase = { r: 20, g: 24, b: 28 };

  const topCol = lerpRgb(nightBase, dayBase, lighting.daylight * 0.85 + 0.12);
  const botCol = lerpRgb(
    { r: 14, g: 18, b: 20 },
    {
      r: Math.max(0, dayBase.r - 18),
      g: Math.max(0, dayBase.g - 18),
      b: Math.max(0, dayBase.b - 14),
    },
    lighting.daylight * 0.8 + 0.15,
  );

  const bands = 14;
  const bandH = Math.ceil(DIORAMA_HEIGHT / bands);
  for (let i = 0; i < bands; i++) {
    const col = lerpRgb(topCol, botCol, i / (bands - 1));
    px(ctx, 0, i * bandH, DIORAMA_WIDTH, bandH + 1, rgbToCss(col));
  }

  // Grounding floating diamond drop shadow beneath the beveled plinth
  ctx.save();
  ctx.fillStyle = 'rgba(10, 13, 15, 0.38)';
  ctx.beginPath();
  ctx.moveTo(240, 186);
  ctx.lineTo(400, 266);
  ctx.lineTo(240, 346);
  ctx.lineTo(80, 266);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSkyAndCelestial(
  ctx: CanvasRenderingContext2D,
  bounds: { x: number; y: number; w: number; h: number },
  lighting: LightingSample,
  elapsedSec: number,
  reducedMotion: boolean,
): void {
  const bands = 12;
  const bandH = Math.ceil(bounds.h / bands);
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const col =
      t < 0.5
        ? lerpRgb(lighting.skyTop, lighting.skyMid, t * 2)
        : lerpRgb(lighting.skyMid, lighting.skyHorizon, (t - 0.5) * 2);
    px(ctx, bounds.x, bounds.y + i * bandH, bounds.w, bandH + 1, rgbToCss(col));
  }

  if (lighting.starAlpha > 0.04) {
    const starCoords: readonly [number, number][] = [
      [0.12, 0.14],
      [0.26, 0.24],
      [0.39, 0.12],
      [0.52, 0.21],
      [0.65, 0.15],
      [0.78, 0.24],
      [0.88, 0.14],
      [0.20, 0.38],
      [0.58, 0.34],
      [0.84, 0.33],
    ];
    starCoords.forEach(([sx, sy], idx) => {
      const twinkle = reducedMotion
        ? 0.85
        : 0.65 + 0.35 * Math.sin(elapsedSec * 1.4 + idx * 1.9);
      const alpha = lighting.starAlpha * twinkle;
      px(
        ctx,
        bounds.x + sx * bounds.w,
        bounds.y + sy * bounds.h * 0.72,
        2,
        2,
        `rgba(233, 223, 200, ${alpha.toFixed(3)})`,
      );
    });
  }

  if (lighting.sunAltitude > 0.02) {
    const sx = bounds.x + bounds.w * (0.12 + lighting.sunX * 0.76);
    const sy = bounds.y + bounds.h * (0.72 - lighting.sunAltitude * 0.54);
    const sunColor = lighting.goldenHour > 0.45 ? '#E6B27A' : SEED_PALETTE.morningPlaster;
    px(ctx, sx - 6, sy - 6, 13, 13, 'rgba(233, 223, 200, 0.20)');
    px(ctx, sx - 3, sy - 3, 7, 7, sunColor);
    px(ctx, sx - 2, sy - 4, 5, 9, sunColor);
    px(ctx, sx - 4, sy - 2, 9, 5, sunColor);
  }

  if (lighting.moonAltitude > 0.02) {
    const mx = bounds.x + bounds.w * (0.14 + lighting.moonX * 0.72);
    const my = bounds.y + bounds.h * (0.70 - lighting.moonAltitude * 0.52);
    px(ctx, mx - 3, my - 3, 7, 7, '#E9DFC8');
    px(ctx, mx, my - 3, 4, 6, rgbToCss(lighting.skyTop));
  }
}

/**
 * High-detail 480×360 growing tree outside the angled 12-pane window (ages 8 → 30 × 4 seasons).
 */
function drawGrowingTree(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  growthStage: 0 | 1 | 2 | 3 | 4,
  palette: SeasonPalette,
  lighting: LightingSample,
): void {
  const trunkH = [20, 30, 42, 54, 64][growthStage]!;
  const trunkW = [3, 5, 7, 9, 11][growthStage]!;
  const canopyR = [11, 17, 23, 30, 36][growthStage]!;

  const trunkShadow = lighting.nightFactor > 0.6 ? '#1A1818' : '#3E2D22';
  const trunkMid = lighting.nightFactor > 0.6 ? '#2A2523' : '#5F4737';
  const trunkHi = lighting.nightFactor > 0.6 ? '#3D3531' : '#85654E';

  px(ctx, baseX - Math.floor(trunkW / 2) - 2, baseY - 4, trunkW + 4, 4, trunkShadow);
  px(ctx, baseX - Math.floor(trunkW / 2), baseY - trunkH, trunkW, trunkH, trunkMid);
  px(ctx, baseX - Math.floor(trunkW / 2), baseY - trunkH, 2, trunkH, trunkHi);
  px(ctx, baseX + Math.floor(trunkW / 2) - 1, baseY - trunkH, 2, trunkH, trunkShadow);

  const cy = baseY - trunkH - Math.floor(canopyR * 0.25);

  if (palette.season === 'winter') {
    px(ctx, baseX - Math.round(canopyR * 0.62), cy + 4, Math.round(canopyR * 1.24), 3, trunkShadow);
    px(ctx, baseX - Math.round(canopyR * 0.45), cy - 8, Math.round(canopyR * 0.9), 3, trunkMid);
    px(ctx, baseX - Math.round(canopyR * 0.56), cy + 2, Math.round(canopyR * 0.48), 2, '#DCE2E6');
    px(ctx, baseX + 2, cy - 10, Math.round(canopyR * 0.42), 2, '#DCE2E6');
    return;
  }

  const shadow = lighting.nightFactor > 0.62 ? SEED_PALETTE.deepNight : palette.foliageShadow;
  const mid = lighting.nightFactor > 0.62 ? SEED_PALETTE.forestDark : palette.foliagePrimary;
  const hi = lighting.nightFactor > 0.62 ? palette.foliagePrimary : palette.foliageHighlight;

  const lobes: readonly [number, number, number, number][] = [
    [-0.46, 0.16, 0.72, 0.54],
    [0.44, 0.12, 0.70, 0.52],
    [0.0, -0.10, 0.86, 0.68],
    [-0.26, -0.42, 0.62, 0.48],
    [0.26, -0.36, 0.58, 0.44],
  ];
  for (const [ox, oy, rw, rh] of lobes) {
    px(
      ctx,
      baseX + ox * canopyR - rw * canopyR,
      cy + oy * canopyR - rh * canopyR + 3,
      rw * canopyR * 2,
      rh * canopyR * 2,
      shadow,
    );
  }
  for (const [ox, oy, rw, rh] of lobes) {
    px(
      ctx,
      baseX + ox * canopyR - rw * canopyR * 0.9,
      cy + oy * canopyR - rh * canopyR * 0.9,
      rw * canopyR * 1.8,
      rh * canopyR * 1.7,
      mid,
    );
  }
  for (const [ox, oy] of [
    [-0.36, -0.48],
    [0.05, -0.56],
    [-0.52, -0.10],
    [0.24, -0.36],
  ] as const) {
    px(
      ctx,
      baseX + ox * canopyR,
      cy + oy * canopyR,
      Math.max(4, Math.round(canopyR * 0.40)),
      Math.max(3, Math.round(canopyR * 0.28)),
      hi,
    );
  }

  if (palette.season === 'spring' || palette.season === 'autumn') {
    const spots: readonly [number, number][] = [
      [-0.52, -0.30],
      [-0.14, -0.54],
      [0.34, -0.26],
      [-0.24, 0.06],
      [0.46, 0.12],
      [0.08, -0.18],
      [-0.38, -0.12],
    ];
    for (const [ox, oy] of spots) {
      px(ctx, baseX + ox * canopyR, cy + oy * canopyR, 3, 3, palette.accentColor);
    }
  }
}

function drawExteriorThroughIsometricWindow(
  ctx: CanvasRenderingContext2D,
  input: DioramaSceneInput,
  clock: DioramaClockState,
  palette: SeasonPalette,
  lighting: LightingSample,
): void {
  const win = ROOM_WINDOW_RECT;
  ctx.save();
  ctx.beginPath();
  ROOM_WINDOW_POLY.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.clip();

  drawSkyAndCelestial(ctx, win, lighting, clock.elapsedSec, clock.reducedMotion);

  const hillFar = lighting.nightFactor > 0.55 ? '#22292E' : '#53645B';
  const hillNear =
    palette.season === 'winter'
      ? lighting.nightFactor > 0.55
        ? '#586775'
        : '#CBD4DA'
      : lighting.nightFactor > 0.55
        ? '#1A2221'
        : '#3C4D43';

  px(ctx, win.x, win.y + 72, win.w, 60, hillFar);
  px(ctx, win.x + 8, win.y + 66, 40, 10, hillFar);
  px(ctx, win.x + 54, win.y + 68, 38, 10, hillFar);
  px(ctx, win.x, win.y + 88, win.w, 46, hillNear);

  // Distant village rooftops + auto-igniting night windows
  const roofCol = lighting.nightFactor > 0.5 ? '#191D22' : '#4A4346';
  const houses = [
    { x: win.x + 8, y: win.y + 78, w: 18, h: 18 },
    { x: win.x + 30, y: win.y + 82, w: 15, h: 15 },
  ];
  for (const h of houses) {
    px(ctx, h.x, h.y, h.w, h.h, roofCol);
    if (lighting.lampGlow > 0.05) {
      const g = `rgba(244, 206, 130, ${(lighting.lampGlow * 0.94).toFixed(3)})`;
      px(ctx, h.x + 3, h.y + 4, 3, 3, g);
      px(ctx, h.x + h.w - 6, h.y + 4, 3, 3, g);
    }
  }

  // Distant glowing streetlamp
  const lx = win.x + 48;
  const ly = win.y + 76;
  px(ctx, lx, ly, 2, 16, '#272C30');
  if (lighting.lampGlow > 0.05) {
    px(ctx, lx - 5, ly - 3, 11, 9, `rgba(244, 200, 122, ${(lighting.lampGlow * 0.28).toFixed(3)})`);
    px(ctx, lx - 1, ly, 4, 3, `rgba(255, 228, 160, ${(lighting.lampGlow * 0.95).toFixed(3)})`);
  }

  drawGrowingTree(ctx, win.x + 66, win.y + 112, input.treeGrowthStage, palette, lighting);

  ctx.restore();
}

/**
 * Layer 5: Grounded 4-stage growing virtual child powered by bespoke PixelLab pose sprites.
 *
 * - Strictly ZERO vertical floating bob and ZERO walking/sliding animation.
 * - Quietly changes position between seated sofa reading, seated desk writing,
 *   window gazing, and bookshelf browsing like passing moments in a living study.
 */
function selectCharacterSpriteKey(
  growthStage: 0 | 1 | 2 | 3,
  pose: CharacterMotionSample['pose'],
): DioramaSpriteKey {
  const isAdult = growthStage >= 2;
  switch (pose) {
    case 'sofa_read':
      return isAdult ? 'char_sit_read_adult' : 'char_sit_read_child';
    case 'desk_write':
      return isAdult ? 'char_sit_desk_adult' : 'char_sit_desk_child';
    case 'window_gaze':
    case 'bookshelf_browse':
      return isAdult ? 'char_back_window_adult' : 'char_back_window_child';
    case 'stand_calm':
    default:
      return `char_stage_${growthStage}`;
  }
}

interface CharacterSpriteMetrics {
  readonly w: number;
  readonly h: number;
  /** Visible non-transparent figure height (bottom of shoes to crown of hair, ignoring top padding) */
  readonly contentH: number;
  /** Horizontal pixel center of shoes/hips in native sprite coordinates */
  readonly anchorX: number;
}

const CHARACTER_SPRITE_METRICS: Partial<Record<DioramaSpriteKey, CharacterSpriteMetrics>> = {
  char_back_window_child: { w: 48, h: 64, contentH: 53, anchorX: 24.8 },
  char_back_window_adult: { w: 54, h: 70, contentH: 62, anchorX: 28.9 },
  char_sit_read_child: { w: 48, h: 56, contentH: 38, anchorX: 24.5 },
  char_sit_read_adult: { w: 52, h: 60, contentH: 57, anchorX: 28.5 },
  char_sit_desk_child: { w: 48, h: 56, contentH: 47, anchorX: 26.5 },
  char_sit_desk_adult: { w: 52, h: 60, contentH: 50, anchorX: 27.5 },
  char_stage_0: { w: 48, h: 64, contentH: 58, anchorX: 21.5 },
  char_stage_1: { w: 48, h: 64, contentH: 60, anchorX: 21.5 },
  char_stage_2: { w: 48, h: 64, contentH: 59, anchorX: 24.1 },
  char_stage_3: { w: 56, h: 72, contentH: 65, anchorX: 25.0 },
};

/**
 * Target visible figure heights per growth stage so head & body scale stay anatomically
 * consistent across EVERY room station (sofa, window, bookshelf, desk) with zero size jumps!
 */
const TARGET_VISIBLE_HEIGHT: readonly {
  readonly stand: number;
  readonly sitRead: number;
  readonly sitDesk: number;
}[] = [
  { stand: 46, sitRead: 37, sitDesk: 37 }, // Stage 0: 8–10yo child
  { stand: 50, sitRead: 40, sitDesk: 40 }, // Stage 1: 12–14yo teen
  { stand: 56, sitRead: 50, sitDesk: 45 }, // Stage 2: 16–24yo youth
  { stand: 60, sitRead: 53, sitDesk: 48 }, // Stage 3: 30yo adult philosopher
];

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  growthStage: 0 | 1 | 2 | 3,
  motion: CharacterMotionSample,
  palette: SeasonPalette,
  lighting: LightingSample,
): void {
  const cx = Math.round(motion.screenX);
  // Natural seated cushion elevation at the study desk so forearms & pen rest clearly above the blotter
  // while legs stay tucked cleanly behind the foreground desk plate
  const deskSeatLift = motion.pose === 'desk_write' ? (growthStage <= 1 ? 6 : 3) : 0;
  const feetY = Math.round(motion.screenY - deskSeatLift);

  ctx.save();
  ctx.globalAlpha = motion.fadeAlpha;

  // Grounded elliptical floor contact shadow (omitted at desk_write where legs tuck under table)
  if (motion.pose !== 'desk_write') {
    ctx.fillStyle = motion.isSeated ? 'rgba(14, 15, 16, 0.28)' : 'rgba(14, 15, 16, 0.36)';
    ctx.beginPath();
    ctx.ellipse(
      cx + (motion.isSeated ? 2 : 0),
      feetY - 1,
      motion.isSeated ? 9 : 11,
      motion.isSeated ? 4 : 5,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  const spriteKey = selectCharacterSpriteKey(growthStage, motion.pose);
  const sprite = getLoadedSprite(spriteKey);

  if (sprite) {
    const metrics = CHARACTER_SPRITE_METRICS[spriteKey] ?? {
      w: sprite.naturalWidth || 48,
      h: sprite.naturalHeight || 64,
      contentH: sprite.naturalHeight || 56,
      anchorX: (sprite.naturalWidth || 48) / 2,
    };
    const targets = TARGET_VISIBLE_HEIGHT[growthStage]!;
    const targetH =
      motion.pose === 'sofa_read'
        ? targets.sitRead
        : motion.pose === 'desk_write'
          ? targets.sitDesk
          : targets.stand;

    // Strict UNIFORM scale factor calibrated to actual visible figure height (zero squash/stretch or size jumps!)
    const scale = targetH / metrics.contentH;
    const dw = Math.round(metrics.w * scale);
    const dh = Math.round(metrics.h * scale);
    const anchorOffsetX = Math.round(metrics.anchorX * scale);
    const drawY = Math.round(feetY - dh);

    ctx.imageSmoothingEnabled = false;
    ctx.translate(cx, 0);
    if (motion.flipX) {
      ctx.scale(-1, 1);
    }

    ctx.drawImage(sprite, -anchorOffsetX, drawY, dw, dh);

    // Quiet micro-gesture life cues while seated (subtle page turn glint / gentle pen stroke)
    if (motion.pose === 'sofa_read' && motion.gesturePulse > 0.84) {
      px(ctx, 4, drawY + Math.round(dh * 0.48), 3, 2, 'rgba(245, 240, 224, 0.85)');
    } else if (motion.pose === 'desk_write') {
      const penShift = motion.gesturePulse > 0.5 ? 1 : 0;
      px(ctx, Math.round(dw * 0.16) + penShift, drawY + Math.round(dh * 0.52), 2, 1, '#2B241E');
    }

    ctx.restore();
    return;
  }

  // Crisp grounded fallback silhouette if running in headless test / pre-load frame
  const bodyH = [16, 20, 24, 28][growthStage]!;
  const legH = motion.isSeated ? [8, 10, 12, 14][growthStage]! : [12, 15, 18, 20][growthStage]!;
  const headW = [14, 15, 16, 16][growthStage]!;
  const headH = [13, 13, 14, 14][growthStage]!;
  const shoulderW = [16, 18, 20, 22][growthStage]!;
  const torsoTop = feetY - legH - bodyH;

  px(ctx, cx - 6, feetY - legH, 5, legH, '#2B3135');
  px(ctx, cx + 1, feetY - legH, 5, legH, '#23282C');
  px(ctx, cx - Math.floor(shoulderW / 2), torsoTop, shoulderW, bodyH, palette.outfitPrimary);
  px(ctx, cx - Math.floor(headW / 2), torsoTop - headH, headW, headH, '#DFBE9D');
  px(ctx, cx - Math.floor(headW / 2) - 1, torsoTop - headH - 2, headW + 2, 5, '#241F1E');
  if (lighting.nightFactor <= 0.56 && motion.pose === 'sofa_read') {
    px(ctx, cx - 2, torsoTop + 7, 10, 7, '#E9DFC8');
  }
  ctx.restore();
}

/**
 * Layer 6: Simultaneous Edward Hopper dynamic lighting —
 * angled isometric sunbeam + ambient day/night multiply + 3 warm room lamps + seasonal Christmas/candle glow!
 */
function drawDynamicLighting(
  ctx: CanvasRenderingContext2D,
  lighting: LightingSample,
  isRoom: boolean,
  season: SeasonCycleName,
  elapsedSec: number,
  reducedMotion: boolean,
): void {
  if (isRoom && lighting.sunbeamAlpha > 0.02) {
    const shift = Math.round(lighting.sunbeamSkewPx * 0.95);
    const wBL = isoPoint(0, 0.76, 0.28);
    const wBR = isoPoint(0, 0.22, 0.28);
    ctx.save();
    ctx.fillStyle = rgbToCss(lighting.sunbeamColor, lighting.sunbeamAlpha * 0.92);
    ctx.beginPath();
    ctx.moveTo(wBL[0], wBL[1]);
    ctx.lineTo(wBR[0], wBR[1]);
    ctx.lineTo(wBR[0] + 96 + shift, wBR[1] + 74);
    ctx.lineTo(wBL[0] + 82 + shift, wBL[1] + 64);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = rgbToCss(lighting.interiorTint, lighting.interiorTintAlpha * 0.90);
  ctx.fillRect(0, 0, DIORAMA_WIDTH, DIORAMA_HEIGHT);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (lighting.lampGlow > 0.02) {
    const g = lighting.lampGlow;
    if (isRoom) {
      // 1. Classical antique-brass floor reading lamp beside the reading armchair (`u: 0.16, v: 0.87`)
      const floorLamp = isoPoint(0.16, 0.87, 0.44);
      // 2. Emerald-shaded brass banker's table lamp on back-left corner of study table (`u: 0.535, v: 0.41`)
      const tableLamp = isoPoint(0.535, 0.41, 0.34);

      const drawLampHalo = (lx: number, ly: number, rX: number, rY: number, coneH: number) => {
        ctx.fillStyle = `rgba(244, 196, 118, ${(g * 0.10).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(lx - 7, ly);
        ctx.lineTo(lx + 7, ly);
        ctx.lineTo(lx + rX * 0.76, ly + coneH);
        ctx.lineTo(lx - rX * 0.76, ly + coneH);
        ctx.closePath();
        ctx.fill();
        drawPixelHalo(ctx, lx, ly + Math.round(rY * 0.35), Math.round(rX * 0.92), Math.round(rY * 1.12), 244, 196, 118, g * 0.23);
      };

      drawLampHalo(floorLamp[0], floorLamp[1], 36, 28, 52);
      drawLampHalo(tableLamp[0], tableLamp[1], 38, 26, 46);
    } else {
      const extLamp = isoPoint(0.60, 0.26, 0.45);
      drawPixelHalo(ctx, extLamp[0], extLamp[1] + 6, 42, 36, 244, 196, 118, g * 0.28);
    }
  }

  // Restrained warm accent light pools: Winter European spruce fairy glow & Autumn beeswax taper candle
  if (isRoom && season === 'winter') {
    const treePos = isoPoint(0.86, 0.79, 0.0);
    const glowStrength = 0.14 + lighting.lampGlow * 0.14;
    const pulse = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(elapsedSec * 2.0);
    drawPixelHalo(ctx, treePos[0], treePos[1] - 32, 32, 36, 255, 214, 136, glowStrength * pulse);
  } else if (isRoom && season === 'autumn') {
    const candleBase = isoPoint(0.89, 0.77, 0.16);
    const flicker = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(elapsedSec * 4.8);
    const glowStrength = (0.10 + lighting.lampGlow * 0.12) * flicker;
    drawPixelHalo(ctx, candleBase[0], candleBase[1] - 17, 16, 16, 255, 198, 118, glowStrength);
  }

  ctx.restore();
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  season: SeasonCycleName,
  palette: SeasonPalette,
  lighting: LightingSample,
  elapsedSec: number,
  reducedMotion: boolean,
  fullExterior: boolean,
): void {
  const t = reducedMotion ? 0 : elapsedSec;

  if (fullExterior) {
    const count = palette.isRainy ? 34 : 24;
    for (let i = 0; i < count; i++) {
      const seedX = (i * 53 + 19) % DIORAMA_WIDTH;
      const seedY = (i * 41 + 13) % DIORAMA_HEIGHT;
      if (season === 'winter') {
        const sx =
          ((seedX + Math.sin(t * 0.9 + i) * 7) % DIORAMA_WIDTH + DIORAMA_WIDTH) % DIORAMA_WIDTH;
        const sy = (seedY + t * 18) % DIORAMA_HEIGHT;
        px(ctx, sx, sy, 3, 3, 'rgba(236, 240, 244, 0.88)');
      } else {
        const sx =
          ((seedX + t * 14 + Math.sin(t * 1.3 + i) * 8) % DIORAMA_WIDTH + DIORAMA_WIDTH) %
          DIORAMA_WIDTH;
        const sy = (seedY + t * 20) % DIORAMA_HEIGHT;
        px(ctx, sx, sy, 4, 3, palette.particleColor);
      }
    }
    return;
  }

  const win = ROOM_WINDOW_RECT;
  ctx.save();
  ctx.beginPath();
  ROOM_WINDOW_POLY.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.clip();

  const count = palette.isRainy ? 24 : 16;
  for (let i = 0; i < count; i++) {
    const seedX = (i * 37 + 9) % win.w;
    const seedY = (i * 29 + 7) % win.h;
    if (palette.isRainy) {
      const rx = win.x + ((seedX - t * 32) % win.w + win.w) % win.w;
      const ry = win.y + ((seedY + t * 120) % win.h);
      px(ctx, rx, ry, 2, 7, 'rgba(182, 197, 206, 0.65)');
    } else if (season === 'spring' || season === 'autumn') {
      const driftX = Math.sin(t * 1.4 + i) * 6;
      const pxX = win.x + ((seedX + t * 12 + driftX) % win.w + win.w) % win.w;
      const pxY = win.y + ((seedY + t * 16) % win.h);
      px(ctx, pxX, pxY, season === 'autumn' ? 4 : 3, 3, palette.particleColor);
    } else if (season === 'winter') {
      const swayX = Math.sin(t * 0.9 + i * 1.3) * 5;
      const pxX = win.x + ((seedX + swayX) % win.w + win.w) % win.w;
      const pxY = win.y + ((seedY + t * 15) % win.h);
      px(ctx, pxX, pxY, 3, 3, 'rgba(236, 240, 244, 0.90)');
    }
  }
  ctx.restore();

  // Gentle snowflakes / petals drifting subtly outside the floating cutaway box in winter/spring
  if (season === 'winter' || season === 'spring') {
    for (let i = 0; i < 10; i++) {
      const ox = ((i * 59 + 23 + Math.sin(t * 0.8 + i) * 8) % DIORAMA_WIDTH + DIORAMA_WIDTH) % DIORAMA_WIDTH;
      const oy = (i * 37 + t * 12) % DIORAMA_HEIGHT;
      // Only draw outside the inner room core for clean framing atmosphere
      if (ox < 84 || ox > 396 || oy < 42) {
        px(
          ctx,
          ox,
          oy,
          2,
          2,
          season === 'winter' ? 'rgba(236, 240, 244, 0.55)' : 'rgba(229, 197, 192, 0.55)',
        );
      }
    }
  }

  // Interior floating dust motes catching daytime window sunbeam
  if (lighting.sunbeamAlpha > 0.1) {
    for (let i = 0; i < 10; i++) {
      const mx = 152 + ((i * 23 + t * 5) % 136);
      const my = 160 + ((i * 13 + Math.sin(t + i) * 6) % 72);
      px(
        ctx,
        mx,
        my,
        2,
        2,
        `rgba(233, 223, 200, ${(lighting.sunbeamAlpha * 1.35).toFixed(3)})`,
      );
    }
  }
}

export function renderDioramaFrame(
  ctx: CanvasRenderingContext2D,
  clock: DioramaClockState,
  input: DioramaSceneInput,
): void {
  ctx.imageSmoothingEnabled = false;

  const endingPreset = input.endingSeason ? resolveEndingSeasonPreset(input.endingSeason) : null;
  const season: SeasonCycleName =
    endingPreset?.season ?? getSeasonFromProgress(clock.seasonProgress);
  const stormy = Boolean(input.stormyEvening);
  const lighting = sampleLighting(clock.timeOfDay, season);
  const palette = getSeasonPalette(season, stormy);
  const motion = sampleCharacterMotion(
    input.scene,
    clock.elapsedSec,
    clock.timeOfDay,
    clock.reducedMotion,
  );

  if (input.scene === 'exterior_vacation' || input.scene === 'exterior_world') {
    drawSkyAndCelestial(
      ctx,
      { x: 0, y: 0, w: DIORAMA_WIDTH, h: DIORAMA_HEIGHT },
      lighting,
      clock.elapsedSec,
      clock.reducedMotion,
    );
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 15, 0.34)';
    ctx.beginPath();
    ctx.moveTo(240, 186);
    ctx.lineTo(400, 266);
    ctx.lineTo(240, 346);
    ctx.lineTo(80, 266);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const plate = input.scene === 'exterior_vacation' ? getVacationPlate() : getWorldPlate();
    ctx.drawImage(plate, 0, 0);

    drawCharacter(ctx, input.characterGrowthStage, motion, palette, lighting);

    drawDynamicLighting(ctx, lighting, false, season, clock.elapsedSec, clock.reducedMotion);
    drawParticles(ctx, season, palette, lighting, clock.elapsedSec, clock.reducedMotion, true);
    return;
  }

  // Main 480×360 Isometric Floating Cutaway Quiet Study Room (true back → character → foreground desk order!)
  const { back: roomBackPlate, desk: roomDeskPlate } = getRoomPlates();
  drawBackdropAndFloatingShadow(ctx, lighting, season);
  drawExteriorThroughIsometricWindow(ctx, input, clock, palette, lighting);
  ctx.drawImage(roomBackPlate, 0, 0);

  // Wall, shelf & window props sit behind the character and foreground study table
  for (const prop of input.props) {
    if (prop.slotId === 'slot_4' || prop.slotId === 'slot_6') continue;
    const highlighted =
      prop.slotId === input.hoveredSlotId || prop.slotId === input.activeSlotId;
    drawIsometricProp(ctx, prop, highlighted);
  }

  // Character sits cleanly on armchair, stands by window/bookcase, OR sits behind study table
  drawCharacter(ctx, input.characterGrowthStage, motion, palette, lighting);

  // Foreground study table & tabletop clutter occlude seated writer's legs naturally under the desk!
  ctx.drawImage(roomDeskPlate, 0, 0);

  // Tabletop props (slot_4 & slot_6), antique wall clock + desk calendar, and seasonal vignettes
  for (const prop of input.props) {
    if (prop.slotId !== 'slot_4' && prop.slotId !== 'slot_6') continue;
    const highlighted =
      prop.slotId === input.hoveredSlotId || prop.slotId === input.activeSlotId;
    drawIsometricProp(ctx, prop, highlighted);
  }

  drawIsometricTimeCues(ctx, clock, season);
  drawQuietStudySeasonalDetails(ctx, season, clock.elapsedSec, clock.reducedMotion, stormy);

  drawDynamicLighting(ctx, lighting, true, season, clock.elapsedSec, clock.reducedMotion);
  drawParticles(ctx, season, palette, lighting, clock.elapsedSec, clock.reducedMotion, false);
}
