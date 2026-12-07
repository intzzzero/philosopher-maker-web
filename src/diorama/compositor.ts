import type { PropSlotId, RoomPropState } from '../engine/types';
import { getSeasonFromProgress } from './clock';
import {
  CHARACTER_ANCHOR_RECT,
  DESK_CALENDAR_RECT,
  PROP_SLOT_HITBOXES_BY_ID,
  ROOM_WINDOW_RECT,
  WALL_CLOCK_CENTER,
} from './hitboxes';
import {
  getSeasonPalette,
  lerpRgb,
  resolveEndingSeasonPreset,
  rgbToCss,
  sampleLighting,
  SEED_PALETTE,
} from './lighting';
import {
  DIORAMA_HEIGHT,
  DIORAMA_WIDTH,
  type DioramaClockState,
  type DioramaSceneInput,
  type LightingSample,
  type SeasonCycleName,
  type SeasonPalette,
} from './types';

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

function drawSkyAndCelestial(
  ctx: CanvasRenderingContext2D,
  bounds: { x: number; y: number; w: number; h: number },
  lighting: LightingSample,
  elapsedSec: number,
  reducedMotion: boolean,
): void {
  const bands = 10;
  const bandH = Math.ceil(bounds.h / bands);
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const col =
      t < 0.5
        ? lerpRgb(lighting.skyTop, lighting.skyMid, t * 2)
        : lerpRgb(lighting.skyMid, lighting.skyHorizon, (t - 0.5) * 2);
    px(ctx, bounds.x, bounds.y + i * bandH, bounds.w, bandH + 1, rgbToCss(col));
  }

  // Stars at night (deterministic pixel positions)
  if (lighting.starAlpha > 0.04) {
    const starCoords: readonly [number, number][] = [
      [0.12, 0.14],
      [0.24, 0.28],
      [0.36, 0.12],
      [0.48, 0.22],
      [0.61, 0.16],
      [0.74, 0.26],
      [0.85, 0.14],
      [0.19, 0.42],
      [0.67, 0.38],
      [0.91, 0.32],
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
        1,
        1,
        `rgba(233, 223, 200, ${alpha.toFixed(3)})`,
      );
    });
  }

  // Sun arc
  if (lighting.sunAltitude > 0.02) {
    const sx = bounds.x + bounds.w * (0.1 + lighting.sunX * 0.8);
    const sy = bounds.y + bounds.h * (0.78 - lighting.sunAltitude * 0.62);
    const sunColor =
      lighting.goldenHour > 0.45 ? '#E6B27A' : SEED_PALETTE.morningPlaster;
    px(ctx, sx - 4, sy - 4, 8, 8, `rgba(233, 223, 200, 0.22)`);
    px(ctx, sx - 2, sy - 2, 5, 5, sunColor);
    px(ctx, sx - 1, sy - 3, 3, 7, sunColor);
    px(ctx, sx - 3, sy - 1, 7, 3, sunColor);
  }

  // Moon arc
  if (lighting.moonAltitude > 0.02) {
    const mx = bounds.x + bounds.w * (0.1 + lighting.moonX * 0.8);
    const my = bounds.y + bounds.h * (0.76 - lighting.moonAltitude * 0.58);
    px(ctx, mx - 2, my - 2, 5, 5, '#E9DFC8');
    px(ctx, mx, my - 2, 3, 4, rgbToCss(lighting.skyTop));
  }
}

function drawGrowingTree(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  growthStage: 0 | 1 | 2 | 3 | 4,
  palette: SeasonPalette,
  lighting: LightingSample,
): void {
  const trunkH = [18, 28, 40, 52, 62][growthStage]!;
  const trunkW = [3, 4, 6, 8, 10][growthStage]!;
  const canopyR = [9, 14, 21, 27, 33][growthStage]!;

  const trunkColor = lighting.nightFactor > 0.6 ? '#26211F' : '#5B4639';
  const trunkHighlight = lighting.nightFactor > 0.6 ? '#3A312D' : '#7B604C';

  // Trunk & roots
  px(ctx, baseX - Math.floor(trunkW / 2), baseY - trunkH, trunkW, trunkH, trunkColor);
  px(ctx, baseX - Math.floor(trunkW / 2), baseY - trunkH, 2, trunkH, trunkHighlight);

  // Main branches for older stages
  if (growthStage >= 2) {
    px(ctx, baseX - trunkW - 6, baseY - trunkH + 6, 8, 2, trunkColor);
    px(ctx, baseX + Math.floor(trunkW / 2), baseY - trunkH + 9, 9, 2, trunkColor);
  }

  const cy = baseY - trunkH - Math.floor(canopyR * 0.35);

  if (palette.season === 'winter') {
    // Bare branches + snow tufts
    const branchSpan = canopyR;
    px(ctx, baseX - branchSpan * 0.6, cy + 2, branchSpan * 1.2, 2, trunkColor);
    px(ctx, baseX - branchSpan * 0.4, cy - 6, branchSpan * 0.8, 2, trunkColor);
    px(ctx, baseX - branchSpan * 0.5, cy + 1, Math.max(4, branchSpan * 0.4), 1, '#DCE2E6');
    px(ctx, baseX + 2, cy - 7, Math.max(4, branchSpan * 0.35), 1, '#DCE2E6');
    return;
  }

  // Layered painterly pixel canopy clusters
  const shadow = lighting.nightFactor > 0.62 ? SEED_PALETTE.deepNight : palette.foliageShadow;
  const mid = lighting.nightFactor > 0.62 ? SEED_PALETTE.forestDark : palette.foliagePrimary;
  const hi = lighting.nightFactor > 0.62 ? palette.foliagePrimary : palette.foliageHighlight;

  px(ctx, baseX - canopyR, cy - Math.floor(canopyR * 0.55), canopyR * 2, Math.floor(canopyR * 1.1), shadow);
  px(
    ctx,
    baseX - Math.floor(canopyR * 0.85),
    cy - Math.floor(canopyR * 0.72),
    Math.floor(canopyR * 1.7),
    Math.floor(canopyR * 1.0),
    mid,
  );
  px(
    ctx,
    baseX - Math.floor(canopyR * 0.65),
    cy - Math.floor(canopyR * 0.82),
    Math.floor(canopyR * 1.15),
    Math.floor(canopyR * 0.55),
    hi,
  );

  // Spring blossoms or autumn bright leaves
  if (palette.season === 'spring' || palette.season === 'autumn') {
    const accent = palette.accentColor;
    const spots: readonly [number, number][] = [
      [-0.55, -0.45],
      [-0.15, -0.65],
      [0.32, -0.42],
      [-0.38, -0.1],
      [0.48, -0.15],
      [0.08, -0.25],
    ];
    for (const [ox, oy] of spots) {
      px(ctx, baseX + ox * canopyR, cy + oy * canopyR, 3, 2, accent);
    }
  }
}

