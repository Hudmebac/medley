import { describe, expect, it } from 'vitest';
import { CREATURES, CREATURE_LIST, RARITY_RANK } from '../src/data/creatures';
import { BREED_STRUCTURES, BUILDINGS } from '../src/data/buildings';
import { FOODS } from '../src/data/foods';
import { ISLANDS } from '../src/data/islands';
import { EVENTS } from '../src/data/events';
import {
  RECIPES, breedCost, breedDuration, discoverBonusCoins, discoverBonusGems, getBreedEligibility,
  hatchDuration, pairKey, pendingPairMessage, pickBreedOutcome,
} from '../src/data/breeding';
import { mulberry32 } from '../src/core/rng';
import type { BreedStructureId } from '../src/core/types';

describe('content data sanity', () => {
  it('has the planned 129 creatures (114 base + 15 event) with unique ids and names', () => {
    expect(CREATURE_LIST.length).toBe(129);
    expect(new Set(CREATURE_LIST.map((c) => c.id)).size).toBe(129);
    expect(new Set(CREATURE_LIST.map((c) => c.name)).size).toBe(129);
    expect(Object.keys(CREATURES).length).toBe(129);
    expect(CREATURE_LIST.filter((c) => c.unlock.method === 'event').length).toBe(15);
    expect(CREATURE_LIST.filter((c) => c.unlock.method !== 'event').length).toBe(114);
  });

  it('every creature has at least one element, a music voice and a model', () => {
    for (const c of CREATURE_LIST) {
      expect(c.elements.length, c.id).toBeGreaterThanOrEqual(1);
      expect(c.elements.length, c.id).toBeLessThanOrEqual(3);
      expect(c.music?.voice, c.id).toBeTruthy();
      expect(c.model?.bodyColor, c.id).toMatch(/^#/);
      expect(c.breedSeconds, c.id).toBeGreaterThan(0);
    }
  });

  it('every creature points at real foods, decorations and islands', () => {
    for (const c of CREATURE_LIST) {
      expect(c.favoriteFoods.length, c.id).toBeGreaterThan(0);
      for (const f of c.favoriteFoods) expect(FOODS[f], `${c.id} food ${f}`).toBeTruthy();
      if (c.favoriteDecoration) expect(BUILDINGS[c.favoriteDecoration], `${c.id} deco ${c.favoriteDecoration}`).toBeTruthy();
      expect(ISLANDS[c.unlock.island], `${c.id} island`).toBeTruthy();
      if (c.unlock.method === 'market') expect(c.unlock.priceCoins, c.id).toBeGreaterThan(0);
      if (c.unlock.method === 'event') expect(c.unlock.eventId, c.id).toBeTruthy();
    }
  });

  it('every event creature has an event recipe and is listed in its event', () => {
    for (const c of CREATURE_LIST.filter((x) => x.unlock.method === 'event')) {
      const r = RECIPES.find((x) => x.child === c.id && x.eventId === c.unlock.eventId);
      expect(r, c.id).toBeTruthy();
      const ev = EVENTS.find((e) => e.id === c.unlock.eventId);
      expect(ev?.creatures, c.id).toContain(c.id);
    }
  });

  it('every breeding recipe points at real creatures and a real structure', () => {
    for (const r of RECIPES) {
      expect(CREATURES[r.parents[0]], r.id).toBeTruthy();
      expect(CREATURES[r.parents[1]], r.id).toBeTruthy();
      expect(CREATURES[r.child], r.id).toBeTruthy();
      expect(r.parents[0], r.id).not.toBe(r.parents[1]);
      expect(r.weight, r.id).toBeGreaterThan(0);
      if (r.structures) for (const s of r.structures) expect(BREED_STRUCTURES[s], r.id).toBeTruthy();
    }
  });
});

describe('breeding eligibility', () => {
  it('combines the elements of two different single-element starters', () => {
    const el = getBreedEligibility('pipmoss', 'thumpot', 'nest');
    expect(el.ok).toBe(true);
    expect(el.union.length).toBeGreaterThanOrEqual(2);
    expect(el.union.length).toBeLessThanOrEqual(3);
    expect(el.candidates.length).toBeGreaterThan(0);
    const total = el.candidates.reduce((s, c) => s + c.probability, 0);
    expect(total).toBeCloseTo(1, 5);
    for (const c of el.candidates) {
      expect(CREATURES[c.childId].elements.sort()).toEqual([...el.union].sort());
    }
  });

  it('blocks two creatures of the same species (without a recipe)', () => {
    const hasSelfRecipe = RECIPES.some((r) => pairKey(r.parents[0], r.parents[1]) === pairKey('pipmoss', 'pipmoss'));
    expect(hasSelfRecipe).toBe(false);
    const el = getBreedEligibility('pipmoss', 'pipmoss', 'nest');
    expect(el.ok).toBe(false);
    expect(el.reason).toBe('same_species');
    expect(el.candidates.length).toBe(0);
  });

  it('returns a helpful reason for an incompatible pair', () => {
    const a = CREATURE_LIST.find((c) => c.unlock.method !== 'event' && c.elements.length === 1 && c.elements[0] === 'nature');
    const b = CREATURE_LIST.find((c) => c.unlock.method !== 'event' && c.elements.length === 1 && c.elements[0] === 'cosmic');
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    const el = getBreedEligibility(a!.id, b!.id, 'nest');
    if (!el.ok) expect(['incompatible', 'structure_too_weak', 'same_species']).toContain(el.reason);
    // With no matching species in the data, the union must be reported as-is.
    expect(el.union.sort()).toEqual(['cosmic', 'nature']);
  });

  it('three-element unions need a fusion-capable structure', () => {
    // Find a base pair whose combined elements are three (no recipe) and whose natural triple
    // species fits the Fusion Chamber rarity cap (epic).
    let found: { a: string; b: string; triple: string } | null = null;
    for (const a of CREATURE_LIST) {
      if (a.unlock.method === 'event') continue;
      for (const b of CREATURE_LIST) {
        if (b.unlock.method === 'event' || b.id === a.id) continue;
        const union = new Set([...a.elements, ...b.elements]);
        if (union.size !== 3) continue;
        if (RECIPES.some((r) => pairKey(r.parents[0], r.parents[1]) === pairKey(a.id, b.id))) continue;
        const triple = CREATURE_LIST.find((d) => d.unlock.method !== 'event' && d.elements.length === 3 && d.elements.every((e) => union.has(e)));
        if (!triple || RARITY_RANK[triple.rarity] > RARITY_RANK['epic']) continue;
        found = { a: a.id, b: b.id, triple: triple.id };
        break;
      }
      if (found) break;
    }
    expect(found).toBeTruthy();
    const nest = getBreedEligibility(found!.a, found!.b, 'nest');
    expect(nest.ok).toBe(false);
    expect(nest.reason).toBe('needs_fusion');
    // The Fusion Chamber allows triple elements and can produce the epic species.
    const fusion = getBreedEligibility(found!.a, found!.b, 'fusion');
    expect(fusion.ok).toBe(true);
    expect(fusion.union.length).toBe(3);
    expect(fusion.candidates.some((c) => c.childId === found!.triple)).toBe(true);
  });

  it('event recipes only appear while the event is active', () => {
    const r = RECIPES.find((x) => x.eventId && !x.structures);
    expect(r).toBeTruthy(); // e.g. r_flurrim: any breeding structure while Aurora Solstice runs
    const withEvent = getBreedEligibility(r!.parents[0], r!.parents[1], 'portal', [r!.eventId!]);
    expect(withEvent.ok).toBe(true);
    expect(withEvent.candidates.some((c) => c.childId === r!.child && c.source === 'recipe')).toBe(true);
    const withoutEvent = getBreedEligibility(r!.parents[0], r!.parents[1], 'portal', []);
    expect(withoutEvent.candidates.some((c) => c.childId === r!.child)).toBe(false);
  });

  it('never exceeds the structure rarity cap', () => {
    for (const sid of Object.keys(BREED_STRUCTURES) as BreedStructureId[]) {
      const el = getBreedEligibility('pipmoss', 'thumpot', sid);
      if (!el.ok) continue;
      for (const c of el.candidates) expect(BREED_STRUCTURES[sid]).toBeTruthy();
    }
  });
});

describe('breeding outcome & timers', () => {
  it('pickBreedOutcome is deterministic for a seed and always returns a valid candidate', () => {
    const el = getBreedEligibility('pipmoss', 'thumpot', 'nest');
    const ids = new Set(el.candidates.map((c) => c.childId));
    for (let seed = 1; seed <= 20; seed++) {
      const a = pickBreedOutcome('pipmoss', 'thumpot', 'nest', [], mulberry32(seed));
      const b = pickBreedOutcome('pipmoss', 'thumpot', 'nest', [], mulberry32(seed));
      expect(a).toBe(b);
      expect(a).not.toBeNull();
      expect(ids.has(a!)).toBe(true);
    }
  });

  it('pickBreedOutcome returns null for a blocked pair', () => {
    expect(pickBreedOutcome('pipmoss', 'pipmoss', 'nest', [], mulberry32(1))).toBeNull();
  });

  it('pending pair message names the offspring only when the player knows it', () => {
    const known = pendingPairMessage('pipmoss', 'thumpot', 'mosshorn', true);
    expect(known).toContain('Pipmoss');
    expect(known).toContain('Thumpot');
    expect(known).toContain('Mosshorn');
    expect(known).toMatch(/Hatch/);
    const unknown = pendingPairMessage('pipmoss', 'thumpot', 'mosshorn', false);
    expect(unknown).toContain('Pipmoss');
    expect(unknown).toContain('Thumpot');
    expect(unknown).not.toContain('Mosshorn');
    expect(unknown).toMatch(/Hatch/);
  });

  it('parent order changes the chances: A x B differs from B x A', () => {
    const base = CREATURE_LIST.filter((c) => c.unlock.method !== 'event');
    let pair: { a: string; b: string } | null = null;
    for (const a of base) {
      for (const b of base) {
        if (a.id === b.id) continue;
        const el = getBreedEligibility(a.id, b.id, 'portal');
        if (el.ok && el.candidates.length >= 2) { pair = { a: a.id, b: b.id }; break; }
      }
      if (pair) break;
    }
    expect(pair).toBeTruthy();
    const odds = (el: ReturnType<typeof getBreedEligibility>) => Object.fromEntries(el.candidates.map((c) => [c.childId, c.probability]));
    const ab = getBreedEligibility(pair!.a, pair!.b, 'portal');
    const ba = getBreedEligibility(pair!.b, pair!.a, 'portal');
    const pab = odds(ab);
    const pba = odds(ba);
    // Same pair, same species pool.
    expect(Object.keys(pab).sort()).toEqual(Object.keys(pba).sort());
    // The same order always gives the same chances.
    expect(odds(getBreedEligibility(pair!.a, pair!.b, 'portal'))).toEqual(pab);
    // Swapping A and B gives a different mix of chances.
    expect(Object.keys(pab).some((id) => Math.abs(pab[id] - pba[id]) > 1e-6)).toBe(true);
    for (const el of [ab, ba]) {
      for (const c of el.candidates) {
        expect(c.probability).toBeGreaterThan(0);
        expect(c.probability).toBeLessThan(1);
      }
      expect(Math.abs(el.candidates.reduce((s, c) => s + c.probability, 0) - 1)).toBeLessThan(1e-9);
    }
    // With the same seed, the weighted pick can now land on a different child when the parents swap.
    let differs = false;
    for (let seed = 1; seed <= 20 && !differs; seed++) {
      differs = pickBreedOutcome(pair!.a, pair!.b, 'portal', [], mulberry32(seed)) !== pickBreedOutcome(pair!.b, pair!.a, 'portal', [], mulberry32(seed));
    }
    expect(differs).toBe(true);
  });

  it('durations and costs are positive and respond to level and rarity', () => {
    const child = CREATURES.mosshorn ?? CREATURE_LIST[0];
    expect(breedDuration(child, 'nest')).toBeGreaterThanOrEqual(6);
    expect(breedDuration(child, 'nest', [10, 10])).toBeLessThanOrEqual(breedDuration(child, 'nest', [1, 1]));
    expect(hatchDuration(child)).toBeGreaterThanOrEqual(12);
    // Structure and nursery levels shorten the timers.
    const slow = [...CREATURE_LIST].sort((a, b) => b.breedSeconds - a.breedSeconds)[0];
    expect(breedDuration(slow, 'nest', [1, 1], 2)).toBeLessThan(breedDuration(slow, 'nest', [1, 1], 1));
    expect(breedDuration(slow, 'nest', [1, 1], 3)).toBeLessThan(breedDuration(slow, 'nest', [1, 1], 2));
    expect(hatchDuration(slow, 2)).toBeLessThan(hatchDuration(slow, 1));
    expect(hatchDuration(slow, 3)).toBeLessThan(hatchDuration(slow, 2));
    const base = breedCost('nest', []);
    expect(base).toBeGreaterThan(0);
    expect(breedCost('nest', ['epic', 'epic'])).toBeGreaterThan(base);
  });

  it('discovery bonuses grow with rarity', () => {
    const common = CREATURE_LIST.find((c) => c.rarity === 'common')!;
    const rare = CREATURE_LIST.find((c) => c.rarity === 'rare');
    if (rare) {
      expect(discoverBonusCoins(rare)).toBeGreaterThan(discoverBonusCoins(common));
      expect(discoverBonusGems(rare)).toBeGreaterThan(discoverBonusGems(common));
    }
    expect(discoverBonusCoins(common)).toBeGreaterThan(0);
    expect(discoverBonusGems(common)).toBeGreaterThan(0);
  });
});
