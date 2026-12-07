/**
 * True 2:1 Isometric Object & Study Vignette Renderer (480×360).
 *
 * Replaces all flat orthogonal rectangles with genuine isometric projections (`isoPoint(u, v, z)`)
 * harmonized to a quiet classical European study palette (Edward Hopper muted tones, zero fantasy props):
 *  - All 24 persistent props across slots 1–6 sitting flush on shelves, wall frames, tables, and desks
 *  - Antique walnut wall clock projected onto the angled right back wall
 *  - Triangular tent-fold wooden desk calendar sitting flush on the desk surface
 *  - Restrained, realistic 4-season study vignettes (spring blossom carafe, summer vintage fan & water
 *    carafe + wind chime, autumn stoneware tea set & slender beeswax taper candle, winter muted
 *    European spruce Christmas tree & dark-pine window garland)
 */

import type { RoomPropState } from '../engine/types';
import { isoPoint, PROP_SLOT_HITBOXES_BY_ID } from './hitboxes';
import { getLoadedSprite } from './sprite-loader';
import type { DioramaClockState, SeasonCycleName } from './types';

function fillIsoPoly(
  ctx: CanvasRenderingContext2D,
  pts: readonly (readonly [number, number])[],
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
}

function strokeIsoLine(
  ctx: CanvasRenderingContext2D,
  a: readonly [number, number],
  b: readonly [number, number],
  color: string,
  width = 1,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

/**
 * Draws a crisp 2:1 isometric 3D box on Canvas 2D using exact room coordinates.
 */
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  z0: number,
  z1: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
): void {
  const p001 = isoPoint(u0, v0, z1);
  const p101 = isoPoint(u1, v0, z1);
  const p111 = isoPoint(u1, v1, z1);
  const p011 = isoPoint(u0, v1, z1);
  const p100 = isoPoint(u1, v0, z0);
  const p110 = isoPoint(u1, v1, z0);
  const p010 = isoPoint(u0, v1, z0);

  fillIsoPoly(ctx, [p011, p111, p110, p010], leftCol);
  fillIsoPoly(ctx, [p111, p101, p100, p110], rightCol);
  fillIsoPoly(ctx, [p001, p101, p111, p011], topCol);
}

/**
 * Draws a flat artwork/item mounted FLUSH inside the Bay 3 gallery alcove (`v = 0.068`).
 */
function drawRightWallQuad(
  ctx: CanvasRenderingContext2D,
  u0: number,
  u1: number,
  z0: number,
  z1: number,
  color: string,
): void {
  fillIsoPoly(
    ctx,
    [
      isoPoint(u0, 0.068, z1),
      isoPoint(u1, 0.068, z1),
      isoPoint(u1, 0.068, z0),
      isoPoint(u0, 0.068, z0),
    ],
    color,
  );
}

/**
 * Layer 4: All 24 persistent props rendered in true 2:1 isometric perspective
 * seated firmly on their exact furniture surfaces.
 */