function drawExteriorThroughWindow(
  ctx: CanvasRenderingContext2D,
  input: DioramaSceneInput,
  palette: SeasonPalette,
  lighting: LightingSample,
): void {
  const win = ROOM_WINDOW_RECT;
  // Distant hills
  const hillFar = lighting.nightFactor > 0.55 ? '#242B30' : '#536259';
  const hillNear = lighting.nightFactor > 0.55 ? '#1B2222' : '#3E4F45';
  const groundColor =
    palette.season === 'winter'
      ? lighting.nightFactor > 0.55
        ? '#596775'
        : '#CBD4DA'
      : hillNear;

  px(ctx, win.x, win.y + 56, win.w, 34, hillFar);
  px(ctx, win.x + 14, win.y + 51, 52, 8, hillFar);
  px(ctx, win.x + 76, win.y + 53, 48, 8, hillFar);
  px(ctx, win.x, win.y + 68, win.w, 22, groundColor);

  // Distant village rooftops + night windows
  const houses: readonly { x: number; w: number; h: number }[] = [
    { x: win.x + 8, w: 18, h: 14 },
    { x: win.x + 28, w: 14, h: 11 },
    { x: win.x + 98, w: 20, h: 15 },
  ];
  const roofColor = lighting.nightFactor > 0.5 ? '#1B1F24' : '#4A4346';
  for (const h of houses) {
    px(ctx, h.x, win.y + 68 - h.h, h.w, h.h, roofColor);
    if (lighting.lampGlow > 0.05) {
      const winGlow = `rgba(242, 204, 128, ${(lighting.lampGlow * 0.92).toFixed(3)})`;
      px(ctx, h.x + 4, win.y + 68 - h.h + 4, 3, 3, winGlow);
      px(ctx, h.x + h.w - 7, win.y + 68 - h.h + 4, 3, 3, winGlow);
    }
  }

  // Distant streetlamp along road
  const lampX = win.x + 56;
  const lampY = win.y + 56;
  px(ctx, lampX, lampY, 1, 14, '#2A2F33');
  px(ctx, lampX - 1, lampY, 3, 2, '#3B4246');
  if (lighting.lampGlow > 0.05) {
    px(
      ctx,
      lampX - 4,
      lampY - 2,
      9,
      8,
      `rgba(240, 198, 122, ${(lighting.lampGlow * 0.25).toFixed(3)})`,
    );
    px(
      ctx,
      lampX - 1,
      lampY + 1,
      3,
      2,
      `rgba(255, 226, 156, ${(lighting.lampGlow * 0.95).toFixed(3)})`,
    );
  }

  // Iconic growing tree outside window (right-center of window view)
  drawGrowingTree(
    ctx,
    win.x + 82,
    win.y + 84,
    input.treeGrowthStage,
    palette,
    lighting,
  );
}

