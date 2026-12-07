/**
 * Lightweight browser sprite preloader for PixelLab transparent 16-bit PNG sprites.
 * Fails silently in Node/Vitest or offline environments so procedural fallbacks remain intact.
 */

export type DioramaSpriteKey =
  | 'char_stage_0'
  | 'char_stage_1'
  | 'char_stage_2'
  | 'char_stage_3'
  | 'char_sit_read_child'
  | 'char_sit_read_adult'
  | 'char_sit_desk_child'
  | 'char_sit_desk_adult'
  | 'char_back_window_child'
  | 'char_back_window_adult'
  | 'season_spring_vase'
  | 'season_summer_fan'
  | 'season_autumn_candle'
  | 'season_winter_xmas_tree'
  | 'season_winter_study_tree';

const SPRITE_KEYS: readonly DioramaSpriteKey[] = [
  'char_stage_0',
  'char_stage_1',
  'char_stage_2',
  'char_stage_3',
  'char_sit_read_child',
  'char_sit_read_adult',
  'char_sit_desk_child',
  'char_sit_desk_adult',
  'char_back_window_child',
  'char_back_window_adult',
  'season_spring_vase',
  'season_summer_fan',
  'season_autumn_candle',
  'season_winter_xmas_tree',
  'season_winter_study_tree',
];

const loadedSprites = new Map<DioramaSpriteKey, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

export function getLoadedSprite(key: DioramaSpriteKey): HTMLImageElement | null {
  return loadedSprites.get(key) ?? null;
}

export function preloadDioramaSprites(): Promise<void> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  if (preloadPromise) return preloadPromise;

  preloadPromise = Promise.all(
    SPRITE_KEYS.map(
      (key) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            loadedSprites.set(key, img);
            resolve();
          };
          img.onerror = () => {
            resolve();
          };
          img.src = `/sprites/${key}.png`;
        }),
    ),
  ).then(() => undefined);

  return preloadPromise;
}
