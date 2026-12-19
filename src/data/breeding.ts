import type { BreedStructureId, BreedingRecipe, CreatureDef, ElementId } from '../core/types';
import { CREATURES, CREATURE_LIST, RARITY_RANK } from './creatures';
import { BREED_STRUCTURES, RARITY_WEIGHT } from './buildings';
import { hashString, pickWeighted } from '../core/rng';

/** Explicit recipes: hidden combinations, counter-songs and event-exclusive pairings. */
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
  // Counter-songs: ordered odd chords. A + ABA can resolve to C when the slots are swapped or mixed.
  { id: 'r_counter_duskfiddle', parents: ['pipmoss', 'antleroot'], child: 'duskfiddle', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_elderbark', parents: ['antleroot', 'pipmoss'], child: 'elderbark', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_dawndrum', parents: ['thumpot', 'solmane'], child: 'dawndrum', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_ashmane', parents: ['solmane', 'thumpot'], child: 'ashmane', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_shellchoir', parents: ['ripplet', 'skybell'], child: 'shellchoir', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_moonreed', parents: ['skybell', 'ripplet'], child: 'moonreed', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_snowbell', parents: ['frostbun', 'solmane'], child: 'snowbell', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_aurorabun', parents: ['solmane', 'frostbun'], child: 'aurorabun', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_stormhorn', parents: ['galeep', 'antleroot'], child: 'stormhorn', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_hexharp', parents: ['antleroot', 'galeep'], child: 'hexharp', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_magmoth', parents: ['cindercub', 'antleroot'], child: 'magmoth', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_cinderhex', parents: ['antleroot', 'cindercub'], child: 'cinderhex', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_pulsar', parents: ['zibbin', 'heliarch'], child: 'pulsar', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_sparkmoth', parents: ['heliarch', 'zibbin'], child: 'sparkmoth', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_starweaver', parents: ['lumoth', 'heliarch'], child: 'starweaver', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
  { id: 'r_counter_prismwing', parents: ['heliarch', 'lumoth'], child: 'prismwing', weight: 60, structures: ['fusion', 'temple', 'portal'], hidden: true, ordered: true },
];

/** Plain-language hints for hidden / special recipes, shown in the journal and Breed panel. */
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
  duskfiddle: 'Counter-song: Pipmoss in slot A with Antleroot in slot B, in an Elemental Fusion Chamber or better. The odd chord folds into a shadow-fiddle.',
  elderbark: 'Counter-song: Antleroot in slot A with Pipmoss in slot B, in an Elemental Fusion Chamber or better. The chord bends into an elder bark.',
  dawndrum: 'Counter-song: Thumpot in slot A with Solmane in slot B, in an Elemental Fusion Chamber or better. The odd chord rings out as a dawn drum.',
  ashmane: 'Counter-song: Solmane in slot A with Thumpot in slot B, in an Elemental Fusion Chamber or better. The chord burns down to an ash mane.',
  shellchoir: 'Counter-song: Ripplet in slot A with Skybell in slot B, in an Elemental Fusion Chamber or better. The odd chord chimes as a shell choir.',
  moonreed: 'Counter-song: Skybell in slot A with Ripplet in slot B, in an Elemental Fusion Chamber or better. The chord bends into a moon reed.',
  snowbell: 'Counter-song: Frostbun in slot A with Solmane in slot B, in an Elemental Fusion Chamber or better. The odd chord cools into a snow bell.',
  aurorabun: 'Counter-song: Solmane in slot A with Frostbun in slot B, in an Elemental Fusion Chamber or better. The chord glows as an aurora bun.',
  stormhorn: 'Counter-song: Galeep in slot A with Antleroot in slot B, in an Elemental Fusion Chamber or better. The odd chord crackles into a storm horn.',
  hexharp: 'Counter-song: Antleroot in slot A with Galeep in slot B, in an Elemental Fusion Chamber or better. The chord twists into a hex harp.',
  magmoth: 'Counter-song: Cindercub in slot A with Antleroot in slot B, in an Elemental Fusion Chamber or better. The odd chord smoulders into a magma moth.',
  cinderhex: 'Counter-song: Antleroot in slot A with Cindercub in slot B, in an Elemental Fusion Chamber or better. The chord darkens into a cinder hex.',
  pulsar: 'Counter-song: Zibbin in slot A with Heliarch in slot B, in an Elemental Fusion Chamber or better. The odd chord pulses into a pulsar.',
  sparkmoth: 'Counter-song: Heliarch in slot A with Zibbin in slot B, in an Elemental Fusion Chamber or better. The chord sparks into a spark moth.',
  starweaver: 'Counter-song: Lumoth in slot A with Heliarch in slot B, in an Elemental Fusion Chamber or better. The odd chord spins a star weaver.',
  prismwing: 'Counter-song: Heliarch in slot A with Lumoth in slot B, in an Elemental Fusion Chamber or better. The chord splits into a prism wing.',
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