function drawRoomBaseAndSeasonalInterior(
  ctx: CanvasRenderingContext2D,
  season: SeasonCycleName,
  lighting: LightingSample,
  elapsedSec: number,
  reducedMotion: boolean,
  stormy: boolean,
): void {
  const win = ROOM_WINDOW_RECT;

  // Back plaster wall around window
  const wallBase = '#CFC2A3';
  const wallShade = '#B8A889';
  const wainscot = '#7E604A';
  const floorBase = '#6F523E';
  const floorPlank = '#5B4231';

  // Top & side walls
  px(ctx, 0, 0, DIORAMA_WIDTH, win.y, wallBase);
  px(ctx, 0, win.y, win.x, 102, wallBase);
  px(ctx, win.x + win.w, win.y, DIORAMA_WIDTH - (win.x + win.w), 102, wallBase);
  px(ctx, win.x, win.y + win.h, win.w, 12, wallShade);

  // Subtle vertical corner shading (Hopper quietness)
  px(ctx, 0, 0, 16, 122, 'rgba(30, 36, 35, 0.14)');
  px(ctx, DIORAMA_WIDTH - 14, 0, 14, 122, 'rgba(30, 36, 35, 0.14)');

  // Wainscoting & timber floor
  px(ctx, 0, 118, DIORAMA_WIDTH, 10, wainscot);
  px(ctx, 0, 118, DIORAMA_WIDTH, 2, '#997458');
  px(ctx, 0, 128, DIORAMA_WIDTH, 52, floorBase);
  for (let fy = 136; fy < 180; fy += 10) {
    px(ctx, 0, fy, DIORAMA_WIDTH, 1, floorPlank);
  }

  // Window casing, mullions, sill
  px(ctx, win.x - 4, win.y - 4, win.w + 8, 4, '#5A4334');
  px(ctx, win.x - 4, win.y, 4, win.h, '#5A4334');
  px(ctx, win.x + win.w, win.y, 4, win.h, '#5A4334');
  px(ctx, win.x - 6, win.y + win.h, win.w + 12, 5, '#8A674E');
  px(ctx, win.x - 6, win.y + win.h + 5, win.w + 12, 2, '#4A362A');
  // Window mullion bars
  px(ctx, win.x + Math.floor(win.w / 2) - 1, win.y, 2, win.h, '#5A4334');
  px(ctx, win.x, win.y + 42, win.w, 2, '#5A4334');

  // Left wall shelf (slot_1) & bookshelf (slot_2)
  px(ctx, 24, 66, 44, 4, '#6A4E3B');
  px(ctx, 28, 70, 4, 4, '#4A362A');
  px(ctx, 60, 70, 4, 4, '#4A362A');

  px(ctx, 20, 74, 54, 44, '#5A4334');
  px(ctx, 23, 77, 48, 17, '#3D2E25');
  px(ctx, 23, 97, 48, 18, '#3D2E25');
  // Background filler books on lower shelf
  const bgBooks = ['#66765B', '#997458', '#61536E', '#A6A47D', '#34473D'];
  bgBooks.forEach((col, i) => {
    px(ctx, 26 + i * 7, 100 + (i % 2), 5, 14 - (i % 2), col);
  });

  // Right study desk (holds slot_4, slot_6, desk lamp, desk calendar)
  px(ctx, 188, 132, 118, 6, '#8D6A50');
  px(ctx, 188, 138, 118, 3, '#5A4334');
  px(ctx, 194, 141, 6, 30, '#5A4334');
  px(ctx, 294, 141, 6, 30, '#5A4334');

  // Brass desk lamp on far right-back of desk (auto-ignites at dusk)
  px(ctx, 264, 128, 12, 4, '#4D463B');
  px(ctx, 269, 108, 2, 20, '#997458');
  px(ctx, 261, 102, 16, 7, '#34473D');
  if (lighting.lampGlow > 0.04) {
    px(
      ctx,
      263,
      109,
      12,
      2,
      `rgba(255, 224, 152, ${(lighting.lampGlow * 0.95).toFixed(3)})`,
    );
  }

  // Seasonal interior details
  if (season === 'spring') {
    // Swaying left window curtain + petals on sill
    const sway = reducedMotion ? 0 : Math.round(Math.sin(elapsedSec * 1.8) * 2);
    px(ctx, win.x, win.y, 12 + sway, 68, 'rgba(233, 223, 200, 0.78)');
    px(ctx, win.x + 2, win.y + 68, 10 + sway * 1.4, 22, 'rgba(233, 223, 200, 0.65)');
    px(ctx, win.x + 22, win.y + win.h - 2, 3, 2, '#E5C5C0');
    px(ctx, win.x + 96, win.y + win.h - 1, 2, 2, '#E5C5C0');
  } else if (season === 'summer') {
    // Floor fan near right-front corner (slowly turning blades) + raindrops if stormy
    px(ctx, 12, 142, 14, 3, '#34473D');
    px(ctx, 18, 130, 2, 12, '#5D6B63');
    px(ctx, 11, 118, 16, 14, '#34473D');
    px(ctx, 13, 120, 12, 10, '#A6A47D');
    const bladeFrame = reducedMotion ? 0 : Math.floor(elapsedSec * 6) % 2;
    if (bladeFrame === 0) {
      px(ctx, 18, 121, 2, 8, '#1E2423');
      px(ctx, 15, 124, 8, 2, '#1E2423');
    } else {
      px(ctx, 15, 122, 8, 6, '#34473D');
    }
    if (stormy) {
      // Raindrops gliding down windowpane
      for (let i = 0; i < 9; i++) {
        const rx = win.x + 10 + ((i * 15) % (win.w - 16));
        const ry =
          win.y +
          (((i * 21) + (reducedMotion ? 0 : elapsedSec * 18)) % (win.h - 8));
        px(ctx, rx, ry, 1, 4, 'rgba(205, 220, 230, 0.55)');
      }
    }
  } else if (season === 'autumn') {
    // Warm ceramic mug & dried leaf on window sill
    px(ctx, win.x + 12, win.y + win.h - 7, 7, 7, '#997458');
    px(ctx, win.x + 19, win.y + win.h - 5, 2, 3, '#997458');
    px(ctx, win.x + 26, win.y + win.h - 2, 4, 2, '#B8694B');
  } else if (season === 'winter') {
    // Faint frost along window corners + snow on outer sill + steaming teacup
    px(ctx, win.x, win.y, 12, 6, 'rgba(220, 232, 240, 0.35)');
    px(ctx, win.x, win.y, 6, 14, 'rgba(220, 232, 240, 0.35)');
    px(ctx, win.x + win.w - 12, win.y, 12, 6, 'rgba(220, 232, 240, 0.35)');
    px(ctx, win.x + win.w - 6, win.y, 6, 14, 'rgba(220, 232, 240, 0.35)');
    // Snow resting on outer sill
    px(ctx, win.x + 2, win.y + win.h - 3, win.w - 4, 3, '#DCE2E6');
    // Steaming cup on sill
    px(ctx, win.x + 14, win.y + win.h - 7, 7, 6, '#E9DFC8');
    const steamOffset = reducedMotion ? 0 : Math.floor(elapsedSec * 3) % 4;
    px(ctx, win.x + 16, win.y + win.h - 11 - steamOffset, 1, 3, 'rgba(233, 223, 200, 0.6)');
    px(ctx, win.x + 19, win.y + win.h - 13 - (steamOffset % 3), 1, 3, 'rgba(233, 223, 200, 0.5)');
  }
}

