# Helios: Medley

An original 3D creature-collection, breeding, layered-music and island-building game.
Every creature has a voice. Every island has a song.

- **Version:** 0.9.0 "First Light"
- **Stack:** TypeScript (strict), Three.js 0.170, Web Audio API, Vite 6. No UI framework. Optional Windows desktop app with Electron 45 and an NSIS installer from electron-builder 26.
- **Play two ways:** play in your browser, or download the **Windows desktop app**. The desktop app runs the same built game in its own window with all your graphics hardware, needs no browser and no internet, and installs for your user account only (no administrator rights).
- **Content:** 10 islands, 129 creatures (114 base + 15 event), 47 buildings, 12 elements, 11 foods, 30 story quests, daily and weekly quest pools, 25 achievements, 4 seasonal events, 10-circle of simulated composers, 10 backing themes, 3 musical styles per island.
- **Sound first:** 7 tabs only. **Sounds** (gold tab) is the main screen; Market, Events, Circle and Settings sit in **More**.
- **Own harmony and alternative:** every species has its own voice, its own alternative voice and its own harmony (3rd, 4th, 5th, 6th, 7th, octave or 9th). Change either one for each character in Sounds or in the character's Details page.
- **Character jobs:** every character has a job. **Singer** (default) sings in the choir and earns habitat coins as usual. Set a character to **Farmhand** on its Details page or from its island card: on the island where it lives, it tends every farm and kitchen. It sows empty farm plots, harvests ready crops and meals, replants crops at once, starts meals in empty kitchen plots when the basket has the ingredients, and earns +1 bonus coin per harvested crop or meal. A Farmhand **does not sing** in the choir (no voice in Sounds, no Chorus Bonus) while in that job; switch back to Singer to return to the choir. Every farm and kitchen card names its Farmhand, or says that none is set. A Farmhand that is breeding takes a break.
- **Food timers and ready icons:** farms and kitchens show a floating badge above the building on the island: a small crop icon with an `m:ss` countdown while food grows, and a larger bright `Ready!` / `N ready` badge with the food icon when it is ripe. The building card shows the same timer pill at the top and bright, enlarged ready plot icons with a `Ready!` label.
- **Art and audio:** 100% procedural and original. No external asset files, no sample libraries. See [docs/ASSETS.md](docs/ASSETS.md).
- **Icons:** an original "sun-seal" colour SVG icon set (`src/ui/icons.ts`), drawn in code. All 153 glyphs have a three-colour theme, with fills, detail accents and highlights matched to elements, foods, themes and actions. No emoji and no icon fonts.
- **Character portraits:** every species has its own cute character portrait (`src/ui/characterArt.ts`), drawn in code as SVG from its model: body plan, colours, pattern, ears, horns, wings, tail, extras and a tiny instrument charm. The portrait shows in creature orbs, cards, journal, sheets and the discovery reveal, and uses skin colours when a skin is on. No bitmap files.
- **Pre-game screens:** the Home page has an animated night-island scene with a floating island, grass, pond, trees and six character portraits (inlined as SVG symbols, no page script), plus stat pills, portrait link cards and a "Meet the chorus" strip. The in-game title screen has the same storybook feel: aurora, drifting clouds, floating islands, a cast of five characters, music notes, stat chips and a glass menu card. All art is CSS and inline SVG; animations stop with reduced motion.

## Pages

The site has four pages:

| Page | File | What it is |
|---|---|---|
| Home | `index.html` | The front page. Links to Lore, Play Game, Download and How Tos. The hero has two clear choices: **Play in Browser** and **Download for Windows**. |
| Play Game | `play.html` | The game (3D island, canvas, UI). |
| Download | `download.html` | The browser-or-desktop choice, the installer link (the GitHub Release asset), install steps, warning help, system needs and save notes. |
| Lore | `lore.html` | The world of Helios: the Conductor, the ten islands, creatures, the Chorus and the festivals. |
| How Tos | `how-to.html` | Simple guides for starting, feeding, collecting, building, breeding, shaping the sound, quests, saving and controls. |

The four pages outside the game share `src/site.css`. `vite.config.ts` builds all five pages as a multi-page site. Download buttons are inline with the page content (hero and choice cards), never fixed in the bottom-right corner where the hosting banner sits.

The site is live in two places:

- **Netlify:** `https://heliosmedley.netlify.app/` builds from the `master` branch on GitHub. Push `master` and Netlify rebuilds. Netlify adds its "Powered by Netlify" badge at the bottom right; the phone layout clears it.
- **GitHub Pages:** `https://hudmebac.github.io/medley/` serves the built `dist/` folder from the `gh-pages` branch.