export type BreedSource = 'elements' | 'fold' | 'chorus' | 'recipe';

export interface BreedCandidate {
  childId: string;
  weight: number;
  probability: number;
  /** `elements` exact element match, `fold` simplified chord, `chorus` same-species Twin Song, `recipe` explicit recipe. */
  source: BreedSource;
  recipeId?: string;
  /** The ordered pair's headline child. It gets the largest chance and changes when the parents swap (unless a shared recipe fixes it). */
  isLead?: boolean;
}

export type BreedBlockReason = 'needs_fusion' | 'structure_too_weak' | 'incompatible';

export interface BreedEligibility {
  ok: boolean;
  reason?: BreedBlockReason;
  candidates: BreedCandidate[];
  union: ElementId[];
  /** Species id of the lead child when ok. */
  leadId?: string;
}

interface RawCandidate {
  childId: string;
  weight: number;
  source: BreedSource;
  recipeId?: string;
}

interface RawBuild {
  raw: Map<string, RawCandidate>;
  union: ElementId[];
  reason?: BreedBlockReason;
}

/** Lead child share: natural lead ~75%, recipe lead ~86%, rest split between the surprise voices. */
const LEAD_DOMINANCE = 3;
const RECIPE_LEAD_DOMINANCE = 6;

const elementSignature = (els: ElementId[]): string => [...new Set(els)].sort().join('+');
const BASE_SPECIES = CREATURE_LIST.filter((c) => c.unlock.method !== 'event');
const BY_SIGNATURE = new Map<string, CreatureDef[]>();
for (const def of BASE_SPECIES) {
  const key = elementSignature(def.elements);
  const list = BY_SIGNATURE.get(key);
  if (list) list.push(def);
  else BY_SIGNATURE.set(key, [def]);
}

function orderedUnion(a: CreatureDef | undefined, b: CreatureDef | undefined): ElementId[] {
  const out: ElementId[] = [];
  for (const e of [...(a?.elements ?? []), ...(b?.elements ?? [])]) if (!out.includes(e)) out.push(e);
  return out;
}

function recipeMatches(r: BreedingRecipe, aId: string, bId: string): boolean {
  return r.ordered ? r.parents[0] === aId && r.parents[1] === bId : pairKey(r.parents[0], r.parents[1]) === pairKey(aId, bId);
}

