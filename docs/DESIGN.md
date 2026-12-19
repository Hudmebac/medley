# Game design

## Fantasy

You are a **Conductor** on Helios, a group of islands where every creature sings. Each island is a living song. Creatures add their voice in time with a backing band. You shape the mix, breed new voices and grow the island.

## Core loop

1. **Care** — feed creatures. Favourite foods give double XP. Pet them. Keep happiness and fullness up.
2. **Collect** — habitats, generators and farms give coins, food and materials. This works online and offline. Offline time is capped at 8 hours.
3. **Build** — place and upgrade habitats, farms, kitchens, generators, decorations and musical structures. Expand land with coins: the next plot always glows as gold tiles, locked land looks wild, and each expansion adds +5% island coins (max +20%) plus 60 Conductor XP. The Build panel has 5 tabs (All, Homes, Breeding, Food, Extras), each with a count, a search box, and a **Can build now** filter. Cards show the category in plain words, how many you have on the island, and how many more coins you need when you cannot afford it. **Move** (on any building's card) lets you pick a new spot anywhere on the island: the preview follows the mouse, a click or tap chooses the cell (ground, creatures and other buildings all count), and a second click on the same cell or **Move here** confirms. **R** or **Rotate** turns it.
4. **Breed** — pair two creatures in a breeding structure. Wait for the egg. Let it incubate. Hatch a new voice.
5. **Shape the sound** — the main activity. In **Sounds**, mute or unmute a voice with one tap, solo it, use the presets (All on, Voices only, Band only), set volumes, switch island styles, save a mix as a song and share a song code. Each different voice type singing adds a **Chorus Bonus** of +5% coins (max +35%). Muted voices do not count.
6. **Progress** — get Conductor XP from quests, feeding, building, breeding, hatching, discoveries and evolutions. Unlock islands, buildings, species and events.

## Public site pages

- `index.html` is the Home page: the logo, the tagline and three link cards to **Play Game** (`play.html`), **Lore** (`lore.html`) and **How Tos** (`how-to.html`). It does not load the game code.
- `lore.html` tells the story of Helios: the Conductor, the ten islands (name, subtitle and short description for each), creatures and voices, the Chorus and the Helios Circle, and the four festivals.
- `how-to.html` has 11 short guides: start playing, care for creatures, collect coins and food, build and upgrade, expand land, breed new voices, shape the sound, quests and festivals, save your progress, controls and tips.
- `play.html` is the game shell (the former `index.html`). The three static pages share `src/site.css`; the game keeps `src/styles.css`. `vite.config.ts` lists all four pages as build inputs, so `dist/` has `index.html`, `play.html`, `lore.html` and `how-to.html`, joined by relative links.

## Creatures outside buildings (no clipping)

- The renderer keeps a list of building footprints on the current island (world rectangles from the rotated grid block, grown by 0.5 units = the creature body radius). The logic is pure and lives in `src/render/collision.ts`.
- Every frame, each creature that is not on a stage or walking there is pushed out of every footprint to the nearest free spot (`pushOut`). Habitat ring anchors start 1.0 unit outside the wall and step outward if another building is there. Wander targets are picked with a blocker test so creatures do not walk into a building; a "move" state also ends after 5 seconds if a creature cannot reach its target (it slides along walls).
- Unassigned creatures near the plaza are pushed out of footprints too.
- Band members walk around footprints: `findWalkPath` builds a shortest path around the padded building rectangles (visibility graph of corners) from home to a free approach spot in front of the stage steps (`stageApproach`). Walkers skip the per-frame push-out during the short climb onto the platform.

## Moonlit Stage band

- `deco_stage` ("Moonlit Stage", 3x3, level 9, 4000 coins, Appeal +15) is a stage with `stage: { slots: 3 }` in its building def. The band is stored on the building as `band: string[]` (creature uids, in stage slot order); band members can live on any island or in the collection. They keep their home, coins and voice.
- Stage card: "Band n/3" with a list of performers (role label, leave button) and an "Add a performer" picker. Creatures that are busy breeding cannot join. Adding a creature to a stage removes it from any other stage band. A breeding parent leaves its band when breeding starts; moving a creature to the collection (or to another island) removes it from bands.
- `Game.renderCreatureList()` marks band members with `bandUid` and `bandSlot` (and includes band members from the collection). New band members start at their home (or plaza) spot and walk to the stage: they follow the path around buildings to the front steps, then climb onto the platform (`STAGE_RAMP` over the last 1.0 unit, from the footprint front edge to the platform edge). During the walk `walking = true` and `onStage = false`; they do not wander or sit. When they reach the spot, `onStage = true`, they face the stage front (same rotation as the model) and perform. A slot change walks across the platform. On stage they do not wander and the footprint push-out does not apply to them. With the music on they groove and sing with the beat like every other creature; with the music off they sit.

## Sound-first layout

- **7 nav tabs:** Island, Creatures, Breed, **Sounds** (gold), Build, Quests, More. Market, Events, Circle and Settings live in the **More** hub. Events and gift badges sit on More. The active state of those four panels highlights More.
- **Top HUD:** only Coins, Gems and the food basket (basket icon = total of all foods; tap it to open the Market food list), plus the now-playing bar with a labelled **Mix** button.
- **On the island:** the creature card has Feed, Voice on/off (mute), Solo this voice, Pet and Details. Audition lives in the details card and in Sounds. Hover the mouse over a creature on the 3D island to see a small tag with its name (nickname or species name) and level (for example "Pipmoss · Lv 3") next to the cursor. The tag hides when the mouse leaves the creature, when a panel or dialog opens, while placing a building, and on touch screens.
- **Icons (sun-seal set):** every icon in the game is an original glyph from `src/ui/icons.ts`. They share one look: round line shapes in the text colour with a warm gold accent (a sun disc, spark or string). Elements, foods, the 33 voice styles, 10 themes, buildings, creature archetypes, nav tabs, buttons and rewards all use this one family. There are no emoji and no icon fonts.
- **Sounds panel:** island header with the Chorus Bonus, then the **Tempo, beats & pitch** card (tempo slider, beat swing slider, pitch/key slider, reset), presets, large voice tiles (tap to mute, S for solo, audition, volume, sound, **Alt** button and harmony picker), band and ambience rows, island styles, theme previews, songbook, import and master levels. The harmony picker starts on **Own: <species harmony>**, then lists the 7 intervals and **Off**. The sound picker marks the original voice with ★ and the species alternative with ◆.

## Elements and islands

There are 12 elements: nature, earth, fire, water, air, ice, shadow, light, crystal, cosmic, magic and one more (see `src/data/elements.ts`). Elements are grouped into habitat families (for example nature/earth). Each island favours a family.

There are 10 islands (see `src/data/islands.ts`). Each island has its own colours, features, music settings and 3 selectable styles. Each island has 4 land expansions. The first island is Verdant Valley. You unlock more islands with coins and Conductor level.

## Visual detail

All 3D models are built from primitives in code and share one warm, chunky toy look. Every building has a soft contact shadow and small props that match its category (flowers and tufts, lantern posts, crates and barrels, crystals and motes, banners and braziers, floating music notes, butterflies, toy blocks or rune stones). Key structures add their own pieces (nest glow and feathers, kitchen steam and herbs, vault gems, well bucket and lily pads, silo ladder and hay, temple lanterns, fusion rune ring, chamber steps and plants, portal sparks, fountain lily pads, statue plaque). Farms have a fence, soil ridges, a watering can, crop tags, scarecrow or fruit basket, five crop plant shapes (berries, corn, root, melon, crystal pears), growth scaling and a ready sparkle. Every creature has cheek blush, a soft ground shadow, a gentle idle head bob and its own body, eyes, pattern, ears, horns, wings, tail, arms, extras, instrument and stage ornaments.

## Creatures

129 species = 114 base species + 15 event species. Each species has:

- 1 to 3 elements, a rarity (common to mythic), a musical role (singer, choir, percussion, strings, brass, woodwind, synth and more), a coin rate, favourite foods, a favourite decoration, a description and model settings.
- **Its own voice, alternative voice and harmony.** `music.voice` is the original sound, `music.altVoice` is the species' own alternative sound (always a valid choice for its role), and `music.harmony` is the interval it sings above its line by default: 3rd, 4th, 5th, 6th, 7th, octave or 9th. Drum and noise voices get a soft rhythm echo instead of a pitched note. The player can change the voice (original, alternative, or any compatible sound) and the harmony (own, any interval, or Off) for each character in Sounds.
- 6 evolution stages: Hatchling, Young, Mature, Advanced, Ascended, Legendary. Higher stages are larger, gain XP faster, earn more coins and add musical layers. Evolution needs a level, element essence and, for higher stages, fragments, coins or a certain habitat or island.
- Optional cosmetic skins (5 species at launch). You buy them with gems that you earn in the game.

A creature lives in one habitat slot on one island at a time. A creature with no home stays "in collection". A habitat only accepts creatures that share one of its elements.

## Breeding rules (`src/data/breeding.ts`)

- **Element rule:** the child has exactly the combined elements of both parents. The limit is 3 elements. Two creatures of the same species are blocked unless an explicit recipe exists.
- **Three elements** need a structure with `allowsTriple` (Elemental Fusion Chamber and better).
- **Explicit recipes:** hidden pairs (for example mosshorn + lilylo -> antleroot in a Fusion Chamber or better) and event pairs (for example Snowkit + Glowmoth -> Flurrim during Aurora Solstice). Event recipes work only while that event is active.
- **Rarity cap by structure:** Cozy Breeding Nest (common/uncommon), Harmonic Breeding Chamber (rare), Elemental Fusion Chamber (epic, some luck), Ancient Breeding Temple (legendary, more luck), Celestial Breeding Portal (mythic, best luck).
- **Outcome** is chosen when breeding starts with a weighted random pick. It stays hidden until the hatch. The parents are free again when the egg is laid. **Parent order matters:** slot A leads the song. Each candidate's weight gets a stable tilt (x0.75 to x1.35) from the ordered pair (A, B, child), so A x B and B x A show the same species pool with different chances. The breed preview says "Parent A leads the song: swap A and B for different chances."
- **One egg per pair at a time:** while an egg from the same two species is on the way (a breeding job or a nursery egg, in either slot order), the pair cannot start again. The breed preview shows a note instead of the Start button, and `startBreed` refuses it without taking coins. The note names the offspring when the player already knows that species ("Their egg on the way is Mosshorn."); a new discovery stays a surprise. After the egg is hatched (the offspring is released), the pair can breed again.
- **Timers:** breed time is `child.breedSeconds / structure.speed`. Parent levels cut it by up to 25%. The breeding structure's level cuts breed time by 10% per level above 1 (max -20%). Incubation is `max(12, 0.3 x breedSeconds)` in the structure or in a free nursery; the nursery's level cuts incubation by 10% per level above 1 (max -20%). The first breed of a save is cut to 10 s + 8 s for a quick first experience.
- **Discovery:** the first time you get a species (hatch or market adoption), you get a coin bonus, gems, 40 XP and a celebration overlay.

## Economy

- **Coins** — from habitats, quests, achievements, discoveries, generators and events. The habitat rate depends on the creature coin rate, stage, level, habitat level, happiness, island appeal, favourite decoration and the land bonus. You spend coins on buildings, upgrades, land, breeding, market eggs and food.
- **Habitat coin badge** — every habitat with coins ready shows a floating gold coin badge above it with the amount to collect. Tap the badge to collect at once: the coin sound plays, a small gold sparkle bursts and the creatures react happily. The habitat card's Collect button and the top-left Collect button collect in the same way.
- **Land expansion** — each island has 4 expansions of 16 tiles (80 → 144 tiles on a 12×12 grid). Each bought expansion adds +5% coins for the whole island (max +20%) and 60 Conductor XP. The next expansion plot always glows as pulsing gold tiles. Locked land is darker and wild, with rocks and trees, until it opens. Tap a gold tile or use the Islands panel to see the cost, level and bonus, then expand. Buying clears the wild land that opens, moves the gold tiles to the next plot, and the new cells can be built on at once. The Islands panel shows tiles open, the current land bonus and the next expansion.
- **Building upgrades** — the building card shows an **Upgrade to level N gives:** box with the exact change before → after, and the Upgrade button shows the next level and the coin cost. The upgrade toast repeats the gain. Every upgrade gives 8 Conductor XP and a real benefit: habitats +15% coins from each resident per level and +1 resident slot every 2 levels; farms and kitchens +1 yield per plot per level; generators +15% storage and +10% production per level; Granary Silo +10% farm and kitchen yield per level; breeding structures -10% breeding time per level (max -20%); nurseries -10% egg incubation time per level (max -20%). Upgrading a breeding structure or nursery shortens work already in progress (the current breeding job or incubating egg) at once.
- **Chorus Bonus (sound management)** — on each island, every distinct musical role among the creatures that have a home and are not muted adds +5% to that island's habitat coins. The cap is +35%. It applies to pending habitat coins (collect and offline) and to the income display. Muting a voice loses its role until you turn it back on.
- **Gems** — from discoveries, achievements, level-ups, login streak, quests, generators and events. You spend gems on skins, Star Stall trades and event offers.
- **Stars** — Star Stall currency. You trade stars for musical fragments or essence.
- **Essence** (one kind per element) and **musical fragments** — for evolution and Star Stall trades. They come from generators, events and achievements.
- **Food** — 11 items: raw crops from farms, cooked meals from kitchens (made from ingredients) and treats you buy. Feeding is the main way to give a creature XP. Every feed uses 1 item. The basket pill (🧺) shows the total of all foods. The Feed button shows the same total, and the feed list shows "In your basket: N food in total" and "N left" on each food. The Market food tab lists "you have N" for every food.
- **Appeal** — decorations add appeal. Each appeal point adds +0.5% coins for the whole island. The cap is +60%.
- **Storage Silo** — +10% farm yield per level. The cap is +100%. The `elem_harmony` musical structure halves happiness decay.

## Music system

- One shared beat runs at the island BPM and key. Every creature voice follows it, so any mix stays in time.
- Channels: one per creature on the island, the backing band and ambience. The Sounds panel can mute, solo and set the volume of each channel. Mix changes (mute, solo, presets) count toward sound quests and achievements (`mix_changes` flag).
- **Sound lab (tempo, beats, pitch):** each island keeps its own tempo offset (BPM +/−30), beat swing (0..35%, default is the theme's own swing) and pitch shift (−6..+6 semitones). All channels follow the island BPM and key. The settings are saved on the island (`tempoOffset`, `swing`, `pitchShift`), apply at once and reset with one button. The now-playing bar and the Sounds header show the real BPM and key.
- **Harmony per character:** each pitched character can add a harmony line above its own: 3rd, 5th or octave. The harmony note is snapped into the island scale, plays softer (−6 dB) on the same voice, and follows tempo, style and pitch changes. Drums and percussion do not get a harmony. The choice is saved on the creature (`harmony`), kept in saved songs and share codes, and shown in the Sounds panel.
- **Own sound for each character:** every character can keep its species voice or take any of the 33 voice styles (`src/data/voices.ts`: Singers, Instruments and Special sounds). Open **Sounds**, press the sound button on a character's row and tap a style to hear it. The choice is saved on the creature (`voiceOverride`) and used for the island mix, auditions and saved songs. Different characters can sing with different sounds at the same time. Drums and percussion characters get voices that fit their role; pitched characters get pitched voices only.
- Each island has 3 styles. A style changes the backing theme and BPM. You can preview any of the 10 backing themes for 4 bars. (The style is shared by the island; a character's own sound is the per-character setting.)
- Songs: you can save the current mix (style, theme, mute/volume/solo for each channel) to the songbook, replay it, delete it or share it as a short code. When you import a code, the mix is added to your songbook.
- When you visit a Helios Circle composer, their song plays on your island until you stop it.

## Quests, achievements and events

- 30 story quests guide you through the game: buildings, breeding, hatching, discoveries, feeding, music and islands. **Find Your Sound** (`q_firstmix`) asks for one mix change after the welcome quest.
- In every quest tab (Story, Daily, Weekly, Festival) and in Achievements, finished quests that are ready to claim sit at the top of the list, then quests still in progress. Claimed quests and achievements leave their list and move to the **Claimed** tab, which groups them by type and shows the total count in its label.
- Daily and weekly quest pools rotate by local day key and week key (3 daily and 3 weekly by default). Both pools include a `mix` goal (daily 3 changes, weekly 20 changes).
- 25 achievements give coins, gems, fragments and stars. **Mix Master** (`a_mix20`) needs 20 mix changes.
- A daily login streak gives a small bonus.
- 4 seasonal events: **Aurora Solstice** (1 Dec to 5 Jan, active on the build date), **Emberfall**, **Bloomtide** and **Suncrest**. Each event has event points from quests and discoveries, a free reward track and a shop that uses event currency.

## Social ("Helios Circle") — simulated

The Circle shows 10 composers with their islands, songs and styles. You can visit them (their song plays on your island), rate them, send one gift per composer per day and receive gifts. A leaderboard ranks composers by score. You can opt out of it.

**This is a local simulation. It is not real multiplayer.** There is no server. See `docs/KNOWN_ISSUES.md`.

## Money model

- No pay-to-win. No mandatory ads. No punishing timers. No loot boxes.
- All premium-looking items (skins, Star Stall, event offers) use gems, stars or event currency that you earn by playing.
- There is no real payment or ad code in the project.

## Access and platforms

- **Settings:** master, music and sound-effect volume; graphics quality (auto/low/medium/high); reduce motion; ambient particles; large text; high contrast; tips; privacy options for the Circle.
- **Camera:** drag to orbit, scroll or pinch to zoom, right-drag, Shift-drag or two-finger drag to pan. An on-screen camera pad (bottom right; right edge on phones) has pan arrows, reset (⌂) and zoom (+ / −). Keyboard: arrow keys or WASD pan, + and − zoom, Home resets. In the Creatures panel, **📍 Find on island** closes the panel, selects the creature and moves the camera to it.
- **Keyboard:** `Esc` closes overlays, panels, placement and selection. `R` rotates a building during placement. `Enter` confirms a prompt or a placement. Buttons show a focus ring. Sliders are native range inputs.
- **Screen readers:** toasts use `aria-live="polite"`. Dialogs use `role="dialog"`.
- **Layouts:** phone layout (bottom-sheet panels, side-scrolling nav bar) and desktop layout (side panel, bottom dock).
- **Save:** autosave every 15 s and when you leave the page. Offline coins up to 8 hours, with a welcome-back summary.

## Starting state

You start on Verdant Valley with a Verdant Grove (a nature habitat; Pipmoss lives there) and a Meadow Farm. Thumpot is in your collection. You have 350 coins, 20 gems, 6 Sunberry and 2 Honeydrop. You have 58/80 XP, so the welcome quest (25 XP) brings you to level 2. Level 2 unlocks the Cozy Breeding Nest for the tutorial.
