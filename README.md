# NeonSigils

A browser game where you name tech logos from their ASCII art. All 333 logos, from security tools, self-hosted apps and general tech, start as SVG files and are turned into text by a pipeline that runs at build time.

**[Play it at neonsigils.cybrsmr.xyz](https://neonsigils.cybrsmr.xyz)**

[![CI](https://github.com/atahan99/NeonSigils/actions/workflows/ci.yml/badge.svg)](https://github.com/atahan99/NeonSigils/actions/workflows/ci.yml)

| Home | Trivia | Hangman |
| --- | --- | --- |
| ![Home screen with the Daily button and the two game modes](screenshots/home.png) | ![Trivia round showing the GitHub logo as ASCII art above the answer box](screenshots/trivia.png) | ![Hangman round with the Python logo two-thirds revealed and the letter keyboard](screenshots/hangman.png) |

## How the ASCII art is made

![The Docker SVG, its 56-column ASCII art and its 28-column Expert art side by side](screenshots/pipeline.png)

The middle panel is what ships in the bundle. The right panel is what an Expert player sees: the browser shrinks the 56-column art to 28 columns and maps it onto a shorter character ramp. Both were rendered by the project's own code.

```mermaid
flowchart LR
  A["src/data/logos/*.ts<br/>entries + ordered sourceCandidates"] --> B["fetch-icons.ts<br/>first candidate that resolves"]
  B --> C["scripts/svg/*.svg<br/>+ sha256 provenance"]
  C --> D["generate-ascii.ts<br/>sharp: rasterise, normalise, map to glyphs"]
  D --> E["logos.generated.ts<br/>56 columns, committed"]
  E --> F["validate-logo-data.ts<br/>CI fails on drift"]
  E --> G["browser: renderAt()<br/>resample to the difficulty's width"]
```

1. Each logo entry lists its own ordered `sourceCandidates`, for example `theSVG` then `simpleicons`. [`scripts/fetch-icons.ts`](scripts/fetch-icons.ts) takes the first candidate that has the SVG. The two CDN sources are pinned to a commit, only a 404 moves on to the next candidate, and the sha256 of every SVG goes into a local provenance file.
2. [`scripts/lib/svgToAscii.ts`](scripts/lib/svgToAscii.ts) rasterises the SVG with [sharp](https://sharp.pixelplumbing.com/) at 56 columns and half as many rows as the aspect ratio suggests, because a monospace cell is about twice as tall as it is wide. It flattens the image onto white, converts it to greyscale and stretches the contrast, so pale or multi-coloured logos still come out as solid ink. Then it maps each pixel's darkness onto the ramp ` .:-=+*#%@`.
3. The result is written to [`src/data/logos.generated.ts`](src/data/logos.generated.ts), which is committed. Running `npm run assets` twice produces the same file.
4. In the browser, [`src/utils/asciiTransform.ts`](src/utils/asciiTransform.ts) box-resamples the art to 46, 36 or 28 columns for the harder levels and adds a glitched or cropped frame seeded by the logo id, so every player sees the same picture.

Where the 333 logos come from:

| Source | Logos | Licence |
| --- | ---: | --- |
| [Simple Icons](https://simpleicons.org) (npm package) | 252 | CC0-1.0 |
| [selfh.st/icons](https://selfh.st/icons/) | 35 | [CC-BY-4.0](https://github.com/selfhst/icons/blob/main/LICENSE), attribution required |
| Hand-drawn for this project ([`scripts/svg-manual/`](scripts/svg-manual)) | 23 | |
| [dashboard-icons](https://github.com/homarr-labs/dashboard-icons) | 18 | [Apache-2.0](https://github.com/homarr-labs/dashboard-icons/blob/main/LICENSE) |
| [theSVG](https://thesvg.org), vendored in [`scripts/svg-thesvg/`](scripts/svg-thesvg) | 5 | |

## How it plays

- **Trivia**: type the logo's name before the timer runs out. Aliases count (`k8s` is Kubernetes), and a guess one typo away is flagged as a near miss.
- **Hangman**: guess the name letter by letter. Each right letter uncovers more of the logo, each wrong one costs a life.
- **Daily**: one button on the home page starts today's Trivia run: ten logos, the same for everyone, reset at midnight UTC. The result can be shared as a row of 🟩 and 🟥.

Difficulty changes the puzzle as well as the clock. Harder levels pick less familiar logos, draw them with fewer columns and a coarser ramp, hide the word length in Hangman, and on Expert the Hangman logo slowly scrambles again while you sit idle. The "Difficulty affects" choice before each run lets you apply that to the logo choice only, the rendering only, or both; a single-axis run earns half the difficulty bonus and is labelled on the Scores page.

| | Easy | Medium | Hard | Expert |
| --- | --- | --- | --- | --- |
| ASCII width | 56 cols | 46 cols | 36 cols | 28 cols |
| Trivia timer | 30 s | 20 s | 15 s | 10 s |
| Hangman lives | 6 | 6 | 5 | 4 |
| Score multiplier | ×1.0 | ×1.2 | ×1.5 | ×2.0 |

There are also Sudden Death and Time Attack modifiers, and hints that cost part of the score.

## Design decisions

Each of these has its trade-off written up in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

- [The generated logo data is committed](docs/ARCHITECTURE.md#committed-generated-data-and-a-drift-check), and CI checks it against the logo entries.
- [Only the 56-column art ships](docs/ARCHITECTURE.md#one-56-column-frame-difficulty-derived-in-the-browser); every harder rendering is derived in the browser.
- [The logo data is a lazy JS chunk](docs/ARCHITECTURE.md#the-logo-data-as-a-lazy-chunk), so the home, Scores and Settings pages load without it.
- [The Daily ranks logos by a hash of date and id](docs/ARCHITECTURE.md#daily-selection-by-hash-rank), so adding a logo does not reshuffle a day.
- [Game logic is a pure reducer with the clock passed in](docs/ARCHITECTURE.md#a-pure-reducer-with-an-injected-clock), which makes timers testable.
- [Scores live in localStorage](docs/ARCHITECTURE.md#scores-only-in-localstorage); there is no backend.

## Testing

```bash
npm test                          # unit, component and golden tests (Vitest)
npm run validate-logos            # drift and data checks
npx playwright install chromium   # once
npm run test:e2e                  # Playwright against the production build
```

- **Unit tests** (82 in 12 files) cover scoring, hints, answer matching, Hangman rules, the seeded RNG and Daily order, the router, leaderboard storage, the ASCII resampler and the game reducer, including timeouts, Sudden Death and Time Attack.
- **Golden tests** in [`scripts/lib/svgToAscii.test.ts`](scripts/lib/svgToAscii.test.ts) snapshot the converter's output for three logos, so any change to the rasteriser shows up as a diff.
- **Drift check**: [`scripts/validate-logo-data.ts`](scripts/validate-logo-data.ts) fails if `logos.generated.ts` no longer matches the entries in `src/data/logos/` (names, aliases, hints, order), and also rejects blank art, missing hints and answers that two logos would both accept.
- **End-to-end**: 9 Playwright tests run on a desktop and a mobile viewport (18 runs) against `vite preview`. They play a Trivia run to the results and save it once, check Hangman lives, timer resets, page titles and focus, the result dialog's keyboard handling, chunk-load recovery and the header at 375 px.

CI runs all of these plus lint and a type-checked build on every push and pull request.

## Known limitations

- Scores stay in the browser that made them. Anyone can edit or clear them through dev tools, so they are not a real leaderboard.
- The Daily follows UTC on the player's device clock, so it changes at midnight UTC rather than local midnight, and a wrong clock gives a different day.
- The ASCII art has no non-visual equivalent and is hidden from screen readers. Menus, settings and the answer box work from the keyboard, but the Trivia puzzle itself cannot be played with a screen reader.

## Running it locally

```bash
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run assets` | Fetch the SVGs, regenerate the ASCII data, validate it |

Node 24 is required (see `.nvmrc`).

## Adding a logo

1. Add an entry to the category's file in [`src/data/logos/`](src/data/logos) with an `id`, `name`, `aliases`, `difficulty`, `tags`, at least two `hints`, and its ordered `sourceCandidates`.
2. If no source has the brand, draw a simple one-colour SVG in [`scripts/svg-manual/`](scripts/svg-manual) and list it as a `manual` candidate (see the [README there](scripts/svg-manual/README.md)).
3. Run `npm run assets` and commit the regenerated `src/data/logos.generated.ts`.

## Deployment

Pushes to `main` deploy through Cloudflare Workers Builds, using [`wrangler.jsonc`](wrangler.jsonc). In the Cloudflare dashboard the root directory is the repo root (not `dist`), the build command is `npm run build`, the deploy command is `npx wrangler deploy`, and `NODE_VERSION` is `24`. The Worker answers only on the custom domain; `workers_dev` and preview URLs are off.

Page views are counted with Cloudflare Web Analytics, which sets no cookies. Cloudflare adds its script at the edge, so it is not in `index.html`; `public/_headers` allows it.

Workers Builds deploys whatever lands on `main`, whether or not GitHub Actions passed. Requiring the `check` and `e2e` CI jobs before merging to `main` is recommended so a failing build never reaches the site.

## Credits

- Logo artwork: [Simple Icons](https://simpleicons.org) (CC0-1.0), [selfh.st/icons](https://selfh.st/icons/) by selfh.st ([CC-BY-4.0](https://github.com/selfhst/icons/blob/main/LICENSE), converted to ASCII), [dashboard-icons](https://github.com/homarr-labs/dashboard-icons) by homarr-labs ([Apache-2.0](https://github.com/homarr-labs/dashboard-icons/blob/main/LICENSE)) and [theSVG](https://thesvg.org).
- Fonts: [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono), both under the SIL Open Font License 1.1, self-hosted through Fontsource.

## Trademarks

NeonSigils is a fan-made quiz. Every brand name and logo belongs to its owner, and none of them endorse or sponsor this project. Logos appear only as low-resolution ASCII art for the game. The NeonSigils name and N sigil are original.

## Licence

[MIT](LICENSE) for the code. The licence does not cover the third-party logos.
