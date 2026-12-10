/**
 * Restrained seasonal & growth-layered jazz/acoustic Web Audio manager.
 *
 * - Strictly initializes AudioContext ONLY after an explicit user gesture (`unlock()`).
 * - Evolves smoothly with the child's age and dramatic beat:
 *   - 'childhood' (ages 8–14): sparse warm felt-piano chords + faint seasonal ambience
 *   - 'youth' (ages 16–24): richer jazz voicing + walking upright bass + subtle swing brush
 *   - 'stormy' (age 18 hardship): reflective minor-tinged piano + soft rain ambience layer
 *   - 'ending_solo' (age 30 & common ending): accompaniment clears out to quiet solo piano with space
 * - Zero external asset loading failures; works identically across Safari, Chrome, and Firefox.
 */

import type { SeasonCycleName } from '../diorama/types';

export type AudioArrangement = 'childhood' | 'youth' | 'stormy' | 'ending_solo';

export interface SoundscapeController {
  unlock(): void;
  setArrangement(arrangement: AudioArrangement, season: SeasonCycleName): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  playChoiceChime(): void;
  playTensionChord(): void;
  playLeapSwell(): void;
  playEndingChime(): void;
  playPropInspect(): void;
  dispose(): void;
}

interface ChordBar {
  readonly bass: number;
  readonly walk: number;
  readonly notes: readonly number[];
}

// Childhood: warm luminous Fmaj9 -> Dm9 -> Bbmaj7 -> C13sus4
const CHILDHOOD_CHORDS: readonly ChordBar[] = [
  { bass: 87.31, walk: 130.81, notes: [261.63, 329.63, 392.0, 440.0] }, // Fmaj9
  { bass: 73.42, walk: 110.0, notes: [261.63, 329.63, 349.23, 440.0] }, // Dm9
  { bass: 116.54, walk: 87.31, notes: [293.66, 349.23, 440.0, 466.16] }, // Bbmaj7
  { bass: 65.41, walk: 98.0, notes: [293.66, 349.23, 392.0, 466.16] }, // C13sus4
];

// Youth: deeper jazz progression Dm9 -> G13 -> Cmaj9 -> A7b13
const YOUTH_CHORDS: readonly ChordBar[] = [
  { bass: 73.42, walk: 110.0, notes: [261.63, 329.63, 349.23, 440.0] }, // Dm9
  { bass: 98.0, walk: 123.47, notes: [246.94, 329.63, 349.23, 440.0] }, // G13
  { bass: 65.41, walk: 98.0, notes: [246.94, 293.66, 329.63, 392.0] }, // Cmaj9
  { bass: 110.0, walk: 82.41, notes: [277.18, 329.63, 392.0, 440.0] }, // A7sus/add
];

// Stormy (age 18 hardship): quiet reflective minor coloration Dm9 -> Gm9 -> Ebmaj7 -> Asus4
const STORMY_CHORDS: readonly ChordBar[] = [
  { bass: 73.42, walk: 110.0, notes: [261.63, 329.63, 349.23, 440.0] }, // Dm9
  { bass: 98.0, walk: 146.83, notes: [293.66, 349.23, 415.3, 466.16] }, // Gm9/b6
  { bass: 77.78, walk: 116.54, notes: [293.66, 349.23, 392.0, 466.16] }, // Ebmaj7
  { bass: 110.0, walk: 82.41, notes: [261.63, 293.66, 329.63, 392.0] }, // Am11
];

// Ending solo: spacious open voicings Fmaj9 -> Am7 -> Bbmaj7 -> C6/9
const ENDING_CHORDS: readonly ChordBar[] = [
  { bass: 87.31, walk: 130.81, notes: [261.63, 329.63, 392.0, 440.0] },
  { bass: 110.0, walk: 82.41, notes: [261.63, 329.63, 392.0, 493.88] },
  { bass: 116.54, walk: 87.31, notes: [293.66, 349.23, 440.0, 523.25] },
  { bass: 65.41, walk: 98.0, notes: [261.63, 293.66, 329.63, 440.0] },
];

const SEASON_AMBIENCE_HZ: Record<SeasonCycleName, { freq: number; q: number; gain: number }> = {
  spring: { freq: 620, q: 1.8, gain: 0.011 },
  summer: { freq: 1100, q: 0.9, gain: 0.016 },
  autumn: { freq: 480, q: 2.2, gain: 0.012 },
  winter: { freq: 340, q: 2.6, gain: 0.008 },
};

