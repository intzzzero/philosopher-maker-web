// @ts-check
// Lakeside plate (480×288) for 철학자 키우기: an evening lake, very still. Story of the light: a low warm sun from the
// left lights the far shore's tree line and the dock's planks; the sky lies in the water, lighter at the horizon, with
// the shore silhouettes darker in it and broken toward the viewer. A bench on the near bank, willow fronds hanging in
// from the top-left, reeds in the lower-right corner. Talk window bottom, command window top-right: the dock and the
// bench sit left of centre. See DECISIONS.md.
import {
  createApp, setFrame, withUrlEnv, mergeEnv, bakeScene, layerStack, Z, OCC_CAST,
  rampFrom, buildPalette, registerPalette, hexToLinear, rampAt,
  valueNoise, hash2, Plate, skyGradient, cloudField, scallopLine, reflectBand, streakField, strand, createStepper,
  shapeFn, shapePoly, shapeRect, shapeEdge, formRelief, formPlane, formRound, formFlat, patternOf, patternSum, paintSurface,
  bakeOcclusion, keyLight, crownMass, textureStep,
} from './engine/pixelcore.js';
import { HOPPER40 } from './hopper40.js';

const FRAME = { width: 480, height: 288, // px:size
};
const W = FRAME.width, H = FRAME.height;
const S = setFrame(W, H), px = S.px;

const SKY = rampFrom([0x6f8fa6, 0x9db7c4, 0xc9d6d3, 0xe9e4d8, 0xf1e3c2, 0xe5cc97, 0xd98a5e], 9);   // top → horizon (dusk)
const CLOUD = [0xc2633f, 0xd98a5e, 0xe5cc97, 0xffe9a8];
const RANGE = rampFrom([0x2b3b52, 0x3e5670, 0x56707e, 0x6f8fa6], 7);
const WOOD = rampFrom([0x1b1e23, 0x2e3a3a, 0x2f4a3a, 0x46624a, 0x6e8b5e, 0xb98a4a], 9);
const PLANK = rampFrom([0x27201a, 0x4a3226, 0x6e4b33, 0x93694a, 0xb98a4a, 0xd9b26f], 9);
const BANK = rampFrom([0x262d33, 0x2f4a3a, 0x46624a, 0x6e8b5e, 0x9caf7e, 0xb98a4a], 9);
const LEAF = rampFrom([0x1b1e23, 0x2f4a3a, 0x46624a, 0x6e8b5e, 0x9caf7e, 0xc5c99a], 10);
const INK = [0x1b1e23, 0x262d33, 0x2e3a3a];

const KEY = keyLight({ azimuth: 168, elevation: 18, color: hexToLinear(0xffd29a), intensity: 1.6 });
const STACK = layerStack({ planes: [{ name: 'mid', z: 0.8 }, { name: 'far', z: 0.92 }], near: 1,
  haze: { preset: 'day', color: 0xe5cc97 }, light: { cookie: false, shafts: false } });
const ENV = withUrlEnv(STACK.apply(mergeEnv({
  palette: 'lakeside',
  sky: { top: hexToLinear(0x6f8fa6), bottom: hexToLinear(0xf1e3c2) },
  ambient: { near: [0.07, 0.075, 0.09], far: [0.2, 0.2, 0.22] },
  sun: { cast: { floor: 0.35, floorFar: 0.6 }, wrap: 0.9, face: 0.55 },
  rim: { plane: true, width: 1, color: [1.0, 0.8, 0.5], gain: 0.6 },
  shafts: { intensity: 0 }, bloom: { threshold: 0.95, intensity: 0.5, radius: S.len(6), halo: 0 },
  lights: { dither: 0.02 }, grade: { dither: 0.015, ditherFar: 0 }, areas: [],
}, KEY)));
registerPalette('lakeside', buildPalette({ colors: HOPPER40 }));

const WL_FAR = Math.round(H * 0.46);     // the far shore's waterline
const WL_MID = Math.round(H * 0.5);      // the tree line's waterline (a little nearer)
const BANK_Y = (/** @type {number} */ x) => x > W * 0.46 ? H + 1 : H * (0.6 + 0.42 * (x / (W * 0.46)) ** 1.8) + px(4) * (valueNoise(x * 0.05, 4, 9) - 0.5);
const DOCK = { x0: Math.round(W * 0.3), y0: Math.round(H * 0.6), x1: Math.round(W * 0.62), y1: H + px(10) };   // far end → near end

