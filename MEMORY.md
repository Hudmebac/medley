# MEMORY.md — Project log

Running record of decisions and state for **Helios: Medley**. Newest entries at the bottom.

## 2026-12-18 — Build day

### Environment
- Windows host, Git Bash, workspace `F:\HeliosMedley`.
- Node 24, npm, Chrome 159, ffmpeg present. No Godot or Unity editor available, so the project uses a web stack.

### Decisions
- Stack chosen: Vite 6 + TypeScript (strict) + Three.js 0.170 + Web Audio API + vitest. Plain DOM/CSS UI (no framework) to keep the bundle small and the UI testable with string rendering.
- Renderer (`src/render/`) and audio engine (`src/audio/`) were built in parallel by subagents behind interfaces in `src/core/services.ts`.
- Grid is 12x12 with 2-unit cells and world centre (−12..12); building footprints are anchored top-left; rotation swaps width/height.
- Breeding rule: offspring elements = union of parents' elements (max 3; triple needs `allowsTriple` structure), plus explicit hidden/event recipes; same species blocked unless an explicit recipe exists; structure `maxRarity` caps rarity. Parents are freed when the egg is laid.
- Egg flow: breed job in structure (`endsAt`) -> incubation (`hatchAt = endsAt + hatchDuration`) in the structure or a free nursery -> hatch. First ever breed is shortened to 10 s breed + 8 s incubate.
- Discoveries fire `discovery` events at hatch or market adoption. Discovery gives coin + gem bonus + 40 player XP.
- Monetisation is simulated only: gems are earned in game; gem-priced cosmetic skins, Star Stall, event offers. No real payments, no ads.
- "Helios Circle" social features are simulated local data in `src/data/social.ts` (listen override, ratings, gifts, leaderboard); cloud save is manual export/import codes with a documented adapter point for a real backend later.
- All art and audio are procedural/original (Three.js geometry and shaders; Web Audio oscillators/noise buffers). No external asset files.

### Milestones
- Scaffold, data set, rules, state, game orchestrator, audio engine, renderer, UI sheets, HUD, `ui.ts` actions and `main.ts` completed; `tsc` and `vite build` clean.
- First headless smoke run found and fixed:
  1. Title screen reappeared after "New Game" because `renderTitle()` ignored `titleHidden` (it re-rendered when the save appeared). Fixed with a guard in `renderTitle()`.
  2. Nav and banner HTML were rewritten on every state tick, detaching buttons during clicks. Fixed by caching `lastNavHtml` / `lastBannerHtml`.
  3. Starter XP (45) + welcome quest (25) + one feed (2) = 72 < 80 needed for level 2, so the tutorial's breeding-nest step was unreachable. Starter XP raised to 58.
  4. Repeat hatch played the hatch sound twice. Fixed.
- Smoke test final result: 24/24 checks pass, 0 console errors (headless Chrome, SwiftShader, 1440x900 and 390x844).
- Unit tests: 57 passed in 4 files (audio 17, rules 17, breeding 13, state 10).
- Docs written: README, AGENTS, MEMORY, docs/{DESIGN, ARCHITECTURE, TESTING, KNOWN_ISSUES, ROADMAP, ASSETS}. `.gitignore` added.

### Open items / next
- Audio has not been judged by ear; renderer not tested on real GPUs or mobile Safari.
- Social and cloud save are local simulations (see `docs/KNOWN_ISSUES.md`).
- See `docs/ROADMAP.md` for v1.0 plans.

## 2026-12-18 — v1.0 cycle, session 2

### Added
- `renderer.gridToScreen(gridX, gridY, height)` (optional in `WorldRendererLike`): screen point of a grid cell, so tests can click 3D objects with the real mouse.
- Settings switch handler `Ui.handleToggle` for `data-toggle` elements.
- Mobile: toasts below the top HUD on phones (`.toast-root { top: 84px }` in the 760 px block); nav bar edge fade (mask-image); active nav button scrolled into view when the dock overflows.
- `tools/smoke.mjs` phase 2: canvas picking with real mouse clicks, market buy, farm plant/harvest, placement rotate with the R key, upgrade, expand land, unlock + travel to Ember Highlands and back, settings switches, save export/import via UI, offline welcome-back modal. 47 checks in total.

### Bugs found and fixed
- **Settings switches did nothing**: the switches are `data-toggle` buttons, but `onClick` only looked for `data-act`. Added `handleToggle` for reducedMotion, showParticles, largeText, highContrast, hints.
- **`Game.collectAll()` did not pay habitat coins**: it summed coins and showed the toast, but never added them to `state.resources.coins`. One line added; the offline Collect check now proves it (53,676 -> 53,897).
- Test type errors under `tsc --noEmit` (tests are typechecked now): fixed literal types in `tests/rules.test.ts` and the `SavedSong` shape in `tests/state.test.ts`.

### Notes
- In-game habitat name is "Verdant Grove" (not "Nature Grove"); docs corrected.
- Every `data-act` in `src/ui/*.ts` has a handler in `Ui.handleAction` (checked by script).
- Results: `tsc` 0 errors; vitest 57/57; build OK (JS 997.9 kB, CSS 37.0 kB); smoke 47/47, 0 console errors.
- Screenshots reviewed: canvas-picked grove sheet, Ember Highlands, large-text settings, mobile HUD with new toast and nav fade.
- Docs updated: TESTING.md (47 checks), KNOWN_ISSUES.md, ROADMAP.md, DESIGN.md.

## 2026-12-18 — v1.0 cycle, session 3: sound-first simplification

