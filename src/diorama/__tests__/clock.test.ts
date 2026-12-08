import { describe, expect, it } from 'vitest';
import {
  AMBIENT_DAY_DURATION_SEC,
  CHARACTER_ANCHOR_RECT,
  computeRelativeLuminance,
  createClockState,
  fastSettleLeap,
  getMaxLeapFrequencyHz,
  hitTestPropSlot,
  LEAP_DAY_WAVES,
  LEAP_DURATION_SEC,
  PROP_SLOT_HITBOXES,
  rectsOverlap,
  REDUCED_MOTION_FADE_SEC,
  sampleCharacterMotion,
  sampleLighting,
  setReducedMotion,
  startLeapTransition,
  stepClock,
} from '../index';

describe('Diorama continuous clock & lighting', () => {
  it('runs ambient fast-day loop within 18–24s per full day', () => {
    expect(AMBIENT_DAY_DURATION_SEC).toBeGreaterThanOrEqual(18);
    expect(AMBIENT_DAY_DURATION_SEC).toBeLessThanOrEqual(24);

    let clock = createClockState({ timeOfDay: 0.25, seasonProgress: 0, age: 8 });
    // Advance half a day in 60fps steps
    const halfDaySteps = Math.round((AMBIENT_DAY_DURATION_SEC / 2) * 60);
    for (let i = 0; i < halfDaySteps; i++) {
      clock = stepClock(clock, 1 / 60);
    }
    expect(clock.timeOfDay).toBeCloseTo(0.75, 2);
    expect(clock.mode).toBe('ambient');
  });

  it('runs 2–3s leap timelapse strictly below 3Hz photo-safety limit', () => {
    expect(LEAP_DURATION_SEC).toBeGreaterThanOrEqual(2);
    expect(LEAP_DURATION_SEC).toBeLessThanOrEqual(3);
    expect(LEAP_DAY_WAVES).toBeGreaterThanOrEqual(1.5);
    expect(LEAP_DAY_WAVES).toBeLessThanOrEqual(2);
    expect(getMaxLeapFrequencyHz()).toBeLessThan(3);

    let clock = createClockState({ timeOfDay: 0.34, seasonProgress: 0, age: 8 });
    clock = startLeapTransition(clock, {
      toSeasonProgress: 1,
      toAge: 10,
      toTimeOfDay: 0.48,
    });
    expect(clock.mode).toBe('leap');

    let prevLuminance: number | null = null;
    let maxFrameLuminanceDelta = 0;

    // Simulate 3 seconds at 60fps
    for (let i = 0; i < 180; i++) {
      clock = stepClock(clock, 1 / 60);
      const sample = sampleLighting(clock.timeOfDay, clock.seasonProgress);
      const lum = computeRelativeLuminance(sample.skyMid);
      if (prevLuminance !== null) {
        maxFrameLuminanceDelta = Math.max(maxFrameLuminanceDelta, Math.abs(lum - prevLuminance));
      }
      prevLuminance = lum;
    }

    expect(clock.mode).toBe('ambient');
    expect(clock.seasonProgress).toBeCloseTo(1, 5);
    expect(clock.visualAge).toBeCloseTo(10, 5);
    // Smooth curve: luminance never flashes sharply between frames
    expect(maxFrameLuminanceDelta).toBeLessThan(0.06);
  });

  it('supports gentle second-tap fast-settle without skipping stage target', () => {
    let clock = createClockState({ timeOfDay: 0.34, seasonProgress: 0, age: 8 });
    clock = startLeapTransition(clock, {
      toSeasonProgress: 1,
      toAge: 10,
      toTimeOfDay: 0.48,
    });
    // Advance 0.5s into the leap, then trigger fast-settle
    for (let i = 0; i < 30; i++) clock = stepClock(clock, 1 / 60);
    clock = fastSettleLeap(clock);
    expect(clock.leap?.waves).toBe(0);
    expect(clock.leap?.fromTimeOfDay).toBe(clock.timeOfDay);
    expect(clock.leap?.fastSettling).toBe(true);

    // Step frame-by-frame until it settles (must settle within 0.35s)
    let settleFrames = 0;
    while (clock.mode === 'leap' && settleFrames < 25) {
      clock = stepClock(clock, 1 / 60);
      settleFrames += 1;
    }
    expect(clock.mode).toBe('ambient');
    expect(settleFrames).toBeLessThan(20);
    expect(clock.seasonProgress).toBe(1);
    expect(clock.visualAge).toBe(10);
    expect(clock.timeOfDay).toBeCloseTo(0.48, 5);
  });

  it('honors prefers-reduced-motion with static color-temperature crossfade and zero rapid waves', () => {
    let clock = createClockState({
      timeOfDay: 0.34,
      seasonProgress: 0,
      age: 8,
      reducedMotion: true,
    });

    // Ambient flow stays calmly anchored
    for (let i = 0; i < 120; i++) clock = stepClock(clock, 1 / 60);
    expect(clock.timeOfDay).toBe(0.34);

    // Leap uses 0 waves and settles cleanly in REDUCED_MOTION_FADE_SEC
    clock = startLeapTransition(clock, {
      toSeasonProgress: 1,
      toAge: 10,
      toTimeOfDay: 0.48,
    });
    expect(clock.leap?.waves).toBe(0);
    expect(clock.leap?.durationSec).toBe(REDUCED_MOTION_FADE_SEC);

    for (let i = 0; i < 40; i++) clock = stepClock(clock, 1 / 60);
    expect(clock.mode).toBe('ambient');
    expect(clock.seasonProgress).toBe(1);
    expect(clock.visualAge).toBe(10);
    expect(clock.timeOfDay).toBeCloseTo(0.48, 5);
    expect(clock.calendarFlipProgress).toBe(0);

    // Toggling reducedMotion mid-leap clamps waves to 0 cleanly
    let activeLeap = createClockState({ reducedMotion: false });
    activeLeap = startLeapTransition(activeLeap, {
      toSeasonProgress: 2,
      toAge: 12,
      toTimeOfDay: 0.64,
    });
    for (let i = 0; i < 20; i++) activeLeap = stepClock(activeLeap, 1 / 60);
    const phaseBeforeToggle = activeLeap.timeOfDay;
    activeLeap = setReducedMotion(activeLeap, true);
    expect(activeLeap.leap?.waves).toBe(0);
    expect(activeLeap.leap?.fromTimeOfDay).toBe(phaseBeforeToggle);
    expect(activeLeap.leap?.elapsedSec).toBe(0);
  });

  it('lights up interior lamp and exterior streetlamps smoothly at night, off at noon', () => {
    const noon = sampleLighting(0.5, 'spring');
    const midnight = sampleLighting(0.0, 'spring');

    expect(noon.daylight).toBeGreaterThan(0.95);
    expect(noon.lampGlow).toBeLessThan(0.01);
    expect(noon.sunbeamAlpha).toBeGreaterThan(0.2);

    expect(midnight.nightFactor).toBeGreaterThan(0.95);
    expect(midnight.lampGlow).toBeGreaterThan(0.95);
    expect(midnight.starAlpha).toBeGreaterThan(0.9);
    expect(midnight.sunbeamAlpha).toBe(0);
  });
});

