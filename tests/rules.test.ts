import { describe, expect, it } from 'vitest';
import * as R from '../src/game/rules';
import { CREATURES, CREATURE_LIST } from '../src/data/creatures';
import { BUILDINGS } from '../src/data/buildings';
import { FOODS, farmBadgeState, farmTimerText } from '../src/data/foods';
import { ISLANDS } from '../src/data/islands';
import { GRID_SIZE, OFFLINE_CAP_SECONDS } from '../src/core/constants';
import { cellOrder, isCellUnlocked, nextExpansionCells, totalUnlockedCells } from '../src/core/grid';
import { newPlayerState } from '../src/game/state';
import type { OwnedCreature, PlacedBuilding } from '../src/core/types';

function owned(speciesId: string, patch: Partial<OwnedCreature> = {}): OwnedCreature {
  return {
    uid: 'c_test', speciesId, level: 1, xp: 0, stage: 0, happiness: 80, hunger: 70,
    lastFedAt: 0, bornAt: 0, lastCollect: 0, ...patch,
  };
}

describe('player progression', () => {
  it('XP curve grows and titles change at thresholds', () => {
    expect(R.playerXpForNext(2)).toBeGreaterThan(R.playerXpForNext(1));
    expect(R.playerXpForNext(10)).toBeGreaterThan(R.playerXpForNext(5));
    expect(R.playerTitle(1)).toBe('Newcomer');
    expect(R.playerTitle(2)).toBe('Apprentice Composer');
    expect(R.playerTitle(10)).toBe('Band Leader');
    expect(R.playerTitle(40)).toBe('Legend of Helios');
  });

  it('starter save reaches level 2 after the welcome quest plus one feed', () => {
    const s = newPlayerState(0);
    expect(s.playerLevel).toBe(1);
    // Welcome quest gives 25 XP, feeding gives 2 + 8 per level gained.
    expect(s.playerXp + 25).toBeGreaterThanOrEqual(R.playerXpForNext(1));
  });
});

describe('habitats & creatures', () => {
  const grove = BUILDINGS.hab_grove;
  it('habitat capacity grows every two levels', () => {
    const base = R.habitatCapacity(grove, 1);
    expect(base).toBe(grove.habitat!.capacity);
    expect(R.habitatCapacity(grove, 2)).toBe(base);
    expect(R.habitatCapacity(grove, 3)).toBe(base + 1);
  });

  it('creatures can only live in habitats that match one of their elements', () => {
    const pipmoss = CREATURES.pipmoss;
    expect(R.canLiveIn(pipmoss, grove)).toBe(true);
    const foreign = Object.values(BUILDINGS).find((b) => b.habitat && !b.habitat.elements.some((e) => pipmoss.elements.includes(e)));
    expect(foreign).toBeTruthy();
    expect(R.canLiveIn(pipmoss, foreign!)).toBe(false);
    expect(R.canLiveIn(pipmoss, BUILDINGS.farm_meadow ?? grove)).toBe(!!BUILDINGS.farm_meadow?.habitat);
  });

  it('appeal and silo bonuses are capped', () => {
    expect(R.appealCoinBonus(0)).toBe(0);
    expect(R.appealCoinBonus(10)).toBeCloseTo(0.05, 5);
    expect(R.appealCoinBonus(100000)).toBeLessThanOrEqual(0.6);
    const island = newPlayerState(0).islands.verdant;
    expect(R.siloYieldBonus(island)).toBe(0);
    island.buildings.push({ uid: 'b_silo', defId: 'storage_silo', gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0 });
    expect(R.siloYieldBonus(island)).toBeGreaterThan(0);
    expect(R.siloYieldBonus(island)).toBeLessThanOrEqual(1);
  });
});

