import { describe, it, expect } from 'vitest';
import { hashSeed, mulberry32, seededShuffle } from '../src/lib/prng.js';

describe('prng', () => {
  it('mulberry32 is deterministic for a given seed', () => {
    const a = mulberry32(hashSeed(42));
    const b = mulberry32(hashSeed(42));
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
  });

  it('different seeds produce different streams', () => {
    const a = mulberry32(hashSeed(1));
    const b = mulberry32(hashSeed(2));
    const streamA = Array.from({ length: 10 }, a);
    const streamB = Array.from({ length: 10 }, b);
    expect(streamA).not.toEqual(streamB);
  });

  it('outputs stay in [0, 1)', () => {
    const rng = mulberry32(hashSeed(7));
    for (let i = 0; i < 1000; i++) {
      const x = rng();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('seededShuffle is deterministic and a permutation', () => {
    const input = ['a', 'b', 'c', 'd', 'e', 'f'];
    const s1 = seededShuffle(input, mulberry32(99));
    const s2 = seededShuffle(input, mulberry32(99));
    expect(s1).toEqual(s2);
    expect(s1.slice().sort()).toEqual(input.slice().sort());
    expect(input).toEqual(['a', 'b', 'c', 'd', 'e', 'f']); // input untouched
  });
});
