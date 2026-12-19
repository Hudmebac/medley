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

The project has 52 TypeScript files and about 16,000 lines (without tests and tools).

## Modules

### `src/core/`
- `types.ts` — all shared types: `CreatureDef`, `BuildingDef`, `IslandDef`, `PlayerState`, `IslandState`, `OwnedCreature`, `PlacedBuilding`, `BreedJob`, `BreedingRecipe` (`ordered?: boolean` marks exact slot-order recipes), `SettingsState` and more.
- `constants.ts` — `SAVE_KEY`, `BACKUP_KEY`, `GRID_SIZE` (12), `GRID_CELL` (2), `OFFLINE_CAP_SECONDS` (8 h), decay rates, `STAGE_*` tables, `SAVE_VERSION`.
- `grid.ts` — cell order, unlocked cells, expansion cells, footprint cells, rotated size, `isCellUnlocked`.
- `rng.ts` — `hashString`, `mulberry32`, `pickWeighted`, `clamp`, `uid`, `dayKey`, `weekKey`.
- `emitter.ts` — a small typed event emitter.
- `services.ts` — `MusicEngineLike` and `WorldRendererLike` interfaces. They keep Three.js and Web Audio out of the game logic. Tests can use fakes for both.

### `src/data/`
Pure data and pure functions. `elements.ts`, `foods.ts` (`FOODS`, `CROP_IDS`, `MEAL_IDS`, `TREAT_IDS`, plus `farmTimerText` and `farmBadgeState` for the farm and kitchen timer/ready badges), `islands.ts`, `buildings.ts` (47 buildings, `BREED_STRUCTURES`, `RARITY_ORDER`, `RARITY_WEIGHT`), `jobs.ts` (`CREATURE_JOBS`, `CREATURE_JOB_MAP`, `FARMHAND_COINS_PER_CROP`, `creatureJobId`, `jobDef`, `singsInChoir`), `creatures.ts` + `creatures/*.ts` (129 creatures with model, music, unlock, stages and skins), `harmony.ts` (`HARMONY_MODES`, labels, `isHarmonyMode`, `isHarmonySetting`, `resolveHarmony`), `breeding.ts` (34 recipes: 18 legacy/event and 16 ordered counter-songs; `getBreedEligibility` builds the raw chord pool — exact element match, folded chord prefixes, Twin Song for same species, echo fallback — picks the recipe or slot-order-hashed lead child, and weights the lead at 75% natural / 86% recipe; `BreedCandidate.source` is `elements`, `fold`, `chorus` or `recipe`, and `isLead` marks the lead child; `pickBreedOutcome`, timers, costs, bonuses), `quests.ts` (story, daily, weekly, achievements), `events.ts`, `social.ts` (Circle composers, avatars, gift kinds).

### `src/game/`
- `rules.ts` — pure rules: XP curve, titles, habitat capacity, `canLiveIn`, appeal and silo bonuses, coin rates, pending coins, mood decay, feeding, generators, farm yields, character-job helpers (`isCropFarm`, `farmhandBonusCoins`, `farmhandsOnIsland`), evolution checks, placement check (`validatePlacement`), footprint centres, upgrade cost.
- `state.ts` — `newPlayerState`, `migrateSave` (tolerant merge and cleanup of bad links), `loadPlayerState` (main save, then backup, then null), `savePlayerState` (rolling backup), `encodeSave`/`decodeSave` (UTF-8 base64), `cloneState`, `wipeSave`.
- `game.ts` — the `Game` class, the one orchestrator. Parts: lifecycle, offline and daily, tick (250 ms), audio sync, scene sync, picking, selection, islands, expansions, placement, building actions, generators and farms, breeding and hatching, creature care, evolution and assignment, character jobs (`setCreatureJob`, `farmhandsOnIsland`, `processFarmhands` called from `tick` for every discovered island and using `farmhandTend` for every Food building — crop farms and kitchens; `buildChannels`, `computeMix` and `renderCreatureList` skip Farmhands via `singsInChoir`, and `chorusRoles` ignores them), market and skins, XP, quests, achievements and events, songs, social, settings. Each public method that changes state refreshes the scene and audio as needed, saves, and emits `state`.

