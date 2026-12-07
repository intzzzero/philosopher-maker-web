declare module './pixelcore-vendor/gfx/pixelbuf.js' {
  export const OCC_CAST: number;
  export const OCC_COVER: number;
  export class PixelBuf {
    w: number;
    h: number;
    albedo: Uint8Array;
    aux: Uint8Array;
    mat: Uint8Array | null;
    zb: number;
    occ: number;
    emis: number;
    nx: number;
    ny: number;
    ztest: boolean;
    matId: number;
    ao: number;
    rejected: number;
    constructor(w: number, h: number);
    brush(b: {
      z?: number;
      occ?: number;
      emis?: number;
      nx?: number;
      ny?: number;
      ztest?: boolean;
      mat?: number | Record<string, unknown> | null;
      ao?: number;
    }): this;
    put(x: number, y: number, color: number): void;
    erase(x: number, y: number): void;
    clear(): this;
    rect(x: number, y: number, w: number, h: number, color: number): this;
    hline(x0: number, x1: number, y: number, color: number): this;
    vline(x: number, y0: number, y1: number, color: number): this;
    line(x0: number, y0: number, x1: number, y1: number, color: number, width?: number): this;
    disc(cx: number, cy: number, r: number, color: number): this;
    ellipse(cx: number, cy: number, rx: number, ry: number, color: number): this;
    has(x: number, y: number): boolean;
    inside(x: number, y: number): boolean;
    zAt(x: number, y: number): number;
    colorAt(x: number, y: number): number;
    needMat(): Uint8Array;
  }
}

declare module './pixelcore-vendor/gfx/palette.js' {
  export function buildPalette(opts: {
    ramps?: number[][];
    colors?: number[];
    grey?: number;
  }): number[];
  export function rampFrom(stops: number[], steps: number): number[];
  export function registerPalette(name: string, colors: number[]): void;
  export function hexToLinear(hex: number): [number, number, number];
}

declare module './pixelcore-vendor/gfx/renderer.js' {
  export interface PixelcoreRenderer {
    setEnvironment(env: Record<string, unknown>): void;
    setLayers(layers: unknown): void;
    preloadPalette(name: string): void;
    begin(camera: { x: number; y: number }, time?: number): void;
    addLight(light: Record<string, unknown>): void;
    end(): void;
    dispose?(): void;
    readonly gl: WebGL2RenderingContext;
    readonly batch: {
      rect(x: number, y: number, w: number, h: number, color: number, opts?: Record<string, unknown>): void;
    };
  }
  export function createRenderer(
    canvas: HTMLCanvasElement,
    opts?: {
      width?: number;
      height?: number;
      nopasses?: string | string[] | boolean;
      letterbox?: number;
    },
  ): PixelcoreRenderer;
}

declare module './pixelcore-vendor/paint/form-shape.js' {
  export interface Shape {
    x: number;
    y: number;
    w: number;
    h: number;
    m: Uint8Array;
  }
  export function shapeRect(x: number, y: number, w: number, h: number): Shape;
  export function shapeEllipse(cx: number, cy: number, rx: number, ry: number): Shape;
  export function shapePoly(pts: ReadonlyArray<number> | ReadonlyArray<readonly [number, number]>): Shape;
  export function shapeOp(a: Shape, b: Shape, op: 'or' | 'and' | 'sub'): Shape;
  export function shapeInset(s: Shape, n: number): Shape;
}

declare module './pixelcore-vendor/paint/form-frame.js' {
  export interface Form {
    kind: string;
    at(x: number, y: number, F: unknown): boolean;
  }
  export function formFlat(o?: { origin?: readonly [number, number] }): Form;
  export function formPlane(o?: {
    origin?: readonly [number, number];
    pitch?: number;
    yaw?: number;
    roll?: number;
  }): Form;
  export function formRound(o: {
    of: 'sphere' | 'dome' | 'cylinder' | 'cylinderX' | 'cone';
    box: readonly [number, number, number, number];
    bands?: number;
  }): Form;
  export function formBevel(
    shape: import('./pixelcore-vendor/paint/form-shape.js').Shape,
    o?: { width?: number; profile?: string },
  ): Form;
}

declare module './pixelcore-vendor/paint/form-material.js' {
  export type PatternFn = (F: unknown, M: unknown) => number;
  export interface Material {
    ramp: ReadonlyArray<number>;
    body?: number;
    pattern?: PatternFn | null;
    wear?: number | Record<string, unknown> | null;
    vary?: number;
    emis?: number;
    occ?: number;
    light?: Record<string, unknown>;
    detail?: number;
    seed?: number;
  }
  export function patternOf(kind: string, o?: Record<string, unknown>): PatternFn;
}

declare module './pixelcore-vendor/paint/form-surface.js' {
  export function paintSurface(
    pb: import('./pixelcore-vendor/gfx/pixelbuf.js').PixelBuf,
    shape: import('./pixelcore-vendor/paint/form-shape.js').Shape,
    form: import('./pixelcore-vendor/paint/form-frame.js').Form,
    material: import('./pixelcore-vendor/paint/form-material.js').Material,
    o?: {
      z?: number;
      clip?: import('./pixelcore-vendor/paint/form-shape.js').Shape | null;
      ztest?: boolean;
      origin?: readonly [number, number] | null;
      shade?: { light?: readonly [number, number]; steps?: number } | null;
    },
  ): number;
}

declare module './pixelcore-vendor/paint/rimbake.js' {
  export function bakeOcclusion(
    pb: import('./pixelcore-vendor/gfx/pixelbuf.js').PixelBuf,
    opts?: Record<string, unknown>,
  ): void;
}