export function drawIsometricProp(
  ctx: CanvasRenderingContext2D,
  prop: RoomPropState,
  highlighted: boolean,
): void {
  if (highlighted) {
    const hb = PROP_SLOT_HITBOXES_BY_ID[prop.slotId];
    const { x, y, w, h } = hb.rect;
    ctx.strokeStyle = '#E4C17A';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = 'rgba(228, 193, 122, 0.14)';
    ctx.fillRect(x, y, w, h);
  }

  switch (prop.propId) {
    // ── Slot 1: 8yo First Teacher (Bay 2 illuminated showcase shelf left, z = 0.50) ──
    case 'prop_01_a': {
      // Brass clockwork gear resting on a small walnut wooden stand
      drawIsoBox(ctx, 0.37, 0.44, 0.04, 0.095, 0.50, 0.52, '#583F2E', '#3C2B20', '#2A1D15');
      const c = isoPoint(0.405, 0.072, 0.565);
      ctx.fillStyle = '#C9A25B';
      ctx.fillRect(c[0] - 5, c[1] - 5, 10, 10);
      ctx.fillStyle = '#E4C17A';
      ctx.fillRect(c[0] - 7, c[1] - 2, 14, 4);
      ctx.fillRect(c[0] - 2, c[1] - 7, 4, 14);
      ctx.fillStyle = '#3C2B20';
      ctx.fillRect(c[0] - 2, c[1] - 2, 4, 4);
      break;
    }
    case 'prop_01_b': {
      // Dried rosemary herb bundle tied with twine in a small stoneware jar
      drawIsoBox(ctx, 0.38, 0.43, 0.045, 0.09, 0.50, 0.55, '#A69A82', '#8A7E69', '#6B6150');
      const h = isoPoint(0.405, 0.072, 0.55);
      ctx.fillStyle = '#34473D';
      ctx.fillRect(h[0] - 5, h[1] - 11, 10, 10);
      ctx.fillStyle = '#66765B';
      ctx.fillRect(h[0] - 4, h[1] - 15, 8, 8);
      ctx.fillStyle = '#D6C5A0';
      ctx.fillRect(h[0] - 4, h[1] - 4, 8, 2);
      break;
    }
    case 'prop_01_c': {
      // Propped charcoal sketch postcard leaning inside showcase shelf
      drawIsoBox(ctx, 0.365, 0.445, 0.04, 0.06, 0.50, 0.60, '#EFE8D8', '#D6C5A0', '#B5A689');
      const a = isoPoint(0.375, 0.065, 0.58);
      const b = isoPoint(0.438, 0.065, 0.58);
      const c = isoPoint(0.438, 0.065, 0.52);
      const d = isoPoint(0.375, 0.065, 0.52);
      fillIsoPoly(ctx, [a, b, c, d], '#E9DFC8');
      fillIsoPoly(
        ctx,
        [isoPoint(0.38, 0.065, 0.545), isoPoint(0.432, 0.065, 0.545), c, d],
        '#66765B',
      );
      break;
    }
    case 'prop_01_d': {
      // Flour-dusted wooden baker's spoon resting diagonally on linen cloth
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.365, 0.04, 0.502),
          isoPoint(0.45, 0.04, 0.502),
          isoPoint(0.45, 0.095, 0.502),
          isoPoint(0.365, 0.095, 0.502),
        ],
        '#E9DFC8',
      );
      strokeIsoLine(ctx, isoPoint(0.375, 0.055, 0.51), isoPoint(0.44, 0.088, 0.51), '#997458', 3);
      const bowl = isoPoint(0.382, 0.055, 0.515);
      ctx.fillStyle = '#D6C5A0';
      ctx.fillRect(bowl[0] - 4, bowl[1] - 2, 7, 4);
      break;
    }

    // ── Slot 2: 10yo First Book (propped upright on Bay 2 showcase shelf right, z = 0.50) ──
    case 'prop_02_a': {
      // Thick indigo star atlas standing upright with gold star emblem
      drawIsoBox(ctx, 0.465, 0.54, 0.04, 0.088, 0.50, 0.615, '#2B4670', '#1E314F', '#142136');
      const s1 = isoPoint(0.50, 0.09, 0.575);
      const s2 = isoPoint(0.518, 0.09, 0.54);
      ctx.fillStyle = '#E9DFC8';
      ctx.fillRect(s1[0], s1[1], 2, 2);
      ctx.fillRect(s2[0], s2[1], 2, 2);
      break;
    }
    case 'prop_02_b': {
      // Cloth-bound forest cabin journal with terracotta ribbon bookmark
      drawIsoBox(ctx, 0.465, 0.54, 0.04, 0.088, 0.50, 0.61, '#E9DFC8', '#D6C5A0', '#B5A584');
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.48, 0.09, 0.585),
          isoPoint(0.528, 0.09, 0.585),
          isoPoint(0.528, 0.09, 0.545),
          isoPoint(0.48, 0.09, 0.545),
        ],
        '#66765B',
      );
      strokeIsoLine(ctx, isoPoint(0.505, 0.09, 0.50), isoPoint(0.505, 0.09, 0.47), '#965143', 2);
      break;
    }
    case 'prop_02_c': {
      // Ochre fairy-tale book of strange questions
      drawIsoBox(ctx, 0.465, 0.538, 0.04, 0.088, 0.50, 0.605, '#DFB66A', '#C89B4B', '#9E7835');
      const q = isoPoint(0.50, 0.09, 0.56);
      ctx.fillStyle = '#241A14';
      ctx.fillRect(q[0] - 1, q[1] - 3, 3, 4);
      ctx.fillRect(q[0], q[1] + 2, 2, 2);
      break;
    }
    case 'prop_02_d': {
      // Thick market-voices interview book with protruding paper index tabs
      drawIsoBox(ctx, 0.462, 0.54, 0.04, 0.09, 0.50, 0.615, '#965F50', '#7B4E42', '#59362D');
      const t1 = isoPoint(0.544, 0.068, 0.58);
      const t2 = isoPoint(0.544, 0.068, 0.545);
      ctx.fillStyle = '#E9DFC8';
      ctx.fillRect(t1[0], t1[1], 4, 2);
      ctx.fillStyle = '#A6A47D';
      ctx.fillRect(t2[0], t2[1], 4, 2);
      break;
    }

    // ── Slot 3: 12yo Hobby (left window sill & cozy floor nook, clear of armchair & window_gaze) ──
    case 'prop_03_a': {
      // Terracotta pot with stepped organic rosemary/ficus leaves + tin watering can on oak sill
      drawIsoBox(ctx, 0.02, 0.08, 0.62, 0.69, 0.29, 0.36, '#C2795E', '#A6634B', '#7D4735');
      const p = isoPoint(0.05, 0.65, 0.36);
      ctx.fillStyle = '#2A3B31';
      ctx.fillRect(p[0] - 6, p[1] - 8, 12, 7);
      ctx.fillRect(p[0] - 8, p[1] - 12, 16, 6);
      ctx.fillStyle = '#4B614C';
      ctx.fillRect(p[0] - 7, p[1] - 14, 14, 7);
      ctx.fillRect(p[0] - 4, p[1] - 18, 9, 5);
      ctx.fillStyle = '#7A916E';
      ctx.fillRect(p[0] - 5, p[1] - 15, 5, 3);
      ctx.fillRect(p[0] + 1, p[1] - 17, 4, 3);
      drawIsoBox(ctx, 0.02, 0.07, 0.52, 0.58, 0.29, 0.34, '#8CA0A6', '#6E7F85', '#4E5B60');
      strokeIsoLine(ctx, isoPoint(0.05, 0.52, 0.33), isoPoint(0.05, 0.47, 0.36), '#6E7F85', 2);
      break;
    }
    case 'prop_03_b': {
      // Classical wooden acoustic guitar leaning cleanly against left wainscoting under window
      const body = isoPoint(0.075, 0.53, 0.10);
      const neck = isoPoint(0.045, 0.51, 0.36);
      strokeIsoLine(ctx, body, neck, '#4A3425', 4);
      ctx.fillStyle = '#B87E4E';
      ctx.beginPath();
      ctx.ellipse(body[0], body[1], 10, 12, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#CF9664';
      ctx.beginPath();
      ctx.ellipse(body[0] - 2, body[1] - 3, 6, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2E1F16';
      ctx.fillRect(body[0] - 3, body[1] - 3, 6, 6);
      break;
    }
    case 'prop_03_c': {
      // Wooden stool with open observation notebook & wooden pencil by window
      drawIsoBox(ctx, 0.03, 0.125, 0.48, 0.56, 0.0, 0.13, '#997458', '#795740', '#583F2E');
      drawIsoBox(ctx, 0.045, 0.11, 0.495, 0.545, 0.13, 0.15, '#EFE8D8', '#D6C5A0', '#B8A889');
      strokeIsoLine(ctx, isoPoint(0.078, 0.495, 0.152), isoPoint(0.078, 0.545, 0.152), '#997458', 1);
      strokeIsoLine(ctx, isoPoint(0.09, 0.505, 0.155), isoPoint(0.115, 0.535, 0.155), '#D4A857', 2);
      break;
    }
    case 'prop_03_d': {
      // Hand-drawn boardgame canvas & wooden game box resting by window
      drawIsoBox(ctx, 0.03, 0.13, 0.48, 0.565, 0.0, 0.04, '#E9DFC8', '#C9BA9A', '#A89A7C');
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.045, 0.495, 0.042),
          isoPoint(0.08, 0.495, 0.042),
          isoPoint(0.08, 0.53, 0.042),
          isoPoint(0.045, 0.53, 0.042),
        ],
        '#66765B',
      );
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.085, 0.525, 0.042),
          isoPoint(0.118, 0.525, 0.042),
          isoPoint(0.118, 0.555, 0.042),
          isoPoint(0.085, 0.555, 0.042),
        ],
        '#965143',
      );
      break;
    }

    // ── Slot 4: 14yo Winter Vacation Keepsake (flush on honey-oak study table front-center, z = 0.206) ──
    case 'prop_04_a': {
      // Ceramic saucer with two forest pinecones
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.62, 0.55, 0.207),
          isoPoint(0.72, 0.55, 0.207),
          isoPoint(0.72, 0.64, 0.207),
          isoPoint(0.62, 0.64, 0.207),
        ],
        '#D6C5A0',
      );
      drawIsoBox(ctx, 0.635, 0.675, 0.57, 0.605, 0.207, 0.252, '#855A3E', '#6E4C36', '#4A3122');
      drawIsoBox(ctx, 0.675, 0.71, 0.59, 0.625, 0.207, 0.242, '#996A4A', '#7A543B', '#523827');
      break;
    }
    case 'prop_04_b': {
      // Folded vintage railway ticket resting flat on study table
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.62, 0.56, 0.207),
          isoPoint(0.725, 0.56, 0.207),
          isoPoint(0.725, 0.635, 0.207),
          isoPoint(0.62, 0.635, 0.207),
        ],
        '#EFE8D8',
      );
      strokeIsoLine(ctx, isoPoint(0.635, 0.59, 0.21), isoPoint(0.71, 0.59, 0.21), '#61536E', 2);
      strokeIsoLine(ctx, isoPoint(0.635, 0.618, 0.21), isoPoint(0.69, 0.618, 0.21), '#997458', 1);
      break;
    }
    case 'prop_04_c': {
      // Stamped city library card with small brass paperweight
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.62, 0.555, 0.207),
          isoPoint(0.72, 0.555, 0.207),
          isoPoint(0.72, 0.64, 0.207),
          isoPoint(0.62, 0.64, 0.207),
        ],
        '#E6D6B3',
      );
      strokeIsoLine(ctx, isoPoint(0.635, 0.585, 0.21), isoPoint(0.705, 0.585, 0.21), '#34473D', 2);
      drawIsoBox(ctx, 0.675, 0.705, 0.60, 0.628, 0.207, 0.232, '#E0BE78', '#B28D50', '#7D6138');
      break;
    }
    case 'prop_04_d': {
      // Folded thank-you note resting flat on study table
      fillIsoPoly(
        ctx,
        [
          isoPoint(0.62, 0.555, 0.207),
          isoPoint(0.72, 0.555, 0.207),
          isoPoint(0.72, 0.64, 0.207),
          isoPoint(0.62, 0.64, 0.207),
        ],
        '#F2EAD8',
      );
      strokeIsoLine(ctx, isoPoint(0.638, 0.585, 0.21), isoPoint(0.702, 0.585, 0.21), '#7A746B', 1);
      strokeIsoLine(ctx, isoPoint(0.638, 0.612, 0.21), isoPoint(0.695, 0.612, 0.21), '#7A746B', 1);
      break;
    }

    // ── Slot 5: 16yo Second Teacher (MOUNTED 100% FLUSH INSIDE BAY 3 GALLERY FRAME!) ──
    case 'prop_05_a': {
      drawRightWallQuad(ctx, 0.596, 0.794, 0.518, 0.748, '#2C3D34');
      strokeIsoLine(ctx, isoPoint(0.62, 0.068, 0.695), isoPoint(0.73, 0.068, 0.695), '#E9DFC8', 2);
      strokeIsoLine(ctx, isoPoint(0.62, 0.068, 0.625), isoPoint(0.765, 0.068, 0.625), '#D6C5A0', 2);
      strokeIsoLine(ctx, isoPoint(0.63, 0.068, 0.56), isoPoint(0.72, 0.068, 0.56), '#A6A47D', 2);
      break;
    }
    case 'prop_05_b': {
      drawRightWallQuad(ctx, 0.596, 0.794, 0.518, 0.748, '#23272D');
      drawRightWallQuad(ctx, 0.62, 0.77, 0.685, 0.722, '#D6C5A0');
      drawRightWallQuad(ctx, 0.645, 0.745, 0.552, 0.662, '#8F6A4F');
      drawRightWallQuad(ctx, 0.672, 0.72, 0.578, 0.636, '#E0BE78');
      break;
    }
    case 'prop_05_c': {
      drawRightWallQuad(ctx, 0.596, 0.794, 0.518, 0.748, '#E4DCC8');
      drawRightWallQuad(ctx, 0.618, 0.774, 0.685, 0.722, '#2A2F2E');
      strokeIsoLine(ctx, isoPoint(0.618, 0.068, 0.642), isoPoint(0.764, 0.068, 0.642), '#6F6B64', 2);
      strokeIsoLine(ctx, isoPoint(0.618, 0.068, 0.598), isoPoint(0.742, 0.068, 0.598), '#6F6B64', 2);
      strokeIsoLine(ctx, isoPoint(0.618, 0.068, 0.556), isoPoint(0.755, 0.068, 0.556), '#6F6B64', 2);
      break;
    }
    case 'prop_05_d': {
      drawRightWallQuad(ctx, 0.596, 0.794, 0.518, 0.748, '#CFC3AB');
      drawRightWallQuad(ctx, 0.676, 0.718, 0.538, 0.728, '#A87D4E');
      drawRightWallQuad(ctx, 0.632, 0.76, 0.695, 0.728, '#875F3B');
      for (const rz of [0.57, 0.605, 0.64, 0.675]) {
        strokeIsoLine(ctx, isoPoint(0.676, 0.068, rz), isoPoint(0.70, 0.068, rz), '#3C2B20', 1);
      }
      break;
    }

    // ── Slot 6: 18yo Hardship Advice (flush on green leather study blotter, z = 0.208) ──
    case 'prop_06_a': {
      // Rustic stoneware barley-tea cup on wooden saucer
      drawIsoBox(ctx, 0.645, 0.715, 0.41, 0.475, 0.208, 0.218, '#997458', '#795740', '#583F2E');
      drawIsoBox(ctx, 0.66, 0.70, 0.425, 0.46, 0.218, 0.262, '#C9A25B', '#8A674E', '#614635');
      break;
    }
    case 'prop_06_b': {
      // Tri-folded cream letter envelope with muted red wax seal on study blotter
      drawIsoBox(ctx, 0.63, 0.735, 0.41, 0.485, 0.208, 0.222, '#EFE8D8', '#D6C5A0', '#B5A584');
      const seal = isoPoint(0.682, 0.448, 0.225);
      ctx.fillStyle = '#965143';
      ctx.fillRect(seal[0] - 2, seal[1] - 2, 5, 4);
      break;
    }
    case 'prop_06_c': {
      // Open leather-bound study notebook with crisp red-pencil underlines on study blotter
      drawIsoBox(ctx, 0.62, 0.74, 0.405, 0.495, 0.208, 0.224, '#F2ECDF', '#D6C5A0', '#B5A584');
      strokeIsoLine(ctx, isoPoint(0.68, 0.405, 0.226), isoPoint(0.68, 0.495, 0.226), '#8F826C', 1);
      strokeIsoLine(ctx, isoPoint(0.635, 0.435, 0.228), isoPoint(0.668, 0.435, 0.228), '#B84A39', 1);
      strokeIsoLine(ctx, isoPoint(0.692, 0.46, 0.228), isoPoint(0.728, 0.46, 0.228), '#B84A39', 1);
      break;
    }
    case 'prop_06_d': {
      // Warm ceramic soup bowl & wooden spoon resting on study blotter
      drawIsoBox(ctx, 0.64, 0.72, 0.41, 0.485, 0.208, 0.252, '#C98A54', '#D6C5A0', '#B2A180');
      strokeIsoLine(ctx, isoPoint(0.71, 0.45, 0.238), isoPoint(0.748, 0.48, 0.238), '#795740', 2);
      break;
    }

    default:
      drawIsoBox(ctx, 0.64, 0.72, 0.41, 0.48, 0.208, 0.25, '#D6C5A0', '#B5A584', '#8F8166');
  }
}

