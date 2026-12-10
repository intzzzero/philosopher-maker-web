import type { LocationId } from '../engine/types';
import { smoothstep, wrapUnit } from './clock';
import { lerp, rgbToCss, sampleLighting } from './lighting';
import {
  buildGradingLuts,
  getOrAnalyzePlate,
  renderGradedPlate,
  type GradingLuts,
  type PlateAnalysis,
} from './palette-grade';
import { SCENE_LIGHTING, type LightSource, type PixelPolygon, type SceneLighting } from './scene-lighting';
import type { DioramaClockState, LightingSample, SeasonCycleName } from './types';

const MOONLIGHT = '#c9d6d3';
const MOON_PALE = '#e9e4d8';
const MOON_COOL = '#9db7c4';
const LAMP_CORE = '#ffe9a8';
const LAMP_MID = '#f7c766';
const LAMP_WARM = '#d98a5e';
const PETAL_CREAM = '#f1e3c2';
const PETAL_BLUSH = '#e8b29c';

// Reusable offscreen layer for pixel-masked sky / behind-glass composition (zero per-frame alloc)
let skyLayerCanvas: HTMLCanvasElement | null = null;
let skyLayerCtx: CanvasRenderingContext2D | null = null;

function ensureSkyLayer(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (!skyLayerCanvas || skyLayerCanvas.width !== width || skyLayerCanvas.height !== height) {
    skyLayerCanvas = document.createElement('canvas');
    skyLayerCanvas.width = width;
    skyLayerCanvas.height = height;
    skyLayerCtx = skyLayerCanvas.getContext('2d');
  }
  if (!skyLayerCtx) return null;
  return { canvas: skyLayerCanvas, ctx: skyLayerCtx };
}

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
  if (alpha <= 0.002) return;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  tracePolygons(ctx, polygons);
  ctx.fill();
}

function pixel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function drawDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  for (let row = -radius; row <= radius; row++) {
    const halfWidth = Math.floor(Math.sqrt(radius * radius - row * row));
    ctx.fillRect(rx - halfWidth, ry + row, halfWidth * 2 + 1, 1);
  }
}

function drawCrescentMoon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number,
): void {
  const rx = Math.round(cx);
  const ry = Math.round(cy);

  // Soft outer moonlight halo (stepped pixel rings)
  ctx.fillStyle = MOON_COOL;
  ctx.globalAlpha = alpha * 0.16;
  drawDisc(ctx, rx, ry, radius + 6);
  ctx.fillStyle = MOONLIGHT;
  ctx.globalAlpha = alpha * 0.24;
  drawDisc(ctx, rx, ry, radius + 3);

  // Crescent disc: draw pixels inside moon radius that are outside the offset shadow disc
  const biteX = 2.4;
  const biteY = -1.4;
  const biteR = radius - 0.6;
  ctx.fillStyle = MOON_PALE;
  ctx.globalAlpha = alpha * 0.95;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= radius * radius) {
        const bx = dx - biteX;
        const by = dy - biteY;
        if (bx * bx + by * by > biteR * biteR) {
          ctx.fillRect(rx + dx, ry + dy, 1, 1);
        }
      }
    }
  }
}

function drawLayeredSun(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number,
  warmFactor: number,
): void {
  const rx = Math.round(cx);
  const ry = Math.round(cy);

  // Wide atmospheric bloom
  ctx.fillStyle = warmFactor > 0.35 ? LAMP_WARM : LAMP_MID;
  ctx.globalAlpha = alpha * (0.14 + warmFactor * 0.14);
  drawDisc(ctx, rx, ry, radius + 12);

  // Mid warm halo
  ctx.fillStyle = LAMP_MID;
  ctx.globalAlpha = alpha * 0.28;
  drawDisc(ctx, rx, ry, radius + 5);

  // Main solar disc
  ctx.fillStyle = warmFactor > 0.55 ? '#f5b870' : LAMP_CORE;
  ctx.globalAlpha = alpha * 0.88;
  drawDisc(ctx, rx, ry, radius);

  // Bright cream center
  ctx.fillStyle = '#fff5d6';
  ctx.globalAlpha = alpha * 0.92;
  drawDisc(ctx, rx, ry, Math.max(2, radius - 3));
}

function drawEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): void {
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const irx = Math.max(1, Math.round(rx));
  const iry = Math.max(1, Math.round(ry));
  for (let row = -iry; row <= iry; row++) {
    const t = row / iry;
    const halfWidth = Math.floor(irx * Math.sqrt(Math.max(0, 1 - t * t)));
    ctx.fillRect(icx - halfWidth, icy + row, halfWidth * 2 + 1, 1);
  }
}

