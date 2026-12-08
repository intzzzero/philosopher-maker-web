import type { EndingSeasonId } from '../engine/types';
import { smoothstep, wrapUnit } from './clock';
import type { LightingSample, RGB, SeasonCycleName, SeasonPalette } from './types';

/**
 * Hopper-inspired muted 8-color seed palette from PLAN_v2.md §8.
 */
export const SEED_PALETTE = {
  deepNight: '#1E2423',
  forestDark: '#34473D',
  mossMid: '#66765B',
  oliveMuted: '#A6A47D',
  warmSand: '#D6C5A0',
  morningPlaster: '#E9DFC8',
  agedWood: '#997458',
  duskPlum: '#61536E',
} as const;

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  };
}

export function rgbToCss(color: RGB, alpha = 1): string {
  if (alpha >= 0.999) {
    return `rgb(${color.r}, ${color.g}, ${color.b})`;
  }
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha.toFixed(3)})`;
}

export function computeRelativeLuminance(color: RGB): number {
  return (0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b) / 255;
}

interface SkyStop {
  readonly t: number;
  readonly top: RGB;
  readonly mid: RGB;
  readonly horizon: RGB;
}

const SKY_STOPS: readonly SkyStop[] = [
  // 0.00 Midnight (deep Hopper indigo)
  {
    t: 0.0,
    top: { r: 18, g: 24, b: 40 },
    mid: { r: 28, g: 38, b: 58 },
    horizon: { r: 44, g: 54, b: 76 },
  },
  // 0.22 Dawn (soft lavender-rose to apricot horizon)
  {
    t: 0.22,
    top: { r: 58, g: 68, b: 94 },
    mid: { r: 136, g: 118, b: 130 },
    horizon: { r: 228, g: 176, b: 136 },
  },
  // 0.34 Clear Morning
  {
    t: 0.34,
    top: { r: 112, g: 146, b: 164 },
    mid: { r: 168, g: 188, b: 184 },
    horizon: { r: 238, g: 226, b: 198 },
  },
  // 0.50 Midday
  {
    t: 0.5,
    top: { r: 92, g: 134, b: 160 },
    mid: { r: 152, g: 180, b: 186 },
    horizon: { r: 228, g: 222, b: 202 },
  },
  // 0.68 Late Afternoon / Copper Dusk
  {
    t: 0.68,
    top: { r: 76, g: 82, b: 114 },
    mid: { r: 182, g: 118, b: 88 },
    horizon: { r: 238, g: 162, b: 102 },
  },
  // 0.78 Twilight / Blue Hour
  {
    t: 0.78,
    top: { r: 34, g: 42, b: 68 },
    mid: { r: 74, g: 72, b: 106 },
    horizon: { r: 148, g: 100, b: 98 },
  },
  // 0.90 Night
  {
    t: 0.9,
    top: { r: 20, g: 26, b: 42 },
    mid: { r: 30, g: 40, b: 60 },
    horizon: { r: 46, g: 56, b: 78 },
  },
  // 1.00 Wrap to Midnight
  {
    t: 1.0,
    top: { r: 18, g: 24, b: 40 },
    mid: { r: 28, g: 38, b: 58 },
    horizon: { r: 44, g: 54, b: 76 },
  },
];

function sampleSkyGradient(timeOfDay: number): { top: RGB; mid: RGB; horizon: RGB } {
  const t = wrapUnit(timeOfDay);
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const a = SKY_STOPS[i]!;
    const b = SKY_STOPS[i + 1]!;
    if (t >= a.t && t <= b.t) {
      const localT = smoothstep((t - a.t) / (b.t - a.t));
      return {
        top: lerpRgb(a.top, b.top, localT),
        mid: lerpRgb(a.mid, b.mid, localT),
        horizon: lerpRgb(a.horizon, b.horizon, localT),
      };
    }
  }
  const fallback = SKY_STOPS[0]!;
  return { top: fallback.top, mid: fallback.mid, horizon: fallback.horizon };
}

const SEASON_ORDER: readonly SeasonCycleName[] = ['spring', 'summer', 'autumn', 'winter'];

const SEASON_SKY_BIAS: Record<SeasonCycleName, RGB> = {
  spring: { r: 233, g: 223, b: 200 },
  summer: { r: 162, g: 184, b: 178 },
  autumn: { r: 214, g: 164, b: 118 },
  winter: { r: 158, g: 172, b: 186 },
};

function sampleSeasonalSkyBias(seasonOrProgress: SeasonCycleName | number): RGB {
  if (typeof seasonOrProgress === 'string') {
    return SEASON_SKY_BIAS[seasonOrProgress];
  }
  const wrapped = ((seasonOrProgress % 4) + 4) % 4;
  const idxA = Math.floor(wrapped) % 4;
  const idxB = (idxA + 1) % 4;
  const frac = smoothstep(wrapped - Math.floor(wrapped));
  return lerpRgb(SEASON_SKY_BIAS[SEASON_ORDER[idxA]!], SEASON_SKY_BIAS[SEASON_ORDER[idxB]!], frac);
}

/**
 * Samples continuous, photo-safe outdoor & indoor lighting from timeOfDay and
 * either a discrete SeasonCycleName or continuous seasonProgress (0..8).
 */
export function sampleLighting(
  timeOfDay: number,
  seasonOrProgress: SeasonCycleName | number,
  stormy = false,
): LightingSample {
  const t = wrapUnit(timeOfDay);
  const rawSky = sampleSkyGradient(t);
  const season: SeasonCycleName =
    typeof seasonOrProgress === 'string'
      ? seasonOrProgress
      : (SEASON_ORDER[Math.floor(((seasonOrProgress % 4) + 4) % 4)] ?? 'spring');

  const biasStrength = stormy ? 0.22 : 0.14;
  const biasColor = stormy ? { r: 75, g: 91, b: 103 } : sampleSeasonalSkyBias(seasonOrProgress);

  const skyTop = lerpRgb(rawSky.top, biasColor, biasStrength * 0.7);
  const skyMid = lerpRgb(rawSky.mid, biasColor, biasStrength);
  const skyHorizon = lerpRgb(rawSky.horizon, biasColor, biasStrength * 0.8);

  // Smooth daylight curve: 0 at midnight (0.0), 1 at noon (0.5)
  const rawDay = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
  const daylight = stormy ? rawDay * 0.65 : rawDay;
  const nightFactor = 1 - daylight;

  // Golden hour peaks gently around dawn (0.25) and dusk (0.70)
  const dawnPeak = Math.exp(-(((t - 0.25) / 0.08) ** 2));
  const duskPeak = Math.exp(-(((t - 0.7) / 0.09) ** 2));
  const goldenHour = Math.min(1, dawnPeak * 0.8 + duskPeak);

  // Smooth dusk/night desk lamp & streetlamp ignition (never abrupt flash)
  const lampGlow = smoothstep((nightFactor - 0.42) / 0.28);

  // Celestial arcs
  const sunPhase = (t - 0.22) / 0.56; // 0 at dawn, 0.5 at noon, 1 at dusk
  const sunX = sunPhase;
  const sunAltitude = sunPhase >= 0 && sunPhase <= 1 ? Math.sin(sunPhase * Math.PI) : 0;

  const moonPhase = wrapUnit(t + 0.5);
  const moonArc = (moonPhase - 0.22) / 0.56;
  const moonX = moonArc;
  const moonAltitude = moonArc >= 0 && moonArc <= 1 ? Math.sin(moonArc * Math.PI) : 0;

  // Interior color-temperature multiply tint
  const dayInteriorTint =
    season === 'autumn'
      ? { r: 244, g: 224, b: 196 }
      : season === 'winter'
        ? { r: 214, g: 224, b: 234 }
        : { r: 244, g: 238, b: 224 };
  const duskInteriorTint = { r: 220, g: 168, b: 126 };
  const nightInteriorTint = { r: 58, g: 66, b: 90 };

  let interiorTint = lerpRgb(nightInteriorTint, dayInteriorTint, smoothstep(daylight));
  interiorTint = lerpRgb(interiorTint, duskInteriorTint, goldenHour * 0.45);
  const interiorTintAlpha = lerp(0.56, stormy ? 0.24 : 0.12, daylight);

  // Window light shaft sweeping across floor & wall during day
  const sunbeamAlpha = stormy ? 0.04 : Math.max(0, sunAltitude * (0.28 + goldenHour * 0.14));
  const sunbeamSkewPx = Math.round(lerp(-38, 42, Math.max(0, Math.min(1, sunPhase))));
  const sunbeamColor = lerpRgb(
    { r: 233, g: 223, b: 200 },
    { r: 228, g: 166, b: 108 },
    goldenHour * (season === 'autumn' ? 1 : 0.7),
  );

  const starAlpha = smoothstep((nightFactor - 0.62) / 0.25) * (stormy ? 0.2 : 1);

  return {
    skyTop,
    skyMid,
    skyHorizon,
    daylight,
    nightFactor,
    goldenHour,
    lampGlow,
    sunX,
    sunAltitude,
    moonX,
    moonAltitude,
    interiorTint,
    interiorTintAlpha,
    sunbeamAlpha,
    sunbeamSkewPx,
    sunbeamColor,
    starAlpha,
  };
}

export function getSeasonPalette(season: SeasonCycleName, stormy = false): SeasonPalette {
  switch (season) {
    case 'spring':
      return {
        season: 'spring',
        foliagePrimary: '#66765B',
        foliageHighlight: '#A6A47D',
        foliageShadow: '#34473D',
        accentColor: '#DFC2BC',
        particleColor: '#E9D2CE',
        outfitPrimary: '#D6C5A0',
        outfitSecondary: '#66765B',
        isRainy: false,
      };
    case 'summer':
      return {
        season: 'summer',
        foliagePrimary: '#34473D',
        foliageHighlight: '#66765B',
        foliageShadow: '#1E2423',
        accentColor: stormy ? '#6E818E' : '#A6A47D',
        particleColor: stormy ? '#B6C5CE' : '#E9DFC8',
        outfitPrimary: '#E9DFC8',
        outfitSecondary: '#34473D',
        isRainy: stormy,
      };
    case 'autumn':
      return {
        season: 'autumn',
        foliagePrimary: '#997458',
        foliageHighlight: '#C9975E',
        foliageShadow: '#61433A',
        accentColor: '#B8694B',
        particleColor: '#C98A54',
        outfitPrimary: '#997458',
        outfitSecondary: '#61536E',
        isRainy: false,
      };
    case 'winter':
      return {
        season: 'winter',
        foliagePrimary: '#524943',
        foliageHighlight: '#C7D1D8',
        foliageShadow: '#1E2423',
        accentColor: '#DCE2E6',
        particleColor: '#E9ECEE',
        outfitPrimary: '#61536E',
        outfitSecondary: '#D6C5A0',
        isRainy: false,
      };
  }
}

export function resolveEndingSeasonPreset(endingSeason: EndingSeasonId): {
  season: SeasonCycleName;
  timeOfDay: number;
  stormy: boolean;
} {
  switch (endingSeason) {
    case 'spring_return':
      return { season: 'spring', timeOfDay: 0.34, stormy: false };
    case 'winter_dawn':
      return { season: 'winter', timeOfDay: 0.21, stormy: false };
    case 'autumn_clear':
      return { season: 'autumn', timeOfDay: 0.66, stormy: false };
    case 'summer_after_rain':
      return { season: 'summer', timeOfDay: 0.36, stormy: false };
  }
}
