import type { BuildingDef, BreedStructureDef, BreedStructureId } from '../core/types';
import { HABITAT_GROUPS } from './elements';

const up = (base: number) => (level: number) => Math.round(base * Math.pow(1.9, level - 1));

function def(d: Omit<BuildingDef, 'maxLevel' | 'upgradeCost'> & Partial<Pick<BuildingDef, 'maxLevel' | 'upgradeCost'>>): BuildingDef {
  const maxLevel = d.maxLevel ?? 1;
  return { ...d, maxLevel, upgradeCost: d.upgradeCost ?? (maxLevel > 1 ? up(d.costCoins) : undefined) };
}

const list: BuildingDef[] = [
  // ---------------------------------------------------------------- Habitats
  def({
    id: 'hab_grove', name: 'Verdant Grove', description: 'A leafy hollow for Nature, Earth and Air creatures. Holds 3 singers; +1 slot every 2 upgrades.', category: 'habitat',
    w: 2, h: 2, costCoins: 150, unlockLevel: 1, maxLevel: 5, icon: 'hab-grove', model: 'habitat',
    habitat: { elements: HABITAT_GROUPS.grove, capacity: 3, coinRate: 1 }, tags: ['habitat', 'grove'],
  }),
  def({
    id: 'hab_forge', name: 'Ember Forge', description: 'A warm stone kiln-house for Fire, Electric and Earth creatures.', category: 'habitat',
    w: 2, h: 2, costCoins: 900, unlockLevel: 4, maxLevel: 5, icon: 'hab-forge', model: 'habitat',
    habitat: { elements: HABITAT_GROUPS.forge, capacity: 3, coinRate: 1.05 }, tags: ['habitat', 'forge'],
  }),
  def({
    id: 'hab_lagoon', name: 'Crystal Lagoon', description: 'A shimmering tidal pool for Water, Ice and Crystal creatures.', category: 'habitat',
    w: 2, h: 2, costCoins: 1800, unlockLevel: 6, maxLevel: 5, icon: 'hab-lagoon', model: 'habitat',
    habitat: { elements: HABITAT_GROUPS.lagoon, capacity: 3, coinRate: 1.1 }, tags: ['habitat', 'lagoon'],
  }),
  def({
    id: 'hab_sanctum', name: 'Lumen Sanctum', description: 'A radiant pavilion for Light, Cosmic and Magic creatures.', category: 'habitat',
    w: 2, h: 2, costCoins: 9000, unlockLevel: 12, maxLevel: 5, icon: 'hab-sanctum', model: 'habitat',
    habitat: { elements: HABITAT_GROUPS.sanctum, capacity: 3, coinRate: 1.15 }, tags: ['habitat', 'sanctum'],
  }),
  def({
    id: 'hab_umbra', name: 'Umbra Den', description: 'A cosy violet cavern for Shadow, Magic and Earth creatures.', category: 'habitat',
    w: 2, h: 2, costCoins: 9000, unlockLevel: 14, maxLevel: 5, icon: 'hab-umbra', model: 'habitat',
    habitat: { elements: HABITAT_GROUPS.umbra, capacity: 3, coinRate: 1.15 }, tags: ['habitat', 'umbra'],
  }),
  def({
    id: 'hab_aerie', name: 'Zenith Aerie', description: 'A sky-high roost for Air, Light, Cosmic and Electric creatures.', category: 'habitat',
    w: 2, h: 2, costCoins: 12000, unlockLevel: 16, maxLevel: 5, icon: 'hab-aerie', model: 'habitat',
    habitat: { elements: HABITAT_GROUPS.aerie, capacity: 3, coinRate: 1.2 }, tags: ['habitat', 'aerie'],
  }),

  // ---------------------------------------------------------------- Breeding structures
  def({
    id: 'breed_nest', name: 'Cozy Breeding Nest', description: 'A soft woven nest where any two creatures, even two of a kind, can compose a new life together. Holds Common and Uncommon discoveries.', category: 'breeding',
    w: 2, h: 2, costCoins: 300, unlockLevel: 2, maxLevel: 3, icon: 'breed-nest', model: 'nest', breedStructure: 'nest', maxCount: 1, tags: ['breeding'],
  }),
  def({
    id: 'breed_chamber', name: 'Harmonic Breeding Chamber', description: 'Tuned crystal walls speed up breeding and unlock Rare creatures.', category: 'breeding',
    w: 3, h: 3, costCoins: 2500, unlockLevel: 7, maxLevel: 3, icon: 'breed-chamber', model: 'chamber', breedStructure: 'chamber', maxCount: 1, tags: ['breeding', 'islands:2'],
  }),
  def({
    id: 'breed_fusion', name: 'Elemental Fusion Chamber', description: 'Blends three elements at once to unlock Epic creatures and hidden triple-element recipes.', category: 'breeding',
    w: 3, h: 3, costCoins: 9000, unlockLevel: 12, maxLevel: 3, icon: 'breed-fusion', model: 'fusion', breedStructure: 'fusion', maxCount: 1, tags: ['breeding', 'islands:3'],
  }),
  def({
    id: 'breed_temple', name: 'Ancient Breeding Temple', description: 'A moss-grown temple with powerful luck. The only place to hatch Legendary creatures.', category: 'breeding',
    w: 3, h: 3, costCoins: 30000, unlockLevel: 18, maxLevel: 3, icon: 'breed-temple', model: 'temple', breedStructure: 'temple', maxCount: 1, tags: ['breeding', 'islands:5'],
  }),
  def({
    id: 'breed_portal', name: 'Celestial Breeding Portal', description: 'A swirling gateway to the stars. Reaches Mythic rarity and the highest luck of all.', category: 'breeding',
    w: 3, h: 3, costCoins: 80000, unlockLevel: 24, maxLevel: 3, icon: 'breed-portal', model: 'portal', breedStructure: 'portal', maxCount: 1, tags: ['breeding', 'islands:7'],
  }),

  // ---------------------------------------------------------------- Nurseries
  def({
    id: 'nursery_bassinet', name: 'Hatchling Nursery', description: 'A warm cradle that incubates one egg at a time. Tap a ready egg to hatch it.', category: 'nursery',
    w: 2, h: 2, costCoins: 500, unlockLevel: 3, maxLevel: 3, icon: 'nursery', model: 'nursery', maxCount: 3, tags: ['nursery'],
  }),

  // ---------------------------------------------------------------- Food: farms
  def({
    id: 'farm_meadow', name: 'Sunberry Patch', description: 'Grows Sunberry. Larger farms unlock better crops.', category: 'food',
    w: 2, h: 2, costCoins: 100, unlockLevel: 1, maxLevel: 5, icon: 'farm-meadow', model: 'farm',
    farm: { recipes: ['sunberry'], plots: 3, growSeconds: 30, baseYield: 2 },
  }),
  def({
    id: 'farm_terrace', name: 'Glowcorn Terrace', description: 'Terraced beds for Sunberry and Glowcorn.', category: 'food',
    w: 2, h: 2, costCoins: 500, unlockLevel: 4, maxLevel: 5, icon: 'farm-terrace', model: 'farm',
    farm: { recipes: ['sunberry', 'glowcorn'], plots: 3, growSeconds: 60, baseYield: 2 },
  }),
  def({
    id: 'farm_greenhouse', name: 'Moonmelon Greenhouse', description: 'A glasshouse that grows Emberroot, Glowcorn and Moonmelon.', category: 'food',
    w: 3, h: 2, costCoins: 2500, unlockLevel: 8, maxLevel: 5, icon: 'farm-greenhouse', model: 'farm',
    farm: { recipes: ['glowcorn', 'emberroot', 'moonmelon'], plots: 4, growSeconds: 120, baseYield: 2 },
  }),
  def({
    id: 'farm_orchard', name: 'Sky Orchard', description: 'Floating trellises that grow Crystalpear, Moonmelon and Emberroot.', category: 'food',
    w: 3, h: 3, costCoins: 12000, unlockLevel: 14, maxLevel: 5, icon: 'farm-orchard', model: 'farm',
    farm: { recipes: ['emberroot', 'moonmelon', 'crystalpear'], plots: 4, growSeconds: 300, baseYield: 2 },
  }),

  // ---------------------------------------------------------------- Food: kitchens
  def({
    id: 'kitchen', name: 'Melody Kitchen', description: 'Cooks crops into tasty meals that give far more XP than raw produce.', category: 'food',
    w: 2, h: 2, costCoins: 400, unlockLevel: 3, maxLevel: 5, icon: 'kitchen', model: 'kitchen',
    farm: { recipes: ['berrytart', 'glowloaf'], plots: 2, growSeconds: 40, baseYield: 1 },
  }),
  def({
    id: 'kitchen_grand', name: 'Grand Canteen', description: 'A busy kitchen that also cooks Melody Bisque.', category: 'food',
    w: 2, h: 2, costCoins: 3500, unlockLevel: 9, maxLevel: 5, icon: 'kitchen', model: 'kitchen',
    farm: { recipes: ['berrytart', 'glowloaf', 'melodybisque'], plots: 3, growSeconds: 60, baseYield: 1 },
  }),
  def({
    id: 'kitchen_banquet', name: 'Banquet Hall', description: 'Prepares feasts, including the legendary Starfeast.', category: 'food',
    w: 3, h: 3, costCoins: 20000, unlockLevel: 16, maxLevel: 5, icon: 'kitchen', model: 'kitchen',
    farm: { recipes: ['glowloaf', 'melodybisque', 'starfeast'], plots: 4, growSeconds: 120, baseYield: 2 },
  }),

  // ---------------------------------------------------------------- Generators
  def({
    id: 'gen_vault', name: 'Sun Vault', description: 'Collects coins over time, even while you are away.', category: 'resource',
    w: 2, h: 2, costCoins: 1200, unlockLevel: 5, maxLevel: 5, icon: 'vault', model: 'vault',
    generator: { resource: 'coins', amount: 150, intervalSeconds: 300, capacity: 1500 },
  }),
  def({
    id: 'gen_wellspring', name: 'Essence Wellspring', description: 'Produces Elemental Essence of this island\'s element. Used in evolution.', category: 'resource',
    w: 2, h: 2, costCoins: 3000, unlockLevel: 7, maxLevel: 5, icon: 'wellspring', model: 'wellspring',
    generator: { resource: 'essence', amount: 1, intervalSeconds: 480, capacity: 12 },
  }),
  def({
    id: 'gen_echo', name: 'Echo Shrine', description: 'Gathers Musical Fragments, the key to advanced music unlocks.', category: 'resource',
    w: 2, h: 2, costCoins: 5000, unlockLevel: 10, maxLevel: 5, icon: 'echo', model: 'echo',
    generator: { resource: 'fragments', amount: 1, intervalSeconds: 720, capacity: 8 },
  }),
  def({
    id: 'gen_starlamp', name: 'Star Lantern', description: 'Slowly condenses Gems from moonlight. Free premium currency every day.', category: 'resource',
    w: 2, h: 2, costCoins: 9000, unlockLevel: 13, maxLevel: 5, icon: 'starlamp', model: 'starlamp',
    generator: { resource: 'gems', amount: 1, intervalSeconds: 1800, capacity: 6 },
  }),
  def({
    id: 'storage_silo', name: 'Granary Silo', description: 'Stores the island\'s harvest. Each level adds +10% crop and meal yield to all farms and kitchens here.', category: 'storage',
    w: 2, h: 2, costCoins: 700, unlockLevel: 4, maxLevel: 5, icon: 'silo', model: 'silo',
  }),

  // ---------------------------------------------------------------- Decorations
  def({ id: 'deco_flowerbed', name: 'Harmonia Flowerbed', description: 'A cheerful flowerbed that makes nearby creatures happier. Appeal +1.', category: 'decoration', w: 1, h: 1, costCoins: 40, unlockLevel: 1, icon: 'flowerbed', model: 'flowerbed', appeal: 1 }),
  def({ id: 'deco_lantern', name: 'Blossom Lantern', description: 'A glowing petal lantern. Appeal +2.', category: 'decoration', w: 1, h: 1, costCoins: 70, unlockLevel: 1, icon: 'lantern', model: 'lantern', appeal: 2 }),
  def({ id: 'deco_windchime', name: 'Chime Tree', description: 'A little tree hung with singing chimes. Appeal +3.', category: 'decoration', w: 1, h: 1, costCoins: 180, unlockLevel: 2, icon: 'windchime', model: 'windchime', appeal: 3 }),
  def({ id: 'deco_arch', name: 'Bloom Arch', description: 'A flower-covered gateway for your plaza. Appeal +4.', category: 'decoration', w: 2, h: 1, costCoins: 260, unlockLevel: 3, icon: 'arch', model: 'arch', appeal: 4 }),
  def({ id: 'deco_fountain', name: 'Singing Fountain', description: 'Its water ripples in time with the island song. Appeal +6.', category: 'decoration', w: 2, h: 2, costCoins: 450, unlockLevel: 4, icon: 'fountain', model: 'fountain', appeal: 6 }),
  def({ id: 'deco_statue', name: 'Muse Statue', description: 'A golden statue of Helios\' first singer. Appeal +8.', category: 'decoration', w: 1, h: 1, costCoins: 900, unlockLevel: 6, icon: 'statue', model: 'statue', appeal: 8 }),
  def({ id: 'deco_totem', name: 'Echo Totem', description: 'A carved totem humming with old songs. Appeal +9.', category: 'decoration', w: 1, h: 1, costCoins: 1200, unlockLevel: 7, icon: 'totem', model: 'totem', appeal: 9 }),
  def({ id: 'deco_stage', name: 'Moonlit Bandstand', description: 'A grand bandstand. Add up to 3 creatures to lead the band. Every few minutes all creatures on the island meet here for a jam and play their own music. Appeal +15.', category: 'musical', w: 3, h: 3, costCoins: 250, unlockLevel: 1, icon: 'stage', model: 'stage', appeal: 15, stage: { slots: 3 }, tags: ['stage', 'music'] }),

  // ---------------------------------------------------------------- Musical structures
  def({ id: 'music_carillon', name: 'Carillon Tower', description: 'Adds a bell carillon to the island backing band. Musical structure.', category: 'musical', w: 2, h: 2, costCoins: 1500, unlockLevel: 5, icon: 'tower', model: 'tower', appeal: 5, musical: { backingBoost: 0.15, name: 'Bell Carillon' } }),
  def({ id: 'music_amp', name: 'Resonance Amp', description: 'A giant amplifier that deepens the island bass and adds a rock edge.', category: 'musical', w: 1, h: 1, costCoins: 1500, unlockLevel: 6, icon: 'amp', model: 'amp', appeal: 3, musical: { backingBoost: 0.15, styleHint: 'rock', name: 'Resonance Amp' } }),
  def({ id: 'music_drum', name: 'Thunder Drum Circle', description: 'Adds hand percussion to the island backing band.', category: 'musical', w: 2, h: 2, costCoins: 2500, unlockLevel: 7, icon: 'drumcircle', model: 'drumcircle', appeal: 5, musical: { backingBoost: 0.2, styleHint: 'tribal', name: 'Thunder Drums' } }),
  def({ id: 'music_choir', name: 'Choir Shell', description: 'A huge shell that sings warm choir pads under your creatures.', category: 'musical', w: 3, h: 2, costCoins: 3500, unlockLevel: 8, icon: 'shell', model: 'shell', appeal: 7, musical: { backingBoost: 0.2, name: 'Choir Shell' } }),
  def({ id: 'music_synth', name: 'Neon Sequencer', description: 'Adds a pulsing arpeggiator layer to the backing band.', category: 'musical', w: 2, h: 2, costCoins: 4500, unlockLevel: 10, icon: 'synth', model: 'synth', appeal: 5, musical: { backingBoost: 0.2, styleHint: 'electronic', name: 'Neon Sequencer' } }),
  def({ id: 'music_organ', name: 'Celestial Organ', description: 'A colossal pipe organ that adds majestic chords to any style.', category: 'musical', w: 3, h: 3, costCoins: 12000, unlockLevel: 15, icon: 'organ', model: 'organ', appeal: 10, musical: { backingBoost: 0.3, name: 'Celestial Organ' } }),

  // ---------------------------------------------------------------- Monuments
  def({ id: 'monu_beacon', name: 'Island Beacon', description: 'A lighthouse of song that guides travellers to your island. Appeal +12.', category: 'monument', w: 2, h: 2, costCoins: 8000, unlockLevel: 11, icon: 'beacon', model: 'beacon', appeal: 12, maxCount: 1 }),
  def({ id: 'monu_helios', name: 'Helios Spire', description: 'The crowning monument of a master composer. Adds a full harmony layer to the band and +30 appeal.', category: 'monument', w: 3, h: 3, costCoins: 25000, unlockLevel: 18, icon: 'spire', model: 'spire', appeal: 30, maxCount: 1, musical: { backingBoost: 0.25, name: 'Helios Spire' } }),

  // ---------------------------------------------------------------- Elemental buildings
  def({ id: 'elem_harmony', name: 'Harmony Shrine', description: 'A calming shrine. Creatures on this island lose happiness at half speed.', category: 'elemental', w: 2, h: 2, costCoins: 3200, unlockLevel: 8, icon: 'harmonyshrine', model: 'harmonyshrine', appeal: 8, maxCount: 1 }),
  def({ id: 'elem_resonator', name: 'Elemental Resonator', description: 'A crystal resonator that produces Elemental Essence faster than a Wellspring.', category: 'elemental', w: 2, h: 2, costCoins: 6000, unlockLevel: 9, maxLevel: 5, icon: 'resonator', model: 'resonator', generator: { resource: 'essence', amount: 2, intervalSeconds: 420, capacity: 12 }, appeal: 4 }),

  // ---------------------------------------------------------------- Event buildings (unlocked through events)
  def({ id: 'event_aurora_lantern', name: 'Aurora Lantern', description: 'A swirling ribbon of northern lights in a lantern. Event decoration. Appeal +6.', category: 'decoration', w: 1, h: 1, costCoins: 0, unlockLevel: 1, icon: 'lantern', model: 'lantern', appeal: 6, tags: ['event', 'event:aurora_solstice'] }),
  def({ id: 'event_solstice_tree', name: 'Solstice Chime Tree', description: 'A frosty tree hung with bells. Adds festive chimes to the band. Event structure. Appeal +10.', category: 'musical', w: 2, h: 2, costCoins: 0, unlockLevel: 1, icon: 'windchime', model: 'windchime', appeal: 10, musical: { backingBoost: 0.1, name: 'Solstice Bells' }, tags: ['event', 'event:aurora_solstice'] }),
  def({ id: 'event_bonfire', name: 'Bonfire Drum', description: 'A great drum around a dancing flame. Event structure. Appeal +10.', category: 'musical', w: 2, h: 2, costCoins: 0, unlockLevel: 1, icon: 'drumcircle', model: 'drumcircle', appeal: 10, musical: { backingBoost: 0.1, name: 'Bonfire Drums' }, tags: ['event', 'event:emberfall'] }),
  def({ id: 'event_bloom_pavilion', name: 'Bloom Pavilion', description: 'A petal-roofed bandstand for spring parades. Event structure. Appeal +10.', category: 'musical', w: 2, h: 2, costCoins: 0, unlockLevel: 1, icon: 'shell', model: 'shell', appeal: 10, musical: { backingBoost: 0.1, name: 'Bloom Strings' }, tags: ['event', 'event:bloomtide'] }),
  def({ id: 'event_regatta_flag', name: 'Regatta Banner', description: 'A bright summer flag that snaps in the breeze. Event decoration. Appeal +5.', category: 'decoration', w: 1, h: 1, costCoins: 0, unlockLevel: 1, icon: 'flowerbed', model: 'flowerbed', appeal: 5, tags: ['event', 'event:suncrest'] }),
];

