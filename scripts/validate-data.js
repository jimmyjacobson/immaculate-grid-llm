#!/usr/bin/env node
// Dataset integrity checks. Exits 1 on any failure. Gates `npm run build`.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { normalize, buildIndexes } from '../src/lib/data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, 'data', p), 'utf8'));

const attributes = read('attributes.json');
const toolsData = read('tools.json');
const categoriesData = read('categories.json');

const errors = [];
const warn = [];

// 1. Attribute vocabulary
const validTags = new Set();
for (const [ns, def] of Object.entries(attributes.namespaces)) {
  for (const v of def.values) validTags.add(`${ns}:${v}`);
}

// 2. Tool schema + tags + popularity + collisions
const seenIds = new Set();
const seenNames = new Map(); // normalized -> tool id
for (const tool of toolsData.tools) {
  const where = `tool "${tool.id}"`;
  if (!tool.id || !tool.name || !Array.isArray(tool.attributes)) {
    errors.push(`${where}: missing id/name/attributes`);
    continue;
  }
  if (seenIds.has(tool.id)) errors.push(`${where}: duplicate id`);
  seenIds.add(tool.id);
  if (!Number.isInteger(tool.popularity) || tool.popularity < 1 || tool.popularity > 100) {
    errors.push(`${where}: popularity must be an integer 1-100 (got ${tool.popularity})`);
  }
  for (const tag of tool.attributes) {
    if (!validTags.has(tag)) errors.push(`${where}: unknown attribute tag "${tag}"`);
  }
  for (const name of [tool.name, ...(tool.aliases || [])]) {
    const key = normalize(name);
    if (!key) {
      errors.push(`${where}: name/alias "${name}" normalizes to empty string`);
      continue;
    }
    const owner = seenNames.get(key);
    if (owner && owner !== tool.id) {
      errors.push(`${where}: name/alias "${name}" collides with tool "${owner}"`);
    }
    seenNames.set(key, tool.id);
  }
}

// 3. Category predicates reference known tags
for (const cat of categoriesData.categories) {
  for (const list of ['anyOf', 'allOf', 'noneOf']) {
    for (const tag of cat.match[list] || []) {
      if (!validTags.has(tag)) errors.push(`category "${cat.id}": unknown tag "${tag}" in ${list}`);
    }
  }
}

// 4. Coverage: every category matches >= 8 tools; every tool matched by >= 2 categories
const indexes = buildIndexes(toolsData, categoriesData);
for (const cat of categoriesData.categories) {
  const n = indexes.matchSets.get(cat.id).size;
  if (n < 8) errors.push(`category "${cat.id}" matches only ${n} tools (need >= 8)`);
}
const matchCounts = new Map(toolsData.tools.map((t) => [t.id, 0]));
for (const set of indexes.matchSets.values()) {
  for (const id of set) matchCounts.set(id, matchCounts.get(id) + 1);
}
for (const [id, n] of matchCounts) {
  if (n < 2) errors.push(`tool "${id}" is matched by only ${n} categories (need >= 2)`);
}

// 5. Logo map hygiene: no orphaned ids; new tools without a logo are a warning
//    (they fall back to a monogram tile) so the build still ships.
let logos = {};
try {
  logos = read('logos.json');
} catch {
  warn.push('data/logos.json missing — run scripts/generate-logos.js (all tools will use monograms)');
}
for (const id of Object.keys(logos)) {
  if (!seenIds.has(id)) errors.push(`logos.json references unknown tool "${id}" — regenerate it`);
}
const unmapped = toolsData.tools.filter((t) => !(t.id in logos)).length;
if (unmapped) warn.push(`${unmapped} tools have no logo mapping (monogram fallback)`);

// 6. Popularity distribution sanity (keeps rarity meaningful)
const pops = toolsData.tools.map((t) => t.popularity);
const total = pops.length;
const above85 = pops.filter((p) => p > 85).length;
const below40 = pops.filter((p) => p < 40).length;
if (above85 / total > 0.15) {
  errors.push(`popularity distribution: ${above85}/${total} tools above 85 (max 15%)`);
}
if (below40 / total < 0.15) {
  errors.push(`popularity distribution: only ${below40}/${total} tools below 40 (need >= 15%)`);
}

// Report
for (const w of warn) console.warn(`WARN: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`ERROR: ${e}`);
  console.error(`\n${errors.length} error(s) in dataset.`);
  process.exit(1);
}
console.log(
  `Dataset OK: ${total} tools, ${categoriesData.categories.length} categories, ` +
    `${above85} obvious (>85), ${below40} deep cuts (<40).`
);