describe('Prop-slot hitboxes', () => {
  it('guarantees zero overlap among all 6 prop slots and the character anchor', () => {
    for (let i = 0; i < PROP_SLOT_HITBOXES.length; i++) {
      const a = PROP_SLOT_HITBOXES[i]!;
      expect(rectsOverlap(a.rect, CHARACTER_ANCHOR_RECT)).toBe(false);
      for (let j = i + 1; j < PROP_SLOT_HITBOXES.length; j++) {
        const b = PROP_SLOT_HITBOXES[j]!;
        expect(rectsOverlap(a.rect, b.rect)).toBe(false);
      }
    }
  });

  it('hit-tests placed prop slots accurately via normalized coordinates', () => {
    const placed = new Set(['slot_1', 'slot_2'] as const);
    const slot1 = PROP_SLOT_HITBOXES[0]!;
    const hit = hitTestPropSlot(
      slot1.normalized.left + slot1.normalized.width / 2,
      slot1.normalized.top + slot1.normalized.height / 2,
      placed,
    );
    expect(hit).toBe('slot_1');

    // Unplaced slot returns null
    const slot6 = PROP_SLOT_HITBOXES[5]!;
    expect(
      hitTestPropSlot(
        slot6.normalized.left + slot6.normalized.width / 2,
        slot6.normalized.top + slot6.normalized.height / 2,
        placed,
      ),
    ).toBeNull();
  });
});

describe('Grounded living-character AI', () => {
  it('stays grounded (z=0) and transitions calmly across all 4 quiet-study stations without walking motion', () => {
    const visited = new Set<string>();
    const allowedPoses = new Set(['sofa_read', 'window_gaze', 'bookshelf_browse', 'desk_write']);

    for (let t = 0; t < 40; t += 0.4) {
      const m = sampleCharacterMotion('room', t, 0.45, false);
      expect(m.z).toBe(0);
      expect(allowedPoses.has(m.pose)).toBe(true);
      expect(m.fadeAlpha).toBeGreaterThanOrEqual(0.25);
      expect(m.fadeAlpha).toBeLessThanOrEqual(1);
      visited.add(m.pose);
    }

    expect(visited.has('sofa_read')).toBe(true);
    expect(visited.has('window_gaze')).toBe(true);
    expect(visited.has('bookshelf_browse')).toBe(true);
    expect(visited.has('desk_write')).toBe(true);

    // Reduced motion remains calmly grounded at a seated station with full opacity
    const rmDay = sampleCharacterMotion('room', 8.5, 0.45, true);
    expect(rmDay.pose).toBe('sofa_read');
    expect(rmDay.z).toBe(0);
    expect(rmDay.fadeAlpha).toBe(1);
    const rmNight = sampleCharacterMotion('room', 8.5, 0.9, true);
    expect(rmNight.pose).toBe('desk_write');
    expect(rmNight.z).toBe(0);
    expect(rmNight.fadeAlpha).toBe(1);
  });
});
