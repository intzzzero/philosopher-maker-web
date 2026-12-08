import type { EndingSeasonId, PropSlotId, RoomPropState, SceneType } from '../engine/types';

export const DIORAMA_WIDTH = 480;
export const DIORAMA_HEIGHT = 360;

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export type SeasonCycleName = 'spring' | 'summer' | 'autumn' | 'winter';

export type ClockMode = 'ambient' | 'leap';

export interface LeapTransition {
  readonly fromSeasonProgress: number;
  readonly toSeasonProgress: number;
  readonly fromAge: number;
  readonly toAge: number;
  readonly fromTimeOfDay: number;
  readonly toTimeOfDay: number;
  readonly elapsedSec: number;
  readonly durationSec: number;
  readonly waves: number;
  readonly fastSettling: boolean;
}

export interface DioramaClockState {
  /** Normalized 24-hour clock in [0, 1): 0.0 midnight, 0.25 dawn, 0.5 noon, 0.75 dusk */
  readonly timeOfDay: number;
  /** Continuous seasonal progress in [0, 8] (0..4 cycle 1, 4..8 cycle 2, 8 age-30 return) */
  readonly seasonProgress: number;
  /** Continuous visual age interpolated during leap transitions (8..30) */
  readonly visualAge: number;
  /** Accumulated monotonic wall-clock seconds for subtle idle / particle loops */
  readonly elapsedSec: number;
  /** Smoothly accelerated monotonic phase for clouds & weather (ramps up/down seamlessly during leap) */
  readonly weatherPhase?: number;
  /** Wall clock hand rotation angle in turns (1 turn = 12 hours / 0.5 day) */
  readonly wallClockTurns: number;
  /** Desk calendar flip pulse in [0, 1] during leap transitions */
  readonly calendarFlipProgress: number;
  /** Active mode */
  readonly mode: ClockMode;
  /** Active leap transition if mode === 'leap' */
  readonly leap: LeapTransition | null;
  /** Honors prefers-reduced-motion */
  readonly reducedMotion: boolean;
}

export interface RGB {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface LightingSample {
  readonly skyTop: RGB;
  readonly skyMid: RGB;
  readonly skyHorizon: RGB;
  /** 0 = deep night, 1 = bright midday */
  readonly daylight: number;
  /** 0 = daytime, 1 = night */
  readonly nightFactor: number;
  /** Smooth warm dusk/dawn sunset peak in [0, 1] */
  readonly goldenHour: number;
  /** Smooth interior desk lamp & distant streetlamp ignition in [0, 1] */
  readonly lampGlow: number;
  /** Normalized sun horizontal position (-0.2..1.2) and altitude (0..1) */
  readonly sunX: number;
  readonly sunAltitude: number;
  /** Normalized moon horizontal position and altitude */
  readonly moonX: number;
  readonly moonAltitude: number;
  /** Interior multiply ambient tint */
  readonly interiorTint: RGB;
  readonly interiorTintAlpha: number;
  /** Angled window light shaft strength and horizontal skew */
  readonly sunbeamAlpha: number;
  readonly sunbeamSkewPx: number;
  readonly sunbeamColor: RGB;
  /** Star visibility in [0, 1] */
  readonly starAlpha: number;
}

export interface SeasonPalette {
  readonly season: SeasonCycleName;
  readonly foliagePrimary: string;
  readonly foliageHighlight: string;
  readonly foliageShadow: string;
  readonly accentColor: string;
  readonly particleColor: string;
  readonly outfitPrimary: string;
  readonly outfitSecondary: string;
  readonly isRainy: boolean;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface PropSlotHitbox {
  readonly slotId: PropSlotId;
  readonly label: string;
  readonly rect: Rect;
  /** Normalized [0..1] bounds for responsive HTML overlay buttons & pointer testing */
  readonly normalized: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
}

export interface DioramaSceneInput {
  readonly scene: SceneType;
  readonly props: readonly RoomPropState[];
  readonly treeGrowthStage: 0 | 1 | 2 | 3 | 4;
  readonly characterGrowthStage: 0 | 1 | 2 | 3;
  readonly hoveredSlotId?: PropSlotId | null;
  readonly activeSlotId?: PropSlotId | null;
  /** Override season for the 30-year-old ending return scene */
  readonly endingSeason?: EndingSeasonId | null;
  /** Forces 18yo summer rainstorm ambiance */
  readonly stormyEvening?: boolean;
}
