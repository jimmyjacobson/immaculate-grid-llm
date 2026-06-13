// Typeahead overlay: pick-from-list guessing, like the original's player search.
// Only dataset tools can be submitted, so spelling disputes can't happen.

import { normalize } from '../lib/data.js';

const MAX_RESULTS = 30;

/**
 * Open the search overlay for a cell.
 * onPick(toolId) is called when the player selects an eligible tool.
 */
export function openSearch(overlayRoot, { indexes, state, cellIndex, usedIds, onPick }) {
  const rowCat = indexes.categoryById.get(state.rows[Math.floor(cellIndex / 3)]);
  const colCat = indexes.categoryById.get(state.cols[cellIndex % 3]);

  const backdrop = document.createElement('div');
  backdrop.className = 'overlay-backdrop';
  backdrop.innerHTML = `
    <div class="search-panel" role="dialog" aria-modal="true">
      <div class="search-criteria">
        ${rowCat.emoji} <strong>${rowCat.label}</strong> × ${colCat.emoji} <strong>${colCat.label}</strong>
      </div>
      <input class="search-input" type="text" placeholder="Search dev tools…"
             autocomplete="off" autocapitalize="off" spellcheck="false" />
      <div class="search-results"></div>
    </div>`;

  const input = backdrop.querySelector('.search-input');
  const results = backdrop.querySelector('.search-results');
  let activeIndex = -1;
  let shown = [];

  function close() {
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
  }

  function renderResults(query) {
    const q = normalize(query);
    shown = !q
      ? []
      : indexes.tools
          .filter((t) =>
            [t.name, ...(t.aliases || [])].some((n) => normalize(n).includes(q))
          )
          .sort((a, b) => b.popularity - a.popularity)
          .slice(0, MAX_RESULTS);
    activeIndex = -1;
    results.innerHTML = '';

    if (!q) {
      results.innerHTML = '<div class="search-empty">Type to search 300+ developer tools</div>';
      return;
    }
    if (!shown.length) {
      results.innerHTML = '<div class="search-empty">No tools match — try another name</div>';
      return;
    }
    shown.forEach((tool, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      const used = usedIds.has(tool.id);
      item.className = `search-item${used ? ' used' : ''}`;
      item.innerHTML = `<span>${tool.name}</span><span class="blurb">${tool.blurb || ''}</span>`;
      if (!used) {
        item.addEventListener('click', () => {
          close();
          onPick(tool.id);
        });
      }
      item.dataset.idx = i;
      results.appendChild(item);
    });
  }

  function onKey(e) {
    if (e.key === 'Escape') return close();
    const pickable = [...results.querySelectorAll('.search-item:not(.used)')];
    if (!pickable.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      activeIndex = (activeIndex + dir + pickable.length) % pickable.length;
      pickable.forEach((el, i) => el.classList.toggle('active', i === activeIndex));
      pickable[activeIndex].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      (pickable[activeIndex] || pickable[0]).click();
    }
  }

  input.addEventListener('input', () => renderResults(input.value));
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', onKey);

  overlayRoot.appendChild(backdrop);
  renderResults('');
  input.focus();
}