### Decisions
- The game felt too complicated, so the focus moved to managing the sounds.
- Nav cut from 10 to 7 tabs: Island, Creatures, Breed, **Sounds** (gold), Build, Quests, More. Market, Events, Circle and Settings live in the new More hub (`renderMorePanel` in `sheet-social.ts`); its badge sums event rewards and gifts; the active state of those panels highlights More.
- Top HUD shows only Coins, Gems and total Food. The now-playing bar has a labelled Mix button.
- Build tabs cut from 11 to 5: All, Homes (habitat), Breeding (breeding + nursery), Food, Extras (all other categories).
- Chorus Bonus (`rules.ts`): +5% coins per distinct musical role among assigned, non-muted creatures on an island, cap +35%. Applied in `pendingHabitatCoins` (floor) and `islandIncomePerMinute` (rounded to 0.1).
- Mix tracking: `QuestMetric` now has `mix`; `Game.noteMixChange()` sets `flags.mix_touched` / increments `flags.mix_changes` on solo, mute and the new `Game.applyMixPreset(all|voices|band)`. New goals: story quest `q_firstmix` (Find Your Sound), daily `d_mix` (3), weekly `w_mix` (20), achievement `a_mix20` (Mix Master, 20).
- Tutorial now has 8 steps: a `mix` step after `hatch`, and the final step points to Sounds and More.
- New `src/ui/music-panel.ts` (old `renderMusicPanel` removed from `sheet-quests-music.ts`): Chorus header, presets, big voice tiles (tap to mute, S solo, audition, volume), band and ambience rows, styles, theme chips, songbook, import, levels.
- Creature card on the island: Feed, Voice on/off (mute), Solo this voice, Pet, Details. Audition moved to Details and Sounds.
- Phone fixes: top HUD one row with level badge only (no title/XP bar), now-playing bar below it with no theme/BPM text, 7 nav tabs fit at 390 px, Mix button no longer clipped.

### Results
- `tsc` 0 errors; vitest 60/60 (rules 20); build OK (JS 1,003.9 kB / 273.3 kB gzip, CSS 39.0 kB / 9.1 kB gzip); smoke 53/53, 0 console errors.
- Screenshots reviewed: Sounds panel (desktop and mobile), Band only preset, More hub, build panel tabs, island start, mobile HUD.
- Docs updated: README, DESIGN, ARCHITECTURE, TESTING, KNOWN_ISSUES, ROADMAP, MEMORY.

## 2026-12-18 — v1.0 cycle, session 4: flicker fix

### Bug
- Farm and breeding cards and panels blinked. `Ui.renderHud` / `Ui.renderPanel` replace the root `innerHTML` when the HTML changes (timers tick every second, state emits every 250 ms). The new `.sheet` / `.panel` / `.panel-backdrop` replayed `sheetIn` / `panelIn` / `fadeIn` on every redraw.

### Fix
- `src/ui/ui.ts`: when the same sheet is redrawn, keep its scroll position and add class `still`; when the same panel is redrawn, add `still` to `.panel` and `.panel-backdrop`. A new sheet or panel still animates once.
- `src/styles.css`: `.sheet.still, .panel.still, .panel-backdrop.still { animation: none; }`.

### Results
- `tsc` 0 errors; build OK; smoke 53/53, 0 console errors. A temp headless check confirmed: farm sheet and breed panel text changes about 5 times in 4 s with opacity 1 and animation `none`, while a fresh open still animates (7/7 checks). Temp check script and screenshots deleted.

## 2026-12-18 — v1.0 cycle, session 5: own sound for each character

### Added
- `src/data/voices.ts`: `VOICE_STYLES` (33 voice styles: Singers, Instruments, Special sounds; each with name, icon, blurb), `voiceChoicesFor(music)` (compatible list, original voice first: drums role -> hand/tom/kit/beatbox, percussion role -> marimba/shaker/woodblock/beatbox/electric bells/chimes/harp, other roles -> all pitched voices), `effectiveVoice`, `creatureMusicWithVoice`, `isVoiceId`, `voiceStyleName`.
- `OwnedCreature.voiceOverride?: VoiceId`; `SavedSong.arrangement[].voice?: VoiceId` (kept in songs and share codes).
- `Game.setCreatureVoice(uid, voice | null)`: validates the choice, saves it, counts a mix change, re-syncs audio and auditions the character. `buildChannels`, `auditionCreature`, `saveSong`, `importSongCode` and saved-song overrides all use the character's own voice.
- Sounds panel: each character row has a `Sound:` button that opens a grouped picker (Singers / Instruments / Special sounds), the original marked with a star, a `↩ Back to the original voice` chip when a custom sound is set, and a note that each character keeps its own sound. Tap to hear it at once.
- `UiState.voicePickerFor`, actions `voice-picker` and `set-creature-voice` (arg = voice id or `default`).
- `tests/voices.test.ts` (5 tests). Smoke: new step with 3 checks (own sound, two different sounds on one island, restore original).

### Results
- `tsc` 0 errors; vitest 65/65 (5 files); build OK (JS 1,010.5 kB / 275.4 kB gzip, CSS 39.0 kB); smoke 56/56, 0 console errors.
- Screenshots reviewed: voice picker open, Sounds panel with the Sound row, mobile Sounds panel with an own sound (Chimes) beside an original one.
- Not verified: how the new voice/timbre pairs sound by ear (headless Chrome runs with audio off).

## 2026-12-18 — v1.0 cycle, session 6: Move picks any spot on the island

### Bug
- Moving a built item felt like it only rotated. Clicks on a creature or a building were ignored in placement mode (the pick had no ground cell), clicks on locked land cancelled placement, and the preview did not follow the mouse.

### Fix
- `renderer.ts`: `handlePick` now always computes the ground cell under the cursor and sends it with creature and building picks too. New `onHover(cb)` reports the hovered ground cell while no button is held (mouse only, not touch drags).
- `services.ts`: optional `onHover?` on `WorldRendererLike`.
- `game.ts`: `handlePlacementHover` slides the preview to the hovered cell; `handlePick` in placement mode accepts any pick with a ground cell (ground, plot, creature, building) to choose the spot, and a click on the same valid cell confirms. Locked land now shows the reason instead of cancelling.
- `ui-hud.ts`: clearer banner hint for Place and Move.
- Smoke: new Move step with 3 checks using real mouse clicks (farm moved from (2,5) to (2,2) in one click because hover moved the ghost first).

### Results
- `tsc` 0 errors; vitest 65/65; build OK; smoke 59/59, 0 console errors. Screenshot reviewed: moved farm at its new spot with its card open.

## 2026-12-18 — v1.0 cycle, session 7: food counts are clear

### Finding
- Feeding already used 1 food per feed (checked live: basket 8 -> 7 -> 6). The HUD pill used a strawberry icon 🍓 for the total of all foods, so it looked like a strawberry count, and the picker count was small. The picker also closed when one food ran out.

### Changes
- HUD food pill is now a basket (🧺) button with a tooltip that says it is the total of all foods; tapping it opens Market -> Food (new action `open-food-market`).
- Feed pickers (island card and creature detail) show a header "In your basket: N food in total. Tap one to feed — each feed uses 1." and a gold "N left" badge on each food row.
- Feed buttons show the basket total ("🍽️ Feed · 🧺 8"). The picker stays open after a food runs out so the rest stay visible.
- Smoke: new check in the feed step (basket pill and list counts go down by 1 per feed).

