# Known issues and limits

This list is honest. Items marked "not verified" are not known bugs. They are things the build process could not confirm.

## Not verified

1. **Audio was never heard.** The music engine passes 18 unit tests with fake Web Audio. It ran in headless Chrome with sound off. Mix balance, loudness and tone for the 33 voices, 10 themes, the 7 harmony intervals, the drum rhythm echo and the alternative voices were never listened to. Expect tuning.
2. **The renderer was seen only in headless Chrome with software WebGL (SwiftShader)** at 1440x900 and 390x844. Real graphics cards, Firefox, Safari, Edge and real phones or tablets were not tested. Frame rate, shader support on older mobile chips and memory use on low-end devices are unknown.
3. **iOS Safari audio unlock** (start audio on the first tap) is coded but not tested on a real device.
4. **Balance** was set by analysis and one automated loop. Late-game costs, drop rates, evolution costs and the 8-hour offline cap were not play-tested for hours. The numbers are in `src/data/` and `src/game/rules.ts`.
5. **Some systems are not clicked through in the play test**: evolution, cooking meals, generators, the Star Stall, event offers, the nursery hatch path and Circle gifts. They are covered by unit tests and code reading only.

## Simulated or not for release

6. **"Helios Circle" social is a local simulation.** The 10 composers, their songs, ratings, gifts and the leaderboard are in `src/data/social.ts` and the local save. There is no server, no real players and no live visiting.
7. **Cloud save is export and import only.** Save codes (base64 JSON) move a save to another browser or device. There is no account, server backup or automatic sync. If the browser data is cleared, the save is gone unless you exported a code.
8. **The money model is simulated.** Gems and cosmetic skins use currency earned in the game. There is no real payment provider, store link or ad code. There is no age gate or parental control.
9. **"Visiting" a composer** plays their mix as an audio override on your own island. You do not move to a separate island scene.

## Small bugs and annoyances

10. **The mobile nav bar** now has 7 tabs and all 7 fit at 390 px wide. On very narrow screens (under about 340 px) the dock still scrolls sideways with an edge fade and keeps the active button in view.
11. **Toasts can cover part of the top HUD for about 3.5 s.** On phones the top HUD is one row, so toasts sit below it. They can still overlap the now-playing bar or, on desktop, a panel header.
12. **Panels redraw when their text changes** on a state tick (for example coin totals). Scroll position is kept. Hover or focus on a button can be lost if state changes at that moment. The nav bar and banner are cached to stop this. Panel buttons redraw only when their HTML really changed.
13. **No fallback without WebGL.** If the browser has WebGL off, the game shows a short note on the boot card. There is no 2D mode.
14. **Offline coins stop at 8 hours.** Offline time pays pending habitat coins. Farm crops, generators and eggs keep their own timers, with the same cap where it applies.
15. **Events follow the calendar.** On the build date only Aurora Solstice is live (1 Dec to 5 Jan). Emberfall, Bloomtide and Suncrest appear only in their own windows, so their shops and recipes sleep at other times.
16. **English only.** There is no translation layer. Text lives inline in TS files.
17. **One large JS file** (~1,186 kB, 315.1 kB gzip), mostly Three.js and the 129-species data. CSS is 43.3 kB. No code split and no lazy load.
18. **Island travel takes 1 to 3 seconds** while the 3D island loads (longer on slow software rendering). The Islands panel stays open until the load finishes.

## Simple by design

19. There are a modest number of events, Star Stall items and skins: 15 event creatures, 5 skin species, 4 events, 30 story quests, 25 achievements. In most cases the data format takes more content without code changes.
20. **Harmony is on by default for every creature.** Each species sings its own harmony, so a crowded island has more notes than before. The player can set Harmony to Off (or another interval) for each character in Sounds. The default balance was not checked by ear.
20. There is no live multiplayer, chat, real player trading, groups or PvP.
21. There is no installable app (no service worker). To play without a network, serve `dist/` on a local server. "Offline play" in the game sense (you leave and come back) works by timestamps.
22. There is no gamepad support and no full keyboard-only mode. Keys cover Esc, R, Enter and focusable buttons and sliders.

## Changed on 2026-12-19 (session 21)

- **Band members walk to the stage:** adding a creature to a stage band now makes it walk from its home (or plaza) spot around buildings to the front steps, climb onto the platform, then face the front and perform. During the walk it has `onStage = false` and `walking = true` in `renderer.layoutSnapshot()`. A creature already on the stage walks across the platform when its slot changes. Leaving the stage still returns the creature to its home spot.
- **New pure helpers:** `findWalkPath` (shortest path around padded footprints), `stageApproach` (free spot in front of the steps) and `insideRect` in `src/render/collision.ts`. `STAGE_RAMP` sets the climb distance (1.0 unit).
- **Tests:** `tests/stage.test.ts` (16 tests), 1 new smoke check (new band members are walking before they stand on the stage; the layout check waits for the walk to finish).

## Changed on 2026-12-19 (session 20)

- **Creatures no longer clip into buildings:** each non-stage creature is pushed out of every building footprint every frame, habitat ring anchors stay 1.0 unit outside the walls, and wander targets avoid buildings. Before this, creatures wandered up to 0.85 units around their anchor and into nearby buildings.
- **Moonlit Stage band:** the existing Moonlit Stage (`deco_stage`) is now a real stage. Its card has a band list (up to 3 creatures) and an "Add a performer" picker. Band members stand on the stage platform in their places, face the front and play with the island song. Band members keep their home, coins and voice. A breeding parent leaves the band; moving a creature to the collection or to another island removes it from the band.
- **Save format:** `PlacedBuilding.band` is optional. Older saves load without changes; `migrateSave` drops band entries for creatures that no longer exist or appear twice.
- **New test helper:** `renderer.layoutSnapshot()` returns creature positions and building footprints for the smoke test.

