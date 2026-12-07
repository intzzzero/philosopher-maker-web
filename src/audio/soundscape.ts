/**
 * Restrained seasonal & growth-layered jazz/acoustic Web Audio manager.
 *
 * - Strictly initializes AudioContext ONLY after an explicit user gesture (`unlock()`).
 * - Evolves smoothly with the child's age:
 *   - 'childhood' (ages 8–14): sparse felt-piano/acoustic chords + faint seasonal ambience
 *   - 'youth' (ages 16–24): warm upright jazz bass + subtle brush rhythm layer fades in
 *   - 'ending_solo' (age 30 & common ending): accompaniment clears out to quiet solo piano
 * - Zero external asset loading failures; works identically across Safari, Chrome, and Firefox.
 */

import type { SeasonCycleName } from '../diorama/types';

export type AudioArrangement = 'childhood' | 'youth' | 'ending_solo';

export interface SoundscapeController {
  unlock(): void;
  setArrangement(arrangement: AudioArrangement, season: SeasonCycleName): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  playChoiceChime(): void;
  playPropInspect(): void;
  dispose(): void;
}

// Warm jazzy Fmaj7 -> Dm9 -> Gm9 -> C13sus4 voicing frequencies (Hz)
const CHORD_PROGRESSION: readonly {
  readonly bass: number;
  readonly notes: readonly number[];
}[] = [
  { bass: 87.31, notes: [261.63, 329.63, 392.0, 440.0] }, // Fmaj9 (F2 bass; C4 E4 G4 A4)
  { bass: 73.42, notes: [261.63, 329.63, 349.23, 440.0] }, // Dm9 (D2 bass; C4 E4 F4 A4)
  { bass: 98.0, notes: [293.66, 349.23, 440.0, 466.16] }, // Gm9 (G2 bass; D4 F4 A4 Bb4)
  { bass: 65.41, notes: [293.66, 349.23, 392.0, 466.16] }, // C13sus4 (C2 bass; D4 F4 G4 Bb4)
];

const SEASON_AMBIENCE_HZ: Record<SeasonCycleName, { freq: number; q: number; gain: number }> = {
  spring: { freq: 620, q: 1.8, gain: 0.012 },
  summer: { freq: 1100, q: 0.9, gain: 0.018 },
  autumn: { freq: 480, q: 2.2, gain: 0.013 },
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

    // Pre-generate 2 seconds of soft pink-ish noise for seasonal hush & jazz brushes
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

  function playFeltPianoNote(freq: number, startOffsetSec: number, durationSec: number, gainPeak: number): void {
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
    osc2Gain.gain.value = 0.14;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, t0);
    filter.frequency.exponentialRampToValueAtTime(520, t0 + durationSec);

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
    filter.frequency.setValueAtTime(340, t0);
    filter.frequency.exponentialRampToValueAtTime(140, t0 + durationSec);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.11, t0 + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    osc.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    osc.start(t0);
    osc.stop(t0 + durationSec + 0.05);
  }

  function playBrushTap(accent: boolean): void {
    if (!ctx || !masterGain || !noiseBuffer || muted) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(accent ? 0.026 : 0.014, t0 + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);

    src.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    const randomOffset = Math.random() * 1.2;
    src.start(t0, randomOffset, 0.16);
  }

  function tickBeat(): void {
    if (!ctx || muted || document.hidden) return;

    const bar = Math.floor(beatStep / 4) % CHORD_PROGRESSION.length;
    const beatInBar = beatStep % 4;
    const chord = CHORD_PROGRESSION[bar]!;

    if (arrangement === 'ending_solo') {
      // Quiet solo felt-piano chord once per bar (slow, spacious resonance)
      if (beatInBar === 0) {
        chord.notes.forEach((freq, idx) => {
          playFeltPianoNote(freq, idx * 0.09, 3.2, 0.042);
        });
      }
    } else if (arrangement === 'childhood') {
      // Gentle sparse piano / acoustic motif
      if (beatInBar === 0) {
        playFeltPianoNote(chord.notes[0]!, 0, 2.2, 0.045);
        playFeltPianoNote(chord.notes[2]!, 0.06, 2.2, 0.036);
      } else if (beatInBar === 2) {
        playFeltPianoNote(chord.notes[1]!, 0, 1.8, 0.034);
        playFeltPianoNote(chord.notes[3]!, 0.14, 1.8, 0.03);
      }
    } else {
      // Youth (ages 16–24): warm jazz chord + upright walking bass + subtle brush rhythm
      if (beatInBar === 0) {
        playUprightBass(chord.bass, 1.5);
        chord.notes.forEach((freq, idx) => {
          playFeltPianoNote(freq, idx * 0.04, 2.1, 0.038);
        });
      } else if (beatInBar === 1) {
        playBrushTap(true);
      } else if (beatInBar === 2) {
        playUprightBass(chord.bass * 1.5, 1.1); // fifth step
        playFeltPianoNote(chord.notes[3]!, 0.05, 1.4, 0.026);
      } else if (beatInBar === 3) {
        playBrushTap(false);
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
    const preset = SEASON_AMBIENCE_HZ[season];
    const now = ctx.currentTime;
    ambienceFilter.frequency.setTargetAtTime(preset.freq, now, 0.4);
    ambienceFilter.Q.setTargetAtTime(preset.q, now, 0.4);
    const targetGain = arrangement === 'ending_solo' ? preset.gain * 0.4 : preset.gain;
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
      playFeltPianoNote(523.25, 0, 0.75, 0.048); // C5
      playFeltPianoNote(659.25, 0.07, 0.85, 0.038); // E5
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