### Results
- `tsc` 0 errors; vitest 65/65; build OK; smoke 60/60, 0 console errors. Screenshots reviewed: feed list with counts, HUD basket pill.

## 2026-12-18 — v1.0 cycle, session 8: easier camera movement

### Added
- Renderer: `panCamera(dx, dy)` (view-direction pixels), `zoomCamera(factor)`, `resetCamera()`; optional in `WorldRendererLike`.
- On-screen camera pad (`renderCamPad` in `ui-hud.ts`, `#cam-root` in the HUD): pan arrows, reset (⌂), zoom + and −. Bottom right on desktop; right edge halfway up on phones; hidden on phones while a creature card is open.
- Keyboard: arrow keys or WASD pan, + / − zoom, Home resets (only when no panel or overlay is open).
- Creatures panel detail: **📍 Find on island** (`find-creature`) closes the panel, selects the creature and moves the camera to it (`focusSelected`).
- How-to text and README controls updated.
- Smoke: new camera step with 4 checks (pad moves the view, zoom in, arrow key + Home reset, Find on island).

### Results
- `tsc` 0 errors; vitest 65/65; build OK; smoke 64/64, 0 console errors. Screenshots reviewed: camera pad on desktop and phone, Find on island card.

## 2026-12-18 — v1.0 cycle, session 9: easier Build menu + sound lab (tempo, beats, pitch, harmony)

### Added
- Build panel (`renderBuildPanel`, `sheet-world.ts`): item counts on the 5 tabs, search box (`#build-search`, `data-input="build-search"`, `s.buildSearch`; focus and cursor are restored after redraw), **💰 Can build now** filter chip (`build-afford`, `s.buildAffordOnly`), plain category names (`BUILD_CATEGORY_LABEL`), "Need X more coins" hint, friendly empty state. Search and filter reset when the panel opens.
- Sound lab: `IslandState.tempoOffset` (BPM −30..+30), `swing` (0..0.35, undefined = theme swing), `pitchShift` (semitones −6..+6). `Game.islandBpm()` / `islandRoot()` are now the single source for BPM and key (context, preview, save song, now-playing bar, Sounds header, Build album subtitle).
- `Game.setTempoOffset`, `setSwing`, `setPitchShift`, `resetSoundLab`, `setCreatureHarmony`; `noteMixChange` is public (sliders count one mix change on `change`, not per drag step).
- Engine: `IslandMusicContext.swing` override in `scheduleStep` and `runInterlude`; `ChannelSpec.harmony`; in `scheduleBucket` a pitched voice with harmony also plays `snapToScale(midi + 4|7|12)` at half velocity (skips `UNPITCHED_VOICES`).
- `OwnedCreature.harmony`, `SavedSong.arrangement[].harmony`; harmony is saved, kept in share codes, used by song overrides and `buildChannels`. `isPitchedVoice(id)` in `data/voices.ts`.
- Sounds UI (`music-panel.ts`): Tempo, beats & pitch card (3 sliders + reset, live labels in `ui.ts` onInput), Harmony select (Off / 3rd / 5th / Octave) on each pitched voice row (`data-select="harmony"`), hidden for drum voices.
- Unit tests: +3 (audio 18, voices 6, state 11 → 68). Smoke: +2 steps (Build search/filter 4 checks, Sound lab/harmony 5 checks → 73).
- Docs updated (README, DESIGN, ARCHITECTURE, TESTING, ROADMAP, KNOWN_ISSUES).

### Results
- `tsc` 0 errors; vitest 68/68 (5 files); build OK (JS 1,021.4 kB / 278.7 kB gzip, CSS 41.3 kB / 9.5 kB gzip); smoke 73/73, 0 console errors. Screenshots reviewed: build panel with search + Can build now (yellow when on), Sounds panel with sound lab and harmony pickers, mobile Sounds panel.
- Note: `button.chip:hover` beat `.chip.sel`; fixed with `button.chip.sel:hover`.
- Not verified by ear: tempo, swing, pitch and harmony sound. No commit.

## Session 10 — Original "sun-seal" icon set (v0.9.0)

### What changed
- New `src/ui/icons.ts`: 152 original SVG glyphs on a 24x24 grid, round strokes in `currentColor`, gold accent classes `.s` (gold fill), `.g` (gold stroke), `.f` (soft tint fill), `.k` (solid dot). `icon(name, cls)` returns inline `<svg class="hx ...">`; `hasIcon(name)`; `glyphNames()`; `EMOJI_ALIAS` maps old emoji to glyph names (no emoji fallback; unknown names fall back to `star`).
- Data `icon` fields now hold glyph names: elements `el-*`, foods `food-*`, voice styles, themes `theme-*`, events, gifts, `AVATARS`, `ROLE_ICONS` (game.ts), `ARCHETYPE_ICONS` / `BUILDING_ICONS` (helpers.ts).
- All UI files converted from emoji to `${icon('name')}`. Only typographic symbols remain (★ ☆ ♯ ♭ ✎ ✓).
- `emptyState`, `resChip`, `showToast` accept a glyph name or ready SVG (`startsWith('<svg')`). `tabsHtml` labels, tutorial action labels and More-panel desc/note render raw so they can carry icons.
- CSS `.hx` rules added to `src/styles.css` (nav, ph-icon, ch-ico, mini-avatar, el-dot, food-ico, island-art, hud-pill, friend-avatar, more-ico, medal-no, toast-ico, build-search-ico).
- New `tests/icons.test.ts` (5 tests). `tools/smoke.mjs` basket pill check now expects text `8`/`7` plus `.food-pill .ico svg.hx`.

### Results
- `tsc` 0 errors; vitest 73/73 (6 files); build OK (JS 1,061.7 kB / 289.1 kB gzip, CSS 42.9 kB / 9.9 kB gzip); smoke 73/73, 0 console errors.
- Screenshots reviewed: icon sheet (152 glyphs), title, HUD, Build, More, Market, Sounds, discovery overlay, mobile HUD, mobile Sounds panel, creature detail. Icons look cohesive and original.
- Not verified: real phones or other browsers; visual polish by a designer. No commit.

## Session 11 — Triple roster + own harmony and alternative (v0.9.0)