describe('feeding', () => {
  it('favourite food gives double XP and more happiness', () => {
    const def = CREATURES.pipmoss;
    const fav = def.favoriteFoods[0];
    const other = Object.keys(FOODS).find((f) => !def.favoriteFoods.includes(f))!;
    const cFav = owned('pipmoss');
    const cOther = owned('pipmoss');
    const rFav = R.feedCreature(cFav, def, fav);
    const rOther = R.feedCreature(cOther, def, other === fav ? fav : other);
    expect(rFav.favorite).toBe(true);
    if (other !== fav) {
      expect(rFav.xpGained).toBeGreaterThan(rOther.xpGained);
      expect(rFav.happinessGained).toBeGreaterThanOrEqual(rOther.happinessGained);
    }
    expect(cFav.xp).toBeGreaterThan(0);
    expect(cFav.hunger).toBeLessThanOrEqual(100);
    expect(cFav.happiness).toBeLessThanOrEqual(100);
  });

  it('levels up when XP crosses the threshold and stops at max level', () => {
    const def = CREATURES.pipmoss;
    const foodId = def.favoriteFoods[0];
    const c = owned('pipmoss', { xp: R.xpForNextCreature(def, 1) - 1 });
    const res = R.feedCreature(c, def, foodId);
    expect(res.levelsGained).toBeGreaterThanOrEqual(1);
    expect(c.level).toBe(2);
    const maxed = owned('pipmoss', { level: def.maxLevel, xp: 0 });
    R.feedCreature(maxed, def, foodId);
    expect(maxed.level).toBe(def.maxLevel);
    expect(maxed.xp).toBe(0);
  });

  it('decay never drops mood below zero and hangry creatures lose happiness faster', () => {
    const fed = R.decayMood(owned('pipmoss', { happiness: 80, hunger: 80 }), 60);
    const hangry = R.decayMood(owned('pipmoss', { happiness: 80, hunger: 5 }), 60);
    expect(fed.happiness).toBeLessThan(80);
    expect(hangry.happiness).toBeLessThan(fed.happiness);
    const long = R.decayMood(owned('pipmoss', { happiness: 10, hunger: 10 }), 1e6);
    expect(long.happiness).toBe(0);
    expect(long.hunger).toBe(0);
  });
});

