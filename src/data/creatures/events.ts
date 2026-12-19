import type { CreatureDef } from '../../core/types';
import { mkStages } from './helpers';

/** Limited-time seasonal species. Obtainable only through their event recipe while the event runs. */
export const EVENT_CREATURES: CreatureDef[] = [
  {
    id: 'flurrim', name: 'Flurrim', title: 'The Chimekit', species: 'Snowbelle',
    elements: ['ice', 'light'], category: 'vocal', archetype: 'seasonal', rarity: 'rare',
    description: 'A fluffy snow-kit with tiny bells braided into its tail. Flurrim jingles carols that make snowflakes dance like fireflies.',
    personality: 'Festive, generous, loves singing at doorways.',
    favoriteFoods: ['honeydrop', 'moonmelon'], favoriteDecoration: 'event_aurora_lantern',
    model: {
      bodyPlan: 'quadruped', size: 0.85, bodyColor: '#eaf7ff', bellyColor: '#ffffff', accentColor: '#b7a6ff', eyeColor: '#3a4a8a', pattern: 'spots',
      features: { ears: 'round', horns: 'twin', tail: 'fluffy', arms: 'none', legs: 'stubby', extra: ['ice', 'sparkles', 'halo'] },
      instrument: 'chime', accessoryColor: '#b7a6ff', emissive: '#d9efff',
    },
    music: { voice: 'special-chime', altVoice: 'elec-bell', harmony: 'sixth', role: 'harmony', register: 2, density: 0.55, seed: 211 },
    breedSeconds: 100, coinRate: 16, baseXp: 125, maxLevel: 30,
    stages: mkStages(1.25), unlock: { island: 'frozen', method: 'event', eventId: 'aurora_solstice' }, callSfx: 'chime',
  },
  {
    id: 'tinseltoe', name: 'Tinseltoe', title: 'The Ribbon Dancer', species: 'Sparkribbon',
    elements: ['ice', 'magic'], category: 'instrumental', archetype: 'seasonal', rarity: 'epic',
    description: 'A whirling dancer wrapped in shimmering tinsel ribbons. Every spin shakes a pair of jingle maracas in perfect rhythm.',
    personality: 'Sparkling, theatrical, never stops twirling.',
    favoriteFoods: ['prismmacaron', 'honeydrop'], favoriteDecoration: 'event_solstice_tree',
    model: {
      bodyPlan: 'biped', size: 1.0, bodyColor: '#ff5fa2', bellyColor: '#ffe6f2', accentColor: '#8fe3ff', eyeColor: '#2a1040', pattern: 'stripes',
      features: { ears: 'long', horns: 'twin', tail: 'ribbon', arms: 'long', legs: 'stubby', extra: ['sparkles', 'ring'] },
      instrument: 'maraca', accessoryColor: '#ffd23f', emissive: '#ff9fdc',
    },
    music: { voice: 'elec-bell', altVoice: 'special-chime', harmony: 'third', role: 'percussion', register: 1, density: 0.65, seed: 212 },
    breedSeconds: 140, coinRate: 22, baseXp: 165, maxLevel: 35,
    stages: mkStages(1.35), unlock: { island: 'frozen', method: 'event', eventId: 'aurora_solstice' }, callSfx: 'chime',
  },
  {
    id: 'gourdon', name: 'Gourdon', title: 'The Pumpkin Drum', species: 'Gourdling',
    elements: ['nature', 'fire'], category: 'instrumental', archetype: 'seasonal', rarity: 'rare',
    description: 'A round harvest gourd with a curling stem and a warm glowing grin. Gourdon pats its own drum-tight belly to make autumn beats.',
    personality: 'Jolly, peckish, tells spooky jokes.',
    favoriteFoods: ['emberroot', 'glowloaf'], favoriteDecoration: 'event_bonfire',
    model: {
      bodyPlan: 'blob', size: 1.0, bodyColor: '#ff8c42', bellyColor: '#ffd23f', accentColor: '#4a7a2a', eyeColor: '#fff3a0', pattern: 'stripes',
      features: { ears: 'none', horns: 'antenna', tail: 'none', arms: 'short', legs: 'stubby', extra: ['flames', 'petals'] },
      instrument: 'drum', accessoryColor: '#4a7a2a', emissive: '#ffb347',
    },
    music: { voice: 'drums-tom', altVoice: 'drums-hand', harmony: 'fifth', role: 'drums', register: 0, density: 0.6, seed: 213 },
    breedSeconds: 100, coinRate: 16, baseXp: 125, maxLevel: 30,
    stages: mkStages(1.25), unlock: { island: 'ember', method: 'event', eventId: 'emberfall' }, callSfx: 'rumble',
  },
  {
    id: 'petalope', name: 'Petalope', title: 'The Lily Antelope', species: 'Bloomfawn',
    elements: ['nature', 'crystal'], category: 'vocal', archetype: 'seasonal', rarity: 'rare',
    description: 'A dainty spring fawn whose antlers bloom with glass-petalled flowers. Petalope\'s voice makes buds open in time with the melody.',
    personality: 'Gentle, hopeful, shy around crowds.',
    favoriteFoods: ['sunberry', 'crystalpear'], favoriteDecoration: 'event_bloom_pavilion',
    model: {
      bodyPlan: 'quadruped', size: 1.0, bodyColor: '#ffb3d1', bellyColor: '#fff0f6', accentColor: '#7be0a0', eyeColor: '#3a1a3a', pattern: 'spots',
      features: { ears: 'long', horns: 'twin', tail: 'fluffy', arms: 'none', legs: 'hoof', extra: ['petals', 'crystals', 'sparkles'] },
      instrument: 'none', accessoryColor: '#7be0a0', emissive: '#ffcfe2',
    },
    music: { voice: 'vox-harmony', altVoice: 'vox-choir', harmony: 'fourth', role: 'vocals', register: 1, density: 0.55, seed: 214 },
    breedSeconds: 100, coinRate: 16, baseXp: 125, maxLevel: 30,
    stages: mkStages(1.25), unlock: { island: 'verdant', method: 'event', eventId: 'bloomtide' }, callSfx: 'whistle',
  },
  {
    id: 'regattan', name: 'Regattan', title: 'The Wave Drummer', species: 'Tidedrummer',
    elements: ['water', 'electric'], category: 'instrumental', archetype: 'seasonal', rarity: 'rare',
    description: 'A happy beach-crab with an electric-yellow sail fin. Regattan surfs the shoreline while drumming on driftwood bars.',
    personality: 'Sunny, sporty, always up for a race.',
    favoriteFoods: ['moonmelon', 'melodybisque'], favoriteDecoration: 'event_regatta_flag',
    model: {
      bodyPlan: 'biped', size: 1.0, bodyColor: '#3fa9f5', bellyColor: '#e0f6ff', accentColor: '#ffd23f', eyeColor: '#0f2a52', pattern: 'stripes',
      features: { ears: 'none', horns: 'antenna', tail: 'fin', arms: 'long', legs: 'claw', extra: ['bubbles', 'fin', 'sparkles'] },
      instrument: 'xylophone', accessoryColor: '#ffd23f', emissive: '#8fd8ff',
    },
    music: { voice: 'perc-marimba', altVoice: 'elec-bell', harmony: 'seventh', role: 'percussion', register: 1, density: 0.65, seed: 215 },
    breedSeconds: 100, coinRate: 16, baseXp: 125, maxLevel: 30,
    stages: mkStages(1.25), unlock: { island: 'tides', method: 'event', eventId: 'suncrest' }, callSfx: 'bubble',
  },
];
