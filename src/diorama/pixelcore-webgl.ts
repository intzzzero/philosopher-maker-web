/**
 * Real-time Pixelcore WebGL2 deferred lighting runner for Stage 2 benchmark verification.
 *
 * Runs the genuine MIT-licensed `xikhar/pixelcore` WebGL2 engine (`createRenderer`)
 * on the exact same 320×240 isometric floating cutaway room baked in `pixelcore-scene.ts`,
 * comparing real-time deferred WebGL2 (sun + GI + light shafts + point lamps + Oklab palette snap)
 * against our lightweight 8-layer Canvas 2D compositor.
 */

import { hexToLinear, registerPalette } from './pixelcore-vendor/gfx/palette.js';
import { createRenderer } from './pixelcore-vendor/gfx/renderer.js';
import { getSeasonFromProgress } from './clock';
import { isoPoint } from './hitboxes';
import { sampleLighting } from './lighting';
import {
  bakeBenchmarkPropsBuffer,
  bakeExteriorWindowBuffer,
  bakeIsometricRoomBuffer,
  HOPPER_PALETTE,
} from './pixelcore-scene';
import { DIORAMA_HEIGHT, DIORAMA_WIDTH, type DioramaClockState, type SeasonCycleName } from './types';

export interface PixelcoreBenchmarkInstance {
  readonly initMs: number;
  renderFrame(clock: DioramaClockState, treeGrowthStage: 0 | 1 | 2 | 3 | 4, showProps: boolean): void;
  capturePngDataUrl(): string;
  dispose(): void;
}

function rgbToLinearTuple(rgb: { r: number; g: number; b: number }): [number, number, number] {
  const toLin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return [toLin(rgb.r), toLin(rgb.g), toLin(rgb.b)];
}

/**
 * Initializes the genuine Pixelcore WebGL2 renderer on the provided canvas and returns
 * a controller that synchronizes continuous `DioramaClockState` lighting every frame.
 */
export function mountPixelcoreWebGL2(canvas: HTMLCanvasElement): PixelcoreBenchmarkInstance {
  const t0 = performance.now();

  registerPalette('hopper_study', HOPPER_PALETTE);

  const renderer = createRenderer(canvas, {
    width: DIORAMA_WIDTH,
    height: DIORAMA_HEIGHT,
    letterbox: [0.118, 0.141, 0.137],
  });

  const roomPb = bakeIsometricRoomBuffer();
  const propsPb = bakeBenchmarkPropsBuffer();

  let currentSeason: SeasonCycleName | null = null;
  let currentTreeStage: number = -1;
  let currentShowProps: boolean | null = null;

  const uploadLayers = (
    season: SeasonCycleName,
    treeStage: 0 | 1 | 2 | 3 | 4,
    showProps: boolean,
  ) => {
    if (
      currentSeason === season &&
      currentTreeStage === treeStage &&
      currentShowProps === showProps
    ) {
      return;
    }
    currentSeason = season;
    currentTreeStage = treeStage;
    currentShowProps = showProps;

    const extPb = bakeExteriorWindowBuffer(season, treeStage);
    const layers: Array<{
      name: string;
      z: number;
      parallax: [number, number];
      x: number;
      y: number;
      width: number;
      height: number;
      albedo: Uint8Array;
      aux: Uint8Array;
      mat: Uint8Array | null;
    }> = [
      {
        name: 'exterior',
        z: 0.76,
        parallax: [1, 1],
        x: 0,
        y: 0,
        width: DIORAMA_WIDTH,
        height: DIORAMA_HEIGHT,
        albedo: extPb.albedo,
        aux: extPb.aux,
        mat: extPb.mat,
      },
      {
        name: 'room',
        z: 0.45,
        parallax: [1, 1],
        x: 0,
        y: 0,
        width: DIORAMA_WIDTH,
        height: DIORAMA_HEIGHT,
        albedo: roomPb.albedo,
        aux: roomPb.aux,
        mat: roomPb.mat,
      },
    ];

    if (showProps) {
      layers.push({
        name: 'props',
        z: 0.34,
        parallax: [1, 1],
        x: 0,
        y: 0,
        width: DIORAMA_WIDTH,
        height: DIORAMA_HEIGHT,
        albedo: propsPb.albedo,
        aux: propsPb.aux,
        mat: propsPb.mat,
      });
    }

    renderer.setLayers(layers);
  };

  uploadLayers('spring', 1, true);
  renderer.preloadPalette('hopper_study');

  const initMs = Number((performance.now() - t0).toFixed(1));

  // Precomputed lamp positions in 320×240 view pixels
  const floorLampPos = isoPoint(0.06, 0.10, 0.56);
  const tableLampPos = isoPoint(0.11, 0.86, 0.36);
  const deskLampPos = isoPoint(0.89, 0.09, 0.45);
  const lampColor = hexToLinear(0xf4c476);

  return {
    initMs,
    renderFrame(clock, treeGrowthStage, showProps) {
      const season = getSeasonFromProgress(clock.seasonProgress);
      uploadLayers(season, treeGrowthStage, showProps);

      const lighting = sampleLighting(clock.timeOfDay, season);
      const sunAngleX = -0.85 + lighting.sunX * 1.3;
      const sunAngleY = -0.95 + (1 - lighting.sunAltitude) * 0.45;

      renderer.setEnvironment({
        palette: 'hopper_study',
        sky: {
          top: rgbToLinearTuple(lighting.skyTop),
          bottom: rgbToLinearTuple(lighting.skyHorizon),
        },
        ambient: {
          near: [
            0.22 + lighting.daylight * 0.32,
            0.23 + lighting.daylight * 0.31,
            0.28 + lighting.daylight * 0.24,
          ],
          far: [
            0.18 + lighting.daylight * 0.28,
            0.20 + lighting.daylight * 0.28,
            0.26 + lighting.daylight * 0.22,
          ],
        },
        sun: {
          dir: [sunAngleX, sunAngleY],
          color: rgbToLinearTuple(lighting.sunbeamColor),
          intensity: 0.12 + lighting.daylight * 1.15,
          wrap: 0.35,
        },
        dark: lighting.nightFactor * 0.48,
        shafts: {
          enabled: lighting.sunbeamAlpha > 0.04,
          intensity: lighting.sunbeamAlpha * 1.4,
          color: rgbToLinearTuple(lighting.sunbeamColor),
        },
        bloom: {
          enabled: true,
          gain: 0.18 + lighting.lampGlow * 0.25,
          halo: 0,
        },
        lights: {
          dither: 0.02,
          k: 2.6,
        },
      });

      renderer.begin({ x: 0, y: 0 }, clock.elapsedSec);

      // Warm interior point lamps auto-igniting at dusk/night
      if (lighting.lampGlow > 0.03) {
        const g = lighting.lampGlow;
        renderer.addLight({
          name: 'floorLamp',
          kind: 'point',
          x: floorLampPos[0],
          y: floorLampPos[1],
          radius: 74,
          intensity: 0.72 * g,
          color: lampColor,
        });
        renderer.addLight({
          name: 'tableLamp',
          kind: 'point',
          x: tableLampPos[0],
          y: tableLampPos[1],
          radius: 62,
          intensity: 0.65 * g,
          color: lampColor,
        });
        renderer.addLight({
          name: 'deskLamp',
          kind: 'point',
          x: deskLampPos[0],
          y: deskLampPos[1],
          radius: 58,
          intensity: 0.68 * g,
          color: lampColor,
        });
      }

      renderer.end();
    },
    capturePngDataUrl() {
      return canvas.toDataURL('image/png');
    },
    dispose() {
      renderer.dispose?.();
    },
  };
}