function drawDriftingClouds(
  ctx: CanvasRenderingContext2D,
  width: number,
  skyMinY: number,
  skyMaxY: number,
  phase: number,
  luts: GradingLuts,
  stormy: boolean,
  location: LocationId,
): void {
  // Train platform already has dramatic painted cumulus clouds graded per pixel.
  if (location === 'train_platform' && !stormy) return;

  const span = Math.max(24, skyMaxY - skyMinY);
  const cloudCount = stormy ? 6 : 4;
  const warm = Math.max(luts.dawn * 0.9, luts.dusk);

  const bodyColor = stormy
    ? '#46525a'
    : luts.night > 0.6
      ? '#2b3b52'
      : warm > 0.35
        ? '#c98862'
        : '#c9d6d3';
  const rimColor = stormy
    ? '#6f8fa6'
    : luts.night > 0.6
      ? '#6f8fa6'
      : warm > 0.35
        ? '#f5c384'
        : '#f1e3c2';

  const baseAlpha = stormy ? 0.32 : lerp(0.20, 0.12, luts.night);

  for (let i = 0; i < cloudCount; i++) {
    const speed = lerp(1.4, 3.2, (i % 3) / 2) * (stormy ? 1.8 : 1);
    const rx = 20 + (i % 3) * 10;
    const ry = 4 + (i % 2) * 2;
    const x = wrapUnit((i * 127 + 41 + phase * speed) / (width + rx * 3)) * (width + rx * 3) - rx * 1.5;
    const y = skyMinY + 6 + ((i * 23 + 7) % Math.max(10, Math.floor(span * 0.48)));

    // Soft overlapping elliptical pixel cloud puffs
    ctx.fillStyle = bodyColor;
    ctx.globalAlpha = baseAlpha;
    drawEllipse(ctx, x, y + 2, rx, ry);
    drawEllipse(ctx, x - rx * 0.45, y + 3, rx * 0.62, ry * 0.75);
    drawEllipse(ctx, x + rx * 0.48, y + 3, rx * 0.58, ry * 0.72);

    // Warm/sunlit upper rim puffs
    ctx.fillStyle = rimColor;
    ctx.globalAlpha = baseAlpha * (warm > 0.3 ? 1.15 : 0.88);
    drawEllipse(ctx, x - rx * 0.14, y, rx * 0.68, ry * 0.72);
    drawEllipse(ctx, x + rx * 0.28, y + 1, rx * 0.45, ry * 0.58);
  }
}

function drawWeatherParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  season: SeasonCycleName,
  phase: number,
  night: number,
  amount: number,
  stormy: boolean,
  scene: SceneLighting,
  isBehindGlass: boolean,
): void {
  if (amount <= 0.01) return;

  if (stormy) {
    const count = isBehindGlass ? 64 : 112;
    for (let i = 0; i < count; i++) {
      const seedX = (i * 179 + i * i * 11 + 29) % width;
      const seedY = (i * 89 + i * i * 7 + 13) % height;
      const depth = (i % 5) / 4;
      const x = wrapUnit((seedX - phase * lerp(34, 68, depth)) / width) * width;
      const y = wrapUnit((seedY + phase * lerp(115, 205, depth)) / height) * height;
      const len = depth > 0.6 ? 6 : 4;
      ctx.globalAlpha = amount * lerp(0.24, 0.72, depth);
      ctx.fillStyle = depth > 0.5 ? MOONLIGHT : MOON_COOL;
      for (let s = 0; s < len; s++) {
        pixel(ctx, x - s * 0.5, y + s * 2, 1, 2);
      }
    }

    // Crisp pixel ground splashes for outdoor rainstorms
    if (!isBehindGlass && scene.groundY) {
      const splashCount = 26;
      const baseGround = scene.groundY;
      ctx.fillStyle = MOONLIGHT;
      for (let i = 0; i < splashCount; i++) {
        const life = wrapUnit(phase * 2.4 + i * 0.37);
        const sx = (i * 137 + Math.floor(phase * 2.4 + i * 0.37) * 53) % width;
        const sy = baseGround + ((i * 29) % Math.max(12, height - baseGround - 8));
        ctx.globalAlpha = amount * (1 - life) * 0.55;
        if (life < 0.45) {
          pixel(ctx, sx, sy, 2, 1);
        } else {
          pixel(ctx, sx - 2, sy - 1, 1, 1);
          pixel(ctx, sx + 2, sy - 1, 1, 1);
        }
      }
    }
    return;
  }

  if (season === 'spring') {
    const count = isBehindGlass ? 32 : 58;
    for (let i = 0; i < count; i++) {
      const seedX = (i * 193 + i * i * 13 + 31) % width;
      const seedY = (i * 97 + i * i * 7 + 17) % height;
      const depth = (i % 5) / 4;
      const sway = Math.sin(phase * 1.15 + i * 1.45);
      const x = wrapUnit((seedX + phase * lerp(10, 22, depth) + sway * 14) / width) * width;
      const y = wrapUnit((seedY + phase * lerp(7, 17, depth)) / height) * height;
      const flip = Math.sin(phase * 2.3 + i * 2.1) > 0;

      ctx.globalAlpha = amount * lerp(0.45, 0.92, depth) * lerp(1, 0.52, night);
      ctx.fillStyle = i % 3 === 0 ? PETAL_CREAM : PETAL_BLUSH;
      if (depth < 0.35) {
        pixel(ctx, x, y, 2, 1);
      } else if (flip) {
        pixel(ctx, x + 1, y, 2, 1);
        pixel(ctx, x, y + 1, 3, 1);
      } else {
        pixel(ctx, x, y, 2, 2);
        pixel(ctx, x + 2, y + 1, 1, 1);
      }
    }
    return;
  }

  if (season === 'summer') {
    // Daytime warm drifting golden pollen + Nighttime softly glowing fireflies
    const count = isBehindGlass ? 20 : 44;
    const groundBand = scene.groundY ?? Math.floor(height * 0.65);

    for (let i = 0; i < count; i++) {
      const seedX = (i * 167 + i * i * 17 + 41) % width;
      const seedY = (i * 83 + i * i * 11 + 23) % height;
      const depth = (i % 4) / 3;
      const driftX = Math.sin(phase * 0.72 + i * 1.9) * 14;
      const driftY = Math.cos(phase * 0.65 + i * 1.3) * 8;

      if (night > 0.28) {
        // Fireflies hover naturally over foliage, grass, and water in the lower half
        const fyBase = groundBand - 68 + ((seedY * 13) % Math.max(40, height - groundBand + 48));
        const x = wrapUnit((seedX + driftX + phase * 3.5) / width) * width;
        const y = Math.max(24, Math.min(height - 10, fyBase + driftY));
        const pulse = smoothstep((Math.sin(phase * 1.45 + i * 2.3) + 1) * 0.5);
        const fireflyVis = amount * smoothstep((night - 0.25) / 0.35) * pulse;
        if (fireflyVis > 0.04) {
          ctx.fillStyle = LAMP_MID;
          ctx.globalAlpha = fireflyVis * 0.28;
          pixel(ctx, x - 2, y - 2, 5, 5);
          ctx.fillStyle = LAMP_CORE;
          ctx.globalAlpha = fireflyVis * 0.92;
          pixel(ctx, x, y, depth > 0.5 ? 2 : 1, depth > 0.5 ? 2 : 1);
        }
      } else {
        // Warm sunlit daytime pollen motes drifting quietly
        const x = wrapUnit((seedX + phase * lerp(3, 8, depth) + driftX * 0.6) / width) * width;
        const y = wrapUnit((seedY - phase * lerp(2, 5, depth) + driftY * 0.4) / height) * height;
        const glint = 0.45 + 0.55 * Math.sin(phase * 1.1 + i * 1.7);
        ctx.fillStyle = PETAL_CREAM;
        ctx.globalAlpha = amount * (1 - night) * glint * lerp(0.22, 0.56, depth);
        pixel(ctx, x, y, depth > 0.7 ? 2 : 1, 1);
      }
    }
    return;
  }

  if (season === 'autumn') {
    const count = isBehindGlass ? 34 : 66;
    const leafColors = ['#c2633f', '#d98a5e', '#d9b26f', '#9a4234'] as const;
    for (let i = 0; i < count; i++) {
      const seedX = (i * 197 + i * i * 19 + 11) % width;
      const seedY = (i * 101 + i * i * 7 + 19) % height;
      const depth = (i % 5) / 4;
      const gust = Math.sin(phase * 1.05 + i * 1.35);
      const x = wrapUnit((seedX + phase * lerp(18, 42, depth) + gust * 15) / width) * width;
      const y = wrapUnit((seedY + phase * lerp(9, 24, depth) + Math.cos(phase * 1.6 + i) * 4) / height) * height;
      const spin = Math.sin(phase * 2.8 + i * 1.9) >= 0;

      ctx.globalAlpha = amount * lerp(0.50, 0.94, depth) * lerp(1, 0.55, night);
      ctx.fillStyle = leafColors[i % leafColors.length]!;
      if (depth < 0.3) {
        pixel(ctx, x, y, 2, 2);
      } else if (spin) {
        pixel(ctx, x, y, 3, 2);
        pixel(ctx, x + 2, y + 2, 2, 1);
      } else {
        pixel(ctx, x + 1, y, 2, 1);
        pixel(ctx, x, y + 1, 3, 2);
      }
      if (depth >= 0.7) {
        ctx.fillStyle = '#6b2e26';
        pixel(ctx, x + (spin ? 0 : 2), y + 1, 1, 1);
      }
    }
    return;
  }

  // Winter snowfall: distant fine snow dust + mid soft flakes + foreground 3×3 star flakes
  const count = isBehindGlass ? 58 : 104;
  for (let i = 0; i < count; i++) {
    const seedX = (i * 181 + i * i * 13 + 23) % width;
    const seedY = (i * 103 + i * i * 11 + 17) % height;
    const depth = (i % 5) / 4;
    const sway = Math.sin(phase * 0.95 + i * 1.4) * lerp(5, 13, depth);
    const x = wrapUnit((seedX + phase * lerp(4, 11, depth) + sway) / width) * width;
    const y = wrapUnit((seedY + phase * lerp(9, 27, depth)) / height) * height;

    ctx.globalAlpha = amount * lerp(0.36, 0.92, depth) * lerp(1, 0.72, night);
    ctx.fillStyle = i % 3 === 0 ? MOON_PALE : MOONLIGHT;

    if (depth < 0.35) {
      pixel(ctx, x, y, 1, 1);
    } else if (depth < 0.85) {
      pixel(ctx, x, y, 2, 2);
    } else {
      // Crisp 3×3 pixel star flake
      pixel(ctx, x - 1, y, 3, 1);
      pixel(ctx, x, y - 1, 1, 3);
    }
  }
}

