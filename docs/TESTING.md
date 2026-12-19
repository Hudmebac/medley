# Testing

Last run: **2026-12-19** on Windows (Git Bash), Node 24, Chrome 159 (headless, software WebGL by SwiftShader).

## Summary

| Check | Command | Result |
|---|---|---|
| TypeScript check | `npx tsc --noEmit` | **PASS** — 0 errors |
| Production build | `npx vite build` | **PASS** — 4 pages (index, play, lore, how-to); game CSS 43.33 kB (gzip 9.94 kB), site CSS 7.68 kB (gzip 2.47 kB), game JS 1,197.39 kB (gzip 318.85 kB) |
| Unit tests | `npx vitest run` | **PASS** — 104 / 104 tests in 8 files |
| Headless play test | `node tools/smoke.mjs http://127.0.0.1:4173/` | **PASS** — 116 / 116 checks, 0 console errors |

## Unit tests (vitest, Node)

- `tests/audio.test.ts` — 18 tests: voice and theme lists are complete, harmony intervals stay above the note and inside the scale on every island, channel build, mix math, mute and solo, preview, SFX, snapshots.
- `tests/breeding.test.ts` — 17 tests: content check (129 unique creatures: 114 base + 15 event, unique names, valid elements, voices and models), favourite foods, decorations and islands are real, every event creature has an event recipe and is listed in its event, recipe links, element rule and probabilities, same-species block, block reasons, three-element gate (`needs_fusion` in a nest, works in a Fusion Chamber), event recipe only with the event active, rarity cap, seeded outcome is repeatable, null for a blocked pair, parent order changes the chances (A x B and B x A share the species pool, each chance is valid and sums to 1, the same order is repeatable, swapped order gives different chances and can pick a different child with the same seed), pending pair message (names the offspring only when the player knows that species), timers and costs (structure and nursery levels shorten breeding and incubation time), discovery bonuses by rarity.
- `tests/rules.test.ts` — 25 tests: XP curve and titles, starter reaches level 2 after the welcome quest, habitat capacity growth, element fit, appeal and silo caps, feeding (favourite gives double XP, level-up, max level, mood decay, hunger penalty), 8 h offline coin cap, happiness and income, generator fill and cap, farm yield (rises on every level), evolution requirements and stage-5 null, placement check (free, occupied, outside, locked), next-expansion cells become buildable after an expansion, footprint centre and rotation, favourite food links, chorus bonus (distinct unmuted roles, muted voices ignored, cap, pending habitat coins and income change when a voice is muted), land expansion bonus (+5% per expansion, cap +20%, pending habitat coins and island income rise after 4 expansions), and building upgrades (every upgradable building has a real before → after change on every level and none at max level; concrete values for habitat, farm, nest, nursery, generator and silo).
- `tests/stage.test.ts` — 16 tests: the Moonlit Stage is a stage with 3 band places and other buildings are not stages; `bandMembers` keeps slot order, drops missing and duplicate creatures and caps at the slots; a habitat has no band; save migration drops missing or duplicate band entries and keeps a creature from the collection; the front stage place stands on the platform and faces the front; all three band places stay inside the 3x3 footprint at every rotation and follow the building rotation; the approach spot waits in front of the steps outside the padded footprint at every rotation; a clear walk goes straight to the goal; a walk around a building stays outside the padded footprint and ends at the goal; a walk past a building stops outside the wall; a walk from a wall edge steps clear and goes around the building; a footprint matches the rotated block; padded footprints block points and push-out moves a creature to the nearest free side, leaves free creatures alone and fills no gap between two flush buildings.
- `tests/voices.test.ts` — 8 tests: every synth voice has one style with a name, icon and blurb; `isVoiceId`; `isPitchedVoice` matches the unpitched drum/percussion list; every species can keep its original voice (listed first, then its alternative, no duplicates); every species has its own harmony (all 7 modes used) and its own alternative voice (valid, different from the original, in its choices); `resolveHarmony` (species default, player choice, off) and harmony labels/intervals; compatible choices (drums and percussion get matching sounds, pitched roles never get unpitched voices); `effectiveVoice` and `creatureMusicWithVoice` keep the role and pattern data and swap only the voice.
- `tests/icons.test.ts` — 5 tests: 152 unique glyph names all draw valid SVG; every element, food, voice style and theme has its own glyph; archetypes, buildings, nav tabs, panels, events, gifts and avatars use known glyphs; old emoji values still map to glyphs; UI source files contain no emoji.
- `tests/site.test.ts` — 4 tests: the Home page links to Lore, Play Game and How Tos and does not load the game; the game shell lives on `play.html` and loads `main.ts`; the Lore and How Tos pages load `src/site.css`, link to all four pages, list the ten islands and the guide anchors; the three static pages contain no emoji.
- `tests/state.test.ts` — 11 tests: new game defaults, clone, export and import code round trip (with songs and unicode names), sound lab settings (`tempoOffset`, `pitchShift`, `swing`), creature harmony and song harmony survive save codes, bad and cut-off codes rejected, partial old save migration, cleanup of bad assignments and island fallback, save/load/wipe with a fake localStorage, bad main save falls back to the backup.

