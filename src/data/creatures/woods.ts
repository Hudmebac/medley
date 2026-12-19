import type { CreatureDef } from '../../core/types';
import { mkStages } from './helpers';

/** Whispering Woods and Shadow Realm roster (5 species). */
export const WOODS_CREATURES: CreatureDef[] = [
  {
    id: 'bramblit', name: 'Bramblit', title: 'The Thicket Fiddler', species: 'Thicketling',
    elements: ['nature'], category: 'instrumental', archetype: 'strings', rarity: 'common',
    description: 'A twiggy forest sprite with a bow made from a supple vine. Bramblit plays a fiddle grown from bramblewood, and mushrooms sprout wherever it dances.',
    personality: 'Earnest, rustic, tells tall tales.',
    favoriteFoods: ['sunberry', 'glowloaf'], favoriteDecoration: 'deco_windchime',
    model: {
      bodyPlan: 'biped', size: 1.0, bodyColor: '#3f9a5f', bellyColor: '#d9f2c0', accentColor: '#ffb3e6', eyeColor: '#143a1a', pattern: 'spots',
      features: { ears: 'pointed', horns: 'twin', tail: 'long', arms: 'long', legs: 'claw', extra: ['petals', 'mushroom'] },
      instrument: 'lute', accessoryColor: '#8b5a2b',
    },
    music: { voice: 'str-bowed', altVoice: 'str-pluck', harmony: 'third', role: 'strings', register: 0, density: 0.55, seed: 171 },
    breedSeconds: 60, coinRate: 12, baseXp: 105, maxLevel: 30,
    stages: mkStages(1.2), unlock: { island: 'whisperwood', method: 'market', priceCoins: 20000 }, callSfx: 'chirp',
  },
  {
    id: 'trufflet', name: 'Trufflet', title: 'The Spore Shaker', species: 'Sporeling',
    elements: ['nature', 'earth'], category: 'instrumental', archetype: 'percussion', rarity: 'uncommon',
    description: 'A little mushroom creature with a spotted cap and two maracas made from puffball spores. Trufflet shakes them to a bouncy forest beat.',
    personality: 'Bubbly, giggly, sneezes sparkles.',
    favoriteFoods: ['glowcorn', 'berrytart'], favoriteDecoration: 'deco_flowerbed',
    model: {
      bodyPlan: 'blob', size: 0.85, bodyColor: '#c98a5a', bellyColor: '#f5deb3', accentColor: '#ff8fab', eyeColor: '#3a2414', pattern: 'spots',
      features: { ears: 'none', horns: 'none', tail: 'none', arms: 'short', legs: 'stubby', extra: ['mushroom', 'sparkles'] },
      instrument: 'maraca', accessoryColor: '#ff8fab',
    },
    music: { voice: 'perc-shaker', altVoice: 'perc-marimba', harmony: 'fifth', role: 'percussion', register: 1, density: 0.6, seed: 172 },
    breedSeconds: 55, coinRate: 7, baseXp: 66, maxLevel: 30,
    stages: mkStages(1.05), unlock: { island: 'verdant', method: 'breed' }, callSfx: 'purr',
  },
  {
    id: 'elderbark', name: 'Elderbark', title: 'The Grove Warden', species: 'Grovetitan',
    elements: ['nature', 'earth', 'shadow'], category: 'special', archetype: 'ancient', rarity: 'epic',
    description: 'A towering tree-spirit with lantern-lit eyes and branches that creak in harmony. Elderbark drones a deep, earthy hum that feels as old as the forest floor.',
    personality: 'Patient, protective, speaks very slowly.',
    favoriteFoods: ['melodybisque', 'starfeast'], favoriteDecoration: 'deco_totem',
    model: {
      bodyPlan: 'biped', size: 1.75, bodyColor: '#5b6e3a', bellyColor: '#b9a77a', accentColor: '#b7a6ff', eyeColor: '#b7f5ff', pattern: 'scales',
      features: { ears: 'long', horns: 'crown', tail: 'long', arms: 'long', legs: 'hoof', extra: ['mane', 'mushroom', 'aura', 'crystals'] },
      instrument: 'pad', accessoryColor: '#b7a6ff', emissive: '#b7f5ff',
    },
    music: { voice: 'special-drone', altVoice: 'synth-pad', harmony: 'fourth', role: 'ambient', register: -1, density: 0.4, seed: 173 },
    breedSeconds: 200, coinRate: 20, baseXp: 170, maxLevel: 40,
    stages: mkStages(1.45), unlock: { island: 'whisperwood', method: 'breed' }, callSfx: 'rumble',
  },
  {
    id: 'gloamkin', name: 'Gloamkin', title: 'The Dusk Hummer', species: 'Duskling',
    elements: ['shadow'], category: 'vocal', archetype: 'deepbass', rarity: 'common',
    description: 'A velvety shadow-blob with sleepy golden eyes and a faint violet halo. Gloamkin hums low synth-like bass notes that glow softly in the dark.',
    personality: 'Sleepy, cuddly, poetic after midnight.',
    favoriteFoods: ['moonmelon', 'berrytart'], favoriteDecoration: 'deco_lantern',
    model: {
      bodyPlan: 'blob', size: 1.05, bodyColor: '#5b3fa8', bellyColor: '#bca2ff', accentColor: '#ff5fa2', eyeColor: '#ffe066', pattern: 'gradient',
      features: { ears: 'pointed', horns: 'none', tail: 'ribbon', arms: 'short', legs: 'float', extra: ['aura', 'ring'] },
      instrument: 'pad', accessoryColor: '#ff5fa2', emissive: '#9d7bff',
    },
    music: { voice: 'synth-pad', altVoice: 'vox-deep', harmony: 'seventh', role: 'bass', register: -2, density: 0.45, seed: 181 },
    breedSeconds: 65, coinRate: 14, baseXp: 120, maxLevel: 30,
    stages: mkStages(1.3), unlock: { island: 'shadow', method: 'market', priceCoins: 48000 }, callSfx: 'purr',
  },
  {
    id: 'shadelet', name: 'Shadelet', title: 'The Umbra Trickster', species: 'Umbrafox',
    elements: ['shadow', 'magic'], category: 'instrumental', archetype: 'electronic', rarity: 'uncommon',
    description: 'A three-tailed fox kit made of violet smoke. Shadelet\'s keytar plays sly, sliding arpeggios and its eyes flash pink when it is up to mischief.',
    personality: 'Sly, clever, hides your snacks.',
    favoriteFoods: ['honeydrop', 'moonmelon'], favoriteDecoration: 'music_synth',
    model: {
      bodyPlan: 'quadruped', size: 0.95, bodyColor: '#3d2a6e', bellyColor: '#9d7bff', accentColor: '#ff5fa2', eyeColor: '#ffd6f2', pattern: 'none',
      features: { ears: 'pointed', horns: 'twin', tail: 'fluffy', arms: 'none', legs: 'claw', extra: ['aura', 'gem'] },
      instrument: 'keys', accessoryColor: '#ff5fa2', emissive: '#b07aff',
    },
    music: { voice: 'synth-arp', altVoice: 'synth-lead', harmony: 'sixth', role: 'electronic', register: -1, density: 0.6, seed: 182 },
    breedSeconds: 90, coinRate: 16, baseXp: 125, maxLevel: 30,
    stages: mkStages(1.3), unlock: { island: 'shadow', method: 'breed' }, callSfx: 'chirp',
  },
];
