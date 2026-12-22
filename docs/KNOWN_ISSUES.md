# Known issues and limits

This list is honest. Items marked "not verified" are not known bugs. They are things the build process could not confirm.

## Not verified

1. **Audio was never heard.** The music engine passes 18 unit tests with fake Web Audio. It ran in headless Chrome with sound off. Mix balance, loudness and tone for the 33 voices, 10 themes, the 7 harmony intervals, the drum rhythm echo and the alternative voices were never listened to. Expect tuning.
2. **The renderer was seen only in headless Chrome with software WebGL (SwiftShader)** at 1440x900 and 390x844. Real graphics cards, Firefox, Safari, Edge and real phones or tablets were not tested. Frame rate, shader support on older mobile chips and memory use on low-end devices are unknown. The mobile bottom layout was checked in Chrome emulation at 360x640, 390x844, 667x375, 768x1024 and 844x390, but a real phone's notch, home bar and browser bars were not checked.
3. **iOS Safari audio unlock** (start audio on the first tap) is coded but not tested on a real device.
4. **Balance** was set by analysis and one automated loop. Late-game costs, drop rates, evolution costs and the 8-hour offline cap were not play-tested for hours. The numbers are in `src/data/` and `src/game/rules.ts`. The reworked breeding dynamics (ordered lead child, Twin Song, folded chords, echo fallback and counter-songs) are covered by unit tests and one smoke path; long-term discovery pacing and how satisfying the 75% / 86% lead odds feel were not play-tested for hours.
5. **Some systems are not clicked through in the play test**: evolution, cooking meals, generators, the Star Stall, event offers, the nursery hatch path and Circle gifts. They are covered by unit tests and code reading only.
5b. **The Windows installer was installed silently and the installed app was opened on the build machine, but the installer wizard was not clicked through by hand.** The folder picker, shortcuts and run-after-finish come from electron-builder's tested NSIS options. Real code signing, a real SmartScreen reputation check, and the desktop app on other Windows machines, graphics cards and screen readers were not tested. The desktop app was not listened to (audio was muted) and was run only on the build machine. The live Netlify site is now live at `https://heliosmedley.netlify.app/` and rebuilt from `master`; the hosted GitHub Release asset and the built `dist/` link/download were also checked.

## Simulated or not for release

6. **"Helios Circle" social is a local simulation.** The 10 composers, their songs, ratings, gifts and the leaderboard are in `src/data/social.ts` and the local save. There is no server, no real players and no live visiting.
7. **Cloud save is export and import only.** Save codes (base64 JSON) move a save to another browser or device. There is no account, server backup or automatic sync. If the browser data is cleared, the save is gone unless you exported a code.
8. **The money model is simulated.** Gems and cosmetic skins use currency earned in the game. There is no real payment provider, store link or ad code. There is no age gate or parental control.
9. **"Visiting" a composer** plays their mix as an audio override on your own island. You do not move to a separate island scene.

## Small bugs and annoyances

