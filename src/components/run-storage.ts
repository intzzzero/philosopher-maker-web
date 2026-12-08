/**
 * Account-free browser localStorage persistence using stable choice IDs only.
 * Never stores localized prose or sends data to any server.
 */

import { deserializeRun, serializeRun, type GameState, type SerializedRun } from '../engine/index';
import { getConversationAfter, type Conversation } from '../data/conversations';

export const STORAGE_KEY = 'philosopher_maker_run_v1';

export interface SavedRun {
  readonly state: GameState;
  readonly conversation?: Conversation;
}

export function loadSavedRun(storage?: Pick<Storage, 'getItem'>): SavedRun | null {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return null;
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SerializedRun & { pendingConversationId?: string };
    const state = deserializeRun(parsed);
    if (state.history.length === 0) return null;
    const conversation = getConversationAfter(state.history.at(-1)?.stageId);
    return { state, conversation: conversation?.id === parsed.pendingConversationId ? conversation : undefined };
  } catch {
    return null;
  }
}

export function saveRun(state: GameState, conversation?: Conversation, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const payload = { ...serializeRun(state), pendingConversationId: conversation?.id };
    store?.setItem(STORAGE_KEY, JSON.stringify(payload));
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