/** Raw candidate pool before lead choice and weights. Pure and order-aware (A's elements lead the chord). */
function buildRaw(aId: string, bId: string, structureId: BreedStructureId, activeEvents: string[]): RawBuild {
  const a = CREATURES[aId];
  const b = CREATURES[bId];
  const structure = BREED_STRUCTURES[structureId];
  const union = orderedUnion(a, b);
  const raw = new Map<string, RawCandidate>();
  if (!a || !b || !structure) return { raw, union, reason: 'incompatible' };

  const add = (childId: string, weight: number, source: BreedSource, recipeId?: string) => {
    if (!CREATURES[childId]) return;
    const prev = raw.get(childId);
    if (!prev) {
      raw.set(childId, { childId, weight, source, recipeId });
    } else if (source === 'recipe' && prev.source !== 'recipe') {
      raw.set(childId, { childId, weight: Math.max(weight, prev.weight), source, recipeId });
    } else if (source !== 'recipe' && prev.source === 'recipe') {
      prev.weight = Math.max(prev.weight, weight);
    } else if (prev.weight < weight) {
      raw.set(childId, { childId, weight, source, recipeId });
    }
  };

  const cap = (def: CreatureDef) => RARITY_RANK[def.rarity] <= RARITY_RANK[structure.maxRarity];
  const tripleOk = (def: CreatureDef) => def.elements.length < 3 || !!structure.allowsTriple;

  // Explicit recipes (unordered legacy / event recipes, and ordered counter-songs).
  for (const r of RECIPES) {
    if (!recipeMatches(r, aId, bId)) continue;
    if (r.eventId && !activeEvents.includes(r.eventId)) continue;
    if (r.structures && !r.structures.includes(structureId)) continue;
    const child = CREATURES[r.child];
    if (!child || !cap(child)) continue;
    add(r.child, r.weight, 'recipe', r.id);
  }

  if (aId === bId) {
    // Twin Song: two of a kind sing a different creature. First look for another species with the
    // same elements; then an element-mate that shares the lead parent's core; then the same primary element.
    if (raw.size === 0) {
      if (a.elements.length >= 3 && !structure.allowsTriple) return { raw, union, reason: 'needs_fusion' };
      const tiers: CreatureDef[][] = [];
      tiers.push(BASE_SPECIES.filter((d) => d.id !== aId && elementSignature(d.elements) === elementSignature(a.elements)));
      if (a.elements.length >= 3) {
        const core = a.elements.slice(0, 2);
        tiers.push(BASE_SPECIES.filter((d) => d.id !== aId && d.elements.length <= 2 && core.every((e) => d.elements.includes(e))));
      }
      tiers.push(BASE_SPECIES.filter((d) => d.id !== aId && d.elements.includes(a.elements[0])));
      let sawTier = false;
      let picked: CreatureDef[] | null = null;
      for (const tier of tiers) {
        if (!tier.length) continue;
        sawTier = true;
        const fit = tier.filter((d) => cap(d) && tripleOk(d));
        if (fit.length) {
          picked = fit;
          break;
        }
      }
      if (picked) {
        for (const d of picked) add(d.id, RARITY_WEIGHT[d.rarity] * (1 + (structure.luck ?? 0)), 'chorus');
      } else {
        return { raw, union, reason: sawTier ? 'structure_too_weak' : 'incompatible' };
      }
    }
  } else {
    // Natural chord: exact combined elements first, then fold down to simpler singable prefixes.
    // A lead parent's elements come first, so swapping the slots changes the folded chord.
    if (union.length >= 3 && !structure.allowsTriple) {
      if (raw.size === 0) return { raw, union, reason: 'needs_fusion' };
    } else {
      const startL = Math.min(3, union.length);
      let level: { exact: boolean; pool: CreatureDef[] } | null = null;
      for (let L = startL; L >= 1; L--) {
        if (L === 3 && !structure.allowsTriple) continue;
        const sig = elementSignature(union.slice(0, L));
        const all = (BY_SIGNATURE.get(sig) ?? []).filter((d) => d.id !== aId && d.id !== bId);
        if (!all.length) continue;
        level = { exact: L === union.length, pool: all };
        break;
      }
      if (level) {
        const fit = level.pool.filter((d) => cap(d) && tripleOk(d));
        if (fit.length) {
          const source: BreedSource = level.exact ? 'elements' : 'fold';
          for (const d of fit) add(d.id, RARITY_WEIGHT[d.rarity] * (1 + (structure.luck ?? 0)), source);
        } else if (raw.size === 0) {
          return { raw, union, reason: 'structure_too_weak' };
        }
      } else {
        // Echo fallback: no singable prefix at all (for example two air commons in a nest that only
        // contain each other). Fall back to another creature that shares an element with parent A.
        const echo = BASE_SPECIES.filter((d) => d.id !== aId && d.id !== bId && a.elements.some((e) => d.elements.includes(e)));
        const fitAll = echo.filter((d) => cap(d) && tripleOk(d));
        // Keep the echo pool compact (max 6) so a very broad element still gives a readable preview.
        const fit = fitAll.length > 6
          ? fitAll.slice().sort((x, y) => (hashString(`${aId}|${bId}|${x.id}`) >>> 0) - (hashString(`${aId}|${bId}|${y.id}`) >>> 0) || x.id.localeCompare(y.id)).slice(0, 6)
          : fitAll;
        if (fit.length) {
          for (const d of fit) add(d.id, RARITY_WEIGHT[d.rarity] * (1 + (structure.luck ?? 0)), 'fold');
        } else if (raw.size === 0) {
          return { raw, union, reason: echo.length ? 'structure_too_weak' : 'incompatible' };
        }
      }
    }
  }

  if (raw.size === 0) return { raw, union, reason: 'incompatible' };
  return { raw, union };
}

