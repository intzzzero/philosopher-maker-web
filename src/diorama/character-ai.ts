/**
 * Grounded autonomous living-character behavior for the isometric cutaway study room.
 *
 * - Strictly grounds feet to exact isometric surfaces (floor z=0) — ZERO vertical floating bob!
 * - No walking/sliding motion: transitions quietly between 4 calm quiet-study stations like
 *   passing moments in a living painting, with a subtle brief vignette fade on spot changes:
 *   1. 'sofa_read'        — Seated on the tailored linen sofa reading an open book
 *   2. 'window_gaze'      — Standing by the 12-pane oak window gazing at the growing tree & sky
 *   3. 'bookshelf_browse' — Standing before the 3-tier walnut bookcase browsing spines
 *   4. 'desk_write'       — Seated on the walnut study chair writing under the banker's lamp
 * - Adapts activity preference naturally to timeOfDay (more desk contemplation at night, more sofa/window by day).
 */

import type { SceneType } from '../engine/types';
import { isoPoint } from './hitboxes';

export type CharacterPose =
  | 'window_gaze'
  | 'sofa_read'
  | 'bookshelf_browse'
  | 'desk_write'
  | 'stand_calm';

export interface CharacterMotionSample {
  /** Exact isometric coordinates (u, v, z) of the character's grounded feet */
  readonly u: number;
  readonly v: number;
  readonly z: number;
  /** Projected 480×360 screen coordinates of the grounded anchor */
  readonly screenX: number;
  readonly screenY: number;
  readonly pose: CharacterPose;
  /** True when the sprite should be horizontally flipped */
  readonly flipX: boolean;
  /** True when seated (uses seated shadow & posture) */
  readonly isSeated: boolean;
  /** Subtle page-turn / writing-hand micro-gesture pulse in [0, 1] */
  readonly gesturePulse: number;
  /** Gentle vignette opacity (0..1) for quiet spot-to-spot transitions */
  readonly fadeAlpha: number;
}

interface StationSpec {
  readonly id: 'window_gaze' | 'sofa_read' | 'bookshelf_browse' | 'desk_write';
  readonly u: number;
  readonly v: number;
  readonly z: number;
  readonly isSeated: boolean;
}

const ROOM_STATIONS: Record<StationSpec['id'], StationSpec> = {
  window_gaze: {
    id: 'window_gaze',
    u: 0.18,
    v: 0.39,
    z: 0.0,
    isSeated: false,
  },
  sofa_read: {
    id: 'sofa_read',
    u: 0.285,
    v: 0.695,
    z: 0.0,
    isSeated: true,
  },
  bookshelf_browse: {
    id: 'bookshelf_browse',
    u: 0.42,
    v: 0.17,
    z: 0.0,
    isSeated: false,
  },
  desk_write: {
    id: 'desk_write',
    u: 0.64,
    v: 0.285,
    z: 0.0,
    isSeated: true,
  },
};

const DAY_CYCLE: readonly StationSpec['id'][] = [
  'sofa_read',
  'window_gaze',
  'bookshelf_browse',
  'desk_write',
];

const NIGHT_CYCLE: readonly StationSpec['id'][] = [
  'desk_write',
  'window_gaze',
  'sofa_read',
  'desk_write',
];

const STATION_DWELL_SEC = 8.5;

/**
 * Evaluates the character's grounded isometric station and gesture at any moment
 * (clean crisp stationary spot switching — zero walking/sliding, zero ghostly transparency).
 */
export function sampleCharacterMotion(
  scene: SceneType,
  elapsedSec: number,
  timeOfDay: number,
  reducedMotion: boolean,
): CharacterMotionSample {
  const isNight = timeOfDay < 0.24 || timeOfDay > 0.72;

  // Exterior Expansion Cut ① — Age 14 Snowy Train Station Platform
  if (scene === 'exterior_vacation') {
    const slotSec = 7.5;
    const idx = reducedMotion ? 0 : Math.floor(elapsedSec / slotSec) % 2;

    if (idx === 0) {
      // Standing quietly on wooden platform watching snow & tracks
      const [sx, sy] = isoPoint(0.46, 0.56, 0.07);
      return {
        u: 0.46,
        v: 0.56,
        z: 0.07,
        screenX: sx,
        screenY: sy,
        pose: 'stand_calm',
        flipX: false,
        isSeated: false,
        gesturePulse: 0,
        fadeAlpha: 1,
      };
    }
    // Seated calmly on the snow-sheltered wooden bench (feet on platform z=0.07)
    const [sx, sy] = isoPoint(0.24, 0.44, 0.07);
    return {
      u: 0.24,
      v: 0.44,
      z: 0.07,
      screenX: sx,
      screenY: sy,
      pose: 'sofa_read',
      flipX: false,
      isSeated: true,
      gesturePulse: Math.sin(elapsedSec * 1.2) * 0.5 + 0.5,
      fadeAlpha: 1,
    };
  }

  // Exterior Expansion Cut ② — Age 20 Autumn Harbor Café Plaza
  if (scene === 'exterior_world') {
    const slotSec = 7.5;
    const idx = reducedMotion ? 0 : Math.floor(elapsedSec / slotSec) % 2;
    const atQuay = idx === 1;
    const u = atQuay ? 0.62 : 0.50;
    const v = atQuay ? 0.64 : 0.54;
    const [sx, sy] = isoPoint(u, v, 0.0);
    return {
      u,
      v,
      z: 0.0,
      screenX: sx,
      screenY: sy,
      pose: atQuay ? 'window_gaze' : 'stand_calm',
      flipX: atQuay,
      isSeated: false,
      gesturePulse: 0,
      fadeAlpha: 1,
    };
  }

  // ── Main Quiet Classical Study Room ──────────────────────────────────────
  if (reducedMotion) {
    // Calmly grounded seated posture — sofa reading by day, desk writing by night
    const st = isNight ? ROOM_STATIONS.desk_write : ROOM_STATIONS.sofa_read;
    const [sx, sy] = isoPoint(st.u, st.v, st.z);
    return {
      u: st.u,
      v: st.v,
      z: st.z,
      screenX: sx,
      screenY: sy,
      pose: st.id,
      flipX: st.id === 'desk_write',
      isSeated: st.isSeated,
      gesturePulse: 0,
      fadeAlpha: 1,
    };
  }

  const cycle = isNight ? NIGHT_CYCLE : DAY_CYCLE;
  const totalIdx = Math.floor(elapsedSec / STATION_DWELL_SEC);
  const station = ROOM_STATIONS[cycle[totalIdx % cycle.length]!];

  const [sx, sy] = isoPoint(station.u, station.v, station.z);
  return {
    u: station.u,
    v: station.v,
    z: station.z,
    screenX: sx,
    screenY: sy,
    pose: station.id,
    // Flip horizontally to gaze NW out the window OR sit behind the NE desk chair facing SW toward the blotter!
    flipX: station.id === 'window_gaze' || station.id === 'desk_write',
    isSeated: station.isSeated,
    gesturePulse: Math.sin(elapsedSec * 1.4) * 0.5 + 0.5,
    fadeAlpha: 1,
  };
}
