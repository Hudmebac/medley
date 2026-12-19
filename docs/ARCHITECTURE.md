# Architecture

## Overview

```
main.ts — boot: canvas, renderer, audio engine, Game, Ui, input hooks, resize, save on exit
   |
   +- render/  Three.js world   — implements WorldRendererLike
   +- audio/   Web Audio engine — implements MusicEngineLike
   +- game/    Game (the one orchestrator)
         +- rules.ts   pure calculations (no side effects)
         +- state.ts   save shape, defaults, migration, encode/decode
         +- data/*     static content and pure content functions
         +- events     'state' | 'toast' | 'discovery' | 'music:snapshot'
               |
               +- ui/  HTML strings and one click handler for [data-act] elements
```

The project has 51 TypeScript files and about 15,900 lines (without tests and tools).

## Modules

### `src/core/`
- `types.ts` — all shared types: `CreatureDef`, `BuildingDef`, `IslandDef`, `PlayerState`, `IslandState`, `OwnedCreature`, `PlacedBuilding`, `BreedJob`, `SettingsState` and more.
- `constants.ts` — `SAVE_KEY`, `BACKUP_KEY`, `GRID_SIZE` (12), `GRID_CELL` (2), `OFFLINE_CAP_SECONDS` (8 h), decay rates, `STAGE_*` tables, `SAVE_VERSION`.
- `grid.ts` — cell order, unlocked cells, expansion cells, footprint cells, rotated size, `isCellUnlocked`.
- `rng.ts` — `hashString`, `mulberry32`, `pickWeighted`, `clamp`, `uid`, `dayKey`, `weekKey`.
- `emitter.ts` — a small typed event emitter.
- `services.ts` — `MusicEngineLike` and `WorldRendererLike` interfaces. They keep Three.js and Web Audio out of the game logic. Tests can use fakes for both.

### `src/data/`
Pure data and pure functions. `elements.ts`, `foods.ts`, `islands.ts`, `buildings.ts` (47 buildings, `BREED_STRUCTURES`, `RARITY_ORDER`, `RARITY_WEIGHT`), `creatures.ts` + `creatures/*.ts` (129 creatures with model, music, unlock, stages and skins), `harmony.ts` (`HARMONY_MODES`, labels, `isHarmonyMode`, `isHarmonySetting`, `resolveHarmony`), `breeding.ts` (recipes, eligibility, outcome, timers, costs, bonuses), `quests.ts` (story, daily, weekly, achievements), `events.ts`, `social.ts` (Circle composers, avatars, gift kinds).

### `src/game/`
- `rules.ts` — pure rules: XP curve, titles, habitat capacity, `canLiveIn`, appeal and silo bonuses, coin rates, pending coins, mood decay, feeding, generators, farm yields, evolution checks, placement check (`validatePlacement`), footprint centres, upgrade cost.
- `state.ts` — `newPlayerState`, `migrateSave` (tolerant merge and cleanup of bad links), `loadPlayerState` (main save, then backup, then null), `savePlayerState` (rolling backup), `encodeSave`/`decodeSave` (UTF-8 base64), `cloneState`, `wipeSave`.
- `game.ts` — the `Game` class, the one orchestrator. Parts: lifecycle, offline and daily, tick (250 ms), audio sync, scene sync, picking, selection, islands, expansions, placement, building actions, generators and farms, breeding and hatching, creature care, evolution and assignment, market and skins, XP, quests, achievements and events, songs, social, settings. Each public method that changes state refreshes the scene and audio as needed, saves, and emits `state`.

### `src/audio/`
`engine.ts` (`createMusicEngine`, transport, scheduler, channel mixer, overrides, previews, swing override and harmony notes), `patterns.ts` (10 backing themes and voice patterns), `synth.ts` (voice sound per archetype), `sfx.ts` (UI and game sounds). All timing uses the Web Audio clock. The engine can start without an AudioContext for tests. It resumes on a user gesture with `unlock()`.