### `src/audio/`
`engine.ts` (`createMusicEngine`, transport, scheduler, channel mixer, overrides, previews, swing override and harmony notes), `patterns.ts` (10 backing themes and voice patterns), `synth.ts` (voice sound per archetype), `sfx.ts` (UI and game sounds). All timing uses the Web Audio clock. The engine can start without an AudioContext for tests. It resumes on a user gesture with `unlock()`.

### `src/render/`
`renderer.ts` (`createRenderer`, camera controls, raycast picking, sync loop), `world.ts` (island ground, water, sky, weather, clouds, expansions), `creatureModel.ts`, `creatureParts.ts`, `creatures.ts` (species to model, animation, reactions), `buildings.ts` + `buildingsA/B.ts` + `buildingKit.ts` (47 building builders), `farmBadge.ts` (canvas-drawn food icons and `FarmBadgeSprite` for the floating farm/kitchen timer and ready badge), `effects.ts`, `util.ts`. Uses `setAnimationLoop`, sets pixel ratio by quality, and supports `setQuality`, `setReducedMotion`, `setAmbientParticles`, `flyIn`, `showcaseCreature`, `react`, `setPlotHighlight`, `setTokenBadges` and `coinBurst`. Picks can be `creature`, `building`, `token` (the habitat coin badge), `plot` (locked land) or `ground`.

