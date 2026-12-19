import type { BreedStructureId, BreedingRecipe, CreatureDef, ElementId } from '../core/types';
import { CREATURES, CREATURE_LIST, RARITY_RANK } from './creatures';
import { BREED_STRUCTURES, RARITY_WEIGHT } from './buildings';
import { hashString, pickWeighted } from '../core/rng';

/** Explicit recipes: hidden combinations and event-exclusive pairings. */
export const RECIPES: BreedingRecipe[] = [
  { id: 'r_antleroot', parents: ['mosshorn', 'lilylo'], child: 'antleroot', weight: 12, structures: ['fusion', 'temple', 'portal'], hidden: true },
  { id: 'r_solmane', parents: ['pyrewing', 'lumoth'], child: 'solmane', weight: 5, structures: ['temple', 'portal'], hidden: true },
  { id: 'r_heliarch', parents: ['solmane', 'stellark'], child: 'heliarch', weight: 3, structures: ['portal'], hidden: true },
  { id: 'r_flurrim', parents: ['frostbun', 'lumoth'], child: 'flurrim', weight: 60, eventId: 'aurora_solstice' },
  { id: 'r_tinseltoe', parents: ['runelet', 'frostbun'], child: 'tinseltoe', weight: 8, structures: ['fusion', 'temple', 'portal'], eventId: 'aurora_solstice', hidden: true },
  { id: 'r_gourdon', parents: ['pipmoss', 'cindercub'], child: 'gourdon', weight: 60, eventId: 'emberfall' },
  { id: 'r_petalope', parents: ['pipmoss', 'prismite'], child: 'petalope', weight: 60, eventId: 'bloomtide' },
  { id: 'r_regattan', parents: ['ripplet', 'zibbin'], child: 'regattan', weight: 60, eventId: 'suncrest' },
  { id: 'r_frostjingle', parents: ['berglet', 'snowl'], child: 'frostjingle', weight: 60, eventId: 'aurora_solstice' },
  { id: 'r_aurorawren', parents: ['sunpip', 'frostbun'], child: 'aurorawren', weight: 60, eventId: 'aurora_solstice' },
  { id: 'r_pumpkix', parents: ['trufflet', 'cindercub'], child: 'pumpkix', weight: 60, eventId: 'emberfall' },
  { id: 'r_cinderfox', parents: ['flintail', 'steamuff'], child: 'cinderfox', weight: 60, eventId: 'emberfall' },
  { id: 'r_harvesthorn', parents: ['cindercub', 'lumoth'], child: 'harvesthorn', weight: 8, structures: ['fusion', 'temple', 'portal'], eventId: 'emberfall', hidden: true },
  { id: 'r_blossomkit', parents: ['seedwing', 'prismite'], child: 'blossomkit', weight: 60, eventId: 'bloomtide' },
  { id: 'r_dewchoir', parents: ['lilylo', 'ripplet'], child: 'dewchoir', weight: 60, eventId: 'bloomtide' },
  { id: 'r_maypole', parents: ['galeep', 'trufflet'], child: 'maypole', weight: 8, structures: ['fusion', 'temple', 'portal'], eventId: 'bloomtide', hidden: true },
  { id: 'r_surfkit', parents: ['coralyn', 'zibbin'], child: 'surfkit', weight: 60, eventId: 'suncrest' },
  { id: 'r_suncresthorn', parents: ['prismite', 'sunpip'], child: 'suncresthorn', weight: 8, structures: ['fusion', 'temple', 'portal'], eventId: 'suncrest', hidden: true },
];

/** Plain-language hints for hidden / special recipes, shown in the journal. */
export const RECIPE_HINTS: Record<string, string> = {
  antleroot: 'Rumour says the bog baritone and the pond chorister share a secret that only a Fusion Chamber can hear.',
  solmane: 'An old song tells of a fire hawk and a glowmoth who sing the dawn awake in an Ancient Temple.',
  tinseltoe: 'During Aurora Solstice, a Hex Bun and a Snowkit may twirl together in a Fusion Chamber or better.',
  heliarch: 'The First Voice answers only to the Dawning Roar and the Zodiac Foal, inside a Celestial Portal.',
  flurrim: 'During Aurora Solstice, a Snowkit and a Glowmoth can hatch a chimekit. Any breeding structure will do.',
  frostjingle: 'During Aurora Solstice, a Glacier Baritone and a Snow Owl can raise a sleigh-bell bass. Any breeding structure will do.',
  aurorawren: 'During Aurora Solstice, a Dawn Finch and a Snow Harpist can hatch a lights soprano. Any breeding structure will do.',
  pumpkix: 'During Emberfall, a Spore Shaker and a Trumpet Cub can grow a gourd fiddler. Any breeding structure will do.',
  cinderfox: 'During Emberfall, a Spark Tom and a Kettle Beatbox can hatch a bonfire beatboxer. Any breeding structure will do.',
  harvesthorn: 'During Emberfall, a Trumpet Cub and a Glowmoth may call a lantern horn in a Fusion Chamber or better.',
  blossomkit: 'During Bloomtide, a Harpwing and a Crystal Crab can hatch a petal fiddler. Any breeding structure will do.',
  dewchoir: 'During Bloomtide, a Pond Chorister and a Plucky Tidepup can hatch a spring choir. Any breeding structure will do.',
  maypole: 'During Bloomtide, a Breeze Piper and a Spore Shaker may raise a ribbon piper in a Fusion Chamber or better.',
  surfkit: 'During Suncrest, a Reef Soprano and a Static Spark can hatch a wave ukulele. Any breeding structure will do.',
  suncresthorn: 'During Suncrest, a Crystal Crab and a Dawn Finch may call a regatta horn in a Fusion Chamber or better.',
};

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/**
 * Message shown when the same pair already has an egg on the way.
 * The offspring is named only when the player already knows that species; a new discovery stays a surprise.
 */
