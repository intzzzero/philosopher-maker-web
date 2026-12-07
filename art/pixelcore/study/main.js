// @ts-check
// Study plate (480×288) for 철학자 키우기: a quiet room by a window, late morning. Story of the light: a tall window in
// the left wall lets the sun in; it lands as a long pale patch across the ochre back wall and a pool on the boards.
// The one warm accent is the desk lamp; the right wall is in teal-green shade. The talk window covers the bottom, the
// command window the top-right: the window and the sun patch sit left of centre, the shelf right is calm. See DECISIONS.md.
import {
  createApp, setFrame, withUrlEnv, mergeEnv, bakeScene, layerStack, Z,
  rampFrom, buildPalette, registerPalette, hexToLinear, rampAt, hash2, valueNoise, textureStep,
  Plate, skyGradient, scallopLine, createRoom, paintRoom, SURF, shapeRect, formFlat, paintSurface, patternOf,
  shapeNormals, keyLight, crownMass,
} from './engine/pixelcore.js';
import { HOPPER40 } from './hopper40.js';

const FRAME = { width: 480, height: 288, // px:size
};
const W = FRAME.width, H = FRAME.height;
const S = setFrame(W, H), px = S.px;

const WALL = [0x8c6a3c, 0xb98a4a, 0xd9b26f, 0xe5cc97, 0xf1e3c2];                     // ochre plaster: palette steps only
const SIDE = rampFrom([0x2e3a3a, 0x3c6b6b, 0x5c8f8a, 0x9cAf7e], 8);                   // the shaded wall, teal-green
const CEIL = rampFrom([0xb98a4a, 0xe5cc97, 0xf1e3c2], 6);
const BOARD = rampFrom([0x4a3226, 0x6e4b33, 0x93694a, 0xb98a4a, 0xd9b26f], 9);
const WOOD = rampFrom([0x27201a, 0x4a3226, 0x6e4b33, 0x93694a], 7);
const SPINE = [0x9a4234, 0x3d4f6b, 0x46624a, 0xc2633f, 0x8e3b46, 0xd9b26f, 0x6c7fa0];
const SKY = rampFrom([0x9db7c4, 0xc9d6d3, 0xe9e4d8], 5);
const LEAF = rampFrom([0x2f4a3a, 0x46624a, 0x6e8b5e, 0x9caf7e], 6);

const KEY = keyLight({ azimuth: 165, elevation: 22, color: hexToLinear(0xfff2dc), intensity: 1.0 });
const STACK = layerStack({ planes: [{ name: 'far', z: 0.93 }], near: 1, haze: false, light: { cookie: false, shafts: false } });
const ENV = withUrlEnv(STACK.apply(mergeEnv({
  palette: 'study',
  sky: { top: hexToLinear(0x9db7c4), bottom: hexToLinear(0xe9e4d8) },
  ambient: { near: [0.22, 0.22, 0.23], far: [0.6, 0.6, 0.6] },
  gi: { sky: [0, 0, 0] },
  sun: { cast: { floor: 0.3, floorFar: 0.5 }, wrap: 0.8, face: 0.45 },
  shafts: { intensity: 0 }, bloom: { threshold: 1, intensity: 0.2, radius: S.len(4), halo: 0 },
  lights: { dither: 0.02 }, grade: { dither: 0.015, ditherFar: 0 }, areas: [],
}, KEY)));
registerPalette('study', buildPalette({ colors: HOPPER40 }));

const ROOM = createRoom({ view: [W, H], back: [196, 34, 440, 196], vp: [300, 128], focal: 0.6 * W });
const WIN = { b0: 58, b1: 150, Y0: 58, Y1: 150 };          // the window in the left wall (depth b, height Y)
const inWin = (/** @type {any} */ q) => q.surf === SURF.LEFT && q.b > WIN.b0 && q.b < WIN.b1 && q.Y > WIN.Y0 && q.Y < WIN.Y1;
const OUT = { x: 0, y: 0, k: 1, z: 0 };
// Where the sun through the window lands. The ray runs +1 across (X), −1 in depth (b), +DROP down (Y) per step: trace a
// back-wall or floor point back to the left wall's plane and test it against the opening and its glazing bars. The
// engine's soft pools break into rings in a 40-colour palette, so this hard-edged patch is laid into the albedo as one
// ramp step up: a deliberate exception, written in DECISIONS.md.
const DROP = 0.38, WALL_X = ROOM.back[0], FLOOR_Yb = ROOM.back[3];
const throughWindow = (/** @type {number} */ b, /** @type {number} */ Y) => {
  if (b <= WIN.b0 || b >= WIN.b1 || Y <= WIN.Y0 || Y >= WIN.Y1) return false;
  const mb = (WIN.b0 + WIN.b1) / 2, mY = (WIN.Y0 + WIN.Y1) / 2;
  return Math.abs(b - mb) > 2.5 && Math.abs(Y - mY) > 2.5;        // the cross of the glazing bars
};
const sunOnBack = (/** @type {number} */ X, /** @type {number} */ Y) => { const t = X - WALL_X; return throughWindow(t, Y - DROP * t); };
const sunOnFloor = (/** @type {number} */ X, /** @type {number} */ b) => { const t = X - WALL_X; return throughWindow(b + t, FLOOR_Yb - DROP * t); };
const FLOOR_Y = 196;