After site changes, push `master` for Netlify. To update GitHub Pages, run `npm run publish:pages` (or `npm run publish:pages -- --dry-run` to preview the file changes). It builds the site, replaces the files on `gh-pages` with `dist/`, commits and pushes, then waits until `https://hudmebac.github.io/medley/` serves the new asset names.

## Quick start

Windows: double-click **`play.bat`**. It installs packages on the first run, builds the game, starts the local server and opens the home page in your browser at http://127.0.0.1:4173. Press **Play Game** to start. Keep the small "Helios Medley server" window open while you play; close it to stop the server. Node.js 22.12 or newer is needed for the desktop app and installer build (Electron 45). Browser play and the browser build also work on Node.js 18 or newer.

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
npm test           # vitest run (158 unit tests)
npm run smoke      # headless-Chrome playthrough; needs `npm run preview` running
node tools/badge-check.mjs  # mobile badge, landscape and overlay layout check; needs `npm run preview` running
```

The smoke test needs a local Chrome or Edge. Set `CHROME_PATH` if it is not in a standard location.

## Play in a browser or download the Windows app

The site gives the player the choice on Home (`index.html`) and on `download.html`:

- **Play in Browser** opens `play.html`. Nothing to install. Works on Windows, Mac, Linux and phones.
- **Download for Windows** opens `download.html`, which links to the installer on GitHub Releases: `https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe` (a plain link with `download`). GitHub serves the asset named `Helios-Medley-Setup.exe` from the latest published release, with a file-download header. The setup lets the player choose the install folder, installs for the current user without administrator rights, adds **Helios Medley** to the Desktop and Start Menu, and starts the game when it finishes. The live Git-based Netlify site needs no large file in the repo.

### Run the desktop app from the source folder

```bash
npm run desktop   # builds the site, then opens the game in the Electron window
```

`desktop/main.cjs` loads `dist/play.html` through a local `app://helios/` scheme (offline, secure origin). It uses `contextIsolation`, `sandbox` and no Node access in the page, keeps a single running window, remembers saves in `%APPDATA%\Helios Medley`, and toggles full screen with **F11**, **Alt+Enter** or **Escape**.

For a hidden automatic check of the real Electron shell:

```bash
HELIOS_DESKTOP_SMOKE=1 npx electron .   # prints HELIOS_DESKTOP_SMOKE {...} and exits
```

### Build the Windows installer

```bash
npm run dist      # typecheck + vite build, icon, electron-builder NSIS setup, upload to GitHub Releases (with a token)
npm run release   # upload the existing release/Helios-Medley-Setup-<version>.exe without rebuilding
```

The installer build must run on Windows. It needs Node.js 22 or newer. Outputs:

| Output | Where |
|---|---|
| Versioned installer | `release/Helios-Medley-Setup-0.9.0.exe` (about 110 MB, ignored by Git) |
| Stable local copy | `release/Helios-Medley-Setup.exe` |
| GitHub Release asset | `Helios-Medley-Setup.exe` on the `v0.9.0` release (uploaded when `GITHUB_TOKEN` or `GH_TOKEN` is set) |
| App icon (drawn in code) | `build/icon.ico` and `build/icon.png` (`npm run icon` regenerates them) |

The live site link is `https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe`. GitHub sends it to the asset named exactly `Helios-Medley-Setup.exe` on the latest published (non-draft, non-prerelease) release, so the link in `download.html` stays the same for every version. The installer is about 108 MB, over GitHub's 100 MB Git file limit, so it never goes into the repository: `release/` is ignored. `public/` and `dist/download/` are not used for the installer any more.

### Publish the installer to GitHub Releases

`npm run dist` uploads the installer automatically when a GitHub token is set. Without a token it still builds the installer and prints a reminder.

1. Create a fine-grained personal access token for `Hudmebac/medley` with **Contents: Read and write** (or a classic token with the `repo` scope). Nothing is bought.
2. Put it in `electron-builder.env` in the project folder (ignored by Git) or export it:

   ```
   GITHUB_TOKEN=github_pat_...
   ```

   `GH_TOKEN` works too. The token is read in memory only and is never written into the repo or the installer.
