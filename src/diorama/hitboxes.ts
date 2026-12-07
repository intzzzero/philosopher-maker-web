import type { PropSlotId } from '../engine/types';
import { DIORAMA_HEIGHT, DIORAMA_WIDTH, type PropSlotHitbox, type Rect } from './types';

/**
 * High-detail 2:1 Isometric Floating Cutaway Room projection on the 480×360 logical grid
 * (2.25× pixel density over 320×240; exact integer 2× = 960×720 on desktop & result card).
 *
 * Coordinate convention:
 * - Origin (u=0, v=0, z=0) is the back interior floor corner at (240, 160).
 * - u ∈ [0..1] runs right-and-forward along the right back wall (+148, +74).
 * - v ∈ [0..1] runs left-and-forward along the left back wall (-148, +74).
 * - z ∈ [0..1] runs vertically upward (-124px).
 */
export const ISO_ORIGIN_X = 240;
export const ISO_ORIGIN_Y = 160;
export const ISO_AXIS_X = 148;
export const ISO_AXIS_Y = 74;
export const ISO_WALL_HEIGHT = 124;

export function isoPoint(u: number, v: number, z = 0): readonly [number, number] {
  return [
    Math.round(ISO_ORIGIN_X + (u - v) * ISO_AXIS_X),
    Math.round(ISO_ORIGIN_Y + (u + v) * ISO_AXIS_Y - z * ISO_WALL_HEIGHT),
  ];
}

/**
 * Isometric 12-pane window opening polygon on the left back wall (u = 0, v ∈ [0.22..0.76], z ∈ [0.28..0.86]),
 * framed cleanly between the two floor-to-ceiling wrap-around library bookcase columns.
 */
export const ROOM_WINDOW_POLY: readonly (readonly [number, number])[] = [
  isoPoint(0, 0.76, 0.86), // top-left
  isoPoint(0, 0.22, 0.86), // top-right
  isoPoint(0, 0.22, 0.28), // bottom-right
  isoPoint(0, 0.76, 0.28), // bottom-left
];

/**
 * Bounding rect of the angled isometric window opening (used for clipping & particles).
 */
export const ROOM_WINDOW_RECT: Rect = { x: 127, y: 69, w: 81, h: 114 };

/**
 * Central room walk-clear anchor (guaranteed zero overlap with all 6 isometric prop slots).
 */
export const CHARACTER_ANCHOR_RECT: Rect = { x: 184, y: 158, w: 46, h: 48 };

/**
 * Antique walnut wall clock inside Bay 1 library alcove, and tent calendar on right study table.
 */
export const WALL_CLOCK_CENTER = { x: 279, y: 83, radius: 10 } as const;
export const DESK_CALENDAR_RECT: Rect = { x: 275, y: 229, w: 18, h: 18 };

function makeHitbox(slotId: PropSlotId, label: string, rect: Rect): PropSlotHitbox {
  return {
    slotId,
    label,
    rect,
    normalized: {
      left: rect.x / DIORAMA_WIDTH,
      top: rect.y / DIORAMA_HEIGHT,
      width: rect.w / DIORAMA_WIDTH,
      height: rect.h / DIORAMA_HEIGHT,
    },
  };
}

/**
 * High-detail 480×360 isometric prop-slot hitboxes, guaranteed zero overlap with each other
 * and with CHARACTER_ANCHOR_RECT:
 * - slot_1: Bay 2 collector showcase shelf left (8yo first teacher)
 * - slot_2: Bay 2 collector showcase shelf right (10yo first book)
 * - slot_3: left window sill / floor hobby nook (12yo hobby)
 * - slot_4: honey-oak study table front-center (14yo vacation keepsake)
 * - slot_5: Bay 3 framed gallery alcove on right wall (16yo second teacher)
 * - slot_6: green leather desk blotter near brass lamp (18yo hardship advice)
 */
export const PROP_SLOT_HITBOXES: readonly PropSlotHitbox[] = [
  makeHitbox('slot_1', '8세 첫 번째 스승의 물건', { x: 278, y: 112, w: 28, h: 28 }),
  makeHitbox('slot_2', '10세 처음 선물받은 책', { x: 308, y: 120, w: 28, h: 28 }),
  makeHitbox('slot_3', '12세 오래 즐긴 취미', { x: 134, y: 146, w: 46, h: 48 }),
  makeHitbox('slot_4', '14세 겨울방학 기념품', { x: 234, y: 226, w: 42, h: 26 }),
  makeHitbox('slot_5', '16세 두 번째 스승의 흔적', { x: 340, y: 118, w: 44, h: 44 }),
  makeHitbox('slot_6', '18세 시련의 밤 메모와 잔', { x: 264, y: 197, w: 42, h: 26 }),
] as const;

export const PROP_SLOT_HITBOXES_BY_ID: Readonly<Record<PropSlotId, PropSlotHitbox>> =
  Object.fromEntries(PROP_SLOT_HITBOXES.map((hb) => [hb.slotId, hb])) as Readonly<
    Record<PropSlotId, PropSlotHitbox>
  >;

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Hit-tests a normalized pointer coordinate (nx, ny in 0..1) against placed prop slots.
 */
export function hitTestPropSlot(
  nx: number,
  ny: number,
  placedSlotIds: ReadonlySet<PropSlotId>,
): PropSlotId | null {
  const px = nx * DIORAMA_WIDTH;
  const py = ny * DIORAMA_HEIGHT;
  for (const hb of PROP_SLOT_HITBOXES) {
    if (!placedSlotIds.has(hb.slotId)) continue;
    const { x, y, w, h } = hb.rect;
    if (px >= x && px <= x + w && py >= y && py <= y + h) {
      return hb.slotId;
    }
  }
  return null;
}
