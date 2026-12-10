/**
 * Account-free browser localStorage persistence using stable choice IDs only.
 * Never stores localized prose or sends data to any server.
 */

import { deserializeRun, serializeRun, type GameState, type SerializedRun } from '../engine/index';
import { CONVERSATIONS, getConversationAfter, type Conversation } from '../data/conversations';

export const STORAGE_KEY = 'philosopher_maker_run_v1';

export type ConversationChoicesRecord = Readonly<Record<string, string>>;

export interface SavedRun {
  readonly state: GameState;
  readonly conversation?: Conversation;
  readonly conversationChoices: ConversationChoicesRecord;
}

const VALID_CONVERSATION_CHOICES = new Map<string, ReadonlySet<string>>(
  CONVERSATIONS.map((c) => [c.id, new Set(c.choices.map((ch) => ch.id))]),
);

function sanitizeConversationChoices(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, string> = {};
  for (const [convId, choiceId] of Object.entries(raw as Record<string, unknown>)) {
    const allowed = VALID_CONVERSATION_CHOICES.get(convId);
    if (allowed && typeof choiceId === 'string' && allowed.has(choiceId)) {
      result[convId] = choiceId;
    }
  }
  return result;
}

export function loadSavedRun(storage?: Pick<Storage, 'getItem'>): SavedRun | null {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return null;
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SerializedRun & {
      pendingConversationId?: string;
      conversationChoices?: Record<string, string>;
    };
    const state = deserializeRun(parsed);
    if (state.history.length === 0) return null;
    const conversation = getConversationAfter(state.history.at(-1)?.stageId);
    const conversationChoices = sanitizeConversationChoices(parsed.conversationChoices);
    return {
      state,
      conversation: conversation?.id === parsed.pendingConversationId ? conversation : undefined,
      conversationChoices,
    };
  } catch {
    return null;
  }
}

export function saveRun(
  state: GameState,
  conversation?: Conversation,
  storage?: Pick<Storage, 'setItem'>,
  conversationChoices?: ConversationChoicesRecord,
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const cleaned = sanitizeConversationChoices(conversationChoices);
    const payload: Record<string, unknown> = {
      ...serializeRun(state),
      ...(conversation ? { pendingConversationId: conversation.id } : {}),
      ...(Object.keys(cleaned).length > 0 ? { conversationChoices: cleaned } : {}),
    };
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