10. **The mobile nav bar** now has 7 tabs and all 7 fit at 390 px wide. On very narrow screens (under about 340 px) the dock still scrolls sideways with an edge fade and keeps the active button in view. When Netlify adds its "Powered by Netlify" badge iframe (`#nl-badge-frame`, 197x64 at the bottom right), the game measures the real badge height (`src/ui/badgeLift.ts` sets `--badge-h`; 66 px is the CSS fallback) and lifts the bottom UI on screens up to 900 px wide and on short landscape screens. The nav dock, title footer, selection sheet, tutorial, panel padding and all overlays (discovery, welcome-back, confirm) use the lift plus the phone bottom bar space (`env(safe-area-inset-bottom)`). Short landscape screens use a compact title and tutorial/card layout so they fit above the badge. The badge stays visible and the layout is unchanged where no badge is injected (GitHub Pages, desktop) or on wide screens. Real phones with a notch or home bar and the live Netlify badge in real Safari/Chrome were not tested; only Chrome emulation with a simulated 197x64 badge and the real Netlify badge at 390x844 were checked.
11. **On desktop and portrait tablets, a toast can cover part of the top HUD or the now-playing bar for about 3.5 s** (it sits at the top center), and on desktop it can cover a panel header. On portrait phones the top HUD is one row, so toasts sit below it and clear the now-playing bar by 4 px. On short landscape screens the top HUD is compact (34 px pills, 30 px now-playing bar) and toasts sit at 82 px, below the HUD and now-playing bar and clear of the level pill and tutorial (checked at 844x390 and 667x375 in headless Chrome emulation). Real phones and tablets were not tested.
12. **Panels redraw when their text changes** on a state tick (for example coin totals). Scroll position is kept. Hover or focus on a button can be lost if state changes at that moment. The nav bar and banner are cached to stop this. Panel buttons redraw only when their HTML really changed.
13. **No fallback without WebGL.** If the browser has WebGL off, the game shows a short note on the boot card. There is no 2D mode.
14. **Offline coins stop at 8 hours.** Offline time pays pending habitat coins. Farm crops, generators and eggs keep their own timers, with the same cap where it applies. A Farmhand works while the game is open (on the active island, and quietly on other discovered islands). Crops that ripen while the game is closed are harvested once on the next load and then replanted; the game does not simulate missed offline harvest cycles.
15. **Events follow the calendar.** On the build date only Aurora Solstice is live (1 Dec to 5 Jan). Emberfall, Bloomtide and Suncrest appear only in their own windows, so their shops and recipes sleep at other times.
16. **English only.** There is no translation layer. Text lives inline in TS files.
17. **One large JS file** (~1,266 kB, 339.3 kB gzip), mostly Three.js, the 129-species data and the procedural portraits. Game CSS is 56.2 kB; public site CSS is 23.5 kB. The Home page HTML is 39.3 kB (6.6 kB gzip) because six portrait SVGs are inlined as symbols so the page stays static with no script. The Windows installer is about 108 MB (Electron runtime plus the 1.5 MB app package). No code split and no lazy load.
18. **Island travel takes 1 to 3 seconds** while the 3D island loads (longer on slow software rendering). The Islands panel stays open until the load finishes.

## Simple by design

19. There are a modest number of events, Star Stall items and skins: 15 event creatures, 5 skin species, 4 events, 30 story quests, 25 achievements. In most cases the data format takes more content without code changes.
20. **Harmony is on by default for every creature.** Each species sings its own harmony, so a crowded island has more notes than before. The player can set Harmony to Off (or another interval) for each character in Sounds. The default balance was not checked by ear.
20. There is no live multiplayer, chat, real player trading, groups or PvP.
21. **The desktop app is Windows 10/11 (64-bit) only, and the installer is unsigned until you add a certificate.** There is no macOS, Linux, phone or Microsoft Store build, and no browser service worker (PWA), so offline play in a web browser still needs a local server; the desktop app itself plays fully offline. Without a code-signing certificate, Windows SmartScreen can show "Windows protected your PC / isn't commonly downloaded" for `Setup.exe` (the Download page explains More info -> Run anyway). Signing is wired in the build but was not tried with a real certificate. The installer is about 108 MB, too large for a normal Git repository, so it is hosted as a GitHub Release asset (`Helios-Medley-Setup.exe` on the latest release; `download.html` links to `https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe`). New installers are uploaded by `npm run dist` / `npm run release` when a `GITHUB_TOKEN` is set; the live Netlify build uses the link as soon as the page changes are pushed. The desktop app has its own save, separate from browser saves (move progress with save codes).
22. There is no gamepad support and no full keyboard-only mode. Keys cover Esc, R, Enter and focusable buttons and sliders.

## Changed on 2026-12-19 (session 36)