describe('coins & generators', () => {
  const grove = BUILDINGS.hab_grove;
  it('offline coins are capped to the offline limit', () => {
    const now = 10_000_000;
    const c = owned('pipmoss', { lastCollect: now - 100 * 3600 * 1000 });
    const p = R.pendingCoins(c, grove, 1, { appealBonus: 0, favoriteDecoration: false }, now);
    expect(p.seconds).toBe(OFFLINE_CAP_SECONDS);
    expect(p.coins).toBeGreaterThan(0);
    const capped = R.pendingCoins(c, grove, 1, { appealBonus: 0, favoriteDecoration: false }, now - 50 * 3600 * 1000 - 1000);
    // Anything beyond the cap adds nothing.
    const exact = R.pendingCoins(c, grove, 1, { appealBonus: 0, favoriteDecoration: false }, (c.lastCollect ?? 0) + OFFLINE_CAP_SECONDS * 1000);
    expect(exact.coins).toBeGreaterThanOrEqual(p.coins);
    expect(capped.coins).toBe(p.coins);
  });

  it('happier creatures earn more coins', () => {
    const now = 10_000_000;
    const happy = R.pendingCoins(owned('pipmoss', { happiness: 100, lastCollect: now - 600_000 }), grove, 1, { appealBonus: 0, favoriteDecoration: false }, now);
    const sad = R.pendingCoins(owned('pipmoss', { happiness: 5, lastCollect: now - 600_000 }), grove, 1, { appealBonus: 0, favoriteDecoration: false }, now);
    expect(happy.coins).toBeGreaterThan(sad.coins);
  });

  it('generator fills over time up to its capacity', () => {
    const def = Object.values(BUILDINGS).find((b) => b.generator)!;
    expect(def).toBeTruthy();
    const b: PlacedBuilding = { uid: 'b_gen', defId: def.id, gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0 };
    expect(R.generatorCollectable(b, 0)).toBe(0);
    const later = R.generatorCollectable(b, def.generator!.intervalSeconds * 1000 * (def.generator!.capacity + 5));
    expect(later).toBe(Math.floor(R.generatorCapacity(def, 1)));
    expect(R.generatorCapacity(def, 5)).toBeGreaterThan(R.generatorCapacity(def, 1));
  });

  it('farm yield grows with level and silo bonus, and plots give at least one item', () => {
    const farm = BUILDINGS.farm_meadow;
    const y1 = R.farmPlotYield(farm, 1, 0);
    expect(y1).toBeGreaterThanOrEqual(1);
    expect(R.farmPlotYield(farm, 2, 0)).toBeGreaterThan(y1);
    expect(R.farmPlotYield(farm, 5, 0)).toBeGreaterThan(R.farmPlotYield(farm, 4, 0));
    expect(R.farmPlotYield(farm, 1, 0.5)).toBeGreaterThanOrEqual(y1);
    expect(R.plotDurationSeconds('sunberry')).toBeGreaterThan(0);
  });

  it('farm badge shows the next food countdown and a ready state with crop icons', () => {
    expect(farmBadgeState([null, null], 1000)).toBeNull();
    const growing = farmBadgeState([
      { cropId: 'sunberry', plantedAt: 0, readyAt: 31_000 },
      { cropId: 'glowcorn', plantedAt: 0, readyAt: 61_000 },
    ], 7000);
    expect(growing).toMatchObject({ mode: 'growing', cropId: 'sunberry', label: '0:24', readyCount: 0, plantedCount: 2, nextReadyAt: 31_000 });
    const ready = farmBadgeState([
      { cropId: 'sunberry', plantedAt: 0, readyAt: 31_000 },
      { cropId: 'glowcorn', plantedAt: 0, readyAt: 91_000 },
    ], 31_000);
    expect(ready).toMatchObject({ mode: 'ready', cropId: 'sunberry', label: 'Ready!', readyCount: 1, plantedCount: 2, nextReadyAt: 91_000 });
    const two = farmBadgeState([
      { cropId: 'glowcorn', plantedAt: 0, readyAt: 1000 },
      { cropId: 'sunberry', plantedAt: 0, readyAt: 2000 },
    ], 5000);
    expect(two).toMatchObject({ mode: 'ready', cropId: 'glowcorn', label: '2 ready', readyCount: 2 });
    expect(farmTimerText(24)).toBe('0:24');
    expect(farmTimerText(65)).toBe('1:05');
    expect(farmTimerText(3600)).toBe('1:00:00');
    expect(farmTimerText(-5)).toBe('0:00');
  });
});

describe('evolution', () => {
  it('new creatures cannot evolve until requirements are met', () => {
    const c = owned('pipmoss');
    const chk = R.checkEvolution(c, BUILDINGS.hab_grove, 'verdant', {}, 0, 0);
    expect(chk).toBeTruthy();
    expect(chk!.ok).toBe(false);
    expect(chk!.missing.length).toBeGreaterThan(0);
    expect(chk!.checks.some((x) => x.label === 'Level')).toBe(true);
  });

  it('stage 5 creatures return null (no further evolution)', () => {
    const c = owned('pipmoss', { stage: 5, level: 99 });
    expect(R.checkEvolution(c, BUILDINGS.hab_grove, 'verdant', {}, 999, 999999)).toBeNull();
  });
});