### What changed
- Roster: 43 → 129 creatures (114 base + 15 event). New files `src/data/creatures/{verdant2,ember2,frozen2,woods2,astral2,events2}.ts` (16+18+14+12+16 base, 10 event) using `mkCreature` in `helpers.ts`. New market singles per island, new pair/triple species, 4 new epic/legendary base species, 10 new event recipes in `breeding.ts` (+ hints), event `creatures` lists and island `creatureIds` updated. Achievement `a_discover_all` target 129.
- Every species has `music.altVoice` (own alternative voice, valid for its role) and `music.harmony` (own default harmony). All 43 old species patched too.
- `HarmonyMode` expanded to `third | fourth | fifth | sixth | seventh | octave | ninth`; new `HarmonySetting = HarmonyMode | 'off'`. `src/data/harmony.ts`: `HARMONY_MODES`, `HARMONY_LABELS`, `HARMONY_SHORT`, `isHarmonyMode`, `isHarmonySetting`, `resolveHarmony`. `HARMONY_INTERVALS` in `audio/patterns.ts`.
- `OwnedCreature.harmony` / `SavedSong.arrangement[].harmony` are `HarmonySetting`; undefined = species own harmony. `buildChannels` resolves with `resolveHarmony`; `setCreatureHarmony` accepts mode, 'off' or null (back to own); song import validates with `isHarmonySetting`.
- Engine: harmony uses `HARMONY_INTERVALS`; unpitched voices (drums, shaker, woodblock, beatbox, noise) get a soft echo hit half a step later. `previewCreature` takes an optional harmony. `voiceChoicesFor` sorts original first, then `altVoice`.
- UI: Sounds panel voice line has an **Alt: <name>** button (mint when active), harmony select for all creatures with `Own: <short>` default, 7 intervals and `Off`; picker marks ★ original and ◆ alternative and adds an alternative chip. Creature detail Music section shows voice, alternative and harmony chips. `ui.ts` harmony change handler accepts any setting.
- Tests: `tests/breeding.test.ts` 15 tests (129 unique ids/names, 114+15 split, real foods/decorations/islands, event recipe + event listing); `tests/voices.test.ts` 8 tests (altVoice second in choices, own harmony + alt for every species, all 7 modes used, resolveHarmony, intervals). `tests/audio.test.ts` spec helper has defaults. Smoke: +2 checks (own harmony default, Alt button) → 75.

### Results
- `tsc` 0 errors; vitest 77/77 (6 files); build OK (JS 1,150.4 kB / 305.1 kB gzip, CSS 42.9 kB / 9.9 kB gzip); smoke 75/75, 0 console errors.
- Screenshots reviewed: voice picker (Alt button, ★/◆ chips), Sound lab (Own: 3rd, Own: Octave, Alt: Synth Pad), creature detail (voice/alt/harmony chips), journal (3/129).
- Not verified: sound by ear (harmony intervals, drum echo, alternative voices, default density); real devices/browsers. No commit.

## Session 12 — Enhanced structures, plantations, buildings and characters (v0.9.0)

### What changed
- `src/render/buildings.ts`: new `enhanceBuilding(built, ctx)` runs for every building after its builder. Adds a soft contact shadow under the footprint and category props (wrapped into `built.tick` so they animate): habitat tufts/flowers/mushroom, breeding lantern posts, nursery rug and toy blocks, food crate/barrel/produce, resource crystal cluster/pebbles/motes, storage barrels/hay bale, decoration flowers/butterflies, musical floating notes, monument banner poles/braziers, elemental rune stones/motes, generic tuft/flower fallback. Skips extra props for farms.
- `src/render/buildingsA.ts`: farm rebuilt with a fence or low stone wall (gate opening at the front), stone steps for terrace, flowers + scarecrow for meadow, glass door/frame + flower pots for greenhouse, extra fruit + basket for orchard, watering can, soil furrow ridges, crop tag stake, five crop plant shapes (`sunberry` berries, `glowcorn` cob, `emberroot` root, `moonmelon` melon, `crystalpear` pears; fallback berries), ready sparkle, and plot span cut (`hw*0.82`, `hd*0.82`) so every plot stays inside the fence. Habitat flower boxes; nest inner glow + feathers; kitchen herb bundles + sill plate + steam puffs; vault gem pile; wellspring bucket on rope + lily pads; silo ladder + hay bale; portal sparks now orbit; temple lanterns + petals; fusion rune ring; chamber front steps + potted plants.
- `src/render/buildingsB.ts`: fountain lily pads + petals; statue plaque + base flowers.
- `src/render/creatureModel.ts`: soft cheek blush for every creature except crabs, placed per body plan so it sits on the face.
- `src/render/creatures.ts`: soft ground contact shadow per actor (scales and fades when the creature hops), plus a gentle idle head bob (stronger while singing).
- Temporary checks (deleted): a render test built, ticked and disposed all 47 buildings (with farm plots/crops for every recipe) and built all 129 creatures at stages 1 to 5; a headless close-up script reviewed starter creatures, the habitat and farm with crops.

### Results
- `tsc` 0 errors; vitest 77/77 (6 files); build OK (JS 1,163.99 kB / 309.11 kB gzip, CSS 42.91 kB / 9.87 kB gzip); smoke 75/75 on the second run, 0 console errors (first run had 2 failures that did not repeat; not traced).
- Screenshots reviewed: starter island, farm with crops (berries, corn, root), creature close-ups (blush, shadow), habitat with flower boxes, nest glow.
- Not verified: every building category in a full browser view (all 47 were constructed and ticked in Node without WebGL); real devices; visual taste by a designer. No commit.

## Session 13 — Land expansion rework and habitat coin badge (2026-12-18)