function drawPropSprite(
  ctx: CanvasRenderingContext2D,
  prop: RoomPropState,
  highlighted: boolean,
): void {
  const hb = PROP_SLOT_HITBOXES_BY_ID[prop.slotId];
  const { x, y, w, h } = hb.rect;

  if (highlighted) {
    // Crisp square Jazz Blue inspection frame (never rounded)
    px(ctx, x - 1, y - 1, w + 2, 1, '#002B72');
    px(ctx, x - 1, y + h, w + 2, 1, '#002B72');
    px(ctx, x - 1, y, 1, h, '#002B72');
    px(ctx, x + w, y, 1, h, '#002B72');
    px(ctx, x, y, w, h, 'rgba(233, 223, 200, 0.16)');
  }

  switch (prop.propId) {
    // Slot 1 — 8yo wall/shelf
    case 'prop_01_a': // Brass gear
      px(ctx, x + 11, y + 10, 12, 12, '#C8A258');
      px(ctx, x + 15, y + 14, 4, 4, '#5A4334');
      px(ctx, x + 15, y + 8, 4, 16, '#C8A258');
      px(ctx, x + 9, y + 14, 16, 4, '#C8A258');
      break;
    case 'prop_01_b': // Dried herb bundle
      px(ctx, x + 14, y + 4, 6, 18, '#66765B');
      px(ctx, x + 12, y + 10, 10, 12, '#34473D');
      px(ctx, x + 14, y + 9, 6, 2, '#D6C5A0');
      break;
    case 'prop_01_c': // Charcoal sketch postcard
      px(ctx, x + 6, y + 6, 22, 16, '#E9DFC8');
      px(ctx, x + 8, y + 15, 18, 5, '#66765B');
      px(ctx, x + 10, y + 9, 10, 4, '#61536E');
      break;
    case 'prop_01_d': // Flour wooden spoon
      px(ctx, x + 15, y + 6, 3, 18, '#997458');
      px(ctx, x + 12, y + 4, 9, 7, '#D6C5A0');
      break;

    // Slot 2 — 10yo bookshelf
    case 'prop_02_a': // Indigo star atlas
      px(ctx, x + 6, y + 3, 12, 16, '#1E314F');
      px(ctx, x + 10, y + 6, 2, 2, '#E9DFC8');
      px(ctx, x + 13, y + 11, 2, 2, '#E9DFC8');
      break;
    case 'prop_02_b': // Cloth cabin journal
      px(ctx, x + 8, y + 3, 12, 16, '#D6C5A0');
      px(ctx, x + 11, y + 6, 6, 3, '#66765B');
      px(ctx, x + 14, y + 18, 2, 4, '#997458');
      break;
    case 'prop_02_c': // Curious tales
      px(ctx, x + 10, y + 4, 11, 15, '#D4A857');
      px(ctx, x + 14, y + 7, 3, 5, '#1E2423');
      px(ctx, x + 15, y + 14, 2, 2, '#1E2423');
      break;
    case 'prop_02_d': // Market voices interview book
      px(ctx, x + 6, y + 2, 14, 17, '#7B4E42');
      px(ctx, x + 20, y + 6, 3, 2, '#E9DFC8');
      px(ctx, x + 20, y + 11, 3, 2, '#A6A47D');
      break;

    // Slot 3 — 12yo hobby (window/floor)
    case 'prop_03_a': // Terracotta pot & watering can
      px(ctx, x + 8, y + 22, 12, 12, '#A6634B');
      px(ctx, x + 6, y + 20, 16, 3, '#B87258');
      px(ctx, x + 10, y + 10, 8, 10, '#66765B');
      px(ctx, x + 24, y + 24, 10, 10, '#6E7F85');
      px(ctx, x + 20, y + 26, 4, 2, '#6E7F85');
      break;
    case 'prop_03_b': // Acoustic guitar
      px(ctx, x + 16, y + 4, 4, 16, '#5A4334');
      px(ctx, x + 11, y + 18, 14, 18, '#B37B4E');
      px(ctx, x + 15, y + 23, 6, 6, '#3D2B1F');
      break;
    case 'prop_03_c': // Observation notebook on stool
      px(ctx, x + 8, y + 22, 22, 14, '#7E604A');
      px(ctx, x + 11, y + 16, 16, 7, '#E9DFC8');
      px(ctx, x + 24, y + 14, 8, 2, '#D4A857');
      break;
    case 'prop_03_d': // Hand-drawn boardgame roll
      px(ctx, x + 6, y + 20, 28, 14, '#E9DFC8');
      px(ctx, x + 9, y + 23, 6, 4, '#66765B');
      px(ctx, x + 17, y + 23, 6, 4, '#997458');
      px(ctx, x + 25, y + 27, 6, 4, '#61536E');
      break;

    // Slot 4 — 14yo vacation keepsake (desk corner)
    case 'prop_04_a': // Pinecones on dish
      px(ctx, x + 6, y + 15, 20, 4, '#D6C5A0');
      px(ctx, x + 10, y + 9, 6, 7, '#6E4C36');
      px(ctx, x + 17, y + 10, 5, 6, '#855A3E');
      break;
    case 'prop_04_b': // Train ticket
      px(ctx, x + 8, y + 11, 18, 8, '#E9DFC8');
      px(ctx, x + 10, y + 13, 14, 2, '#61536E');
      px(ctx, x + 10, y + 16, 8, 1, '#997458');
      break;
    case 'prop_04_c': // Library card
      px(ctx, x + 9, y + 9, 16, 11, '#E6D6B3');
      px(ctx, x + 11, y + 11, 12, 2, '#34473D');
      px(ctx, x + 11, y + 15, 5, 3, '#A65A48');
      break;
    case 'prop_04_d': // Thank-you note
      px(ctx, x + 10, y + 8, 14, 12, '#EFE6D2');
      px(ctx, x + 12, y + 11, 10, 1, '#6F6F6F');
      px(ctx, x + 12, y + 14, 8, 1, '#6F6F6F');
      break;

    // Slot 5 — 16yo wall note/poster
    case 'prop_05_a': // Chalk proof memo card
      px(ctx, x + 8, y + 6, 26, 20, '#34473D');
      px(ctx, x + 11, y + 10, 14, 2, '#E9DFC8');
      px(ctx, x + 11, y + 15, 18, 2, '#D6C5A0');
      px(ctx, x + 20, y + 4, 2, 2, '#A65A48');
      break;
    case 'prop_05_b': // Faded jazz poster
      px(ctx, x + 8, y + 4, 24, 28, '#262930');
      px(ctx, x + 11, y + 8, 18, 3, '#D6C5A0');
      px(ctx, x + 14, y + 14, 12, 12, '#997458');
      break;
    case 'prop_05_c': // Newspaper clipping
      px(ctx, x + 7, y + 7, 26, 20, '#E2DAC6');
      px(ctx, x + 10, y + 10, 20, 3, '#1E2423');
      px(ctx, x + 10, y + 15, 16, 2, '#6F6F6F');
      px(ctx, x + 10, y + 19, 18, 2, '#6F6F6F');
      break;
    case 'prop_05_d': // Wooden carpenter ruler
      px(ctx, x + 16, y + 4, 7, 28, '#B88C5A');
      for (let ry = 8; ry < 30; ry += 4) {
        px(ctx, x + 16, y + ry, 3, 1, '#4A362A');
      }
      break;

    // Slot 6 — 18yo desk top
    case 'prop_06_a': // Barley tea cup
      px(ctx, x + 12, y + 12, 12, 10, '#8A674E');
      px(ctx, x + 14, y + 13, 8, 2, '#D4A857');
      break;
    case 'prop_06_b': // Folded letter envelope
      px(ctx, x + 8, y + 13, 22, 10, '#E9DFC8');
      px(ctx, x + 8, y + 13, 22, 2, '#B8A889');
      px(ctx, x + 17, y + 16, 4, 3, '#997458');
      break;
    case 'prop_06_c': // Underlined notebook
      px(ctx, x + 6, y + 11, 26, 13, '#EFE8D8');
      px(ctx, x + 18, y + 11, 2, 13, '#B8A889');
      px(ctx, x + 9, y + 15, 7, 1, '#B84A39');
      px(ctx, x + 22, y + 18, 7, 1, '#B84A39');
      break;
    case 'prop_06_d': // Soup bowl & wooden spoon
      px(ctx, x + 10, y + 14, 16, 9, '#D6C5A0');
      px(ctx, x + 12, y + 15, 12, 3, '#C98A54');
      px(ctx, x + 26, y + 16, 8, 2, '#997458');
      break;

    default:
      px(ctx, x + 10, y + 10, 12, 12, '#D6C5A0');
  }
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  growthStage: 0 | 1 | 2 | 3,
  palette: SeasonPalette,
  lighting: LightingSample,
  elapsedSec: number,
  reducedMotion: boolean,
): void {
  const anchor = CHARACTER_ANCHOR_RECT;
  const cx = anchor.x + 22;
  const feetY = anchor.y + 60;

  // Height & proportion grow visibly across 4 life stages (8yo -> 30yo)
  const bodyH = [14, 18, 22, 24][growthStage]!;
  const legH = [10, 13, 16, 18][growthStage]!;
  const headR = [6, 6, 7, 7][growthStage]!;
  const shoulderW = [12, 14, 16, 18][growthStage]!;

  const breathe = reducedMotion ? 0 : Math.round(Math.sin(elapsedSec * 2.1) * 0.6);
  const isNight = lighting.nightFactor > 0.56;

  // Wooden chair behind character
  px(ctx, cx - 12, feetY - 22, 4, 22, '#5A4334');
  px(ctx, cx - 12, feetY - 12, 20, 3, '#7E604A');
  px(ctx, cx + 6, feetY - 12, 3, 12, '#5A4334');

  // Legs / trousers
  px(ctx, cx - 5, feetY - legH, 10, legH, '#2D3436');

  // Torso (seasonal outfit)
  const torsoTop = feetY - legH - bodyH + breathe;
  px(ctx, cx - Math.floor(shoulderW / 2), torsoTop, shoulderW, bodyH, palette.outfitPrimary);
  px(
    ctx,
    cx - Math.floor(shoulderW / 2) + 2,
    torsoTop + 2,
    shoulderW - 4,
    Math.floor(bodyH * 0.45),
    palette.outfitSecondary,
  );

  // Head & hair
  const headTop = torsoTop - headR * 2 + 1;
  px(ctx, cx - headR, headTop, headR * 2, headR * 2, '#E2C3A3');
  px(ctx, cx - headR, headTop - 1, headR * 2, 5, '#2A2523');
  px(ctx, cx - headR, headTop + 2, 3, 5, '#2A2523');

  // Day posture (looking toward window / holding open book) vs Night posture (writing at desk)
  if (isNight) {
    // Leaning slightly right toward the desk lamp
    px(ctx, cx + 5, torsoTop + 5, 11, 3, palette.outfitPrimary);
    px(ctx, cx + 14, torsoTop + 6, 3, 2, '#E2C3A3');
  } else {
    // Open book in hands during daytime
    px(ctx, cx - 10, torsoTop + 6, 9, 5, '#E9DFC8');
    px(ctx, cx - 6, torsoTop + 6, 1, 5, '#997458');
  }
}