describe('placement', () => {
  it('accepts a free unlocked cell and rejects occupied, out-of-bounds and locked cells', () => {
    const islandDef = ISLANDS.verdant;
    const island = newPlayerState(0).islands.verdant;
    const nest = BUILDINGS.breed_nest ?? Object.values(BUILDINGS).find((b) => b.id === 'breed_nest')!;
    expect(nest).toBeTruthy();
    const free = R.validatePlacement(islandDef, island, nest, 7, 7, 0);
    expect(free.ok).toBe(true);
    const occupied = R.validatePlacement(islandDef, island, nest, 6, 5, 0); // starter grove sits here
    expect(occupied.ok).toBe(false);
    expect(occupied.reason).toMatch(/already/i);
    const outside = R.validatePlacement(islandDef, island, nest, -1, 0, 0);
    expect(outside.ok).toBe(false);
    expect(outside.reason).toMatch(/outside/i);
    const corner = R.validatePlacement(islandDef, island, nest, 0, 0, 0);
    if (island.expansions === 0) expect(corner.ok).toBe(false);
  });

  it('land expansions make the next locked cells buildable', () => {
    const islandDef = ISLANDS.verdant;
    const island = newPlayerState(0).islands.verdant;
    const bed = BUILDINGS.deco_lantern;
    const next = nextExpansionCells(islandDef, 0)[0];
    expect(next).toBeTruthy();
    expect(island.expansions).toBe(0);
    expect(R.validatePlacement(islandDef, island, bed, next.x, next.y, 0).ok).toBe(false);
    island.expansions = 1;
    expect(R.validatePlacement(islandDef, island, bed, next.x, next.y, 0).ok).toBe(true);
    island.expansions = islandDef.land.expansions.length;
    expect(R.validatePlacement(islandDef, island, bed, 0, 0, 0).ok).toBe(true);
  });

  it('each expansion opens a large 33-cell corner plot on a 14x14 grid', () => {
    const islandDef = ISLANDS.verdant;
    const order = cellOrder();
    expect(order.length).toBe(GRID_SIZE * GRID_SIZE);
    expect(new Set(order.map((c) => `${c.x},${c.y}`)).size).toBe(GRID_SIZE * GRID_SIZE);
    expect(totalUnlockedCells(islandDef, 0)).toBe(64);
    expect(islandDef.land.expansions.map((e) => e.cells)).toEqual([33, 33, 33, 33]);
    for (let n = 0; n < 4; n++) {
      const cells = nextExpansionCells(islandDef, n);
      expect(cells.length).toBe(33);
      expect(cells.every((c) => !isCellUnlocked(islandDef, n, c.x, c.y))).toBe(true);
      expect(cells.every((c) => isCellUnlocked(islandDef, n + 1, c.x, c.y))).toBe(true);
    }
  });

  it('the first expansion fits several 3x3 and 2x2 buildings at once', () => {
    const islandDef = ISLANDS.verdant;
    const stage = BUILDINGS.deco_stage;
    const farm = BUILDINGS.farm_meadow;
    const big = newPlayerState(0).islands.verdant;
    big.expansions = 1;
    for (const [gx, gy] of [[0, 0], [4, 0], [0, 4]] as const) {
      expect(R.validatePlacement(islandDef, big, stage, gx, gy, 0).ok).toBe(true);
      big.buildings.push({ uid: `b_stage_${gx}_${gy}`, defId: 'deco_stage', gridX: gx, gridY: gy, rotation: 0, level: 1, builtAt: 0 });
    }
    const small = newPlayerState(0).islands.verdant;
    small.expansions = 1;
    for (const [gx, gy] of [[0, 0], [2, 0], [4, 0], [0, 2], [0, 4]] as const) {
      expect(R.validatePlacement(islandDef, small, farm, gx, gy, 0).ok).toBe(true);
      small.buildings.push({ uid: `b_farm_${gx}_${gy}`, defId: 'farm_meadow', gridX: gx, gridY: gy, rotation: 0, level: 1, builtAt: 0 });
    }
  });

  it('footprint world centre matches the grid convention', () => {
    const nest = BUILDINGS.breed_nest;
    const c = R.footprintWorldCenter(5, 5, nest, 0);
    expect(c.x).toBe((5 + c.w / 2) * 2 - GRID_SIZE);
    expect(c.z).toBe((5 + c.h / 2) * 2 - GRID_SIZE);
    const rot = R.footprintWorldCenter(5, 5, nest, 1);
    expect(rot.w).toBe(c.h);
    expect(rot.h).toBe(c.w);
  });
});