export const BUILDING_LIST: BuildingDef[] = list;
export const BUILDINGS: Record<string, BuildingDef> = Object.fromEntries(list.map((b) => [b.id, b]));

export const BREED_STRUCTURES: Record<BreedStructureId, BreedStructureDef> = {
  nest: { id: 'nest', name: 'Cozy Breeding Nest', description: 'Basic breeding. Common and Uncommon discoveries.', maxParents: 2, speed: 1, maxRarity: 'uncommon', cost: 25, unlockLevel: 2, buildingId: 'breed_nest' },
  chamber: { id: 'chamber', name: 'Harmonic Breeding Chamber', description: 'Faster breeding. Unlocks Rare creatures.', maxParents: 2, speed: 1.4, maxRarity: 'rare', cost: 80, unlockLevel: 7, unlockIslands: 2, buildingId: 'breed_chamber' },
  fusion: { id: 'fusion', name: 'Elemental Fusion Chamber', description: 'Fuses three elements. Unlocks Epic creatures and triple-element recipes.', maxParents: 2, speed: 1.8, maxRarity: 'epic', cost: 220, unlockLevel: 12, unlockIslands: 3, allowsTriple: true, luck: 0.15, buildingId: 'breed_fusion' },
  temple: { id: 'temple', name: 'Ancient Breeding Temple', description: 'Unlocks Legendary creatures with high luck.', maxParents: 2, speed: 2.3, maxRarity: 'legendary', cost: 600, unlockLevel: 18, unlockIslands: 5, allowsTriple: true, luck: 0.35, buildingId: 'breed_temple' },
  portal: { id: 'portal', name: 'Celestial Breeding Portal', description: 'Reaches Mythic rarity with the best luck of all.', maxParents: 2, speed: 2.8, maxRarity: 'mythic', cost: 1500, unlockLevel: 24, unlockIslands: 7, allowsTriple: true, luck: 0.6, buildingId: 'breed_portal' },
};

export const RARITY_ORDER: Record<string, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
export const RARITY_WEIGHT: Record<string, number> = { common: 100, uncommon: 55, rare: 22, epic: 8, legendary: 2.5, mythic: 0.8 };

export function buildingByIcon(icon: string): BuildingDef | undefined {
  return list.find((b) => b.icon === icon);
}
