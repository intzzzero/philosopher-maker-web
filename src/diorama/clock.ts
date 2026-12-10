import type { DioramaClockState, SeasonCycleName } from './types';

/** Spec: ambient fast-day loop ~18–24s per full day. */
export const AMBIENT_DAY_DURATION_SEC = 21.0;

/** Spec: compressed leap timelapse 2–3s on choice confirmation. */
export const LEAP_DURATION_SEC = 2.6;

/**
 * Spec: 1.5–2 smooth day/night waves during leap, strictly < 3Hz.
 * We select integer full rotations (1 when shortestForward >= 0.5, else 2) so total
 * travel stays in [1.5, 2.5) days and lands seamlessly on toTimeOfDay with zero jump.
 */
export const LEAP_DAY_WAVES = 2;

/** Fast-settle duration on gentle second tap/click during leap. */
export const FAST_SETTLE_REMAINING_SEC = 0.22;

/** Calm static color-temperature crossfade duration when prefers-reduced-motion is active. */
export const REDUCED_MOTION_FADE_SEC = 0.45;

/** Maximum per-frame delta clamp so returning from background tab never jumps wildly. */
export const MAX_DELTA_SEC = 0.1;

export function wrapUnit(value: number): number {
  const mod = value % 1;
  return mod < 0 ? mod + 1 : mod;
}

export function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function createClockState(options?: {
  timeOfDay?: number;
  seasonProgress?: number;
  age?: number;
  reducedMotion?: boolean;
}): DioramaClockState {
  const timeOfDay = wrapUnit(options?.timeOfDay ?? 0.34);
  const seasonProgress = options?.seasonProgress ?? 0;
  const age = options?.age ?? 8;
  return {
    timeOfDay,
    seasonProgress,
    visualAge: age,
    elapsedSec: 0,
    weatherPhase: 0,
    wallClockTurns: timeOfDay * 2,
    calendarFlipProgress: 0,
    mode: 'ambient',
    leap: null,
    reducedMotion: options?.reducedMotion ?? false,
  };
}

export function setReducedMotion(
  clock: DioramaClockState,
  reducedMotion: boolean,
): DioramaClockState {
  if (clock.reducedMotion === reducedMotion) return clock;
  if (reducedMotion && clock.leap) {
    return {
      ...clock,
      reducedMotion: true,
      leap: {
        ...clock.leap,
        fromTimeOfDay: clock.timeOfDay,
        fromSeasonProgress: clock.seasonProgress,
        fromAge: clock.visualAge,
        waves: 0,
        durationSec: REDUCED_MOTION_FADE_SEC,
        elapsedSec: 0,
      },
    };
  }
  return { ...clock, reducedMotion };
}

export function startLeapTransition(
  clock: DioramaClockState,
  target: {
    toSeasonProgress: number;
    toAge: number;
    toTimeOfDay: number;
    durationSec?: number;
  },
): DioramaClockState {
  const durationSec = clock.reducedMotion
    ? REDUCED_MOTION_FADE_SEC
    : (target.durationSec ?? LEAP_DURATION_SEC);
  const shortestForward = wrapUnit(wrapUnit(target.toTimeOfDay) - clock.timeOfDay);
  const fullRotations = clock.reducedMotion ? 0 : shortestForward >= 0.5 ? 1 : LEAP_DAY_WAVES;

  return {
    ...clock,
    mode: 'leap',
    calendarFlipProgress: 0,
    leap: {
      fromSeasonProgress: clock.seasonProgress,
      toSeasonProgress: target.toSeasonProgress,
      fromAge: clock.visualAge,
      toAge: target.toAge,
      fromTimeOfDay: clock.timeOfDay,
      toTimeOfDay: wrapUnit(target.toTimeOfDay),
      elapsedSec: 0,
      durationSec,
      waves: fullRotations,
      fastSettling: false,
    },
  };
}

/**
 * Allows a gentle second tap/click during a leap transition to fast-settle
 * without skipping any stage, season, or age update.
 */
export function fastSettleLeap(clock: DioramaClockState): DioramaClockState {
  if (clock.mode !== 'leap' || !clock.leap || clock.leap.fastSettling) {
    return clock;
  }

  const remaining = clock.leap.durationSec - clock.leap.elapsedSec;
  if (remaining <= FAST_SETTLE_REMAINING_SEC) {
    return clock;
  }

  // Drop remaining rotations so a quick advance never compresses them into a flash.
  return {
    ...clock,
    leap: {
      ...clock.leap,
      fromTimeOfDay: clock.timeOfDay,
      fromSeasonProgress: clock.seasonProgress,
      fromAge: clock.visualAge,
      waves: 0,
      elapsedSec: 0,
      durationSec: FAST_SETTLE_REMAINING_SEC,
      fastSettling: true,
    },
  };
}

/**
 * Pure clock tick advancing continuous ambient flow or leap timelapse.
 */
