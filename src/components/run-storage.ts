/**
 * Account-free browser localStorage persistence using stable choice IDs only.
 * Never stores localized prose or sends data to any server.
 */

import { deserializeRun, serializeRun, type GameState, type SerializedRun } from '../engine/index';

export const STORAGE_KEY = 'philosopher_maker_run_v1';

export function loadSavedRun(storage?: Pick<Storage, 'getItem'>): GameState | null {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return null;
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SerializedRun;
    const restored = deserializeRun(parsed);
    return restored.history.length > 0 ? restored : null;
  } catch {
    return null;
  }
}

export function saveRun(state: GameState, storage?: Pick<Storage, 'setItem'>): void {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return;
  try {
    const payload = serializeRun(state);
    store.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Gracefully ignore private-browsing quota errors
  }
}

export function clearSavedRun(storage?: Pick<Storage, 'removeItem'>): void {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return;
  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
