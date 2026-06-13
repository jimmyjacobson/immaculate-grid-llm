// Pure data utilities: normalization, predicate evaluation, dataset indexing.
// No DOM, no JSON imports — callers pass the parsed dataset in.

/** Normalize a tool name or query for matching: lowercase, strip diacritics and non-alphanumerics. */
export function normalize(s) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/** Evaluate a category predicate ({anyOf?, allOf?, noneOf?}) against a tool's attribute tags. */
export function matchesPredicate(predicate, attributeSet) {
  if (predicate.anyOf && !predicate.anyOf.some((t) => attributeSet.has(t))) return false;
  if (predicate.allOf && !predicate.allOf.every((t) => attributeSet.has(t))) return false;
  if (predicate.noneOf && predicate.noneOf.some((t) => attributeSet.has(t))) return false;
  return true;
}

/**
 * Build runtime indexes over the dataset.
 * Returns:
 *  - tools: array as given
 *  - toolById: Map id -> tool
 *  - lookup: Map normalized name/alias -> tool id
 *  - categoryById: Map id -> category
 *  - matchSets: Map categoryId -> Set of tool ids matching that category
 */
export function buildIndexes(toolsData, categoriesData) {
  const tools = toolsData.tools;
  const categories = categoriesData.categories;

  const toolById = new Map();
  const lookup = new Map();
  for (const tool of tools) {
    toolById.set(tool.id, tool);
    for (const name of [tool.name, ...(tool.aliases || [])]) {
      const key = normalize(name);
      if (key) lookup.set(key, tool.id);
    }
  }

  const categoryById = new Map();
  const matchSets = new Map();
  for (const cat of categories) {
    categoryById.set(cat.id, cat);
    const set = new Set();
    for (const tool of tools) {
      const attrs = new Set(tool.attributes);
      if (matchesPredicate(cat.match, attrs)) set.add(tool.id);
    }
    matchSets.set(cat.id, set);
  }

  return { tools, categories, toolById, lookup, categoryById, matchSets };
}

/** Tool ids valid for a cell = intersection of the row and column match sets. */
export function cellAnswers(indexes, rowCatId, colCatId) {
  const rowSet = indexes.matchSets.get(rowCatId);
  const colSet = indexes.matchSets.get(colCatId);
  const out = [];
  for (const id of rowSet) if (colSet.has(id)) out.push(id);
  return out;
}

/** Jaccard similarity between two categories' match sets (degeneracy check). */
export function jaccard(setA, setB) {
  let inter = 0;
  for (const x of setA) if (setB.has(x)) inter++;
  const union = setA.size + setB.size - inter;
  return union === 0 ? 1 : inter / union;
}
