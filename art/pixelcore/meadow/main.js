// @ts-check
// Meadow plate (480×288) for 철학자 키우기: a lone tree on a grassy crest left of centre, a worn path climbing to
// it, a wooded rise and blue-hazed hills behind, a quiet afternoon sky in bands with lit cloud streets. The key is a
// low warm sun from the left (Hopper-like long light): the land faces up and takes it, the tree models and throws a
// long shadow to the right. The game draws its talk window bottom and command window top-right, so the subject
// (tree) stays left of centre and the top-right is calm sky. See DECISIONS.md.
import {
  createApp, setFrame, withUrlEnv, mergeEnv, bakeScene, layerStack, Z, OCC_CAST,
  rampFrom, buildPalette, registerPalette, hexToLinear, mixRamps, litRamp, rampAt,
  valueNoise, Plate, skyGradient, cloudField, scallopLine,
  shapeFn, shapePoly, shapeEdge, formRelief, formPlane, patternOf, patternSum, paintSurface, bakeOcclusion, keyLight,
  treeTrunk, crownMass, textureStep,
} from './engine/pixelcore.js';
import { HOPPER40 } from './hopper40.js';

const FRAME = { width: 480, height: 288, // px:size
};
const W = FRAME.width, H = FRAME.height;
const S = setFrame(W, H), px = S.px;

// ---- palette: HOPPER_40-derived ramps (the shipped plate is snapped to HOPPER_40 afterwards) -------------------
const SKY = rampFrom([0x6f8fa6, 0x86a3b6, 0x9db7c4, 0xb4c7cb, 0xc9d6d3, 0xe1dcc6, 0xf1e3c2], 9);   // top → horizon
const CLOUD = [0xb3bfbe, 0xd6d6c8, 0xeee6d0, 0xfff4da];                                             // shade body lit rim
const RANGE = rampFrom([0x3e5670, 0x56707e, 0x6f8fa6, 0x9db7c4, 0xc9d6d3], 9);                      // far hills, cool
const WOOD = rampFrom([0x1f2e28, 0x2f4a3a, 0x3c5a44, 0x56724f, 0x7d9363], 9);                        // wooded rise
const GRASS = rampFrom([0x2f4a3a, 0x46624a, 0x6e8b5e, 0x9caf7e, 0xc5c99a, 0xd9c48a, 0xe5cc97], 14);   // dry late-summer grass   // the land
const EARTH = rampFrom([0x4a3226, 0x8c6a3c, 0xb98a4a, 0xd9b26f, 0xe5cc97, 0xf1e3c2], 10);
const BARK = rampFrom([0x1b1410, 0x3a2a22, 0x4a3226, 0x6e4b33, 0x93694a, 0xb98a4a], 9);
const LEAF = rampFrom([0x18251f, 0x2f4a3a, 0x46624a, 0x6e8b5e, 0x9caf7e, 0xc5c99a], 11);
const INK = [0x141c18, 0x1f2e28, 0x2e3a3a];

const KEY = keyLight({ azimuth: 162, elevation: 26, color: hexToLinear(0xffe2b8), intensity: 1.6 });
const STACK = layerStack({ planes: [{ name: 'mid', z: 0.8 }, { name: 'far', z: 0.92 }], near: 1, haze: { preset: 'day', color: 0xc9d6d3 }, light: { cookie: { far: 0, contrast: 0.22 }, shafts: false } });
const ENV = withUrlEnv(STACK.apply(mergeEnv({
  palette: 'meadow',
  sky: { top: hexToLinear(0x6f8fa6), bottom: hexToLinear(0xf1e3c2) },
  ambient: { near: [0.075, 0.085, 0.1], far: [0.2, 0.22, 0.25] },
  sun: { cast: { floor: 0.35, floorFar: 0.6 }, wrap: 0.9, face: 0.55 },
  rim: { plane: true, width: 1, color: [0.9, 0.78, 0.55], gain: 0.45 },
  bloom: { threshold: 0.95, intensity: 0.6, radius: S.len(6), halo: 0 },
  lights: { dither: 0.02 }, grade: { dither: 0.015, ditherFar: 0 }, areas: [],
}, KEY)));
const SUN = ENV.sun.color.map((/** @type {number} */ c) => c * 1.6 * 1.6);
registerPalette('meadow', buildPalette({ colors: HOPPER40 }));   // the master palette itself: no second snap at export
void SUN; void mixRamps; void litRamp;

// ---- layout (shares of the frame) ----------------------------------------------------------------------------
const TREE_X = Math.round(W * 0.36);
/** the crest of the near hill: highest under the tree, falling to both sides @param {number} x */
const crest = (x) => H * (0.5 + 0.2 * Math.min(1, ((x - TREE_X) / (W * 0.5)) ** 2) + 0.025 * (valueNoise(x * 0.012, 2, 7) - 0.5));
const TREE_Y = Math.round(crest(TREE_X)) + 2;

