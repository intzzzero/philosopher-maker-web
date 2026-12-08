import type { LocationId } from '../engine/types';
import { getSeasonFromProgress, smoothstep, wrapUnit } from './clock';
import { lerp, lerpRgb, rgbToCss, sampleLighting } from './lighting';
import { SCENE_LIGHTING, type PixelPolygon } from './scene-lighting';
import type { DioramaClockState, RGB, SeasonCycleName } from './types';

const NIGHT_BLUE = '#2b3b52';
const MOONLIGHT = '#c9d6d3';
const LAMP_LIGHT = '#ffe9a8';

const SEASON_COLORS: Record<SeasonCycleName, { air: RGB; foliage: RGB; warmth: number }> = {
  spring: { air: { r: 229, g: 204, b: 190 }, foliage: { r: 156, g: 175, b: 126 }, warmth: 0.09 },
  summer: { air: { r: 191, g: 213, b: 171 }, foliage: { r: 62, g: 94, b: 69 }, warmth: 0.12 },
  autumn: { air: { r: 224, g: 151, b: 97 }, foliage: { r: 192, g: 106, b: 54 }, warmth: 0.19 },
  winter: { air: { r: 167, g: 192, b: 208 }, foliage: { r: 173, g: 186, b: 177 }, warmth: 0.21 },
};

