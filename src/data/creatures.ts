import type { CreatureDef, ElementId, MusicRole, Rarity } from '../core/types';
import { VERDANT_CREATURES } from './creatures/verdant';
import { EMBER_CREATURES } from './creatures/ember';
import { FROZEN_CREATURES } from './creatures/frozen';
import { WOODS_CREATURES } from './creatures/woods';
import { ASTRAL_CREATURES } from './creatures/astral';
import { EVENT_CREATURES } from './creatures/events';
import { VERDANT2_CREATURES } from './creatures/verdant2';
import { EMBER2_CREATURES } from './creatures/ember2';
import { FROZEN2_CREATURES } from './creatures/frozen2';
import { WOODS2_CREATURES } from './creatures/woods2';
import { ASTRAL2_CREATURES } from './creatures/astral2';
import { EVENT2_CREATURES } from './creatures/events2';
export { RARITY_INFO } from './creatures/helpers';

export const CREATURE_LIST: CreatureDef[] = [
  ...VERDANT_CREATURES,
  ...EMBER_CREATURES,
  ...FROZEN_CREATURES,
  ...WOODS_CREATURES,
  ...ASTRAL_CREATURES,
  ...EVENT_CREATURES,
  ...VERDANT2_CREATURES,
  ...EMBER2_CREATURES,
  ...FROZEN2_CREATURES,
  ...WOODS2_CREATURES,
  ...ASTRAL2_CREATURES,
  ...EVENT2_CREATURES,
];

export const CREATURES: Record<string, CreatureDef> = Object.fromEntries(CREATURE_LIST.map((c) => [c.id, c]));

export const STARTER_SPECIES = 'pipmoss';

export function creature(id: string): CreatureDef {
  const c = CREATURES[id];
  if (!c) throw new Error(`Unknown creature species: ${id}`);
  return c;
}

export function isEventCreature(c: CreatureDef): boolean {
  return c.unlock.method === 'event';
}

export function creaturesByElement(el: ElementId): CreatureDef[] {
  return CREATURE_LIST.filter((c) => c.elements.includes(el));
}

export function creaturesByRole(role: MusicRole): CreatureDef[] {
  return CREATURE_LIST.filter((c) => c.music.role === role);
}

/** Market price list for single-element species. Returns null when the species is not sold in the market. */
export function marketSpecies(): { def: CreatureDef; priceCoins: number; island: string }[] {
  const out: { def: CreatureDef; priceCoins: number; island: string }[] = [];
  for (const def of CREATURE_LIST) {
    if (def.unlock.method === 'market' && def.unlock.priceCoins) {
      out.push({ def, priceCoins: def.unlock.priceCoins, island: def.unlock.island });
    }
  }
  return out;
}

/** XP needed to go from `level` to `level + 1`. Gentle curve: L1→2 = baseXp, each level +18%. */
export function xpForNext(def: CreatureDef, level: number): number {
  return Math.round(def.baseXp * Math.pow(1.18, level - 1));
}

export const CATEGORY_LABELS: Record<string, string> = {
  vocal: 'Vocal', instrumental: 'Instrumental', special: 'Special',
};

export const ROLE_LABELS: Record<MusicRole, string> = {
  bass: 'Bass', drums: 'Drums', percussion: 'Percussion', vocals: 'Vocals', melody: 'Melody',
  harmony: 'Harmony', strings: 'Strings', electronic: 'Electronic', ambient: 'Ambient', special: 'Special FX',
};

export const RARITY_RANK: Record<Rarity, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
