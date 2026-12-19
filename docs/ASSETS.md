# Assets

**Everything in Helios: Medley is original and generated in code. There are no external art, audio, font or model files in the repository.**

## 3D models (procedural, Three.js)

| What | Where | How |
|---|---|---|
| Creatures (129 species x 6 evolution stages) | `src/render/creatureModel.ts`, `creatureParts.ts`, `creatures.ts` | Geometry built from primitives (spheres, capsules, cones, lathes, tubes) per archetype and body plan; colours, sizes and parts come from each creature's `model` block in `src/data/creatures/`. Every creature has cheek blush, a soft contact shadow, eye shine, blink, look, mouth and limb motion, and a gentle head bob. |
| Buildings (47 types) | `src/render/buildings.ts`, `buildingsA.ts`, `buildingsB.ts`, `buildingKit.ts` | Parametric builders per category (habitat, farm, generator, musical structure, decoration, breeding structure). A shared detail pass (`enhanceBuilding` in `buildings.ts`) adds a soft contact shadow and category props with gentle motion: tufts, flowers, crate and barrel, crystal and motes, banners and braziers, floating music notes, butterflies, toy blocks, lantern posts or rune stones. Farms add a fence (or glass door, stone steps, scarecrow, fruit trees), soil ridges, a watering can, crop tags and per-crop plant shapes (berries, corn cob, root, melon, crystal pears) with a ready sparkle and a floating canvas food badge (procedural crop/meal icon with a small countdown while growing, or a larger bright ready badge). |
| Islands, sky, water, terrain decoration, clouds, waterfalls, portals | `src/render/world.ts` | Per-island palette and feature list from `src/data/islands.ts`; custom shaders for sky dome, water, aurora and waterfalls. |
| Selection rings, particles, coin pop effects, placement preview | `src/render/effects.ts`, `renderer.ts` | Simple meshes and sprites. |

## Audio (procedural, Web Audio API)

| What | Where | How |
|---|---|---|
| 33 creature voices across 10 islands | `src/audio/synth.ts`, `patterns.ts`, `engine.ts` | Oscillators, FM, filtered noise, plucked/struck envelopes, scheduled on the shared transport. |
| 10 backing themes (tropical, orchestral, electronic, jazz, rock, ambient, tribal, futuristic, classical, experimental) | `src/audio/patterns.ts` | Pattern tables + synthesised drums, bass, chords, arps. |
| 3 musical style variants per island | `src/data/islands.ts` + engine | Style changes the backing theme and BPM delta. |
| Sound effects | `src/audio/sfx.ts` | Short synthesised cues (click, place, cancel, coin, feed, pet, breed, hatch, discovery, quest, level up, error). |

There are no audio sample files. No third-party music or sound is used.

## UI

- Colours, panels, icons: CSS in `src/styles.css`; icons are Unicode emoji and inline SVG (favicon in `index.html`).
- Fonts: system font stacks only (Palatino/Georgia serif for display, Nunito/Segoe UI/Trebuchet for body where installed). No web fonts are downloaded.
- App icon: `build/icon.ico` and `build/icon.png` are drawn in code by `tools/make-icon.mjs` (violet rounded tile, sun seal, ink music note, small sparkles). No bitmap source files; run `npm run icon` to regenerate them.

## Data-driven content

- `src/data/creatures/*.ts` — 129 creature definitions (114 base across 5 island families + 15 event creatures), including skins for 5 species. Each has its own voice, alternative voice and harmony.
- `src/data/islands.ts` — 10 islands with palettes, features, habitat families, music settings and land expansions.
- `src/data/buildings.ts` — 47 building definitions and 5 breeding structures.
- `src/data/foods.ts` — 11 foods (raw crops, cooked meals, treats).
- `src/data/breeding.ts` — breeding rules + 18 explicit recipes (hidden and event pairings).
- `src/data/quests.ts` — 29 story quests, daily/weekly pools, 24 achievements.
- `src/data/events.ts` — 4 seasonal events (aurora_solstice, emberfall, bloomtide, suncrest). Aurora Solstice runs 1 Dec – 5 Jan and is active on the build date.
- `src/data/social.ts` — 10 simulated composers in the Helios Circle.

## Third-party libraries

- `three` 0.170 (MIT) — 3D rendering. Licence in `node_modules/three/LICENSE`.
- Desktop and installer: Electron 45 (MIT) runs the built game in a native Windows window; electron-builder 26 (MIT) builds the NSIS installer. Both are devDependencies. The Electron runtime is bundled into the installer; the game itself ships no `node_modules` (Vite bundles Three.js).
- Development only: Vite, TypeScript, vitest, puppeteer-core, @types/*.

## Originality statement

No creatures, names, designs, music, sounds or art from My Singing Monsters or any other game were copied or referenced. All 129 species names, island names, composer names and item names were invented for this project.
