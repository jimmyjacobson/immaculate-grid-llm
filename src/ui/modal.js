// End-of-game summary modal and the how-to-play modal.

import { score, filledCount } from '../lib/game.js';
import { tierClass, logoEl } from './grid.js';

function openModal(overlayRoot, contentHTML) {
  const backdrop = document.createElement('div');
  backdrop.className = 'overlay-backdrop';
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = contentHTML;
  backdrop.appendChild(modal);
  const close = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => e.key === 'Escape' && close();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', onKey);
  overlayRoot.appendChild(backdrop);
  return { modal, close };
}

export function openSummary(overlayRoot, { state, indexes, stats, onShare }) {
  const finalScore = score(state);
  const filled = filledCount(state);
  const immaculate = filled === 9;

  const recapEl = document.createElement('div');
  recapEl.className = 'recap-grid';
  for (const cell of state.cells) {
    const el = document.createElement('div');
    if (!cell) {
      el.className = 'recap-cell missed';
      el.innerHTML = '<div class="recap-logo">—</div><div class="pct">100</div>';
    } else {
      const tool = indexes.toolById.get(cell.toolId);
      el.className = `recap-cell ${tierClass(cell.pct)}`;
      const logo = logoEl(tool);
      logo.className = 'recap-logo';
      el.appendChild(logo);
      el.insertAdjacentHTML(
        'beforeend',
        `<div class="recap-name">${tool.name}</div><div class="pct">${cell.pct}%</div>`
      );
    }
    recapEl.appendChild(el);
  }

  const filledCells = state.cells.filter(Boolean);
  const mostObvious = filledCells.length
    ? filledCells.reduce((a, b) => (a.pct >= b.pct ? a : b))
    : null;
  const callout = mostObvious
    ? `<div class="callout">Your most LLM-brained answer: <strong>${indexes.toolById.get(mostObvious.toolId).name}</strong>
       at ${mostObvious.pct}% — next time, dig for the tool the LLM <em>wouldn't</em> say first.</div>`
    : '';

  const { modal } = openModal(
    overlayRoot,
    `
    <h2>${immaculate ? 'Immaculate! 🎉' : `${filled}/9 squares`}</h2>
    <p class="subtitle">DevRel Immaculate Grid #${state.day}</p>
    <div class="score-hero">
      <div class="big">${finalScore}</div>
      <div class="label">rarity score — lower = less LLM-brained</div>
    </div>
    <div data-slot="recap"></div>
    ${callout}
    <div class="stats-row">
      <div class="stat"><div class="num">${stats.played}</div><div class="label">played</div></div>
      <div class="stat"><div class="num">${stats.currentStreak}</div><div class="label">streak</div></div>
      <div class="stat"><div class="num">${stats.bestScore ?? '—'}</div><div class="label">best score</div></div>
    </div>
    <div class="modal-actions">
      <button class="primary" data-action="share">Share result</button>
    </div>
    <p class="next-grid">Next grid in <strong data-slot="countdown"></strong></p>`
  );

  modal.querySelector('[data-slot="recap"]').replaceWith(recapEl);
  modal.querySelector('[data-action="share"]').addEventListener('click', onShare);

  // Wordle-style countdown to local midnight.
  const countdownEl = modal.querySelector('[data-slot="countdown"]');
  const tick = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const left = midnight - now;
    const h = Math.floor(left / 3600000);
    const m = Math.floor((left % 3600000) / 60000);
    countdownEl.textContent = `${h}h ${String(m).padStart(2, '0')}m`;
  };
  tick();
  const timer = setInterval(() => {
    if (!document.contains(countdownEl)) return clearInterval(timer);
    tick();
  }, 30000);
}

export function openHowToPlay(overlayRoot) {
  openModal(
    overlayRoot,
    `
    <div class="howto">
      <h2>How to play</h2>
      <p>Fill every square with a <strong>developer tool</strong> that fits both its row and its column. You get <strong>9 guesses</strong> — a wrong guess burns one. No tool can be used twice.</p>
      <p>Each correct answer shows a <strong>rarity %</strong>: how much of an LLM's attention that tool takes for the square. Name the obvious tool and pay up to 100%; dig up a deep cut and pay as little as 1%.</p>
      <p><strong>Score = sum of your percentages</strong>, plus 100 for each empty square. Lower is better. A perfect game is filling all nine — an <em>immaculate</em> one is doing it with tools the LLM would never say first.</p>
      <p class="dim">Inspired by Immaculate Grid and EveryDeveloper's research on how LLMs recommend dev tools: generic queries surface the same famous names, while specific ones reward the long tail. Be the long tail.</p>
    </div>`
  );
}

export function toast(message) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}