export function pendingPairMessage(aId: string, bId: string, childId: string, childKnown: boolean): string {
  const a = CREATURES[aId]?.name ?? aId;
  const b = CREATURES[bId]?.name ?? bId;
  const child = CREATURES[childId]?.name;
  if (childKnown && child) {
    return `You already paired ${a} and ${b}. Their egg on the way is ${child}. Hatch it first, then you can pair them again.`;
  }
  return `You already paired ${a} and ${b}. Hatch their egg on the way first, then you can pair them again.`;
}

/**
 * Parent order matters: slot A leads the song. Each candidate gets a stable weight tilt (x0.75 to x1.35)
 * from the ordered pair A > B > child, so A x B and B x A give a different mix of chances.
 */
function orderBias(aId: string, bId: string, childId: string): number {
  const h = hashString(`${aId}>${bId}>${childId}`) >>> 0;
  return 0.75 + 0.6 * (h / 0xffffffff);
}

export interface BreedCandidate {
  childId: string;
  weight: number;
  probability: number;
  source: 'elements' | 'recipe';
  recipeId?: string;
}

export type BreedBlockReason =
  | 'same_species' | 'too_many_elements' | 'needs_fusion' | 'structure_too_weak' | 'incompatible';

export interface BreedEligibility {
  ok: boolean;
  reason?: BreedBlockReason;
  candidates: BreedCandidate[];
  union: ElementId[];
}

