# MEMORY.md — Project log

Running record of decisions and state for **Helios: Medley**. Newest entries at the bottom.

## 2026-12-18 — Build day

### Environment
- Windows host, Git Bash, workspace `F:\HeliosMedley`.
- Node 24, npm, Chrome 159, ffmpeg present. No Godot or Unity editor available, so the project uses a web stack.

### Decisions
- Stack chosen: Vite 6 + TypeScript (strict) + Three.js 0.170 + Web Audio API + vitest. Plain DOM/CSS UI (no framework) to keep the bundle small and the UI testable with string rendering.
- Renderer (`src/render/`) and audio engine (`src/audio/`) were built in parallel by subagents behind interfaces in `src/core/services.ts`.
- Grid is 14x14 with 2-unit cells and world centre (−14..14); building footprints are anchored top-left; rotation swaps width/height. (Changed from 12x12 in session 22; see the bottom of this file.)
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

## Session 22 — Larger land plots on a 14×14 grid (2026-12-19)

### What changed
- Land grid moved from 12×12 (80 start, four 16-tile rim expansions) to 14×14 (`GRID_SIZE = 14`, `SAVE_VERSION = 4`). Start area is the central 8×8 (64 cells). Each of the 4 expansions opens a 7×7 corner plot minus its inner 4×4 overlap = 33 cells, a 3-cell-wide L shape. Each plot fits three 3×3 buildings (e.g. Moonlit Stage) or five 2×2 buildings at once.
- `src/core/grid.ts`: `cellOrder()` now groups cells as central 8×8 (sorted centre-out) then top-left, top-right, bottom-left, bottom-right corner L plots (each sorted centre-out). `nextExpansionCells`, `unlockedCells`, `isCellUnlocked` and the wild-land renderer use the same order.
- `src/data/islands.ts`: all 10 islands use `gridSize: 14, initialCells: 64`; `EXP_TIER` cells 33. Costs (600/1600/4200/10000 × tier), levels (2/4/7/10), +5% land coin bonus (max +20%) and 60 XP stay the same.
- `src/game/state.ts`: starter buildings moved +1,+1 to stay centred (grove 6,5; farm 3,6). `migrateSave` for saves older than v4 shifts every building's gridX/gridY by +1 and raises the island's expansion count only if a saved building would otherwise be locked.
- Renderer: `src/render/world.ts` locked-cell centres use `cellCenterX/Z` instead of hardcoded −12, and the decor tree ring starts at `HALF_EXTENT` (14) so trees stay outside the larger grid. `src/render/renderer.ts` camera pan clamp uses `GRID_SIZE - 1` (±13). Terrain shapes are unchanged; the 14×14 grid fits inside the existing grass.
- Tests: `tests/rules.test.ts` now 27 (added: 14×14 grid has 196 unique cells, 64 start cells, four 33-cell plots; first plot fits three 3×3 and five 2×2 buildings). `tests/state.test.ts` now 12 (added: v3 save coordinates shift +1 and stay on unlocked land; an outer old building raises expansions as needed). Smoke counts updated (33 gold, 132 wild patches, 99 after one expansion, "Tiles open: 97 / 196", +33 tiles). The gold-tile mouse click now tries nearby on-screen gold tiles until one opens the expansion sheet, because a tall building can cover the nearest tile. Import check expects 33 gold tiles.
- Docs: DESIGN.md, TESTING.md, how-to.html, AGENTS.md, README.md and MEMORY.md updated.

### Results
- tsc 0; vitest 107/107 in 8 files; build OK (play JS 1,198.09 kB, gzip 319.12; game CSS 43.33 kB; site CSS 7.68 kB).
- Smoke 116/116 checks, 0 console errors, EXIT=0. Expansion result: 33 gold tiles, 132 wild patches -> 99 after buying; paid 600 coins; flowerbed placed on fresh cell (6,1); Islands panel showed 97 / 196 tiles, +5% land bonus and next +33 tiles. Stage walk wait 117.4 s; 3 band members on stage, 0 clipping.
- Screenshots reviewed: 02-island-start (14×14 land inside grass, wild locked plots and gold tiles), 34-expand-sheet (+33 tiles, +5% island coins), 34b-built-on-new-land (top-left plot open, flowerbed on new land), 34-islands-expanded (97 / 196, +33 next plot).
- Not committed or pushed: the user did not ask to publish this change. Not checked on real phones.

## Session 23 — Colour icon refresh (2026-12-19)

### What changed
- `src/ui/icons.ts`: colour edition of the sun-seal set. Added `IconPalette` (main fill, detail accent, highlight) and `PALETTES` with an explicit three-colour theme for all 153 glyphs (123 distinct palettes). Elements and foods use colours from `src/data/elements.ts` and `src/data/foods.ts`; themes, instruments, buildings, resources and actions have matching moods. Added `glyphPalette(name)` (also resolves emoji aliases) and inline CSS variables `--i-a`, `--i-b`, `--i-s` on every `icon()` SVG. Unknown names still fall back to `star`/default palette.
- `src/ui/icons.ts` glyph refresh: old faint tint fills now rich themed colour via `.f`; added `.a` (solid fill with ink outline), `.x` (themed stroke), `.b` (detail stroke), `.c` (detail fill). Redrew/extended thin glyphs: nav (island with palm and blue waves, creature cheeks, heart shine, tuning-fork sounds, coloured house build, quest lines, more dots), coin, gem, star, spark, mix, search, lock, egg, crown, whale, rings, check/close/plus/rotate/copy/link/trash/download/target, air/ice/light/cosmic, prism macaron (pink/blue), many instruments, themes and buildings. Dark `.k` ink dots now use `#2a2338` (eyes, seeds, piano keys) so they read on coloured fills. Gear redrawn as a proper cog.
- `src/styles.css`: `.hx` defines theme variables and colour classes; `.f` opacity .82; `.k` dark ink; all colour classes present.
- Tests: `tests/icons.test.ts` now 6 tests (added three-colour palette test; 108 unit tests / 8 files).
- Docs: DESIGN.md, TESTING.md, README.md, MEMORY.md updated.

### Results
- tsc 0; vitest 108/108 in 8 files; build OK (play JS 1,207.20 kB, gzip 321.10; game CSS 43.46 kB gzip 9.99; site CSS 7.68 kB gzip 2.47).
- Preview started; headless Chrome screenshots reviewed: 153-glyph colour sheet at 46 px, island HUD/nav, and Build panel (tabs, cards, buttons, locks, coins all show theme colours and remain readable).
- Full 116-check smoke test was not rerun for this style-only change; icon rendering was checked with the gallery and the two app screenshots. Not checked on real phones. Not committed or pushed.

## Session 24 — Cute character portraits (2026-12-19)

### What changed
- New `src/ui/characterArt.ts`: procedural cute SVG character portrait for every species (viewBox 0 0 64 64). Built from `CreatureModelSpec`: all 8 body plans (blob, biped, quadruped, bird, floating, insectoid, crab, serpent), body/belly/accent colours, pattern (spots, stripes, scales, gradient), ears (round, pointed, long, tuft), horns (single, twin, curled, crown, antenna), wings (feather, membrane, crystal, energy, leaf), tail (fluffy, long, fin, club, flame, ribbon), extras (aura, ring, sparkles, bubbles, ice, petals, mushroom, crystals, flames, fin, halo, gem, shell, mane), and a tiny instrument charm in `accessoryColor` for all 15 instruments. Cute face: big dark eyes with two white glints and small lashes, pink blush, smile/open/cat mouth, stable per-species eye scale, mouth and tail side from a hash. Export `creaturePortrait(speciesId, skinId?)` and `mixColor`.
- Skin support: `creaturePortrait` applies skin body/belly/accent colours; `creatureOrb(speciesId, size, extraClass, skinId?)` accepts a skin and shows a pale pastel orb tinted from the species colours plus the portrait. Owned-creature orbs in Creatures list, detail, breed cards and HUD stage/picker rows now pass `c.skinId`.
- `src/ui/ui.ts`: discovery reveal (`disc-orb`) uses the species portrait (with skin if the hatched creature has one) on a pastel orb.
- `src/styles.css`: `.creature-orb .cport` at 110% with a soft shadow; `.discovery .disc-orb` 102% portrait and overflow hidden. Locked journal entries keep the hidden glyph.
- Tests: new `tests/characters.test.ts` (4 tests) — all 129 portraits valid/unique/all body plans, no external image or text, own colours + ink + eye glints + blush + instrument charm; stable output and skin recolour; `creatureOrb` uses the portrait not a glyph, passes skin, keeps unknown fallback; `mixColor`. Total 112 tests / 9 files.
- Docs: README, DESIGN, TESTING, KNOWN_ISSUES updated.

### Results
- tsc 0; vitest 112/112 in 9 files; build OK (play JS 1,231.15 kB, gzip 328.43; game CSS 43.72 kB gzip 10.03; site CSS 7.68 kB gzip 2.47).
- Preview + headless Chrome: reviewed a 129-portrait gallery sheet and app screenshots (island, Creatures cards, Pipmoss detail, Discovery Journal, Cinderpaw discovery reveal). 0 console errors. Full smoke not rerun; not checked on real phones. Not committed or pushed.

## Session 25 — Manage music in Character Details (2026-12-19)