/**
 * Pick the lead child for an ordered pair.
 * - A matching explicit recipe leads (an ordered counter-song leads only in its own slot order).
 * - Otherwise, stable hashes of the unordered pair choose two different slots in the union of both
 *   slot orders' candidate pools. Slot A gets one, slot B (swapped) gets the other, so A x B and
 *   B x A have different lead children whenever both orders have a choice.
 * - The lead gets 75% (natural) or 86% (recipe); the other candidates share the rest.
 */
export function getBreedEligibility(
  aId: string,
  bId: string,
  structureId: BreedStructureId,
  activeEvents: string[] = [],
): BreedEligibility {
  const own = buildRaw(aId, bId, structureId, activeEvents);
  if (own.reason) return { ok: false, reason: own.reason, candidates: [], union: own.union };
  if (own.raw.size === 0) return { ok: false, reason: 'incompatible', candidates: [], union: own.union };

  const candidates: BreedCandidate[] = [...own.raw.values()].map((c) => ({ ...c, probability: 0, isLead: false }));
  const ownIds = candidates.map((c) => c.childId);
  const ownSet = new Set(ownIds);

  const recipes = candidates
    .filter((c) => c.source === 'recipe')
    .sort((x, y) => y.weight - x.weight || x.childId.localeCompare(y.childId));
  let leadId: string | undefined;
  if (recipes.length) {
    leadId = recipes[0].childId;
  } else {
    let all = ownIds.slice().sort();
    if (aId !== bId) {
      const rev = buildRaw(bId, aId, structureId, activeEvents);
      if (!rev.reason && rev.raw.size > 0) all = [...new Set([...ownIds, ...rev.raw.keys()])].sort();
    }
    if (all.length === 1) {
      leadId = all[0];
    } else {
      const ca = aId <= bId ? aId : bId;
      const cb = aId <= bId ? bId : aId;
      const base = hashString(`${ca}|${cb}|lead`) % all.length;
      const shift = 1 + (hashString(`${ca}|${cb}|shift`) % (all.length - 1));
      const swapped = aId !== ca;
      const target = swapped ? (base + shift) % all.length : base;
      for (let k = 0; k < all.length; k++) {
        const id = all[(target + k) % all.length];
        if (ownSet.has(id)) {
          leadId = id;
          break;
        }
      }
    }
  }

  if (!leadId || !ownSet.has(leadId)) {
    leadId = candidates.slice().sort((x, y) => y.weight - x.weight || x.childId.localeCompare(y.childId))[0].childId;
  }

  const lead = candidates.find((c) => c.childId === leadId)!;
  const othersTotal = candidates.reduce((sum, c) => (c === lead ? sum : sum + c.weight), 0);
  lead.weight = othersTotal > 0 ? othersTotal * (lead.source === 'recipe' ? RECIPE_LEAD_DOMINANCE : LEAD_DOMINANCE) : 1;
  lead.isLead = true;
  const total = candidates.reduce((sum, c) => sum + c.weight, 0);
  for (const c of candidates) c.probability = c.weight / total;
  candidates.sort((x, y) => Number(!!y.isLead) - Number(!!x.isLead) || y.probability - x.probability || x.childId.localeCompare(y.childId));

  return { ok: true, candidates, union: own.union, leadId };
}

export const BLOCK_MESSAGES: Record<BreedBlockReason, string> = {
  needs_fusion: 'This pairing needs three or more elements. Build an Elemental Fusion Chamber or better!',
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
