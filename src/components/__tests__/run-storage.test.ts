import { describe, expect, it } from 'vitest';
import { applyChoice, createInitialState } from '../../engine/index';
import { getConversationAfter } from '../../data/conversations';
import { clearSavedRun, loadSavedRun, saveRun, STORAGE_KEY } from '../run-storage';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

describe('Account-free localStorage run persistence', () => {
  it('saves and restores unfinished runs using stable choice IDs only', () => {
    const store = createMemoryStorage();
    let state = createInitialState();
    state = applyChoice(state, 'choice_01_b');
    state = applyChoice(state, 'choice_02_a');

    saveRun(state, undefined, store);
    const raw = store.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    // Must store stable IDs only — never Korean prose
    expect(raw).not.toContain('화원');
    expect(raw).not.toContain('도감');

    const restored = loadSavedRun(store);
    expect(restored).toEqual({ state, conversation: undefined, conversationChoices: {} });

    clearSavedRun(store);
    expect(loadSavedRun(store)).toBeNull();
  });

  it('resumes a pending conversation and records chosen conversation IDs without changing the 8-stage engine', () => {
    const store = createMemoryStorage();
    const state = applyChoice(createInitialState(), 'choice_01_b');
    const conversation = getConversationAfter('stage_01')!;

    saveRun(state, conversation, store, {});
    expect(JSON.parse(store.getItem(STORAGE_KEY)!)).toEqual({
      version: 1,
      choiceIds: ['choice_01_b'],
      pendingConversationId: 'conversation_09',
    });
    expect(loadSavedRun(store)).toEqual({ state, conversation, conversationChoices: {} });

    saveRun(state, undefined, store, { conversation_09: 'conversation_09_c' });
    expect(loadSavedRun(store)).toEqual({
      state,
      conversation: undefined,
      conversationChoices: { conversation_09: 'conversation_09_c' },
    });
  });

  it('ignores unknown conversation choice IDs while remaining backwards-compatible', () => {
    const store = createMemoryStorage();
    const state = applyChoice(createInitialState(), 'choice_01_a');
    store.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        choiceIds: ['choice_01_a'],
        conversationChoices: {
          conversation_09: 'conversation_09_b',
          unknown_conv: 'bogus_choice',
        },
      }),
    );

    const restored = loadSavedRun(store);
    expect(restored).toEqual({
      state,
      conversation: undefined,
      conversationChoices: { conversation_09: 'conversation_09_b' },
    });
  });

  it('safely returns null on corrupt or empty storage', () => {
    const store = createMemoryStorage();
    expect(loadSavedRun(store)).toBeNull();
    store.setItem(STORAGE_KEY, '{not-valid-json');
    expect(loadSavedRun(store)).toBeNull();
  });
});