The line "Primary save could not be read, trying backup" printed once during the state test run is expected output from the bad-save fallback test.

## Headless play test (`tools/smoke.mjs`)

Uses `puppeteer-core` with the local Chrome (`C:/Program Files/Google/Chrome/Application/chrome.exe`; set `CHROME_PATH` to change it). It opens the site root (the Home page), checks the static pages, clicks **Play Game** to open `play.html`, clears the save, starts a new game, plays the tutorial path and the main systems, and checks state through `window.__helios.game`. It runs on `npm run preview` (the built `dist/`) and writes screenshots and `report.json` to the system temp folder (`%TEMP%/helios-smoke`).

### Phase 1 — Home page, tutorial loop and panels (46 checks)

1. Home page links to Lore, Play Game and How Tos (all three `href`s and labels are present).
1b. Lore page loads in a second tab with "The Lore of Helios", the ten island cards and the site links; the How Tos page loads with "How Tos", 11 sections and over 2000 characters of text.
2. The Play Game link on the Home page opens the game (`play.html`) and the title screen draws.
2b. New game starts on Verdant Valley: 2 creatures, 2 buildings, 3 audio channels, canvas 1440x900.
3. Quests panel (6 checks): the panel has a Claimed tab; the claimable Welcome quest is first in the Story list; claiming it sets `q_welcome` claimed; it leaves the Story list and the Claimed tab label shows "Claimed (1)"; the Claimed tab shows the quest with a Claimed chip and no Claim button; a finished daily quest moves to the top of the Daily list.
4. Feeding Pipmoss from the tutorial button works (feed count 1, Pipmoss XP 22). Food counts show in the basket pill (basket icon + 8) and the feed list ("In your basket: 8 food in total", "Sunberry 6 left"), and go down by 1 per feed (basket icon + 7, "Sunberry 5 left") (2 checks).
5. Conductor reached level 2.
6. Breeding nest placed in placement mode at (5,6).
7. Parent order changes the chances: the Pipmoss x Thumpot preview is read, the parents are swapped (Thumpot x Pipmoss) and the preview shows the same species pool with different percentages. The pair is put back and the breeding job starts (Pipmoss x Thumpot, both parents free after 10 s) (2 checks). While the job is on the way, `pendingPair` finds the child in both slot orders and not for another pair; `startBreed` with the swapped pair is refused with "already paired Pipmoss and Thumpot", takes no coins, and the message hides the unknown offspring name (2 checks). After the hatch, `pendingPair` is null again, so the pair is allowed (1 check).
8. Egg hatched with the discovery overlay (1 hatch, 3 creatures, 3 species discovered).
9. Hatchling gets a habitat (`autoAssign`). 2 creatures on the island.
10. Song saved to the songbook (1 song).
11. Solo turns on for a channel.
12. Island style switched to `drumcircle`.
13. Song share code made.
14. Sounds panel shows the Chorus Bonus line and the voice tiles (2 checks: chorus text and presets present; the nav bar has 7 tabs with Sounds highlighted).
15. Preset "Band only" mutes every creature voice and keeps backing; preset "All on" turns every channel back on and counts as mix changes (2 checks).
16. The "Find Your Sound" quest tracks mix changes.
17. Own sound per character (4 checks): the sound picker opens with voice groups; Pipmoss takes the Flute voice and the channel spec and button label change; a second character takes Chimes, so two characters sing with different sounds on one island; "Back to the original voice" restores the species voice; the **Alt** button switches Pipmoss to its species alternative voice (Flute) and shows it as pressed.
18. The More hub lists Market, Events, Circle and Settings; the four panels open from it.
19–25. Panels draw: islands, market, events, circle, settings, breed, build.
26. Journal shows 40 locked species cards.
27. Creature detail shows the evolution path.
28. Save survives a full page reload: songs, hatches, discoveries, coins, buildings, style and level are the same.
29. No console errors and no page errors.

