/**
 * Pixel-native atmosphere for the HOPPER_40 scene plates.
 *
 * Everything is drawn at the plate's native resolution (480×288) with whole-pixel rectangles, so the
 * day/night wash and seasonal particles scale up with the scene as crisp pixels (zero mixels).
 * Night uses flat, banded washes rather than smooth gradients: three steps of navy plus a stepped
 * lamp pool, echoing the long, hard-edged light shapes of the palette's reference mood.
 */

import { getSeasonFromProgress } from './clock';
import { sampleLighting } from './lighting';
import type { DioramaClockState, SeasonCycleName } from './types';

// HOPPER_40 entries (src/assets/palette/hopper_40.json)
const NIGHT_NAVY = '31, 42, 58';
const LAMP_GLOW = '255, 233, 168';
const OCHRE_LIGHT = '229, 204, 151';
const SKY_HAZE = '201, 214, 211';
const SALMON = '217, 138, 94';
const DEEP_OCHRE = '185, 138, 74';
const SHIRT_WHITE = '233, 228, 216';

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function renderPixelAtmosphere(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  clock: DioramaClockState,
  stormy: boolean,
): void {
  const season: SeasonCycleName = getSeasonFromProgress(clock.seasonProgress);
  const lighting = sampleLighting(clock.timeOfDay, season);

  // Stepped night wash: 3 flat bands, darker at the top (no smooth gradients → no mixels).
  if (lighting.nightFactor > 0.06) {
    const base = Math.min(0.5, lighting.nightFactor * 0.5);
    const bands = [1, 0.86, 0.72];
    const bandH = Math.ceil(height / bands.length);
    bands.forEach((k, i) => {
      ctx.fillStyle = `rgba(${NIGHT_NAVY}, ${(base * k).toFixed(3)})`;
      ctx.fillRect(0, i * bandH, width, bandH);
    });
    // Stepped lamp pool (3 concentric whole-pixel rectangles) low in the frame.
    const glow = lighting.nightFactor * 0.12;
    for (let s = 0; s < 3; s++) {
      const w = width * (0.42 - s * 0.12);
      const h = height * (0.22 - s * 0.06);
      ctx.fillStyle = `rgba(${LAMP_GLOW}, ${(glow * (s + 1) * 0.6).toFixed(3)})`;
      rect(ctx, width * 0.5 - w / 2, height * 0.7 - h / 2, Math.round(w), Math.round(h));
    }
  } else if (lighting.goldenHour > 0.2) {
    // Golden hour: one hard diagonal band of warm light, like a low sun across a wall.
    ctx.fillStyle = `rgba(${OCHRE_LIGHT}, ${(lighting.goldenHour * 0.16).toFixed(3)})`;
    const skew = Math.round(height * 0.6);
    for (let y = 0; y < height; y++) {
      const x0 = Math.round(width * 0.18 + (y / height) * skew);
      ctx.fillRect(x0, y, Math.round(width * 0.34), 1);
    }
  }

  // Seasonal particles: 1–2 px squares/lines, deterministic positions from the clock.
  const t = clock.reducedMotion ? 0 : clock.elapsedSec;
  const count = stormy ? 42 : 18;
  for (let i = 0; i < count; i++) {
    const seedX = (i * 97 + 31) % width;
    const seedY = (i * 61 + 17) % height;
    if (stormy) {
      const rx = (((seedX - t * 40) % width) + width) % width;
      const ry = (seedY + t * 150) % height;
      ctx.fillStyle = `rgba(${SKY_HAZE}, 0.55)`;
      for (let k = 0; k < 4; k++) rect(ctx, rx - k, ry + k * 2, 1, 2);
    } else if (season === 'spring') {
      const px = (((seedX + t * 10 + Math.sin(t * 1.2 + i) * 6) % width) + width) % width;
      const py = (seedY + t * 12) % height;
      ctx.fillStyle = `rgba(${SALMON}, 0.75)`;
      rect(ctx, px, py, 2, 1);
    } else if (season === 'summer') {
      const px = (((seedX + Math.sin(t * 0.8 + i) * 8) % width) + width) % width;
      const py = (((seedY - t * 5) % height) + height) % height;
      const on = Math.sin(t * 1.8 + i * 1.3) > 0.2;
      if (on) {
        ctx.fillStyle = `rgba(${LAMP_GLOW}, 0.8)`;
        rect(ctx, px, py, 1, 1);
      }
    } else if (season === 'autumn') {
      const px = (((seedX + t * 14 + Math.sin(t * 1.5 + i) * 7) % width) + width) % width;
      const py = (seedY + t * 15) % height;
      ctx.fillStyle = i % 2 === 0 ? `rgba(${SALMON}, 0.85)` : `rgba(${DEEP_OCHRE}, 0.85)`;
      rect(ctx, px, py, 2, 2);
    } else {
      const px = (((seedX + Math.sin(t * 0.9 + i * 1.1) * 6) % width) + width) % width;
      const py = (seedY + t * 13) % height;
      ctx.fillStyle = `rgba(${SHIRT_WHITE}, 0.85)`;
      rect(ctx, px, py, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
    }
  }
}
