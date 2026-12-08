import { describe, expect, it } from 'vitest';
import {
  createClockState,
  startLeapTransition,
  stepClock,
} from '../clock';
import { computeRelativeLuminance, sampleLighting } from '../lighting';
import {
  buildGradingLuts,
  computeSeasonWeights,
  HOPPER_40,
} from '../palette-grade';

describe('HOPPER_40 palette grading & seasonal transitions', () => {
  it('loads all 40 HOPPER_40 palette entries with valid luminance', () => {
    expect(HOPPER_40).toHaveLength(40);
    for (const c of HOPPER_40) {
      expect(c.r).toBeGreaterThanOrEqual(0);
      expect(c.r).toBeLessThanOrEqual(255);
      expect(c.luma).toBeGreaterThanOrEqual(0);
      expect(c.luma).toBeLessThanOrEqual(1);
    }
  });

  it('produces pure canonical season weights at integers and smooth blends in between', () => {
    const spring = computeSeasonWeights(0);
    expect(spring.season).toBe('spring');
    expect(spring.springAmount).toBe(1);
    expect(spring.winterAmount).toBe(0);

    const autumn = computeSeasonWeights(2);
    expect(autumn.season).toBe('autumn');
    expect(autumn.autumnAmount).toBe(1);

    const winter = computeSeasonWeights(3);
    expect(winter.season).toBe('winter');
    expect(winter.winterAmount).toBe(1);

    // Mid-transition smoothly blends without exceeding 1 total
    const mid = computeSeasonWeights(2.7);
    expect(mid.autumnAmount).toBeGreaterThan(0);
    expect(mid.winterAmount).toBeGreaterThan(0);
    expect(mid.autumnAmount + mid.winterAmount).toBeCloseTo(1, 5);
  });

  it('produces clearly distinct seasonal foliage LUTs and smooth photo-safe day/night grading', () => {
    // Index 17 is sage green (#6E8B5E)
    const sageIdx = 17 * 3;
    const sample = (seasonProgress: number, timeOfDay = 0.48) =>
      buildGradingLuts({
        timeOfDay,
        seasonProgress,
        stormy: false,
        isInterior: false,
        light: sampleLighting(timeOfDay, seasonProgress, false),
      });

    const spr = sample(0);
    const sum = sample(1);
    const aut = sample(2);
    const win = sample(3);

    // Autumn foliage shifts strongly warmer (red > green); summer stays lush green (green > red)
    expect(sum.foliage[sageIdx + 1]!).toBeGreaterThan(sum.foliage[sageIdx]!);
    expect(aut.foliage[sageIdx]!).toBeGreaterThan(aut.foliage[sageIdx + 1]!);
    // Winter foliage shifts cool/blue-slate relative to autumn
    expect(win.foliage[sageIdx + 2]!).toBeGreaterThan(aut.foliage[sageIdx + 2]!);
    // Spring is brighter/fresher than deep summer canopy
    expect(spr.foliage[sageIdx + 1]!).toBeGreaterThan(sum.foliage[sageIdx + 1]!);

    // Night dims sunlit cream (index 10) substantially while keeping shadows readable (not crushed to 0)
    const noon = sample(0, 0.5);
    const midnight = sample(0, 0.0);
    const creamIdx = 10 * 3;
    const noonCreamLum = computeRelativeLuminance({
      r: noon.base[creamIdx]!,
      g: noon.base[creamIdx + 1]!,
      b: noon.base[creamIdx + 2]!,
    });
    const nightCreamLum = computeRelativeLuminance({
      r: midnight.base[creamIdx]!,
      g: midnight.base[creamIdx + 1]!,
      b: midnight.base[creamIdx + 2]!,
    });
    expect(noonCreamLum - nightCreamLum).toBeGreaterThan(0.35);
    expect(nightCreamLum).toBeGreaterThan(0.12);
  });

  it('keeps weatherPhase strictly monotonic across leap start and leap end', () => {
    let clock = createClockState({ timeOfDay: 0.34, seasonProgress: 0, age: 8 });
    clock = stepClock(clock, 0.05);
    clock = startLeapTransition(clock, {
      toSeasonProgress: 1,
      toAge: 10,
      toTimeOfDay: 0.48,
    });

    let prevPhase = clock.weatherPhase ?? 0;
    let maxStep = 0;
    for (let i = 0; i < 200; i++) {
      clock = stepClock(clock, 1 / 60);
      const nextPhase = clock.weatherPhase ?? 0;
      expect(nextPhase).toBeGreaterThanOrEqual(prevPhase);
      maxStep = Math.max(maxStep, nextPhase - prevPhase);
      prevPhase = nextPhase;
    }
    expect(clock.mode).toBe('ambient');
    // Smooth acceleration without sudden discontinuous jump
    expect(maxStep).toBeLessThan(0.06);
  });
});
