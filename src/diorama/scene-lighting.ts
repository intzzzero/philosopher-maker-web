import type { LocationId } from '../engine/types';

type Point = readonly [x: number, y: number];
export type PixelPolygon = readonly Point[];

export type LightKind = 'desk' | 'street' | 'ceiling';

export interface LightSource {
  readonly x: number;
  readonly y: number;
  readonly spread: number;
  readonly falloff: number;
  readonly haloRadius: number;
  /** Night factor threshold (0..1) where this fixture smoothly begins igniting. */
  readonly threshold: number;
  readonly kind: LightKind;
}

export interface LitWindow {
  readonly polygon: PixelPolygon;
  /** Staggered dusk ignition threshold so village windows turn on one by one. */
  readonly threshold: number;
  readonly warmth?: number;
}

export interface FountainStream {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export interface SceneLighting {
  readonly isInterior: boolean;
  readonly windows?: readonly PixelPolygon[];
  readonly skylines?: readonly PixelPolygon[];
  readonly vegetation?: readonly PixelPolygon[];
  /** When true, green-group pixels inside vegetation polygons shift seasonally while leaving wood/paths untouched. */
  readonly foliageGreenOnly?: boolean;
  readonly water?: readonly PixelPolygon[];
  readonly fountainStreams?: readonly FountainStream[];
  readonly snowSurfaces?: readonly PixelPolygon[];
  readonly sunbeams?: readonly PixelPolygon[];
  readonly lamps?: readonly LightSource[];
  readonly litWindows?: readonly LitWindow[];
  readonly steamSources?: readonly Point[];
  readonly sillPetals?: readonly Point[];
  readonly celestial?: readonly [left: number, right: number, horizon: number, arc: number];
  /** Approximate ground band Y for raindrop splashes and summer fireflies. */
  readonly groundY?: number;
}

// Grid-verified anchors in the 480 × 288 HOPPER_40 scene plates.
export const SCENE_LIGHTING: Readonly<Record<LocationId, SceneLighting>> = {
  study: {
    isInterior: true,
    windows: [
      [
        [34, 174],
        [34, 10],
        [53, 5],
        [72, 13],
        [88, 32],
        [93, 168],
      ],
    ],
    celestial: [36, 92, 118, 92],
    sunbeams: [
      [
        [42, 174],
        [95, 166],
        [292, 248],
        [92, 278],
      ],
      [
        [76, 36],
        [93, 94],
        [152, 186],
        [120, 198],
      ],
    ],
    lamps: [
      {
        x: 322,
        y: 126,
        spread: 118,
        falloff: 58,
        haloRadius: 34,
        threshold: 0.34,
        kind: 'desk',
      },
    ],
    snowSurfaces: [
      [
        [36, 166],
        [88, 160],
        [90, 165],
        [36, 171],
      ],
    ],
    steamSources: [
      [363, 146],
      [382, 152],
    ],
    sillPetals: [
      [63, 173],
      [84, 171],
    ],
  },

  library: {
    isInterior: true,
    windows: [
      [
        [16, 208],
        [16, 2],
        [28, 1],
        [48, 22],
        [62, 54],
        [66, 208],
      ],
      [
        [113, 204],
        [114, 72],
        [126, 68],
        [138, 92],
        [144, 198],
      ],
      [
        [155, 160],
        [156, 102],
        [165, 96],
        [170, 118],
        [170, 162],
      ],
    ],
    celestial: [18, 146, 132, 106],
    sunbeams: [
      [
        [28, 182],
        [66, 180],
        [288, 266],
        [156, 286],
      ],
      [
        [116, 165],
        [143, 160],
        [314, 232],
        [228, 248],
      ],
    ],
    lamps: [
      { x: 96, y: 217, spread: 96, falloff: 42, haloRadius: 28, threshold: 0.30, kind: 'desk' },
      { x: 444, y: 218, spread: 94, falloff: 42, haloRadius: 28, threshold: 0.33, kind: 'desk' },
      { x: 170, y: 210, spread: 48, falloff: 24, haloRadius: 16, threshold: 0.38, kind: 'desk' },
      { x: 354, y: 212, spread: 50, falloff: 24, haloRadius: 16, threshold: 0.40, kind: 'desk' },
      { x: 198, y: 207, spread: 34, falloff: 16, haloRadius: 12, threshold: 0.46, kind: 'desk' },
      { x: 314, y: 207, spread: 34, falloff: 16, haloRadius: 12, threshold: 0.48, kind: 'desk' },
      { x: 214, y: 205, spread: 24, falloff: 12, haloRadius: 9, threshold: 0.52, kind: 'desk' },
      { x: 298, y: 205, spread: 24, falloff: 12, haloRadius: 9, threshold: 0.54, kind: 'desk' },
    ],
  },

  square: {
    isInterior: false,
    skylines: [
      [
        [146, 0],
        [435, 0],
        [406, 36],
        [352, 46],
        [312, 60],
        [272, 82],
        [238, 89],
        [208, 60],
        [186, 35],
      ],
    ],
    celestial: [168, 404, 68, 52],
    vegetation: [
      [
        [0, 0],
        [88, 0],
        [80, 44],
        [48, 86],
        [16, 102],
        [0, 96],
      ],
      [
        [374, 0],
        [480, 0],
        [480, 114],
        [442, 100],
        [408, 56],
      ],
      [
        [442, 110],
        [480, 106],
        [480, 196],
        [448, 174],
      ],
    ],
    water: [
      [
        [260, 194],
        [306, 189],
        [354, 194],
        [344, 200],
        [270, 200],
      ],
    ],
    fountainStreams: [
      { x0: 292, y0: 161, x1: 286, y1: 196 },
      { x0: 302, y0: 164, x1: 300, y1: 198 },
      { x0: 322, y0: 161, x1: 330, y1: 196 },
    ],
    lamps: [
      { x: 123, y: 114, spread: 64, falloff: 82, haloRadius: 22, threshold: 0.34, kind: 'street' },
      { x: 228, y: 129, spread: 30, falloff: 38, haloRadius: 12, threshold: 0.44, kind: 'street' },
      { x: 422, y: 136, spread: 56, falloff: 68, haloRadius: 19, threshold: 0.38, kind: 'street' },
    ],
    litWindows: [
      {
        polygon: [
          [32, 160],
          [56, 162],
          [56, 208],
          [32, 206],
        ],
        threshold: 0.34,
        warmth: 1.0,
      },
      {
        polygon: [
          [76, 164],
          [98, 164],
          [98, 204],
          [76, 204],
        ],
        threshold: 0.38,
        warmth: 0.95,
      },
      {
        polygon: [
          [128, 146],
          [176, 150],
          [176, 196],
          [128, 198],
        ],
        threshold: 0.36,
        warmth: 0.95,
      },
      {
        polygon: [
          [40, 50],
          [56, 54],
          [56, 94],
          [40, 90],
        ],
        threshold: 0.48,
        warmth: 0.85,
      },
      {
        polygon: [
          [78, 60],
          [94, 64],
          [94, 98],
          [78, 94],
        ],
        threshold: 0.56,
        warmth: 0.8,
      },
      {
        polygon: [
          [133, 76],
          [148, 80],
          [148, 105],
          [133, 102],
        ],
        threshold: 0.44,
        warmth: 0.9,
      },
      {
        polygon: [
          [161, 86],
          [174, 90],
          [174, 112],
          [161, 109],
        ],
        threshold: 0.62,
        warmth: 0.78,
      },
      {
        polygon: [
          [384, 104],
          [396, 102],
          [396, 122],
          [384, 124],
        ],
        threshold: 0.46,
        warmth: 0.9,
      },
      {
        polygon: [
          [404, 101],
          [416, 99],
          [416, 120],
          [404, 122],
        ],
        threshold: 0.52,
        warmth: 0.85,
      },
      {
        polygon: [
          [334, 124],
          [344, 123],
          [344, 138],
          [334, 139],
        ],
        threshold: 0.58,
        warmth: 0.8,
      },
      {
        polygon: [
          [334, 160],
          [344, 160],
          [344, 178],
          [334, 178],
        ],
        threshold: 0.42,
        warmth: 0.85,
      },
    ],
    snowSurfaces: [
      [
        [28, 128],
        [108, 138],
        [124, 156],
        [56, 152],
        [28, 133],
      ],
      [
        [344, 62],
        [396, 40],
        [420, 44],
        [350, 69],
      ],
      [
        [268, 82],
        [326, 62],
        [332, 68],
        [272, 88],
      ],
      [
        [254, 193],
        [276, 189],
        [334, 189],
        [358, 193],
        [344, 197],
        [268, 197],
      ],
      [
        [320, 248],
        [368, 238],
        [412, 232],
        [396, 240],
        [336, 254],
      ],
      [
        [8, 224],
        [74, 214],
        [106, 218],
        [52, 230],
        [8, 232],
      ],
    ],
    groundY: 218,
  },

  lakeside: {
    isInterior: false,
    skylines: [
      [
        [0, 0],
        [295, 0],
        [308, 56],
        [264, 80],
        [206, 82],
        [142, 64],
        [73, 58],
        [0, 44],
      ],
    ],
    celestial: [24, 268, 74, 58],
    vegetation: [
      [
        [268, 0],
        [480, 0],
        [480, 192],
        [446, 158],
        [408, 134],
        [362, 154],
        [326, 160],
        [286, 108],
      ],
      [
        [0, 42],
        [75, 56],
        [144, 62],
        [210, 78],
        [266, 76],
        [312, 80],
        [312, 118],
        [0, 118],
      ],
      [
        [0, 180],
        [90, 210],
        [220, 230],
        [340, 224],
        [480, 180],
        [480, 288],
        [0, 288],
      ],
    ],
    water: [
      [
        [0, 118],
        [330, 118],
        [452, 138],
        [452, 178],
        [338, 214],
        [224, 236],
        [0, 236],
      ],
    ],
    snowSurfaces: [
      [
        [0, 114],
        [126, 116],
        [160, 119],
        [0, 119],
      ],
      [
        [156, 162],
        [228, 150],
        [234, 154],
        [170, 168],
      ],
      [
        [190, 180],
        [278, 198],
        [312, 206],
        [288, 212],
        [186, 188],
      ],
      [
        [364, 210],
        [450, 188],
        [454, 192],
        [368, 214],
      ],
    ],
    groundY: 228,
  },

  meadow: {
    isInterior: false,
    skylines: [
      [
        [0, 0],
        [324, 0],
        [308, 68],
        [282, 108],
        [282, 140],
        [238, 152],
        [176, 146],
        [96, 128],
        [0, 118],
      ],
      [
        [324, 0],
        [480, 0],
        [480, 112],
        [430, 118],
        [392, 124],
        [392, 96],
        [362, 68],
      ],
    ],
    celestial: [28, 272, 116, 84],
    vegetation: [
      [
        [282, 118],
        [296, 84],
        [326, 62],
        [360, 70],
        [390, 96],
        [394, 124],
        [376, 136],
        [290, 136],
      ],
      [
        [0, 116],
        [480, 112],
        [480, 288],
        [0, 288],
      ],
    ],
    foliageGreenOnly: true,
    snowSurfaces: [
      [
        [302, 78],
        [330, 62],
        [362, 70],
        [380, 88],
        [362, 92],
        [330, 74],
        [304, 88],
      ],
      [
        [24, 244],
        [148, 224],
        [244, 194],
        [292, 168],
        [292, 172],
        [244, 198],
        [148, 228],
        [24, 248],
      ],
    ],
    groundY: 214,
  },

  forest: {
    isInterior: false,
    skylines: [
      [
        [196, 0],
        [312, 0],
        [312, 120],
        [292, 152],
        [232, 152],
        [210, 120],
      ],
    ],
    celestial: [216, 294, 112, 76],
    vegetation: [
      [
        [0, 0],
        [480, 0],
        [480, 288],
        [0, 288],
      ],
    ],
    foliageGreenOnly: true,
    sunbeams: [
      [
        [216, 12],
        [268, 12],
        [176, 228],
        [110, 218],
      ],
      [
        [262, 18],
        [306, 24],
        [278, 242],
        [214, 240],
      ],
    ],
    snowSurfaces: [
      [
        [46, 178],
        [116, 180],
        [116, 185],
        [46, 183],
      ],
      [
        [60, 212],
        [148, 210],
        [150, 215],
        [62, 217],
      ],
    ],
    groundY: 224,
  },

  school_corridor: {
    isInterior: true,
    windows: [
      [
        [0, 0],
        [126, 0],
        [126, 162],
        [0, 188],
      ],
      [
        [216, 70],
        [260, 70],
        [260, 144],
        [216, 144],
      ],
    ],
    celestial: [12, 112, 92, 72],
    sunbeams: [
      [
        [12, 184],
        [126, 162],
        [430, 258],
        [142, 272],
      ],
      [
        [216, 142],
        [260, 142],
        [334, 198],
        [244, 198],
      ],
    ],
    lamps: [
      {
        x: 252,
        y: 34,
        spread: 148,
        falloff: 145,
        haloRadius: 34,
        threshold: 0.34,
        kind: 'ceiling',
      },
    ],
    snowSurfaces: [
      [
        [0, 178],
        [120, 156],
        [122, 162],
        [0, 184],
      ],
    ],
  },

  train_platform: {
    isInterior: false,
    skylines: [
      [
        [134, 0],
        [446, 0],
        [446, 86],
        [392, 116],
        [336, 134],
        [284, 128],
        [216, 94],
        [180, 56],
      ],
    ],
    celestial: [196, 424, 108, 76],
    vegetation: [
      [
        [346, 88],
        [480, 0],
        [480, 288],
        [412, 288],
        [428, 200],
        [346, 154],
      ],
      [
        [0, 212],
        [68, 224],
        [80, 288],
        [0, 288],
      ],
    ],
    foliageGreenOnly: true,
    lamps: [
      { x: 271, y: 101, spread: 72, falloff: 98, haloRadius: 26, threshold: 0.24, kind: 'street' },
      { x: 278, y: 152, spread: 24, falloff: 32, haloRadius: 10, threshold: 0.32, kind: 'street' },
      { x: 318, y: 148, spread: 28, falloff: 36, haloRadius: 11, threshold: 0.30, kind: 'street' },
    ],
    litWindows: [
      {
        polygon: [
          [120, 112],
          [142, 116],
          [142, 166],
          [120, 168],
        ],
        threshold: 0.28,
        warmth: 0.95,
      },
      {
        polygon: [
          [160, 128],
          [228, 128],
          [228, 174],
          [160, 174],
        ],
        threshold: 0.34,
        warmth: 0.9,
      },
      {
        polygon: [
          [364, 160],
          [398, 160],
          [398, 176],
          [364, 176],
        ],
        threshold: 0.38,
        warmth: 0.85,
      },
    ],
    snowSurfaces: [
      [
        [8, 18],
        [136, 0],
        [238, 86],
        [226, 92],
        [128, 12],
        [8, 28],
      ],
      [
        [116, 202],
        [174, 194],
        [178, 200],
        [120, 208],
      ],
      [
        [360, 152],
        [426, 134],
        [448, 148],
        [426, 154],
        [360, 156],
      ],
    ],
    groundY: 236,
  },
};