function drawWindowFrostAndRain(
  ctx: CanvasRenderingContext2D,
  analysis: PlateAnalysis,
  scene: SceneLighting,
  luts: GradingLuts,
  phase: number,
  stormy: boolean,
): void {
  if (!analysis.windowGlassCanvas || !scene.windows) return;
  const needFrost = luts.winterAmount > 0.08;
  const needRain = stormy;
  if (!needFrost && !needRain) return;

  const layer = ensureSkyLayer(analysis.width, analysis.height);
  if (!layer) return;
  const lctx = layer.ctx;
  lctx.clearRect(0, 0, analysis.width, analysis.height);
  lctx.save();

  if (needFrost) {
    // Crisp frosted crystal rim along every window polygon perimeter (masked to glass only!)
    const frostAlpha = luts.winterAmount * lerp(0.42, 0.24, luts.night);
    lctx.strokeStyle = MOON_PALE;
    lctx.lineWidth = 4;
    lctx.globalAlpha = frostAlpha;
    tracePolygons(lctx, scene.windows);
    lctx.stroke();

    lctx.strokeStyle = MOONLIGHT;
    lctx.lineWidth = 9;
    lctx.globalAlpha = frostAlpha * 0.42;
    tracePolygons(lctx, scene.windows);
    lctx.stroke();

    // Subtle frosty corner crystal dots
    lctx.fillStyle = MOON_PALE;
    lctx.globalAlpha = frostAlpha * 0.75;
    for (const poly of scene.windows) {
      for (const [vx, vy] of poly) {
        for (let k = 0; k < 5; k++) {
          const ox = ((k * 7 + vx) % 9) - 4;
          const oy = ((k * 11 + vy) % 9) - 4;
          pixel(lctx, vx + ox, vy + oy, 1, 1);
        }
      }
    }
  }

  if (needRain) {
    // Slow glistening raindrops gliding vertically down interior window panes
    lctx.fillStyle = MOONLIGHT;
    for (let i = 0; i < 34; i++) {
      const rx = (i * 47 + 19) % analysis.width;
      const speed = 14 + (i % 4) * 6;
      const ry = wrapUnit(((i * 31) + phase * speed) / analysis.height) * analysis.height;
      lctx.globalAlpha = lerp(0.45, 0.28, luts.night);
      pixel(lctx, rx, ry, 1, 3);
      lctx.globalAlpha = lerp(0.20, 0.12, luts.night);
      pixel(lctx, rx, ry - 4, 1, 4);
    }
  }

  lctx.globalCompositeOperation = 'destination-in';
  lctx.globalAlpha = 1;
  lctx.drawImage(analysis.windowGlassCanvas, 0, 0);
  lctx.restore();

  ctx.drawImage(layer.canvas, 0, 0);
}

