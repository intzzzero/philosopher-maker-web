// @ts-check
// Square plate (480×288) for 철학자 키우기: a town square early in the morning, before the shops open. Story of the
// light: a low sun from the left rakes across the square; the facade across it and the right-hand row are lit warm,
// the left-hand row stands in its own shade and throws a long shadow over the cobbles. One lamp post, one bench, no
// people yet. Talk window bottom, command window top-right: the clock gable sits left of centre. See DECISIONS.md.
import {
  createApp, setFrame, withUrlEnv, mergeEnv, bakeScene, layerStack,
  rampFrom, buildPalette, registerPalette, hexToLinear, rampAt, hash2,
  Plate, skyGradient, cloudField, createRoom, paintRoom, SURF, shapeNormals, keyLight,
} from './engine/pixelcore.js';
import { HOPPER40 } from './hopper40.js';

const FRAME = { width: 480, height: 288, // px:size
};
const W = FRAME.width, H = FRAME.height;
const S = setFrame(W, H), px = S.px;

const SKY = rampFrom([0x6f8fa6, 0x9db7c4, 0xc9d6d3, 0xe9e4d8], 7);
const CLOUD = [0xc9d6d3, 0xe9e4d8, 0xf1e3c2];
const BRICK = [0x6b2e26, 0x9a4234, 0xc2633f];
const PLASTER = [0xb98a4a, 0xd9b26f, 0xe5cc97, 0xf1e3c2];
const GREEN = [0x2e3a3a, 0x3c6b6b, 0x5c8f8a];
const STONE = [0x46525a, 0x6f8fa6, 0x9db7c4, 0xc9d6d3];
const COBBLE = [0x8c6a3c, 0xb98a4a, 0xd9b26f, 0xe5cc97];
const GLASS = [0x1f2a3a, 0x2b3b52, 0x3e5670];
const WOOD = [0x27201a, 0x4a3226, 0x6e4b33];

const KEY = keyLight({ azimuth: 168, elevation: 24, color: hexToLinear(0xfff2dc), intensity: 1.0 });
const STACK = layerStack({ planes: [{ name: 'far', z: 0.93 }], near: 1, haze: false, light: { cookie: false, shafts: false } });
const ENV = withUrlEnv(STACK.apply(mergeEnv({
  palette: 'square',
  sky: { top: hexToLinear(0x6f8fa6), bottom: hexToLinear(0xe9e4d8) },
  ambient: { near: [0.22, 0.22, 0.24], far: [0.6, 0.6, 0.6] },
  sun: { cast: { floor: 0.3, floorFar: 0.5 }, wrap: 0.8, face: 0.5 },
  shafts: { intensity: 0 }, bloom: { threshold: 1, intensity: 0.2, radius: S.len(4), halo: 0 },
  lights: { dither: 0.02 }, grade: { dither: 0.015, ditherFar: 0 }, areas: [],
}, KEY)));
registerPalette('square', buildPalette({ colors: HOPPER40 }));

const ROOM = createRoom({ view: [W, H], back: [120, 64, 380, 196], vp: [236, 160], focal: 0.7 * W, ceiling: false });
const [BX0, BY0, BX1, BY1] = ROOM.back;
const ROOF_L = BY0 + 6, ROOF_R = BY0 - 26;              // rooflines of the side rows (back-wall Y)
const GABLE = { x0: 168, x1: 236, top: BY0 - 44 };      // the clock gable rising over the facade across the square
const SHADOW = 14;                                       // how far the left row's shade reaches over the cobbles (X units)
const OUT = { x: 0, y: 0, k: 1, z: 0 };

/** a facade's openings in its own (u, Y): u along the facade, rows from the roofline down */
function facade(/** @type {number} */ u, /** @type {number} */ Y, /** @type {number} */ roof, /** @type {number} */ bay, /** @type {number[]} */ wall, /** @type {number} */ seed, /** @type {number} */ pu) {
  const n = Math.floor(u / bay), f = u - n * bay;
  const shopTop = BY1 - 34;
  if (Y > shopTop) {                                     // the shopfront: a window and a door per bay, an awning above
    if (Y < shopTop + 7) return hash2(n, 3, seed) > 0.5 ? (Math.floor(f / 7) % 2 ? BRICK[1] : PLASTER[3]) : (Math.floor(f / 7) % 2 ? GREEN[1] : PLASTER[3]);
    if (f < pu + 1) return wall[0];
    if (f > bay * 0.62 && f < bay * 0.86) return Y > shopTop + 10 ? WOOD[1] : wall[0];      // the door
    if (f > bay * 0.1 && f < bay * 0.56 && Y > shopTop + 10 && Y < BY1 - 6) return GLASS[1];
    return wall[1];
  }
  if (Y < roof + 4) return wall[0];                      // the cornice
  const row = Math.floor((Y - roof - 10) / 24), r = (Y - roof - 10) - row * 24;
  if (row >= 0 && r > 4 && r < 18 && f > bay * 0.3 && f < bay * 0.66 && Y < shopTop - 6) {
    return r < 6 ? wall[0] : hash2(n, row, seed) > 0.8 ? GLASS[2] : GLASS[0];
  }
  return wall[1 + (row % 2 === 0 && r === 0 ? -1 : 0)];
}

