import { describe, expect, it } from 'vitest';
import { applyChoice, createInitialState } from '../../engine/index';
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

    saveRun(state, store);
    const raw = store.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    // Must store stable IDs only — never Korean prose
    expect(raw).not.toContain('화원');
    expect(raw).not.toContain('도감');

    const restored = loadSavedRun(store);
    expect(restored).toEqual(state);

    clearSavedRun(store);
    expect(loadSavedRun(store)).toBeNull();
  });

  it('safely returns null on corrupt or empty storage', () => {
    const store = createMemoryStorage();
    expect(loadSavedRun(store)).toBeNull();
    store.setItem(STORAGE_KEY, '{not-valid-json');
    expect(loadSavedRun(store)).toBeNull();
  });
});