### What changed
- `src/render/buildings.ts`: `BuildingVisual` now has a floating coin badge (`THREE.Sprite` from a 288x128 canvas: dark pill, gold coin with sun seal, amount text that shrinks to fit). `setTokenAmount(n)` shows/hides and redraws it; `update()` bobs and pulses it; `extraPickTargets` includes it with `userData.pickType = 'token'`; `dispose()` frees the texture, material and canvas. `collectable` getter added.
- `src/render/renderer.ts`: `tokenBadges` map, `setTokenBadges(items)` (syncs all building badges, also re-applied on `syncBuildings`, cleared on `loadIsland`), `coinBurst(uid)` (14 gold particles), and `handlePick` sends a `'token'` pick when the badge sprite is hit.
- `src/core/services.ts`: `PickedThing.type` adds `'token'`; optional `setTokenBadges` and `coinBurst` on `WorldRendererLike`.
- `src/game/rules.ts`: `LAND_COIN_BONUS_PER_EXPANSION = 0.05`, `LAND_COIN_BONUS_MAX = 0.2`, `landCoinBonus(expansions)`; `CoinRateContext.landBonus` multiplies `creatureCoinRatePerSec` and is passed by `pendingHabitatCoins` and `islandIncomePerMinute`.
- `src/game/game.ts`: `syncTokenBadges()` (on every tick, in `refreshScene`, after collecting) pushes pending coins per habitat. `handlePick` collects on `'token'` with a toast. `collectHabitat` plays `coin` with stereo pan by habitat position, calls `coinBurst`, syncs badges. `collectAll` also bursts each paying habitat. `expansionCells()` returns the next plot; `highlightExpansion()` keeps gold tiles on the next plot at all times except during placement; re-applied after `reloadIsland` (and travel no longer clears it). `expandLand()` adds 60 XP, toast with +tiles and +5% coins, and removes the duplicate `flyIn`.
- `src/render/world.ts`: locked cells get a darker wild grass patch plus denser decor (rocks, pines, bushes; 72% of cells) stored in `lockedDecor` so `refreshLand()` clears them as cells unlock.
- UI: `ui-hud.ts` expansion sheet shows `+16 tiles`, `+5% island coins`, land bonus after, and hints for missing coins/level; `sheet-world.ts` Islands panel shows tiles open, land bonus, next expansion tiles + bonus; build-panel expand card shows the bonus; per-creature rate contexts in `ui-hud.ts` and `sheet-creatures.ts` pass `landBonus`.
- Tests: `tests/rules.test.ts` +3 tests (next expansion cells become buildable; land bonus +5% per expansion cap +20%; pending coins and income rise). `tools/smoke.mjs`: +6 coin badge checks (real mouse tap on the projected badge, coins paid, `playSfx('coin')` recorded with AudioContext `running`, badge hides, card Collect button), 7 expansion play checks (always-on gold tiles, 64 wild patches, real mouse click on a gold tile, sheet text, cost 600, 16 patches clear and gold moves, flowerbed on the new cell, Islands panel text), import confirmation check, import restores expansion and gold tiles. Hatchling selector in the smoke now picks any new non-starter creature (the breed outcome is random). `click()` errors name the selector. Smoke pastes the save code and clicks Import in one step to avoid a panel redraw race.

### Bugs / flakes found
- `collectAll` already paid habitat coins; the real gap was that nothing showed pending coins above habitats. Coin badge and direct tap collect added.
- `expandLand` called `flyIn()` twice (once inside `loadIsland`).
- Smoke `Third creature found a home` was flaky because it looked for hard-coded species `mosshorn`/`trufflet` while the breed outcome is random; downstream voice-check failed too. Fixed selector.
- Smoke save-import step failed 3 runs in a row with the confirmation dialog missing; isolated to timing between setting the input and clicking Import (worked in a minimal reproduction and in run 4 with an added read). Hardened by pasting and clicking in one evaluate; final run passed.

### Results
- `tsc` 0 errors; vitest 80/80 (6 files); build OK (JS 1,177.33 kB / 312.59 kB gzip, CSS 42.91 kB / 9.87 kB gzip); smoke 88/88, 0 console errors (run 4: 87/87 before the import-dialog check; final run: 88/88).
- Screenshots reviewed: island start (wild locked land, gold tiles), habitat coin badge with amount matching HUD Collect, expansion sheet, flowerbed placed on newly unlocked cell, Islands panel (96/144 tiles, +5% land bonus, next expansion).
- Not verified: sound by ear (coin SFX call and running AudioContext checked, browser muted); real devices/browsers; badge legibility on real phones. No commit.

## Session 14 — Clear upgrades and real upgrade benefits (2026-12-19)

### What changed
- `src/game/rules.ts`: new `upgradeBenefits(def, level, siloBonus)` returns `{ label, from, to }[]` for the next level (habitat: coins per resident +15% per level and resident slots when they grow; breed structure: breeding time -10% per level; nursery: incubation time -10% per level; farm/kitchen: yield per plot; generator: storage cap and production per minute; storage silo: +10% farm and kitchen yield per level). Empty at max level. `farmPlotYield` now adds +1 per level (`baseYield + (level - 1)`) so level 2 and level 4 are no longer dead upgrades.
- `src/data/breeding.ts`: `breedTimeMult(level)` and `hatchTimeMult(level)` (-10% per level above 1, max -20%); `breedDuration(..., structureLevel = 1)` and `hatchDuration(child, nurseryLevel = 1)` apply them.
- `src/game/game.ts`: `startBreed` passes the structure level; `onBreedLaid` sets nursery egg `readyAt` from the nursery level; `upgradeBuilding` shortens an in-progress breeding job or incubating egg at once and the toast repeats the gain (e.g. "Coins from each resident: +0% → +15%").
- `src/ui/ui-hud.ts`: building sheet shows an "Upgrade to level N gives:" box with before → after values, a note when habitat slots do not grow this level, and the button now reads "Upgrade to Lv N · coin cost".
- `src/ui/sheet-creatures.ts`: breed preview uses the structure level; structure cards show "-X% time" when upgraded.
- Tests: `tests/rules.test.ts` +2 tests (every upgradable building has a real change on every level and none at max level; concrete values per type) and farm yield rises on every level; `tests/breeding.test.ts` checks structure and nursery level time cuts. `tools/smoke.mjs`: +5 checks (upgrade preview box, upgrade toast and next preview, farm preview, farm upgrade level and yield, nest preview). Smoke `click()` now polls with `polling: 100` and reports DOM diagnostics on timeout: the save-import confirm click had been flaky because animation-frame polling stalled under the blurred overlay in software WebGL.

### Results
- `tsc` 0 errors; vitest 82/82 (6 files); build OK (JS 1,179.46 kB / 313.38 kB gzip, CSS 42.91 kB / 9.87 kB gzip); smoke 93/93, 0 console errors.
- Screenshots reviewed: Verdant Grove sheet with the "Upgrade to level 2 gives: Coins from each resident +0% → +15%" box, "Resident slots stay at 3. The next slot opens at level 3." and the "Upgrade to Lv 2 · 285" button; coin badge above the habitat.
- Not verified: upgrading a breeding structure or nursery while a job or egg is in progress (timer shortening) is code-review only; sound by ear; real devices. No commit.

## Session 15 — Quest order and Claimed tab (2026-12-19)

