# Roadmap

## Done — v0.9.0 "First Light" (2026-12-18)

- Playable 3D game in desktop and phone browsers: title, 7-step tutorial, 3D island with turn, zoom and pan, and placement mode.
- 10 islands, 129 creatures (114 base + 15 event), 6 evolution stages, skins for 5 species, 47 buildings, 12 elements, 11 foods, 5 breeding structures, 18 explicit recipes.
- Full economy: coins, gems, stars, essence, fragments, event currency, farms, kitchens, generators, appeal, silo, upgrades and land growth.
- Layered music: 33 voices, 10 backing themes, 3 styles per island, mixer (mute/solo/volume), theme previews, songbook with replay and share/import codes, composer overrides.
- 29 story quests, daily and weekly pools, 24 achievements, login streak, 4 seasonal events with reward tracks and shops.
- Simulated Helios Circle social (visits, ratings, gifts, leaderboard) and a local profile.
- Save system: autosave every 15 s, backup copy, migration, export/import codes, offline coins (8 h cap), welcome-back summary.
- Access and settings: volumes, quality, reduce motion, particles, large text, high contrast, tips, privacy options.
- Docs, 57 unit tests and a 24-check headless play test.

## Done in the v1.0 cycle so far (2026-12-18, second session)

- **3D canvas pick test**: added `renderer.gridToScreen` (also in the `WorldRendererLike` interface). The play test now uses real mouse clicks to pick the grove and the farm on the 3D canvas and to deselect on empty ground.
- **Wider play test** (24 -> 47 checks): market buy, farm planting and harvest, placement rotate with the `R` key, building upgrade, land expansion, unlocking and travelling to Ember Highlands and back, settings switches, save code export/import through the UI, and the offline welcome-back modal after a simulated 2-hour gap.
- **Bugs fixed**: Settings switches did nothing (`data-toggle` not handled); `collectAll()` did not add habitat coins to the balance; starter flow fixes from the first session.
- **Mobile polish**: toasts sit below the top HUD on phones; nav bar fades at the right edge and scrolls the active button into view.
- Checked every `data-act` button in the UI sources has a handler (none missing).

## Done in the v1.0 cycle (2026-12-18, third session) — sound-first simplification

- **Fewer tabs and less clutter:** nav cut from 10 to 7 tabs; Market, Events, Circle and Settings moved into the **More** hub; top HUD cut to Coins, Gems and total Food; Build tabs cut from 11 to 5 (All, Homes, Breeding, Food, Extras).
- **Sounds as the main screen:** new Sounds panel with a Chorus Bonus header, All on / Voices only / Band only presets, large one-tap voice tiles (mute, solo, audition, volume), band and ambience rows, styles, theme previews, songbook, import and levels. Sounds is highlighted in gold in the nav, and the now-playing bar has a labelled **Mix** button.
- **Sound control on the island:** the creature card has one-tap Voice on/off (mute) and Solo this voice.
- **Chorus Bonus:** +5% coins per distinct singing voice type on an island (max +35%); muted voices do not count. Applied to habitat coins and income display.
- **Sound goals and tutorial:** the new "Find Your Sound" story quest, daily and weekly mix goals, "Mix Master" achievement (20 mix changes) and a tutorial step that sends you to Sounds.
- Phone fixes: one-row top HUD, level badge only on phones, all 7 nav tabs fit at 390 px, Mix button no longer clipped.
- Results: 60 unit tests, 53 play-test checks, 0 console errors. Screenshots reviewed for the Sounds panel, More hub, build tabs, mobile HUD and mobile Sounds panel.

## Done in the v1.0 cycle (2026-12-18, later sessions)

