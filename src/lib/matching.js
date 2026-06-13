// Bipartite matching between the 9 grid cells and the tool pool.
// ">= 3 valid answers per cell" does NOT guarantee the grid is completable with
// 9 DISTINCT tools (Hall's condition can fail), so the generator runs this check.

/**
 * Hopcroft-Karp-lite: augmenting-path maximum matching.
 * @param {Array<Array<string>>} cellCandidates - for each cell, the list of valid tool ids
 * @returns {number} size of the maximum matching (9 = perfectly solvable grid)
 */
export function maxMatching(cellCandidates) {
  const toolOwner = new Map(); // tool id -> cell index currently matched to it

  function tryAssign(cell, visited) {
    for (const tool of cellCandidates[cell]) {
      if (visited.has(tool)) continue;
      visited.add(tool);
      const owner = toolOwner.get(tool);
      if (owner === undefined || tryAssign(owner, visited)) {
        toolOwner.set(tool, cell);
        return true;
      }
    }
    return false;
  }

  let matched = 0;
  for (let cell = 0; cell < cellCandidates.length; cell++) {
    if (tryAssign(cell, new Set())) matched++;
  }
  return matched;
}
