#!/usr/bin/env node
// Map dataset tools to logo sources for the board cells.
// Preferred: Simple Icons (brand color + slug, served from cdn.simpleicons.org).
// Fallback:  Devicon (covers brands Simple Icons removed: VS Code, Slack, Heroku...).
// Unmapped tools render as a monogram tile at runtime.
//
// Writes data/logos.json: { toolId: { slug, hex } | { devicon } }
//
// Usage:
//   curl -sL https://unpkg.com/simple-icons@latest/data/simple-icons.json -o /tmp/simple-icons.json
//   curl -sL https://raw.githubusercontent.com/devicons/devicon/master/devicon.json -o /tmp/devicon.json
//   node scripts/generate-logos.js /tmp/simple-icons.json /tmp/devicon.json
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { normalize } from '../src/lib/data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const simpleIconsPath = process.argv[2] || '/tmp/simple-icons.json';
const deviconPath = process.argv[3] || '/tmp/devicon.json';

const toolsData = JSON.parse(readFileSync(join(root, 'data', 'tools.json'), 'utf8'));
const iconsRaw = JSON.parse(readFileSync(simpleIconsPath, 'utf8'));
const icons = iconsRaw.icons || iconsRaw;
const devicon = JSON.parse(readFileSync(deviconPath, 'utf8'));
const deviconNames = new Set(devicon.map((d) => d.name));

// Hand-curated Simple Icons slugs where names diverge from titles.
const SLUG_OVERRIDES = {
  golang: 'go',
  'gnu-make': 'gnu',
  'apache-httpd': 'apache',
  'github-actions': 'githubactions',
  'github-cli': 'github',
  'github-copilot': 'githubcopilot',
  'huggingface-transformers': 'huggingface',
  'weights-and-biases': 'weightsandbiases',
  'fly-io': 'flydotio',
  'intellij-idea': 'intellijidea',
  'sublime-text': 'sublimetext',
  'apollo-graphql': 'apollographql',
  'unreal-engine': 'unrealengine',
  'claude-code': 'claude',
  'react-native': 'react',
  'cloudflare-workers': 'cloudflareworkers',
  bash: 'gnubash',
  eclipse: 'eclipseide',
  godot: 'godotengine',
  junit: 'junit5',
  sinatra: 'rubysinatra',
  nats: 'natsdotio',
  traefik: 'traefikproxy',
  cockroachdb: 'cockroachlabs',
  zed: 'zedindustries',
  mkdocs: 'materialformkdocs'
};

// Devicon fallbacks for brands Simple Icons doesn't carry.
const DEVICON_OVERRIDES = {
  vscode: 'vscode',
  slack: 'slack',
  heroku: 'heroku',
  playwright: 'playwright',
  grpc: 'grpc',
  memcached: 'memcached',
  dynamodb: 'dynamodb',
  'oracle-db': 'oracle',
  'aws-lambda': 'amazonwebservices',
  twilio: 'twilio',
  rspec: 'rspec'
};

const iconByKey = new Map();
for (const icon of icons) {
  const keys = new Set([
    normalize(icon.title),
    icon.slug,
    ...((icon.aliases && icon.aliases.aka) || []).map(normalize)
  ]);
  for (const key of keys) {
    if (key && !iconByKey.has(key)) iconByKey.set(key, icon);
  }
}

const logos = {};
const misses = [];
for (const tool of toolsData.tools) {
  let icon = null;
  if (tool.id in SLUG_OVERRIDES) {
    icon = icons.find((i) => i.slug === SLUG_OVERRIDES[tool.id]);
    if (!icon) console.warn(`override slug not found: ${tool.id} -> ${SLUG_OVERRIDES[tool.id]}`);
  } else if (!(tool.id in DEVICON_OVERRIDES)) {
    const candidates = [
      tool.id,
      tool.name,
      ...(tool.aliases || []),
      tool.name.toLowerCase().replace(/\.([a-z])/g, 'dot$1').replace(/[^a-z0-9]/g, '')
    ];
    for (const c of candidates) {
      icon = iconByKey.get(normalize(c)) || iconByKey.get(c);
      if (icon) break;
    }
  }

  if (icon) {
    logos[tool.id] = { slug: icon.slug, hex: icon.hex };
  } else if (DEVICON_OVERRIDES[tool.id] && deviconNames.has(DEVICON_OVERRIDES[tool.id])) {
    logos[tool.id] = { devicon: DEVICON_OVERRIDES[tool.id] };
  } else {
    misses.push(tool.id);
  }
}

writeFileSync(join(root, 'data', 'logos.json'), JSON.stringify(logos, null, 0) + '\n');
const simple = Object.values(logos).filter((l) => l.slug).length;
const dev = Object.values(logos).filter((l) => l.devicon).length;
console.log(`Mapped ${simple + dev}/${toolsData.tools.length} (${simple} Simple Icons, ${dev} Devicon).`);
console.log(`Monogram fallback (${misses.length}): ${misses.join(', ')}`);
