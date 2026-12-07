// @ts-check
// Library plate (480×288) for 철학자 키우기: an old reading room, afternoon. Story of the light: two tall arched windows
// in the back wall; the sun comes through them toward the viewer and lies on the boards as two long arched patches
// (laid in the exact sunlit tones, as in the study: soft pools ring in a 40-colour palette). The shelves down both
// walls stay in shade, the reading table catches the light. Talk window bottom, command window top-right: the windows
// sit left of centre. See DECISIONS.md.
import {
  createApp, setFrame, withUrlEnv, mergeEnv, bakeScene, layerStack, Z,
  rampFrom, buildPalette, registerPalette, hexToLinear, rampAt, hash2, textureStep,
  Plate, skyGradient, scallopLine, createRoom, paintRoom, SURF, shapeNormals, keyLight,
} from './engine/pixelcore.js';
import { HOPPER40 } from './hopper40.js';

const FRAME = { width: 480, height: 288, // px:size
};
const W = FRAME.width, H = FRAME.height;
const S = setFrame(W, H), px = S.px;

const WALL = [0x8c6a3c, 0xb98a4a, 0xd9b26f, 0xe5cc97, 0xf1e3c2];
const BOARD = [0x4a3226, 0x6e4b33, 0x93694a, 0xb98a4a];
const WOOD = [0x27201a, 0x4a3226, 0x6e4b33, 0x93694a];
const SPINE = [0x9a4234, 0x3d4f6b, 0x46624a, 0xc2633f, 0x8e3b46, 0xb98a4a, 0x6c7fa0, 0x3c6b6b, 0x6b2e26];
const SKY = rampFrom([0x9db7c4, 0xc9d6d3, 0xe9e4d8], 5);
const LEAF = [0x2f4a3a, 0x46624a, 0x6e8b5e];

const KEY = keyLight({ azimuth: 100, elevation: 30, color: hexToLinear(0xfff2dc), intensity: 0.9 });
const STACK = layerStack({ planes: [{ name: 'far', z: 0.93 }], near: 1, haze: false, light: { cookie: false, shafts: false } });
const ENV = withUrlEnv(STACK.apply(mergeEnv({
  palette: 'library',
  sky: { top: hexToLinear(0x9db7c4), bottom: hexToLinear(0xe9e4d8) },
  ambient: { near: [0.22, 0.22, 0.23], far: [0.6, 0.6, 0.6] },
  gi: { sky: [0, 0, 0] },
  sun: { cast: { floor: 0.3, floorFar: 0.5 }, wrap: 0.8, face: 0.45 },
  shafts: { intensity: 0 }, bloom: { threshold: 1, intensity: 0.2, radius: S.len(4), halo: 0 },
  lights: { dither: 0.02 }, grade: { dither: 0.015, ditherFar: 0 }, areas: [],
}, KEY)));
registerPalette('library', buildPalette({ colors: HOPPER40 }));

const ROOM = createRoom({ view: [W, H], back: [150, 22, 400, 190], vp: [262, 118], focal: 0.55 * W });
const [BX0, BY0, BX1, BY1] = ROOM.back;
const ARCHES = [{ x0: 196, x1: 236 }, { x0: 286, x1: 326 }];   // the windows in the back wall (back-wall px)
const ARCH_Y0 = 46, ARCH_Y1 = 150;
/** inside an arched opening (with its glazing: one mullion, transoms every 26 px) */
const inArch = (/** @type {number} */ X, /** @type {number} */ Y, bars = false) => {
  for (const a of ARCHES) {
    const cx = (a.x0 + a.x1) / 2, r = (a.x1 - a.x0) / 2, spring = ARCH_Y0 + r;
    if (X <= a.x0 || X >= a.x1 || Y >= ARCH_Y1) continue;
    if (Y < spring && (X - cx) ** 2 + (Y - spring) ** 2 >= r * r) continue;
    if (bars && (Math.abs(X - cx) < 1.5 || (Y > spring && (Y - spring) % 26 < 2))) return false;
    return true;
  }
  return false;
};
// the sun runs from the windows toward the viewer and down: per unit of depth b, +SLIDE across, +DROP down
const SLIDE = 0.3, DROP = 1.1;
const sunOnFloor = (/** @type {number} */ X, /** @type {number} */ b) => inArch(X - SLIDE * b, BY1 - DROP * b, true);
const OUT = { x: 0, y: 0, k: 1, z: 0 };