### Phase 2 — more systems, real mouse clicks, save data (70 checks)

31. A real mouse click on the 3D Nature Grove selects it and opens its sheet ("Verdant Grove Lv 1 / 5").
32. A real mouse click on empty ground deselects the building.
33. Market: buying Sunberry adds 1 food and spends coins.
34. A real mouse click on the 3D Meadow Farm selects it.
35. Farm: "Plant all" fills the 3 plots.
36. Harvest (after the crops are moved forward in time) gives 6 Sunberry and clears the plots.
37. The `R` key rotates the placement preview (0 -> 1); Cancel leaves placement mode (2 checks).
38. Move a built item (3 checks): Move starts in placement mode at the item position; a real mouse click on the island slides the preview to the chosen cell (mouse hover moves the ghost, the click confirms); the item lands on the new spot and is selected again.
39. Camera (4 checks): the camera pad has 7 buttons and moves the view; zoom in makes two cells look further apart; an arrow key pans and Home resets the view; Find on island closes the Creatures panel, selects the creature and opens its card.
40. Upgrades (6 checks): the Verdant Grove sheet shows "Upgrade to level 2 gives: Coins from each resident +0% → +15%" and "Resident slots stay at 3. The next slot opens at level 3."; Upgrade raises it to level 2, the toast repeats "Coins from each resident: +0% → +15%" and the sheet now shows "Upgrade to level 3 gives: … Resident slots 3 → 4"; the Meadow Farm sheet shows "Yield per plot ×2 → ×3", upgrading raises it to level 2 and the sheet shows "Yield per plot: ×3"; the breeding nest sheet shows "Breeding time Normal → -10%".
41. Habitat coin badge (6 checks): the starter habitat shows a floating coin badge with the collectable amount, and the HUD Collect button shows the same amount; a real mouse click on the badge pays the coins (plus a few seconds of new coins) and raises the collected total; the coin sound plays on a running AudioContext (`playSfx('coin')` recorded); the badge hides or drops after collecting; the habitat card's Collect button also pays coins, plays the coin sound and hides the badge.
41b. Creature hover tooltip (2 checks): a real mouse move to the screen point of Pipmoss on the island shows the hover tag with "Pipmoss" and "Lv N" (the creature's level); moving the mouse off the creature hides the tag.
42. Land expansion play test (7 checks): the 16 next-expansion gold tiles glow with no tap and 64 locked cells show wild patches; a gold tile is on screen; a real mouse click on a gold tile opens the expansion sheet with "+16 tiles", "+5% island coins" and "Land bonus after +5% coins"; Expand buys the expansion for 600 coins; 16 wild patches clear and the gold tiles move to the next 16 cells; a flowerbed can be placed on the freshly unlocked cell; the Islands panel shows "Tiles open: 96 / 144", "Land bonus: +5% coins" and "Next expansion: +16 tiles and +5% coins".
43. Ember Highlands unlocks when coins and level are enough.
44. Travel loads Ember Highlands and closes the Islands panel; travel back to Verdant Valley works (2 checks).
45. Settings switches for large text, high contrast and reduced motion: each turns on (HTML class, saved setting, switch state) and off again (6 checks).
46. Export makes a save code (~8,000 characters).
47. Import asks for confirmation before replacing the save (2 checks): the confirmation dialog appears, then Import restores the exported save (coins, level, 1 expansion) and closes the panel; the next-expansion gold tiles are back on screen after the reload.
48. Offline: after the save is set 2 hours back, Continue shows the welcome-back modal with ~270 coins waiting.
49. Collect credits those coins and closes the modal.
50. Build menu (4 checks): the 5 tabs show item counts; typing `nest` in the search box filters the cards to Cozy Breeding Nest and keeps the text and cursor in the box; an unknown word shows a friendly empty state; **Can build now** shows only affordable, enabled buildings.
51. Sound lab (6 checks): the tempo slider adds 12 BPM and the engine snapshot follows; the pitch slider raises the island key by 3 semitones and the label shows the new key; the beats slider sets heavy swing (35%); every creature sings its own harmony by default (the picker starts on "Own: …" and the channel spec has a harmony); the harmony picker sets Pipmoss to "3rd above" in the creature and in the channel spec; Reset returns tempo, beats and pitch to the island defaults.
52b. Stage band (5 checks): the Moonlit Stage is placed from the Extras tab; the stage card's "Add a performer" picker lists free creatures; creatures join the band and the card shows "Band N/3"; the renderer layout snapshot shows the new band members walking (`walking`, not on the stage yet); after they reach the stage (the test polls for up to 180 s because headless software WebGL runs at about 2-3 fps and one test path is about 22 units long), the snapshot shows every band member on the stage footprint (`onStage`, not walking) and no other creature inside any building footprint.
52. Same pair on the way (4 checks): a Hatchling Nursery is placed; the Pipmoss x Thumpot pair can start again after the first child was released; the job is moved forward in time so the egg moves into the nursery and the nest is idle; picking the same pair in the nest now shows the "You already paired Pipmoss and Thumpot…" note (naming the offspring when that species is known, hiding it otherwise), with no Start button; `startBreed` with the swapped pair is refused with the same message.

Screenshots checked in this run: Home page (three link cards: Play Game, Lore, How Tos), Lore page (header, "The Ten Islands" island cards), How Tos page (contents chips and sections), title, island start (wild locked land and pulsing gold tiles visible), quests panel (Story tab with the Claimed tab, First Steps at the top with a Claim button, and the note "Claimed quests move to the Claimed tab"), feed card, placed nest, breeding pair preview (with the note that Parent A leads and swapping A and B gives different chances), breeding, egg, discovery, creature list, islands, market, settings, journal, creature detail, Sounds panel (desktop), Band only preset, voice picker (open), More hub, build panel (5 tabs), canvas-picked grove sheet with the "Upgrade to level 2 gives" box and the coin badge above the habitat, placement preview, moved farm (new spot), camera pad with Find on island, habitat coin badge with amount, creature hover tag (33b-hover-creature.png: "Pipmoss" and "Lv 1" next to the cursor over the creature), expansion sheet with tile and +5% coin bonus, flowerbed placed on freshly unlocked land, Islands panel with tiles open, land bonus and next expansion, Ember Highlands, large-text mode, high-contrast mode, welcome-back modal, build panel with search and Can build now, Sounds panel with the Tempo, beats & pitch card and harmony pickers, mobile HUD (390x844, 7 tabs, one top row) and mobile Sounds panel. The breed panel with the same pair on the way (36-breed-pair-pending.png) shows the warm note "You already paired Pipmoss and Thumpot…" instead of the offspring list and Start button. The stage screenshots (36b-stage-placed.png, 36c-stage-band.png with the band list on the stage card, 36d-stage-layout.png with the band on the platform after the walk) were also checked. A separate quick check opened the Claimed tab after claiming First Steps: the label shows "Claimed (1)", the quest is under a Story heading with a Claimed chip and no Claim button. All screens use the new sun-seal SVG icon set (no emoji). A separate icon sheet (152 glyphs at 44 px) was also checked. The voice picker shows the Alt button and the ◆ alternative chip, the harmony picker shows "Own: 3rd", the creature detail shows the voice, alternative and harmony chips, and the journal shows 3/129 species. They showed a clear, consistent UI over the 3D island.

Notes on method:
- Canvas picking checks use real `page.mouse.click` at screen points computed by `renderer.gridToScreen` (a small helper added for tests). Title buttons and the reload steps also use real mouse clicks.
- Buttons inside panels are clicked with DOM `.click()`. Cause: panels redraw when state changes, and that breaks the element handle Puppeteer holds between two steps. The click helper waits with `page.waitForFunction(..., { polling: 100 })` (timer-based). The page can freeze for several seconds in software WebGL while a blurred overlay is open, which made the save-import confirm click flaky. If the wait times out, the helper tries a direct DOM click in `page.evaluate` (which waits for the main thread without a short timeout) and only then reports the DOM state of the target.
- To reach late-game screens quickly, the test adds coins and XP through `window.__helios` (for example to unlock the second island) and moves farm `readyAt` into the past for the harvest check. This is test-only; it does not change the game.
- The offline check changes `lastSeenAt` and `lastCollect` in the stored save and disables the page-unload autosave for that one reload, so the 2-hour gap is real to the game code.
- The browser ran with `--mute-audio` and no sound device. The play test checks audio **state** (channels, solo, style, save and play). For the coin badge it also wraps `window.__helios.audio.playSfx`, records the SFX names and checks that the AudioContext state is `running`. It does not check how the music or sound effects sound.
- Canvas checks for the coin badge and the gold expansion tile use real `page.mouse.click` at points computed from the renderer (badge sprite projected through the camera; gold cell via `gridToScreen`).
- The mobile step changes to a 390x844 touch viewport. Chrome reloads the page when that mode changes, so the script continues the save again.

## Not verified yet

- Sound quality, loudness balance and tone by ear. No person listened to it. This includes the new tempo, beat swing, pitch shift, the 7 harmony intervals, the rhythm echo for drum voices, the alternative voices and the coin collection sound: the test checks state, labels, the SFX call list and the engine BPM snapshot, not the sound.
- Creature movement around buildings, the walk from home to the stage and the stage performance were checked only in headless Chrome (push-out every frame, path walk, screenshots) and with unit tests for the footprint, path and stage-spot maths. Long play sessions on real devices, and the look of creatures sliding along a wall, climbing the steps or standing on the stage on real hardware, were not reviewed.
- The floating coin badge, the wild locked land and the pulsing gold tiles were seen only in headless Chrome screenshots (SwiftShader). Real-device legibility of the badge on small screens was not reviewed.
- Visuals on a real graphics card, other browsers (Firefox, Safari, Edge) and real phones or tablets. Only headless Chrome with SwiftShader at 1440x900 and 390x844 was checked.
- Long play sessions, balance over hours, all 10 islands and all 129 species in normal play. The rules tests cover the logic. The play test covers one full loop plus selected systems on a second island (travel only; no building on Ember Highlands).
- The offline modal after a real gap of 30+ seconds, and sleep/resume on a real device.
- Audio unlock on real iOS Safari and Android Chrome.
- Evolution, cooking meals, generators, the Star Stall, event offers, the nursery hatch path and the Circle gifts are not clicked through in the play test (unit tests and code review only).
- Upgrading a breeding structure or nursery while a job or egg is in progress (the timer shortens at once) is covered by code review only. The play test checks the upgrade preview text, the upgrade toast and the farm yield upgrade; unit tests check the structure and nursery time bonuses.

## Manual checklist (before release)

1. Run `npm run dev`, open `http://127.0.0.1:5173`, allow sound, press "Begin your journey". The title fades out and music starts.
2. Drag, zoom and pan the island. Click a creature and a building. Check the selection sheet.
3. Play the full tutorial. Each step must move on. "Finish tutorial" must work.
3b. Open Quests. A finished quest sits at the top of its tab. Claim it: it leaves the list and appears in the Claimed tab with a Claimed chip.
4. Open every nav panel (Market, Events, Circle and Settings are in More). Resize the window and try a phone size. Check the nav bar and the top HUD on a phone.
4b. In Sounds: tap a voice to mute and unmute it, try the three presets, solo a voice, check the Chorus Bonus changes when a voice type is muted. On the island, mute and solo a creature from its card.
4c. In Sounds: press the sound button on a character, pick a different voice style and listen. Give a second character a different style. Reload the page: both characters must keep their own sounds.
4d. In Sounds: move the Tempo, Beats and Pitch sliders and listen to the whole island follow. Pick a Harmony (3rd / 5th / Octave) for a singing character. Press Reset. In Build: type in the search box and tap Can build now.
5. Breed a second egg. Let it move to a nursery. Hatch it from the nursery.
6. Try the event recipe during Aurora Solstice (Snowkit + Glowmoth -> Flurrim) if you own those creatures.
7. Save a song. Reload the page mid-song. Continue and play the saved song. Share a code and import it in a second browser profile.
8. Export a save code, reset the game, import the code back.
9. Check Settings: volume sliders, quality, reduce motion, large text, high contrast, tips.
10. Close the game for more than 1 minute and continue. The welcome-back modal must show and coins must be added.
11. Let a habitat gather coins for a minute: a gold coin badge with the amount appears above it. Tap the badge and hear the coin sound; check the coin total and the gold sparkle. Try the habitat card's Collect button and the top-left Collect button too. Tap a glowing gold tile, check the +5% coin bonus text, expand, confirm the wild land opens and a new building can be placed on the new cells.

## Run the play test again

```bash
npm run build
npm run preview &          # 127.0.0.1:4173
npm run smoke              # or: node tools/smoke.mjs http://127.0.0.1:4173/ <screenshot-dir>
```
