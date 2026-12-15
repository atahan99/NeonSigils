# Architecture

NeonSigils is a static single-page app (React 18, TypeScript, Vite) with no backend. The interesting part runs before the app does: a Node pipeline in `scripts/` turns SVG logos into ASCII text and writes it into a TypeScript file that the app imports.

## Data flow

```
src/data/logos/{security,selfhosting,general}.ts   hand-written entries: name, aliases, hints,
        │                                           difficulty, ordered sourceCandidates
        ▼
scripts/fetch-icons.ts        first candidate that resolves wins:
        │                     svg-thesvg/ · simple-icons (npm) · dashboard-icons and selfh.st
        │                     (jsDelivr, pinned commits) · svg-manual/
        ▼
scripts/svg/<id>.svg + scripts/.cache/provenance.json (provider, licence, sha256)   [gitignored]
        │
        ▼
scripts/generate-ascii.ts → scripts/lib/svgToAscii.ts
        │                     sharp: rasterise at 56 cols, flatten on white, greyscale,
        │                     normalise contrast, map darkness to " .:-=+*#%@"
        ▼
src/data/logos.generated.ts   [committed]  ──►  scripts/validate-logo-data.ts (CI)
        │
        ▼  (lazy chunk)
src/data/logos.ts → src/utils/gameSession.ts (pool, order) → pages
                  → src/utils/asciiTransform.ts (renderAt, asciiFrame) → <AsciiLogo>
```

`npm run assets` runs the three scripts in order. The game itself never fetches from an icon source.

## Module map

| Path | Role |
| --- | --- |
| `scripts/fetch-icons.ts` | Resolves each logo's candidates to one SVG and records provenance |
| `scripts/lib/svgToAscii.ts` | SVG to 56-column ASCII (golden-tested) |
| `scripts/generate-ascii.ts` | Writes `logos.generated.ts`; refuses to write a partial dataset |
| `scripts/validate-logo-data.ts` | Drift and integrity checks, run in CI |
| `src/data/logos/*.ts`, `logoSources.ts` | Logo entries by category, concatenated in a fixed order |
| `src/data/logos.ts` | Runtime pool selection by category and difficulty tier |
| `src/data/difficultyTuning.ts` | Timers, lives, reveal rates and caps per difficulty |
| `src/utils/asciiTransform.ts` | Resampling, ramps, glitched and cropped frames |
| `src/utils/gameSession.ts`, `src/hooks/useGameSession.ts` | Session creation and the game reducer |
| `src/utils/scoring.ts`, `hints.ts`, `normalizeAnswer.ts`, `hangman.ts` | Pure game rules |
| `src/utils/random.ts`, `daily.ts` | Seeded RNG, hash ranking, the Daily config |
| `src/router.tsx` | Hash router with run state in `history.state` |
| `src/utils/leaderboardStorage.ts`, `src/hooks/useSettings.tsx` | localStorage with validation on read |
| `src/pages/`, `src/components/` | One component per screen; shared game and layout UI |

## Decisions

### Committed generated data and a drift check

`logos.generated.ts` (about 17,000 lines) is in git, so CI, Cloudflare and new contributors build without network access to the icon CDNs, and a change to the art shows up in review as a text diff. The cost is that the file can fall out of step with the entries. `validate-logo-data.ts` fails CI when names, aliases, category, difficulty, tags, hints or order differ from `src/data/logos/`. It cannot check the art against the SVGs, because CI does not fetch them; the golden tests on the converter cover that side.

### One 56-column frame, difficulty derived in the browser

Only the Easy art ships. Medium, Hard and Expert are box-resampled from it in `renderAt()`, and the glitched and cropped frames are seeded by logo id. That keeps the bundle to one frame per logo and lets any logo appear at any difficulty. The trade-off is quality: the small sizes are resampled from text, not re-rasterised from the vector, so fine detail averages out sooner than it would from the SVG.

### The logo data as a lazy chunk

The category picker and both game pages are `React.lazy` imports, and the logo data is only reachable through them, so Vite puts it in its own chunk (about 590 kB, 118 kB gzipped). The home, Scores, Settings and About pages load without it. The cost is a short "Decrypting archive…" state on the first game page, and an error boundary that reloads once if a chunk from an old deploy is gone.

### Hand-written hash router, run state in history.state

`src/router.tsx` is about 150 lines. Hash URLs need no server rewrite rules, and the URL holds only the route and play mode. The run's config and the results summary ride in `history.state`, so refresh and Back keep them while a shared link starts clean, and a `saved` flag stops a refreshed results page from saving twice. The cost is owning what a library would give: focus moves to `<main>` on navigation, scroll handling for Back, and per-route titles, each covered by an e2e test.

### A pure reducer with an injected clock

Every time-dependent action carries `now`, and `createSession(config, now)` seeds the shuffle from it. The reducer never calls `Date.now()`, so React StrictMode can replay it safely and tests pin the clock to check timeouts, Time Attack deadlines and the Hangman idle decay. The cost is that every dispatch site has to pass the time in.

### Daily selection by hash rank

The Daily seed is `daily-YYYY-MM-DD` in UTC. `rankBySeed` gives each logo a rank from a hash of the seed and its own id, then sorts. A seeded shuffle would reorder the whole list whenever one logo was added; with ranking, the existing logos keep their relative order and a new logo can only slot in among them. The day is read from the device clock, so a player with a wrong clock gets another day's set.

### Scores only in localStorage

There are no accounts and no server, so nothing needs hosting, securing or moderating. Stored entries are validated field by field on load and malformed ones are dropped, and the Scores page can export them as JSON. The cost is that scores belong to one browser and anyone can edit them, so there is no shared leaderboard.

### Workers Builds deploys on push

Cloudflare Workers Builds watches `main` and runs `npm run build` and `npx wrangler deploy` on every push. It does not wait for GitHub Actions, so a commit that fails lint, tests or the drift check still deploys if it reaches `main`. The gate therefore has to sit before the merge: requiring the `check` and `e2e` jobs on `main` in the repository settings makes CI a hard stop. Without that rule, CI only reports.
