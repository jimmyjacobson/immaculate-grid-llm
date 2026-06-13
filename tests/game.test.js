import { describe, it, expect } from 'vitest';
import { generateGrid } from '../src/lib/gridgen.js';
import { createGame, guess, score, rarityPct, TOTAL_GUESSES, filledCount } from '../src/lib/game.js';
import { cellAnswers } from '../src/lib/data.js';
import { shareText } from '../src/lib/share.js';
import { indexes } from './helpers.js';

function freshGame(day = 7) {
  const grid = generateGrid(day, indexes);
  return { grid, state: createGame(grid, indexes) };
}

function validForCell(grid, cellIndex) {
  return cellAnswers(indexes, grid.rows[Math.floor(cellIndex / 3)], grid.cols[cellIndex % 3]);
}

function invalidForCell(grid, cellIndex, exclude = new Set()) {
  const valid = new Set(validForCell(grid, cellIndex));
  return indexes.tools.find((t) => !valid.has(t.id) && !exclude.has(t.id)).id;
}

describe('guessing', () => {
  it('correct guess fills the cell with a pct and burns a guess', () => {
    const { grid, state } = freshGame();
    const toolId = validForCell(grid, 0)[0];
    const res = guess(state, indexes, 0, toolId);
    expect(res.result).toBe('correct');
    expect(res.pct).toBeGreaterThanOrEqual(1);
    expect(res.pct).toBeLessThanOrEqual(100);
    expect(state.cells[0]).toEqual({ toolId, pct: res.pct });
    expect(state.guessesLeft).toBe(TOTAL_GUESSES - 1);
  });

  it('wrong guess burns a guess without filling', () => {
    const { grid, state } = freshGame();
    const res = guess(state, indexes, 0, invalidForCell(grid, 0));
    expect(res.result).toBe('wrong');
    expect(state.cells[0]).toBeNull();
    expect(state.guessesLeft).toBe(TOTAL_GUESSES - 1);
  });

  it('duplicate tool is rejected without burning a guess', () => {
    const { grid, state } = freshGame();
    const toolId = validForCell(grid, 0)[0];
    guess(state, indexes, 0, toolId);
    const before = state.guessesLeft;
    const res = guess(state, indexes, 1, toolId);
    expect(res.result).toBe('duplicate');
    expect(state.guessesLeft).toBe(before);
  });

  it('filled cell rejects further guesses', () => {
    const { grid, state } = freshGame();
    guess(state, indexes, 0, validForCell(grid, 0)[0]);
    expect(guess(state, indexes, 0, 'react').result).toBe('cell-filled');
  });

  it('game ends after 9 guesses and rejects more', () => {
    const { grid, state } = freshGame();
    const wrong = invalidForCell(grid, 0);
    for (let i = 0; i < TOTAL_GUESSES; i++) guess(state, indexes, 0, wrong);
    // 'duplicate' doesn't apply to wrong unfilled guesses; each burns one
    expect(state.guessesLeft).toBe(0);
    expect(state.finished).toBe(true);
    expect(guess(state, indexes, 1, 'react').result).toBe('game-over');
  });
});

describe('scoring', () => {
  it('empty grid scores 900', () => {
    const { state } = freshGame();
    expect(score(state)).toBe(900);
  });

  it('rarity favors obscure tools over obvious ones', () => {
    const valid = cellAnswers(indexes, 'open-source', 'database');
    const sorted = valid
      .map((id) => indexes.toolById.get(id))
      .sort((a, b) => b.popularity - a.popularity);
    const obvious = rarityPct(indexes, sorted[0].id, valid);
    const obscure = rarityPct(indexes, sorted[sorted.length - 1].id, valid);
    expect(obvious).toBeGreaterThan(obscure);
    expect(obscure).toBeLessThanOrEqual(5);
  });

  it('per-cell pcts roughly sum to 100', () => {
    const valid = cellAnswers(indexes, 'open-source', 'database');
    const sum = valid.reduce((acc, id) => acc + rarityPct(indexes, id, valid), 0);
    expect(sum).toBeGreaterThan(80);
    expect(sum).toBeLessThan(130); // rounding + 1% floor inflate slightly
  });
});

describe('share card', () => {
  it('renders 3 emoji rows, the day number, and the score', () => {
    const { grid, state } = freshGame();
    guess(state, indexes, 0, validForCell(grid, 0)[0]);
    const text = shareText(state, 'https://example.com');
    const lines = text.split('\n');
    expect(lines[0]).toContain(`#${state.day}`);
    expect(lines[0]).toContain(`${filledCount(state)}/9`);
    expect(lines.slice(1, 4).join('')).toMatch(/^[🟩🟨⬜]+$/u);
    expect(text).toContain(`Rarity: ${score(state)}`);
  });
});
