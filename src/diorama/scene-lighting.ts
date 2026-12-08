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
        [142, 0],
        [116, 40],
        [124, 72],
        [156, 98],
        [150, 116],
        [0, 122],
      ],
      [
        [214, 0],
        [480, 0],
        [480, 124],
        [420, 130],
        [272, 124],
        [194, 114],
        [202, 88],
        [232, 58],
        [238, 24],
      ],
    ],
    celestial: [28, 448, 108, 86],
    vegetation: [
      [
        [118, 36],
        [142, 10],
        [174, 0],
        [214, 10],
        [238, 26],
        [230, 62],
        [208, 84],
        [192, 102],
        [146, 96],
        [126, 66],
      ],
      [
        [0, 114],
        [480, 114],
        [480, 288],
        [0, 288],
      ],
    ],
    foliageGreenOnly: true,
    snowSurfaces: [
      [
        [146, 10],
        [176, 2],
        [212, 12],
        [232, 24],
        [216, 28],
        [176, 14],
        [142, 22],
      ],
      [
        [8, 165],
        [116, 204],
        [116, 207],
        [8, 168],
      ],
    ],
    groundY: 212,
  },

  forest: {
    isInterior: false,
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
        [92, 34],
        [110, 42],
        [220, 232],
        [190, 238],
      ],
      [
        [144, 46],
        [164, 54],
        [272, 260],
        [238, 268],
      ],
      [
        [240, 38],
        [262, 46],
        [374, 266],
        [336, 274],
      ],
      [
        [304, 42],
        [322, 48],
        [428, 244],
        [398, 250],
      ],
    ],
    snowSurfaces: [
      [
        [58, 206],
        [94, 206],
        [92, 212],
        [58, 212],
      ],
      [
        [104, 204],
        [142, 204],
        [140, 210],
        [104, 210],
      ],
    ],
    groundY: 220,
  },

  school_corridor: {
    isInterior: true,
    windows: [
      [
        [0, 0],
        [46, 0],
        [114, 40],
        [114, 158],
        [0, 184],
      ],
      [
        [160, 62],
        [186, 78],
        [186, 146],
        [160, 152],
      ],
      [
        [214, 78],
        [276, 78],
        [276, 139],
        [214, 139],
      ],
      [
        [307, 106],
        [316, 106],
        [316, 121],
        [307, 121],
      ],
    ],
    celestial: [8, 110, 88, 72],
    sunbeams: [
      [
        [18, 178],
        [112, 154],
        [386, 248],
        [136, 262],
      ],
      [
        [162, 148],
        [186, 142],
        [322, 184],
        [208, 186],
      ],
    ],
    lamps: [
      {
        x: 248,
        y: 42,
        spread: 146,
        falloff: 142,
        haloRadius: 32,
        threshold: 0.36,
        kind: 'ceiling',
      },
    ],
  },

  train_platform: {
    isInterior: false,
    skylines: [
      [
        [326, 0],
        [480, 0],
        [480, 68],
        [430, 82],
        [400, 104],
        [358, 106],
        [326, 114],
      ],
    ],
    celestial: [336, 470, 96, 74],
    lamps: [
      { x: 380, y: 91, spread: 64, falloff: 74, haloRadius: 24, threshold: 0.24, kind: 'street' },
      { x: 232, y: 88, spread: 96, falloff: 96, haloRadius: 24, threshold: 0.34, kind: 'ceiling' },
    ],
    litWindows: [
      {
        polygon: [
          [166, 89],
          [182, 92],
          [182, 135],
          [166, 138],
        ],
        threshold: 0.28,
        warmth: 0.95,
      },
      {
        polygon: [
          [254, 102],
          [260, 104],
          [260, 132],
          [254, 134],
        ],
        threshold: 0.36,
        warmth: 0.9,
      },
      {
        polygon: [
          [206, 63],
          [231, 70],
          [231, 86],
          [206, 79],
        ],
        threshold: 0.26,
        warmth: 0.8,
      },
    ],
    snowSurfaces: [
      [
        [400, 90],
        [480, 64],
        [480, 70],
        [400, 95],
      ],
      [
        [312, 232],
        [354, 232],
        [362, 252],
        [308, 252],
      ],
      [
        [198, 162],
        [262, 152],
        [266, 156],
        [202, 167],
      ],
    ],
    groundY: 235,
  },
};
