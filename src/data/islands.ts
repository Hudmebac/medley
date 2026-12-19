import type { IslandDef, IslandId } from '../core/types';

const EXP_TIER = (tier: number) => [
  { costCoins: Math.round(600 * tier), level: Math.max(1, 2 + (tier - 1) * 2), cells: 33 },
  { costCoins: Math.round(1600 * tier), level: Math.max(1, 4 + (tier - 1) * 2), cells: 33 },
  { costCoins: Math.round(4200 * tier), level: Math.max(1, 7 + (tier - 1) * 2), cells: 33 },
  { costCoins: Math.round(10000 * tier), level: Math.max(1, 10 + (tier - 1) * 2), cells: 33 },
];

export const ISLAND_IDS: IslandId[] = [
  'verdant', 'ember', 'tides', 'thunder', 'frozen', 'whisperwood', 'celestial', 'shadow', 'astral', 'arcane',
];

export const ISLANDS: Record<IslandId, IslandDef> = {
  verdant: {
    id: 'verdant', name: 'Verdant Valley', subtitle: 'Where every song begins', element: 'nature',
    secondaryElements: ['earth', 'air', 'water'],
    description: 'A sun-dappled green valley with a singing waterfall and trees that hum along. The heart of Helios and home to its first chorus.',
    unlock: { level: 1, coins: 0 },
    palette: {
      skyTop: '#3aa7f0', skyHorizon: '#ffe9b8', sunColor: '#fff3c4', ambient: '#bfe3ff', fog: '#cfeaff',
      ground: '#6fcf5b', groundAlt: '#a5e36b', cliff: '#9b7653', water: '#4fd1e8', waterDeep: '#1f7fa8',
      foliage: ['#2f9e44', '#57c84d', '#8ce96b', '#f6a6c1'], accent: '#ffd166', particle: '#fff3a8',
    },
    features: { waterfall: true, river: true, floatingRocks: false, snow: false, crystals: false, embers: false, lightning: false, aurora: false, lava: false, giantTrees: true, mushrooms: true, stars: false },
    music: {
      theme: 'tropical', bpm: 104, root: 60, scale: 'major',
      styles: [
        { id: 'breezy', name: 'Breezy Tropics', theme: 'tropical', bpmDelta: 0, description: 'Steel drums, warm bass and sunny marimbas.' },
        { id: 'chamber', name: 'Valley Chamber', theme: 'classical', bpmDelta: -14, description: 'Strings and harp for a gentle afternoon.' },
        { id: 'drumcircle', name: 'Sunset Drum Circle', theme: 'tribal', bpmDelta: 8, description: 'Hand drums and earthy grooves.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(1) },
    habitats: ['grove', 'forge', 'lagoon'],
    creatureIds: ['pipmoss', 'thumpot', 'ripplet', 'galeep', 'mosshorn', 'lilylo', 'seedwing', 'mudbon', 'dunewisp', 'cloudfin', 'trufflet', 'antleroot', 'petalpip', 'barkley', 'puddleby', 'zephyrin', 'spriggle', 'loamlet', 'mossmara', 'terrafin', 'breezebloom', 'siltstrider', 'gusthorn', 'fernwhisper', 'sunlark', 'tidebell', 'thornquill', 'verdspire'],
    npc: [
      { name: 'Marlow the Tender', role: 'Valley Keeper', line: 'Every creature here has a tune inside. Give them a home and listen!' },
      { name: 'Marlow the Tender', role: 'Valley Keeper', line: 'Two different creatures can make a whole new song. Try the Cozy Nest!' },
    ],
  },
  ember: {
    id: 'ember', name: 'Ember Highlands', subtitle: 'Brass, beat and bonfire', element: 'fire',
    secondaryElements: ['earth', 'air'],
    description: 'Warm red mesas under a sunset sky. Lava rivers beat like a heart and the rocks glow with brass energy.',
    unlock: { level: 3, coins: 800, requires: 'verdant' },
    palette: {
      skyTop: '#5b2a86', skyHorizon: '#ff9a4d', sunColor: '#ffd27d', ambient: '#ffb98a', fog: '#ffb07a',
      ground: '#d9683a', groundAlt: '#f08a4b', cliff: '#7a3b2e', water: '#ffb347', waterDeep: '#c9431c',
      foliage: ['#c9452c', '#f28c28', '#ffd166', '#8c3b4a'], accent: '#ffd23f', particle: '#ffb347',
    },
    features: { waterfall: true, river: true, floatingRocks: true, snow: false, crystals: false, embers: true, lightning: false, aurora: false, lava: true, giantTrees: false, mushrooms: false, stars: false },
    music: {
      theme: 'rock', bpm: 118, root: 57, scale: 'minor',
      styles: [
        { id: 'rock', name: 'Canyon Rock', theme: 'rock', bpmDelta: 0, description: 'Driving drums and bold brass riffs.' },
        { id: 'jazz', name: 'Bonfire Jazz', theme: 'jazz', bpmDelta: -18, description: 'Swung rhythms and smoky chords.' },
        { id: 'synth', name: 'Lava Synthwave', theme: 'electronic', bpmDelta: 10, description: 'Pulsing synths over a glowing beat.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(2) },
    habitats: ['forge', 'grove'],
    creatureIds: ['cindercub', 'flintail', 'steamuff', 'pyrewing', 'dunewisp', 'cinderpaw', 'magmoth', 'sootwing', 'boilpot', 'ashmane', 'flarefin'],
  },
  tides: {
    id: 'tides', name: 'Crystal Tides', subtitle: 'A lagoon that rings like glass', element: 'water',
    secondaryElements: ['crystal', 'ice'],
    description: 'Turquoise shallows dotted with singing crystals. Mist drifts over the lagoon while crystal crabs keep perfect time.',
    unlock: { level: 5, coins: 2500, requires: 'ember' },
    palette: {
      skyTop: '#177ddc', skyHorizon: '#b8f5ff', sunColor: '#f2ffff', ambient: '#a5ecff', fog: '#b7f2ff',
      ground: '#59d3c2', groundAlt: '#9bead6', cliff: '#4a7f99', water: '#5fe0ff', waterDeep: '#186a9c',
      foliage: ['#14a3a3', '#4fd1c5', '#ff9fd8', '#c8a2ff'], accent: '#ff9fd8', particle: '#d9fbff',
    },
    features: { waterfall: true, river: false, floatingRocks: true, snow: false, crystals: true, embers: false, lightning: false, aurora: false, lava: false, giantTrees: false, mushrooms: false, stars: false },
    music: {
      theme: 'jazz', bpm: 96, root: 62, scale: 'dorian',
      styles: [
        { id: 'jazz', name: 'Lagoon Jazz', theme: 'jazz', bpmDelta: 0, description: 'Brushes, walking bass and sparkling keys.' },
        { id: 'ambient', name: 'Crystal Ambient', theme: 'ambient', bpmDelta: -12, description: 'Slow pads and ringing chimes.' },
        { id: 'trop', name: 'Boat Party', theme: 'tropical', bpmDelta: 6, description: 'Playful island rhythms.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(3) },
    habitats: ['lagoon', 'grove'],
    creatureIds: ['prismite', 'coralyn', 'ripplet', 'cloudfin', 'mudbon', 'tidewhirl', 'shellchoir', 'brinehorn', 'kelpkey', 'fizzcrab', 'crystalyn'],
  },
  thunder: {
    id: 'thunder', name: 'Thunder Peaks', subtitle: 'Storm-lit synths', element: 'electric',
    secondaryElements: ['air', 'crystal'],
    description: 'Jagged purple peaks crackle with lightning. Floating rocks orbit the summits like speakers in a giant sky-stage.',
    unlock: { level: 8, coins: 6000, requires: 'tides' },
    palette: {
      skyTop: '#1b1f4b', skyHorizon: '#7d6bff', sunColor: '#d6d6ff', ambient: '#9aa5ff', fog: '#6a6bd6',
      ground: '#5c5aa8', groundAlt: '#7f7bd6', cliff: '#35335f', water: '#7fdcff', waterDeep: '#2d3c9e',
      foliage: ['#3a3f8f', '#6c7bff', '#ffd23f', '#b5c0ff'], accent: '#ffd23f', particle: '#fff3a0',
    },
    features: { waterfall: true, river: false, floatingRocks: true, snow: false, crystals: true, embers: false, lightning: true, aurora: false, lava: false, giantTrees: false, mushrooms: false, stars: true },
    music: {
      theme: 'electronic', bpm: 128, root: 55, scale: 'minor',
      styles: [
        { id: 'elec', name: 'Storm Circuit', theme: 'electronic', bpmDelta: 0, description: 'Four-on-the-floor with sparkling arps.' },
        { id: 'future', name: 'Ion Future', theme: 'futuristic', bpmDelta: -8, description: 'Glass pads and shimmering bleeps.' },
        { id: 'exp', name: 'Live Wires', theme: 'experimental', bpmDelta: 4, description: 'Unpredictable zaps and found sounds.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(4) },
    habitats: ['forge', 'aerie'],
    creatureIds: ['zibbin', 'stormhorn', 'galeep', 'dunewisp', 'pyrewing', 'voltkit', 'thunderquill', 'sparkmoth', 'zapdrum', 'stormchoir', 'glowfin'],
  },
  frozen: {
    id: 'frozen', name: 'Frozen Kingdom', subtitle: 'Snowlight and silver strings', element: 'ice',
    secondaryElements: ['water', 'air'],
    description: 'An aurora-lit wonderland of glassy ice. Snow falls softly on frozen falls that chime as they flow.',
    unlock: { level: 11, coins: 12000, requires: 'thunder' },
    palette: {
      skyTop: '#26356b', skyHorizon: '#c5ecff', sunColor: '#ffffff', ambient: '#cfe9ff', fog: '#d9efff',
      ground: '#e8f6ff', groundAlt: '#c2e2f7', cliff: '#7fa4c4', water: '#9fe8ff', waterDeep: '#3f7fb5',
      foliage: ['#5b8fb9', '#9fd8f5', '#ffffff', '#b7a6ff'], accent: '#b7a6ff', particle: '#ffffff',
    },
    features: { waterfall: true, river: true, floatingRocks: true, snow: true, crystals: true, embers: false, lightning: false, aurora: true, lava: false, giantTrees: false, mushrooms: false, stars: true },
    music: {
      theme: 'classical', bpm: 88, root: 65, scale: 'major',
      styles: [
        { id: 'classical', name: 'Silver Symphony', theme: 'classical', bpmDelta: 0, description: 'Graceful strings and crystalline harp.' },
        { id: 'orchestral', name: 'Aurora Orchestra', theme: 'orchestral', bpmDelta: -6, description: 'Sweeping, cinematic swells.' },
        { id: 'ambient', name: 'Snowdrift', theme: 'ambient', bpmDelta: -20, description: 'A quiet hush of bells.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(5) },
    habitats: ['lagoon', 'aerie'],
    creatureIds: ['frostbun', 'snowl', 'berglet', 'prismite', 'sunpip', 'icikle', 'snowbell', 'glacierhorn', 'frostfiddle', 'aurorabun', 'hailtapper'],
  },
  whisperwood: {
    id: 'whisperwood', name: 'Whispering Woods', subtitle: 'Old roots, older songs', element: 'earth',
    secondaryElements: ['nature', 'shadow'],
    description: 'A twilight forest of towering ancient trees and glowing mushrooms. The leaves whisper rhythms older than Helios itself.',
    unlock: { level: 14, coins: 20000, requires: 'frozen' },
    palette: {
      skyTop: '#173f3a', skyHorizon: '#8fd694', sunColor: '#eaffc4', ambient: '#9fd3a8', fog: '#7fbf97',
      ground: '#4a8f5c', groundAlt: '#77b567', cliff: '#5b4636', water: '#5fc9b0', waterDeep: '#1f6f66',
      foliage: ['#1f6f4a', '#339966', '#7bd389', '#ffb3e6'], accent: '#ffd166', particle: '#d6ffb0',
    },
    features: { waterfall: true, river: true, floatingRocks: true, snow: false, crystals: false, embers: false, lightning: false, aurora: false, lava: false, giantTrees: true, mushrooms: true, stars: false },
    music: {
      theme: 'tribal', bpm: 100, root: 57, scale: 'dorian',
      styles: [
        { id: 'tribal', name: 'Root Rhythm', theme: 'tribal', bpmDelta: 0, description: 'Deep hand drums and wooden flutes.' },
        { id: 'ambient', name: 'Whispering Canopy', theme: 'ambient', bpmDelta: -16, description: 'Forest drones and soft chimes.' },
        { id: 'orch', name: 'Elder Strings', theme: 'orchestral', bpmDelta: -4, description: 'Mysterious, storybook orchestra.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(6) },
    habitats: ['grove', 'umbra'],
    creatureIds: ['bramblit', 'trufflet', 'elderbark', 'runelet', 'mudbon', 'thornpipe', 'shroomba', 'mossowl', 'bogchoir', 'duskfiddle'],
  },
  celestial: {
    id: 'celestial', name: 'Celestial Heights', subtitle: 'Where the dawn rehearses', element: 'light',
    secondaryElements: ['air', 'cosmic'],
    description: 'Floating islands adrift in golden cloud. Every sunrise is a concert, and the stars stay out just to listen.',
    unlock: { level: 18, coins: 32000, requires: 'whisperwood' },
    palette: {
      skyTop: '#3a4cc0', skyHorizon: '#ffd9a0', sunColor: '#fff0b8', ambient: '#ffe6c2', fog: '#ffe2c2',
      ground: '#f5d98a', groundAlt: '#fff0b3', cliff: '#c9a36b', water: '#a8e6ff', waterDeep: '#5b8fd6',
      foliage: ['#ffb84d', '#ffe08a', '#ff8fab', '#fff6cf'], accent: '#ffd166', particle: '#fff3a8',
    },
    features: { waterfall: true, river: false, floatingRocks: true, snow: false, crystals: true, embers: false, lightning: false, aurora: true, lava: false, giantTrees: false, mushrooms: false, stars: true },
    music: {
      theme: 'orchestral', bpm: 92, root: 67, scale: 'lydian',
      styles: [
        { id: 'orch', name: 'Dawn Orchestra', theme: 'orchestral', bpmDelta: 0, description: 'Rising strings and proud brass.' },
        { id: 'class', name: 'Cloud Chamber', theme: 'classical', bpmDelta: -8, description: 'Airy harp and gentle woodwinds.' },
        { id: 'future', name: 'Sunrise Synth', theme: 'futuristic', bpmDelta: 10, description: 'Glowing pads for a new day.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(7) },
    habitats: ['sanctum', 'aerie'],
    creatureIds: ['lumoth', 'sunpip', 'glimfish', 'seedwing', 'solmane', 'sunbeam', 'halokit', 'prismwing', 'lumenhorn', 'starquill', 'dawndrum', 'moonlark', 'skybell'],
  },
  shadow: {
    id: 'shadow', name: 'Shadow Realm', subtitle: 'Midnight grooves and violet fog', element: 'shadow',
    secondaryElements: ['magic', 'crystal'],
    description: 'A violet twilight world of glowing crystals and drifting mist. Bass notes roll through the valley like distant thunder.',
    unlock: { level: 22, coins: 48000, requires: 'celestial' },
    palette: {
      skyTop: '#140b2e', skyHorizon: '#6d3bd1', sunColor: '#c7a8ff', ambient: '#8f7bd6', fog: '#4b2f8f',
      ground: '#4b3a7a', groundAlt: '#6a52a8', cliff: '#2c1f4f', water: '#9d7bff', waterDeep: '#3f2a8f',
      foliage: ['#3d2a7a', '#8d6be0', '#ff5fa2', '#bca2ff'], accent: '#ff5fa2', particle: '#d6b8ff',
    },
    features: { waterfall: false, river: false, floatingRocks: true, snow: false, crystals: true, embers: false, lightning: false, aurora: true, lava: false, giantTrees: true, mushrooms: true, stars: true },
    music: {
      theme: 'experimental', bpm: 90, root: 51, scale: 'phrygian',
      styles: [
        { id: 'exp', name: 'Velvet Static', theme: 'experimental', bpmDelta: 0, description: 'Murky textures and off-kilter pulse.' },
        { id: 'elec', name: 'Midnight Bass', theme: 'electronic', bpmDelta: 18, description: 'Deep, dark, danceable.' },
        { id: 'amb', name: 'Umbra Drift', theme: 'ambient', bpmDelta: -18, description: 'Slow fog and soft low hums.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(8) },
    habitats: ['umbra', 'sanctum'],
    creatureIds: ['gloamkin', 'shadelet', 'elderbark', 'arcwisp', 'umbrabeat', 'gloomhorn', 'violette', 'spellkey', 'moonreed', 'cinderhex', 'hollowbell'],
  },
  astral: {
    id: 'astral', name: 'Astral Sanctuary', subtitle: 'A choir among the constellations', element: 'cosmic',
    secondaryElements: ['light', 'magic', 'air'],
    description: 'Islands of stardust circle a luminous nebula. Gravity is a suggestion here, and every rock hums with cosmic choirs.',
    unlock: { level: 26, coins: 70000, requires: 'shadow' },
    palette: {
      skyTop: '#0b0f3b', skyHorizon: '#5a4bd6', sunColor: '#d0d8ff', ambient: '#a5a8ff', fog: '#3d3f9e',
      ground: '#5a5cc4', groundAlt: '#8a8cf0', cliff: '#2c2d73', water: '#8fd8ff', waterDeep: '#2d3c9e',
      foliage: ['#4a4bd6', '#b5c0ff', '#ffb3f0', '#fff3a8'], accent: '#b5c0ff', particle: '#ffffff',
    },
    features: { waterfall: false, river: false, floatingRocks: true, snow: false, crystals: true, embers: false, lightning: false, aurora: true, lava: false, giantTrees: false, mushrooms: false, stars: true },
    music: {
      theme: 'ambient', bpm: 84, root: 60, scale: 'lydian',
      styles: [
        { id: 'amb', name: 'Nebula Lullaby', theme: 'ambient', bpmDelta: 0, description: 'Weightless pads and distant bells.' },
        { id: 'future', name: 'Star Drive', theme: 'futuristic', bpmDelta: 22, description: 'Glittering arps at light speed.' },
        { id: 'orch', name: 'Cosmic Overture', theme: 'orchestral', bpmDelta: -2, description: 'A grand, wide-screen theme.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(9) },
    habitats: ['aerie', 'sanctum'],
    creatureIds: ['orbitlo', 'nebulyn', 'stellark', 'arcwisp', 'cometkit', 'starpad', 'orbitbell', 'galaxreed', 'voidchoir', 'pulsar', 'cometwhistle', 'starweaver'],
  },
  arcane: {
    id: 'arcane', name: 'Arcane Nexus', subtitle: 'Where the impossible is in tune', element: 'magic',
    secondaryElements: ['electric', 'shadow', 'cosmic'],
    description: 'The heart of magic in Helios: a kaleidoscopic citadel of floating crystal spires, rune-lit rivers and swirling portals.',
    unlock: { level: 30, coins: 100000, requires: 'astral' },
    palette: {
      skyTop: '#2a0f4f', skyHorizon: '#ff5fa2', sunColor: '#ffe0f2', ambient: '#d6a8ff', fog: '#8a4fd6',
      ground: '#7a4fc4', groundAlt: '#a66ff0', cliff: '#40267a', water: '#ff8fe0', waterDeep: '#7a2fb5',
      foliage: ['#6b2fd6', '#ff5fa2', '#4fd1ff', '#ffe08a'], accent: '#4fd1ff', particle: '#ffd0fb',
    },
    features: { waterfall: true, river: true, floatingRocks: true, snow: false, crystals: true, embers: false, lightning: true, aurora: true, lava: false, giantTrees: false, mushrooms: true, stars: true },
    music: {
      theme: 'futuristic', bpm: 110, root: 61, scale: 'dorian',
      styles: [
        { id: 'future', name: 'Nexus Pulse', theme: 'futuristic', bpmDelta: 0, description: 'Crystal-clear synths and spiralling arps.' },
        { id: 'exp', name: 'Wild Magic', theme: 'experimental', bpmDelta: -12, description: 'Trickster textures and odd meters of colour.' },
        { id: 'orch', name: 'Arcane Orchestra', theme: 'orchestral', bpmDelta: -22, description: 'Stately, mysterious and grand.' },
      ],
    },
    land: { gridSize: 14, initialCells: 64, expansions: EXP_TIER(10) },
    habitats: ['sanctum', 'umbra', 'aerie'],
    creatureIds: ['runelet', 'mystiquil', 'arcwisp', 'stellark', 'heliarch', 'runeflute', 'hexharp', 'spellchoir', 'glamourhorn', 'miragekit', 'runecho', 'arcanebass', 'astralyn'],
  },
};

/** Island order in the travel map (unlock chain). */
export const ISLAND_ORDER: IslandId[] = ISLAND_IDS;
