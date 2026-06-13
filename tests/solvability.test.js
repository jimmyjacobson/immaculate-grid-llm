// The contract that keeps the daily puzzle shippable: for 3 years of dates the
// generator must succeed deterministically, without the relaxed fallback, with
// every cell offering MIN_CELL_ANSWERS+ answers and a 9-distinct-tool solution.
import { describe, it, expect } from 'vitest';
import { generateGrid, MIN_CELL_ANSWERS } from '../src/lib/gridgen.js';
import { maxMatching } from '../src/lib/matching.js';
import { indexes } from './helpers.js';

const SWEEP_DAYS = 1100;

describe(`solvability sweep (days 1..${SWEEP_DAYS})`, () => {
  it('every day generates a solvable grid without the fallback', () => {
    const groupOf = (id) => indexes.categoryById.get(id).group;
    for (let day = 1; day <= SWEEP_DAYS; day++) {
      const grid = generateGrid(day, indexes);

      // No relaxed-fallback attempts (attempt index < 200 means full constraints held)
      expect(grid.attempt, `day ${day} used fallback`).toBeLessThan(200);

      // Every cell has enough valid answers
      for (let i = 0; i < 9; i++) {
        expect(
          grid.cellAnswerIds[i].length,
          `day ${day} cell ${i} (${grid.rows[Math.floor(i / 3)]} x ${grid.cols[i % 3]})`
        ).toBeGreaterThanOrEqual(MIN_CELL_ANSWERS);
      }

      // 9 distinct tools can fill the grid
      expect(maxMatching(grid.cellAnswerIds), `day ${day} not perfectly solvable`).toBe(9);

      // Variety: at most 2 categories from the same group
      const groups = [...grid.rows, ...grid.cols].map(groupOf);
      for (const g of new Set(groups)) {
        expect(groups.filter((x) => x === g).length, `day ${day} group ${g}`).toBeLessThanOrEqual(2);
      }
    }
  });

  it('repeat generation is byte-identical (determinism across the sweep)', () => {
    for (let day = 1; day <= SWEEP_DAYS; day += 97) {
      expect(generateGrid(day, indexes)).toEqual(generateGrid(day, indexes));
    }
  });
});