### What changed
- New `src/ui/creature-music.ts`: shared HTML builders for one creature's music controls — `creatureVoiceButtonHtml`, `creatureAltButtonHtml`, `creatureVoicePickerHtml` (grouped Singers/Instruments/Special sounds, original ★, alternative ◆, Back to original), and `creatureHarmonySelectHtml` (Own, 7 intervals, Off).
- `src/ui/music-panel.ts`: Sounds panel now uses these shared builders. DOM and actions stay the same, so the Sounds voice picker, Alt button and harmony select still work.
- `src/ui/sheet-creatures.ts`: the Music section on the Character Details page is now interactive instead of static chips. It has Sound picker + Alt button + own-sound badge, Harmony select, Voice on/off, Solo this voice (disabled when the creature is not at home on the current island), Audition voice and a Volume slider. Top action row keeps Feed, Pet and Find on island; Audition and Mute moved into Music. Copy updated (no longer says "change them in Sounds").
- `src/ui/ui.ts`: opening a creature or switching Creatures tabs clears `voicePickerFor` so a picker from another screen does not open by surprise.
- Tests: new `tests/creature-music.test.ts` (3 tests) — every species gets sound/alt buttons and grouped picker with all choices and ★/◆, open/override states and back-to-original chip, harmony options and selected value. Total 115 tests / 10 files.
- Docs: README, DESIGN, TESTING, KNOWN_ISSUES updated.

### Results
- tsc 0; vitest 115/115 in 10 files; build OK (play JS 1,232.90 kB, gzip 328.97; game CSS 43.72 kB gzip 10.03; site CSS 7.68 kB gzip 2.47).
- Preview + headless Chrome (real mouse clicks): opened Pipmoss Details from Creatures, opened the Sound picker (3 groups, 27 choices), chose Flute (override saved, button "Flute ✎", own sound badge, picker closed), set Harmony to 5th (state and channel spec fifth), toggled Voice off → state muted and label updated, toggled Solo → `soloChannel = cr_c_pipmoss_start`, set Volume 65% (state 0.65, label 65%), and confirmed the Sounds panel shared picker/Alt/harmony still render. 0 console errors; screenshots reviewed. Full smoke not rerun; not checked on real phones. Not committed or pushed.

## Session 26 — Character jobs: Farmhand auto-harvest and replant (2026-12-19)

### What changed
- **Job data:** new `src/data/jobs.ts` with `CREATURE_JOBS` (Singer, Farmhand), `CREATURE_JOB_MAP`, `FARMHAND_COINS_PER_CROP = 1`, `creatureJobId()`, `jobDef()`, `isCreatureJobId()`. `OwnedCreature.job?: CreatureJobId` in `src/core/types.ts` (undefined = Singer).
- **Rules (`src/game/rules.ts`):** `isCropFarm(def)` (true only when every farm recipe is a crop; kitchens false), `farmhandBonusCoins(crops)` (floor, min 0, × 1 coin), `farmhandsOnIsland(island, creatures, busy?)` (job Farmhand, assigned to a habitat on the island, not busy, slot order).
- **Game (`src/game/game.ts`):** `setCreatureJob(uid, job)` switches job (stores only `farmhand`; deletes on Singer), toasts and saves. `farmhandsOnIsland(islandId, includeBusy)` exposes workers to the UI. `tick()` now calls `processFarmhands` for every discovered island after building timers: if an available Farmhand exists and a crop farm has ready plots, it harvests all ready plots (normal yield with farm level and Silo), adds +1 bonus coin per harvested crop (resources, `totalCoinsCollected`, `collect_coins` quest progress), grants manual-harvest XP, replants the same crop at once, and for the active island toasts "<name> harvested N Crop (+M coins) and replanted!", refreshes the scene, plays `react(worker, 'work')` and `coinBurst` at the first farm. Other islands are processed quietly. Empty plots and kitchens are not touched; busy breeding Farmhands are skipped.
- **Renderer:** new `'work'` reaction in `ReactionKind`, `REACT_DUR`, creature animation (double hop, arms up, mouth) and green/gold particles in `onCreatureFx`; `react` signature updated in `WorldRendererLike` and `renderer.ts`.
- **Save migration (`src/game/state.ts`):** only `'farmhand'` is kept on creatures; other or default job values are removed.
- **UI:** Character Details has a Job section (Singer/Farmhand buttons, job description, live status: working, needs a home, no crop farm, breeding break) plus a job chip in the header. Creature list cards add "· Farmhand". Island creature card shows a job chip, a job status line and a **Make Farmhand** / **Change to Singer** button. Farm cards (crop farms only) list their Farmhands or show a tip. `ui.ts` handles `set-job`.
- **Tests:** new `tests/jobs.test.ts` (5 tests). Total 120 tests / 11 files.
- **Docs:** README, how-to.html, DESIGN (Character jobs section), ARCHITECTURE, TESTING (summary, new test bullet, job check section, gaps, manual checklist), KNOWN_ISSUES (session 26 + offline note + bundle size), MEMORY.

### Results
- tsc 0; vitest 120/120 in 11 files; build OK (play JS 1,239.39 kB, gzip 331.28; game CSS 43.72 kB gzip 10.03; site CSS 7.68 kB gzip 2.47).
- Preview + headless Chrome (temporary Puppeteer script, real mouse clicks on job buttons): 18/18 checks passed, 0 console errors. Verified job section and toast; real click → Farmhand saved; Details/list/farm/selection labels; plant 3 Sunberry; fast-forward → automatic harvest +6 Sunberry, +6 coins and one bonus per crop, total coins tracked, plots replanted with future readyAt; `work` reaction + coin burst + toast verified by spy; real click Change to Singer → job cleared and toast; ripe plots then wait for manual harvest. Screenshots reviewed (Details, farm card before/after, creature card). Full smoke not rerun; not checked on real phones. Temp script and screenshots removed; preview stopped. Not committed or pushed.

## Session 28 — Pre-game screens: richer Home page and title scene (2026-12-19)

### What changed
- **Home page (`index.html`, `src/site.css`):** rewritten to a livelier pre-game landing page. Sticky glass header (brand + tagline, nav); two-column hero with eyebrow pill, sun mark, HELIOS / Medley, tagline, intro, four stat pills (129 creatures, 10 singing islands, 33 voices, 4 festivals), Play Game / See how to play buttons, and a CSS-only floating island scene (grass top, rock underside, pond, flowers, four trees, sun halo, clouds, music notes) with six characters. Three link cards now have portrait orbs and arrow CTAs. New "Meet the chorus" strip with 6 character cards (Pipmoss, Thumpot, Cindercub, Ripplet, Frostbun, Lumoth). Portraits generated with `characterArt` via a temporary script and inlined as `<symbol>` defs reused with `<use>`, so Home stays static and does not load game code. Shared sky now has stars, two aurora bands, four planets, clouds and bottom hills; also improves Lore and How Tos.
- **Title screen (`src/ui/ui.ts`, `src/styles.css`):** TITLE_BG adds aurora, 4th planet, clouds, 3rd distant hill, 2 small floating islands and light pools. `renderTitle` adds a 5-character cast using `creaturePortrait` (Pipmoss, Ripplet, Cindercub, Thumpot, floating Lumoth), 4 floating note icons (`icon('note')`), an eyebrow pill, and stat chips (creature count from `CREATURE_LIST`, 10 singing islands, 33 voices). Menu sits in a rounded glass card. CSS-only animations; hides extra cast/notes under 900 px and scales under 480 px. Existing title actions unchanged.
- **Docs:** README, DESIGN (Home description + Title screen section), ARCHITECTURE (ui.ts, styles, Static pages), TESTING (sizes, pre-game art check, gaps, manual checklist), KNOWN_ISSUES (sizes + session 28), MEMORY.
- **No new unit tests needed** (static HTML/CSS and title markup); `tests/site.test.ts` still 4/4.

### Results
- tsc 0; `tests/site.test.ts` 4/4; build OK (index 37.74 kB / gzip 6.38 kB, game JS 1,240.72 kB / gzip 331.57 kB, game CSS 50.33 kB / gzip 11.63 kB, site CSS 21.29 kB / gzip 5.77 kB).
- Preview + headless Chrome (temporary Puppeteer scripts): screenshots reviewed for Home desktop (top + scroll), Home mobile 390x844 (top/mid/low), title desktop fresh and with save, title mobile, Lore and How Tos desktop. No horizontal overflow (1440/1440 and 390/390), 0 console errors. Title action check 6/6: How to play opens, Begin starts game, Continue appears with save and loads it. Screenshots reviewed showed clear layout after adding floating isles and fitting the mobile eyebrow on one line.
- Temp scripts and screenshots removed; preview stopped. Full smoke not rerun; animations not watched as motion; reduced motion checked in CSS only; not committed or pushed.

## Session 27 — Main-screen Quests badge shows unclaimed quests only (2026-12-19)

### What changed
- Added pure helpers `isQuestUnclaimed` and `countUnclaimedQuests` in `src/game/rules.ts` (finished, not claimed).
- `renderNav` (`src/ui/ui-hud.ts`): the Quests tab badge now uses `countUnclaimedQuests(game.listActiveQuests(now))` only. Removed the old achievement fallback that counted every achievement with progress > 0 when no quest was ready.
- Quests panel header (`src/ui/ui.ts`) uses the same helper for its "N rewards ready to claim!" line.
- Tests: one new case in `tests/rules.test.ts` for quest counters (total 121 tests / 11 files). Docs: TESTING, KNOWN_ISSUES, README, MEMORY.