### `src/render/`
`renderer.ts` (`createRenderer`, camera controls, raycast picking, sync loop), `world.ts` (island ground, water, sky, weather, clouds, expansions), `creatureModel.ts`, `creatureParts.ts`, `creatures.ts` (species to model, animation, reactions), `buildings.ts` + `buildingsA/B.ts` + `buildingKit.ts` (47 building builders), `effects.ts`, `util.ts`. Uses `setAnimationLoop`, sets pixel ratio by quality, and supports `setQuality`, `setReducedMotion`, `setAmbientParticles`, `flyIn`, `showcaseCreature`, `react`, `setPlotHighlight`, `setTokenBadges` and `coinBurst`. Picks can be `creature`, `building`, `token` (the habitat coin badge), `plot` (locked land) or `ground`.

### `src/ui/`
- `uistate.ts` — short-lived UI state: `panel`, tabs, pickers, `discovery`, `offline`, `confirm`, `prompt`, `info`, `shareCode`, `exportedCode` and more.
- `icons.ts` — the original sun-seal SVG icon set: `GLYPHS` (152 glyphs on a 24x24 grid), `icon(name, cls)` returns inline SVG, `EMOJI_ALIAS` maps old emoji values to glyphs, `glyphNames()` and `hasIcon()` for tests. Data files store glyph names (`el-nature`, `food-sunberry`, `theme-jazz`...).
- `helpers.ts` — `esc` (HTML escape), number and time format, chips, bars, rarity stars, icon helpers (`buildingIcon`, `foodIcon`, `elementChip`, `creatureOrb`, `rewardChips`).
- `panel.ts` — panel frame, tabs, empty states, `PANEL_META`.
- `ui-hud.ts` — top HUD, nav bar, placement bar, selection sheet, tutorial box (`TUTORIAL_STEPS` with "done" checks).
- `sheet-creatures.ts`, `sheet-world.ts`, `sheet-quests-music.ts`, `music-panel.ts`, `sheet-social.ts` — panel bodies (creatures, detail, journal, breed; islands, build with 5 tabs, market; quests; the Sounds panel; events, circle, settings and the More hub in `renderMorePanel`).
- Own sounds: `src/data/voices.ts` holds `VOICE_STYLES` (33 voice styles with names, icons, families and blurbs), `voiceChoicesFor(music)` (compatible choices, original voice first, then the species' `altVoice`), `alternativeVoice`, `effectiveVoice`, `creatureMusicWithVoice`, `isVoiceId`. Every `CreatureMusicSpec` has `voice`, `altVoice` and `harmony`. `OwnedCreature.harmony` is a `HarmonySetting` (`HarmonyMode | 'off'`); undefined means the species' own harmony. `buildChannels` resolves it with `resolveHarmony`. The engine (`src/audio/engine.ts`) adds the harmony note from `HARMONY_INTERVALS` (in `src/audio/patterns.ts`) and snaps it to the island scale; unpitched voices get a soft echo hit half a step later. `OwnedCreature.voiceOverride` stores the choice; `SavedSong.arrangement[].voice` keeps it in songs and share codes. `Game.setCreatureVoice(uid, voice | null)` applies it, counts a mix change and auditions it.
- Sound-first rules: `chorusRoles`, `chorusBonus` (`CHORUS_BONUS_PER_ROLE = 0.05`, `CHORUS_BONUS_MAX = 0.35`) in `src/game/rules.ts`, applied in `pendingHabitatCoins` and `islandIncomePerMinute`. `Game.applyMixPreset('all' | 'voices' | 'band')` and `Game.noteMixChange()` in `src/game/game.ts`.
- Land expansion and coin badge: `landCoinBonus(expansions)` (`LAND_COIN_BONUS_PER_EXPANSION = 0.05`, `LAND_COIN_BONUS_MAX = 0.2`) in `src/game/rules.ts` is passed as `CoinRateContext.landBonus` in `creatureCoinRatePerSec`, `pendingHabitatCoins` and `islandIncomePerMinute`. `Game.expandLand()` spends the coins, adds 60 XP, plays `unlock`, saves, then reloads the island. `Game.expansionCells()` returns the next plot; `Game.highlightExpansion()` keeps `renderer.setPlotHighlight` on the next plot cells at all times except while placing (`beginPlacement`, `beginMove`) and replays it after `reloadIsland`. `IslandWorld` (`src/render/world.ts`) draws darker wild patches and extra decor on locked cells and hides them through `refreshLand()` as cells unlock. `Game.syncTokenBadges()` (called on every tick, `refreshScene()` and after collecting) computes `pendingHabitatCoins` per habitat and calls `renderer.setTokenBadges`. `BuildingVisual` (`src/render/buildings.ts`) draws a billboard `THREE.Sprite` from a canvas (gold coin + amount), bobs it, returns it in `extraPickTargets` with `userData.pickType = 'token'`, and `renderer.handlePick` sends a `token` pick. `Game.handlePick` collects it with `collectHabitat` (coin SFX panned by habitat position, `renderer.coinBurst`, creatures react happy).
- `ui.ts` — the `Ui` class. It mounts the DOM roots, draws the title, HUD, panels and overlays as HTML strings, and handles all input in one place: `onClick` calls `handleAction(act, dataset)`; `onInput`, `onChange` and `onKeyDown` cover sliders, selects and keys. It skips a redraw when the HTML did not change, so buttons are not destroyed. It remembers panel scroll positions.

### Styles
`src/styles.css` — CSS variables, glass panels, title screen, HUD, nav bar, sheets, overlays, toasts, tutorial, breakpoints at 900 px and 760 px, and access modes (`html.large-text`, `html.high-contrast`, `html.reduced-motion`).

## Data flow

1. The player clicks or taps an element with `data-act`. `Ui.handleAction()` calls a `Game` method.
2. `Game` changes `PlayerState`, updates audio and the renderer, saves, and emits `state`.
3. `Ui.onState()` redraws the HUD, the open panel and the tutorial. It skips this while an input, select or textarea inside `#ui` has focus, so typing and slider drags are not cut off.
4. `Game.tick()` runs every 250 ms. It moves time-based things forward (coins to collect, breeding finish, quest progress, audio snapshot), emits `state` when something visible changes, and autosaves every 15 s.

The renderer stays in sync through `Game.refreshScene()` and `reloadIsland()`. They build `RenderCreature[]` from state and call `renderer.syncCreatures`, `syncBuildings` and `loadIsland`.

## Save format

`PlayerState` is a plain JSON object in `localStorage` under `helios-medley-save-v1`. The previous save is kept under a backup key and is used when the main save cannot be read. Export codes are `base64(UTF-8 JSON)`. `decodeSave` sends the result through `migrateSave`, which:

- starts from `newPlayerState()` and merges each section,
- makes sure every island exists with `buildings` and `assignments`,
- sets `activeIsland` back to `verdant` when the saved island is not discovered,
- deletes assignments that point to missing creatures or habitats.

A future cloud save only needs to store this JSON or the export code. The hook points are `loadPlayerState` and `savePlayerState` in `state.ts`. The UI export and import already go through `Game.exportSave` and `Game.importSave`.

## Extension points

| To add... | Edit these |
|---|---|
| A creature | `src/data/creatures/<family>.ts` (model settings, `stages`, `skins`). Render and audio read it from data. |
| A building | `src/data/buildings.ts` (`BuildingDef`), a builder in `src/render/buildingKit.ts` or `buildingsA/B.ts`, and the icon map in `src/ui/helpers.ts`. |
| An island | `src/data/islands.ts` (colours, features, music, habitats, expansions, unlock). |
| A recipe | `RECIPES` and `RECIPE_HINTS` in `src/data/breeding.ts`. |
| A quest or achievement | `src/data/quests.ts` plus the event keys handled in `Game.bumpProgress`. |
| A backing theme or voice | `src/audio/patterns.ts` or `synth.ts`, plus `MusicThemeId` and `VoiceId` in `types.ts`. |
| A UI panel | A function that returns HTML, a `PanelId` in `uistate.ts`, `PANEL_META` + `panelBody`/`panelSubtitle` in `ui.ts`, and action cases in `handleAction`. |
| A save field | `types.ts`, `newPlayerState`, `migrateSave`, and tests in `tests/state.test.ts`. |

## Test seams

- `rules.ts`, `breeding.ts`, `state.ts`, `rng.ts`, `grid.ts` and `quests.ts` are pure. Vitest tests them in Node.
- `tests/audio.test.ts` tests the audio engine with fake AudioContext nodes.
- `window.__helios = { game, ui, renderer, audio }` exists for the smoke script and for debugging. It is not shown in the UI.