- **Flicker fix:** farm and breeding cards and panels no longer replay their open animation when timers change the text (`still` class on redraws).
- **Own sound for each character:** each character can pick its own voice style from the 33 available sounds (Singers, Instruments, Special sounds), right in its row in the Sounds panel. Different characters can use different sounds on one island. The choice is saved, heard at once, and kept in saved songs and share codes.
- **Move picks any spot:** moving a building now accepts a click or tap anywhere on the island (ground, creatures, buildings, locked land shows the reason), the preview follows the mouse on desktop, and a second click on the same cell or **Move here** confirms.
- **Clear food counts:** the HUD food pill is now a basket (🧺) for the total of all foods and opens the Market food list; feed lists show "N left" per food and the basket total; feed buttons show the total.
- **Easier camera:** on-screen camera pad (pan arrows, reset, zoom), keyboard camera keys (arrows/WASD, + / −, Home), and **📍 Find on island** in the Creatures panel to jump the camera to a creature.
- **Sound lab:** Tempo, beats & pitch card in Sounds (island tempo offset, beat swing, pitch shift, reset); harmony per character (3rd, 5th, octave) saved on the creature and in songs. BPM and key show in the now-playing bar and Sounds header.
- **Easier Build menu:** item counts on the 5 tabs, search box, **Can build now** filter, plain category names, and "need X more coins" hints.
- **Original icon set:** all emoji icons replaced by 152 hand-drawn "sun-seal" SVG glyphs (`src/ui/icons.ts`) with one look (round line shapes, warm gold accent). Covers nav tabs, HUD, elements, foods, voice styles, themes, buildings, archetypes, events, gifts and buttons. Old emoji values still map to glyphs.
- **Triple roster, own harmony and alternative:** 129 species (114 base + 15 event). Every species has its own harmony (7 intervals: 3rd, 4th, 5th, 6th, 7th, octave, 9th; drum voices get a soft rhythm echo) and its own alternative voice. Sounds panel: **Alt** button, harmony picker with **Own** default and **Off**, ◆ mark for the alternative in the sound picker. 10 new event recipes (18 in total).
- **Richer 3D models:** shared detail pass for all 47 buildings (contact shadow plus category props with motion), richer farms (fences, crop shapes for all 5 crops, watering can, scarecrow, fruit basket, ready sparkle), extra pieces on key structures (nest, kitchen, vault, wellspring, silo, temple, fusion, chamber, portal, fountain, statue, habitat), and every creature gets cheek blush, a soft ground shadow and a gentle idle head bob.
- Results: 77 unit tests, 75 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-18, session 13) — land expansion and coin badge

- **Land expansion rework:** the next plot always shows as pulsing gold tiles (no tap needed). Locked land is darker and wild (grass patches with rocks, pines and bushes) and clears as the cells unlock. Each expansion now gives +5% island coins (max +20% at 4 expansions) and 60 Conductor XP, not only tiles. The expansion sheet and the Islands panel show tiles open, the current land bonus and the next expansion (tiles, bonus, cost, level). Buying no longer flies the camera twice, and newly opened cells can be built on at once.
- **Habitat coin badge:** every habitat with coins ready shows a pulsing gold coin badge above it with the amount to collect (canvas sprite). Tap the badge to collect: it plays the coin sound (`coin` SFX, panned by habitat position), a gold particle burst, a happy creature reaction and a toast. The badge hides when empty or after collecting and stays in sync on every tick. The habitat card's Collect button and the HUD Collect button work the same way.
- **Play test:** the expansion check now plays with the real mouse (click a glowing gold tile, read the sheet, expand, verify the wild land clears and the gold tiles move, place a flowerbed on the new cell, check the Islands panel text). New coin badge checks click the badge with the real mouse and verify the amount, the coins paid, and that `playSfx('coin')` runs on a running AudioContext.
- Results: 80 unit tests, 88 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 14) — clear upgrades

- **Upgrade preview:** the building card now shows an **Upgrade to level N gives:** box with the exact before → after values (coins per resident, resident slots, yield per plot, storage and production, farm bonus, breeding or incubation time). The Upgrade button shows the next level and the coin cost, and the upgrade toast repeats the gain.
- **Every upgrade now gives something:** breeding structures and nurseries had no level effect; they now cut breeding and incubation time by 10% per level (max -20%), including work already in progress. Farm and kitchen yield now rises by +1 per plot on every level (before, level 2 and level 4 gave no yield gain).
- **Tests:** unit tests for `upgradeBenefits` (every upgradable building has a real change on every level, max level has none, concrete values per type) and for structure/nursery time bonuses; smoke checks for the upgrade preview box, the upgrade toast, the farm yield upgrade and the nest preview.
- Results: 82 unit tests, 93 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 15) — quest list order and Claimed tab

