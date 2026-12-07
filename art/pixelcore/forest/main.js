// @ts-check
// Forest plate (480×288) for 철학자 키우기: a spring path through tall trunks into a glow of light. Story of the light:
// a low warm sun from the left comes through a gap in the canopy; the far air is bright and warm, the near trunks are
// dark with a lit left edge, the floor takes dapples. The game's talk window covers the bottom, its command window the
// top-right: the path and the glow sit left of centre, the top-right is dark canopy. See DECISIONS.md.
import {
  createApp, setFrame, withUrlEnv, mergeEnv, bakeScene, layerStack, Z, OCC_CAST,
  rampFrom, buildPalette, registerPalette, hexToLinear, rampAt,
  valueNoise, hash2, Plate, skyGradient, scallopLine,
  shapeFn, shapePoly, shapeEdge, formRelief, formPlane, patternOf, patternSum, paintSurface, bakeOcclusion, keyLight,
  treeTrunk, crownMass, textureStep,
} from './engine/pixelcore.js';
import { HOPPER40 } from './hopper40.js';

const FRAME = { width: 480, height: 288, // px:size
};
const W = FRAME.width, H = FRAME.height;
const S = setFrame(W, H), px = S.px;

const AIR = rampFrom([0x9caf7e, 0xc5c99a, 0xe5cc97, 0xf1e3c2, 0xffe9a8], 7);          // the bright far air (top → floor)
const HAZE_TRUNK = rampFrom([0x6e8b5e, 0x9caf7e, 0xc5c99a, 0xe5cc97], 6);              // trunks seen through the air
const MID_TRUNK = rampFrom([0x2e3a3a, 0x46624a, 0x5c8f8a, 0x8c6a3c, 0xb98a4a], 8);
const BARK = rampFrom([0x1b1e23, 0x2e3a3a, 0x4a3226, 0x6e4b33, 0x93694a, 0xb98a4a], 9);
const LEAF = rampFrom([0x1b1e23, 0x2f4a3a, 0x46624a, 0x6e8b5e, 0x9caf7e, 0xc5c99a], 11);
const FLOOR = rampFrom([0x2f4a3a, 0x46624a, 0x6e8b5e, 0x9caf7e, 0xc5c99a], 10);
const EARTH = rampFrom([0x4a3226, 0x8c6a3c, 0xb98a4a, 0xd9b26f, 0xe5cc97], 9);
const INK = [0x1b1e23, 0x262d33, 0x2e3a3a];

const KEY = keyLight({ azimuth: 150, elevation: 34, color: hexToLinear(0xffe2b8), intensity: 1.55 });
const STACK = layerStack({ planes: [{ name: 'mid', z: 0.78 }, { name: 'far', z: 0.9 }], near: 1,
  haze: { preset: 'day', color: 0xe5cc97 }, light: { cookie: { far: 0, contrast: 0.45, kind: 'dapple' }, shafts: false } });
const ENV = withUrlEnv(STACK.apply(mergeEnv({
  palette: 'forest',
  sky: { top: hexToLinear(0xc5c99a), bottom: hexToLinear(0xf1e3c2) },
  ambient: { near: [0.07, 0.08, 0.08], far: [0.22, 0.22, 0.2] },
  sun: { cast: { floor: 0.3, floorFar: 0.55 }, wrap: 0.85, face: 0.55 },
  rim: { plane: true, width: 1, color: [1.0, 0.85, 0.55], gain: 0.7 },
  shafts: { intensity: 0 },
  bloom: { threshold: 0.95, intensity: 0.5, radius: S.len(6), halo: 0 },
  lights: { dither: 0.02 }, grade: { dither: 0.015, ditherFar: 0 }, areas: [],
}, KEY)));
registerPalette('forest', buildPalette({ colors: HOPPER40 }));

const GROUND = Math.round(H * 0.6);          // where the floor meets the far air
const PATH_X = Math.round(W * 0.4);          // the path's vanishing point

/** @param {any} L @param {number} x @param {number} foot @param {number} w @param {number} h @param {any} ramp @param {number} seed @param {number} body */
function trunk(L, x, foot, w, h, ramp, seed, body = 2) {
  return treeTrunk(L, { x, y: foot, h, w, top: w * 0.75, lean: (hash2(seed, 1, 3) - 0.5) * px(8), bend: (hash2(seed, 2, 3) - 0.5) * px(6),
    flare: w * 0.45, ramp, body, seed, surface: true });
}