3. Run `npm run dist` (build + upload) or `npm run release` (upload `release/Helios-Medley-Setup-<version>.exe` only). The script creates the `v<version>` release if it does not exist (for example `v0.9.0`), removes the old `Helios-Medley-Setup.exe` asset on that release if there is one, and uploads the new one with `publish-installer.mjs`. A failed upload stops the build with exit code 1.
4. Check the link:

   ```bash
   curl -sIL https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe | grep -iE "^HTTP/|^content-length:"
   ```

   You should see `302` redirects, then `200 OK` with `Content-Length` equal to the size of `release/Helios-Medley-Setup-0.9.0.exe`.

Rules for future releases: every new version needs a published release (not a draft or prerelease) with an asset named exactly `Helios-Medley-Setup.exe`; `npm run dist` with a token does this for `v<version>` automatically. If you upload by hand, keep that exact asset name. The first hosted release is `v0.9.0` (release page: `https://github.com/Hudmebac/medley/releases/tag/v0.9.0`).

For CI: set `GITHUB_TOKEN` as a secret environment variable; `npm run dist` then signs (if certificate secrets are set) and uploads on every release build.

Installer settings (`desktop/build-config.cjs`): assisted NSIS installer (`oneClick: false`), per-user (`perMachine: false`), folder choice (`allowToChangeInstallationDirectory: true`), Desktop and Start Menu shortcuts (`Helios Medley`), `runAfterFinish: true`, keeps app data on uninstall, x64 only, `en-US` only, maximum compression. The app files are packed in `app.asar` (`dist/`, `desktop/`, icon); production `node_modules` are not shipped because the game is fully bundled by Vite.

### Saves in the desktop app

The desktop app has its own save store, separate from any browser save. Move progress between browser and desktop app with **More -> Settings -> Save & data -> Export save code / Import save**. Uninstalling keeps the save; delete the `%APPDATA%\Helios Medley` folder to remove it.

### Windows warnings (SmartScreen)

Windows shows **"Windows protected your PC"** with **"More info -> Run anyway"** for apps it has not seen before, and browsers can say the file **"isn't commonly downloaded"** (Downloads -> Keep). This is expected for an unsigned or new installer. The Download page explains these steps to players in plain words.

A code-signing certificate removes the "Unknown publisher" part and lets SmartScreen build a good reputation. An EV certificate is usually trusted at once; an OV certificate builds reputation over downloads and time. Microsoft Store listing is another way to avoid the warning. Do not tell players to turn off SmartScreen.

### Code signing the installer

Nothing is bought or included here. The build is wired so that, once you have a code-signing certificate, `Setup.exe` is signed automatically:

- `desktop/build-config.cjs` (loaded by `electron-builder.config.cjs` and `tools/dist.mjs`) turns on `forceCodeSigning` whenever a certificate is supplied. A signing problem then stops the build instead of producing an unsigned installer without a warning.
- electron-builder uses `signtool` with SHA-256 and a time stamp server (`http://timestamp.digicert.com` by default) for the app `.exe`, the uninstaller and `Setup.exe`.
- `tools/dist.mjs` loads `electron-builder.env` from the project folder (ignored by Git) before the build. Relative certificate paths there are resolved from the project folder.

**Steps with a `.pfx` / `.p12` certificate:**

1. Put the certificate and its password **outside** the repository (for example `C:/keys/helios-medley-cert.pfx`). Never commit a certificate, password or `electron-builder.env` (all are in `.gitignore`).
2. Create `electron-builder.env` in the project folder (or export the same names in Git Bash or PowerShell):

   ```
   CSC_LINK=C:/keys/helios-medley-cert.pfx
   CSC_KEY_PASSWORD=your-password
   ```

   `WIN_CSC_LINK` and `WIN_CSC_KEY_PASSWORD` work too. `CSC_LINK` also accepts a base64-encoded certificate or an `https://` URL (electron-builder rules).
3. Run `npm run dist`. The log shows `Code signing: ON ...`; the versioned `Setup.exe` in `release/` and the asset uploaded to GitHub are signed.
4. Check the signature in PowerShell:

   ```powershell
   Get-AuthenticodeSignature ".\release\Helios-Medley-Setup-0.9.0.exe" | Format-List Status, SignerCertificate
   ```

   `Status` must be `Valid` and `SignerCertificate` shows your certificate. Explorer -> right-click the file -> Properties -> Digital Signatures shows the same.

**EV certificate on a hardware token (key cannot be exported to a PFX):**

1. Install the token driver so the certificate is in the Windows certificate store.
2. Set the exact certificate subject name instead of a PFX:

   ```
   HELIOS_CERT_SUBJECT=Your Company Name
   ```

   (in `electron-builder.env` or the environment) and run `npm run dist`. The config passes it as `signtoolOptions.certificateSubjectName`.