- **Claimable quests at the top:** every quest tab (Story, Daily, Weekly, Festival) and Achievements now sort finished quests that are ready to claim to the top, then quests still in progress. The sort is stable, so the game order stays inside each group.
- **Claimed tab:** claimed quests and achievements leave their lists and move to a new **Claimed** tab at the end of the Quests panel, grouped by type. The tab label shows the count (for example "Claimed (1)"). Each tab shows a short note that claimed quests move to the Claimed tab, and an empty state when every quest in the tab is claimed.
- **Tests:** 5 new smoke checks: the Claimed tab exists; the claimable Welcome quest is first in the Story list; after claiming it leaves the Story list and the Claimed tab shows "Claimed (1)"; the Claimed tab shows the quest with a Claimed chip and no Claim button; a finished daily quest moves to the top of the Daily list.
- Results: 82 unit tests, 98 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 16) — parent order changes breeding chances

- **Slot A leads the song:** the breeding chances now depend on the order of the parents. Each candidate's weight gets a stable tilt (x0.75 to x1.35) from the ordered pair (A, B, child). A x B and B x A show the same species pool with different percentages. Both orders are still valid pairs; the player can preview one order, swap the parents, and pick the odds they like. The breeding seed was already built from the ordered parent ids, so a swap also rolls a different child for the same seed.
- **Preview text:** the possible offspring box now says "Parent A leads the song: swap A and B for different chances."
- **Tests:** 1 new unit test (parent order changes the chances: same pool, valid chances that sum to 1, same order is repeatable, swapped order differs and can pick a different child with the same seed); 1 new smoke check that reads the Pipmoss x Thumpot preview, swaps the parents to Thumpot x Pipmoss, and confirms the same 4 offspring with different percentages.
- Results: 83 unit tests, 99 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 17) — one egg per pair at a time

- **Same pair blocked while an egg is on the way:** a breeding job or nursery egg from the same two species (in either slot order) blocks a new start of that pair. The breed preview shows a warm note instead of the offspring list and Start button, and `startBreed` refuses it without taking coins. The note names the offspring when the player already knows that species ("You already paired Pipmoss and Thumpot. Their egg on the way is Mosshorn. Hatch it first, then you can pair them again."); a new discovery stays hidden. After the egg is hatched (the offspring is released), the pair can breed again.
- **Data:** breeding jobs and nursery eggs now store the parent species pair (`parentSpecies`), so the check still works after the parents are free or released. `Game.pendingPair(a, b)` scans all islands for a pending egg from that pair; `pendingPairMessage()` builds the note.
- **Tests:** 1 new unit test (the pending pair message names the child only when it is known); 7 new smoke checks (blocked start in swapped order with no coins taken, hidden name for an unknown child, pair allowed again after the hatch, nursery placed, pair can start again, preview note with no Start button, `startBreed` refused).
- Results: 84 unit tests, 106 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 18) — creature hover tag

- **Name and level on mouseover:** hovering a creature on the 3D island shows a small tag next to the cursor with its name (nickname or species name) and level, for example "Pipmoss · Lv 3". The renderer raycasts the creature hit shapes on mouse move (no button held, mouse or pen only) and reports the creature id and cursor position; the game sends a `hover:creature` event; the UI positions `#hover-tip` inside the viewport. The tag hides when the mouse leaves the creature or the canvas, on drag start, when a panel or dialog opens, while placing or moving a building, and when the creature is removed.
- **Tests:** 2 new smoke checks: a real mouse move to Pipmoss's screen point shows the tag with "Pipmoss" and its level; moving the mouse away hides it. New renderer helper `creatureToScreen(uid)` for the test.
- Results: 84 unit tests, 108 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 19) — home page, lore and how-tos