### What changed
- `src/ui/sheet-quests-music.ts`: `sortQuests()` puts claimable quests (progress >= target, not claimed) first, then in-progress quests, stable inside each group. Every tab uses it: Story, Daily, Weekly, Festival and Achievements (claimable achievements first). Claimed quests and claimed achievements no longer show in their own tabs; they move to a new **Claimed** tab at the end of the tab row, grouped by type (Story, Daily, Weekly, Festival, Achievements) with the row's Claimed chip and no Claim button. Tab label shows the count (`Claimed (1)`). Each tab shows "Claimed quests move to the Claimed tab." and an empty state when all its quests are claimed. Extracted `achievementRowHtml(a, rec)` so active and claimed achievement rows share one renderer. `refreshAchievements(now)` now runs at the top of `renderQuestsPanel` so the Claimed count is current.
- `src/ui/uistate.ts`: `questsTab` union gains `'claimed'`.
- `tools/smoke.mjs`: +5 checks in the quests step (Claimed tab exists; claimable First Steps is first in Story; after claiming it leaves Story and the tab reads `Claimed (1)`; Claimed tab shows the row with a Claimed chip and no Claim button; a finished daily quest moves to the top of Daily). The quest title is read from the game (`q_welcome` = "First Steps"), not hard-coded.
- Docs: DESIGN.md (quest order + Claimed tab), KNOWN_ISSUES.md (session 15 section, JS size 1,181 kB / 314.0 kB gzip), ROADMAP.md (session 15), TESTING.md (98/98, phase 1 = 39 checks, click helper note now says timer polling `polling: 100`, screenshots and checklist 3b).

### Results
- `tsc` 0 errors; vitest 82/82; build OK (JS 1,181.48 kB / 313.99 kB gzip, CSS 42.91 kB / 9.87 kB gzip); smoke 98/98, 0 console errors.
- Screenshots reviewed: Quests Story tab (tabs row with Claimed; First Steps first with Claim button; note "Claimed quests move to the Claimed tab.") and Claimed tab after claiming ("Claimed (1)", Story heading, First Steps row with Claimed chip, no Claim button).
- Not verified: real devices; sound (unchanged). No commit.

## Session 16 — Parent order changes breeding chances (2026-12-19)

### What changed
- `src/data/breeding.ts`: new `orderBias(aId, bId, childId)` — a stable tilt from x0.75 to x1.35 from `hashString("${aId}>${bId}>${childId}")`. `getBreedEligibility` multiplies every merged candidate's weight by it before computing probabilities. Slot A leads: A x B and B x A give the same species pool with different chances. `RECIPES` are still matched with the symmetric `pairKey`, so recipes work in both orders. A pair with one candidate stays at 100%.
- `startBreed` already hashed `structureUid|parentA|parentB|now`, so a swap also changes the roll; no change needed there.
- `src/ui/sheet-creatures.ts`: breed preview text now says "Possible offspring (chances are shown for known species). Parent A leads the song: swap A and B for different chances."
- `tests/breeding.test.ts`: +1 test (parent order changes the chances: same pool, same order repeatable, every chance in (0,1) and sums to 1, swapped order differs, and the same seed can pick a different child).
- `tools/smoke.mjs`: +1 check in the breed step. Reads the `.picker .row.between` rows as an array (all hidden species show "Mystery discovery!", so do not key by title), swaps the picks (Thumpot first, then Pipmoss), reads the rows again, checks the same 4 rows with different percentages, then puts the pair back and starts breeding. Observed: AB 27/19/32/22, BA 28/27/23/22.
- Docs: DESIGN.md (Outcome bullet), KNOWN_ISSUES.md (session 16, JS size ~1,182 kB / 314.1 kB gzip), ROADMAP.md (session 16), TESTING.md (83/83, 99/99, breeding.test 16 tests, phase 1 = 40, item 7, screenshots).

### Results
- `tsc` 0 errors; vitest 83/83; build OK (JS 1,181.66 kB / 314.08 kB gzip, CSS 42.91 kB / 9.87 kB gzip); smoke 99/99, 0 console errors.
- Screenshot reviewed: 08-breed-ready.png shows Pipmoss (Slot A) x Thumpot (Slot B), the new preview sentence, four Mystery discovery rows at 27%, 19%, 32%, 22%.
- Not verified: real devices; sound (unchanged). No commit.

## Session 17 — One egg per pair at a time (2026-12-19)

### What changed
- Rule: while an egg from the same two species is on the way (a breeding job in a structure or an egg in a nursery, in either slot order), the pair cannot start again. After the egg is hatched (the offspring is released), the pair can breed again. The note names the offspring only when the player already knows that species ("You already paired Pipmoss and Thumpot. Their egg on the way is Mosshorn. Hatch it first, then you can pair them again."); a new discovery stays hidden ("...Hatch their egg on the way first, then you can pair them again.").
- `src/core/types.ts`: `BreedJob.parentSpecies?: [string, string]` and `HatchEgg.parentSpecies?: [string, string]` (optional for old saves).
- `src/data/breeding.ts`: `pendingPairMessage(aId, bId, childId, childKnown)`.
- `src/game/game.ts`: `pendingPair(speciesA, speciesB)` scans every island for a pending job (`b.breed.outcome`, parents from `parentSpecies` or creature lookup) or nursery egg (`b.hatch`) with the same unordered species pair and returns `{ childId }`. `startBreed` checks it before the structure-busy check and before cost (toast + error sfx, no coins taken), stores `parentSpecies` on the job, and `onBreedLaid` copies it to the nursery egg.
- `src/ui/sheet-creatures.ts`: when the picked pair has a pending egg, the composer shows the warm note (egg icon) instead of the offspring list and Start button.
- `tests/breeding.test.ts`: +1 test for `pendingPairMessage` (known names the child, unknown hides it).
- `tools/smoke.mjs`: +7 checks. Breed step: pendingPair finds the child in both slot orders and null for another pair; `startBreed` with the swapped pair is refused with "already paired", no coins taken, unknown child name hidden; after hatch `pendingPair` is null. New phase 2 step "Same pair preview": builds a Hatchling Nursery, starts Pipmoss x Thumpot again (allowed), fast-forwards `endsAt` (test only) so the egg moves to the nursery, re-picks the pair in the idle nest, reads `.note-box.warm` (the blocked preview has no `.picker`), checks the note and that there is no `[data-act="breed-start"]`, and that `startBreed` with the swapped pair is refused. Also `click()` now falls back to a direct DOM click in `page.evaluate` when the timer wait times out: diagnostics showed the save-import confirm button existed (rect 120x40) but the main thread stalled >5 s under the blurred overlay in software WebGL.
- Docs: DESIGN.md (One egg per pair at a time), KNOWN_ISSUES.md (session 17, JS size ~1,183 kB / 314.5 kB gzip), ROADMAP.md (session 17), TESTING.md (84/84, 106/106, breeding.test 17 tests, phase 1 = 43, phase 2 = 63, item 7, item 52, click helper note, screenshots).