**CI:** set `WIN_CSC_LINK` and `WIN_CSC_KEY_PASSWORD` (and `GITHUB_TOKEN` for the upload) as secret environment variables. Signing then runs on every release build.

## How to play

1. Press **Begin your journey** and allow sound (audio starts on your first click or tap).
2. Follow the 8-step tutorial: claim the welcome quest, feed Pipmoss, build a Cozy Breeding Nest, breed two creatures, wait for the egg, hatch it, then shape the mix in Sounds.
3. Feed creatures, harvest farms, collect coins, place decorations for appeal, upgrade buildings and expand your land. Give a character a job in Details (or from its island card): a **Farmhand** sows empty plots, harvests crops and meals, replants crops, cooks meals in kitchens and earns +1 bonus coin per crop or meal, but stops singing in the choir until it is a Singer again. Each farm and kitchen card names its Farmhand. The Build panel has 5 tabs (All, Homes, Breeding, Food, Extras) with item counts, a search box (for example type `nest`) and a **💰 Can build now** filter that shows only what you can afford.
4. Breed new species. Any two creatures can pair, even two of the same species (a **Twin Song** gives a different element-mate). **Parent A leads the duet:** swapping A and B changes the lead child and usually the outcome, and a child never copies its parents. Most children have the combined elements of both parents (up to three); wild chords fold down to a simpler chord, and odd ordered **counter-songs** and event pairings give surprising voices. Three-element and folded chords need an Elemental Fusion Chamber or better.
5. **Shape the sound.** Open the gold **Sounds** tab, or press **🎚️ Mix** in the top bar. Tap a voice to turn it off or on, solo it, or use the All on / Voices only / Band only presets. Change the volume, give each character its own **sound** (33 voice styles: singers, instruments and special sounds — different characters can use different sounds on the same island), add a **harmony** (3rd, 5th or octave) to a character's line, set the island **tempo**, **beats** (swing) and **pitch** (key) in the Tempo, beats & pitch card, switch the island style, save songs and share them with song codes. You can also mute or solo a creature from its card on the island.
6. **Chorus Bonus:** each different voice type that is singing on an island with a home adds +5% coins (up to +35%). Muted voices do not count. Keep a varied, audible choir to earn more.
7. **Bandstand:** build a **Moonlit Bandstand** (Build → Extras, 250 coins, open from the start) to bring the island together. Every 3 minutes all creatures on the island meet at the bandstand for a 30 second **Bandstand Jam**: they walk to the front and play their own voices and instruments while the backing band rests. Open the bandstand card to see the countdown and press **Start jam now**, or press **Add a performer** to put up to 3 creatures on the stage as band leaders.
8. Unlock all 10 islands and discover all 129 species.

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
download.html Download page (browser or Windows app, install steps, warning help)
lore.html     Lore page (static)
how-to.html   How Tos page (static)
desktop/      Electron shell (main.cjs) and electron-builder config helper (build-config.cjs)
build/        generated app icon (icon.ico, icon.png)
release/      installer output from npm run dist (ignored by Git; uploaded to GitHub Releases)
src/core/     shared types, constants, RNG, grid math, event emitter, service interfaces
src/data/     all content: creatures, islands, buildings, foods, breeding, quests, events, social
src/audio/    Web Audio music engine: synth, patterns, SFX, mixer
src/render/   Three.js renderer: islands, sky, water, creatures, buildings, effects
src/game/     pure rules (rules.ts), save/load (state.ts), orchestrator (game.ts)
src/ui/       DOM UI: HUD, panels, sheets, overlays, action handlers
src/main.ts   boot and wiring
tests/        vitest unit tests
tools/        smoke.mjs headless playthrough, badge-check.mjs mobile badge layout check, publish-pages.mjs GitHub Pages publish, dist.mjs installer build, publish-installer.mjs GitHub upload, env.mjs, make-icon.mjs
```

## Save data

Progress saves automatically to this browser's `localStorage` (rolling backup kept). In the Windows desktop app it saves to the app's own store in `%APPDATA%\Helios Medley`, separate from browser saves.
Use **Settings -> Save & data** to export a save code and import it on another device or in the other version. Clearing browser data deletes the browser save unless you exported a code.

## Licence and originality

All creatures, names, islands, art, music and sound are original works created for this project. Three.js is MIT licensed (see `node_modules/three/LICENSE`).