const stages = [
  { name: 'sky', paint(/** @type {any} */ ctx) {
    const L = ctx.layers.far, seed = ctx.seed;
    L.brush({ z: 1, occ: 0, mat: { unlit: true } });
    skyGradient(L, 0, 0, W, WL_FAR, SKY, { seam: 5, warp: 6, curve: 1.6, seed,
      glow: { x: Math.round(W * 0.06), y: WL_FAR - px(10), r: px(200), ry: px(70), steps: 2 } });
    const P = new Plate(W, H);
    cloudField(P, { top: Math.round(H * 0.08), bottom: Math.round(H * 0.2), cover: 0.3, cell: [px(160), px(8)],
      tones: { shade: 1, body: 2, lit: 3, rim: 4 }, light: [-1, 0.2], belly: 2, x0: 0, x1: Math.round(W * 0.6), seed: seed + 3 });
    cloudField(P, { top: Math.round(H * 0.26), bottom: Math.round(H * 0.36), cover: 0.35, cell: [px(130), px(10)],
      tones: { shade: 1, body: 2, lit: 3, rim: 4 }, light: [-1, 0.3], belly: 2, seed: seed + 5 });
    P.flush(L, CLOUD);
    L.brush({ mat: {} });
  } },
  { name: 'far', paint(/** @type {any} */ ctx) {   // far hills: one flat cool value, a lighter lip
    const L = ctx.layers.far, seed = ctx.seed;
    for (let x = 0; x < W; x++) {
      const top = Math.round(H * (0.43 - 0.13 * valueNoise(x * 0.008, 1, seed) ** 1.6 - 0.025 * valueNoise(x * 0.03, 3, seed)));
      for (let y = top; y < WL_FAR; y++) L.brush({ z: 0.92, occ: 0, mat: { unlit: true } }).put(x, y, rampAt(RANGE, y < top + 2 ? 3 : 2));
    }
    L.brush({ mat: {} });
  } },
  { name: 'mid', paint(/** @type {any} */ ctx) {   // the far shore's wooded line, sun on its face
    const M = ctx.layers.mid, seed = ctx.seed;
    const P = new Plate(W, H);
    scallopLine(P, { base: 0.455, amp: 0.02, rMin: px(3), rMax: px(8), gap: 0.85, tone: 1, seed: seed + 11 });
    const woods = shapeFn(0, 0, W, H, (x, y) => (P.get(x, y) > 0 && y < WL_MID ? 1 : 0));
    M.brush({ z: 0.8, occ: 0 });
    paintSurface(M, woods, formRelief({ shape: woods, round: px(8), bumps: [[0.07, S.len(3)], [0.16, S.len(2)]], seed }),
      { ramp: WOOD, body: 4, pattern: patternOf('clumps', { cell: px(6), gap: 0.06, seed: seed + 2 }), seed });
  } },
  { name: 'water', paint(/** @type {any} */ ctx) {  // the lake: the sky and each shore mirrored in its own layer
    const F = ctx.layers.far, M = ctx.layers.mid, seed = ctx.seed;
    const down = createStepper([SKY, RANGE, WOOD, CLOUD]);
    F.brush({ z: 1, occ: 0, mat: { unlit: true } });
    reflectBand(F, F, { x: 0, y: WL_FAR, w: W, h: H - WL_FAR, srcY: WL_FAR, stretch: 0.8, gap: 0, jitter: 0, emis: 0 });
    F.brush({ z: 0.92, occ: 0, mat: { unlit: true } });
    reflectBand(F, F, { x: 0, y: WL_FAR, w: W, h: px(30), srcY: WL_FAR, tone: (c) => down(c, -1), gap: 0.35, jitter: 1, seed });
    M.brush({ z: 0.8, occ: 0, mat: { unlit: true } });
    reflectBand(M, M, { x: 0, y: WL_MID, w: W, h: px(56), srcY: WL_MID, tone: (c) => down(c, -2), gap: 0.4, jitter: 1, seed: seed + 1 });
    // still-water lines in the sky's light tones, denser toward the light
    streakField(M, 0, WL_MID + px(4), W, H - WL_MID - px(4), [SKY[5], SKY[6]], { gap: [3, 9], len: [6, 30], density: 0.22,
      focus: { x: Math.round(W * 0.15), w: px(120), boost: 2 }, seed: seed + 7 });
    F.brush({ mat: {} }); M.brush({ mat: {} });
  } },
  { name: 'bank', paint(/** @type {any} */ ctx) {   // the near bank, faces up, grass and earth
    const P = ctx.layers.surface, seed = ctx.seed;
    for (let x = 0; x < W; x++) for (let y = Math.round(BANK_Y(x)); y < H; y++) {
      const step = textureStep(x, y, seed, { mid: 0, small: 0.01, course: px(3), run: px(18), grain: 2, align: 'rows' });
      const tilt = (valueNoise(x * 0.01, y * 0.03, seed) - 0.5) * 0.35 - 0.1;
      P.brush({ z: Z.WALL, occ: 0, nx: tilt, ny: -0.72 }).put(x, y, rampAt(BANK, 3 + Math.max(-1, Math.min(1, step))));
    }
    P.brush({ nx: 0, ny: 0 });
  } },
  { name: 'dock', paint(/** @type {any} */ ctx) {   // planks on posts, running out into the lake, lit from the left
    const P = ctx.layers.surface, seed = ctx.seed, { x0, y0, x1, y1 } = DOCK;
    const hw0 = px(10), hw1 = px(58);
    const deck = shapePoly([x0 - hw0, y0, x0 + hw0, y0, x1 + hw1, y1, x1 - hw1, y1]);
    paintSurface(P, deck, formPlane({ origin: [x0, y0], pitch: 66, horizon: Math.round(H * 0.42), yaw: -8 }),
      { ramp: PLANK, body: 4, pattern: patternOf('boards', { cell: [px(30), px(4)], along: 'u', jitter: 0.3, seed: seed + 3 }), wear: 0.35, occ: 0, seed },
      { z: Z.PROP + 0.03 });
    // the deck's side face (its thickness) and the posts into the water, each a small round caster
    for (let i = 0; i <= 6; i++) {
      const t = i / 6, cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t, hw = hw0 + (hw1 - hw0) * t;
      const pw = Math.max(2, Math.round(px(2) + px(5) * t)), ph = Math.round(px(6) + px(20) * t);
      for (const side of [-1, 1]) {
        const bx = Math.round(cx + side * hw - pw / 2);
        P.brush({ z: Z.PROP + 0.02, occ: OCC_CAST });
        paintSurface(P, shapeRect(bx, Math.round(cy - px(3)), pw, ph), formRound({ of: 'cylinder', box: [bx, cy - px(3), pw, ph] }),
          { ramp: PLANK, body: 2, pattern: patternOf('streaks', { cell: px(2), seed: seed + i }), occ: OCC_CAST, seed });
      }
    }
    const side = shapePoly([x0 + hw0, y0, x1 + hw1, y1, x1 + hw1, y1 + px(6), x0 + hw0, y0 + px(2)]);
    paintSurface(P, side, formFlat(), { ramp: PLANK, body: 1, occ: 0 }, { z: Z.PROP + 0.035 });
  } },
  { name: 'bench', paint(/** @type {any} */ ctx) {  // a wooden bench on the bank, facing the water
    const P = ctx.layers.surface, seed = ctx.seed, bx = Math.round(W * 0.08), by = Math.round(BANK_Y(W * 0.14)) + px(26), bw = px(62);
    const mat = (/** @type {number} */ b) => ({ ramp: PLANK, body: b, pattern: patternOf('boards', { cell: [px(40), px(3)], along: 'u', seed: seed + b }), occ: OCC_CAST, seed });
    for (const lx of [bx + px(4), bx + bw - px(8)]) paintSurface(P, shapeRect(lx, by - px(12), px(4), px(12)), formFlat(), mat(1), { z: Z.PROP });
    paintSurface(P, shapePoly([bx, by - px(14), bx + bw, by - px(16), bx + bw + px(4), by - px(11), bx + px(4), by - px(9)]),
      formPlane({ origin: [bx, by - px(14)], pitch: 60 }), mat(4), { z: Z.PROP - 0.01 });
    paintSurface(P, shapeRect(bx + px(2), by - px(30), bw, px(10)), formFlat(), mat(3), { z: Z.PROP - 0.005 });
    for (const lx of [bx + px(6), bx + bw - px(6)]) paintSurface(P, shapeRect(lx, by - px(30), px(3), px(18)), formFlat(), mat(2), { z: Z.PROP - 0.004 });
    P.brush({ z: Z.SURFACE, occ: 255 });
    bakeOcclusion(P);
  } },
  { name: 'reeds', paint(/** @type {any} */ ctx) {  // reeds in the lower right, fronds from the top-left: framing ink
    const N = ctx.layers.fore, seed = ctx.seed;
    N.brush({ mat: { unlit: true } });
    for (let k = 0; k < 70; k++) {
      const x = Math.round(W * (0.8 + 0.2 * hash2(k, 1, seed))), len = px(22) + Math.round(hash2(k, 2, seed) * px(60));
      const lean = (hash2(k, 3, seed) - 0.6) * 0.5;
      for (let j = 0; j < len; j++) N.put(Math.round(x + lean * j), H - 1 - j, INK[k % 3]);
      if (k % 4 === 0) N.rect(Math.round(x + lean * len) - 1, H - len - px(6), 2, px(6), INK[0]);   // a seed head
    }
    // willow fronds hanging in from the top-left
    const P = new Plate(W, H);
    for (let x = 0; x < W * 0.3; x++) {
      const r = H * (0.16 - 0.16 * (x / (W * 0.3)) ** 1.4) + px(6) * valueNoise(x * 0.3, 5, seed);
      if (r > px(3)) P.vspan(x, 0, Math.round(r), 1);
    }
    P.flush(N, [INK[1]]);
    for (let k = 0; k < 90; k++) {
      const x = Math.round(W * 0.3 * hash2(k, 7, seed)), top = Math.round(H * (0.14 - 0.14 * (x / (W * 0.3)) ** 1.4));
      strand(N, x, top, px(20) + Math.round(hash2(k, 8, seed) * px(70) * (1 - x / (W * 0.3))), [INK[1], INK[2], 0x46624a], { sway: 0.15, seed: seed + k });
    }
  } },
];

/** @param {any} app */
const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ layers: STACK.layers, stages, view: [W, H], size: [W, H], seed: app.seed });
    app.renderer.setEnvironment(ENV);
    app.renderer.preloadPalette('lakeside');
    app.setLayers(baked);
  },
  inspect: () => ({}),
  boxes: () => [],
});

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), ...FRAME,
  seed: 4, rendererOptions: { depth: STACK.depth }, scenes: { main: scene }, initial: 'main' });
app.start();
