import type { LocationId } from '../engine/types';

type Point = readonly [x: number, y: number];
export type PixelPolygon = readonly Point[];

interface LightSource {
  readonly x: number;
  readonly y: number;
  readonly spread: number;
  readonly falloff: number;
}

interface SceneLighting {
  readonly windows?: readonly PixelPolygon[];
  readonly skylines?: readonly PixelPolygon[];
  readonly vegetation?: readonly PixelPolygon[];
  readonly snowSurfaces?: readonly PixelPolygon[];
  readonly sunbeam?: PixelPolygon;
  readonly lamps?: readonly LightSource[];
  readonly celestial?: readonly [left: number, right: number, horizon: number, arc: number];
}

// Anchors in the 480 × 288 paintings. Keep light inside windows and under the fixtures that cast it.
export const SCENE_LIGHTING: Readonly<Record<LocationId, SceneLighting>> = {
  study: {
    windows: [
      [
        [36, 174],
        [36, 12],
        [53, 7],
        [71, 15],
        [87, 33],
        [92, 167],
      ],
    ],
    sunbeam: [
      [45, 179],
      [101, 169],
      [296, 246],
      [102, 274],
    ],
    lamps: [{ x: 325, y: 121, spread: 100, falloff: 53 }],
  },
  library: {
    windows: [
      [
        [19, 203],
        [18, 3],
        [24, 1],
        [41, 22],
        [55, 52],
        [65, 207],
      ],
      [
        [114, 202],
        [115, 77],
        [124, 91],
        [134, 114],
        [143, 196],
      ],
    ],
    sunbeam: [
      [40, 205],
      [75, 204],
      [282, 257],
      [164, 286],
    ],
    lamps: [
      { x: 99, y: 213, spread: 78, falloff: 27 },
      { x: 341, y: 210, spread: 60, falloff: 28 },
    ],
  },
  square: {
    snowSurfaces: [
      [
        [25, 129],
        [71, 132],
        [112, 139],
        [107, 143],
        [48, 138],
        [26, 134],
      ],
      [
        [346, 63],
        [374, 55],
        [414, 45],
        [421, 48],
        [408, 52],
        [352, 67],
      ],
      [
        [244, 193],
        [265, 188],
        [292, 188],
        [304, 190],
        [287, 192],
        [265, 192],
        [244, 196],
      ],
      [
        [317, 249],
        [349, 242],
        [397, 235],
        [381, 242],
        [332, 254],
      ],
    ],
    skylines: [
      [
        [161, 0],
        [427, 0],
        [400, 36],
        [350, 44],
        [313, 57],
        [272, 80],
        [238, 86],
        [208, 58],
        [187, 35],
      ],
    ],
    vegetation: [
      [
        [0, 0],
        [78, 0],
        [71, 36],
        [39, 70],
        [15, 92],
        [0, 86],
      ],
      [
        [375, 0],
        [480, 0],
        [480, 113],
        [451, 99],
        [420, 51],
      ],
    ],
    lamps: [
      { x: 57, y: 154, spread: 39, falloff: 56 },
      { x: 353, y: 136, spread: 32, falloff: 30 },
    ],
    celestial: [174, 399, 60, 43],
  },
  lakeside: {
    snowSurfaces: [
      [
        [15, 126],
        [65, 122],
        [110, 119],
        [91, 124],
        [35, 129],
      ],
      [
        [169, 173],
        [196, 170],
        [230, 172],
        [225, 176],
        [197, 175],
      ],
      [
        [323, 228],
        [371, 205],
        [426, 196],
        [424, 200],
        [371, 211],
        [337, 228],
      ],
    ],
    skylines: [
      [
        [0, 0],
        [273, 0],
        [275, 28],
        [300, 56],
        [239, 76],
        [205, 81],
        [142, 63],
        [73, 60],
        [0, 43],
      ],
    ],
    vegetation: [
      [
        [303, 0],
        [480, 0],
        [480, 186],
        [452, 151],
        [410, 88],
        [373, 126],
        [332, 126],
        [308, 69],
      ],
    ],
    celestial: [21, 279, 68, 52],
  },
  meadow: {
    skylines: [
      [
        [0, 0],
        [137, 0],
        [111, 41],
        [123, 70],
        [154, 95],
        [147, 115],
        [0, 122],
      ],
      [
        [216, 0],
        [480, 0],
        [480, 121],
        [422, 131],
        [272, 124],
        [195, 113],
        [201, 89],
        [228, 58],
        [237, 25],
      ],
    ],
    vegetation: [
      [
        [120, 37],
        [141, 13],
        [173, 0],
        [210, 12],
        [235, 26],
        [228, 60],
        [208, 80],
        [195, 99],
        [148, 94],
        [130, 65],
      ],
    ],
    celestial: [21, 455, 104, 81],
  },
  forest: {
    vegetation: [
      [
        [0, 0],
        [480, 0],
        [480, 45],
        [421, 39],
        [360, 45],
        [301, 35],
        [248, 62],
        [166, 36],
        [121, 45],
        [82, 29],
        [25, 51],
        [0, 43],
      ],
    ],
    sunbeam: [
      [136, 45],
      [156, 55],
      [331, 262],
      [273, 283],
    ],
  },
  school_corridor: {
    windows: [
      [
        [5, 0],
        [47, 7],
        [131, 57],
        [132, 153],
        [5, 202],
      ],
      [
        [217, 93],
        [272, 93],
        [273, 137],
        [217, 138],
      ],
    ],
    sunbeam: [
      [58, 183],
      [134, 155],
      [330, 220],
      [221, 273],
    ],
    lamps: [
      { x: 248, y: 36, spread: 60, falloff: 91 },
      { x: 248, y: 63, spread: 34, falloff: 44 },
    ],
  },
  train_platform: {
    skylines: [
      [
        [348, 0],
        [480, 0],
        [480, 64],
        [440, 75],
        [404, 90],
        [371, 87],
        [347, 76],
      ],
    ],
    lamps: [
      { x: 381, y: 92, spread: 35, falloff: 52 },
      { x: 172, y: 95, spread: 63, falloff: 84 },
    ],
  },
};
