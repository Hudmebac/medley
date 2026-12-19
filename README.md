# Helios: Medley

An original 3D creature-collection, breeding, layered-music and island-building game.
Every creature has a voice. Every island has a song.

- **Version:** 0.9.0 "First Light"
- **Stack:** TypeScript (strict), Three.js 0.170, Web Audio API, Vite 6. No UI framework.
- **Content:** 10 islands, 129 creatures (114 base + 15 event), 47 buildings, 12 elements, 11 foods, 30 story quests, daily and weekly quest pools, 25 achievements, 4 seasonal events, 10-circle of simulated composers, 10 backing themes, 3 musical styles per island.
- **Sound first:** 7 tabs only. **Sounds** (gold tab) is the main screen; Market, Events, Circle and Settings sit in **More**.
- **Own harmony and alternative:** every species has its own voice, its own alternative voice and its own harmony (3rd, 4th, 5th, 6th, 7th, octave or 9th). Change either one for each character in Sounds.
- **Art and audio:** 100% procedural and original. No external asset files, no sample libraries. See [docs/ASSETS.md](docs/ASSETS.md).
- **Icons:** an original "sun-seal" SVG icon set (`src/ui/icons.ts`), drawn in code. No emoji and no icon fonts.

## Pages

The site has four pages:

| Page | File | What it is |
|---|---|---|
| Home | `index.html` | The front page. Links to Lore, Play Game and How Tos. |
| Play Game | `play.html` | The game (3D island, canvas, UI). |
| Lore | `lore.html` | The world of Helios: the Conductor, the ten islands, creatures, the Chorus and the festivals. |
| How Tos | `how-to.html` | Simple guides for starting, feeding, collecting, building, breeding, shaping the sound, quests, saving and controls. |

The three pages outside the game share `src/site.css`. `vite.config.ts` builds all four pages as a multi-page site.

## Quick start

Windows: double-click **`play.bat`**. It installs packages on the first run, builds the game, starts the local server and opens the home page in your browser at http://127.0.0.1:4173. Press **Play Game** to start. Keep the small "Helios Medley server" window open while you play; close it to stop the server. Node.js 18 or newer is needed.

Or from a terminal:

```bash
npm install
npm run dev        # home: http://127.0.0.1:5173/  game: http://127.0.0.1:5173/play.html
```

Production build and local preview:

```bash
npm run build      # tsc --noEmit && vite build  -> dist/
npm run preview    # http://127.0.0.1:4173
```

Checks:

```bash
npm run typecheck  # tsc --noEmit
npm test           # vitest run (104 unit tests)
npm run smoke      # headless-Chrome playthrough; needs `npm run preview` running
```

The smoke test needs a local Chrome or Edge. Set `CHROME_PATH` if it is not in a standard location.

## How to play

1. Press **Begin your journey** and allow sound (audio starts on your first click or tap).
2. Follow the 8-step tutorial: claim the welcome quest, feed Pipmoss, build a Cozy Breeding Nest, breed two creatures, wait for the egg, hatch it, then shape the mix in Sounds.
3. Feed creatures, harvest farms, collect coins, place decorations for appeal, upgrade buildings and expand your land. The Build panel has 5 tabs (All, Homes, Breeding, Food, Extras) with item counts, a search box (for example type `nest`) and a **💰 Can build now** filter that shows only what you can afford.
4. Breed new species. A child inherits the combined elements of both parents (up to three, which needs an Elemental Fusion Chamber). Hidden recipes and event pairings exist too.
5. **Shape the sound.** Open the gold **Sounds** tab, or press **🎚️ Mix** in the top bar. Tap a voice to turn it off or on, solo it, or use the All on / Voices only / Band only presets. Change the volume, give each character its own **sound** (33 voice styles: singers, instruments and special sounds — different characters can use different sounds on the same island), add a **harmony** (3rd, 5th or octave) to a character's line, set the island **tempo**, **beats** (swing) and **pitch** (key) in the Tempo, beats & pitch card, switch the island style, save songs and share them with song codes. You can also mute or solo a creature from its card on the island.
6. **Chorus Bonus:** each different voice type that is singing on an island with a home adds +5% coins (up to +35%). Muted voices do not count. Keep a varied, audible choir to earn more.
7. Unlock all 10 islands and discover all 129 species.

Controls: drag to orbit, scroll/pinch to zoom, right-drag, Shift-drag or two-finger drag to pan. Use the on-screen camera pad (bottom right) or the arrow keys / WASD to move the view, **+** / **−** to zoom and **Home** to reset. Click/tap to select. In the Creatures panel, **📍 Find on island** jumps the camera to that creature. While placing: click/tap to move, **Place** or tap again to build, **R** to rotate, **Esc** to cancel.

## Documentation

| File | Content |
|---|---|
| [docs/DESIGN.md](docs/DESIGN.md) | Game design, systems, economy, music rules, monetisation stance |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Code modules, data flow, save format, extension points |
| [docs/TESTING.md](docs/TESTING.md) | Test commands, results of 2026-12-18, manual checklist, gaps |
| [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | Honest list of limitations and known bugs |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Done, next, later |
| [docs/ASSETS.md](docs/ASSETS.md) | Asset inventory and originality statement |
| [AGENTS.md](AGENTS.md) | Conventions for AI contributors |
| [MEMORY.md](MEMORY.md) | Project log and decisions |

## Project layout

```
index.html    Home page (static, src/site.css)
play.html     Game shell (loads src/main.ts and src/styles.css)
lore.html     Lore page (static)
how-to.html   How Tos page (static)
src/core/     shared types, constants, RNG, grid math, event emitter, service interfaces
src/data/     all content: creatures, islands, buildings, foods, breeding, quests, events, social
src/audio/    Web Audio music engine: synth, patterns, SFX, mixer
src/render/   Three.js renderer: islands, sky, water, creatures, buildings, effects
src/game/     pure rules (rules.ts), save/load (state.ts), orchestrator (game.ts)
src/ui/       DOM UI: HUD, panels, sheets, overlays, action handlers
src/main.ts   boot and wiring
tests/        vitest unit tests
tools/        smoke.mjs headless playthrough
```

## Save data

Progress saves automatically to this browser's `localStorage` (rolling backup kept).
Use **Settings -> Save & data** to export a save code and import it on another device. Clearing browser data deletes the save unless you exported a code.

## Licence and originality

All creatures, names, islands, art, music and sound are original works created for this project. Three.js is MIT licensed (see `node_modules/three/LICENSE`).