const stages = [
  { name: 'outside', paint(/** @type {any} */ ctx) {   // what the window shows: sky and a tree in sun, unlit
    const F = ctx.layers.far, seed = ctx.seed;
    F.brush({ z: 1, occ: 0, mat: { unlit: true } });
    skyGradient(F, 0, 0, Math.round(W * 0.45), H, SKY, { seam: 4, warp: 4, curve: 1, seed });
    const P = new Plate(W, H);
    scallopLine(P, { base: 0.52, amp: 0.12, rMin: px(10), rMax: px(22), gap: 0.8, tone: 1, seed: seed + 2, x1: Math.round(W * 0.45) });
    P.flush(F, [LEAF[3]]);
    const Q = new Plate(W, H);
    scallopLine(Q, { base: 0.66, amp: 0.06, rMin: px(8), rMax: px(16), gap: 0.8, tone: 1, seed: seed + 5, x1: Math.round(W * 0.45) });
    Q.flush(F, [LEAF[1]]);
    F.brush({ mat: {} });
  } },
  { name: 'room', paint(/** @type {any} */ ctx) {
    const P = ctx.layers.surface.brush({ ztest: false }), seed = ctx.seed;
    paintRoom(P, ROOM, (q) => {
      if (inWin(q)) return undefined;                                   // the opening: the outside shows
      if (q.surf === SURF.LEFT) {                                       // the window frame and sill, then plaster
        const edge = Math.min(Math.abs(q.b - WIN.b0), Math.abs(q.b - WIN.b1));
        const nearWin = q.b > WIN.b0 - 6 && q.b < WIN.b1 + 6 && q.Y > WIN.Y0 - 6 && q.Y < WIN.Y1 + 8;
        if (nearWin) return rampAt(CEIL, q.Y > WIN.Y1 ? 3 : 4 - (edge < 3 ? 1 : 0));
        return rampAt(WALL, 1 + textureStep(Math.round(q.b), Math.round(q.Y), seed, { mid: 0, small: 0, course: 9, run: 40, grain: 0 }));
      }
      if (q.surf === SURF.FLOOR) {                                      // boards along the depth
        const u = (q.X - ROOM.vx) / 22, board = Math.floor(u), off = hash2(board, 1, 7) * 80;
        return rampAt(BOARD, ((u - board) * 22 < q.px || (q.b + off) % 90 < q.pb ? 1 : 3 + (hash2(board, 2, 7) > 0.6 ? 1 : 0)));
      }
      if (q.surf === SURF.CEIL) return rampAt(WALL, 1);
      if (q.surf === SURF.RIGHT) return rampAt(SIDE, q.Y > 150 ? 2 : 4);   // a dado line low on the shaded wall
      if (q.Y > 160) return rampAt(WALL, q.Y < 163 ? 0 : 1);              // back wall: skirting, then plaster
      return rampAt(WALL, 2 + textureStep(Math.round(q.X), Math.round(q.Y), seed, { mid: 0, small: 0, course: 9, run: 40, grain: 0 }));
    });
    P.brush({ ztest: true });
  } },
  { name: 'sun', paint(/** @type {any} */ ctx) {   // the patch, in the exact sunlit tones (unlit: no lit cream turns grey-green)
    const P = ctx.layers.surface, q = /** @type {any} */ ({});
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      ROOM.at(x, y, q);
      const back = q.surf === SURF.BACK && sunOnBack(q.X, q.Y), floor = q.surf === SURF.FLOOR && sunOnFloor(q.X, q.b);
      if (!back && !floor) continue;
      const c = floor ? 0xd9b26f : q.Y > 160 ? 0xe5cc97 : 0xf1e3c2;
      P.brush({ z: q.z - 0.0005, occ: 0, mat: { unlit: true } }).put(x, y, c);
    }
    P.brush({ mat: {} });
  } },
  { name: 'furniture', paint(/** @type {any} */ ctx) {
    const P = ctx.layers.surface, seed = ctx.seed;
    const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ z, /** @type {number} */ c, kind = 'box') => {
      P.brush({ z, occ: 0 }).rect(x, y, w, h, c);
      if (kind !== 'flat') shapeNormals(P, x, y, w, h, kind, { w, h });
    };
    // a picture on the back wall, right of the sun patch
    box(340, 70, 44, 32, Z.WALL - 0.005, WOOD[2], 'flat');
    box(343, 73, 38, 26, Z.WALL - 0.006, 0x5c8f8a, 'flat');
    box(343, 88, 38, 11, Z.WALL - 0.007, 0x46624a, 'flat');
    // the desk against the back wall, a chair before it, a lamp and books on it
    const dz = ROOM.rowZ(FLOOR_Y) - 0.004, dx = 238, dw = 104, dy = 150;
    box(dx, dy, dw, 6, dz - 0.002, BOARD[4]);                          // top
    box(dx + 4, dy + 6, 6, FLOOR_Y - dy - 6, dz, WOOD[1]);              // legs
    box(dx + dw - 10, dy + 6, 6, FLOOR_Y - dy - 6, dz, WOOD[1]);
    box(dx + 56, dy + 6, 40, 16, dz - 0.001, BOARD[2]);                 // drawer
    for (let k = 0; k < 7; k++) box(dx + 8 + k * 5, dy - 12 - (k % 3) * 2, 4, 12 + (k % 3) * 2, dz - 0.003, SPINE[k % SPINE.length], 'flat');
    box(dx + 80, dy - 3, 14, 3, dz - 0.003, WOOD[1]);                   // lamp base, stem, shade (emissive)
    box(dx + 86, dy - 22, 2, 19, dz - 0.003, WOOD[0], 'flat');
    P.brush({ z: dz - 0.004, occ: 0, emis: 120 }).rect(dx + 77, dy - 32, 20, 10, 0xf7c766);
    P.rect(dx + 79, dy - 34, 16, 2, 0xffe9a8);
    P.brush({ emis: 0 });
    // a tall bookshelf on the right wall
    const sx0 = 446, sx1 = 480, sz = ROOM.rowZ(250) - 0.01;
    box(sx0, 20, sx1 - sx0, 250, sz, WOOD[1]);
    for (let r = 0; r < 6; r++) {
      const y = 30 + r * 38;
      box(sx0 + 3, y + 28, sx1 - sx0 - 3, 4, sz - 0.002, WOOD[2]);
      for (let x = sx0 + 4; x < sx1 - 2; x += 4) {
        const h = 18 + Math.round(hash2(x, r, seed) * 8);
        box(x, y + 28 - h, 3, h, sz - 0.001, SPINE[Math.floor(hash2(x, r + 9, seed) * SPINE.length)], 'flat');
      }
    }
    // a plant on the sill: leaves against the light
    crownMass(P.brush({ z: ROOM.rowZ(240) - 0.01, occ: 0 }), { x: 96, y: 168, rx: px(16), ry: px(12), ramp: LEAF, body: 3, clumps: 3, gaps: 0.3, seed: seed + 4 });
    box(88, 176, 16, 16, ROOM.rowZ(240) - 0.011, 0xc2633f);
  } },
];

// the sun through the window, where it lands: a tall patch on the back wall, a long pool on the boards (computed)
const LIGHTS = [
];

/** @param {any} app */
const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ layers: STACK.layers, stages, view: [W, H], size: [W, H], seed: app.seed });
    app.renderer.setEnvironment(ENV);
    app.renderer.preloadPalette('study');
    app.setLayers(baked);
  },
  /** @param {any} r */
  render(r) { for (const l of LIGHTS) r.addLight(l); },
  inspect: () => ({ lamps: LIGHTS.length }),
  boxes: () => [],
});

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), ...FRAME,
  seed: 6, rendererOptions: { depth: STACK.depth }, scenes: { main: scene }, initial: 'main' });
const pxg = /** @type {any} */ (globalThis).__px;
if (pxg) pxg.lights = () => LIGHTS;
app.start();