describe('chorus bonus (sound management)', () => {
  it('grows with distinct voice roles and ignores muted voices', () => {
    const s = newPlayerState(0);
    const isl = s.islands.verdant;
    isl.assignments['c_thumpot_start'] = { habitatUid: 'b_hab_start', slot: 1 };
    const roles = R.chorusRoles(isl, s.creatures);
    expect(roles).toBeGreaterThanOrEqual(1);
    expect(R.chorusBonus(isl, s.creatures)).toBeCloseTo(Math.min(R.CHORUS_BONUS_MAX, roles * R.CHORUS_BONUS_PER_ROLE), 5);
    s.creatures.c_pipmoss_start.muted = true;
    s.creatures.c_thumpot_start.muted = true;
    expect(R.chorusRoles(isl, s.creatures)).toBe(0);
    expect(R.chorusBonus(isl, s.creatures)).toBe(0);
    s.creatures.c_pipmoss_start.muted = false;
    expect(R.chorusBonus(isl, s.creatures)).toBeCloseTo(R.CHORUS_BONUS_PER_ROLE, 5);
  });

  it('is capped at +35%', () => {
    expect(R.CHORUS_BONUS_MAX).toBeLessThanOrEqual(0.35);
    expect(R.CHORUS_BONUS_PER_ROLE).toBeGreaterThan(0);
    const s = newPlayerState(0);
    expect(R.chorusBonus(s.islands.verdant, s.creatures)).toBeLessThanOrEqual(R.CHORUS_BONUS_MAX);
  });

  it('raises pending habitat coins and island income while a voice sings, and drops when muted', () => {
    const now = 10_000_000;
    const s = newPlayerState(now);
    const isl = s.islands.verdant;
    const hab = isl.buildings[0];
    s.creatures.c_pipmoss_start.lastCollect = now - 3600_000;
    const withVoice = R.pendingHabitatCoins(isl, hab, s.creatures, now);
    const incomeWith = R.islandIncomePerMinute(isl, s.creatures);
    s.creatures.c_pipmoss_start.muted = true;
    const muted = R.pendingHabitatCoins(isl, hab, s.creatures, now);
    const incomeMuted = R.islandIncomePerMinute(isl, s.creatures);
    expect(withVoice).toBeGreaterThan(0);
    expect(withVoice).toBeGreaterThan(muted);
    // islandIncomePerMinute rounds to 1 decimal, so a +5% bonus can round to the same value on a tiny income.
    expect(incomeWith).toBeGreaterThanOrEqual(incomeMuted);
    expect(R.chorusBonus(isl, s.creatures)).toBe(0);
  });
});

describe('land expansion bonus', () => {
  it('adds +5% coins per expansion and caps at +20%', () => {
    expect(R.landCoinBonus(0)).toBe(0);
    expect(R.landCoinBonus(1)).toBeCloseTo(0.05, 5);
    expect(R.landCoinBonus(3)).toBeCloseTo(0.15, 5);
    expect(R.landCoinBonus(4)).toBeCloseTo(0.2, 5);
    expect(R.landCoinBonus(9)).toBeCloseTo(0.2, 5);
    expect(R.landCoinBonus(-2)).toBe(0);
  });

  it('raises pending habitat coins and island income after expansions', () => {
    const now = 10_000_000;
    const s = newPlayerState(now);
    const isl = s.islands.verdant;
    const hab = isl.buildings[0];
    s.creatures.c_pipmoss_start.lastCollect = now - 3600_000;
    const pending0 = R.pendingHabitatCoins(isl, hab, s.creatures, now);
    const income0 = R.islandIncomePerMinute(isl, s.creatures);
    isl.expansions = 4;
    const pending1 = R.pendingHabitatCoins(isl, hab, s.creatures, now);
    const income1 = R.islandIncomePerMinute(isl, s.creatures);
    expect(pending0).toBeGreaterThan(10);
    // per-creature flooring can cost 1 coin, so allow a 1 coin margin on the +20% check
    expect(pending1).toBeGreaterThanOrEqual(Math.floor(pending0 * 1.2) - 1);
    expect(pending1 / pending0).toBeGreaterThan(1.15);
    expect(income1).toBeGreaterThan(income0);
    expect(income1).toBeGreaterThanOrEqual(income0 * 1.2 - 0.05);
  });
});

