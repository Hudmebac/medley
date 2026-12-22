# AGENTS.md — Guide for AI contributors

This file tells AI coding agents how to work on **Helios: Medley**.

## Project in one paragraph

Browser game built with Vite 6, TypeScript 5 (strict), Three.js 0.170 and the Web Audio API. Plain DOM/CSS UI, no framework. All content is data-driven under `src/data/`. All art and audio is procedural and original — never add copied names, art, music or assets from other games.

## Commands

| Task | Command |
|---|---|
| Dev server (127.0.0.1:5173) | `npm run dev` |
| Typecheck | `npm run typecheck` (or `npx tsc --noEmit`) |
| Build | `npm run build` |
| Unit tests | `npm test` (or `npx vitest run`) |
| Single test file | `npx vitest run tests/breeding.test.ts` |
| Smoke test (needs preview server) | `npm run preview` then `npm run smoke` |
| Mobile badge layout check (needs preview server) | `npm run preview` then `node tools/badge-check.mjs` |
| Publish GitHub Pages | `npm run publish:pages` (or `npm run publish:pages -- --dry-run`) |
| Desktop app from source | `npm run desktop` (builds, then `electron .`) |
| Windows installer | `npm run dist` (site build + icon + NSIS setup; uploads to GitHub Releases when `GITHUB_TOKEN` or `GH_TOKEN` is set) |
| Upload existing installer | `npm run release` (uploads `release/Helios-Medley-Setup-<version>.exe` to the `v<version>` GitHub Release) |
| Hidden desktop boot check | `HELIOS_DESKTOP_SMOKE=1 npx electron .` |

On Windows use Git Bash with POSIX syntax. Start servers on `127.0.0.1` only. Put screenshots and browser profiles in the system temp folder, not in the repo.

## Architecture rules

- **Pages:** the site is multi-page (`vite.config.ts` input). `index.html` is the static Home page (links to Lore, Play Game, Download and How Tos), `download.html`, `lore.html` and `how-to.html` are static pages styled by `src/site.css`, and `play.html` is the game shell (`src/main.ts` + `src/styles.css`). Keep `play.html` as the only page that loads the game. Download buttons stay inline in the page content, never fixed in the bottom-right corner (the Netlify banner sits there). Bottom-of-screen game UI uses `var(--nav-lift)` and `var(--safe-b)`; `src/ui/badgeLift.ts` measures `#nl-badge-frame` and sets `--badge-h` (66 px CSS fallback). The live sites are Netlify (`https://heliosmedley.netlify.app/`, from `master`) and GitHub Pages (`https://hudmebac.github.io/medley/`, from `gh-pages` via `npm run publish:pages`).
- **Desktop and installer:** `desktop/main.cjs` is the Electron shell (serves `dist/` over `app://helios/`; keep `contextIsolation`, `sandbox`, no Node in the page). `desktop/build-config.cjs` holds the NSIS options and signing switch; never commit certificates, `electron-builder.env`, tokens or `release/`. The installer link in `download.html` is the GitHub Release asset URL from `installerDownloadUrl()` in `tools/publish-installer.mjs` (`https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe`); keep the asset name and the link in sync. The live site is built from GitHub, so the installer must be uploaded to the latest published release, not stored in the repo.
- `src/core/` — shared contracts only (`types.ts`, `constants.ts`, `grid.ts`, `rng.ts`, `emitter.ts`, `services.ts`). No imports from `game`, `ui`, `render` or `audio`.
- `src/data/` — pure content and pure content functions. No DOM, no Three.js, no Web Audio.
- `src/game/rules.ts` — pure rules (feeding, coins, evolution, placement). Keep it free of side effects; add unit tests here first.
- `src/game/state.ts` — save shape, migrations, encode/decode. Any new `PlayerState` field needs a default in `newPlayerState()` and a tolerant merge in `migrateSave()`.
- `src/game/game.ts` — the only orchestrator. It mutates state, calls renderer/audio, emits `state`, `toast`, `discovery` and `music:snapshot` events, and saves.
- `src/ui/` — renders HTML strings from state and dispatches `[data-act]` actions handled in `Ui.handleAction()` (`src/ui/ui.ts`). Never mutate game state directly from a sheet; call a `Game` method.
- `src/render/` — Three.js only. Must implement `WorldRendererLike` from `src/core/services.ts`.
- `src/audio/` — Web Audio only. Must implement `MusicEngineLike` from `src/core/services.ts`.

## Conventions

- Grid: 14x14, `GRID_CELL = 2`, world centre (−14..14). Cell centre `x = (gx + 0.5) * 2 − 14`. Unlock order in `cellOrder()`: central 8x8 (64 cells), then four 7x7 corner L plots of 33 cells each. Building footprint top-left is at `gridX/gridY`; rotation swaps width and height.
- A creature lives on exactly one island at a time via `IslandState.assignments[creatureUid] = { habitatUid, slot }`. Unassigned = "in collection".
- Breeding structure ids are `nest | chamber | fusion | temple | portal` (`BREED_STRUCTURES`); building def ids are `breed_nest`, `breed_chamber`, ... (`BUILDINGS[b.defId].breedStructure` links them).
- New species are discovered at hatch or market adoption through `registerDiscovery()`.
- Save key: `helios-medley-save-v1` (`SAVE_KEY`). Never rename existing ids in save data; migrate instead.
- Player-facing text: short, clear English. No pay-to-win, no mandatory ads, no punishing timers.
- UI actions: add `data-act="name"` in the HTML and a `case 'name':` in `Ui.handleAction()`. Buttons that trigger game logic should be `<button>` elements and must have a text label or `aria-label`.
- After changing state from a button handler, call `renderAll()` (or `renderPanel(true)` when only panel content changed).

## Definition of done for a change

1. `npx tsc --noEmit` passes.
2. `npx vitest run` passes (add or update tests for rules, breeding, state or audio changes).
3. `npm run build` passes.
4. For UI or gameplay flow changes: rebuild, run `npm run preview` + `npm run smoke`, and look at the new screenshots in the temp folder. For bottom-of-screen or mobile layout changes, also run `node tools/badge-check.mjs` and look at its screenshots. Report what you actually observed.
5. Update `MEMORY.md` and the relevant `docs/*.md` if behaviour, data or limits changed.

## Things not to do

- Do not add external art/audio/font assets or copy content from other games.
- Do not commit `node_modules/`, `dist/` or screenshots.
- Do not add a backend, analytics, trackers or real payments without an explicit user request.
- Do not weaken or delete failing tests to make a build pass.