function drawWaterShimmerAndRipples(
  ctx: CanvasRenderingContext2D,
  scene: SceneLighting,
  location: LocationId,
  light: LightingSample,
  luts: GradingLuts,
  phase: number,
  stormy: boolean,
): void {
  if (scene.water && location === 'lakeside') {
    ctx.save();
    tracePolygons(ctx, scene.water);
    ctx.clip();

    // Sun or Moon glitter column dancing on the lake water
    if (!stormy && scene.celestial) {
      const [left, right] = scene.celestial;
      const hasSun = light.sunAltitude > 0.04;
      const hasMoon = light.moonAltitude > 0.08 && luts.night > 0.35;
      if (hasSun || hasMoon) {
        const cx = hasSun ? lerp(left, right, light.sunX) : lerp(left, right, light.moonX);
        const col = hasSun
          ? luts.dusk > 0.3 || luts.dawn > 0.3
            ? LAMP_MID
            : LAMP_CORE
          : MOON_PALE;
        const strength = hasSun
          ? smoothstep(light.sunAltitude / 0.25) * lerp(0.42, 0.62, Math.max(luts.dusk, luts.dawn))
          : smoothstep(light.moonAltitude / 0.25) * luts.night * 0.56;

        ctx.fillStyle = col;
        for (let row = 0; row < 28; row++) {
          const y = 120 + row * 4;
          const spread = 8 + row * 1.4;
          const sway = Math.sin(phase * 1.9 + row * 0.85) * (3 + row * 0.25);
          const barW = Math.max(3, Math.round(spread * (0.45 + 0.45 * Math.sin(phase * 2.5 + row * 1.4))));
          const fade = 1 - Math.abs(row - 12) / 18;
          ctx.globalAlpha = Math.max(0, strength * fade * (1 - luts.winterAmount * 0.45));
          pixel(ctx, cx + sway - barW / 2, y, barW, 1);
          if (row % 2 === 0) {
            ctx.globalAlpha *= 0.55;
            pixel(ctx, cx - sway * 0.7 - barW * 0.3, y + 2, Math.max(2, Math.floor(barW * 0.6)), 1);
          }
        }
      }
    }

    // Gentle horizontal lake breeze ripples (or expanding raindrop rings during summer storm!)
    if (stormy) {
      ctx.fillStyle = MOONLIGHT;
      for (let i = 0; i < 18; i++) {
        const life = wrapUnit(phase * 1.35 + i * 0.29);
        const rx = 20 + ((i * 89 + Math.floor(phase * 1.35 + i * 0.29) * 37) % 390);
        const ry = 126 + ((i * 43) % 96);
        const radX = Math.round(2 + life * 10);
        const radY = Math.max(1, Math.round(radX * 0.32));
        ctx.globalAlpha = (1 - life) * 0.52;
        // Crisp pixel ellipse outline
        pixel(ctx, rx - radX, ry, 2, 1);
        pixel(ctx, rx + radX - 1, ry, 2, 1);
        pixel(ctx, rx - Math.floor(radX * 0.6), ry - radY, Math.max(2, Math.floor(radX * 1.2)), 1);
        pixel(ctx, rx - Math.floor(radX * 0.6), ry + radY, Math.max(2, Math.floor(radX * 1.2)), 1);
      }
    } else {
      ctx.fillStyle = luts.night > 0.5 ? MOON_COOL : PETAL_CREAM;
      for (let i = 0; i < 14; i++) {
        const rx = 18 + ((i * 73 + Math.floor(phase * 2)) % 400);
        const ry = 124 + ((i * 31) % 94);
        const shimmer = (Math.sin(phase * 1.8 + i * 1.9) + 1) * 0.5;
        ctx.globalAlpha = shimmer * lerp(0.22, 0.14, luts.night) * (1 - luts.winterAmount * 0.5);
        pixel(ctx, rx + Math.sin(phase + i) * 3, ry, 6 + (i % 4) * 3, 1);
      }
    }

    ctx.restore();
  }

  // Animated water sparkle along village square fountain jets
  if (scene.fountainStreams && scene.fountainStreams.length > 0) {
    const flowScale = 1 - luts.winterAmount * 0.65;
    if (flowScale > 0.15) {
      ctx.save();
      ctx.fillStyle = luts.night > 0.5 ? MOONLIGHT : MOON_PALE;
      for (let sIdx = 0; sIdx < scene.fountainStreams.length; sIdx++) {
        const s = scene.fountainStreams[sIdx]!;
        for (let d = 0; d < 4; d++) {
          const t = wrapUnit(phase * 1.8 * flowScale + d * 0.25 + sIdx * 0.19);
          const dx = lerp(s.x0, s.x1, t);
          const dy = lerp(s.y0, s.y1, t);
          ctx.globalAlpha = (0.35 + 0.45 * (1 - t)) * flowScale * lerp(1, 0.55, luts.night);
          pixel(ctx, dx, dy, 1, 2);
        }
        // Basin splash glint at base of stream
        const sp = (Math.sin(phase * 4.2 + sIdx * 2.1) + 1) * 0.5;
        ctx.globalAlpha = sp * 0.48 * flowScale * lerp(1, 0.5, luts.night);
        pixel(ctx, s.x1 - 2, s.y1, 5, 1);
      }
      ctx.restore();
    }
  }
}