- **Home page at `index.html`:** logo, tagline, a short intro and three link cards: **Play Game** (`play.html`), **Lore** (`lore.html`) and **How Tos** (`how-to.html`). The Home page does not load the game code.
- **Lore page:** the Conductor, the ten islands (name, subtitle and description from the game data), creatures and voices, the Chorus and the Helios Circle, and the four festivals.
- **How Tos page:** 11 short guides with a contents bar: start playing, care, collect, build and upgrade, expand land, breed, shape the sound, quests and festivals, save, controls and tips. They cover the newer rules too (parent order chances, one egg per pair, Claimed tab, hover tag).
- **Game page:** the game shell moved to `play.html`. All four pages are Vite multi-page inputs with relative links; the static pages use a new `src/site.css` in the same colours and fonts as the game.
- **Tests:** new `tests/site.test.ts` (4 tests: home links and no game script, `play.html` loads the game, lore/how-to links and content, no emoji); 3 new smoke checks (Home links, Lore and How Tos pages load in a second tab, the Play Game link opens the game). The smoke test now starts at the site root and clicks through to the game.
- Results: 88 unit tests (7 files), 111 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 20) — stage band and clean movement

- **No more clipping into buildings:** creatures stay outside every building footprint. `src/render/collision.ts` holds the pure footprint, blocker, push-out and stage-spot maths; the renderer updates footprints on every building sync, pushes creatures out each frame and habitat anchors sit outside the walls.
- **Moonlit Stage band:** the Moonlit Stage is now a working stage. Add up to 3 creatures on its card; they stand on the platform in three places, face the front and perform with the island song. They keep their home, coins and voice. Breeding parents leave the stage; moving a creature away removes it from the band.
- **Tests:** new `tests/stage.test.ts` (11 tests); 4 new smoke checks (place the stage, picker lists free creatures, band members join and show "Band N/3", layout snapshot proves band members are on the stage and no other creature is inside a footprint). Results: 99 unit tests (8 files), 115 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 21) — band members walk to the stage

- **Walk to the stage:** adding a creature to the Moonlit Stage band now makes it walk from its home (or plaza) spot to the stage instead of appearing on it. It follows a shortest path around building footprints to a free spot in front of the steps, climbs onto the platform, then turns to the front and performs. A slot change walks across the stage; leaving the stage still returns the creature to its home spot.
- **Tests:** `tests/stage.test.ts` now has 16 tests (approach spot at every rotation, clear walk, walk around one building, walk past a building, walk from a wall edge); 1 new smoke check proves new band members are walking before they are on the stage, and the stage layout check waits for the walk to finish. Results: 104 unit tests (8 files), 116 play-test checks, 0 console errors.

## Done in the v1.0 cycle (2026-12-19, session 31) — Windows desktop app and installer

- **Play two ways:** Home, the nav and a new `download.html` page offer **Play in Browser** or **Download for Windows**. The download button is inline in the hero and choice cards, not in the bottom-right corner.
- **Windows app:** Electron 45 shell (`desktop/main.cjs`) runs the built game offline from `app://helios/` in its own sandboxed window with WebGL 2, full screen (F11), one instance and its own save store. No browser or internet needed.
- **Installer:** electron-builder NSIS setup (`npm run dist`) with folder choice, per-user install (no admin), Desktop and Start Menu shortcuts and run-after-finish. `Setup.exe` is copied to `public/download/` and `dist/download/` for the `download.html` link. The app icon is drawn in code.
- **Signing support:** automatic when `CSC_LINK` + `CSC_KEY_PASSWORD` or `HELIOS_CERT_SUBJECT` is set (environment or ignored `electron-builder.env`); `forceCodeSigning` stops the build on signing errors. Steps are in the README. No certificate was bought; unsigned builds show the SmartScreen steps on the Download page.
- **Tests:** 6 new unit tests (135 total in 12 files), hidden Electron boot check, silent install and installed-app check.

## Done in the v1.0 cycle (2026-12-19, session 33) — farm card fits the window

- **No scrolling for farm cards:** the selection card is now 440 px wide on desktop, can use the height between the nav bar and the top HUD, and uses an auto-fit row of plot cards so 4 plots fit in one line. On phones the card can be up to 78vh high. Ready farms show the **Harvest N ready** button inside the status pill.
- **Shorter text:** yield line, Farmhand note/tip and kitchen note are shorter; meal ingredient info moved into the kitchen note; recipe and action buttons are slightly tighter.
- **Checks:** base farm, 4-plot Sky Orchard (with Farmhand and Granary) and 4-plot Banquet Hall cards have no scrolling at 1440x900, 1366x768, 1280x720, 1024x640 and 390x844; only the largest kitchen scrolls (about 39 px) at 960x600. 138 / 138 unit tests, 0 tsc errors, build OK. Docs updated.

