import type { PropSlotId } from '../engine/types';
import { DIORAMA_HEIGHT, DIORAMA_WIDTH, type PropSlotHitbox, type Rect } from './types';

/**
 * Canonical room geometry rects on the 320x180 logical pixel grid.
 * Guaranteed zero overlap between all 6 prop slots and the character anchor.
 */
export const ROOM_WINDOW_RECT: Rect = { x: 86, y: 20, w: 132, h: 90 };
export const CHARACTER_ANCHOR_RECT: Rect = { x: 140, y: 94, w: 44, h: 64 };
export const WALL_CLOCK_CENTER = { x: 292, y: 34, radius: 12 } as const;
export const DESK_CALENDAR_RECT: Rect = { x: 280, y: 114, w: 22, h: 20 };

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

export const PROP_SLOT_HITBOXES: readonly PropSlotHitbox[] = [
  makeHitbox('slot_1', '8세 첫 번째 스승의 물건', { x: 28, y: 40, w: 34, h: 28 }),
  makeHitbox('slot_2', '10세 처음 선물받은 책', { x: 24, y: 76, w: 46, h: 36 }),
  makeHitbox('slot_3', '12세 오래 즐긴 취미', { x: 84, y: 120, w: 42, h: 40 }),
  makeHitbox('slot_4', '14세 겨울방학 기념품', { x: 194, y: 112, w: 34, h: 24 }),
  makeHitbox('slot_5', '16세 두 번째 스승의 흔적', { x: 242, y: 38, w: 42, h: 36 }),
  makeHitbox('slot_6', '18세 시련의 밤 메모와 잔', { x: 234, y: 108, w: 40, h: 28 }),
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
