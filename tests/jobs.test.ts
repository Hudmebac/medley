import { describe, expect, it } from 'vitest';
import * as R from '../src/game/rules';
import { decodeSave, encodeSave, migrateSave, newPlayerState } from '../src/game/state';
import { BUILDINGS } from '../src/data/buildings';
import {
  CREATURE_JOBS, CREATURE_JOB_MAP, FARMHAND_COINS_PER_CROP, creatureJobId, isCreatureJobId, jobDef, singsInChoir,
} from '../src/data/jobs';
import type { OwnedCreature } from '../src/core/types';

describe('character jobs data', () => {
  it('offers Singer and Farmhand, with Singer as the default for creatures with no stored job', () => {
    expect(CREATURE_JOBS.map((j) => j.id)).toEqual(['singer', 'farmhand']);
    expect(creatureJobId({})).toBe('singer');
    expect(creatureJobId({ job: undefined })).toBe('singer');
    expect(creatureJobId({ job: 'singer' })).toBe('singer');
    expect(creatureJobId({ job: 'farmhand' })).toBe('farmhand');
    expect(jobDef('farmhand').name).toBe('Farmhand');
    expect(jobDef('farmhand').description).toContain(`+${FARMHAND_COINS_PER_CROP}`);
    expect(CREATURE_JOB_MAP.farmhand.icon).toBe('sprout');
    expect(isCreatureJobId('farmhand')).toBe(true);
    expect(isCreatureJobId('singer')).toBe(true);
    expect(isCreatureJobId('wizard')).toBe(false);
    expect(jobDef('farmhand').description).toContain('does not sing');
  });

  it('only Singers sing in the choir: a Farmhand is quiet with or without a farm to tend', () => {
    expect(singsInChoir({})).toBe(true);
    expect(singsInChoir({ job: undefined })).toBe(true);
    expect(singsInChoir({ job: 'singer' })).toBe(true);
    expect(singsInChoir({ job: 'farmhand' })).toBe(false);
    expect(singsInChoir(null)).toBe(false);
    expect(singsInChoir(undefined)).toBe(false);
  });
});