function drawSeasonalSurfaceDetails(
  ctx: CanvasRenderingContext2D,
  scene: SceneLighting,
  luts: GradingLuts,
  phase: number,
): void {
  // 1. Two-tone crisp winter snow accumulation on roofs, ledges, benches, sills, hills
  if (scene.snowSurfaces && luts.winterAmount > 0.04) {
    const snow = luts.winterAmount;
    ctx.save();
    // Cool shaded snow body
    fillPolygons(
      ctx,
      scene.snowSurfaces,
      luts.night > 0.5 ? '#6f8fa6' : MOONLIGHT,
      snow * lerp(0.76, 0.40, luts.night),
    );
    // Crisp sunlit top highlight offset 1px upward
    ctx.translate(0, -1);
    fillPolygons(
      ctx,
      scene.snowSurfaces,
      luts.night > 0.5 ? MOONLIGHT : MOON_PALE,
      snow * lerp(0.68, 0.28, luts.night),
    );
    ctx.restore();
  }

  // 2. Resting spring petals on sunlit windowsill (e.g. study)
  if (scene.sillPetals && luts.springAmount > 0.12) {
    ctx.save();
    ctx.globalAlpha = luts.springAmount * lerp(0.85, 0.42, luts.night);
    for (let i = 0; i < scene.sillPetals.length; i++) {
      const [px, py] = scene.sillPetals[i]!;
      ctx.fillStyle = i % 2 === 0 ? PETAL_BLUSH : PETAL_CREAM;
      pixel(ctx, px, py, 3, 1);
      pixel(ctx, px + 1, py - 1, 2, 1);
    }
    ctx.restore();
  }

  // 3. Delicate rising pixel steam from desk teacups in cool autumn/winter
  const steamStrength = Math.min(1, luts.winterAmount + luts.autumnAmount * 0.42);
  if (scene.steamSources && steamStrength > 0.12) {
    ctx.save();
    ctx.fillStyle = luts.night > 0.5 ? LAMP_CORE : MOON_PALE;
    for (let s = 0; s < scene.steamSources.length; s++) {
      const [sx, sy] = scene.steamSources[s]!;
      for (let p = 0; p < 5; p++) {
        const life = wrapUnit(phase * 0.42 + p * 0.2 + s * 0.37);
        const wy = sy - life * 16;
        const wx = sx + Math.sin(life * 5.2 + s * 1.7 + phase * 0.6) * 2.5;
        const alpha = Math.sin(life * Math.PI) * steamStrength * 0.36;
        ctx.globalAlpha = alpha;
        pixel(ctx, wx, wy, 1, 2);
      }
    }
    ctx.restore();
  }
}

