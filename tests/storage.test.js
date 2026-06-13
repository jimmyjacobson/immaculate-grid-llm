import { describe, it, expect, beforeEach } from 'vitest';
import { loadState, saveState, loadStats, recordFinish } from '../src/lib/storage.js';

// Minimal localStorage stand-in for Node.
function fakeStorage() {
  let store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    key: (i) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
    clear: () => store.clear()
  };
}

beforeEach(() => {
  globalThis.localStorage = fakeStorage();
});

describe('state persistence', () => {
  it('round-trips game state for the same day', () => {
    const state = { day: 12, guessesLeft: 5, cells: Array(9).fill(null), finished: false };
    saveState(state);
    expect(loadState(12)).toEqual(state);
  });

  it('returns null for a different day', () => {
    saveState({ day: 12, guessesLeft: 5, cells: [], finished: false });
    expect(loadState(13)).toBeNull();
  });

  it('prunes older days when saving a newer one', () => {
    saveState({ day: 12, guessesLeft: 0, cells: [], finished: true });
    saveState({ day: 13, guessesLeft: 9, cells: [], finished: false });
    expect(loadState(12)).toBeNull();
    expect(loadState(13)).not.toBeNull();
  });

  it('survives a blocked localStorage', () => {
    globalThis.localStorage = undefined;
    expect(() => saveState({ day: 1, cells: [] })).not.toThrow();
    expect(loadState(1)).toBeNull();
    expect(loadStats().played).toBe(0);
  });
});

describe('stats and streaks', () => {
  it('records a finish and tracks best score', () => {
    recordFinish(10, 300);
    const stats = recordFinish(11, 150);
    expect(stats.finished).toBe(2);
    expect(stats.bestScore).toBe(150);
    expect(stats.sumScore).toBe(450);
  });

  it('consecutive days build a streak; gaps reset it', () => {
    recordFinish(10, 200);
    expect(recordFinish(11, 200).currentStreak).toBe(2);
    expect(recordFinish(12, 200).currentStreak).toBe(3);
    const after = recordFinish(20, 200);
    expect(after.currentStreak).toBe(1);
    expect(after.maxStreak).toBe(3);
  });

  it('finishing the same day twice records once', () => {
    recordFinish(10, 200);
    const stats = recordFinish(10, 100);
    expect(stats.finished).toBe(1);
    expect(stats.bestScore).toBe(200);
  });
});