## Changed on 2026-12-19 (session 19)

- **Home page and static pages:** the site root is now a Home page (`index.html`) with links to **Lore** (`lore.html`), **Play Game** (`play.html`) and **How Tos** (`how-to.html`). The game moved from `index.html` to `play.html`. Old links to the site root now open the Home page; press Play Game to start. `play.bat` opens the Home page and says so.
- **Build output:** `dist/` now holds four HTML pages, the game CSS/JS and a separate 7.7 kB site stylesheet. The game bundle size did not change (~1,186 kB, 315.1 kB gzip).

## Changed on 2026-12-19 (session 18)

- **Creature hover tag:** moving the mouse over a creature on the 3D island now shows a small tag with its name (nickname or species name) and level next to the cursor. It hides when the mouse leaves the creature, when a panel or dialog opens, while placing or moving a building, and on touch screens (no hover). The tag is a DOM element (`#hover-tip`), so it stays sharp at every zoom level.

## Changed on 2026-12-19 (session 17)

- **One egg per pair at a time.** While an egg from the same two species is on the way (a breeding job or a nursery egg, in either slot order), the pair cannot start again. The breed preview shows a note instead of the Start button, and `startBreed` refuses it without taking coins. The note names the offspring when the player already knows that species ("Their egg on the way is Mosshorn."); a new discovery stays a surprise. After the egg is hatched, the pair can breed again. Old saves have no parent species stored on a pending job or nursery egg; for a job the game looks the parents up by creature id, and a nursery egg from an old save is not matched until it hatches.

## Changed on 2026-12-19 (session 16)

- **Parent order changes the breeding chances.** Slot A now leads the song: every candidate's weight gets a stable tilt (x0.75 to x1.35) from the ordered pair (A, B, child). A x B and B x A show the same offspring with different percentages, and the random pick can give a different child. Before, swapping the parents gave the same chances. Note: a pair with only one possible offspring (100%) stays at 100% in both orders. Hidden species still show as "Mystery discovery!" with their real percentages.

## Changed on 2026-12-19 (session 15)

- **Quest list order:** in every quest tab (Story, Daily, Weekly, Festival) and in Achievements, quests that are ready to claim now sit at the top of the list, followed by quests still in progress. Before, only the Story tab sorted, and Daily, Weekly, Festival and Achievements kept the game order.
- **Claimed tab:** claimed quests and claimed achievements no longer stay in their lists. They move to a new **Claimed** tab at the end of the Quests panel, grouped by type (Story, Daily, Weekly, Festival, Achievements). The tab label shows the count, for example "Claimed (1)".

## Changed on 2026-12-19 (session 14)

- **Upgrades now say what they do:** the building card has an "Upgrade to level N gives:" box with before → after values, and the button shows the next level. Before this, the card only showed the coin cost.
- **Upgrades that gave nothing now give a benefit:** breeding structures and nurseries had no level effect; they now cut breeding and incubation time by 10% per level (max -20%). Farm and kitchen yield now rises by +1 per plot on every level (before, level 2 and level 4 gave no yield gain).

## Changed on 2026-12-18 (session 13)

- **Land expansion benefits:** an expansion now gives +5% island coins per level (max +20%) and 60 Conductor XP, not only tiles. Locked land is wild and darker, and the next plot always glows as gold tiles.
- **Habitat coin badge:** a floating coin icon with the amount shows above each habitat with coins ready. Tap it to collect with the coin sound. The badge is drawn with `depthTest: false`, so it stays readable above tall buildings and can be tapped even if a tall object stands in front of the habitat.

## Fixed on 2026-12-18 (fourth session)

- **Flicker in farm and breeding cards and panels.** The game redraws a card or panel when its text changes, and timers change every second. Each redraw replaced the element and replayed its open animation (fade and slide), so the card or panel blinked. Now a redraw of the same sheet or panel gets a `still` class (no animation) and keeps its scroll position. A newly opened sheet or panel still plays its open animation once.

## Changed on 2026-12-18 (third session, sound-first simplification)

- The nav bar has 7 tabs (Island, Creatures, Breed, Sounds, Build, Quests, More). Market, Events, Circle and Settings moved into the More hub. Any old screenshot or note that shows 10 tabs is out of date.
- The top HUD shows only Coins, Gems and total Food. Stars, fragments, essence and event currency still exist and show inside their panels.
- The Build panel has 5 tabs (All, Homes, Breeding, Food, Extras) instead of 11.
- Fixed: the Mix button on the now-playing bar was clipped to "Mi"; on phones the level pill and now-playing bar overlapped. Now the phone top HUD is one row (island name, level badge, 3 resource pills) with the now-playing bar below it.
- A creature's card on the island no longer has the Voice (audition) button. Audition is in the creature's Details card and in the Sounds panel.

## Fixed on 2026-12-18 (second session)

- Settings switches (large text, high contrast, reduce motion, particles, tips) did nothing because they used `data-toggle` and the click handler only looked for `data-act`. Now handled in `Ui.handleToggle`.
- `Game.collectAll()` (the main "Collect" button and the welcome-back "Collect" button) showed the "Collected N coins" toast but did not add habitat coins to the balance. Fixed and covered by the play test.
- Mobile: toasts moved below the top HUD on phones; nav bar fades at the scrolled edge and keeps the active button in view.