## Done in the v1.0 cycle (2026-12-19, session 32) — installer hosted on GitHub Releases

- **Live download link:** `download.html` now links to `https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe`, the `Helios-Medley-Setup.exe` asset on the latest published release. The live Git-based Netlify site needs no large binary in the repo.
- **Release asset:** created release `v0.9.0` on `Hudmebac/medley` with `Helios-Medley-Setup.exe` (108.1 MB; SHA-256 matches the local build). Public link checked with curl and a real browser download (0 errors).
- **Build:** `tools/publish-installer.mjs` creates or reuses the `v<version>` release, replaces the old stable-name asset and uploads through the GitHub REST API using `GITHUB_TOKEN`/`GH_TOKEN` (also read from ignored `electron-builder.env` via `tools/env.mjs`). `npm run dist` uploads automatically when a token is set; `npm run release` uploads an existing build. No more copying into `public/download/` or `dist/download/`.
- **Tests:** `tests/desktop.test.ts` now 8 tests (138 total in 12 files) with link, publish-flow and env-file checks.

## Done in the v1.0 cycle (2026-12-19, session 34) — Moonlit Bandstand and jams

- **Moonlit Bandstand:** the stage building is now an early music building (level 1, 250 coins, Build -> Extras) with floating notes.
- **Bandstand Jam:** every 3 minutes, for 30 seconds (and at once when built, or with **Start jam now**), all creatures on the island walk to the front of the bandstand and play their own music while the backing band rests. Banner, card pill with countdown and jam note added.
- **Checks:** 143 / 143 unit tests (5 new stage tests), 0 tsc errors, build OK; Puppeteer on built `dist/`: card, placement, toast, banner, jam pill, next-jam countdown, Start jam now, guest in front of the bandstand (not inside the footprint), mix muting on jam and restoring after. Docs updated.

## Done in the v1.0 cycle (2026-12-19, session 35) — Farmhands stop singing, farm cards name their Farmhand

- **Only Singers sing:** a Farmhand no longer sings in the choir, has no voice in the mix or Sounds, earns no Chorus Bonus and sits quietly on the island, with or without a farm to tend. Change back to Singer to return to the choir.
- **Farm cards:** every crop farm card shows the Farmhand's name (or says none is set, with a hint to set one).
- **Checks:** 145 / 145 unit tests (2 new job tests), 0 tsc errors, build OK; Puppeteer on built `dist/`: real clicks Make Farmhand / Change to Singer, voice channels and mix, Chorus Bonus +5% → +0% → +5%, farm card text, creature card, Details and Sounds notes. Docs updated.

## Done in the v1.0 cycle (2026-12-19, session 36) — Farmhand covers every Food job

