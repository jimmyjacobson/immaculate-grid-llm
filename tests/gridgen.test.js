import { describe, it, expect } from 'vitest';
import { generateGrid, dayNumber, EPOCH_UTC, MIN_CELL_ANSWERS } from '../src/lib/gridgen.js';
import { maxMatching } from '../src/lib/matching.js';
import { indexes } from './helpers.js';

describe('dayNumber', () => {
  it('is 1 on the epoch date and increments daily', () => {
    const epoch = new Date(EPOCH_UTC);
    const local = new Date(epoch.getUTCFullYear(), epoch.getUTCMonth(), epoch.getUTCDate());
    expect(dayNumber(local)).toBe(1);
    const nextDay = new Date(local.getTime() + 86400000);
    expect(dayNumber(nextDay)).toBe(2);
  });
});

describe('maxMatching', () => {
  it('finds a perfect matching when one exists', () => {
    expect(maxMatching([['a', 'b'], ['b', 'c'], ['c', 'a']])).toBe(3);
  });
  it('detects Hall violations (3 cells sharing 2 tools)', () => {
    expect(maxMatching([['a', 'b'], ['a', 'b'], ['a', 'b']])).toBe(2);
  });
});

describe('generateGrid', () => {
  it('is deterministic for a given day', () => {
    const a = generateGrid(123, indexes);
    const b = generateGrid(123, indexes);
    expect(a).toEqual(b);
  });

  it('produces different grids on different days', () => {
    const a = generateGrid(1, indexes);
    const b = generateGrid(2, indexes);
    expect([...a.rows, ...a.cols]).not.toEqual([...b.rows, ...b.cols]);
  });

  it('uses 6 distinct categories with no duplicate axes', () => {
    const g = generateGrid(50, indexes);
    const all = [...g.rows, ...g.cols];
    expect(new Set(all).size).toBe(6);
  });
});