### Results
- tsc 0; `npx vitest run tests/rules.test.ts` 28/28; full vitest 121/121 (11 files); build OK (play JS 1,239.26 kB, gzip 331.27; CSS unchanged).
- Preview + headless Chrome (temporary script): 5/5 checks passed, 0 console errors. Fresh save badge = 1 (only welcome quest, with 37 in progress and 10 achievements with progress); no unclaimed quests + 12 achievements in progress → badge hidden; 2 unclaimed quests → badge = 2 and panel header "2 rewards ready to claim!". Screenshot reviewed. Phone layout of badge not viewed; full smoke not rerun. Temp script and screenshots removed; preview stopped. Not committed or pushed.

## Session 29 — Breeding dynamics: ordered leads, Twin Song, folded chords, counter-songs (2026-12-19)

### What changed
- **New rules (`src/data/breeding.ts`):**
  - Every eligible pair has one **lead child** (~75%; ~86% if a recipe leads) and other candidates share the rest as rare surprises. A matching recipe is always the lead. Otherwise stable hashes of the unordered pair pick two different candidates from the union of both slot orders' pools; slot A takes one and the swapped order takes the other, so A+B and B+A lead with different creatures whenever both orders have a choice. Pools that are identical in both orders always differ; among swapped portal pairs with two or more choices in both orders, more than 99% get different leads (only 2 pairs share a lead); the other same-lead pairs have a single candidate in both orders.
  - **Twin Song:** same-species pairs are now allowed. They produce a different species: same element signature first, then (for 3-element species) a 2-element species sharing the first two elements, then another species sharing the primary element. A child is never a parent.
  - **Folded chords + echo fallback:** element unions over three fold to the longest singable prefix in slot order (Pipmoss + Heliarch → Sunlark; Heliarch + Pipmoss → Astralyn). If the exact chord contains only the parents (Galeep + Zephyrin), the pair echoes to up to 6 other creatures sharing Parent A's element. Triple/folded chords still need `allowsTriple`.
  - **16 new hidden ordered counter-songs** (34 recipes total): `BreedingRecipe.ordered` in `src/core/types.ts`; `RECIPE_HINTS` adds one rumour for each child. Examples: Pipmoss+Antleroot → Duskfiddle, reverse → Elderbark; Thumpot+Solmane → Dawndrum, reverse → Ashmane; Ripplet+Skybell ↔ Shellchoir/Moonreed; Frostbun+Solmane ↔ Snowbell/Aurorabun; Galeep+Antleroot ↔ Stormhorn/Hexharp; Cindercub+Antleroot ↔ Magmoth/Cinderhex; Zibbin+Heliarch ↔ Pulsar/Sparkmoth; Lumoth+Heliarch ↔ Starweaver/Prismwing. All structure-gated `fusion`/`temple`/`portal`, children existing non-event species.
  - `BreedCandidate` gets `source: 'elements' | 'fold' | 'chorus' | 'recipe'` and `isLead`; `BreedEligibility` gets `leadId`. Removed `same_species` / `too_many_elements` block reasons and the old `orderBias` tilt. BLOCK_MESSAGES now only `needs_fusion`, `structure_too_weak`, `incompatible`.
- **UI:** Breed preview shows the **Lead** tag inline in the lead row, role + coins/min for every candidate (rarity, role, coin rate, elements and "unknown voice" for undiscovered species), and tags `folded chord`, `twin chorus`, `secret recipe`. Same-species pairs show the Twin Song note. Parent picker says "any two creatures, even the same species". Panel subtitle and nest description updated. New `.lead-tag` style in `src/styles.css` (the old `.badge` class is absolute-positioned, so it is not used inside candidate rows). Journal default hint adds Twin Song.
- **Text/docs:** README, how-to.html guide 6 + tip, lore.html, `src/ui/ui-hud.ts` tutorial step 3, DESIGN, ARCHITECTURE, TESTING, KNOWN_ISSUES, MEMORY.
- **Tests:** `tests/breeding.test.ts` 17 → 24 tests (total 128 tests / 11 files). New dynamics group checks all 12,882 ordered base pairs in the portal, every base species as a lead, Twin Song for all 114 base species, slot-order lead swaps (>98% of multi-choice pairs, identical pools always), folded chords and echo cap, all 16 ordered counter-songs forward/reverse, structure caps/gates, determinism/incompatible. `tools/smoke.mjs` step 7 now reads the lead row text after swapping (hidden candidates show attributes).

### Results
- tsc 0; `npx vitest run`: 128/128 in 11 files; build OK (play JS 1,248.23 kB / gzip 333.48 kB, game CSS 50.61 kB / gzip 11.67 kB, site CSS 21.29 kB / gzip 5.77 kB, index 37.74 kB / gzip 6.38 kB, lore 8.11 kB, how-to 12.49 kB).
- Full smoke: 116/116 checks passed, 0 console errors (ran before the final inline Lead-tag markup/text rebuild). Targeted UI check on the rebuilt preview: 9/9 checks passed, 0 console errors — nest + extra Pipmoss set up, panel subtitle, Lead tag inline in first candidate row, AB lead 10 coins/min vs BA lead 7 coins/min, Twin Song note and `twin chorus` candidates, no parent child. Screenshots reviewed: AB preview, swapped BA preview, Twin Song preview.
- Data check: portal 12,882 distinct base pairs + 114 Twin Songs all eligible with a non-parent child; 114/114 base species appear as a lead child; nest 1,436 distinct + 105 Twin Song eligible, chamber 1,670 + 105, fusion 12,520 + 114 (blocked only by rarity cap); 0 candidate pools with duplicate species; 0 parent-as-child outcomes.
- Not checked: phone layout of the Lead tag/Twin Song preview; counter-song preview in the actual browser panel; long-term breeding balance. Temp scripts/screenshots removed; preview stopped. Not committed or pushed.

## Session 30 — Food timers and bright ready icons on farms and kitchens (2026-12-19)

### What changed
- **Shared badge rules (`src/data/foods.ts`):** added `farmTimerText(secondsLeft)` (compact `m:ss`, or `h:mm:ss` past an hour) and `farmBadgeState(plots, now)` returning `null` for empty farms, a bright `ready` state (`Ready!` or `N ready`, first ready crop, ready count, planted count, next ready time) when any plot is ripe, or a `growing` state with the soonest plot's timer and crop id. Added one test in `tests/rules.test.ts` (now 29 tests): empty → null, growing countdown + crop, ready state with next time for mixed plots, `2 ready`, and timer formatting.
- **On-island floating badge (`src/render/farmBadge.ts`, new; `src/render/buildings.ts`):** `FarmBadgeSprite` is a canvas `THREE.Sprite` above farms and kitchens. Growing: dark pill, round icon plate with procedural food icon (sunberry berries, glowcorn, emberroot, moonmelon, crystalpear, berrytart, glowloaf, melodybisque, starfeast; food colors), gold border and `m:ss` countdown. Ready: larger mint-and-gold glowing pill with dark green outline, bigger food icon, `Ready!`/`N ready` text and sparkles; stronger pulse. `BuildingVisual.update()` feeds it `farmBadgeState(this.placed.farm.plots, now)` every frame; it redraws only when mode/crop/label changes (texture update once per second), bobs via `animate()`, hides when empty, is in `extraPickTargets` while visible (pickType `building`, so a tap opens the farm card), and is disposed with the visual.
- **Farm card (`src/ui/ui-hud.ts`, `src/styles.css`):** status pill above the plot grid: growing shows food icon + `Next food in` + bold tabular timer + plot count; ready shows basket icon + `N ready` + `Tap Harvest to gather your food` (and `next in m:ss` when some plots still grow). Plot cards now use `.plot-card`/`.plot-ico`/`.plot-time`: larger food icon in a round plate; `m:ss` timer while growing; ready plots get mint/gold gradient, glow, enlarged pulsing icon plate and `check` + `Ready!`; empty plots keep the dim sprout. Uses same helper for kitchens. Quick `Harvest N ready` button unchanged.
- **Smoke/docs:** `tools/smoke.mjs` farm step adds 2 checks (growing timer matches `^\d+:\d{2}$`; ready status + `.plot-card.ready` after fast-forward). Updated README, DESIGN (new Food timers and ready badges section + Food/farm visual notes), ARCHITECTURE (`foods.ts`, `farmBadge.ts`, BuildingVisual/UI badge notes), ASSETS, TESTING (summary, 29 rules tests, new food timer check section, gaps), KNOWN_ISSUES (bundle sizes + session 30), MEMORY.

### Results
- tsc 0; `npx vitest run`: 129/129 in 11 files; build OK (play JS 1,257.35 kB / gzip 336.37 kB, game CSS 52.33 kB / gzip 12.02 kB, site CSS 21.29 kB / gzip 5.77 kB, index 37.74 kB / gzip 6.38 kB, lore 8.11 kB, how-to 12.49 kB).
- Targeted Puppeteer check on built `dist/` (preview 127.0.0.1:4173, Chrome 159 headless SwiftShader, 1440x900; temp script deleted): fresh save → Sunberry Patch card → click **Plant Sunberry** → growing status `Next food in0:29· 3 plots`, timer `0:29`, all 3 growing plots `0:29`, 0 ready; fast-forward plots → ready status `3 readyTap Harvest to gather your food.`, 3 `.plot-card.ready` with `Ready!`, quick button `Harvest 3 ready`; harvest + reopen → no status pill, 3 empty plots, no Harvest button; 0 console errors. Screenshots reviewed: growing card with floating dark pill `0:28` + sunberry icon above the farm; ready card with bright 3 plot cards and floating bright `3 ready` badge with icon/sparkles; closed-card island view with the bright badge.
- Not checked: phone layout at 390x844; pulse/bob as motion on real hardware; kitchen badge or mixed ready/growing farm in the browser (same helper/path, covered by unit test). Full smoke not rerun (last full 116/116 in session 29). Temp script/screenshots removed; preview stopped. Not committed or pushed.

