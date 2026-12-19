import type { CreatureDef, EvolutionRequirement, Rarity } from '../../core/types';

export const RARITY_INFO: Record<Rarity, { name: string; color: string; glow: string; stars: number }> = {
  common: { name: 'Common', color: '#a9c1d9', glow: '#d6e8f7', stars: 1 },
  uncommon: { name: 'Uncommon', color: '#6fdc8c', glow: '#b8f5c6', stars: 2 },
  rare: { name: 'Rare', color: '#5aa9ff', glow: '#a9d6ff', stars: 3 },
  epic: { name: 'Epic', color: '#c77dff', glow: '#e6c2ff', stars: 4 },
  legendary: { name: 'Legendary', color: '#ffb347', glow: '#ffe0a3', stars: 5 },
  mythic: { name: 'Mythic', color: '#ff5fa2', glow: '#ffb3d1', stars: 6 },
};

type StageOverride = Partial<Record<number, Partial<EvolutionRequirement>>>;

/** Standard evolution pathway. `mult` raises costs for rarer species. */
export function mkStages(mult = 1, special: StageOverride = {}): EvolutionRequirement[] {
  const base: EvolutionRequirement[] = [
    { stage: 1, level: 3, essence: 2, unlocks: 'Young form: livelier idle moves and a clearer voice.' },
    { stage: 2, level: 6, essence: 5, unlocks: 'Mature form: bigger, brighter and earns 30% more coins.' },
    { stage: 3, level: 10, essence: 12, fragments: 3, unlocks: 'Advanced form: sings an extra counter-line in the mix.' },
    { stage: 4, level: 16, essence: 24, fragments: 8, unlocks: 'Ascended form: aura glow and an extra sparkle layer.' },
    { stage: 5, level: 24, essence: 45, fragments: 18, unlocks: 'Legendary form: radiant finale look and the fullest music layer.' },
  ];
  return base.map((s) => {
    const merged: EvolutionRequirement = { ...s, ...(special[s.stage] ?? {}) };
    merged.level = Math.max(merged.level, Math.round(merged.level * mult));
    merged.essence = Math.round((merged.essence ?? 0) * mult * 10) / 10;
    if (merged.fragments) merged.fragments = Math.round(merged.fragments * mult);
    return merged;
  });
}

type NewCreature = Omit<CreatureDef, 'stages' | 'maxLevel' | 'callSfx'> & {
  /** Evolution cost multiplier (1 = standard). */
  mult?: number;
  maxLevel?: number;
  callSfx?: CreatureDef['callSfx'];
};

/** Build a full creature definition from a compact record. */
export function mkCreature(o: NewCreature): CreatureDef {
  const { mult = 1, maxLevel = 30, callSfx = 'chirp', ...rest } = o;
  return { ...rest, maxLevel, stages: mkStages(mult), callSfx };
}

export const ALL_CREATURE_FIELDS_DOC = 'See src/core/types.ts CreatureDef.';
export type { CreatureDef };