- **Farmhand now does every Food job:** a Farmhand used to harvest and replant ready plots on crop farms only, and kitchens and empty plots were ignored. Now a Farmhand tends every Food building on its home island (crop farms and kitchens). On crop farms it sows empty plots with the crop of the farm's first plot (or the farm's first recipe), harvests ripe crops, replants them and pays +1 coin per harvested crop. In kitchens it collects ripe meals and starts the first recipe in the kitchen's list whose ingredients are in the basket (spending those ingredients), paying +1 coin per collected meal. New pure helpers `isFoodFarm`, `canMakeRecipe` and `farmhandTend` in `src/game/rules.ts`; `Game.processFarmhands` applies the plan. Toast lists what happened (for example "Pipmoss harvested 6 Sunberry (+6 coins) · sowed 3 plots!" or "Pipmoss collected 2 Berry Tart (+2 coins) · started 2 Berry Tart!").
- **Cards and text:** every farm and kitchen card now shows the Farmhand note ("sows empty plots, harvests and replants crops, and cooks meals (+1 coin per crop or meal)") or none yet; job descriptions, details, toasts, README and how-to updated.
- **Tests/docs:** `tests/jobs.test.ts` is now 11 tests (4 new: `isFoodFarm`, `canMakeRecipe`, `farmhandTend` for crop farms and for kitchens) for 149 total in 12 files. DESIGN, ARCHITECTURE, TESTING, ROADMAP, README, how-to and MEMORY updated. The new sounds were not listened to (headless). The desktop installer was not rebuilt.

## Changed on 2026-12-19 (session 35)

- **Farmhands do not sing:** a creature with the Farmhand job used to stay in the choir (voice channel, mix, Chorus Bonus) even though its job was Farmhand. Now only Singers sing. `singsInChoir(c)` in `src/data/jobs.ts` (Singer or no job = true, Farmhand = false) is used by `buildChannels` (no voice channel), `computeMix`/`renderCreatureList` (not audible, sits on the island) and `chorusRoles` (no Chorus Bonus). This applies with or without a crop farm to tend. Changing jobs re-syncs the choir at once, clears a solo on that voice and says so in the toast. The island card shows "Not singing (Farmhand)" with voice and solo buttons disabled; Details and Sounds explain it and Sounds lists only Singers.
- **Each crop farm names its Farmhand:** every crop farm card now has a Farmhand note-box. It names the island's Farmhand(s) (with the breeding break note) or says "Farmhand: none on <island> yet" and how to set one. If a Farmhand lives only on another island, the note names it with that island.
- **Tests/docs:** `tests/jobs.test.ts` is now 7 tests (2 new: `singsInChoir`, Farmhand excluded from the Chorus Bonus and pending coins) for 145 total in 12 files. DESIGN, ARCHITECTURE, TESTING, ROADMAP, README, how-to and MEMORY updated. The silent Farmhand was not listened to (headless, sound off). The desktop installer was not rebuilt.

## Changed on 2026-12-19 (session 34)

- **Moonlit Bandstand is early and easy to find:** the old Moonlit Stage was locked at level 9 for 4,000 coins. The same building (`deco_stage`) is now the **Moonlit Bandstand**: open at level 1, 250 coins, Build -> Extras, music building with floating notes (Appeal +15 unchanged).
- **Bandstand Jam every 3 minutes:** a bandstand starts a 30 s jam for the first 30 s of every 3 min from when it was built (so placing one starts a jam at once). During a jam, every creature on the island (except band members, who stay on stage) walks quickly to a spot in front of the bandstand and faces it. The island backing band and ambience are muted for the jam, so only the creatures' own voices and instruments play; a banner and the card pill show the jam and the seconds left. The card has a **Start jam now** button and a countdown to the next jam. When the jam ends, creatures go back home and the normal mix returns.
- **Tests/docs:** `tests/stage.test.ts` is now 21 tests (5 new: bandstand def, `stageBuilding`, jam timing windows, jam spots at all rotations, back rows) for 143 total in 12 files. DESIGN, ARCHITECTURE, TESTING, ROADMAP, how-to, README, MEMORY updated. The jam audio was not listened to (headless, sound off). The desktop installer was not rebuilt for this change.