function drawSunAndMoonBeams(
  ctx: CanvasRenderingContext2D,
  scene: SceneLighting,
  light: LightingSample,
  luts: GradingLuts,
  clock: DioramaClockState,
  phase: number,
  stormy: boolean,
): void {
  if (!scene.sunbeams || scene.sunbeams.length === 0) return;

  // 1. Daytime / Golden Hour volumetric sunbeams + sunlit floating dust motes
  if (light.sunbeamAlpha > 0.025 && !stormy) {
    const skew = clock.reducedMotion ? 0 : light.sunbeamSkewPx;
    const beamColor = rgbToCss(light.sunbeamColor);

    ctx.save();
    for (let b = 0; b < scene.sunbeams.length; b++) {
      const raw = scene.sunbeams[b]!;
      const shifted: PixelPolygon = raw.map(([x, y], index) => [index < 2 ? x : x + skew * 0.85, y]);

      // Inner core (slightly inset) for soft 2-step pixel volumetric depth
      const cxTop = (shifted[0]![0] + shifted[1]![0]) * 0.5;
      const cxBot = (shifted[2]![0] + shifted[3]![0]) * 0.5;
      const inner: PixelPolygon = [
        [lerp(cxTop, shifted[0]![0], 0.58), shifted[0]![1]],
        [lerp(cxTop, shifted[1]![0], 0.58), shifted[1]![1]],
        [lerp(cxBot, shifted[2]![0], 0.55), shifted[2]![1]],
        [lerp(cxBot, shifted[3]![0], 0.55), shifted[3]![1]],
      ];

      ctx.globalCompositeOperation = 'screen';
      const strength = light.sunbeamAlpha * (b === 0 ? 0.58 : 0.42);
      fillPolygons(ctx, [shifted], beamColor, strength * 0.55);
      fillPolygons(ctx, [inner], LAMP_CORE, strength * 0.48);

      // Sunlit floating dust motes strictly inside this shaft (richer in autumn & golden hour!)
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      tracePolygons(ctx, [shifted]);
      ctx.clip();
      const moteBoost = 1 + luts.autumnAmount * 0.5 + luts.dusk * 0.45;
      const moteCount = Math.round(10 * moteBoost);
      ctx.fillStyle = LAMP_CORE;
      for (let m = 0; m < moteCount; m++) {
        const u = wrapUnit((m * 0.37 + b * 0.19) + Math.sin(phase * 0.35 + m) * 0.08);
        const v = wrapUnit((m * 0.61 + b * 0.27) - phase * 0.045);
        const topX = lerp(shifted[0]![0], shifted[1]![0], u);
        const topY = lerp(shifted[0]![1], shifted[1]![1], u);
        const botX = lerp(shifted[3]![0], shifted[2]![0], u);
        const botY = lerp(shifted[3]![1], shifted[2]![1], u);
        const mx = lerp(topX, botX, v);
        const my = lerp(topY, botY, v);
        const sparkle = 0.35 + 0.65 * Math.sin(phase * 1.4 + m * 2.2);
        ctx.globalAlpha = light.sunbeamAlpha * sparkle * 0.85;
        pixel(ctx, mx, my, 1, 1);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 2. Quiet nocturnal moonlight beam when the moon is up (soft 3-tier feathered falloff)
  if (!stormy && light.moonAltitude > 0.12 && luts.night > 0.42) {
    const moonSkew = clock.reducedMotion ? 0 : Math.round(lerp(-22, 24, Math.max(0, Math.min(1, light.moonX))));
    const moonStrength = smoothstep(light.moonAltitude / 0.3) * smoothstep((luts.night - 0.42) / 0.4) * 0.11;
    if (moonStrength > 0.008) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const raw = scene.sunbeams[0]!;
      const shifted: PixelPolygon = raw.map(([x, y], index) => [index < 2 ? x : x + moonSkew, y]);
      const cxTop = (shifted[0]![0] + shifted[1]![0]) * 0.5;
      const cxBot = (shifted[2]![0] + shifted[3]![0]) * 0.5;
      const mid: PixelPolygon = [
        [lerp(cxTop, shifted[0]![0], 0.72), shifted[0]![1]],
        [lerp(cxTop, shifted[1]![0], 0.72), shifted[1]![1]],
        [lerp(cxBot, shifted[2]![0], 0.70), shifted[2]![1]],
        [lerp(cxBot, shifted[3]![0], 0.70), shifted[3]![1]],
      ];
      const core: PixelPolygon = [
        [lerp(cxTop, shifted[0]![0], 0.42), shifted[0]![1]],
        [lerp(cxTop, shifted[1]![0], 0.42), shifted[1]![1]],
        [lerp(cxBot, shifted[2]![0], 0.38), shifted[2]![1]],
        [lerp(cxBot, shifted[3]![0], 0.38), shifted[3]![1]],
      ];
      fillPolygons(ctx, [shifted], MOON_COOL, moonStrength * 0.36);
      fillPolygons(ctx, [mid], MOON_COOL, moonStrength * 0.42);
      fillPolygons(ctx, [core], MOONLIGHT, moonStrength * 0.38);
      ctx.restore();
    }
  }
}

function drawLampGlow(
  ctx: CanvasRenderingContext2D,
  lamp: LightSource,
  nightFactor: number,
  phase: number,
  reducedMotion: boolean,
): void {
  const ignition = smoothstep((nightFactor - lamp.threshold) / 0.22);
  if (ignition <= 0.005) return;

  // Very subtle warm filament breathing (calm, never flashing)
  const breathe = reducedMotion ? 1 : 0.96 + 0.04 * Math.sin(phase * 1.9 + lamp.x * 0.07);
  const g = ignition * breathe;
  const { x, y, spread, falloff, haloRadius, kind } = lamp;

  // 1. Soft feathered radial pixel glow (shifted slightly downward for shaded desk/ceiling fixtures)
  const glowY = kind === 'desk' ? y + 6 : kind === 'ceiling' ? y + 8 : y + 1;
  const rScale = kind === 'desk' ? 0.85 : 1.0;

  ctx.fillStyle = LAMP_WARM;
  ctx.globalAlpha = g * 0.07;
  drawEllipse(ctx, x, glowY + falloff * 0.25, spread * 0.62, falloff * 0.68);

  ctx.fillStyle = LAMP_WARM;
  ctx.globalAlpha = g * (kind === 'street' ? 0.13 : 0.10);
  drawEllipse(ctx, x, glowY, haloRadius * 1.15 * rScale, haloRadius * 0.92 * rScale);

  ctx.fillStyle = LAMP_MID;
  ctx.globalAlpha = g * (kind === 'street' ? 0.20 : 0.16);
  drawEllipse(ctx, x, glowY, Math.max(5, haloRadius * 0.62), Math.max(4, haloRadius * 0.52));

  ctx.fillStyle = LAMP_CORE;
  ctx.globalAlpha = g * 0.28;
  drawEllipse(ctx, x, y + 1, Math.max(3, haloRadius * 0.28), Math.max(2, haloRadius * 0.24));

  // 2. Soft feathered elliptical downward illumination pools (zero hard polygonal edges!)
  const poolY = y + falloff * 0.56;
  ctx.fillStyle = LAMP_WARM;
  ctx.globalAlpha = g * (kind === 'ceiling' ? 0.09 : 0.12);
  drawEllipse(ctx, x, poolY, spread * 0.52, falloff * 0.42);

  ctx.fillStyle = LAMP_MID;
  ctx.globalAlpha = g * (kind === 'ceiling' ? 0.09 : 0.14);
  drawEllipse(ctx, x, y + falloff * 0.42, spread * 0.34, falloff * 0.30);

  // 3. Soft warm surface bounce pool resting on desk / table / cobblestones below
  ctx.fillStyle = LAMP_CORE;
  ctx.globalAlpha = g * (kind === 'ceiling' ? 0.07 : 0.12);
  drawEllipse(ctx, x, y + falloff * 0.72, spread * 0.38, Math.max(4, falloff * 0.14));

  // 4. Crisp glowing filament/bulb center
  ctx.fillStyle = LAMP_CORE;
  ctx.globalAlpha = g * 0.94;
  if (kind === 'street') {
    pixel(ctx, x - 2, y - 2, 5, 4);
  } else {
    pixel(ctx, x - 3, y, 7, 2);
  }
}

function drawLitWindowsAndLamps(
  ctx: CanvasRenderingContext2D,
  scene: SceneLighting,
  location: LocationId,
  light: LightingSample,
  phase: number,
  reducedMotion: boolean,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // 1. Staggered glowing village & station windows
  if (scene.litWindows) {
    for (const win of scene.litWindows) {
      const on = smoothstep((light.nightFactor - win.threshold) / 0.18);
      if (on <= 0.005) continue;
      const w = win.warmth ?? 0.9;
      fillPolygons(ctx, [win.polygon], LAMP_MID, on * 0.42 * w);
      fillPolygons(ctx, [win.polygon], LAMP_CORE, on * 0.24 * w);

      // Subtle warm glow spill around the window pane
      let minX = 999;
      let maxX = 0;
      let minY = 999;
      let maxY = 0;
      for (const [px, py] of win.polygon) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      ctx.fillStyle = LAMP_WARM;
      ctx.globalAlpha = on * 0.12 * w;
      pixel(ctx, minX - 4, minY - 3, maxX - minX + 8, maxY - minY + 9);
    }
  }

  // 2. Warm lamps & streetlamps
  if (scene.lamps) {
    for (const lamp of scene.lamps) {
      drawLampGlow(ctx, lamp, light.nightFactor, phase, reducedMotion);
    }
  }

  // 3. Subtle gleam along train platform curved steel rails catching dusk/lamp light
  if (location === 'train_platform') {
    const gleam = Math.max(light.goldenHour * 0.55, light.lampGlow * 0.48);
    if (gleam > 0.05) {
      ctx.fillStyle = light.lampGlow > light.goldenHour ? LAMP_CORE : LAMP_MID;
      for (let i = 0; i < 10; i++) {
        const t = i / 10;
        const y = Math.round(lerp(174, 282, t));
        const rxLeft = Math.round(284 + Math.sin(t * 2.2) * 38 + t * 34);
        const rxRight = Math.round(308 + Math.sin(t * 2.0) * 44 + t * 114);
        const shimmer = reducedMotion ? 0.7 : 0.45 + 0.55 * Math.sin(phase * 1.4 + i * 1.3);
        ctx.globalAlpha = gleam * shimmer * 0.42;
        pixel(ctx, rxLeft, y, 2, 3);
        pixel(ctx, rxRight, y + 2, 2, 3);
      }
    }
  }

  ctx.restore();
}

/**
 * Full high-craft 480×288 pixel scene renderer:
 * 1) Cached HOPPER_40 split-tone day/night + seasonal foliage + sky-gradient + water-reflection grading
 * 2) Pixel-masked celestial bodies (layered sun, crescent moon, twinkling stars, drifting clouds)
 * 3) Window-mullion-preserving behind-glass weather, winter frost, and raindrop streaks
 * 4) Water glitter path, stormy lake ripples, fountain animation, snow crust & teacup steam
 * 5) Multi-band sunbeams with dust motes, moonlight beam, warm lamp halos & staggered lit windows
 * 6) Multi-depth seasonal weather & summer fireflies
 */
export function renderPixelScene(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  clock: DioramaClockState,
  location: LocationId,
  stormy: boolean,
): void {
  const analysis = getOrAnalyzePlate(image, location, width, height);
  if (!analysis) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, width, height);
    renderPixelAtmosphere(ctx, width, height, clock, location, stormy);
    return;
  }

  const scene = SCENE_LIGHTING[location];
  const light = sampleLighting(clock.timeOfDay, clock.seasonProgress, stormy);
  const luts = buildGradingLuts({
    timeOfDay: clock.timeOfDay,
    seasonProgress: clock.seasonProgress,
    stormy,
    isInterior: scene.isInterior,
    light,
  });

  // 1. Pixel-accurate HOPPER_40 graded plate (sky, clouds, foliage, water, split-tone lighting)
  ctx.imageSmoothingEnabled = false;
  renderGradedPlate(ctx, analysis, luts, light, stormy);

  // Smooth monotonic motion phase (C1-smooth acceleration/deceleration across leap transitions)
  const phase = clock.reducedMotion ? 0 : (clock.weatherPhase ?? clock.elapsedSec);

  // 2. Pixel-masked Sky, Celestial, Drifting Clouds & Behind-Window Weather (preserves mullions!)
  if (scene.windows || scene.skylines) {
    const layer = ensureSkyLayer(width, height);
    if (layer) {
      const lctx = layer.ctx;
      lctx.clearRect(0, 0, width, height);
      lctx.save();

      // Warm horizon bloom at dawn/dusk
      const horizonWarm = Math.max(luts.dawn * 0.85, luts.dusk) * (stormy ? 0.35 : 1);
      if (horizonWarm > 0.04) {
        const bandH = Math.max(18, Math.round((analysis.skyMaxY - analysis.skyMinY) * 0.36));
        lctx.fillStyle = luts.dusk > luts.dawn ? LAMP_WARM : '#e8b29c';
        lctx.globalAlpha = horizonWarm * 0.24;
        pixel(lctx, 0, analysis.skyMaxY - bandH, width, bandH);
        lctx.fillStyle = LAMP_MID;
        lctx.globalAlpha = horizonWarm * 0.18;
        pixel(lctx, 0, analysis.skyMaxY - Math.round(bandH * 0.45), width, Math.round(bandH * 0.45));
      }

      // Twinkling tiered stars (fading gently near horizon)
      if (light.starAlpha > 0.02) {
        const starSpanY = Math.max(24, analysis.skyMaxY - analysis.skyMinY);
        for (let i = 0; i < 58; i++) {
          const sx = (17 + i * 107 + i * i * 11) % width;
          const sy = analysis.skyMinY + ((7 + i * 43 + i * i * 5) % Math.max(16, Math.floor(starSpanY * 0.84)));
          const heightFade = 1 - ((sy - analysis.skyMinY) / starSpanY) * 0.72;
          const twinkle = clock.reducedMotion
            ? 0.85
            : 0.62 + 0.38 * Math.sin(clock.elapsedSec * (1.1 + (i % 5) * 0.25) + i * 2.1);
          const bright = i % 9 === 0;
          lctx.globalAlpha = light.starAlpha * heightFade * twinkle * (bright ? 0.92 : 0.56);
          lctx.fillStyle = bright ? PETAL_CREAM : MOONLIGHT;
          pixel(lctx, sx, sy, 1, 1);
          if (bright) {
            lctx.globalAlpha *= 0.48;
            pixel(lctx, sx - 1, sy, 3, 1);
            pixel(lctx, sx, sy - 1, 1, 3);
          }
        }
      }

      // Celestial discs (layered sun + crescent moon)
      if (scene.celestial && !stormy) {
        const [left, right, horizon, arc] = scene.celestial;
        if (light.sunAltitude > 0.01) {
          const sunAlpha = smoothstep(light.sunAltitude / 0.22) * (0.72 + horizonWarm * 0.25);
          drawLayeredSun(
            lctx,
            lerp(left, right, light.sunX),
            horizon - light.sunAltitude * arc,
            scene.isInterior ? 5 : 7,
            sunAlpha,
            horizonWarm,
          );
        }
        if (light.moonAltitude > 0.01 && luts.night > 0.15) {
          const dawnFade = 1 - luts.dawn * 0.55;
          const moonAlpha =
            smoothstep(light.moonAltitude / 0.22) * smoothstep((luts.night - 0.15) / 0.4) * dawnFade;
          drawCrescentMoon(
            lctx,
            lerp(left, right, light.moonX),
            horizon - light.moonAltitude * arc,
            scene.isInterior ? 4 : 6,
            moonAlpha,
          );
        }
      }

      // Slow-drifting pixel clouds
      drawDriftingClouds(lctx, width, analysis.skyMinY, analysis.skyMaxY, phase, luts, stormy, location);

      // Behind-glass exterior weather for interior scenes (stays cleanly behind mullions!)
      if (scene.isInterior) {
        if (stormy) {
          drawWeatherParticles(lctx, width, height, luts.season, phase, luts.night, 1, true, scene, true);
        } else {
          drawWeatherParticles(
            lctx,
            width,
            height,
            luts.season,
            phase,
            luts.night,
            1 - luts.seasonBlend,
            false,
            scene,
            true,
          );
          drawWeatherParticles(
            lctx,
            width,
            height,
            luts.nextSeason,
            phase,
            luts.night,
            luts.seasonBlend,
            false,
            scene,
            true,
          );
        }
      }

      // Clip cleanly to exact sky / window glass pixel mask (wooden frames & branches stay sharp!)
      lctx.globalCompositeOperation = 'destination-in';
      lctx.globalAlpha = 1;
      lctx.drawImage(analysis.skyClipCanvas, 0, 0);
      lctx.restore();

      ctx.drawImage(layer.canvas, 0, 0);
    }
  }

  // 3. Interior windowpane frost crystals & sliding raindrop beads
  drawWindowFrostAndRain(ctx, analysis, scene, luts, phase, stormy);

  // 4. Water reflections shimmer, raindrop ripples & fountain animation
  drawWaterShimmerAndRipples(ctx, scene, location, light, luts, phase, stormy);

  // 5. Seasonal surface accents (two-tone snow caps, resting sill petals, teacup steam)
  drawSeasonalSurfaceDetails(ctx, scene, luts, phase);

  // 6. Volumetric sunbeams + sunlit dust motes + nocturnal moonlight shaft
  drawSunAndMoonBeams(ctx, scene, light, luts, clock, phase, stormy);

  // 7. Staggered lit village/station windows + warm layered lamp halos & rail gleam
  drawLitWindowsAndLamps(ctx, scene, location, light, clock.elapsedSec, clock.reducedMotion);

  // 8. Foreground outdoor weather & summer fireflies
  if (!scene.isInterior) {
    ctx.save();
    if (stormy) {
      drawWeatherParticles(ctx, width, height, luts.season, phase, luts.night, 1, true, scene, false);
    } else {
      drawWeatherParticles(
        ctx,
        width,
        height,
        luts.season,
        phase,
        luts.night,
        1 - luts.seasonBlend,
        false,
        scene,
        false,
      );
      drawWeatherParticles(
        ctx,
        width,
        height,
        luts.nextSeason,
        phase,
        luts.night,
        luts.seasonBlend,
        false,
        scene,
        false,
      );
    }
    ctx.restore();
  }
}