function tracePolygons(ctx: CanvasRenderingContext2D, polygons: readonly PixelPolygon[]): void {
  ctx.beginPath();
  for (const polygon of polygons) {
    const first = polygon[0]!;
    ctx.moveTo(first[0], first[1]);
    for (let i = 1; i < polygon.length; i++) {
      const [x, y] = polygon[i]!;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
}

function fillPolygons(
  ctx: CanvasRenderingContext2D,
  polygons: readonly PixelPolygon[],
  color: string,
  alpha: number,
): void {
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  tracePolygons(ctx, polygons);
  ctx.fill();
}

function pixel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function drawDisc(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  for (let row = -radius; row <= radius; row++) {
    const halfWidth = Math.floor(Math.sqrt(radius * radius - row * row));
    pixel(ctx, x - halfWidth, y + row, halfWidth * 2 + 1, 1);
  }
}

function drawWeather(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  season: SeasonCycleName,
  phase: number,
  night: number,
  amount: number,
  stormy: boolean,
): void {
  if (amount <= 0) return;
  const count = stormy ? 86 : { spring: 56, summer: 42, autumn: 64, winter: 88 }[season];

  for (let i = 0; i < count; i++) {
    const seedX = (i * 193 + i * i * 13 + 31) % width;
    const seedY = (i * 97 + i * i * 7 + 17) % height;
    const depth = (i % 5) / 4;
    const drift = Math.sin(phase * 0.9 + i * 1.3);
    if (stormy) {
      const x = wrapUnit((seedX - phase * lerp(24, 45, depth)) / width) * width;
      const y = wrapUnit((seedY + phase * lerp(83, 145, depth)) / height) * height;
      ctx.globalAlpha = amount * lerp(0.3, 0.86, depth);
      ctx.fillStyle = MOONLIGHT;
      for (let step = 0; step < 5; step++) pixel(ctx, x - step, y + step * 2, 1, 2);
    } else if (season === 'spring') {
      const x = wrapUnit((seedX + phase * 13 + drift * 11) / width) * width;
      const y = wrapUnit((seedY + phase * lerp(6, 15, depth)) / height) * height;
      ctx.globalAlpha = amount * lerp(0.48, 0.96, depth);
      ctx.fillStyle = i % 2 ? '#f1e3c2' : '#d98a5e';
      pixel(ctx, x + 1, y, 3, 2);
      pixel(ctx, x, y + 2, 3, 1);
    } else if (season === 'summer') {
      const x = wrapUnit((seedX + drift * 14 + phase * 4) / width) * width;
      const y = wrapUnit((seedY - phase * lerp(2, 6, depth)) / height) * height;
      const pulse = lerp(0.34, 1, (Math.sin(phase * 1.15 + i * 1.7) + 1) / 2);
      ctx.globalAlpha = amount * pulse * night * 0.7;
      ctx.fillStyle = LAMP_LIGHT;
      pixel(ctx, x - 1, y - 1, 4, 4);
      ctx.globalAlpha = amount * pulse;
      pixel(ctx, x, y, 2, 2);
    } else if (season === 'autumn') {
      const x = wrapUnit((seedX + phase * lerp(14, 32, depth) + drift * 13) / width) * width;
      const y = wrapUnit((seedY + phase * lerp(7, 22, depth)) / height) * height;
      ctx.globalAlpha = amount * lerp(0.55, 0.93, depth);
      ctx.fillStyle = i % 2 ? '#d98a5e' : '#d9b26f';
      const direction = drift < 0 ? -1 : 1;
      pixel(ctx, x, y, 4, 2);
      pixel(ctx, x + direction, y + 2, 3, 1);
      ctx.fillStyle = '#8c6a3c';
      pixel(ctx, x - direction, y + 2, 2, 1);
    } else {
      const x = wrapUnit((seedX + phase * 7 + drift * 9) / width) * width;
      const y = wrapUnit((seedY + phase * lerp(9, 25, depth)) / height) * height;
      ctx.globalAlpha = amount * lerp(0.39, 0.93, depth);
      ctx.fillStyle = i % 3 ? MOONLIGHT : '#f1e3c2';
      pixel(ctx, x, y, 2, 2);
      if (depth >= 0.75) {
        pixel(ctx, x - 2, y, 6, 1);
        pixel(ctx, x, y - 2, 1, 6);
        pixel(ctx, x + 1, y - 1, 1, 4);
      }
    }
  }
}

/** Lights and weather share the 480 × 288 scene buffer and follow the existing diorama clock. */
export function renderPixelAtmosphere(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  clock: DioramaClockState,
  location: LocationId,
  stormy: boolean,
): void {
  const scene = SCENE_LIGHTING[location];
  const season = getSeasonFromProgress(clock.seasonProgress);
  const nextSeason = getSeasonFromProgress(clock.seasonProgress + 1);
  const seasonBlend = smoothstep(((clock.seasonProgress % 1) - 0.62) / 0.38);
  const fromSeason = SEASON_COLORS[season];
  const toSeason = SEASON_COLORS[nextSeason];

  // Leave the midtones readable at night while retracting the baked sunlight across the whole plate.
  const light = sampleLighting(clock.timeOfDay, clock.seasonProgress, stormy);
  const night = smoothstep((light.nightFactor - 0.16) / 0.79);
  const amber = light.goldenHour * (1 - night);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = NIGHT_BLUE;
  ctx.globalAlpha = night * 0.77;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rgbToCss(lerpRgb(fromSeason.air, toSeason.air, seasonBlend));
  ctx.globalAlpha = lerp(fromSeason.warmth, toSeason.warmth, seasonBlend) * (1 - night * 0.58);
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#d98a5e';
  ctx.globalAlpha = amber * 0.27;
  ctx.fillRect(0, 0, width, height);

  if (scene.vegetation) {
    ctx.globalCompositeOperation = 'color';
    const foliage = lerpRgb(fromSeason.foliage, toSeason.foliage, seasonBlend);
    fillPolygons(ctx, scene.vegetation, rgbToCss(foliage), lerp(0.68, 0.36, night));
    ctx.globalCompositeOperation = 'source-over';
  }

  const snow = (season === 'winter' ? 1 - seasonBlend : 0) + (nextSeason === 'winter' ? seasonBlend : 0);
  if (scene.snowSurfaces && snow > 0) {
    fillPolygons(ctx, scene.snowSurfaces, MOONLIGHT, snow * lerp(0.88, 0.32, night));
  }

  const view = scene.windows ?? scene.skylines;
  if (view) {
    fillPolygons(ctx, view, rgbToCss(light.skyMid), lerp(0.12, 0.64, night));
    ctx.save();
    tracePolygons(ctx, view);
    ctx.clip();
    for (let i = 0; i < 46; i++) {
      ctx.globalAlpha = light.starAlpha * (i % 7 === 0 ? 0.8 : 0.4);
      ctx.fillStyle = MOONLIGHT;
      pixel(
        ctx,
        (17 + i * 107 + i * i * 11) % width,
        (7 + i * 47 + i * i * 3) % 160,
        i % 7 === 0 ? 2 : 1,
        i % 7 === 0 ? 2 : 1,
      );
    }
    if (scene.celestial && !stormy) {
      const [left, right, horizon, arc] = scene.celestial;
      if (light.sunAltitude > 0) {
        ctx.fillStyle = LAMP_LIGHT;
        ctx.globalAlpha = smoothstep(light.sunAltitude / 0.25) * (0.65 + amber * 0.3);
        drawDisc(ctx, lerp(left, right, light.sunX), horizon - light.sunAltitude * arc, 7);
      }
      if (light.moonAltitude > 0) {
        ctx.fillStyle = MOONLIGHT;
        ctx.globalAlpha = smoothstep(light.moonAltitude / 0.25) * night;
        drawDisc(ctx, lerp(left, right, light.moonX), horizon - light.moonAltitude * arc, 5);
      }
    }
    ctx.restore();
  }

  if (scene.sunbeam) {
    const skew = clock.reducedMotion ? 0 : light.sunbeamSkewPx;
    const beam = scene.sunbeam.map(([x, y], index): readonly [number, number] => [
      index < 2 ? x : x + skew,
      y,
    ]);
    ctx.globalCompositeOperation = 'screen';
    fillPolygons(ctx, [beam], rgbToCss(light.sunbeamColor), light.sunbeamAlpha * 0.87);
    ctx.globalCompositeOperation = 'source-over';
  }

  if (scene.lamps) {
    ctx.globalCompositeOperation = 'screen';
    for (const { x, y, spread, falloff } of scene.lamps) {
      fillPolygons(
        ctx,
        [
          [
            [x - 5, y],
            [x + 5, y],
            [x + spread / 2, y + falloff],
            [x - spread / 2, y + falloff],
          ],
        ],
        '#d9b26f',
        light.lampGlow * 0.21,
      );
      fillPolygons(
        ctx,
        [
          [
            [x - 3, y],
            [x + 3, y],
            [x + spread / 4, y + falloff * 0.66],
            [x - spread / 4, y + falloff * 0.66],
          ],
        ],
        LAMP_LIGHT,
        light.lampGlow * 0.22,
      );
      ctx.globalAlpha = light.lampGlow * 0.91;
      ctx.fillStyle = LAMP_LIGHT;
      pixel(ctx, x - 3, y, 7, 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // Precipitation stays behind the windows in interiors and crosses the foreground outdoors.
  if (scene.windows) {
    tracePolygons(ctx, scene.windows);
    ctx.clip();
  }
  const phase = clock.reducedMotion ? 0 : clock.elapsedSec;
  if (stormy) {
    drawWeather(ctx, width, height, season, phase, night, 1, true);
  } else {
    drawWeather(ctx, width, height, season, phase, night, 1 - seasonBlend, false);
    drawWeather(ctx, width, height, nextSeason, phase, night, seasonBlend, false);
  }
  ctx.restore();
}