## Changed on 2026-12-19 (session 33)

- **Farm card fits without scrolling:** the selection card was too narrow and short (380 px wide, max height 520 px or 58vh) so farm and kitchen cards scrolled at 1366x768 and below and on phones. The card is now 440 px wide on desktop with a max height that reaches from just above the nav bar to below the top HUD, and on phones the bottom sheet can be up to 78vh high. Plot cards sit in one auto-fit row (4 plots fit), spacing and buttons are slightly tighter, and the ready status pill holds the **Harvest N ready** button. Notes, yield line and recipe buttons were shortened.
- **Result:** base farm, 4-plot Sky Orchard (growing and ready, with Farmhand and Granary) and 4-plot Banquet Hall fit with no scrolling at 1440x900, 1366x768, 1280x720, 1024x640 and at 390x844 phone size. The largest kitchen still needs about 39 px of scroll at 960x600. The tutorial card moves to the right when a selection card is open on desktop.
- **Tests/docs:** `docs/DESIGN.md` (card layout and Harvest button), `docs/TESTING.md` (new fit check section and build sizes), `docs/ROADMAP.md`, `MEMORY.md`. Unit tests stay at 138 / 138; full smoke not run again.

## Changed on 2026-12-19 (session 32)

- **Installer hosted on GitHub Releases:** `download.html` now links to `https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe`. GitHub serves the release asset named `Helios-Medley-Setup.exe` from the latest published release, so the live site (built from GitHub) can download the ~108 MB installer without storing it in Git. The release `v0.9.0` on `Hudmebac/medley` holds the 0.9.0 installer.
- **Build and upload:** new `tools/publish-installer.mjs` (GitHub REST API, creates or reuses the `v<version>` release, deletes the old stable-name asset, uploads the new file) and `tools/env.mjs` (loads ignored `electron-builder.env`). `npm run dist` uploads automatically when `GITHUB_TOKEN` or `GH_TOKEN` (Contents: Read and write) is set and stops with exit 1 if the upload fails; without a token it prints a reminder. `npm run release` uploads an existing `release/Helios-Medley-Setup-<version>.exe`. The old `public/download/` and `dist/download/` copies are gone; `release/` stays ignored.
- **Tests/docs:** `tests/desktop.test.ts` is now 8 tests (total 138 in 12 files) covering the link matches `installerDownloadUrl()`, the build publishes, release creation/asset replacement/upload with a fake fetch, no-token refusal, and env file loading. `tests/site.test.ts` checks the new absolute link. README, DESIGN, ARCHITECTURE, TESTING, KNOWN_ISSUES, ROADMAP, AGENTS, MEMORY updated.

## Changed on 2026-12-19 (session 31)