const stages = [
  { name: 'air', paint(/** @type {any} */ ctx) {     // the glow seen through the wood: warm, brightest at the path
    const L = ctx.layers.far, seed = ctx.seed;
    L.brush({ z: 1, occ: 0, mat: { unlit: true } });   // air: exact tones, no key on it
    skyGradient(L, 0, 0, W, GROUND + px(10), AIR, { seam: 5, warp: 8, curve: 1.1, seed,
      glow: { x: PATH_X, y: GROUND - px(30), r: px(150), ry: px(110), steps: 2.5 } });
    // far leaf masses hang across the top of the air, hazed
    const T = new Plate(W, H), P = new Plate(W, H);   // scallopLine fills downward: mirror its edge so the leaves hang
    const tops = scallopLine(T, { base: 0.1, amp: 0.05, rMin: px(10), rMax: px(24), gap: 0.8, tone: 1, seed: seed + 3 });
    for (let x = 0; x < W; x++) if (tops[x] >= 0) P.vspan(x, 0, Math.round(2 * H * 0.1 - tops[x]), 1);
    P.flush(L.brush({ z: 0.9, occ: 0, mat: { unlit: true } }), [0x6e8b5e]);
    L.brush({ mat: {} });
  } },
  { name: 'far', paint(/** @type {any} */ ctx) {     // thin far trunks, pale in the air, never in the glow's centre
    const L = ctx.layers.far, seed = ctx.seed;
    L.brush({ z: 0.9, occ: 0 });
    for (let i = 0, x = px(6); x < W; i++) {
      const w = px(3) + Math.round(hash2(i, 5, seed) * px(4));
      if (Math.abs(x - PATH_X) > px(26)) trunk(L, x, GROUND + px(6), w, GROUND + px(6), HAZE_TRUNK, seed + i, 1);
      x += px(14) + Math.round(hash2(i, 6, seed) * px(22));
    }
  } },
  { name: 'mid', paint(/** @type {any} */ ctx) {     // the middle rank: darker trunks, a band of undergrowth at their feet
    const M = ctx.layers.mid, seed = ctx.seed;
    M.brush({ z: 0.78, occ: 0 });
    for (let i = 0, x = px(10); x < W; i++) {
      const w = px(8) + Math.round(hash2(i, 7, seed) * px(7));
      if (Math.abs(x - PATH_X) > px(40)) trunk(M, x, GROUND + px(18), w, GROUND + px(18), MID_TRUNK, seed + 50 + i, 3);
      x += px(34) + Math.round(hash2(i, 8, seed) * px(40));
    }
    const P = new Plate(W, H);
    scallopLine(P, { base: 0.57, amp: 0.05, rMin: px(4), rMax: px(15), gap: 0.75, tone: 1, seed: seed + 9 });
    const shrubs = shapeFn(0, 0, W, H, (x, y) => (P.get(x, y) > 0 && y < GROUND + px(26) && Math.abs(x - PATH_X) > px(10) ? 1 : 0));
    paintSurface(M, shrubs, formRelief({ shape: shrubs, round: px(6), bumps: [[0.08, S.len(3)]], seed }),
      { ramp: LEAF, body: 5, pattern: patternOf('clumps', { cell: px(6), gap: 0.06, seed: seed + 2 }), seed }, { z: 0.77 });
  } },
  { name: 'floor', paint(/** @type {any} */ ctx) {   // the forest floor faces up; the path runs into the glow
    const P = ctx.layers.surface, seed = ctx.seed;
    for (let x = 0; x < W; x++) for (let y = GROUND + px(6) + Math.round(px(10) * valueNoise(x * 0.05, 3, seed)); y < H; y++) {
      const tilt = (valueNoise(x * 0.012, y * 0.03, seed) - 0.5) * 0.3;
      const step = textureStep(x, y, seed, { mid: 1, cell: px(5), gap: 0.06, quiet: 0.5, small: 0.01, grain: 2, align: 'none' });
      P.brush({ z: Z.WALL, occ: 0, nx: tilt, ny: -0.76 }).put(x, y, rampAt(FLOOR, 3 + Math.max(-2, Math.min(1, step))));
    }
    const path = /** @type {number[]} */ ([]), back = /** @type {number[]} */ ([]);
    for (let i = 0; i <= 20; i++) {
      const t = i / 20, y = GROUND + (H - GROUND) * t, cx = PATH_X + W * 0.12 * t ** 1.4 + px(10) * Math.sin(t * 3.4) * t, hw = px(3) + px(70) * t ** 1.5;
      path.push(cx - hw, y); back.unshift(cx + hw, y);
    }
    paintSurface(P, shapeEdge(shapePoly([...path, ...back]), { kind: 'wobble', amp: px(3), cell: px(14), seed }),
      formPlane({ origin: [PATH_X, GROUND], pitch: 62, horizon: GROUND - px(4) }),
      { ramp: EARTH, body: 2, pattern: patternSum(patternOf('grain', { cell: [px(10), px(3)], seed: seed + 4 }), patternOf('marks', { cell: px(4), amount: 0.5, seed: seed + 6 })), wear: 0.4, occ: 0, seed },
      { z: Z.WALL - 0.01 });
    P.brush({ nx: 0, ny: 0 });
  } },
  { name: 'trees', paint(/** @type {any} */ ctx) {   // the near rank: big trunks that cast, lit on their left edge
    const P = ctx.layers.surface, seed = ctx.seed;
    const near = [[0.07, 30], [0.23, 20], [0.62, 24], [0.79, 34], [0.95, 22]];
    near.forEach(([fx, w], i) => {
      P.brush({ z: 0.46 - i * 0.005, occ: OCC_CAST });
      trunk(P, Math.round(W * fx), H - px(4) - Math.round(hash2(i, 9, seed) * px(18)), px(w), H, BARK, seed + 90 + i, 3);
    });
    // ferns at the feet of the near trunks and along the path's edges
    for (let k = 0; k < 9; k++) {
      const fx = [0.02, 0.12, 0.2, 0.3, 0.56, 0.68, 0.76, 0.88, 0.98][k], fy = H - px(10) - Math.round(hash2(k, 12, seed) * px(40));
      P.brush({ z: 0.44, occ: 0 });
      crownMass(P, { x: Math.round(W * fx), y: fy, rx: px(22) + Math.round(hash2(k, 13, seed) * px(14)), ry: px(12), ramp: LEAF, body: 5,
        clumps: 3, gaps: 0.35, droop: 0.4, flat: 0.4, marks: 0.3, seed: seed + 120 + k });
    }
    P.brush({ z: Z.SURFACE, occ: 255 });
    bakeOcclusion(P); bakeOcclusion(ctx.layers.mid);
  } },
  { name: 'canopy', paint(/** @type {any} */ ctx) {  // near leaves across the top: dark, lit underneath where the sun gets in
    const N = ctx.layers.fore, seed = ctx.seed;
    N.brush({ mat: { unlit: true } });
    for (const [k, tone, sd] of /** @type {[number, number, number][]} */ ([[1, INK[2], 0], [0.7, INK[1], 3], [0.45, INK[0], 7]])) {
      const P = new Plate(W, H);
      for (let x = 0; x < W; x++) {
        const gap = Math.exp(-(((x - W * 0.34) / (W * 0.2)) ** 2));   // the opening the sun comes through
        const r = H * k * (0.16 + 0.18 * (x / W) ** 1.4) * (1 - 0.85 * gap) + px(6) * (valueNoise(x * 0.2, sd, seed) - 0.3);
        if (r > px(3)) P.vspan(x, 0, Math.round(r), 1);
      }
      P.flush(N, [tone]);
    }
  } },
];

/** @param {any} app */
const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ layers: STACK.layers, stages, view: [W, H], size: [W, H], seed: app.seed });
    app.renderer.setEnvironment(ENV);
    app.renderer.preloadPalette('forest');
    app.setLayers(baked);
  },
  inspect: () => ({}),
  boxes: () => [],
});

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), ...FRAME,
  seed: 3, rendererOptions: { depth: STACK.depth }, scenes: { main: scene }, initial: 'main' });
app.start();