export function createSoundscape(): SoundscapeController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let ambienceGain: GainNode | null = null;
  let ambienceFilter: BiquadFilterNode | null = null;
  let noiseBuffer: AudioBuffer | null = null;
  let timerId: number | null = null;

  let muted = false;
  let started = false;
  let arrangement: AudioArrangement = 'childhood';
  let season: SeasonCycleName = 'spring';
  let beatStep = 0;

  function ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (ctx) {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      return ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.65;
    masterGain.connect(ctx.destination);

    // Pre-generate 2 seconds of soft pink-ish noise for seasonal hush, rain & jazz brushes
    const sampleCount = ctx.sampleRate * 2;
    noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.018) * 0.7;
    }

    // Continuous subtle seasonal room/window ambience
    const ambSrc = ctx.createBufferSource();
    ambSrc.buffer = noiseBuffer;
    ambSrc.loop = true;

    ambienceFilter = ctx.createBiquadFilter();
    ambienceFilter.type = 'bandpass';
    const preset = SEASON_AMBIENCE_HZ[season];
    ambienceFilter.frequency.value = preset.freq;
    ambienceFilter.Q.value = preset.q;

    ambienceGain = ctx.createGain();
    ambienceGain.gain.value = preset.gain;

    ambSrc.connect(ambienceFilter);
    ambienceFilter.connect(ambienceGain);
    ambienceGain.connect(masterGain);
    ambSrc.start();

    return ctx;
  }

  function playFeltPianoNote(
    freq: number,
    startOffsetSec: number,
    durationSec: number,
    gainPeak: number,
    cutoffStart = 1450,
  ): void {
    if (!ctx || !masterGain || muted) return;
    const t0 = ctx.currentTime + startOffsetSec;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t0);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, t0);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.13;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffStart, t0);
    filter.frequency.exponentialRampToValueAtTime(480, t0 + durationSec);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gainPeak, t0 + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + durationSec + 0.05);
    osc2.stop(t0 + durationSec + 0.05);
  }

  function playUprightBass(freq: number, durationSec: number): void {
    if (!ctx || !masterGain || muted) return;
    const t0 = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(330, t0);
    filter.frequency.exponentialRampToValueAtTime(135, t0 + durationSec);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.105, t0 + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    osc.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    osc.start(t0);
    osc.stop(t0 + durationSec + 0.05);
  }

  function playBrushTap(accent: boolean, delaySec = 0): void {
    if (!ctx || !masterGain || !noiseBuffer || muted) return;
    const t0 = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(accent ? 0.024 : 0.013, t0 + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);

    src.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    const randomOffset = Math.random() * 1.2;
    src.start(t0, randomOffset, 0.16);
  }

  function getProgression(): readonly ChordBar[] {
    if (arrangement === 'ending_solo') return ENDING_CHORDS;
    if (arrangement === 'stormy') return STORMY_CHORDS;
    if (arrangement === 'youth') return YOUTH_CHORDS;
    return CHILDHOOD_CHORDS;
  }

  function tickBeat(): void {
    if (!ctx || muted || document.hidden) return;

    const prog = getProgression();
    const bar = Math.floor(beatStep / 4) % prog.length;
    const beatInBar = beatStep % 4;
    const chord = prog[bar]!;

    if (arrangement === 'ending_solo') {
      // Quiet solo felt-piano chord once every bar, with generous silent tail
      if (beatInBar === 0) {
        chord.notes.forEach((freq, idx) => {
          playFeltPianoNote(freq, idx * 0.11, 3.6, 0.038, 1180);
        });
      }
    } else if (arrangement === 'stormy') {
      // Contemplative sparse minor voicing under soft rain hush
      if (beatInBar === 0) {
        playUprightBass(chord.bass, 1.9);
        playFeltPianoNote(chord.notes[0]!, 0, 2.6, 0.036, 1080);
        playFeltPianoNote(chord.notes[2]!, 0.12, 2.5, 0.03, 1080);
      } else if (beatInBar === 2) {
        playFeltPianoNote(chord.notes[1]!, 0, 2.2, 0.028, 980);
        playFeltPianoNote(chord.notes[3]!, 0.18, 2.0, 0.024, 980);
      }
    } else if (arrangement === 'childhood') {
      // Gentle sparse piano / acoustic motif
      if (beatInBar === 0) {
        playFeltPianoNote(chord.notes[0]!, 0, 2.2, 0.044);
        playFeltPianoNote(chord.notes[2]!, 0.06, 2.2, 0.035);
      } else if (beatInBar === 2) {
        playFeltPianoNote(chord.notes[1]!, 0, 1.8, 0.033);
        playFeltPianoNote(chord.notes[3]!, 0.14, 1.8, 0.029);
      }
    } else {
      // Youth (ages 16–24): warm jazz chord + walking upright bass + subtle swung brush
      if (beatInBar === 0) {
        playUprightBass(chord.bass, 1.5);
        chord.notes.forEach((freq, idx) => {
          playFeltPianoNote(freq, idx * 0.045, 2.1, 0.036);
        });
      } else if (beatInBar === 1) {
        playBrushTap(true, 0);
        playBrushTap(false, 0.54);
      } else if (beatInBar === 2) {
        playUprightBass(chord.walk, 1.15);
        playFeltPianoNote(chord.notes[3]!, 0.05, 1.4, 0.025);
      } else if (beatInBar === 3) {
        playBrushTap(false, 0.04);
      }
    }

    beatStep = (beatStep + 1) % 64;
  }

  function startLoop(): void {
    if (started || typeof window === 'undefined') return;
    started = true;
    tickBeat();
    // ~68 BPM quarter-note pulse (880ms)
    timerId = window.setInterval(tickBeat, 880);
  }

  function applySeasonAmbience(): void {
    if (!ctx || !ambienceFilter || !ambienceGain) return;
    const now = ctx.currentTime;
    if (arrangement === 'stormy') {
      // Soft rain hush outside the lakeside / window
      ambienceFilter.frequency.setTargetAtTime(1450, now, 0.45);
      ambienceFilter.Q.setTargetAtTime(0.65, now, 0.45);
      ambienceGain.gain.setTargetAtTime(0.036, now, 0.5);
      return;
    }
    const preset = SEASON_AMBIENCE_HZ[season];
    ambienceFilter.frequency.setTargetAtTime(preset.freq, now, 0.4);
    ambienceFilter.Q.setTargetAtTime(preset.q, now, 0.4);
    const targetGain = arrangement === 'ending_solo' ? preset.gain * 0.35 : preset.gain;
    ambienceGain.gain.setTargetAtTime(targetGain, now, 0.5);
  }

  return {
    unlock() {
      const audio = ensureContext();
      if (audio) {
        applySeasonAmbience();
        startLoop();
      }
    },
    setArrangement(nextArrangement, nextSeason) {
      arrangement = nextArrangement;
      season = nextSeason;
      applySeasonAmbience();
    },
    setMuted(nextMuted) {
      muted = nextMuted;
      if (ctx && masterGain) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, ctx.currentTime, 0.04);
      }
    },
    isMuted() {
      return muted;
    },
    playChoiceChime() {
      if (!ctx || muted) return;
      playFeltPianoNote(523.25, 0, 0.78, 0.045); // C5
      playFeltPianoNote(659.25, 0.075, 0.88, 0.036); // E5
    },
    playTensionChord() {
      // Subtle suspended minor-9th shimmer for 16yo / 18yo child pushback
      if (!ctx || muted) return;
      playFeltPianoNote(329.63, 0, 1.2, 0.038, 1100); // E4
      playFeltPianoNote(392.0, 0.07, 1.35, 0.034, 1100); // G4
      playFeltPianoNote(493.88, 0.14, 1.4, 0.028, 1100); // B4
    },
    playLeapSwell() {
      // Soft breeze/harmonic swell across seasonal time-lapse leaps
      if (!ctx || !masterGain || !noiseBuffer || muted) return;
      const t0 = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(380, t0);
      filter.frequency.exponentialRampToValueAtTime(920, t0 + 0.9);
      filter.frequency.exponentialRampToValueAtTime(420, t0 + 2.0);
      filter.Q.value = 1.6;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(0.028, t0 + 0.75);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.05);

      src.connect(filter);
      filter.connect(env);
      env.connect(masterGain);

      src.start(t0);
      src.stop(t0 + 2.1);
    },
    playEndingChime() {
      // Open warm fifth resonance on arriving at age 30
      if (!ctx || muted) return;
      playFeltPianoNote(349.23, 0, 2.8, 0.042, 1250); // F4
      playFeltPianoNote(523.25, 0.12, 3.0, 0.036, 1250); // C5
      playFeltPianoNote(659.25, 0.28, 3.2, 0.028, 1250); // E5
    },
    playPropInspect() {
      if (!ctx || muted) return;
      playFeltPianoNote(587.33, 0, 0.55, 0.032); // D5
    },
    dispose() {
      if (timerId !== null && typeof window !== 'undefined') {
        window.clearInterval(timerId);
        timerId = null;
      }
      if (ctx) {
        void ctx.close();
        ctx = null;
      }
      masterGain = null;
      ambienceGain = null;
      ambienceFilter = null;
      noiseBuffer = null;
      started = false;
    },
  };
}