describe('building upgrades', () => {
  it('every upgrade gives at least one clear benefit and max level has none', () => {
    const upgradable = Object.values(BUILDINGS).filter((d) => d.maxLevel > 1);
    expect(upgradable.length).toBeGreaterThan(10);
    for (const def of upgradable) {
      for (let lv = 1; lv < def.maxLevel; lv++) {
        const b = R.upgradeBenefits(def, lv);
        expect(b.length, `${def.id} Lv ${lv}`).toBeGreaterThan(0);
        for (const x of b) expect(x.from, `${def.id} ${x.label}`).not.toBe(x.to);
      }
      expect(R.upgradeBenefits(def, def.maxLevel)).toEqual([]);
    }
  });

  it('shows concrete before and after values for each building type', () => {
    const hab = BUILDINGS.hab_grove;
    const h12 = R.upgradeBenefits(hab, 1);
    expect(h12.find((x) => x.label === 'Coins from each resident')).toEqual({ label: 'Coins from each resident', from: '+0%', to: '+15%' });
    expect(h12.some((x) => x.label === 'Resident slots')).toBe(false);
    expect(R.upgradeBenefits(hab, 2).find((x) => x.label === 'Resident slots')).toEqual({ label: 'Resident slots', from: '3', to: '4' });
    expect(R.upgradeBenefits(BUILDINGS.farm_meadow, 1).find((x) => x.label === 'Yield per plot')).toEqual({ label: 'Yield per plot', from: '×2', to: '×3' });
    expect(R.upgradeBenefits(BUILDINGS.breed_nest, 1)[0]).toEqual({ label: 'Breeding time', from: 'Normal', to: '-10%' });
    expect(R.upgradeBenefits(BUILDINGS.nursery_bassinet, 1)[0]).toEqual({ label: 'Egg incubation time', from: 'Normal', to: '-10%' });
    const vault = Object.values(BUILDINGS).find((d) => d.generator?.resource === 'coins')!;
    const gen = R.upgradeBenefits(vault, 1);
    expect(gen.length).toBe(2);
    expect(gen[0].from).not.toBe(gen[0].to);
    expect(gen[1].from).not.toBe(gen[1].to);
    expect(R.upgradeBenefits(BUILDINGS.storage_silo, 1)[0]).toEqual({ label: 'Farm and kitchen yield', from: '+10%', to: '+20%' });
  });
});

describe('quest counters', () => {
  it('counts only finished quests whose reward is still unclaimed', () => {
    const quest = (claimed: boolean, progress: number, target: number) => ({ claimed, progress, def: { target } });
    const list = [
      quest(false, 1, 1), // ready and unclaimed
      quest(false, 5, 1), // over target, still unclaimed
      quest(true, 1, 1), // claimed: not counted
      quest(false, 0, 3), // still in progress: not counted
      quest(false, 0, 0), // instant quest (welcome) ready to claim
    ];
    expect(R.isQuestUnclaimed(list[0])).toBe(true);
    expect(R.isQuestUnclaimed(list[2])).toBe(false);
    expect(R.isQuestUnclaimed(list[3])).toBe(false);
    expect(R.countUnclaimedQuests(list)).toBe(3);
    expect(R.countUnclaimedQuests([])).toBe(0);
  });
});

describe('all data references resolve', () => {
  it('creature favourite foods and evolution requirements exist', () => {
    for (const c of CREATURE_LIST) {
      for (const f of c.favoriteFoods) expect(FOODS[f], `${c.id} fav ${f}`).toBeTruthy();
      expect(c.stages.length, c.id).toBeGreaterThan(0);
    }
  });
});