/**
 * Layer 8: Antique walnut regulator wall clock inside Bay 1 library alcove
 * + triangular tent-fold wooden desk calendar resting flush on the honey-oak study table!
 */
export function drawIsometricTimeCues(
  ctx: CanvasRenderingContext2D,
  clock: DioramaClockState,
  season: SeasonCycleName,
): void {
  // 1. Antique walnut regulator wall clock flush inside Bay 1 alcove (u: 0.215..0.315, z: 0.71..0.88)
  drawRightWallQuad(ctx, 0.215, 0.315, 0.715, 0.88, '#3C2B20');
  drawRightWallQuad(ctx, 0.225, 0.305, 0.73, 0.865, '#E9DFC8');
  drawRightWallQuad(ctx, 0.242, 0.288, 0.655, 0.715, '#4A3425');
  const pend = isoPoint(0.265, 0.068, 0.68);
  ctx.fillStyle = '#E0BE78';
  ctx.fillRect(pend[0] - 1, pend[1] - 1, 3, 3);

  const center = isoPoint(0.265, 0.068, 0.798);
  const minuteAngle = clock.wallClockTurns * Math.PI * 2 - Math.PI / 2;
  const hourAngle = (clock.wallClockTurns / 12) * Math.PI * 2 - Math.PI / 2;
  const drawWallHand = (angle: number, len: number, color: string) => {
    const ux = Math.cos(angle) * len;
    const vz = -Math.sin(angle) * len;
    const tipX = center[0] + ux * 0.88;
    const tipY = center[1] + ux * 0.44 - vz;
    strokeIsoLine(ctx, center, [Math.round(tipX), Math.round(tipY)], color, 1.5);
  };
  drawWallHand(hourAngle, 5, '#1E2423');
  drawWallHand(minuteAngle, 8, '#002B72');
  ctx.fillStyle = '#1E2423';
  ctx.fillRect(center[0] - 1, center[1] - 1, 2, 2);

  // 2. Triangular tent-fold wooden desk calendar on right edge of honey-oak study table (z: 0.206)
  const headerColor =
    season === 'spring'
      ? '#66765B'
      : season === 'summer'
        ? '#34473D'
        : season === 'autumn'
          ? '#997458'
          : '#61536E';
  drawIsoBox(ctx, 0.78, 0.85, 0.50, 0.57, 0.206, 0.22, '#583F2E', '#3C2B20', '#291D15');
  const cTopL = isoPoint(0.788, 0.525, 0.28);
  const cTopR = isoPoint(0.844, 0.525, 0.28);
  const cBotR = isoPoint(0.844, 0.566, 0.22);
  const cBotL = isoPoint(0.788, 0.566, 0.22);
  fillIsoPoly(ctx, [cTopL, cTopR, cBotR, cBotL], '#EFE8D8');
  const hBotL = isoPoint(0.788, 0.536, 0.26);
  const hBotR = isoPoint(0.844, 0.536, 0.26);
  fillIsoPoly(ctx, [cTopL, cTopR, hBotR, hBotL], headerColor);

  if (clock.calendarFlipProgress > 0.05) {
    const lift = Math.sin(clock.calendarFlipProgress * Math.PI) * 0.052;
    fillIsoPoly(
      ctx,
      [
        cTopL,
        cTopR,
        isoPoint(0.844, 0.532, 0.28 + lift),
        isoPoint(0.788, 0.532, 0.28 + lift),
      ],
      '#F5F5F2',
    );
  }
}

