# DevRel Immaculate Grid

A daily 3×3 puzzle for developers, inspired by baseball's [Immaculate Grid](https://www.immaculategrid.com/)
and EveryDeveloper's [research on how LLMs rank dev tools](https://everydeveloper.com/llm-rank-dev-tools).

Fill every square with a **developer tool** that satisfies both its row and column category
(e.g. *Written in Rust* × *Has a CLI* → `ripgrep`). You get 9 guesses. Each correct answer
shows its **rarity %** — the share of an LLM's attention that tool takes for the square.
Obvious picks cost up to 100%; deep cuts cost 1%. **Lower total score is better.**

## Run it

```bash
nvm use            # Node 22 (see .nvmrc)
npm install
npm run dev        # play at http://localhost:5173
```

## How it works

- **Fully static.** No backend, no API calls. The LLM (Claude) authored the dataset at build
  time: [data/tools.json](data/tools.json) (317 tools with attribute tags and a 1–100
  "LLM-obviousness" score) and [data/categories.json](data/categories.json) (34 axis categories
  as declarative predicates over those tags).
- **Deterministic daily puzzle.** The grid is derived from the calendar date via a seeded
  mulberry32 PRNG ([src/lib/gridgen.js](src/lib/gridgen.js)) — every player gets the same grid
  with zero infrastructure. Generation enforces ≥3 valid answers per cell, variety across
  category groups, non-overlapping axes, and runs a bipartite perfect-matching check
  ([src/lib/matching.js](src/lib/matching.js)) so 9 *distinct* tools can always fill the grid.
- **Rarity** = `pop^1.5 / Σ pop^1.5` across a cell's valid answers — a power law that mimics
  crowd behavior: the famous tool eats most of the share.
- **Persistence** in localStorage: today's board survives reloads; streaks and best scores accrue.
- **Logos.** Correct answers fill the square with the tool's logo (like the original's player
  photos), served from the Simple Icons / Devicon CDNs via [data/logos.json](data/logos.json);
  unmapped tools get a deterministic monogram tile. Regenerate the mapping after dataset edits
  with `scripts/generate-logos.js` (usage in its header comment).

## Scripts

| command            | what it does                                              |
| ------------------ | --------------------------------------------------------- |
| `npm run dev`      | Vite dev server                                            |
| `npm test`         | Vitest: PRNG, game logic, and a 1,100-day solvability sweep |
| `npm run validate` | dataset integrity checks (tags, collisions, coverage)      |
| `npm run build`    | validate + production build to `dist/` (~21 KB gzipped)    |

## Editing the dataset

Add tools or categories in `data/`, then run `npm run validate && npm test`. The solvability
sweep regenerates three years of daily grids against the new data, so a bad edit fails CI
before it can break a future puzzle.