- **Sowing and cooking:** a Farmhand sows empty crop plots (with the farm's crop), harvests and replants crops, collects ripe meals, and starts meals in empty kitchen plots when the basket has the ingredients. +1 bonus coin per harvested crop or meal.
- **Cards:** every farm and kitchen card names its Farmhand with the full list of duties.
- **Checks:** 149 / 149 unit tests (4 new job tests), 0 tsc errors, build OK; Puppeteer on built `dist/`: sow 3 plots, harvest 6 Sunberry (+6 coins) and replant, place a Melody Kitchen, start 2 Berry Tart, collect and start more until the crops run out, kitchen and farm card notes. Docs updated.

## Done in the v1.0 cycle (2026-12-21, session 41) — Mobile badge clearance, landscape and publish tooling

- **Measured badge lift:** `src/ui/badgeLift.ts` watches `#nl-badge-frame`, measures its real height (197x64 on Netlify) and sets `--badge-h`; CSS lifts the bottom UI on screens up to 900 px wide and short landscape screens, with a 66 px fallback before boot. The lift updates when the badge is added, resized (tested at 80 px) or removed.
- **Phone bottom bar and overlays:** bottom offsets and overlay padding add `env(safe-area-inset-bottom)`; the sheet and dialogs use dynamic viewport height; discovery, welcome-back, confirm dialogs, panel content, sheets, tutorial and title footer were checked against the badge at six window sizes in Chrome emulation (61/61 checks).
- **Landscape:** a compact title layout and compact tutorial/dialog styles for short landscape screens fix the title buttons and footer running off-screen (for example 844x390 and 667x375).
- **Automation and docs:** new `tools/badge-check.mjs` permanent layout check, new `tools/publish-pages.mjs` (`npm run publish:pages`, with `--dry-run`) that builds, publishes `gh-pages` and waits for the live asset names, new unit tests (158 total in 14 files), README, KNOWN_ISSUES, TESTING, AGENTS and MEMORY updated. The live sites were not updated in this session; changes are uncommitted.
- **Not changed:** real audio listening, real graphics/Safari testing and a long human balance play test still need a person. The short landscape toast overlap was fixed in session 42.

## Done in the v1.0 cycle (2026-12-22, session 42) — Short landscape toast, full smoke run and deploy

- **Short landscape toast:** on screens wider than 760 px and 560 px tall or less in landscape (for example 844x390), the top HUD pills are 34 px high, the now-playing bar is 30 px at top 44 px, and toasts sit at 82 px, below the HUD and now-playing bar and clear of the level pill and tutorial. Toasts on desktop and portrait tablets still sit at the top center (KNOWN_ISSUES item 11).
- **Checks:** `node tools/badge-check.mjs` passed 61 / 61 checks (toast now checked against the top HUD, now-playing bar and tutorial); `node tools/smoke.mjs` passed 118 / 118 checks with 0 console errors (first full run since session 29); 158 / 158 unit tests; build OK. Toast screenshots at 844x390 and 667x375 viewed.
- **Publish:** committed as `da47e76` on `master` and pushed (Netlify rebuild), then `npm run publish:pages` published `gh-pages` as `0a1d1de`. Both live sites were checked serving the new assets: live Netlify passed 48 / 48 checks with the real badge and live GitHub Pages passed 61 / 61 with the simulated badge. The home-page stylesheet loading race in `tools/badge-check.mjs` was fixed and the rerun passed (see MEMORY session 42).

## Next — v1.0 "Full Chorus"

1. **Listen and tune audio** on real speakers and headphones: loudness across voices and themes, timing when the tab is in the background, iOS and Android audio start.
2. **Test on real devices**: real graphics cards, Safari/iOS, Firefox, Edge and low-end Android, plus the live Netlify badge and phone notch/home bar. Adjust the quality levels and effects for weak devices.
3. **Human play test and balance**: early game (level 2 to 12), late island costs, breed timers, evolution essence and fragment rates, event point rates.
4. **More play-test steps** for the systems not yet clicked through: evolution, kitchen meals, generators, Star Stall, event offers, nursery hatch, Circle gifts.
5. **Small fixes left**: on desktop and portrait tablets a toast sits at the top center and can cover part of the top HUD or now-playing bar for about 3.5 s.

## Later — v1.1 and more

- **Real cloud save and accounts** behind `Game.exportSave`/`importSave` and the load/save hooks in `state.ts`. Optional sign-in. Offline first, then sync.
- **Real social backend** for the Helios Circle: shared composer profiles, song codes that open a playable island, real leaderboards, report tools.
- **Optional rewarded ads** (never required, never pay-to-win) as an opt-in hook for bonus food or event currency, behind age settings. All game items stay free to earn without ads.
- **More store-ready builds**: browser installable app (service worker) for offline web play, macOS/Linux or Microsoft Store packages, automatic updates.
- **More content**: more islands (12 to 15), more species per family, more hidden recipes, more event cycles per year, seasonal skins.
- **Music upgrades**: export a saved mix to a WAV file, solo a voice from the journal, more backing themes, a shared song browser on the real backend.
- **Translations**: move text into string tables, support right-to-left layout, add more font size steps.
- **More access**: colour-blind element palettes, full keyboard and gamepad control, screen-reader notes for 3D changes, less camera shake.
- **More automated tests**: multi-island play run, save-migration test files, a performance budget check.
