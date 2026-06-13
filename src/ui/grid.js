// Board rendering: 4x4 CSS grid — corner (guess counter), 3 column labels,
// 3 row labels, 9 answer cells. Correct answers render like the original
// Immaculate Grid: logo filling the square, % pill on top, name bar below.

import logos from '../../data/logos.json';

const OBVIOUS_PCT = 50;
const RARE_PCT = 10;

function logoUrl(toolId) {
  const logo = logos[toolId];
  if (!logo) return null;
  if (logo.devicon) {
    return `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${logo.devicon}/${logo.devicon}-original.svg`;
  }
  return `https://cdn.simpleicons.org/${logo.slug}`;
}

/** Deterministic colored monogram tile for tools without a hosted logo. */
function monogramEl(tool) {
  let hash = 0;
  for (const ch of tool.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  const el = document.createElement('span');
  el.className = 'monogram';
  el.style.background = `linear-gradient(150deg, hsl(${hue} 55% 46%), hsl(${(hue + 40) % 360} 55% 32%))`;
  el.textContent = tool.name[0].toUpperCase();
  return el;
}

export function logoEl(tool) {
  const wrap = document.createElement('span');
  wrap.className = 'logo-wrap';
  const url = logoUrl(tool.id);
  if (!url) {
    wrap.appendChild(monogramEl(tool));
    return wrap;
  }
  const img = document.createElement('img');
  img.src = url;
  img.alt = '';
  img.loading = 'lazy';
  img.addEventListener('error', () => img.replaceWith(monogramEl(tool)));
  wrap.appendChild(img);
  return wrap;
}

export function renderBoard(root, { state, indexes, onCellClick }) {
  root.innerHTML = '';
  const board = document.createElement('div');
  board.className = 'board';

  const corner = document.createElement('div');
  corner.className = 'corner';
  corner.innerHTML = `<span class="guesses-num">${state.guessesLeft}</span><span>guesses<br>left</span>`;
  board.appendChild(corner);

  for (const colId of state.cols) board.appendChild(axisLabel(indexes, colId));

  for (let r = 0; r < 3; r++) {
    board.appendChild(axisLabel(indexes, state.rows[r]));
    for (let c = 0; c < 3; c++) {
      board.appendChild(cellButton(state, indexes, r * 3 + c, onCellClick));
    }
  }

  root.appendChild(board);
}

function axisLabel(indexes, catId) {
  const cat = indexes.categoryById.get(catId);
  const el = document.createElement('div');
  el.className = 'axis-label';
  el.innerHTML = `<span class="emoji">${cat.emoji}</span><span>${cat.label}</span>`;
  return el;
}

function cellButton(state, indexes, index, onCellClick) {
  const cell = state.cells[index];
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.cell = index;

  if (cell) {
    const tool = indexes.toolById.get(cell.toolId);
    btn.className = `cell filled ${tierClass(cell.pct)}`;
    btn.disabled = true;
    const pill = document.createElement('span');
    pill.className = 'pct-pill';
    pill.textContent = `${cell.pct}%`;
    const nameBar = document.createElement('span');
    nameBar.className = 'name-bar';
    nameBar.textContent = tool.name;
    btn.append(pill, logoEl(tool), nameBar);
  } else {
    btn.className = 'cell';
    btn.disabled = state.finished;
    btn.innerHTML = state.finished ? '' : '<span class="plus">+</span>';
    if (!state.finished) btn.addEventListener('click', () => onCellClick(index));
  }
  return btn;
}

export function tierClass(pct) {
  if (pct >= OBVIOUS_PCT) return 'obvious-pick';
  if (pct <= RARE_PCT) return 'rare-pick';
  return '';
}

/** Replay a brief animation class on the cell at `index`. */
export function animateCell(root, index, className) {
  const el = root.querySelector(`[data-cell="${index}"]`);
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth; // restart animation
  el.classList.add(className);
}
