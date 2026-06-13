// localStorage persistence: today's game state + lifetime stats/streaks.
// All functions tolerate a missing/blocked localStorage (private mode etc.).

const STATE_PREFIX = 'dig:v1:state:';
const STATS_KEY = 'dig:v1:stats';

function safeGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: play without persistence */
  }
}

export function loadState(day) {
  const state = safeGet(STATE_PREFIX + day);
  return state && state.day === day ? state : null;
}

export function saveState(state) {
  safeSet(STATE_PREFIX + state.day, state);
  pruneOldStates(state.day);
}

function pruneOldStates(currentDay) {
  try {
    const stale = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STATE_PREFIX) && Number(key.slice(STATE_PREFIX.length)) < currentDay) {
        stale.push(key);
      }
    }
    stale.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

export function loadStats() {
  return (
    safeGet(STATS_KEY) || {
      played: 0,
      finished: 0,
      sumScore: 0,
      bestScore: null,
      currentStreak: 0,
      maxStreak: 0,
      lastFinishedDay: null
    }
  );
}

/** Record a finished game. Streak = finishing grids on consecutive day numbers. */
export function recordFinish(day, finalScore) {
  const stats = loadStats();
  if (stats.lastFinishedDay === day) return stats; // already recorded today
  stats.played += 1;
  stats.finished += 1;
  stats.sumScore += finalScore;
  if (stats.bestScore === null || finalScore < stats.bestScore) stats.bestScore = finalScore;
  stats.currentStreak = stats.lastFinishedDay === day - 1 ? stats.currentStreak + 1 : 1;
  stats.maxStreak = Math.max(stats.maxStreak, stats.currentStreak);
  stats.lastFinishedDay = day;
  safeSet(STATS_KEY, stats);
  return stats;
}