function drawDynamicLighting(
  ctx: CanvasRenderingContext2D,
  lighting: LightingSample,
): void {
  const win = ROOM_WINDOW_RECT;

  // 1. Angled window light shaft gliding across wall & floor during day
  if (lighting.sunbeamAlpha > 0.02) {
    ctx.save();
    ctx.fillStyle = rgbToCss(lighting.sunbeamColor, lighting.sunbeamAlpha);
    ctx.beginPath();
    ctx.moveTo(win.x, win.y + win.h);
    ctx.lineTo(win.x + win.w, win.y + win.h);
    ctx.lineTo(win.x + win.w + lighting.sunbeamSkewPx, DIORAMA_HEIGHT);
    ctx.lineTo(win.x + lighting.sunbeamSkewPx, DIORAMA_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2. Interior ambient color-temperature multiply tint
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = rgbToCss(lighting.interiorTint, lighting.interiorTintAlpha);
  ctx.fillRect(0, 0, DIORAMA_WIDTH, DIORAMA_HEIGHT);
  ctx.restore();

  // 3. Smooth dusk/night warm desk lamp emissive cone (additive lighter)
  if (lighting.lampGlow > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = lighting.lampGlow;
    ctx.fillStyle = `rgba(244, 196, 118, ${(glow * 0.24).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(260, 108);
    ctx.lineTo(278, 108);
    ctx.lineTo(308, 152);
    ctx.lineTo(205, 152);
    ctx.closePath();
    ctx.fill();

    // Soft warm halo around shade
    px(ctx, 250, 96, 38, 28, `rgba(244, 196, 118, ${(glow * 0.14).toFixed(3)})`);
    ctx.restore();
  }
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
  const bounds = fullExterior
    ? { x: 0, y: 0, w: DIORAMA_WIDTH, h: DIORAMA_HEIGHT }
    : ROOM_WINDOW_RECT;
  const t = reducedMotion ? 0 : elapsedSec;

  const count = palette.isRainy ? 28 : 16;
  for (let i = 0; i < count; i++) {
    const seedX = (i * 37 + 13) % bounds.w;
    const seedY = (i * 29 + 7) % bounds.h;

    if (palette.isRainy) {
      const rx = bounds.x + ((seedX - t * 28) % bounds.w + bounds.w) % bounds.w;
      const ry = bounds.y + ((seedY + t * 92) % bounds.h);
      px(ctx, rx, ry, 1, 6, 'rgba(182, 197, 206, 0.58)');
    } else if (season === 'spring' || season === 'autumn') {
      const driftX = Math.sin(t * 1.4 + i) * 6;
      const pxX = bounds.x + ((seedX + t * 10 + driftX) % bounds.w + bounds.w) % bounds.w;
      const pxY = bounds.y + ((seedY + t * 14) % bounds.h);
      px(ctx, pxX, pxY, season === 'autumn' ? 3 : 2, 2, palette.particleColor);
    } else if (season === 'winter') {
      const swayX = Math.sin(t * 0.9 + i * 1.3) * 4;
      const pxX = bounds.x + ((seedX + swayX) % bounds.w + bounds.w) % bounds.w;
      const pxY = bounds.y + ((seedY + t * 12) % bounds.h);
      px(ctx, pxX, pxY, 2, 2, 'rgba(236, 240, 244, 0.85)');
    }
  }

  // Interior floating dust motes catching daytime window sunbeam
  if (!fullExterior && lighting.sunbeamAlpha > 0.1) {
    for (let i = 0; i < 8; i++) {
      const mx = ROOM_WINDOW_RECT.x + 12 + ((i * 19 + t * 4) % (ROOM_WINDOW_RECT.w - 20));
      const my =
        ROOM_WINDOW_RECT.y + ROOM_WINDOW_RECT.h + 8 + ((i * 11 + Math.sin(t + i) * 5) % 44);
      px(
        ctx,
        mx,
        my,
        1,
        1,
        `rgba(233, 223, 200, ${(lighting.sunbeamAlpha * 1.4).toFixed(3)})`,
      );
    }
  }
}

function drawCompressedTimeCues(
  ctx: CanvasRenderingContext2D,
  clock: DioramaClockState,
  season: SeasonCycleName,
): void {
  // 1. Wall clock (upper right)
  const { x: cx, y: cy, radius: r } = WALL_CLOCK_CENTER;
  px(ctx, cx - r, cy - r, r * 2, r * 2, '#4A362A');
  px(ctx, cx - r + 2, cy - r + 2, (r - 2) * 2, (r - 2) * 2, '#E9DFC8');
  px(ctx, cx, cy - r + 3, 1, 2, '#1E2423');
  px(ctx, cx, cy + r - 5, 1, 2, '#1E2423');
  px(ctx, cx - r + 3, cy, 2, 1, '#1E2423');
  px(ctx, cx + r - 5, cy, 2, 1, '#1E2423');

  const minuteAngle = clock.wallClockTurns * Math.PI * 2 - Math.PI / 2;
  const hourAngle = (clock.wallClockTurns / 12) * Math.PI * 2 - Math.PI / 2;

  // Pixel hands
  const drawHand = (angle: number, len: number, color: string) => {
    for (let step = 1; step <= len; step++) {
      px(ctx, cx + Math.cos(angle) * step, cy + Math.sin(angle) * step, 1, 1, color);
    }
  };
  drawHand(hourAngle, 5, '#1E2423');
  drawHand(minuteAngle, 8, '#002B72');
  px(ctx, cx, cy, 2, 2, '#1E2423');

  // 2. Desk calendar (flips pages during leap)
  const cal = DESK_CALENDAR_RECT;
  const headerColor =
    season === 'spring'
      ? '#66765B'
      : season === 'summer'
        ? '#34473D'
        : season === 'autumn'
          ? '#997458'
          : '#61536E';
  px(ctx, cal.x, cal.y, cal.w, cal.h, '#4A362A');
  px(ctx, cal.x + 2, cal.y + 2, cal.w - 4, 4, headerColor);
  px(ctx, cal.x + 2, cal.y + 6, cal.w - 4, cal.h - 8, '#E9DFC8');
  // Page flip visual cue during leap
  if (clock.calendarFlipProgress > 0.05) {
    const lift = Math.round(Math.sin(clock.calendarFlipProgress * Math.PI) * 7);
    px(ctx, cal.x + 2, cal.y + 6 - lift, cal.w - 4, 5, '#F5F5F2');
  }
}

function drawExteriorExpansionScene(
  ctx: CanvasRenderingContext2D,
  scene: 'exterior_vacation' | 'exterior_world',
  input: DioramaSceneInput,
  clock: DioramaClockState,
  season: SeasonCycleName,
  palette: SeasonPalette,
  lighting: LightingSample,
): void {
  const full = { x: 0, y: 0, w: DIORAMA_WIDTH, h: DIORAMA_HEIGHT };
  // Layer 1: Sky & Celestial
  drawSkyAndCelestial(ctx, full, lighting, clock.elapsedSec, clock.reducedMotion);

  // Layer 2: Wide Exterior Landscape
  if (scene === 'exterior_vacation') {
    // 14yo Winter Vacation — Snowy train platform / quiet village hills
    const snowFar = lighting.nightFactor > 0.55 ? '#485563' : '#BCC8D0';
    const snowNear = lighting.nightFactor > 0.55 ? '#617080' : '#DCE2E6';
    px(ctx, 0, 96, DIORAMA_WIDTH, 34, snowFar);
    px(ctx, 0, 118, DIORAMA_WIDTH, 62, snowNear);

    // Distant station shelter
    px(ctx, 32, 86, 86, 36, lighting.nightFactor > 0.55 ? '#262C33' : '#5A4A42');
    px(ctx, 26, 82, 98, 6, '#DCE2E6');
    if (lighting.lampGlow > 0.05) {
      px(
        ctx,
        46,
        98,
        18,
        12,
        `rgba(244, 206, 130, ${(lighting.lampGlow * 0.92).toFixed(3)})`,
      );
      px(
        ctx,
        82,
        98,
        18,
        12,
        `rgba(244, 206, 130, ${(lighting.lampGlow * 0.92).toFixed(3)})`,
      );
    }

    // Platform streetlamps
    for (const lx of [152, 248]) {
      px(ctx, lx, 84, 2, 42, '#2B3136');
      px(ctx, lx - 3, 82, 8, 3, '#3E464D');
      if (lighting.lampGlow > 0.05) {
        px(
          ctx,
          lx - 10,
          84,
          22,
          20,
          `rgba(244, 206, 130, ${(lighting.lampGlow * 0.24).toFixed(3)})`,
        );
        px(ctx, lx - 2, 85, 6, 3, '#FFE3A3');
      }
    }
  } else {
    // 20yo World Experience — Wide harbor promenade & warm autumn horizon
    const waterColor = lerpRgb(lighting.skyHorizon, { r: 34, g: 48, b: 62 }, 0.55);
    px(ctx, 0, 92, DIORAMA_WIDTH, 34, rgbToCss(waterColor));
    // Distant harbor buildings
    px(ctx, 18, 72, 34, 22, '#3B363C');
    px(ctx, 56, 66, 26, 28, '#4A4046');
    px(ctx, 232, 70, 56, 24, '#3B363C');
    if (lighting.lampGlow > 0.05) {
      for (const wx of [24, 34, 64, 242, 258, 272]) {
        px(
          ctx,
          wx,
          78,
          4,
          4,
          `rgba(246, 206, 128, ${(lighting.lampGlow * 0.9).toFixed(3)})`,
        );
      }
    }
    // Stone promenade floor
    px(ctx, 0, 124, DIORAMA_WIDTH, 56, lighting.nightFactor > 0.55 ? '#35373C' : '#7B6D62');
    px(ctx, 0, 122, DIORAMA_WIDTH, 3, '#A69A8A');

    // Harbor lamps
    for (const lx of [96, 206]) {
      px(ctx, lx, 82, 2, 42, '#2A2F33');
      if (lighting.lampGlow > 0.05) {
        px(
          ctx,
          lx - 10,
          82,
          22,
          22,
          `rgba(244, 198, 118, ${(lighting.lampGlow * 0.26).toFixed(3)})`,
        );
        px(ctx, lx - 2, 82, 6, 4, '#FFE3A3');
      }
    }
  }

  // Standing protagonist silhouette in outdoor scene
  drawCharacter(
    ctx,
    input.characterGrowthStage,
    palette,
    lighting,
    clock.elapsedSec,
    clock.reducedMotion,
  );

  // Layer 7: Outdoor weather particles across full viewport
  drawParticles(ctx, season, palette, lighting, clock.elapsedSec, clock.reducedMotion, true);
}

/**
 * Renders one crisp 320x180 pixel frame through the 8-layer 2D compositor.
 * Shared verbatim by both the live diorama canvas and the 1080x1350 PNG result card.
 */
export function renderDioramaFrame(
  ctx: CanvasRenderingContext2D,
  clock: DioramaClockState,
  input: DioramaSceneInput,
): { season: SeasonCycleName; lighting: LightingSample } {
  ctx.imageSmoothingEnabled = false;

  const endingPreset = input.endingSeason
    ? resolveEndingSeasonPreset(input.endingSeason)
    : null;
  const season: SeasonCycleName = endingPreset
    ? endingPreset.season
    : getSeasonFromProgress(clock.seasonProgress);
  const effectiveTimeOfDay = endingPreset ? endingPreset.timeOfDay : clock.timeOfDay;
  const stormy = endingPreset ? endingPreset.stormy : Boolean(input.stormyEvening);

  const lighting = sampleLighting(
    effectiveTimeOfDay,
    endingPreset ? endingPreset.season : clock.seasonProgress,
    stormy,
  );
  const palette = getSeasonPalette(season, stormy);

  ctx.clearRect(0, 0, DIORAMA_WIDTH, DIORAMA_HEIGHT);

  if (input.scene !== 'room') {
    drawExteriorExpansionScene(ctx, input.scene, input, clock, season, palette, lighting);
    return { season, lighting };
  }

  // Layer 1: Sky & Celestial (clipped to window)
  drawSkyAndCelestial(ctx, ROOM_WINDOW_RECT, lighting, clock.elapsedSec, clock.reducedMotion);

  // Layer 2: Exterior (growing tree, distant village, night streetlamps)
  drawExteriorThroughWindow(ctx, input, palette, lighting);

  // Layer 3: Room Base & Seasonal Interior
  drawRoomBaseAndSeasonalInterior(
    ctx,
    season,
    lighting,
    clock.elapsedSec,
    clock.reducedMotion,
    stormy,
  );

  // Layer 4: Persistent Prop Slots (slot_1..slot_6)
  for (const prop of input.props) {
    const highlighted =
      prop.slotId === input.hoveredSlotId || prop.slotId === input.activeSlotId;
    drawPropSprite(ctx, prop, highlighted);
  }

  // Layer 5: Character Layer (4 growth silhouettes × seasonal outfit × day/night posture)
  drawCharacter(
    ctx,
    input.characterGrowthStage,
    palette,
    lighting,
    clock.elapsedSec,
    clock.reducedMotion,
  );

  // Layer 6: Dynamic Lighting (window sunbeam + interior color-temp multiply + dusk desk lamp)
  drawDynamicLighting(ctx, lighting);

  // Layer 7: Weather & Atmosphere Particles (exterior weather + interior dust motes)
  drawParticles(ctx, season, palette, lighting, clock.elapsedSec, clock.reducedMotion, false);

  // Layer 8: Compressed Time Cues (rotating wall clock + desk calendar)
  drawCompressedTimeCues(ctx, clock, season);

  return { season, lighting };
}

export function getPropSlotTooltipAnchor(slotId: PropSlotId): { x: number; y: number } {
  const hb = PROP_SLOT_HITBOXES_BY_ID[slotId];
  return {
    x: (hb.rect.x + hb.rect.w / 2) / DIORAMA_WIDTH,
    y: hb.rect.y / DIORAMA_HEIGHT,
  };
}
