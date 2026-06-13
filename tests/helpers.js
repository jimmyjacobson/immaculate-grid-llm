import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildIndexes } from '../src/lib/data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, 'data', p), 'utf8'));

export const toolsData = read('tools.json');
export const categoriesData = read('categories.json');
export const indexes = buildIndexes(toolsData, categoriesData);