function sameElements(a: ElementId[], b: ElementId[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((e) => set.has(e));
}

/**
 * Pure breeding calculation.
 * - Elemental rule: the offspring has exactly the combined element set of both parents, up to 3 elements.
 * - Explicit recipes add hidden or event-only outcomes.
 * - Same-species pairs are only allowed through an explicit recipe.
 * - The first parent (slot A) leads: candidate weights depend on the parent order, so A x B and B x A have different chances.
 */
export function getBreedEligibility(
  aId: string,
  bId: string,
  structureId: BreedStructureId,
  activeEvents: string[] = [],
): BreedEligibility {
  const a = CREATURES[aId];
  const b = CREATURES[bId];
  const structure = BREED_STRUCTURES[structureId];
  const union: ElementId[] = [];
  for (const e of [...(a?.elements ?? []), ...(b?.elements ?? [])]) if (!union.includes(e)) union.push(e);
  if (!a || !b) return { ok: false, reason: 'incompatible', candidates: [], union };

  const sameSpecies = aId === bId;
  const raw: BreedCandidate[] = [];

  // Explicit recipes
  for (const r of RECIPES) {
    if (pairKey(r.parents[0], r.parents[1]) !== pairKey(aId, bId)) continue;
    if (r.eventId && !activeEvents.includes(r.eventId)) continue;
    if (r.structures && !r.structures.includes(structureId)) continue;
    const child = CREATURES[r.child];
    if (!child) continue;
    if (RARITY_RANK[child.rarity] > RARITY_RANK[structure.maxRarity]) continue;
    raw.push({ childId: r.child, weight: r.weight, probability: 0, source: 'recipe', recipeId: r.id });
  }

  // Natural elemental outcomes
  if (!sameSpecies && union.length <= 3) {
    for (const def of CREATURE_LIST) {
      if (def.unlock.method === 'event') continue;
      if (!sameElements(def.elements, union)) continue;
      if (RARITY_RANK[def.rarity] > RARITY_RANK[structure.maxRarity]) continue;
      // Three-element offspring always need a fusion-capable structure.
      if (def.elements.length >= 3 && !structure.allowsTriple) continue;
      const weight = RARITY_WEIGHT[def.rarity] * (1 + (structure.luck ?? 0));
      raw.push({ childId: def.id, weight, probability: 0, source: 'elements' });
    }
  }

  // Merge duplicates (keep highest weight)
  const merged = new Map<string, BreedCandidate>();
  for (const c of raw) {
    const prev = merged.get(c.childId);
    if (!prev || prev.weight < c.weight) merged.set(c.childId, { ...c });
  }
  const candidates = [...merged.values()];
  for (const c of candidates) c.weight *= orderBias(aId, bId, c.childId);
  const total = candidates.reduce((s, c) => s + c.weight, 0);
  for (const c of candidates) c.probability = total > 0 ? c.weight / total : 0;

  if (candidates.length > 0) return { ok: true, candidates, union };

  // Work out a helpful reason
  if (sameSpecies) return { ok: false, reason: 'same_species', candidates: [], union };
  if (union.length > 3) return { ok: false, reason: 'too_many_elements', candidates: [], union };
  const naturalFit = CREATURE_LIST.some(
    (d) => d.unlock.method !== 'event' && sameElements(d.elements, union),
  );
  const tripleBlocked = union.length >= 3 && !structure.allowsTriple;
  if (tripleBlocked) return { ok: false, reason: 'needs_fusion', candidates: [], union };
  if (naturalFit) return { ok: false, reason: 'structure_too_weak', candidates: [], union };
  return { ok: false, reason: 'incompatible', candidates: [], union };
}

export const BLOCK_MESSAGES: Record<BreedBlockReason, string> = {
  same_species: 'Two creatures of the same species rarely surprise anyone. Try a different partner.',
  too_many_elements: 'These two elements are too wild together. Only a secret recipe could combine them.',
  needs_fusion: 'This pairing needs three elements. Build an Elemental Fusion Chamber!',
  structure_too_weak: 'A rarer creature might come from this pair. Try a better breeding structure!',
  incompatible: 'These two creatures cannot make music together. Try another combination.',
};

export function pickBreedOutcome(aId: string, bId: string, structureId: BreedStructureId, activeEvents: string[], rng: () => number): string | null {
  const el = getBreedEligibility(aId, bId, structureId, activeEvents);
  if (!el.ok) return null;
  const choice = pickWeighted(el.candidates, (c) => c.weight, rng);
  return choice ? choice.childId : null;
}

/** Structure upgrades shorten breeding time: -10% per level above 1 (max level 3 = -20%). */
export function breedTimeMult(structureLevel: number): number {
  return 1 - 0.1 * Math.min(2, Math.max(0, structureLevel - 1));
}

/** Nursery upgrades shorten egg incubation: -10% per level above 1 (max level 3 = -20%). */
export function hatchTimeMult(nurseryLevel: number): number {
  return 1 - 0.1 * Math.min(2, Math.max(0, nurseryLevel - 1));
}

/** Seconds until the egg is laid. Parents' levels speed things up by up to 25%. Structure level speeds it up by 10% per level. */
export function breedDuration(child: CreatureDef, structureId: BreedStructureId, parentLevels: number[] = [1, 1], structureLevel = 1): number {
  const s = BREED_STRUCTURES[structureId];
  const bonus = Math.min(0.25, Math.max(0, (parentLevels[0] + parentLevels[1] - 2) * 0.0125));
  return Math.max(6, Math.round((child.breedSeconds / s.speed) * (1 - bonus) * breedTimeMult(structureLevel)));
}

/** Coin cost of one breeding attempt. */
export function breedCost(structureId: BreedStructureId, parentRarities: string[] = []): number {
  const s = BREED_STRUCTURES[structureId];
  const rTable: Record<string, number> = { common: 0, uncommon: 0.2, rare: 0.5, epic: 1, legendary: 1.8, mythic: 3 };
  const rBonus = parentRarities.length ? parentRarities.reduce((sum, r) => sum + (rTable[r] || 0), 0) / parentRarities.length : 0;
  return Math.round(s.cost * (1 + rBonus));
}

/** Incubation time in the nursery before an egg can hatch. Nursery level speeds it up by 10% per level. */
export function hatchDuration(child: CreatureDef, nurseryLevel = 1): number {
  return Math.max(12, Math.round(child.breedSeconds * 0.3 * hatchTimeMult(nurseryLevel)));
}

export function discoverBonusCoins(child: CreatureDef): number {
  const base: Record<string, number> = { common: 150, uncommon: 300, rare: 800, epic: 2500, legendary: 8000, mythic: 25000 };
  return base[child.rarity] ?? 150;
}

export function discoverBonusGems(child: CreatureDef): number {
  const base: Record<string, number> = { common: 2, uncommon: 4, rare: 8, epic: 15, legendary: 30, mythic: 60 };
  return base[child.rarity] ?? 2;
}

/** Recipes whose parents are known to the player and whose child is already discovered. */
export function knownRecipes(discovered: Record<string, number>): BreedingRecipe[] {
  return RECIPES.filter((r) => discovered[r.child] && !r.eventId);
}