/**
 * Layer 3 overlay: Cohesive, realistic Quiet Classical Study seasonal details
 * placed in the open front-right floor corner (u: 0.86, v: 0.79) & framed window (v: 0.20..0.76).
 */
export function drawQuietStudySeasonalDetails(
  ctx: CanvasRenderingContext2D,
  season: SeasonCycleName,
  elapsedSec: number,
  reducedMotion: boolean,
  stormy: boolean,
): void {
  if (season === 'spring') {
    // 1. Gently billowing sheer linen curtain on left window
    const sway = reducedMotion ? 0 : Math.round(Math.sin(elapsedSec * 1.6) * 3);
    const cTop = isoPoint(0.01, 0.75, 0.85);
    fillIsoPoly(
      ctx,
      [
        cTop,
        [cTop[0] + 14, cTop[1] - 7],
        [cTop[0] + 17 + sway, cTop[1] + 42],
        [cTop[0] + 3 + sway, cTop[1] + 50],
      ],
      'rgba(233, 223, 200, 0.70)',
    );

    // 2. Slim walnut side stand holding delicate cherry-blossom vase in front-right study corner
    drawIsoBox(ctx, 0.81, 0.91, 0.75, 0.85, 0.0, 0.16, '#997458', '#6B4C38', '#4A3425');
    const vaseBase = isoPoint(0.86, 0.80, 0.16);
    const vaseSprite = getLoadedSprite('season_spring_vase');
    if (vaseSprite) {
      ctx.drawImage(vaseSprite, Math.round(vaseBase[0] - 18), Math.round(vaseBase[1] - 32), 36, 36);
    } else {
      ctx.fillStyle = '#66765B';
      ctx.fillRect(vaseBase[0] - 5, vaseBase[1] - 14, 10, 14);
      ctx.fillStyle = '#E5C5C0';
      ctx.fillRect(vaseBase[0] - 8, vaseBase[1] - 24, 16, 10);
    }

    for (const pv of [0.56, 0.42, 0.30]) {
      const sp = isoPoint(0.05, pv, 0.295);
      ctx.fillStyle = '#E5C5C0';
      ctx.fillRect(sp[0], sp[1], 3, 2);
    }
  } else if (season === 'summer') {
    // 1. Realistic vintage olive & antique brass oscillating fan in front-right corner
    const fanAnchor = isoPoint(0.86, 0.80, 0.0);
    ctx.fillStyle = 'rgba(16, 15, 16, 0.32)';
    ctx.beginPath();
    ctx.ellipse(fanAnchor[0], fanAnchor[1], 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const fanSprite = getLoadedSprite('season_summer_fan');
    if (fanSprite) {
      ctx.drawImage(fanSprite, Math.round(fanAnchor[0] - 18), Math.round(fanAnchor[1] - 42), 38, 44);
    }
    const flutter = reducedMotion ? 0 : Math.round(Math.sin(elapsedSec * 8.5) * 2);
    ctx.fillStyle = '#E9DFC8';
    ctx.fillRect(fanAnchor[0] - 22, fanAnchor[1] - 28 + flutter, 7, 2);
    ctx.fillStyle = '#D6C5A0';
    ctx.fillRect(fanAnchor[0] - 27, fanAnchor[1] - 27 - flutter, 5, 2);

    // 2. Clear glass wind chime (풍경) hanging from upper window mullion
    const chimeTop = isoPoint(0.01, 0.48, 0.85);
    const chimeSway = reducedMotion ? 0 : Math.round(Math.sin(elapsedSec * 2.2) * 2);
    ctx.fillStyle = '#D6C5A0';
    ctx.fillRect(chimeTop[0], chimeTop[1], 1, 8);
    ctx.fillStyle = 'rgba(198, 224, 232, 0.82)';
    ctx.fillRect(chimeTop[0] - 3, chimeTop[1] + 8, 7, 6);
    ctx.fillStyle = '#E9DFC8';
    ctx.fillRect(chimeTop[0] - 1 + chimeSway, chimeTop[1] + 14, 3, 9);

    // 3. Iced water glass carafe resting on the oak window sill
    drawIsoBox(ctx, 0.03, 0.07, 0.34, 0.39, 0.29, 0.38, '#DCE8EC', '#B3C8CF', '#8BA6AF');

    if (stormy) {
      for (let i = 0; i < 12; i++) {
        const rv = 0.23 + ((i * 0.048) % 0.50);
        const rz = 0.82 - (((i * 0.13) + (reducedMotion ? 0 : elapsedSec * 0.22)) % 0.50);
        const rp = isoPoint(0.005, rv, rz);
        ctx.fillStyle = 'rgba(205, 222, 232, 0.62)';
        ctx.fillRect(rp[0], rp[1], 2, 6);
      }
    }
  } else if (season === 'autumn') {
    // Slim walnut side stool with stoneware teapot, ceramic mug & slender beeswax taper candle
    drawIsoBox(ctx, 0.81, 0.92, 0.74, 0.86, 0.0, 0.16, '#997458', '#6B4C38', '#4A3425');
    drawIsoBox(ctx, 0.84, 0.90, 0.77, 0.83, 0.16, 0.23, '#A67C63', '#855E49', '#614334');
    drawIsoBox(ctx, 0.86, 0.88, 0.79, 0.81, 0.23, 0.25, '#855E49', '#614334', '#4A3124');
    drawIsoBox(ctx, 0.82, 0.85, 0.82, 0.85, 0.16, 0.20, '#E9DFC8', '#C9BA9A', '#A6987B');
    const candleBase = isoPoint(0.89, 0.77, 0.16);
    ctx.fillStyle = '#B28D50';
    ctx.fillRect(candleBase[0] - 3, candleBase[1] - 2, 6, 3);
    ctx.fillStyle = '#EFE6CE';
    ctx.fillRect(candleBase[0] - 1, candleBase[1] - 14, 3, 12);
    const sway = reducedMotion ? 0 : Math.round(Math.sin(elapsedSec * 5.2) * 0.6);
    ctx.fillStyle = '#FFDF91';
    ctx.fillRect(candleBase[0] - 1 + sway, candleBase[1] - 18, 3, 4);
    ctx.fillStyle = '#FFF6D8';
    ctx.fillRect(candleBase[0] + sway, candleBase[1] - 17, 1, 2);

    for (const [lv, col] of [
      [0.54, '#A65A48'],
      [0.36, '#C98C5B'],
    ] as const) {
      const lp = isoPoint(0.05, lv, 0.295);
      ctx.fillStyle = col;
      ctx.fillRect(lp[0], lp[1], 5, 3);
    }
  } else if (season === 'winter') {
    // 1. Muted European Classical Study Spruce Christmas Tree in the front-right floor corner!
    const treeAnchor = isoPoint(0.86, 0.79, 0.0);
    ctx.fillStyle = 'rgba(14, 16, 18, 0.38)';
    ctx.beginPath();
    ctx.ellipse(treeAnchor[0], treeAnchor[1], 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const studyTree =
      getLoadedSprite('season_winter_study_tree') ?? getLoadedSprite('season_winter_xmas_tree');
    if (studyTree) {
      ctx.drawImage(studyTree, Math.round(treeAnchor[0] - 26), Math.round(treeAnchor[1] - 64), 52, 68);
    } else {
      drawIsoBox(ctx, 0.82, 0.90, 0.75, 0.83, 0.0, 0.12, '#6B4C38', '#4A3425', '#322218');
      ctx.fillStyle = '#2B3F33';
      ctx.fillRect(treeAnchor[0] - 14, treeAnchor[1] - 46, 28, 36);
    }

    const bulbOffsets: readonly [number, number, string][] = [
      [-6, -46, '#FFE8B0'],
      [5, -40, '#E8C589'],
      [-9, -30, '#FFF1C9'],
      [3, -28, '#D98E73'],
      [8, -22, '#FFE8B0'],
      [-7, -18, '#E8C589'],
      [0, -59, '#FFF3C4'],
    ];
    bulbOffsets.forEach(([ox, oy, col], idx) => {
      const pulse = reducedMotion ? 0.9 : 0.5 + 0.5 * Math.sin(elapsedSec * 2.1 + idx * 1.4);
      if (pulse > 0.35) {
        ctx.fillStyle = col;
        ctx.fillRect(treeAnchor[0] + ox, treeAnchor[1] + oy, 2, 2);
      }
    });

    // 2. Understated dark-pine & warm cream bulb garland draped along the framed window cornice
    const gStart = isoPoint(0.01, 0.77, 0.90);
    const gEnd = isoPoint(0.01, 0.19, 0.90);
    const segments = 12;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const sag = Math.round(Math.sin(t * Math.PI) * 5);
      const gx = Math.round(gStart[0] + (gEnd[0] - gStart[0]) * t);
      const gy = Math.round(gStart[1] + (gEnd[1] - gStart[1]) * t) + sag;
      ctx.fillStyle = '#24382C';
      ctx.fillRect(gx - 3, gy - 1, 6, 4);
      ctx.fillStyle = '#3B5443';
      ctx.fillRect(gx - 2, gy - 2, 4, 2);
      if (i % 2 === 1) {
        const blink = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(elapsedSec * 2.0 + i);
        if (blink > 0.4) {
          ctx.fillStyle = i % 4 === 1 ? '#FFE8B0' : '#E0C088';
          ctx.fillRect(gx, gy + 1, 2, 2);
        }
      }
    }

    // 3. Window frost corners + snow piled on outer sill + steaming ceramic teacup on oak sill
    const pTL = isoPoint(0, 0.75, 0.85);
    const pTR = isoPoint(0, 0.21, 0.85);
    ctx.fillStyle = 'rgba(220, 232, 240, 0.42)';
    ctx.fillRect(pTL[0], pTL[1], 11, 6);
    ctx.fillRect(pTR[0] - 11, pTR[1], 11, 6);

    strokeIsoLine(ctx, isoPoint(0.01, 0.75, 0.29), isoPoint(0.01, 0.21, 0.29), '#DCE2E6', 3);

    drawIsoBox(ctx, 0.03, 0.07, 0.37, 0.41, 0.29, 0.34, '#E9DFC8', '#CFC3AB', '#A89D86');
    const cupTop = isoPoint(0.05, 0.39, 0.34);
    const steam = reducedMotion ? 0 : Math.floor(elapsedSec * 3) % 6;
    ctx.fillStyle = 'rgba(233, 223, 200, 0.60)';
    ctx.fillRect(cupTop[0] - 1, cupTop[1] - 5 - steam, 2, 4);
    ctx.fillRect(cupTop[0] + 2, cupTop[1] - 8 - (steam % 4), 2, 4);
  }
}
