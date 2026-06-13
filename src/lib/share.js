// Wordle-style share card.

import { score, filledCount } from './game.js';

const OBVIOUS_PCT = 50; // filled but >= this share of LLM attention earns the yellow square

/** Build the emoji share text for a finished game. */
export function shareText(state, url = 'https://devrel-grid.example.com') {
  const lines = [];
  for (let r = 0; r < 3; r++) {
    let line = '';
    for (let c = 0; c < 3; c++) {
      const cell = state.cells[r * 3 + c];
      line += cell ? (cell.pct >= OBVIOUS_PCT ? '🟨' : '🟩') : '⬜';
    }
    lines.push(line);
  }
  return [
    `DevRel Immaculate Grid #${state.day} — ${filledCount(state)}/9`,
    ...lines,
    `Rarity: ${score(state)} (lower = less LLM-brained)`,
    url
  ].join('\n');
}

/** Copy share text to the clipboard. Returns true on success. */
export async function copyShareText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers / non-secure contexts
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