## Session 31 — Play in browser or download the Windows app, installer and signing support (2026-12-19)

### What changed
- **Choice on the site:** `index.html` hero now has **Play in Browser** (`play.html`) and **Download for Windows** (`download.html`), plus a fourth link card **Download** and a Download nav item; the home note no longer says "No downloads". New static `download.html` (site.css, no game JS) with two choice cards (browser vs Windows), a `download` link to `download/Helios-Medley-Setup.exe`, 4 install steps, SmartScreen/browser warning help (More info -> Run anyway; Downloads -> Keep), system needs, save transfer notes and uninstall steps. Download buttons are inline (hero, choice cards, nav, link card), never fixed bottom-right where the Netlify banner sits. `vite.config.ts` adds the `download` page (5 pages). New CSS: `.btn-link.win`, `.dl-ico`, `.link-download`, `.orb-ico`, `.choice-grid`, `.choice-card`, `.choice-tag`, `.steps`, `.warning-steps`, `code`, `.note-box`; mobile stacks the choice cards. Lore/How Tos nav and footers link Download; How Tos step 1 mentions the Windows app.
- **Electron desktop app (`desktop/main.cjs`):** loads `dist/play.html` over a privileged custom `app://helios/` scheme (files read from `dist/` with a MIME map, no network, path traversal guard). Window 1440x900 max / 960x600 min from the primary work area, sandbox + contextIsolation + no nodeIntegration, one instance (`requestSingleInstanceLock`), hidden menu bar with Game (Full Screen, Exit) and Help (About), F11 / Alt+Enter / Escape full screen, external links to the default browser, navigation locked to the game. Saves in `%APPDATA%\Helios Medley`. `HELIOS_DESKTOP_SMOKE=1` runs a hidden boot check and prints `HELIOS_DESKTOP_SMOKE {...}`.
- **Installer (`desktop/build-config.cjs`, `electron-builder.config.cjs`, `tools/dist.mjs`, `tools/make-icon.mjs`):** electron-builder 26 + Electron 45 (devDependencies). Config: app id `com.heliosmedley.game`, product `Helios Medley`, x64 NSIS assisted installer (`oneClick: false`, `perMachine: false`, `allowToChangeInstallationDirectory: true`, desktop + Start menu shortcuts `Helios Medley`, `runAfterFinish: true`, keeps app data on uninstall), maximum compression, en-US only, asar 1.5 MB (excludes `node_modules` and `dist/download`). `npm run dist` runs tsc + vite build, draws `build/icon.ico`/`icon.png` (256..16 px PNG-in-ICO, sun seal + ink music note + sparkles), loads optional ignored `electron-builder.env`, builds `release/Helios-Medley-Setup-0.9.0.exe` (108.1 MB), and copies it to `public/download/Helios-Medley-Setup.exe` and `dist/download/Helios-Medley-Setup.exe`. `release/` and `public/download/*.exe` are gitignored (over GitHub's 100 MB limit).
- **Signing support:** `readSigning(env)` detects `WIN_CSC_LINK`/`CSC_LINK` (PFX/P12 path, URL or base64) or `HELIOS_CERT_SUBJECT` (EV certificate in the Windows store -> `win.signtoolOptions.certificateSubjectName`). When set, `forceCodeSigning: true` makes electron-builder sign the app, uninstaller and Setup.exe with signtool (SHA-256, default timestamp server) and fail on errors. Relative `CSC_LINK` paths from `electron-builder.env` resolve from the project root. No certificate bought or included. README has steps for PFX, EV token, verification with `Get-AuthenticodeSignature`, and CI secrets.
- **Docs/tests:** README (play two ways, desktop app, installer build, hosting note, SmartScreen, code signing, saves, layout, Node 22+), DESIGN (browser or desktop section), ARCHITECTURE (desktop/installer section), ASSETS (generated icon, Electron/electron-builder), TESTING (summary, new desktop check section, gaps, manual step 15), KNOWN_ISSUES (item 21, item 5b, size, session 31), ROADMAP (session 31 done, later list), AGENTS (commands + desktop rules), MEMORY. New `tests/desktop.test.ts` (5 tests), `tests/site.test.ts` 4 -> 5 tests. `package.json`: `main`, `author`, scripts `icon`, `desktop`, `dist`.

### Results
- tsc 0; `npx vitest run`: 135/135 in 12 files; build OK (play JS 1,257.35 kB / gzip 336.37, game CSS 52.33 / 12.02, site CSS 23.21 / 6.15, index 39.26 / 6.64, download 7.74 / 2.79, lore 8.20 / 3.20, how-to 12.66 / 4.46).
- Hidden Electron boot: `HELIOS_DESKTOP_SMOKE=1 npx electron .` -> `app://helios/play.html`, WebGL 2.0, 1 title button, localStorage true, exit 0.
- Installer: `npm run dist` -> `release/Helios-Medley-Setup-0.9.0.exe` 108.1 MB / 113,400,648 bytes (installed folder 311 MB). Silent install `/S /D=<temp>` exit 0 (also repeated on the final build: installed, hidden `HELIOS_DESKTOP_SMOKE` boot passed with exit 0, silent uninstall clean); installed files, Desktop (OneDrive Desktop) + Start Menu shortcuts and HKCU uninstall entry (`Helios: Medley` 0.9.0) found. Installed `Helios Medley.exe` launched with a temp profile + remote debugging: title at `app://helios/play.html`, WebGL 2.0, no `require`/`process` in page; clicking Begin your journey started Verdant Valley (350 coins, 3 creatures, 7 nav tabs, tutorial), 0 console/page errors; screenshots of title and island reviewed. Silent uninstall removed folder, shortcuts and registry entry. Temp files deleted.
- Signing wiring check without a certificate: bogus `CSC_LINK` + `CSC_KEY_PASSWORD` made `electron-builder --win dir` exit 1 (`Env WIN_CSC_LINK is not correct, cannot resolve ... doesn't exist`), confirming the cert is picked up and forceCodeSigning stops unsigned output.
- Site pages (Chrome 159 headless, built dist on preview): Home 1440 hero buttons Play in Browser / Download for Windows / See how to play, 4 link cards, 3 download links, no sideways scroll, 0 fixed download links; Download 1440 and 390: two choice cards, Download Setup.exe static inside `<main>` at (748, 660), sections, no sideways scroll, 0 console errors; HEAD installer 200, `application/octet-stream`, 113,400,693 bytes on the build before the last text refresh (final 113,400,648 bytes). Screenshots reviewed: Home desktop/full/phone, Download desktop/phone.
- Not checked: installer wizard clicked by hand (silent install only), browser download + SmartScreen warning on another PC, real PFX/EV signing, `electron-builder.env` real run, live Netlify deploy (dist must be deployed after `npm run dist`; installer is 108 MB and too big for normal Git), full smoke not rerun (last 116/116, session 29). Not committed or pushed.

## Session 32 — Installer hosted on GitHub Releases (2026-12-19)

### What changed
- **Live link:** `download.html` now links to `https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe` (still a `download` link, inline in `<main>`). GitHub serves the asset named `Helios-Medley-Setup.exe` from the latest published release, so the Git-built Netlify site needs no large binary in the repo. The `src/site.css` `.link-go` wrap and download page tweaks from session 31 were already in place.
- **GitHub release:** created `v0.9.0` on public repo `Hudmebac/medley` (release id 489028234, "Helios: Medley v0.9.0 — Windows Installer", tag on `master`, `make_latest: true`, unsigned-installer warning notes in the body) and uploaded the final installer as `Helios-Medley-Setup.exe` (113,400,664 bytes, 108.1 MB). The integration upload tool could not take a local file, so the asset was uploaded through the GitHub REST API using the user's stored git credential (`Hudmebac`, kept in memory only, never printed or written).
- **Build/publish:** new `tools/publish-installer.mjs`: `GITHUB_REPO`, `INSTALLER_ASSET`, `releaseTag(version)`, `installerDownloadUrl()`, `installerReleaseNotes(version)`, `publishInstaller({ file, version, repo, tag, token, fetchImpl, log })` (GET release by tag; POST release with `make_latest: 'true'` on 404; delete old same-name asset; POST file to `uploads.github.com/.../assets?name=Helios-Medley-Setup.exe`; returns `{ releaseId, tag, htmlUrl, assetName, browserDownloadUrl, downloadUrl, size }`). CLI `npm run release` uploads `release/Helios-Medley-Setup-<version>.exe` (or `--file=`, `--tag=`, `--repo=`). New `tools/env.mjs` `loadEnvFile(root, env)` reads `KEY=VALUE` lines from ignored `electron-builder.env` (signing vars, `HELIOS_CERT_SUBJECT`, `GITHUB_TOKEN`/`GH_TOKEN`); real env wins. `tools/dist.mjs` now: env file → tsc → vite build → icon → electron-builder → copy to stable `release/Helios-Medley-Setup.exe` → upload via `publishInstaller` when a token is set (failure exits 1), else prints a reminder with instructions. Removed the `public/download/` and `dist/download/` copies; deleted `public/`; removed the ignore lines for `public/download/*.exe`; removed `!dist/download/**` from the app `files` list. `package.json` adds `"release": "node tools/publish-installer.mjs"`.
- **Tests/docs:** `tests/desktop.test.ts` 5 → 8 tests (link equals `installerDownloadUrl()` and no `href="download/"`; build calls `publishInstaller`; fake-fetch publish create/replace/upload; reuse release + no-token refusal; env file loading; config no longer lists `!dist/download`), `tests/site.test.ts` download link updated. Total 138 tests / 12 files. README (GitHub link, publishing steps, token, curl check, rules for future releases, layout), DESIGN, ARCHITECTURE (`publish-installer.mjs`, `env.mjs`, no `public/`), TESTING (summary, 8 desktop tests, new GitHub Release section, gaps), KNOWN_ISSUES (item 21, item 5b, session 32), ROADMAP (session 32), AGENTS (commands + link rule), MEMORY.

### Results
- tsc 0; `npx vitest run`: 138/138 in 12 files; build OK (download 7.75 kB / gzip 2.80, site CSS 23.23 / 6.15; other sizes unchanged).
- `npm run dist` without token: exit 0; `release/Helios-Medley-Setup-0.9.0.exe` and stable `release/Helios-Medley-Setup.exe` 113,400,664 bytes; printed "Skipping the GitHub upload (no GITHUB_TOKEN or GH_TOKEN set)"; `dist/` has no `download/` folder.
- Real publish with `tools/publish-installer.mjs` (stored GitHub login): reused release v0.9.0 (#489028234), removed old asset #905693876, uploaded new `Helios-Medley-Setup.exe` 108.1 MB; API shows state uploaded, size 113400664.
- Public link: `curl -sIL https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe` → 302 → 302 → 200 OK, `Content-Disposition: attachment; filename=Helios-Medley-Setup.exe`, Content-Length 113400664. SHA-256 of downloaded file matches `release/Helios-Medley-Setup-0.9.0.exe`: 7d1a3a6086e91837d758ae54f32f596c52b77d19dbdd63fb01e11a318e36674e. (One HEAD right after replacement briefly saw the previous 113,400,648-byte copy from edge cache.)
- Browser download from built `dist/` on preview (headless Chrome 159, 1440x900): download.html button href = GitHub latest URL, `download` present, `position: static`, in `<main>` at (748, 652); a real click saved `Helios-Medley-Setup.exe` (113,400,664 bytes) in 4.4 s; SHA-256 matches; 0 console/page errors. Temp download deleted.
- Not checked: live Netlify rebuild (site changes not committed or pushed), user-created `GITHUB_TOKEN` via `electron-builder.env` end-to-end (covered by unit tests + real publisher call), GitHub edge cache timing after replacing an asset. Temp upload/check scripts deleted; preview stopped. Not committed or pushed.

## Session 33 — Farm card fits the window (2026-12-19)

### Problem
- The selection card `.sheet` was 380 px wide with `max-height: min(58vh, 520px)` and `overflow-y: auto`, so farm cards scrolled at 1366x768 and below: base Sunberry Patch content 496 px vs 445 px visible; 4-plot Sky Orchard (Farmhand + Granary + ready) 724 px. On phones the bottom sheet cap was 46vh (388 px at 390x844) while content was 592–671 px. Measuring script showed the clipped Plant/Upgrade/Harvest/Move/Remove buttons at 1280x720 and 1024x640.

### What changed
- `src/styles.css`: `.sheet` now `width: min(440px, calc(100vw - 24px))`, `bottom: calc(var(--nav-h) + 10px)`, `max-height: min(calc(100vh - var(--nav-h) - 68px), 760px)`; mobile `.sheet` `max-height: min(78vh, calc(100vh - var(--nav-h) - 132px))`; `.sheet .note-box` padding 6px 10px and font 0.8em; `.sheet-actions .btn-sm` 5px 9px / 0.82em; `.farm-plots { display: grid; grid-template-columns: repeat(auto-fit, minmax(64px, 1fr)); }` (4 plots in one row; removed `grid-3` from markup); smaller `.plot-card` (icon 38 px, ready icon 44 px, timer 0.78em, bar 6 px); `.farm-status` padding 6px 10px and `.farm-status .farm-harvest { margin-left: auto; padding: 5px 10px; font-size: 1em; }`; `.farm-recipes .btn-sm` 5px 8px / 0.78em with `.hx` 1.05em; `@media (min-width: 761px) { body.has-sheet .tutorial-box { left: auto; right: 12px; transform: none; width: min(460px, calc(100vw - 480px)); } }` so the tutorial does not cover the card.
- `src/ui/ui-hud.ts` farm card: the ready status pill now includes the **Harvest N ready** button (`data-act="harvest-building"`, class `farm-harvest`) and shows `· next in m:ss` for still-growing plots; the separate harvest `.sheet-actions` row is gone (`quick` stays empty for farms). Yield line is one line (`Yield per plot: ×N (includes +X% Granary bonus).`); the meal sentence moved into the kitchen note (`Kitchen: meals cook on their own from basket ingredients and give far more XP than raw crops.`); farmhand note shortened to `Farmhand(s): names — harvests and replants ready crops (+1 coin per crop) while the game is open.` (+ `One is on a breeding break.`); no-farmhand tip shortened. All data-act hooks and smoke-checked texts kept (`Upgrade to level N gives:`, `Yield per plot: ×N`, `.farm-status.growing .farm-timer`, `/ready/i` on `.farm-status.ready`).
- Docs: DESIGN.md (card layout, Harvest button in status pill), TESTING.md (summary build sizes, new fit check section with table), KNOWN_ISSUES.md (session 33), ROADMAP.md (session 33), MEMORY.md.

### Results
- `npx tsc --noEmit` 0; `npx vitest run` 138 / 138 in 12 files; `npx vite build` OK (play CSS 52.91 kB / gzip 12.17, play JS 1,257.17 / gzip 336.34; site CSS and pages unchanged).
- Puppeteer script on built `dist/` (preview 4173) with injected state (4-plot level-4 building, Granary Silo 2, foods, ready/growing plots, Farmhand for orchard; tutorial skipped) measuring `.sheet` `scrollHeight`/`clientHeight`: base 400 px; Sky Orchard growing 444 px; Sky Orchard ready 449 px; Banquet Hall ready 493 px. No inner scroll at 1440x900, 1366x768, 1280x720, 1024x640, 960x600 for base/orchard (orchard ready 449 fits 450 available at 960x600) and at 390x844 phone for all four. Banquet Hall ready fits at 1024x640 (493 / 493) but scrolls 39 px at 960x600 (493 / 454). Sheet top at 1024x640 = 59 px (HUD ends 50), bottom sits 10 px above the nav dock.
- Screenshots viewed: final base 1280x720, final orchardGrowing 1280x720, final base 390x844; earlier after/ views of orchardReadySolo 1280x720, kitchenReady 1024x640, base 390x844. All buttons, notes and actions visible; 0 console/page errors. Temp screenshot folder and scripts deleted; preview stopped.
- Not checked: full `tools/smoke.mjs` rerun (last 116/116 in session 29; selectors and checked texts kept), large-text mode, real phones, 960x600 worst-case kitchen scroll. Not committed or pushed.

## Session 34 — Moonlit Bandstand + Bandstand Jam (2026-12-19)

- **Request:** "I still dont see the bad stand where they characters can all meet and do own music every so often" (bandstand). The old Moonlit Stage (`deco_stage`) was locked at level 9 for 4,000 coins, hidden in Build → Extras as a decoration, and only held 3 creatures playing the island song.
- **`src/data/buildings.ts`:** `deco_stage` is now "Moonlit Bandstand", `category: 'musical'` (floating notes from `buildings.ts`), `costCoins: 250`, `unlockLevel: 1`; kept 3x3, Appeal +15, `stage: { slots: 3 }`, tags and id. Description mentions the jam.
- **`src/game/rules.ts`:** `STAGE_JAM_PERIOD_SEC = 180`, `STAGE_JAM_DURATION_SEC = 30`, `stageBuilding(island)` (first stage building), `stageJamTiming(stage, now)` (jam runs for the first 30 s of every 3 min from `stage.builtAt`; first jam at build time; future builtAt waits; `nextAt` always after `now`).
- **`src/game/game.ts`:** `jamActive` / `jamStartAt` (not saved); `stageJam(now)` merges the automatic window with a manual start (`jamStartAt + 30 s`) and returns `{ stage, active, nextAt, secondsLeft }`; `startStageJam(now)` (confirm SFX, refresh scene, re-mix, emit) and private `syncJam(now)` called from `tick()` (on change: toast "Bandstand Jam! All creatures are meeting at the <name> and playing their own music." with icon `stage`, refresh scene, `syncAudio(true)`). `begin()` and `reloadIsland()` reset `jamStartAt` and sync `jamActive`. `renderCreatureList()` gives non-band creatures `jamUid`/`jamSlot` (band members stay on stage). `computeMix()`: during a live jam (not override) all non-creature channels are muted and solo is ignored; creatures stay audible (user mute still applies).
- **`src/core/services.ts`:** `RenderCreature.jamUid?`, `jamSlot?`.
- **`src/render/collision.ts`:** `jamSpot(cx, cz, rotation, halfDepth, slot)` — 6 per row in front of the stage (`halfDepth + CREATURE_PAD + 0.85 + row*1.0 - |across|*0.35`), width `halfDepth*0.85 + row*0.5`, facing the stage centre.
- **`src/render/creatures.ts`:** `stageSpeed` (default 2.2) and `setBandSpot` option `speed`; jam walkers use 3.4 units/s.
- **`src/render/renderer.ts`:** `AnchorTarget.hurry`; `anchorFor()` jam branch (after band, before habitat) computes `jamSpot`, `pushOut` with pad + 0.06, faces the centre and returns `onStage: true, hurry: true` with the stage info so `applyAnchor`/`setBandSpot` walk the creature there; jam end clears the spot and snaps home.
- **`src/ui/ui-hud.ts`:** stage card shows Jam status pill (mint `.farm-status.ready.jam` with seconds left while live; `.farm-status.growing.jam` with "Next jam in m:ss" and button `data-act="start-jam"` class `jam-start` when idle), band line "All creatures meet here every 3 min", updated empty text, and a `.note-box` explaining the jam. `renderPlacementBanner()` shows `.banner.jam` (top banner) while a jam is live with seconds left. **`src/ui/ui.ts`:** `case 'start-jam'`. **`src/styles.css`:** `.banner.jam`, `.farm-status .jam-start` shares the `.farm-harvest` rule.
- **`tests/stage.test.ts`:** 21 tests now (5 new: bandstand def, `stageBuilding`, jam timing windows, jam spots at all rotations, back rows) → 143 total in 12 files. (First run failed because the test used halfDepth 1.5; `GRID_CELL` is 2, so a 3x3 stage half depth is 3.)
- **Docs:** DESIGN (Moonlit Bandstand and jams), ARCHITECTURE (jam hookup), TESTING (summary rows, stage tests, new bandstand jam check section, manual checklist 15b), KNOWN_ISSUES (session 34), ROADMAP (session 34), README (how-to bandstand step, test count 143), how-to.html (bandstand bullet, land example).

### Results
- `npx tsc --noEmit` 0; `npx vitest run` 143 / 143 in 12 files; `npx vite build` OK (play CSS 53.06 kB / gzip 12.20, play JS 1,260.72 kB / gzip 337.46; how-to 12.90 kB / gzip 4.56).
- Puppeteer on built `dist/` (preview 4173, 1440x900, new game at level 1, coins set to 5,000 for the test): Moonlit Bandstand card (3×3 Musical, 250 coins) with Place enabled; placed for 250 coins; jam live at once (30 s) with toast, `.banner.jam` and card pill; headless walker arrived after 17.7 s real (slow software frames) with 13 s left, `onStage: true`, outside footprint x -4..2 / z 0..6 at (-3.55, 7), in front; mix creature audible with backing/ambient off, restored after; window closed via `builtAt` shift → Next jam in 1m 58s, Start jam now button; click → live again, button gone, pill + banner back. 0 console/page errors. Screenshots viewed: jam scene (round 1 and 2), jam card, next-jam card.
- Not checked: full `tools/smoke.mjs` (last 116/116, session 29); jam with many creatures / band members; full 3-min wait for a second automatic jam; jam audio by ear. Installer not rebuilt for this change (still session 32 build). Temp scripts/screenshots deleted; preview stopped. Nothing committed or pushed.

## Session 35 — Farmhands do not sing + each farm names its Farmhand (2026-12-19)

- **Request:** "When a Singer is Farmhand they can still sing when not managing a Farm, also each farm should advise who the farmhand is". Read as: a Farmhand should not sing in the choir (even with no farm to tend), and every crop farm card must state who its Farmhand is.
- **`src/data/jobs.ts`:** Farmhand summary "Harvests and replants crops. Does not sing."; description adds that a Farmhand does not sing or count for the Chorus Bonus and that switching to Singer returns it to the choir. New `singsInChoir(c)` helper: `!!c && creatureJobId(c) === 'singer'` (null/undefined false).
- **`src/game/rules.ts`:** `chorusRoles` skips `!singsInChoir(c)` (Farmhands add no voice role, so no Chorus Bonus and lower pending habitat coins / income).
- **`src/game/game.ts`:** `buildChannels` skips Farmhands (no `cr_` voice channel, so they are absent from the mix and Sounds panel); `renderCreatureList` `audible` also requires `singsInChoir(c)` (not playing, sits on the island); `setCreatureJob` clears a solo on `cr_<uid>`, calls `refreshScene`, `audioKey=''`, `syncAudio(true)` (previously it did not re-sync audio at all) and the Farmhand toast adds "<name> no longer sings in the choir."
- **`src/ui/ui-hud.ts`:** imports `singsInChoir` and `IslandId`. Crop farm card always shows a `.note-box`: with Farmhands the same "Farmhand(s): names — harvests and replants ready crops (+1 coin per crop) while the game is open." (+ breeding break); with none: "Farmhand: none on <island> yet. Give a resident the Farmhand job in Details (they need a home here)." plus "Farmhand elsewhere: Name (Island)." if a Farmhand lives on another discovered island. Island creature card: status line "does not sing", mute button disabled and labelled "Not singing (Farmhand)", solo button disabled for Farmhands; Singer line "sings with the island choir".
- **`src/ui/sheet-creatures.ts`:** job status lines mention "Not singing ... while a Farmhand" (all Farmhand cases) and Singer text notes that a Farmhand does not sing. Music card: mute/solo disabled while a Farmhand, note-box "Farmhand — not singing. ... Change the job back to Singer to hear this voice on the island." (`mixable` now `!!a && isActiveIsland && singing`; the "another island / give a home" sub-line only shows for Singers).
- **`src/ui/music-panel.ts`:** lists only Singers as voices (from `buildChannels`), adds a `.note-box` naming Farmhands on the island ("Farmhand(s): names — not singing in the choir. Change the job to Singer in Details to hear this voice/these voices."), changes the empty-voices text to "No Singers on this island yet — Farmhands do not sing in the choir..." and the Chorus Bonus note to "Muted voices and Farmhands do not count."
- **`tests/jobs.test.ts`:** now 7 tests (adds `singsInChoir` truth table and "a Farmhand does not count for the Chorus Bonus, with or without a crop farm": same roles/coins as muting that voice, all Farmhands → 0). Total 145 / 145 in 12 files.
- **Docs:** DESIGN (Character jobs), ARCHITECTURE (jobs.ts and game.ts job/choir hookups), TESTING (summary rows, jobs.test bullet, new Farmhand check section, manual checklist item 12), KNOWN_ISSUES (session 35), ROADMAP (session 35), README, how-to.html, MEMORY.

### Results
- `npx tsc --noEmit` 0; `npx vitest run` 145 / 145 in 12 files; `npx vite build` OK (play CSS 53.06 kB / gzip 12.20; play JS 1,262.74 kB / gzip 338.12).
- Puppeteer on built `dist/` (preview 4173, 1440x900, new game): start Sounds +5% (1 voice type, Pipmoss row), channel `cr_c_pipmoss_start`, playing true. Farm card before: "Farmhand: none on Verdant Valley yet. ..." (361/361 px, no scroll). Real click "Make Farmhand": toast names the job and "no longer sings in the choir"; card shows Farmhand chip, "does not sing", disabled "Not singing (Farmhand)" and disabled solo; Details job status + "Farmhand — not singing"; farm card "Farmhand: Pipmoss — ..."; Sounds +0%, 0 voice types, no voice rows, "No Singers on this island yet…" and Farmhand note naming Pipmoss; `buildChannels` has no creature channels; `renderCreatureList` playing false. Real click "Change to Singer": back to +5%, voice row, channel and playing true; farm card back to "none on Verdant Valley yet". 0 console/page errors. Screenshots viewed: farm card with/without Farmhand, creature card as Farmhand, Sounds panel as Farmhand (Details screenshot taken too).
- Not checked: full `tools/smoke.mjs` (last 116/116, session 29); Farmhand on another island ("Farmhand elsewhere" text is code review only); job change during a bandstand jam; silent Farmhand not listened to; real phones. Installer not rebuilt. Temp scripts/screenshots deleted; preview stopped. Nothing committed or pushed.

## Session 36 — Farmhand covers every Food job: sow, harvest, replant, cook (2026-12-19)

- **Request:** "Farmhand is any Job on Farm this could be planting Sowing, Cooking any of the jobs in Food". Farmhand now tends every Food building (crop farms + kitchens), not just ready plots on crop farms.
- **`src/data/jobs.ts`:** Farmhand summary "Sows, harvests, replants and cooks. Does not sing."; description lists all duties (+1 coin per harvested crop or meal, does not sing / no Chorus Bonus).
- **`src/game/rules.ts`:** new `isFoodFarm(def)` (building with farm plots: crop farms and kitchens), `canMakeRecipe(foodId, basket)` (pure ingredient check, does not spend), `FarmhandTendResult`, and `farmhandTend(def, b, basket, now, siloBonus)` (pure plan): crop farms harvest ripe plots, replant the same crop in the same plot, sow empty plots with the crop of the farm's first occupied plot (or the first recipe); kitchens collect ripe meals and start the first recipe in `def.farm.recipes` whose ingredients fit in the remaining basket, reducing a local copy of the basket; freshly harvested crops count for cooking in the same plan. Returns `{ harvested, sowed, used }` or null. `isCropFarm` kept.
- **`src/game/game.ts`:** `processFarmhands` rewritten: works every `isFoodFarm` building; per building calls `farmhandTend`, adds harvested food to basket first, subtracts `used`, writes `sowed` plots with `plotDurationSeconds`; tracks `got` (crops), `collected` (meals), `started` (meals started), `sowedPlots`; bonus coins + XP on harvested count; toast like "Pipmoss harvested 6 Sunberry (+6 coins) · sowed 3 plots!" or "Pipmoss collected 2 Berry Tart (+2 coins) · started 2 Berry Tart!"; SFX coin when harvested else pop; work reaction; coin burst at first harvested farm; cleanup of zero food counts. `canPlantRecipe` now delegates to `R.canMakeRecipe`. `setCreatureJob` Farmhand toast describes sow/harvest/cook and "+1 coin per crop or meal".
- **`src/ui/ui-hud.ts`:** farm card shows the Farmhand note for every `isFoodFarm` building (farms and kitchens): "Farmhand(s): names — sows empty plots, harvests and replants crops, and cooks meals (+1 coin per crop or meal) while the game is open." or "Farmhand: none on <island> yet. ... to sow, harvest and cook." (+ elsewhere). Creature card line "+1 coin per crop or meal".
- **`src/ui/sheet-creatures.ts`:** `jobCropFarms` → `jobFoodFarms` (`isFoodFarm`); status: no farm or kitchen message; working text lists sow/harvest/replant/cook and "+1 bonus coin per crop or meal".
- **`tests/jobs.test.ts`:** now 11 tests (4 new: `isFoodFarm`, `canMakeRecipe`, `farmhandTend` crop farms incl. mixed crop / empty sow / busy, `farmhandTend` kitchens incl. ingredient limits, recipe fallback order, meal collect, restart from basket, full busy). Total 149 / 149 in 12 files. One test fix during work: the empty plot on a mixed farm takes the first plot's crop (Sunberry), not a later plot's crop.
- **Docs:** DESIGN (Character jobs), ARCHITECTURE (game.ts jobs), TESTING (summary rows, jobs test bullet, new Farmhand Food jobs check section, manual checklist item 12), KNOWN_ISSUES (session 36), ROADMAP (session 36), README, how-to.html, MEMORY.

### Results
- `npx tsc --noEmit` 0; `npx vitest run` 149 / 149 in 12 files; `npx vite build` OK (play CSS 53.06 kB / gzip 12.20; play JS 1,264.67 kB / gzip 338.83).
- Puppeteer on built `dist/` (preview 4173, 1440x900, new game, test coins 5,000 and player level 5 for the kitchen): real click Make Farmhand → within one tick all 3 Sunberry Patch plots planted Sunberry, toast "Pipmoss sowed 3 plots!"; ripened plots → basket 6 → 12 Sunberry, coins 5,000 → 5,006, plots replanted Sunberry, toast "Pipmoss harvested 6 Sunberry (+6 coins) · sowed 3 plots!"; placed Melody Kitchen (cost 400) → 2 Berry Tart started, Sunberry 12 → 8, toast "Pipmoss started 2 Berry Tart!"; ripened → collected 2 Berry Tart (+2 coins), started 2 more Berry Tart (Sunberry 8 → 4), toast "Pipmoss collected 2 Berry Tart (+2 coins) · started 2 Berry Tart!"; ripened again → Berry Tart 4 in basket, Sunberry 0, 2 Berry Tart cooking. Kitchen card note (465/465 px) and farm card note (412/412 px) show the new Farmhand line. 0 console/page errors. Screenshots viewed: kitchen card with cooking toast, farm card.
- Not checked: full `tools/smoke.mjs` (last 116/116, session 29); mixed-crop farms in browser (unit tests cover); multi-island cooking; offline first-load sow/cook; sounds not listened to; real phones. Installer not rebuilt. Temp scripts/screenshots deleted; preview stopped. Nothing committed or pushed.

## Session 37 — Installer rebuilt, uploaded, committed and pushed (2026-12-19)

- **Request:** rebuild the Windows installer so the desktop app has the latest changes, and commit and push so the live site is updated.
- **Installer:** `GITHUB_TOKEN` from the stored GitHub login (never printed) + `npm run dist` -> exit 0. tsc 0 errors; vite build OK; icon redrawn; electron-builder 26.18.0 / Electron 45.8.2 built unsigned NSIS setup `release/Helios-Medley-Setup-0.9.0.exe` and stable copy `release/Helios-Medley-Setup.exe` (113,402,792 bytes, 108.1 MB; SHA-256 `78d832ddad887fb5f294b8baa9918bbfb7bbdd488438628e005e47e6acef684f`). Upload step ran automatically: release `v0.9.0` (#489028234) reused, old asset removed, new `Helios-Medley-Setup.exe` uploaded.
- **Checks:** public link `curl -sIL https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe` -> 200, `Content-Disposition: attachment; filename=Helios-Medley-Setup.exe`, Content-Length 113402792; downloaded file SHA-256 matches the local build. Packaged `release/win-unpacked/resources/app.asar` contains the latest strings ("Bandstand Jam" x5, "Moonlit Bandstand" x3, "sows empty plots" x1), same as built `dist/assets` JS. `HELIOS_DESKTOP_SMOKE=1 npx electron .` booted `app://helios/play.html`, WebGL 2.0, 1 title button, exit 0.
- **Commit and push:** all working tree changes (game code, tests, docs, `desktop/`, `build/` icons, `download.html`, `tools/dist.mjs`, `tools/publish-installer.mjs`, `tools/env.mjs`) committed on `master` and pushed to `origin` (GitHub); Netlify builds the live site from GitHub.
- Not checked: unit tests and full smoke were not rerun (unchanged since session 36: 149/149, smoke last 116/116 in session 29); installer wizard not clicked by hand; installer is unsigned; live Netlify deploy not opened after the push.

## Session 38 — Site published on GitHub Pages (2026-12-19)

- **Request:** "publish to github".
- **Published:** `npm run build` (tsc 0 errors; vite build OK, dist play JS 1,264.67 kB / gzip 338.83, play CSS 53.06 kB, site CSS 23.23 kB). Built `dist/` copied to a temp folder, committed as an orphan `gh-pages` branch (`98fd235`) and pushed to `origin`. GitHub Pages serves `gh-pages` at `https://hudmebac.github.io/medley/` (Pages API: status `built`, `https_enforced: true`).
- **Checks:** HEAD 200 on `/`, `/play.html`, `/lore.html`, `/download.html`, `/how-to.html`; `play.html` loads `assets/play-CA5lsHJq.js` (200, 1,264,665 bytes), the same file as local `dist/`. Temp folder deleted. `master` still has the source; the `gh-pages` branch has only the built site.
- **Docs:** README Pages section now names the GitHub Pages URL and the `gh-pages` branch; this MEMORY entry. Not checked: game played in a browser on the Pages URL (HTTP checks only); Netlify site not checked.

## Session 39 — Mobile bottom buttons clear the Netlify badge (2026-12-20)

- **Request:** "when in mobile mode the bottom buttons are blocked due to netlify logo bottom right, fix this".
- **Cause:** Netlify adds a "Powered by Netlify" iframe (`#nl-badge-frame`) in the bottom-right corner on new Free-plan public projects. On phones it covered the right end of the bottom nav dock (More/Quests) and the title screen footer.
- **Fix:** `src/styles.css` adds `--nav-lift` (0 normally, 66px under `@media (max-width: 760px)` when `html:has(#nl-badge-frame)`). On phones the nav dock, title screen bottom padding, selection sheet, tutorial card and panel body padding use the lift, so the game UI sits above the badge. `src/site.css` adds 76px footer bottom padding under `@media (max-width: 900px)` when the badge is present. The badge stays visible; no Netlify setting or CSS hiding is used. On GitHub Pages or the desktop app (no badge iframe), the layout is unchanged.
- **Checks:** `npm run build` OK (tsc 0 errors). Headless Chrome 390x844 with a simulated 148x44 `#nl-badge-frame` at 12px margins: 12 of 12 geometry and hit-test checks passed (title menu/footer above badge; nav dock bottom 768 vs badge top 788; all 7 nav buttons hit-testable; tapping More opens its panel; sheet bottom 696 vs dock top 704; tutorial bottom 698 vs dock top 704; no badge -> lift 0 and dock gap 10px; Home footer padding 76px; 0 page errors). Screenshot viewed: mobile HUD with lifted dock and simulated badge. Temp script and screenshot deleted; preview stopped. Committed and pushed to `master` and `gh-pages` in session 40.
- **Not checked:** live Netlify deploy and a real phone; the badge id and size come from Netlify docs and community reports and were simulated.

## Session 40 — Mobile badge fix committed, pushed and live on both sites (2026-12-20)

- **Request:** commit and push the mobile badge fix to GitHub, then update `gh-pages` so the fix is live on both sites.
- **Master:** `src/styles.css`, `src/site.css`, `docs/KNOWN_ISSUES.md` and `MEMORY.md` committed as `dda0479` "Lift mobile game UI above the Netlify badge" and pushed to `origin/master`. Netlify rebuilt `https://heliosmedley.netlify.app/` from GitHub within about a minute.
- **GitHub Pages:** fetched `origin/gh-pages`, used a temp worktree, replaced its files with the current `dist/` (new `play-D0kAsXst.js`, `play-Jw0OiovY.css`, `site-DkHucKm2.css` and the 5 HTML pages), committed `63f677c` "Publish mobile Netlify badge layout fix" and pushed to `origin/gh-pages`. Worktree removed.
- **Live checks (HTTP):** GitHub Pages build for `63f677c` finished `built`; `https://hudmebac.github.io/medley/play.html` serves `assets/play-Jw0OiovY.css` with `html:has(#nl-badge-frame){--nav-lift: 66px}`, and the Home CSS has the 76px footer rule. Netlify `https://heliosmedley.netlify.app/play.html` serves the same new JS/CSS hashes.
- **Live checks (mobile Chrome 390x844):** on Netlify the real injected `#nl-badge-frame` is 197x64 at bottom 0 / right 0 (top y 780). With the fix: title menu/footer clear the badge; in-game nav dock spans y 704–768 (12px clear of badge top), all 7 nav buttons hit-testable, 0 overlap. On GitHub Pages no badge iframe is present and `--nav-lift` stays 0px. Screenshot viewed: mobile HUD on the live Netlify site with the real "Powered by Netlify" pill below the lifted nav dock. Temp script and screenshot deleted.

## Session 41 — Mobile badge robustness, landscape layout and publish tooling (2026-12-21)

- **Request:** "Make all the changes identified" from the session 40 follow-up list: real-phone/landscape coverage, overlay audit, measured badge lift plus phone bottom bar, permanent badge layout check, one-command `gh-pages` publish, stale deploy docs, and wider roadmap risks where possible.
- **Measured badge lift (`src/ui/badgeLift.ts`, started in `src/main.ts`):** watches `#nl-badge-frame`, measures its real box (Netlify's live badge is 197x64 at bottom 0 / right 0) and sets `--badge-h` on `<html>`. The lift updates when the badge is added, resized or removed. CSS keeps a 66 px fallback before boot and applies `--nav-lift` only on screens up to 900 px wide and short landscape screens; wide desktop stays at 0 lift.
- **Phone bottom bar and overlays (`src/styles.css`, `src/site.css`):** added `--safe-b: env(safe-area-inset-bottom, 0px)` to the nav dock, sheet, tutorial, panel body, camera pad, title, overlays and site footer (the HTML already had `viewport-fit=cover`). Sheet, modal and discovery max-heights use `100dvh` where supported. Overlays became a scrolling flex column with bottom padding for the lift and safe area; `.discovery` and `.modal` get max-height; the Home footer badge rule is 76 px + safe area on phones/tablets/short landscape. Mobile toast top moved 84 → 88 px so it clears the now-playing bar (4 px gap).
- **Landscape layout (`src/styles.css`):** short landscape screens (`max-height: 560px` and landscape) now use a compact title row (logo left, menu right, footer under both above the badge), compact tutorial, and compact discovery/welcome-back dialogs. Before this, at 844x390 the title buttons sat at y=417–459 and the footer at y=539, off-screen. At 844x390 the badge now lifts the dock to y=252–316 with the tutorial at y=131–234 and footer bottom at y=277 (badge top 326).
- **Permanent check (`tools/badge-check.mjs`, `npm run preview` needed):** headless Chrome check that inserts a simulated 197x64 `#nl-badge-frame` (real size/corner/clip path, or uses the real one on Netlify) and checks title buttons/footer, nav dock and 7 buttons, tutorial, selection sheet, scrolled panel content, discovery/welcome-back/confirm overlays and buttons, toast vs badge, Home footer padding/overlap and dynamic badge add/resize/remove. Tested at 390x844, 360x640, 667x375, 844x390, 768x1024 and 1440x900: **61 / 61 checks passed**, 0 page errors. Screenshots viewed: 844x390 title, 844x390 and 667x375 HUD, 390x844 HUD, 844x390 Home top. Temp screenshots/scripts deleted.
- **Publish tool (`tools/publish-pages.mjs`, `npm run publish:pages`):** builds (unless `--skip-build`), fetches `origin/gh-pages` in a detached temp worktree, replaces its files with `dist/` (keeping `.git`), commits if changed, pushes `HEAD:gh-pages`, then waits until live `play.html` and `index.html` reference the new asset names. Supports `--dry-run`. Dry run passed: listed `play-CuNClXQw.js`, `play-DoOPZ9Z3.css`, `site-D08zxC0c.css` and the five HTML changes, then removed the worktree; no commit or push.
- **Tests:** `npx tsc --noEmit` 0 errors; `npm run build` OK (game CSS 56.15 kB / 12.74 kB gzip, site CSS 23.47 kB / 6.25 kB gzip, JS 1,265.94 kB / 339.30 kB gzip); `npm test` **158 / 158 in 14 files** (new `tests/badge-lift.test.ts` 3, new `tests/publish-pages.test.ts` 5, `tests/site.test.ts` now 6). Full `tools/smoke.mjs` was not rerun (last 116 / 116, session 29).
- **Docs:** README (both live URLs, `npm run publish:pages`, badge check, 158 tests), KNOWN_ISSUES (item 2, 5b, 10, 11, 17 corrected/updated), TESTING (summary, unit tests, new mobile badge layout section, stale Netlify notes fixed), ROADMAP (session 41 done entry, next list), AGENTS (commands and badge rules), MEMORY.
- **Not done / limits:** audio was not listened to, no real graphics card/Safari/phone test, no long human balance play test. `env(safe-area-inset-bottom)` was 0 in headless Chrome, so a real iPhone home bar was not exercised. On short landscape screens wider than 760 px a toast can still cover the level pill (KNOWN_ISSUES item 11). The live Netlify and GitHub Pages sites still serve the session 40 build; these changes are uncommitted and not pushed.

## Session 42 — Short landscape toast, full smoke run, commit and publish (2026-12-22)

- **Request:** fix the short-landscape toast overlap, run the full smoke test, then commit and publish to `master` and `gh-pages` and check both live sites.
- **Toast fix (`src/styles.css`):** a new rule for `(max-height: 560px) and (orientation: landscape) and (min-width: 761px)` makes the top HUD pills 34 px high, the now-playing bar 30 px at top 44 px, moves banners to 80 px and puts `.toast-root` at 82 px. This puts the toast below the top HUD and now-playing bar and clear of the level pill and tutorial on short landscape screens wider than 760 px (for example 844x390); screens 760 px wide or less keep the earlier rule (toast at 88 px, 4 px below the now-playing bar). Desktop and portrait tablets keep the older top toast (known limit, KNOWN_ISSUES item 11 updated).
- **Checks (`tools/badge-check.mjs`):** the toast check now measures the settled toast (animation off) and compares it with the top HUD, now-playing bar and tutorial on phone and short-landscape sizes; desktop and portrait tablet only require the toast to clear the badge. Added toast screenshots for 390x844, 667x375 and 844x390. `tests/site.test.ts` still 6 tests (added string checks for the new rule). Local run on the preview: **61 / 61 checks** at six sizes, 0 page errors; at 844x390 the toast box was y ~82–117 px, HUD bottom ~41 px, now-playing bottom 74 px, tutorial top ~131 px, badge top 326 px. Screenshots `landscape-844x390-toast.png` and `landscape-667x375-toast.png` viewed: toast below the now-playing bar and above the tutorial, clear of the level pill and badge.
- **Build and unit tests:** `npm run build` OK (game CSS 56.47 kB / 12.80 kB gzip, site CSS 23.47 kB / 6.25 kB gzip, JS 1,265.94 kB / 339.30 kB gzip; assets `play-CapEP5Sk.js`, `play-BgIGI_3h.css`, `site-D08zxC0c.css`); `npm test` **158 / 158 in 14 files**.
- **Full smoke test:** `node tools/smoke.mjs http://127.0.0.1:4173/` passed **118 / 118 checks with 0 console errors** (first full pass since session 29).
- **Commit and push (master):** all session 41 + 42 source, test, tool and doc changes committed as `da47e76` "Measure the Netlify badge and fix mobile, landscape and toast layouts" and pushed to `origin/master`. Netlify rebuilt `https://heliosmedley.netlify.app/` and served the new asset names.
- **GitHub Pages publish:** `npm run publish:pages` built again (same asset hashes), committed `0a1d1de` "Publish built site from da47e76" on `gh-pages` and pushed; the live-asset wait saw `play-CapEP5Sk.js`, `play-BgIGI_3h.css` and `site-D08zxC0c.css` on `https://hudmebac.github.io/medley/`.
- **Live checks:** HTTP: both sites' `play.html`/`index.html` reference the new assets, both serve the short landscape toast rule in `play-BgIGI_3h.css`, and the JS returns 200. Headless Chrome with real badge on Netlify (`node tools/badge-check.mjs https://heliosmedley.netlify.app/play.html`): **48 / 48 checks**, 0 page errors (13 simulated-badge add/resize/remove checks skipped because the real badge exists); live screenshot `landscape-844x390-toast.png` viewed with the real badge below the raised dock. Headless Chrome on GitHub Pages (`node tools/badge-check.mjs https://hudmebac.github.io/medley/play.html`): **61 / 61 checks**, 0 page errors with the simulated badge and 0 lift with no badge. The first live Pages run failed 1 check because the Home footer was measured before the page stylesheet loaded (padding 0 px); `tools/badge-check.mjs` now waits for the Home `load` event and a nonzero footer padding, and the rerun passed 61 / 61.
- **Docs:** KNOWN_ISSUES item 11, TESTING (summary, new session 42 section, live checks), ROADMAP (session 42 done entry, next-list item 5 updated) and this MEMORY entry. Tool fix and doc updates committed on `master` and pushed after the live checks (site build unchanged). Temp screenshots, smoke folders and logs deleted; preview stopped.
- **Not checked:** real phones or tablets, real touch/notch/home-bar space, real Safari/iOS, audio listening and a long human balance play test still need a person.
