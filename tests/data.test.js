import { describe, it, expect } from 'vitest';
import { normalize, matchesPredicate, cellAnswers } from '../src/lib/data.js';
import { indexes } from './helpers.js';

describe('normalize', () => {
  it('collapses spelling variants to one key', () => {
    expect(normalize('VS Code')).toBe('vscode');
    expect(normalize('vs-code')).toBe('vscode');
    expect(normalize('Node.js')).toBe('nodejs');
    expect(normalize('Café')).toBe('cafe');
  });
});

describe('predicate evaluation', () => {
  const attrs = new Set(['lang:rust', 'license:open-source', 'interface:cli']);
  it('anyOf', () => {
    expect(matchesPredicate({ anyOf: ['lang:rust', 'lang:go'] }, attrs)).toBe(true);
    expect(matchesPredicate({ anyOf: ['lang:go'] }, attrs)).toBe(false);
  });
  it('allOf', () => {
    expect(matchesPredicate({ allOf: ['lang:rust', 'interface:cli'] }, attrs)).toBe(true);
    expect(matchesPredicate({ allOf: ['lang:rust', 'interface:web'] }, attrs)).toBe(false);
  });
  it('noneOf', () => {
    expect(matchesPredicate({ noneOf: ['origin:big-tech'] }, attrs)).toBe(true);
    expect(matchesPredicate({ noneOf: ['lang:rust'] }, attrs)).toBe(false);
  });
});

describe('dataset indexes', () => {
  it('looks up tools by name and alias', () => {
    expect(indexes.lookup.get(normalize('ripgrep'))).toBe('ripgrep');
    expect(indexes.lookup.get(normalize('rg'))).toBe('ripgrep');
    expect(indexes.lookup.get(normalize('k8s'))).toBe('kubernetes');
  });

  it('computes sensible cell intersections', () => {
    const rustCli = cellAnswers(indexes, 'written-in-rust', 'cli-tool');
    expect(rustCli).toContain('ripgrep');
    expect(rustCli).not.toContain('react');
  });

  it('every category matches at least 8 tools', () => {
    for (const cat of indexes.categories) {
      expect(indexes.matchSets.get(cat.id).size, cat.id).toBeGreaterThanOrEqual(8);
    }
  });
});