const stages = [
  { name: 'sky', paint(/** @type {any} */ ctx) {
    const F = ctx.layers.far, seed = ctx.seed;
    F.brush({ z: 1, occ: 0, mat: { unlit: true } });
    skyGradient(F, 0, 0, W, BY1, SKY, { seam: 5, warp: 6, curve: 1.2, seed });
    const P = new Plate(W, H);
    cloudField(P, { top: Math.round(H * 0.05), bottom: Math.round(H * 0.16), cover: 0.3, cell: [px(130), px(8)],
      tones: { shade: 1, body: 2, lit: 3, rim: 3 }, light: [-1, 0.3], belly: 2, seed: seed + 3 });
    P.flush(F, CLOUD);
    F.brush({ mat: {} });
  } },
  { name: 'square', paint(/** @type {any} */ ctx) {
    const P = ctx.layers.surface.brush({ ztest: false }), seed = ctx.seed;
    paintRoom(P, ROOM, (q) => {
      if (q.surf === SURF.LEFT) {                          // the shaded row: green-grey plaster
        if (q.Y < ROOF_L) return undefined;
        return facade(q.b, q.Y, ROOF_L, 46, [STONE[0], STONE[1]], seed, q.pb);
      }
      if (q.surf === SURF.RIGHT) {                         // the lit row: brick
        if (q.Y < ROOF_R) return undefined;
        return facade(q.b, q.Y, ROOF_R, 40, [BRICK[0], BRICK[1]], seed + 5, q.pb);
      }
      if (q.surf === SURF.FLOOR) {                         // cobbles in courses across, offset each course
        const course = Math.floor(q.b / 10), off = course % 2 ? 6 : 0, u = (q.X + off) / 12, n = Math.floor(u);
        const shade = q.X < BX0 + SHADOW + q.b * 0.45 ? -1 : 0;      // the left row's long shadow
        if ((u - n) * 12 < q.px || q.b - course * 10 < q.pb) return COBBLE[Math.max(0, 0 + shade)];
        return COBBLE[Math.max(0, 1 + (hash2(n, course, seed) > 0.7 ? 1 : 0) + shade)];
      }
      return undefined;                                    // the back wall is painted next, with its gable
    });
    P.brush({ ztest: true });
    // the facade across the square, its gable and a clock
    const z = ROOM.zAt ? ROOM.zAt(1) : 0.56;
    for (let y = 0; y < BY1; y++) for (let x = BX0; x < BX1; x++) {
      const inGable = x >= GABLE.x0 && x < GABLE.x1 && y >= GABLE.top + Math.abs(x - (GABLE.x0 + GABLE.x1) / 2) * 0.55;
      if (y < BY0 && !inGable) continue;
      let c = facade(x - BX0, y, inGable ? GABLE.top : BY0, 34, [PLASTER[0], PLASTER[1]], seed + 9, 1);
      const cx = (GABLE.x0 + GABLE.x1) / 2, cy = GABLE.top + 26, d = Math.hypot(x - cx, y - cy);
      if (inGable && y < BY0 + 2) c = PLASTER[2];
      if (d < 9) c = d > 7.5 ? WOOD[1] : (Math.abs(x - cx) < 1 && y < cy && y > cy - 6) || (Math.abs(y - cy) < 1 && x > cx && x < cx + 5) ? WOOD[0] : PLASTER[3];
      P.brush({ z, occ: 0, nx: 0, ny: 0 }).put(x, y, c);
    }
  } },
  { name: 'props', paint(/** @type {any} */ ctx) {   // a lamp post and a bench on the cobbles
    const P = ctx.layers.surface;
    const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ z, /** @type {number} */ c, kind = 'box') => {
      const rx = Math.round(x), ry = Math.round(y), rw = Math.max(1, Math.round(w)), rh = Math.max(1, Math.round(h));
      P.brush({ z, occ: 0 }).rect(rx, ry, rw, rh, c);
      if (kind !== 'flat') shapeNormals(P, rx, ry, rw, rh, kind, { w: rw, h: rh });
    };
    ROOM.project(300, BY1, 60, OUT);                     // the lamp post, right of centre
    let k = OUT.k, z = OUT.z - 0.004;
    box(OUT.x - 1.5 * k, OUT.y - 70 * k, 3 * k, 70 * k, z, GREEN[0], 'cylinder');
    box(OUT.x - 5 * k, OUT.y - 82 * k, 10 * k, 12 * k, z - 0.001, GREEN[0], 'flat');
    box(OUT.x - 3.5 * k, OUT.y - 80 * k, 7 * k, 8 * k, z - 0.002, 0xe9e4d8, 'flat');
    ROOM.project(170, BY1, 30, OUT);                     // the bench, in the left row's shade
    k = OUT.k; z = OUT.z - 0.004;
    box(OUT.x, OUT.y - 10 * k, 30 * k, 2 * k, z, WOOD[2], 'flat');
    box(OUT.x, OUT.y - 18 * k, 30 * k, 4 * k, z, WOOD[2], 'flat');
    box(OUT.x + 2 * k, OUT.y - 8 * k, 2 * k, 8 * k, z, WOOD[0], 'flat');
    box(OUT.x + 26 * k, OUT.y - 8 * k, 2 * k, 8 * k, z, WOOD[0], 'flat');
  } },
];

/** @param {any} app */
const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ layers: STACK.layers, stages, view: [W, H], size: [W, H], seed: app.seed });
    app.renderer.setEnvironment(ENV);
    app.renderer.preloadPalette('square');
    app.setLayers(baked);
  },
  inspect: () => ({}),
  boxes: () => [],
});

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), ...FRAME,
  seed: 8, rendererOptions: { depth: STACK.depth }, scenes: { main: scene }, initial: 'main' });
app.start();