### Results
- `tsc` 0 errors; vitest 84/84; build OK (JS 1,183.02 kB / 314.49 kB gzip, CSS 42.91 kB / 9.87 kB gzip); smoke 106/106, 0 console errors.
- Screenshot reviewed: 36-breed-pair-pending.png shows the nest idle, nursery "Mystery egg · incubating 7s left", composer with Pipmoss (Slot A) and Thumpot (Slot B), the warm note "You already paired Pipmoss and Thumpot. Hatch their egg on the way first, then you can pair them again." and no Start button.
- Not verified: real devices; sound (unchanged); the known-offspring message variant was checked by unit test only (the smoke's pending child was undiscovered both times). No commit.

## Session 18 — Creature hover tag: name and level (2026-12-19)

### What changed
- `src/render/renderer.ts`: `onCreatureHover(cb)` + `setCreatureHover` + `creatureAt(cx, cy)` (raycast against `actors` hit spheres, returns the first `pickType === 'creature'` id). `onPointerMove` (no button held, pointerType !== 'touch') reports the creature under the cursor with client x/y on every move; `onPointerDown`, canvas `pointerleave`, and removal of the hovered actor in `syncCreatures` clear it. New public `creatureToScreen(uid)` projects `actor.getFocus()` (chest) to CSS pixels for tests and helpers.
- `src/core/services.ts`: `WorldRendererLike.onCreatureHover?`. `src/core/types.ts`: `GameEventMap['hover:creature']: { uid, x, y } | null`.
- `src/game/game.ts`: `begin()` wires `renderer.onCreatureHover`; `handleCreatureHover` emits `hover:creature` (null when placing, not started, or the creature is gone).
- `src/ui/ui.ts`: `#hover-tip` div in `#ui`; `showHoverTip(hit)` sets `<span class="hover-tip-name">Name</span><span class="hover-tip-lv">Lv N</span>` (name = nickname or species name via `creatureName`), clamps position to the viewport (cursor + 14, +18), hides when a panel/dialog is open or while placing; `hideHoverTip()` called from `renderPanel` when a panel is open and `renderOverlay` when a prompt/confirm is open.
- `src/styles.css`: `.hover-tip` pill (fixed, z-index 55, pointer-events none, hidden rule) and `.hover-tip-lv` gold chip.
- `tools/smoke.mjs`: +2 checks in a new phase 2 step after the habitat coin badge: real `page.mouse.move` to `creatureToScreen('c_pipmoss_start')` shows the tag with "Pipmoss" and `Lv ${level}`; moving to (12, 12) hides it. Screenshot 33b-hover-creature.png.
- Docs: DESIGN.md (On the island bullet), KNOWN_ISSUES.md (session 18, JS ~1,186 kB / 315.1 kB gzip, CSS 43.3 kB), ROADMAP.md (session 18), TESTING.md (108/108, phase 2 = 65, item 41b, build sizes, screenshots).

### Results
- `tsc` 0 errors; vitest 84/84; build OK (JS 1,185.50 kB / 315.11 kB gzip, CSS 43.33 kB / 9.94 kB gzip); smoke 108/108, 0 console errors.
- Screenshot reviewed: 33b-hover-creature.png shows the "Pipmoss  Lv 1" pill next to the cursor over the creature on the island.
- Not verified: real devices and touch (no hover on touch by design); sound (unchanged). No commit.

## Session 19 — Home page, Lore page and How Tos page (2026-12-19)

### What changed
- Site is now multi-page (`vite.config.ts` rollupOptions input: home=index.html, play=play.html, lore=lore.html, howto=how-to.html; base './').
  - `index.html` = new static Home page (body.home): logo, tagline, intro, three link cards to Play Game (`play.html`), Lore (`lore.html`), How Tos (`how-to.html`); header nav and footer on every page. Does not load game code.
  - `play.html` = old game shell (loads `/src/styles.css` and `/src/main.ts`), title "Helios: Medley — Play".
  - `lore.html` = "The Lore of Helios": Conductor, ten islands (name, subtitle, description taken from island data), creatures/voices, Chorus + Helios Circle (noted as local simulation), four festivals.
  - `how-to.html` = 11 guides with a contents bar (start, care, collect, build/upgrade, expand land, breed, shape the sound, quests/festivals, save, controls, tips).
  - `src/site.css` = shared static-page stylesheet in the game palette/fonts (fixed gradient sky with orbs, header pill nav with aria-current, cards, TOC chips, responsive, prefers-reduced-motion). No emoji.
- `tools/smoke.mjs`: `BASE`/`PAGE_URL` helpers (the script shadows global URL, so no `new URL`); starts on the home page, checks home links, opens lore.html and how-to.html in a second tab (screenshots 00b/00c) and closes it, then clicks `a[href="play.html"]` and continues on the title screen. +3 checks (108 → 111).
- `tests/site.test.ts` (new, 4 tests): home links + no main.ts; play.html loads the game; lore/how-to links, ten islands, guide anchors; no emoji in the three static pages. 84 → 88 tests, 6 → 7 files.
- `play.bat`: opens the Home page and says "Press Play Game to start." (CRLF kept).
- Docs: README (Pages table, quick start, 88 tests, layout), AGENTS.md (Pages rule), DESIGN.md (Public site pages), TESTING.md (88/88, 111/111, phase 1 = 46, site.test bullet, build sizes, screenshots), KNOWN_ISSUES.md (session 19), ROADMAP.md (session 19).

### Results
- `tsc` 0 errors; vitest 88/88 (7 files); build OK: dist has index.html, play.html, lore.html, how-to.html, assets/site-*.css 7.68 kB (gzip 2.47), play CSS 43.33 kB (9.94), JS 1,185.50 kB (315.11). All four pages served 200 on preview.
- Smoke 111/111, 0 console errors. Screenshots reviewed: 00-home.png (three link cards), 00b-lore.png (Ten Islands grid), 00c-howto.png (contents chips + sections).
- Not committed or pushed (first commit 00fe732 was pushed in the previous turn; the user did not ask to publish these changes yet). Not verified on real phones.

## Session 20 — Creatures stay outside buildings + Moonlit Stage band (2026-12-19)

### What changed
- **No clipping into buildings** (`src/render/collision.ts`, new pure module): `footprintRect`, `isBlocked`, `pushOut` (nearest free spot: axis exits, corners, far exits), `stageSpot` (STAGE_PLATFORM_Y 0.46, 4 local slots, front centre = [0, 0.85]).
  - Renderer keeps `colliders` rebuilt in `syncBuildings` (rotatedSize + blockCenter → footprint). Every frame, non-stage actors are pushed out (`pushOut` with CREATURE_PAD 0.5). Habitat anchors now sit 1.0 outside the wall (rect-edge distance) and step outward 0.6 if blocked; plaza anchors pushed out. Actors get a blocker (`setBlocker`) so wander targets avoid buildings; 'move' state times out after 5 s (slides along walls).
  - CreatureActor: public `onStage`, `stageY`; `setBlocker`, `setBandSpot(x,z,y,facing)` (teleport + small pop, holds pos, faces stage front), `clearBandSpot` (+ `leavingStage` so next setAnchor snaps home). On-stage actors skip wander, separation, leash and push-out; they groove/sit with the song like others. `getFocus`, selection ring y, group.position.y include stageY.
- **Stage band:** `deco_stage` (Moonlit Stage) gets `stage: { slots: 3 }` + tags; description updated. `PlacedBuilding.band?: string[]` (creature uids, slot order; optional, old saves fine). rules.ts: `bandSlots`, `bandMembers` (drops missing/dupes, caps at slots). Game: `addToBand`, `removeFromBand`, `bandStageOf`, private `stripFromBands` (called in startBreed for both parents, assignCreature travel to another island, unassignCreature). Band members can be from collection or any home on the island; they keep home/coins/voice. `renderCreatureList` includes band members (even unassigned) with `bandUid`/`bandSlot`; RenderCreature got those fields. migrateSave drops missing/duplicate band entries.
  - UI: stage card branch in ui-hud.ts (`Band n/3`, member rows with role label + remove, `Add a performer` picker reusing assignPickerFor, stage picker branch in renderAssignPicker, action `band-add`/`band-remove` in ui.ts); creature sheet home note "On stage at the …"; build card tag "Stage: band of 3"; how-to.html section 4 gets 2 new bullets (stage band, no clipping).
  - Renderer test helper `layoutSnapshot()` (creatures + footprints), optional in WorldRendererLike.
- Tests: new `tests/stage.test.ts` (11 tests); smoke +4 checks in phase 2 before Settings (place stage from Extras tab, picker lists free creatures, creatures join band → "Band 3/3", layout snapshot: band members on stage footprint + no other creature inside a footprint). 99 unit tests / 8 files; 115 smoke checks.
- Docs: TESTING.md, DESIGN.md (two new sections), KNOWN_ISSUES.md, ROADMAP.md (session 20), README (99 tests).

### Results
- tsc 0; vitest 99/99; build OK (play JS 1,193.60 kB, gzip 317.42); smoke 115/115, 0 console errors, EXIT=0.
- Stage checks in smoke: stage at (2,4) → center (-5,-1); band on stage at (-5,-0.15), (-3.55,-1.25), (-6.45,-1.25) (matches stageSpot); 0 clipping among others; 6 footprints. Screenshots 36c/36d reviewed: band list + 3 creatures on the platform facing front.
- Not committed/pushed at the end of session 20. Not verified on real devices.

## Session 21 — Band members walk to the stage, then commit and push (2026-12-19)

### What changed
- **Walk to the stage:** `setBandSpot` no longer teleports a band member. It stores the stage target and a path; the actor walks at 2.2 units/s (1.6 when hungry) around buildings, climbs the front steps (stage height ramps from 0 to `STAGE_PLATFORM_Y` over `STAGE_RAMP` = 1.0 unit of local depth), then sets `onStage = true` and faces the stage front. `walkingToStage` is true during the walk; `isStageTarget(x,z)` avoids restarting an unchanged walk; `clearBandSpot` resets target/path and height.
- `src/render/collision.ts`: added `findWalkPath` (Dijkstra over padded footprint corners, returns waypoints after start ending at the goal), `stageApproach` (front-centre spot outside the padded footprint), `insideRect`, `STAGE_RAMP`.
- `src/render/renderer.ts`: `AnchorTarget` now carries the stage centre, half depth and a free approach point (pushed out of other buildings); `applyAnchor` plans the path with `findWalkPath` (pad + 0.06) from the creature's current spot to the approach, then to the stage spot; slot changes while on stage walk straight across the platform. New actors that start in a band spawn at their home/plaza anchor and then walk. Push-out skips actors that are on stage or walking. `layoutSnapshot()` adds `walking`.
- `src/render/creatures.ts`: stage walk fields and logic; walkers skip wander, separation, leash and sitting while walking.
- UI/docs: `how-to.html` says band members walk from home to the stage; DESIGN, TESTING, KNOWN_ISSUES, ROADMAP, README counts updated.
- Tests: `tests/stage.test.ts` grows to 16 (approach spot at every rotation, clear walk, walk around a building, walk past a building, walk from a wall edge). Smoke stage step now has 5 checks (new: band members are walking before they are on stage; the on-stage layout check polls until the walk finishes, up to 180 s (headless software WebGL runs at about 2-3 fps and one test path is about 22 units long)). 104 unit tests / 8 files; 116 smoke checks.

### Results
- tsc 0; vitest 104/104; build OK (play JS 1,197.39 kB, gzip 318.85); smoke 116/116, 0 console errors, EXIT=0.
- Stage smoke result: 3 band members walking right after joining; they reached the stage after 144.8 s in headless software WebGL (path about 22 units around buildings); final spots matched `stageSpot` (Pipmoss -5,-0.15; Thornquill -3.55,-1.25; Thumpot -6.45,-1.25); 0 clipping among others. Screenshot 36d reviewed: the 3 band members on the platform facing front.
- Committed and pushed all session 19, 20 and 21 changes to `origin master` (user asked to publish and include walk to stage).
- Not verified on real devices; the look of the climb and the walk speed were only seen in headless Chrome screenshots/polls.
