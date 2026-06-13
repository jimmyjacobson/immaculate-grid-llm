// Pure game state machine. No DOM. Serializable for localStorage.

import { cellAnswers } from './data.js';

export const TOTAL_GUESSES = 9;
const RARITY_EXPONENT = 1.5; // sharpens popularity into a crowd-like power law

/**
 * Rarity percentage for a tool in a cell: its share of "LLM attention" among
 * all valid answers. Obvious tools eat most of the share; deep cuts cost 1-5%.
 */
export function rarityPct(indexes, toolId, validIds) {
  const pop = (id) => Math.pow(indexes.toolById.get(id).popularity, RARITY_EXPONENT);
  const total = validIds.reduce((sum, id) => sum + pop(id), 0);
  const pct = Math.round((100 * pop(toolId)) / total);
  return Math.min(100, Math.max(1, pct));
}

/** Create a fresh game for a generated grid. */
export function createGame(grid, indexes) {
  return {
    day: grid.day,
    rows: grid.rows,
    cols: grid.cols,
    guessesLeft: TOTAL_GUESSES,
    cells: Array(9).fill(null), // { toolId, pct } when filled
    finished: false
  };
}

export function usedToolIds(state) {
  return new Set(state.cells.filter(Boolean).map((c) => c.toolId));
}

export function filledCount(state) {
  return state.cells.filter(Boolean).length;
}

function checkEnd(state) {
  if (state.guessesLeft === 0 || filledCount(state) === 9) state.finished = true;
}

/**
 * Apply a guess. Mutates and returns state alongside a result code:
 *  - 'correct'     guess fills the cell (with rarity pct)
 *  - 'wrong'       tool doesn't satisfy the cell; burns a guess
 *  - 'duplicate'   tool already used elsewhere; does NOT burn a guess
 *  - 'cell-filled' cell already answered; no-op
 *  - 'game-over'   no guesses left / game finished; no-op
 */
export function guess(state, indexes, cellIndex, toolId) {
  if (state.finished || state.guessesLeft === 0) return { result: 'game-over' };
  if (state.cells[cellIndex]) return { result: 'cell-filled' };
  if (usedToolIds(state).has(toolId)) return { result: 'duplicate' };

  const row = state.rows[Math.floor(cellIndex / 3)];
  const col = state.cols[cellIndex % 3];
  const validIds = cellAnswers(indexes, row, col);

  if (validIds.includes(toolId)) {
    const pct = rarityPct(indexes, toolId, validIds);
    state.cells[cellIndex] = { toolId, pct };
    state.guessesLeft--;
    checkEnd(state);
    return { result: 'correct', pct };
  }

  state.guessesLeft--;
  checkEnd(state);
  return { result: 'wrong' };
}

/** Final rarity score: sum of filled-cell pcts + 100 per empty cell. Lower = better. */
export function score(state) {
  return state.cells.reduce((sum, cell) => sum + (cell ? cell.pct : 100), 0);
}