/**
 * Fallback atmosphere-only overlay (used when no source HTMLImageElement is available).
 */
export function renderPixelAtmosphere(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  clock: DioramaClockState,
  location: LocationId,
  stormy: boolean,
): void {
  const scene = SCENE_LIGHTING[location];
  const light = sampleLighting(clock.timeOfDay, clock.seasonProgress, stormy);
  const luts = buildGradingLuts({
    timeOfDay: clock.timeOfDay,
    seasonProgress: clock.seasonProgress,
    stormy,
    isInterior: scene.isInterior,
    light,
  });

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#2b3b52';
  ctx.globalAlpha = luts.night * 0.74;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';

  const phase = clock.reducedMotion ? 0 : clock.elapsedSec;
  drawSeasonalSurfaceDetails(ctx, scene, luts, phase);
  drawSunAndMoonBeams(ctx, scene, light, luts, clock, phase, stormy);
  drawLitWindowsAndLamps(ctx, scene, location, light, clock.elapsedSec, clock.reducedMotion);

  if (!scene.isInterior) {
    if (stormy) {
      drawWeatherParticles(ctx, width, height, luts.season, phase, luts.night, 1, true, scene, false);
    } else {
      drawWeatherParticles(ctx, width, height, luts.season, phase, luts.night, 1 - luts.seasonBlend, false, scene, false);
      drawWeatherParticles(ctx, width, height, luts.nextSeason, phase, luts.night, luts.seasonBlend, false, scene, false);
    }
  }
  ctx.restore();
}