describe('Farmhand rules', () => {
  it('finds crop farms only, not kitchens or habitats', () => {
    expect(R.isCropFarm(BUILDINGS.farm_meadow)).toBe(true);
    expect(R.isCropFarm(BUILDINGS.farm_terrace)).toBe(true);
    expect(R.isCropFarm(BUILDINGS.farm_greenhouse)).toBe(true);
    expect(R.isCropFarm(BUILDINGS.farm_orchard)).toBe(true);
    expect(R.isCropFarm(BUILDINGS.kitchen)).toBe(false);
    expect(R.isCropFarm(BUILDINGS.kitchen_grand)).toBe(false);
    expect(R.isCropFarm(BUILDINGS.kitchen_banquet)).toBe(false);
    expect(R.isCropFarm(BUILDINGS.hab_grove)).toBe(false);
    expect(R.isCropFarm(undefined)).toBe(false);
    expect(R.isCropFarm({ ...BUILDINGS.farm_meadow, farm: { ...BUILDINGS.farm_meadow.farm!, recipes: ['berrytart'] } })).toBe(false);
  });

  it('pays a bonus coin for each harvested crop', () => {
    expect(FARMHAND_COINS_PER_CROP).toBe(1);
    expect(R.farmhandBonusCoins(0)).toBe(0);
    expect(R.farmhandBonusCoins(-4)).toBe(0);
    expect(R.farmhandBonusCoins(1)).toBe(FARMHAND_COINS_PER_CROP);
    expect(R.farmhandBonusCoins(6)).toBe(6 * FARMHAND_COINS_PER_CROP);
    expect(R.farmhandBonusCoins(11.9)).toBe(11 * FARMHAND_COINS_PER_CROP);
  });

  it('finds Farmhands with a home on the island, skipping busy ones and non-habitat assignments', () => {
    const s = newPlayerState(0);
    const isl = s.islands.verdant;
    isl.buildings.push({ uid: 'b_breed_test', defId: 'breed_nest', gridX: 10, gridY: 10, rotation: 0, level: 1, builtAt: 0 });
    const extra = (uid: string, job?: OwnedCreature['job']): OwnedCreature => ({
      uid, speciesId: 'pipmoss', level: 1, xp: 0, stage: 0, happiness: 80, hunger: 80,
      lastFedAt: 0, bornAt: 0, lastCollect: 0, job,
    });
    s.creatures.c_third = extra('c_third', 'farmhand');
    s.creatures.c_fourth = extra('c_fourth');
    isl.assignments.c_third = { habitatUid: 'b_farm_start', slot: 2 };
    isl.assignments.c_fourth = { habitatUid: 'b_farm_start', slot: 3 };

    // Default (Singer) creatures do not work.
    expect(R.farmhandsOnIsland(isl, s.creatures)).toEqual([]);

    s.creatures.c_pipmoss_start.job = 'farmhand';
    expect(R.farmhandsOnIsland(isl, s.creatures)).toEqual(['c_pipmoss_start']);

    // Job set but no home on the island: does not work.
    s.creatures.c_thumpot_start.job = 'farmhand';
    expect(R.farmhandsOnIsland(isl, s.creatures)).toEqual(['c_pipmoss_start']);

    // Extra Farmhand assigned to a farm (not a habitat) does not count.
    s.creatures.c_fourth.job = 'farmhand';
    expect(R.farmhandsOnIsland(isl, s.creatures)).toEqual(['c_pipmoss_start']);

    // Assign the second Farmhand to a habitat slot: both work, in slot order.
    isl.assignments.c_thumpot_start = { habitatUid: 'b_hab_start', slot: 1 };
    expect(R.farmhandsOnIsland(isl, s.creatures)).toEqual(['c_pipmoss_start', 'c_thumpot_start']);

    // A busy (breeding) Farmhand is skipped; another one can still work.
    expect(R.farmhandsOnIsland(isl, s.creatures, new Set(['c_pipmoss_start']))).toEqual(['c_thumpot_start']);
    expect(R.farmhandsOnIsland(isl, s.creatures, new Set(['c_pipmoss_start', 'c_thumpot_start']))).toEqual([]);
  });

  it('a Farmhand does not count for the Chorus Bonus, with or without a crop farm', () => {
    const now = 10_000_000;
    const s = newPlayerState(now);
    const isl = s.islands.verdant;
    const hab = isl.buildings[0];
    isl.assignments['c_thumpot_start'] = { habitatUid: 'b_hab_start', slot: 1 };
    s.creatures.c_pipmoss_start.lastCollect = now - 3600_000;
    const rolesBefore = R.chorusRoles(isl, s.creatures);
    const coinsBefore = R.pendingHabitatCoins(isl, hab, s.creatures, now);

    // No crop farm on the island, and the Farmhand still does not sing.
    s.creatures.c_pipmoss_start.job = 'farmhand';
    const rolesAsHand = R.chorusRoles(isl, s.creatures);
    const coinsAsHand = R.pendingHabitatCoins(isl, hab, s.creatures, now);
    expect(rolesAsHand).toBeLessThanOrEqual(rolesBefore);
    expect(coinsAsHand).toBeLessThanOrEqual(coinsBefore);

    // The same as muting that voice.
    s.creatures.c_pipmoss_start.job = 'singer';
    s.creatures.c_pipmoss_start.muted = true;
    expect(rolesAsHand).toBe(R.chorusRoles(isl, s.creatures));
    expect(coinsAsHand).toBe(R.pendingHabitatCoins(isl, hab, s.creatures, now));

    // All Singers are Farmhands: no choir bonus at all.
    s.creatures.c_pipmoss_start.muted = false;
    s.creatures.c_pipmoss_start.job = 'farmhand';
    s.creatures.c_thumpot_start.job = 'farmhand';
    expect(R.chorusRoles(isl, s.creatures)).toBe(0);
    expect(R.chorusBonus(isl, s.creatures)).toBe(0);
  });

  it('covers every Food building: crop farms and kitchens, not habitats', () => {
    expect(R.isFoodFarm(BUILDINGS.farm_meadow)).toBe(true);
    expect(R.isFoodFarm(BUILDINGS.farm_terrace)).toBe(true);
    expect(R.isFoodFarm(BUILDINGS.farm_greenhouse)).toBe(true);
    expect(R.isFoodFarm(BUILDINGS.farm_orchard)).toBe(true);
    expect(R.isFoodFarm(BUILDINGS.kitchen)).toBe(true);
    expect(R.isFoodFarm(BUILDINGS.kitchen_grand)).toBe(true);
    expect(R.isFoodFarm(BUILDINGS.kitchen_banquet)).toBe(true);
    expect(R.isFoodFarm(BUILDINGS.hab_grove)).toBe(false);
    expect(R.isFoodFarm(undefined)).toBe(false);
  });

  it('canMakeRecipe checks ingredients against the basket without spending it', () => {
    const basket = { sunberry: 3, glowcorn: 2 };
    expect(R.canMakeRecipe('berrytart', basket)).toBe(true);
    expect(R.canMakeRecipe('glowloaf', basket)).toBe(true);
    expect(R.canMakeRecipe('glowloaf', { sunberry: 1, glowcorn: 1 })).toBe(false);
    expect(R.canMakeRecipe('melodybisque', basket)).toBe(false);
    expect(R.canMakeRecipe('sunberry', {})).toBe(true);
    expect(R.canMakeRecipe('nope', basket)).toBe(false);
    expect(basket).toEqual({ sunberry: 3, glowcorn: 2 });
  });

  it('sows empty crop plots, harvests ripe crops, replants them and matches the crop already on the farm', () => {
    const now = 1_000_000;
    const def = BUILDINGS.farm_terrace;
    const empty = { uid: 'b_f', defId: def.id, gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0, farm: { plots: [null, null, null] } };
    const sow = R.farmhandTend(def, empty, {}, now, 0);
    expect(sow).not.toBeNull();
    expect(sow!.harvested).toEqual([]);
    expect(sow!.sowed).toEqual([
      { plotIndex: 0, cropId: 'sunberry' },
      { plotIndex: 1, cropId: 'sunberry' },
      { plotIndex: 2, cropId: 'sunberry' },
    ]);
    expect(sow!.used).toEqual({});

    const mixed = {
      ...empty,
      farm: { plots: [
        { cropId: 'sunberry', plantedAt: now - 60_000, readyAt: now - 1000 },
        { cropId: 'glowcorn', plantedAt: now - 1000, readyAt: now + 50_000 },
        null,
      ] },
    };
    const tend = R.farmhandTend(def, mixed, {}, now, 0);
    expect(tend!.harvested).toEqual([{ plotIndex: 0, cropId: 'sunberry', amount: R.farmPlotYield(def, 1, 0) }]);
    // Plot 0 is replanted with Sunberry; the empty plot takes the crop of the farm's first plot (Sunberry).
    expect(tend!.sowed).toEqual([
      { plotIndex: 0, cropId: 'sunberry' },
      { plotIndex: 2, cropId: 'sunberry' },
    ]);

    // All plots full and growing: nothing to do.
    const busy = { ...empty, farm: { plots: [
      { cropId: 'glowcorn', plantedAt: now - 1000, readyAt: now + 50_000 },
      { cropId: 'glowcorn', plantedAt: now - 1000, readyAt: now + 50_000 },
      { cropId: 'glowcorn', plantedAt: now - 1000, readyAt: now + 50_000 },
    ] } };
    expect(R.farmhandTend(def, busy, {}, now, 0)).toBeNull();
  });

  it('cooks meals in kitchens from basket ingredients and collects ripe meals', () => {
    const now = 2_000_000;
    const kitchen = BUILDINGS.kitchen;
    const empty = { uid: 'b_k', defId: kitchen.id, gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0, farm: { plots: [null, null] } };
    // No ingredients: nothing happens.
    expect(R.farmhandTend(kitchen, empty, {}, now, 0)).toBeNull();
    expect(R.farmhandTend(kitchen, empty, { sunberry: 1 }, now, 0)).toBeNull();
    // Two Berry Tarts (2 Sunberry each).
    const tarts = R.farmhandTend(kitchen, empty, { sunberry: 5 }, now, 0);
    expect(tarts!.harvested).toEqual([]);
    expect(tarts!.sowed).toEqual([{ plotIndex: 0, cropId: 'berrytart' }, { plotIndex: 1, cropId: 'berrytart' }]);
    expect(tarts!.used).toEqual({ sunberry: 4 });
    // Three plots, one of each meal in the kitchen's list order.
    const grand = BUILDINGS.kitchen_grand;
    const canteen = { uid: 'b_c', defId: grand.id, gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0, farm: { plots: [null, null, null] } };
    const mix = R.farmhandTend(grand, canteen, { sunberry: 3, glowcorn: 4, moonmelon: 1 }, now, 0);
    expect(mix!.sowed.map((s) => s.cropId)).toEqual(['berrytart', 'glowloaf', 'melodybisque']);
    expect(mix!.used).toEqual({ sunberry: 3, glowcorn: 4, moonmelon: 1 });

    // Ripe meal is collected; with no ingredients left the plot stays empty.
    const ripe = { ...empty, farm: { plots: [
      { cropId: 'berrytart', plantedAt: now - 60_000, readyAt: now - 1000 },
      { cropId: 'berrytart', plantedAt: now - 1000, readyAt: now + 50_000 },
    ] } };
    const collect = R.farmhandTend(kitchen, ripe, {}, now, 0);
    expect(collect!.harvested).toEqual([{ plotIndex: 0, cropId: 'berrytart', amount: R.farmPlotYield(kitchen, 1, 0) }]);
    expect(collect!.sowed).toEqual([]);
    expect(collect!.used).toEqual({});
    // With crops in the basket the empty plot starts a new meal in the same tick.
    const again = R.farmhandTend(kitchen, ripe, { sunberry: 2 }, now, 0);
    expect(again!.sowed).toEqual([{ plotIndex: 0, cropId: 'berrytart' }]);
    expect(again!.used).toEqual({ sunberry: 2 });
    // A kitchen with no empty plots and nothing ripe does nothing.
    expect(R.farmhandTend(kitchen, { ...empty, farm: { plots: [
      { cropId: 'glowloaf', plantedAt: now - 1000, readyAt: now + 50_000 },
      { cropId: 'glowloaf', plantedAt: now - 1000, readyAt: now + 50_000 },
    ] } }, { sunberry: 9, glowcorn: 9 }, now, 0)).toBeNull();
  });
});

describe('job saves', () => {
  it('keeps Farmhand through save codes and clears unknown or default jobs on load', () => {
    const s = newPlayerState(1000);
    s.creatures.c_pipmoss_start.job = 'farmhand';
    s.creatures.c_thumpot_start.job = 'singer';
    const back = decodeSave(encodeSave(s));
    expect(back).not.toBeNull();
    expect(back!.creatures.c_pipmoss_start.job).toBe('farmhand');
    expect(back!.creatures.c_thumpot_start.job).toBeUndefined();

    const bad = JSON.parse(JSON.stringify(s));
    bad.creatures.c_pipmoss_start.job = 'wizard';
    const migrated = migrateSave(bad);
    expect(migrated).not.toBeNull();
    expect(migrated!.creatures.c_pipmoss_start.job).toBeUndefined();
  });
});
