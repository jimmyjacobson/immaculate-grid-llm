import './ui/styles.css';
import toolsData from '../data/tools.json';
import categoriesData from '../data/categories.json';
import { buildIndexes } from './lib/data.js';
import { dayNumber, generateGrid } from './lib/gridgen.js';
import { createGame, guess, score, usedToolIds } from './lib/game.js';
import { loadState, saveState, loadStats, recordFinish } from './lib/storage.js';
import { shareText, copyShareText } from './lib/share.js';
import { renderBoard, animateCell } from './ui/grid.js';
import { openSearch } from './ui/search.js';
import { openSummary, openHowToPlay, toast } from './ui/modal.js';

const indexes = buildIndexes(toolsData, categoriesData);
const day = dayNumber();
const grid = generateGrid(day, indexes);

let state = loadState(day) || createGame(grid, indexes);

const boardRoot = document.getElementById('board-root');
const overlayRoot = document.getElementById('overlay-root');

document.getElementById('grid-number').textContent = `Grid #${day}`;
document.getElementById('grid-date').textContent = new Date().toLocaleDateString(undefined, {
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});
document.getElementById('how-to-play').addEventListener('click', () => openHowToPlay(overlayRoot));

function render() {
  renderBoard(boardRoot, { state, indexes, onCellClick });

  const old = document.querySelector('.postgame');
  if (old) old.remove();
  if (state.finished) {
    const bar = document.createElement('div');
    bar.className = 'postgame';
    bar.innerHTML = `
      <button class="primary" data-action="summary">See results</button>
      <button class="ghost" data-action="share">Share</button>`;
    bar.querySelector('[data-action="summary"]').addEventListener('click', showSummary);
    bar.querySelector('[data-action="share"]').addEventListener('click', share);
    boardRoot.appendChild(bar);
  }
}

function onCellClick(cellIndex) {
  openSearch(overlayRoot, {
    indexes,
    state,
    cellIndex,
    usedIds: usedToolIds(state),
    onPick(toolId) {
      const res = guess(state, indexes, cellIndex, toolId);
      saveState(state);
      render();
      if (res.result === 'correct') {
        animateCell(boardRoot, cellIndex, 'pop');
        if (res.pct <= 5) toast(`${res.pct}% — deep cut! 🎯`);
      } else if (res.result === 'wrong') {
        animateCell(boardRoot, cellIndex, 'shake');
      } else if (res.result === 'duplicate') {
        toast('Already used in another square');
      }
      if (state.finished) {
        recordFinish(state.day, score(state));
        setTimeout(showSummary, 600);
      }
    }
  });
}

function showSummary() {
  openSummary(overlayRoot, { state, indexes, stats: loadStats(), onShare: share });
}

async function share() {
  const ok = await copyShareText(shareText(state, window.location.href.replace(/[?#].*$/, '')));
  toast(ok ? 'Result copied to clipboard 📋' : 'Could not copy — select and copy manually');
}

render();

// First visit: show the rules.
try {
  if (!localStorage.getItem('dig:v1:seen-howto')) {
    openHowToPlay(overlayRoot);
    localStorage.setItem('dig:v1:seen-howto', '1');
  }
} catch {
  /* storage unavailable */
}