export function stepClock(clock: DioramaClockState, rawDeltaSec: number): DioramaClockState {
  const dt = Math.max(0, Math.min(MAX_DELTA_SEC, rawDeltaSec));
  if (dt === 0) return clock;

  const nextElapsed = clock.elapsedSec + dt;

  if (clock.mode === 'leap' && clock.leap) {
    const leap = clock.leap;
    const nextLeapElapsed = leap.elapsedSec + dt;
    const linearT = Math.min(1, nextLeapElapsed / leap.durationSec);
    const easedT = smoothstep(linearT);
    const prevWeatherPhase = clock.weatherPhase ?? clock.elapsedSec;
    const leapWindScale =
      clock.reducedMotion || leap.fastSettling ? 1 : 1 + 1.8 * Math.sin(linearT * Math.PI);
    const nextWeatherPhase = clock.reducedMotion
      ? prevWeatherPhase
      : prevWeatherPhase + dt * leapWindScale;

    const nextSeasonProgress =
      leap.fromSeasonProgress + (leap.toSeasonProgress - leap.fromSeasonProgress) * easedT;
    const nextVisualAge = leap.fromAge + (leap.toAge - leap.fromAge) * easedT;

    // Abbreviated and reduced-motion leaps follow the shortest arc with no extra rotations.
    const forward = wrapUnit(leap.toTimeOfDay - leap.fromTimeOfDay);
    const dayDelta = leap.waves === 0 && forward > 0.5 ? forward - 1 : forward;
    const totalDayTravel = leap.waves + dayDelta;
    const nextTimeOfDay = wrapUnit(leap.fromTimeOfDay + totalDayTravel * easedT);

    // Wall clock hands spin briskly during normal leap, stay still under reduced motion
    const nextWallClockTurns = clock.reducedMotion
      ? nextTimeOfDay * 2
      : clock.wallClockTurns + dt * 5.2;

    const calendarFlipProgress = clock.reducedMotion ? 0 : (linearT * 3) % 1;

    if (linearT >= 1) {
      return {
        ...clock,
        timeOfDay: leap.toTimeOfDay,
        seasonProgress: leap.toSeasonProgress,
        visualAge: leap.toAge,
        elapsedSec: nextElapsed,
        weatherPhase: nextWeatherPhase,
        wallClockTurns: leap.toTimeOfDay * 2,
        calendarFlipProgress: 0,
        mode: 'ambient',
        leap: null,
      };
    }

    return {
      ...clock,
      timeOfDay: nextTimeOfDay,
      seasonProgress: nextSeasonProgress,
      visualAge: nextVisualAge,
      elapsedSec: nextElapsed,
      weatherPhase: nextWeatherPhase,
      wallClockTurns: nextWallClockTurns,
      calendarFlipProgress,
      leap: {
        ...leap,
        elapsedSec: nextLeapElapsed,
      },
    };
  }

  // Ambient flow while player reads and chooses
  if (clock.reducedMotion) {
    return {
      ...clock,
      elapsedSec: nextElapsed,
      calendarFlipProgress: 0,
    };
  }

  const dayAdvance = dt / AMBIENT_DAY_DURATION_SEC;
  const nextTimeOfDay = wrapUnit(clock.timeOfDay + dayAdvance);
  const nextWeatherPhase = (clock.weatherPhase ?? clock.elapsedSec) + dt;
  return {
    ...clock,
    timeOfDay: nextTimeOfDay,
    elapsedSec: nextElapsed,
    weatherPhase: nextWeatherPhase,
    wallClockTurns: clock.wallClockTurns + dayAdvance * 2,
    calendarFlipProgress: 0,
  };
}

export function getSeasonFromProgress(seasonProgress: number): SeasonCycleName {
  const seasons: readonly SeasonCycleName[] = ['spring', 'summer', 'autumn', 'winter'];
  const idx = Math.floor(((seasonProgress % 4) + 4) % 4);
  return seasons[idx] ?? 'spring';
}

export function getSeasonLabelKo(season: SeasonCycleName): string {
  switch (season) {
    case 'spring':
      return '봄';
    case 'summer':
      return '여름';
    case 'autumn':
      return '가을';
    case 'winter':
      return '겨울';
  }
}

export function getTimeOfDayLabelKo(timeOfDay: number): string {
  const t = wrapUnit(timeOfDay);
  if (t >= 0.22 && t < 0.36) return '아침';
  if (t >= 0.36 && t < 0.62) return '낮';
  if (t >= 0.62 && t < 0.78) return '노을';
  if (t >= 0.78 || t < 0.14) return '밤';
  return '새벽';
}

/**
 * Computes maximum instantaneous day/night wave frequency in Hz for photo-safety verification.
 * Worst-case total travel is < 2.5 days over LEAP_DURATION_SEC with smoothstep peak derivative 1.5.
 */
export function getMaxLeapFrequencyHz(): number {
  return (1.5 * (LEAP_DAY_WAVES + 0.5)) / LEAP_DURATION_SEC;
}
