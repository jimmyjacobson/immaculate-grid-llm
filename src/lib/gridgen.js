// Daily grid generation: deterministic rejection sampling over the category pool.
// Same date -> same grid for every player, with no backend.

import { hashSeed, mulberry32, seededShuffle } from './prng.js';
import { cellAnswers, jaccard } from './data.js';
import { maxMatching } from './matching.js';

// Grid #1 launch date (UTC calendar date). Changing this renumbers every puzzle.
export const EPOCH_UTC = Date.UTC(2026, 5, 1);

export const MIN_CELL_ANSWERS = 3; // every intersection must have at least this many valid tools
const MAX_SAME_GROUP = 2; // at most this many categories from one group per grid
const MAX_AXIS_JACCARD = 0.8; // same-axis categories must not be near-duplicates
const MAX_ATTEMPTS = 200;

/** Wordle-style day number from the player's local calendar date. Day 1 = EPOCH. */
export function dayNumber(date = new Date()) {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((local - EPOCH_UTC) / 86400000) + 1;
}

function tryBuild(indexes, rng, minAnswers) {
  const shuffled = seededShuffle(indexes.categories, rng);
  const rows = [];
  const cols = [];
  const groupCount = new Map();

  for (const cat of shuffled) {
    if (rows.length === 3 && cols.length === 3) break;
    const target = rows.length <= cols.length && rows.length < 3 ? rows : cols;
    const opposite = target === rows ? cols : rows;
    const sameAxis = target;

    if ((groupCount.get(cat.group) || 0) >= MAX_SAME_GROUP) continue;

    const catSet = indexes.matchSets.get(cat.id);
    if (sameAxis.some((c) => jaccard(catSet, indexes.matchSets.get(c.id)) > MAX_AXIS_JACCARD)) {
      continue;
    }
    if (!opposite.every((c) => cellAnswers(indexes, cat.id, c.id).length >= minAnswers)) {
      continue;
    }

    target.push(cat);
    groupCount.set(cat.group, (groupCount.get(cat.group) || 0) + 1);
  }

  if (rows.length !== 3 || cols.length !== 3) return null;

  // The no-reuse rule requires 9 DISTINCT tools — verify with a perfect matching.
  const candidates = [];
  for (const row of rows) {
    for (const col of cols) {
      candidates.push(cellAnswers(indexes, row.id, col.id));
    }
  }
  if (maxMatching(candidates) < 9) return null;

  return {
    rows: rows.map((c) => c.id),
    cols: cols.map((c) => c.id),
    cellAnswerIds: candidates
  };
}

/**
 * Generate the grid for a given day number. Deterministic: same (day, dataset) -> same grid.
 * Returns { day, rows, cols, cellAnswerIds, attempt } or throws if no grid is found
 * (the solvability test sweep guarantees this never happens for shipped data).
 */
export function generateGrid(day, indexes) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS * 2; attempt++) {
    // Attempts >= MAX_ATTEMPTS relax the per-cell minimum as a safety valve.
    const minAnswers = attempt < MAX_ATTEMPTS ? MIN_CELL_ANSWERS : 2;
    const rng = mulberry32(hashSeed(Math.imul(day, 0x9e3779b1) + attempt));
    const grid = tryBuild(indexes, rng, minAnswers);
    if (grid) return { day, attempt, ...grid };
  }
  throw new Error(`No solvable grid found for day ${day}`);
}