const stages = [
  { name: 'sky', paint(/** @type {any} */ ctx) {
    const L = ctx.layers.far, seed = ctx.seed;
    L.brush({ z: Z.SKY ?? 1, occ: 0 });
    skyGradient(L, 0, 0, W, Math.round(H * 0.62), SKY, { seam: 5, warp: 7, curve: 0.85, seed,
      glow: { x: Math.round(W * 0.02), y: Math.round(H * 0.46), r: px(230), ry: px(120), steps: 2 } });
    const P = new Plate(W, H);   // two cloud heights: thin high streets, a lower heaped band (lit from the left)
    cloudField(P, { top: Math.round(H * 0.06), bottom: Math.round(H * 0.17), cover: 0.34, cell: [px(170), px(9)],
      tones: { shade: 1, body: 2, lit: 3, rim: 4 }, light: [-1, -0.35], belly: 2, x0: Math.round(W * 0.48), seed: seed + 3 });
    cloudField(P, { top: Math.round(H * 0.2), bottom: Math.round(H * 0.31), cover: 0.42, cell: [px(120), px(24)],
      tones: { shade: 1, body: 2, lit: 3, rim: 4 }, light: [-1, -0.4], belly: 4, seed: seed + 5 });
    P.flush(L.brush({ z: Z.SKY ?? 1, occ: 0 }), CLOUD);
  } },
  { name: 'far', paint(/** @type {any} */ ctx) {     // two overlapping ranges, cool and hazed, modelled by the key
    const L = ctx.layers.far, seed = ctx.seed, detail = STACK.planes[1].detail;
    const top = (/** @type {number} */ x) => H * (0.45 - 0.1 * valueNoise(x * 0.005, 1, seed) ** 1.5 - 0.035 * valueNoise(x * 0.018, 4, seed));
    // two flat silhouettes, each one value (a far plane holds 2–3 values): the farther one paler, the nearer darker
    const top2 = (/** @type {number} */ x) => H * (0.5 - 0.07 * valueNoise(x * 0.008 + 3, 6, seed) ** 1.3 - 0.02 * valueNoise(x * 0.03, 8, seed));
    for (let x = 0; x < W; x++) {
      const a = Math.round(top(x)), b = Math.round(top2(x));
      for (let y = a; y < H * 0.66; y++) {
        const near = y >= b;
        L.brush({ z: near ? 0.915 : 0.925, occ: 0, nx: near ? -0.25 : -0.15, ny: -0.4 }).put(x, y, rampAt(RANGE, near ? (y < b + 2 ? 3 : 2) : (y < a + 2 ? 5 : 4)));
      }
    }
    L.brush({ nx: 0, ny: 0 });
    void detail;
  } },
  { name: 'mid', paint(/** @type {any} */ ctx) {     // a wooded rise: a tree line of round parts, then pasture below it
    const M = ctx.layers.mid, seed = ctx.seed, detail = STACK.planes[0].detail;
    const P = new Plate(W, H);
    const tops = scallopLine(P, { base: 0.5, amp: 0.03, rMin: px(5), rMax: px(13), gap: 0.85, tone: 1, seed: seed + 11, x0: Math.round(W * 0.52), x1: W });
    const tops2 = scallopLine(P, { base: 0.54, amp: 0.02, rMin: px(4), rMax: px(9), gap: 0.9, tone: 1, seed: seed + 12, x0: 0, x1: Math.round(W * 0.3) });
    const woods = shapeFn(0, 0, W, H, (x, y) => (P.get(x, y) > 0 && y < H * 0.62 ? 1 : 0));
    M.brush({ z: 0.8, occ: 0 });
    paintSurface(M, woods, formRelief({ shape: woods, round: px(10), bumps: [[0.06, S.len(4)], [0.15, S.len(2)]], seed }),
      { ramp: WOOD, body: 4, pattern: patternOf('clumps', { cell: px(7), gap: 0.06, seed: seed + 2 }), detail, seed });
    const pasture = shapeFn(0, 0, W, H, (x, y) => (y >= H * (0.55 + 0.02 * valueNoise(x * 0.01, 9, seed)) ? 1 : 0));
    paintSurface(M, pasture, formPlane({ origin: [0, H * 0.55], pitch: 72, horizon: Math.round(H * 0.47) }),
      { ramp: GRASS, body: 7, pattern: patternOf('streaks', { cell: px(3), seed: seed + 3 }), detail, seed }, { z: 0.81 });
    void tops; void tops2;
  } },
  { name: 'land', paint(/** @type {any} */ ctx) {   // the near hill: faces up, in strips the light tilts a little apart
    const P = ctx.layers.surface, seed = ctx.seed;
    for (let x = 0; x < W; x++) {
      const y0 = Math.round(crest(x));
      for (let y = y0; y < H; y++) {
        const d = (y - y0) / (H - y0 + 1), strip = Math.floor(Math.sqrt(Math.max(0, y - H * 0.47)) * 1.25);
        const tilt = (valueNoise(x * 0.0035 + strip * 0.21, strip * 0.35, seed) - 0.5) * 0.32 + ((x - TREE_X) / W) * 0.3;
        const step = textureStep(x, y, seed + strip, { mid: 0, small: 0.012, course: px(3), run: px(22), grain: 2, align: 'rows' });
        P.brush({ z: Z.WALL, occ: 0, nx: tilt, ny: -0.74 }).put(x, y, rampAt(GRASS, 7 - Math.round(d * 3) + Math.max(-1, Math.min(1, step))));
      }
    }
    // the path: packed earth climbing to the tree, on the same up-facing plane, wider toward the viewer
    const path = /** @type {number[]} */ ([]), back = /** @type {number[]} */ ([]);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, y = TREE_Y + 2 + (H - TREE_Y) * t ** 1.15, cx = TREE_X + px(4) + W * 0.32 * t ** 1.5 + px(14) * Math.sin(t * 4.2) * t;
      const hw = px(2) + px(46) * t ** 1.6;
      path.push(cx - hw, y); back.unshift(cx + hw, y);
    }
    const pathS = shapeEdge(shapePoly([...path, ...back]), { kind: 'wobble', amp: px(2), cell: px(12), seed });
    paintSurface(P, pathS, formPlane({ origin: [TREE_X, TREE_Y], pitch: 64, horizon: Math.round(H * 0.47) }),
      { ramp: EARTH, body: 3, pattern: patternSum(patternOf('grain', { cell: [px(10), px(3)], seed: seed + 4 }), patternOf('streaks', { cell: px(2), seed: seed + 5 }), patternOf('marks', { cell: px(4), amount: 0.5, seed: seed + 6 })), wear: 0.4, occ: 0, seed },
      { z: Z.WALL - 0.01 });
    P.brush({ nx: 0, ny: 0 });
  } },
  { name: 'tree', paint(/** @type {any} */ ctx) {   // the lone tree: a leaning trunk, limbs, a crown in clumps, a caster
    const P = ctx.layers.surface, seed = ctx.seed;
    P.brush({ z: 0.47, occ: OCC_CAST });
    const t = treeTrunk(P, { x: TREE_X, y: TREE_Y, h: Math.round(H * 0.3), w: px(13), lean: -px(4), bend: px(3), flare: px(6), knees: 0,
      limbs: 5, reach: 0.34, ramp: BARK, seed: seed + 21, surface: true });
    const cx = t.top[0], cy = t.top[1];
    P.brush({ z: 0.45, occ: OCC_CAST });
    crownMass(P, { x: cx + px(6), y: cy - px(10), rx: px(64), ry: px(40), ramp: LEAF, body: 5, clumps: 6, gaps: 0.25, droop: 0.2, marks: 0.25, seed: seed + 31 });
    for (let k = 0; k < t.tips.length; k += 2)
      crownMass(P, { x: t.tips[k], y: t.tips[k + 1] - px(4), rx: px(26) + (k % 3) * px(4), ry: px(18), ramp: LEAF, body: 5, clumps: 3, gaps: 0.3, marks: 0.25, seed: seed + 40 + k });
    P.brush({ z: Z.SURFACE, occ: 255 });
    bakeOcclusion(P); bakeOcclusion(ctx.layers.mid);
  } },
  { name: 'fore', paint(/** @type {any} */ ctx) {   // framing grass in the two lower corners: 3 unlit ink tones
    const N = ctx.layers.fore, seed = ctx.seed;
    N.brush({ mat: { unlit: true } });
    for (const [k, tone, sd] of /** @type {[number, number, number][]} */ ([[1, INK[2], 0], [0.72, INK[1], 3], [0.42, INK[0], 7]])) {
      const rise = (/** @type {number} */ x) => H * k * (0.3 * Math.max(0, 1 - x / (W * 0.3)) ** 1.6 + 0.16 * Math.max(0, 1 - (W - x) / (W * 0.18)) ** 1.6);
      const P = new Plate(W, H);
      for (let x = 0; x < W; x++) {
        const r = rise(x) + px(5) * (valueNoise(x * 0.25, sd, seed) - 0.3);
        if (r > px(9)) P.vspan(x, Math.round(H - r), H - 1, 1);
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
    app.renderer.preloadPalette('meadow');
    app.setLayers(baked);
  },
  inspect: () => ({}),
  boxes: () => [],
});

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), ...FRAME,
  seed: 5, rendererOptions: { depth: STACK.depth }, scenes: { main: scene }, initial: 'main' });
app.start();