- **Windows desktop app and installer:** new Electron shell `desktop/main.cjs` serves the built game from `app://helios/` (offline, secure origin, sandboxed, one window, F11 full screen, single instance) and loads `play.html` directly. New `download.html` page and Home hero/link card/nav offer **Play in Browser** or **Download for Windows**; the download buttons sit inline in the page, not in the bottom-right corner. The installer link is `download/Helios-Medley-Setup.exe`.
- **Installer:** `desktop/build-config.cjs` + `electron-builder.config.cjs` build an assisted per-user NSIS setup (folder choice, Desktop and Start Menu shortcuts, run after finish, no admin rights, keeps saves on uninstall), x64, 110 MB. `tools/dist.mjs` builds the site, draws the icon (`tools/make-icon.mjs`), runs electron-builder and copies `Setup.exe` to `public/download/` and `dist/download/`. `release/` and the copied exe are ignored by Git (over GitHub's 100 MB limit).
- **Signing support:** setting `CSC_LINK` + `CSC_KEY_PASSWORD` (PFX/P12) or `HELIOS_CERT_SUBJECT` (EV certificate in the Windows store) in the environment or `electron-builder.env` turns on `forceCodeSigning`, so electron-builder signs the app, uninstaller and `Setup.exe` automatically (SHA-256, timestamped) and fails loudly on a signing error. No certificate was bought or included. README has the steps.
- **Tests:** new `tests/desktop.test.ts` (5 tests: secure offline shell, installer options, automatic signing config, download-link copy path, generated ICO) and 1 new `tests/site.test.ts` test (download page content and link). Docs updated: README, DESIGN, ARCHITECTURE, ASSETS, TESTING, KNOWN_ISSUES, ROADMAP, AGENTS, MEMORY.

## Changed on 2026-12-19 (session 30)

- **Floating food timer and ready badge on the island:** every farm and kitchen now shows a canvas `THREE.Sprite` badge above the building (`src/render/farmBadge.ts`, wired into `BuildingVisual` in `src/render/buildings.ts`). While food grows it is a small dark pill with a round food icon plate (procedural crop/meal shapes in the food's color) and an `m:ss` countdown for the soonest plot. When any plot is ready it becomes a larger, brighter mint-and-gold `Ready!` (or `N ready`) badge with a bigger food icon and sparkles, with a stronger pulse. It reads `placed.farm.plots` each frame, redraws only when the mode, crop or label changes, bobs/bounces, and opens the building card when tapped.
- **Clearer farm card:** `src/ui/ui-hud.ts` adds a status pill at the top of the farm/kitchen card (food icon + `Next food in m:ss`, or `N ready — Tap Harvest...`) and bigger plot icons in round plates. Ready plots get a mint/gold card glow, pulsing enlarged icon halo, a `check` icon with `Ready!`, and the quick Harvest button. Empty plots stay dim. `src/styles.css` adds `.farm-status`, `.plot-card`, `.plot-ico`, `.plot-time` and `plotReady` styles (reduced-motion safe).
- **Rules:** `farmBadgeState(plots, now)` and `farmTimerText(secondsLeft)` in `src/data/foods.ts` compute the shared growing/ready state, countdown label and crop icon. Ready wins over growing; the soonest plot sets the growing timer. Kitchens use the same plot data.
- **Tests:** `tests/rules.test.ts` now 29 tests (total 129 / 11 files) with farm badge state and timer format checks. `tools/smoke.mjs` farm step adds 2 checks (countdown timer pill and bright ready plot cards); full smoke not rerun.

## Changed on 2026-12-19 (session 29)

- **Breeding dynamics overhaul (`src/data/breeding.ts`):** every base pairing can now breed in the Celestial Portal, and there is always one **lead child** per ordered pair (about 75%, or 86% for a recipe). Swapping slot A and slot B chooses a different lead child whenever both orders have a choice: same-pool swaps always differ, and pools with the same single folded child are the only exceptions. A child is never one of its parents. The breed preview now shows the lead first with a **Lead** badge, plus role and coins per minute for every candidate (rarity, role, coin rate, elements and "unknown voice" for undiscovered species), and marks folded chords, twin chorus and secret recipes.
- **Twin Song:** two creatures of the same species can now breed. They produce a different species from their element family (same elements first; otherwise an element-mate), never the parent. Triple-element parents still need a fusion-capable structure.
- **Folded chords and echo fallback:** element unions over three now fold to the longest singable prefix in slot order inside a Fusion Chamber or better (Pipmoss + Heliarch leads Sunlark; Heliarch + Pipmoss leads Astralyn). Pairs whose exact chord only contains the parents (for example Galeep + Zephyrin) echo to up to six other creatures sharing Parent A's element. `BreedingRecipe.ordered` marks exact slot-order recipes and `BreedCandidate` adds `source: 'elements' | 'fold' | 'chorus' | 'recipe'` and `isLead`.
- **Counter-songs:** 16 new hidden ordered recipes. Examples: Pipmoss + Antleroot leads Duskfiddle, Antleroot + Pipmoss leads Elderbark; Thumpot + Solmane leads Dawndrum, Solmane + Thumpot leads Ashmane. Each has a rumour in `RECIPE_HINTS`.
- **UI/text:** Breed intro, parent picker note, tutorial step 3, How Tos guide 6, Lore, journal hint and README updated. The breed preview shows attributes for hidden candidates, so swapping parents is visible before discovery.
- **Tests:** `tests/breeding.test.ts` is now 24 tests (total 128 tests / 11 files), with new checks for all 12,882 ordered base pairs in the portal, every base species as a lead, Twin Song for every base species, slot-order lead swaps, folded chords, ordered counter-songs, structure caps and determinism. Smoke step 7 now checks that the lead row text changes after swapping.

## Changed on 2026-12-19 (session 28)

- **Home page redesign:** `index.html` now has a sticky glass header with a tagline under the brand, a two-column hero (eyebrow, sun mark, logo, tagline, four stat pills, Play Game / See how to play buttons) and a CSS-only floating-island scene with trees, pond, flowers, six character portraits (Pipmoss, Thumpot, Cindercub, Ripplet, Frostbun, Lumoth), sun halo, clouds and music notes. The three link cards gained portrait orbs and arrow buttons, and a new "Meet the chorus" strip shows six characters. Portraits are generated once from `characterArt` and inlined as `<symbol>` defs reused with `<use>`; the page still loads no game JS.
- **Title screen redesign:** the in-game title scene now has aurora bands, more planets, drifting clouds, hills, two small floating islands, a five-character cast, floating note icons, light pools, an eyebrow pill, stat chips (129 creatures, 10 singing islands, 33 voices) and a glass menu card. Mobile hides side cast and scales the logo, stats and remaining characters.
- **Shared sky:** `src/site.css` adds animated stars, aurora, more planets, clouds and bottom hills to Home, Lore and How Tos; content pages keep readable glass sections.
- **Docs/tests:** site test still passes (4/4); build sizes updated.

## Changed on 2026-12-19 (session 27)

- **Main-screen Quests badge:** the number on the Quests tab now shows only finished quests whose reward is still unclaimed. Before, it also fell back to counting achievements with any progress when no quest was ready, so the badge could show a number even when no quest could be claimed. The Quests panel header uses the same count.

## Changed on 2026-12-19 (session 26)

- **Character jobs:** every creature now has a job: **Singer** (default, no stored value) or **Farmhand**. A Farmhand with a home in a habitat on an island harvests ready plots on crop farms there, gets the normal yield, replants the same crop at once and earns +1 bonus coin per harvested crop. Kitchens, meals and empty plots are not touched. Busy breeding creatures take a break. The worker plays a new `work` reaction with a coin burst, the active island shows a toast naming the worker and bonus, and the farm card shows its Farmhands. Other discovered islands are tended quietly while the game is open; offline time harvests ready crops once on the next load, then replants.
- **UI:** the Job section on Character Details (Singer / Farmhand buttons, explanation, live work status), a job chip on Details and the island card, a job badge on creature list cards and existing Farmhand names on the farm card. You can switch jobs from the island card with **Make Farmhand** / **Change to Singer**.
- **Save format:** `OwnedCreature.job?: 'farmhand'` (optional). `migrateSave` keeps only `'farmhand'` and clears unknown or default values, so old saves load as Singers.
- **Tests:** new `tests/jobs.test.ts` (5 tests: job data, crop-farm detection, bonus coins, eligible Farmhands, save/migration).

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

- **Parent order changes the breeding lead child (session 29).** Slot A now leads the duet: A + B and B + A lead with different creatures whenever both orders have a choice; the lead has about 75% (or 86% for a recipe) and other candidates are rare surprises. Earlier (session 16) swapping only changed chances. Hidden species still show as "Mystery discovery!" with their attributes and real percentages.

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