### `src/ui/`
- `uistate.ts` — short-lived UI state: `panel`, tabs, pickers, `discovery`, `offline`, `confirm`, `prompt`, `info`, `shareCode`, `exportedCode` and more.
- `icons.ts` — the original sun-seal SVG icon set: `GLYPHS` (152 glyphs on a 24x24 grid), `icon(name, cls)` returns inline SVG, `EMOJI_ALIAS` maps old emoji values to glyphs, `glyphNames()` and `hasIcon()` for tests. Data files store glyph names (`el-nature`, `food-sunberry`, `theme-jazz`...).
- `helpers.ts` — `esc` (HTML escape), number and time format, chips, bars, rarity stars, icon helpers (`buildingIcon`, `foodIcon`, `elementChip`, `creatureOrb`, `rewardChips`).
- `panel.ts` — panel frame, tabs, empty states, `PANEL_META`.
- `ui-hud.ts` — top HUD, nav bar, placement bar, selection sheet, tutorial box (`TUTORIAL_STEPS` with "done" checks).
- `sheet-creatures.ts`, `sheet-world.ts`, `sheet-quests-music.ts`, `music-panel.ts`, `sheet-social.ts` — panel bodies (creatures, detail with the Job section, journal, breed; islands, build with 5 tabs, market; quests; the Sounds panel; events, circle, settings and the More hub in `renderMorePanel`).
- Own sounds: `src/data/voices.ts` holds `VOICE_STYLES` (33 voice styles with names, icons, families and blurbs), `voiceChoicesFor(music)` (compatible choices, original voice first, then the species' `altVoice`), `alternativeVoice`, `effectiveVoice`, `creatureMusicWithVoice`, `isVoiceId`. Every `CreatureMusicSpec` has `voice`, `altVoice` and `harmony`. `OwnedCreature.harmony` is a `HarmonySetting` (`HarmonyMode | 'off'`); undefined means the species' own harmony. `buildChannels` resolves it with `resolveHarmony`. The engine (`src/audio/engine.ts`) adds the harmony note from `HARMONY_INTERVALS` (in `src/audio/patterns.ts`) and snaps it to the island scale; unpitched voices get a soft echo hit half a step later. `OwnedCreature.voiceOverride` stores the choice; `SavedSong.arrangement[].voice` keeps it in songs and share codes. `Game.setCreatureVoice(uid, voice | null)` applies it, counts a mix change and auditions it.
- Sound-first rules: `chorusRoles`, `chorusBonus` (`CHORUS_BONUS_PER_ROLE = 0.05`, `CHORUS_BONUS_MAX = 0.35`) in `src/game/rules.ts`, applied in `pendingHabitatCoins` and `islandIncomePerMinute`. `Game.applyMixPreset('all' | 'voices' | 'band')` and `Game.noteMixChange()` in `src/game/game.ts`.
- Bandstand jam: `STAGE_JAM_PERIOD_SEC`, `STAGE_JAM_DURATION_SEC`, `stageBuilding(island)` and `stageJamTiming(stage, now)` in `src/game/rules.ts`; `Game.stageJam(now)`, `Game.startStageJam(now)` and `Game.syncJam(now)` (called from `tick`) in `src/game/game.ts`. `computeMix` mutes all non-creature channels and ignores solo while a jam is live. `renderCreatureList` gives non-band creatures `jamUid`/`jamSlot`; `collision.jamSpot` and the jam branch of `renderer.anchorFor` walk them faster to spots in front of the bandstand; `Game.tick` toasts and re-anchors on jam start and end. The card branch in `ui-hud.ts` shows the jam pill and the `start-jam` action (`ui.ts`); `renderPlacementBanner` shows the `.banner.jam` banner.
- Land expansion and coin badge: `landCoinBonus(expansions)` (`LAND_COIN_BONUS_PER_EXPANSION = 0.05`, `LAND_COIN_BONUS_MAX = 0.2`) in `src/game/rules.ts` is passed as `CoinRateContext.landBonus` in `creatureCoinRatePerSec`, `pendingHabitatCoins` and `islandIncomePerMinute`. `Game.expandLand()` spends the coins, adds 60 XP, plays `unlock`, saves, then reloads the island. `Game.expansionCells()` returns the next plot; `Game.highlightExpansion()` keeps `renderer.setPlotHighlight` on the next plot cells at all times except while placing (`beginPlacement`, `beginMove`) and replays it after `reloadIsland`. `IslandWorld` (`src/render/world.ts`) draws darker wild patches and extra decor on locked cells and hides them through `refreshLand()` as cells unlock. `Game.syncTokenBadges()` (called on every tick, `refreshScene()` and after collecting) computes `pendingHabitatCoins` per habitat and calls `renderer.setTokenBadges`. `BuildingVisual` (`src/render/buildings.ts`) draws a billboard `THREE.Sprite` from a canvas (gold coin + amount), bobs it, returns it in `extraPickTargets` with `userData.pickType = 'token'`, and `renderer.handlePick` sends a `token` pick. `Game.handlePick` collects it with `collectHabitat` (coin SFX panned by habitat position, `renderer.coinBurst`, creatures react happy).
- Food timer and ready badge: `BuildingVisual.update()` reads `placed.farm.plots` for farms and kitchens, calls `farmBadgeState(plots, now)` and feeds a `FarmBadgeSprite` (`src/render/farmBadge.ts`, a canvas `THREE.Sprite` with `userData.pickType = 'building'`). The sprite redraws only when the mode, crop or label changes, so the `m:ss` countdown ticks once per second without new textures each frame. It is included in `extraPickTargets` when visible, sits above the building ready mote, and bobs/pulses in `animate()` (the ready badge is larger and pulses more). The farm card in `src/ui/ui-hud.ts` uses the same `farmBadgeState` / `farmTimerText` for its status pill and per-plot timers and ready icons.
- `ui.ts` — the `Ui` class. It mounts the DOM roots, draws the title (with the `TITLE_BG` scene and a cast built from `creaturePortrait`), HUD, panels and overlays as HTML strings, and handles all input in one place: `onClick` calls `handleAction(act, dataset)`; `onInput`, `onChange` and `onKeyDown` cover sliders, selects and keys. It skips a redraw when the HTML did not change, so buttons are not destroyed. It remembers panel scroll positions.

### Styles
`src/styles.css` — CSS variables, glass panels, animated title scene (aurora, planets, clouds, hills, floating islands, cast, notes), HUD, nav bar, sheets, overlays, toasts, tutorial, breakpoints at 900 px, 760 px and 480 px, and access modes (`html.large-text`, `html.high-contrast`, `html.reduced-motion`).

### Static pages
`index.html`, `download.html`, `lore.html` and `how-to.html` use `src/site.css` and no game JS. The Home page holds inline `<symbol>` portraits generated from `src/ui/characterArt.ts` plus CSS-only scene pieces (sky, aurora, planets, clouds, hills, floating island, trees, notes, character placements, hero and card layout).

## Desktop app and installer

- `desktop/main.cjs` — Electron main process. Registers the privileged `app` scheme, serves the built `dist/` files over `app://helios/` (`protocol.handle`, MIME map, path traversal check, no network), and opens `play.html` in one `BrowserWindow` (1440x900 max, 960x600 min, sandboxed, context isolation, no node integration). It keeps a single instance, adds a small Game / Help menu (Full Screen, About, Exit), toggles full screen with F11 / Alt+Enter / Escape, opens web links in the default browser, and refuses navigation away from the game. Saves live in Electron's `userData` (`%APPDATA%/Helios Medley`). `HELIOS_DESKTOP_SMOKE=1` hides the window, checks the game boot (`window.__helios`, title buttons, WebGL version, localStorage), prints `HELIOS_DESKTOP_SMOKE {...}` and exits.
- `desktop/build-config.cjs` — electron-builder config as a function of the environment: app id `com.heliosmedley.game`, product name `Helios Medley`, asar, x64 NSIS, maximum compression, `en-US` only, files `dist/**/*`, `desktop/**/*`, icon, no `node_modules`; NSIS `oneClick: false`, `perMachine: false`, `allowToChangeInstallationDirectory: true`, desktop + Start Menu shortcuts, `runAfterFinish: true`, keeps app data on uninstall. `readSigning(env)` detects `WIN_CSC_LINK`/`CSC_LINK` or `HELIOS_CERT_SUBJECT`; when present it sets `forceCodeSigning: true` so a signing problem fails the build, and passes an EV subject as `win.signtoolOptions.certificateSubjectName`. Time stamping uses electron-builder's default (`http://timestamp.digicert.com`).
- `electron-builder.config.cjs` — thin entry for the electron-builder CLI. `tools/dist.mjs` runs typecheck + `vite build`, draws the icon, loads optional `electron-builder.env` (ignored by Git), calls electron-builder's `build()` for `Platform.WINDOWS` x64 NSIS, copies `release/Helios-Medley-Setup-<version>.exe` to the stable local name `release/Helios-Medley-Setup.exe`, and, when `GITHUB_TOKEN` or `GH_TOKEN` is set, calls `publishInstaller()` to create or reuse the `v<version>` GitHub release and upload the asset. `release/` is ignored by Git (the installer is about 108 MB, over GitHub's 100 MB Git file limit).
- `tools/publish-installer.mjs` — GitHub Releases upload helper (REST API, `2022-11-28`, fetch only, no extra dependencies). Constants `GITHUB_REPO = 'Hudmebac/medley'` and `INSTALLER_ASSET = 'Helios-Medley-Setup.exe'`; `installerDownloadUrl()` returns `https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe`, the exact link in `download.html` (checked by `tests/desktop.test.ts`). `publishInstaller({ file, version, token, ... })` GETs `/releases/tags/v<version>`, creates the release with `make_latest: 'true'` on 404, deletes any old asset with the stable name, POSTs the file to `uploads.github.com/.../assets?name=Helios-Medley-Setup.exe`, and returns the release id and download URLs. CLI: `npm run release` (reads `electron-builder.env` too).
- `tools/env.mjs` — `loadEnvFile(root, env)`: reads `KEY=VALUE` lines from `electron-builder.env` (signing certificate path/password, `HELIOS_CERT_SUBJECT`, `GITHUB_TOKEN`); real environment variables win.
- `tools/make-icon.mjs` — pure Node PNG/ICO writer that draws the app icon (violet rounded tile, sun seal, ink eighth note, sparkles) with supersampling into `build/icon.ico` (256, 128, 64, 48, 32, 16 px PNG entries) and `build/icon.png`.
- `download.html` links to the GitHub Release asset. The live Git-based Netlify build serves the static page, and GitHub serves the ~108 MB installer, so no large binary is stored in the repository; `vite build` copies nothing from a `public/` folder (there is none).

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