const stages = [
  { name: 'outside', paint(/** @type {any} */ ctx) {   // what the arches show: sky and trees, unlit
    const F = ctx.layers.far, seed = ctx.seed;
    F.brush({ z: 1, occ: 0, mat: { unlit: true } });
    skyGradient(F, 0, 0, W, H, SKY, { seam: 4, warp: 4, curve: 1, seed });
    const P = new Plate(W, H);
    scallopLine(P, { base: 0.42, amp: 0.06, rMin: px(6), rMax: px(14), gap: 0.8, tone: 1, seed: seed + 2 });
    P.flush(F, [LEAF[2]]);
    F.brush({ mat: {} });
  } },
  { name: 'room', paint(/** @type {any} */ ctx) {
    const P = ctx.layers.surface.brush({ ztest: false }), seed = ctx.seed;
    paintRoom(P, ROOM, (q) => {
      if (q.surf === SURF.BACK) {
        if (inArch(q.X, q.Y, true)) return undefined;                         // the openings: the outside shows
        if (inArch(q.X, q.Y)) return rampAt(WALL, 4);                        // glazing bars, pale in the light
        if (inArch(q.X - 3, q.Y) || inArch(q.X + 3, q.Y) || inArch(q.X, q.Y + 4)) return rampAt(WALL, 3);   // the reveal
        if (q.Y > BY1 - 10) return rampAt(WOOD, 2);                           // wainscot
        return rampAt(WALL, 2 + textureStep(Math.round(q.X), Math.round(q.Y), seed, { mid: 0, small: 0, course: 9, run: 40, grain: 0 }));
      }
      if (q.surf === SURF.LEFT || q.surf === SURF.RIGHT) {                    // shelves floor to cornice, books on them
        if (q.Y < BY0 + 12) return rampAt(WALL, 1);                           // the cornice band
        const bay = Math.floor(q.b / 34), inBay = q.b - bay * 34;
        if (inBay < 3 * q.pb + 2) return rampAt(WOOD, 2);                     // uprights
        const shelf = Math.floor((q.Y - BY0 - 12) / 22), inShelf = (q.Y - BY0 - 12) - shelf * 22;
        if (inShelf < 2.2) return rampAt(WOOD, 3);                            // the shelf board
        const spine = Math.floor(q.b / 2.6), tall = 12 + hash2(spine, shelf, seed) * 8;
        if (22 - inShelf > tall) return rampAt(WOOD, 0);                      // the dark gap over the books
        return SPINE[Math.floor(hash2(spine, shelf + 31, seed) * SPINE.length)];
      }
      if (q.surf === SURF.FLOOR) {                                            // boards along the depth
        const u = (q.X - ROOM.vx) / 18, board = Math.floor(u), off = hash2(board, 1, 7) * 80;
        return rampAt(BOARD, (u - board) * 18 < q.px || (q.b + off) % 90 < q.pb ? 0 : 1 + (hash2(board, 2, 7) > 0.6 ? 1 : 0));
      }
      return (Math.round(q.b) % 40) < 6 ? rampAt(WOOD, 1) : rampAt(WALL, 1);  // coffered ceiling: beams across
    });
    P.brush({ ztest: true });
  } },
  { name: 'sun', paint(/** @type {any} */ ctx) {     // the arched patches on the boards, in the exact sunlit tones
    const P = ctx.layers.surface, q = /** @type {any} */ ({});
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      ROOM.at(x, y, q);
      if (q.surf !== SURF.FLOOR || !sunOnFloor(q.X, q.b)) continue;
      if (Math.abs(q.X - ROOM.vx - 0.3 * 26) < 34 && q.b > 26 && q.b < 110) continue;   // the table's own shadow
      P.brush({ z: q.z - 0.0005, occ: 0, mat: { unlit: true } }).put(x, y, 0xd9b26f);
    }
    P.brush({ mat: {} });
  } },
  { name: 'table', paint(/** @type {any} */ ctx) {   // a long reading table down the middle, two lamps, open books
    const P = ctx.layers.surface;
    const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ z, /** @type {number} */ c, kind = 'box') => {
      P.brush({ z, occ: 0 }).rect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), c);
      if (kind !== 'flat') shapeNormals(P, Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), kind, { w, h });
    };
    // the table: its near end at b = 150, far end at b = 40, drawn as a run of slices from far to near
    for (let b = 30; b <= 105; b += 1) {
      ROOM.project(ROOM.vx - 34, BY1 - 26, b, OUT);
      const xL = OUT.x, yTop = OUT.y, k = OUT.k, z = OUT.z - 0.003;
      ROOM.project(ROOM.vx + 34, BY1 - 26, b, OUT);
      box(xL, yTop, OUT.x - xL, 3 * k, z, b > 101 ? WOOD[3] : 0x93694a, 'flat');
      if (b % 50 < 1 || b === 105) {                                     // legs
        box(xL + 2 * k, yTop + 3 * k, 3 * k, 23 * k, z + 0.001, WOOD[1], 'flat');
        box(OUT.x - 5 * k, yTop + 3 * k, 3 * k, 23 * k, z + 0.001, WOOD[1], 'flat');
      }
      if (b === 105) box(xL, yTop + 3 * k, OUT.x - xL, 4 * k, z, WOOD[1], 'flat');   // the apron at the near end
    }
    for (const [bx, b] of [[-18, 50], [18, 88]]) {                       // green-shaded lamps (emissive bulbs)
      ROOM.project(ROOM.vx + bx, BY1 - 26, b, OUT);
      const k = OUT.k, z = OUT.z - 0.006;
      box(OUT.x - 1 * k, OUT.y - 10 * k, 2 * k, 10 * k, z, WOOD[0], 'flat');
      box(OUT.x - 7 * k, OUT.y - 14 * k, 14 * k, 5 * k, z - 0.001, 0x3c6b6b, 'cylinderX');
      P.brush({ z: z - 0.002, occ: 0, emis: 110 }).rect(Math.round(OUT.x - 5 * k), Math.round(OUT.y - 9 * k), Math.round(10 * k), Math.max(1, Math.round(k)), 0xffe9a8);
      P.brush({ emis: 0 });
    }
    for (const [bx, b] of [[-26, 70], [8, 98], [24, 42]]) {              // books lying open
      ROOM.project(ROOM.vx + bx, BY1 - 26, b, OUT);
      box(OUT.x, OUT.y - 1.5 * OUT.k, 10 * OUT.k, 1.5 * OUT.k, OUT.z - 0.005, 0xe9e4d8, 'flat');
    }
  } },
];

/** @param {any} app */
const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ layers: STACK.layers, stages, view: [W, H], size: [W, H], seed: app.seed });
    app.renderer.setEnvironment(ENV);
    app.renderer.preloadPalette('library');
    app.setLayers(baked);
  },
  inspect: () => ({}),
  boxes: () => [],
});

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), ...FRAME,
  seed: 7, rendererOptions: { depth: STACK.depth }, scenes: { main: scene }, initial: 'main' });
app.start();
void BX0; void BX1; void Z;
