// Pure game rules: no DOM, no renderer, no audio. Everything here is unit-testable.
import type {
  BuildingDef, CreatureDef, ElementId, EvolutionRequirement, IslandState, OwnedCreature, PlacedBuilding,
} from '../core/types';
import {
  OFFLINE_CAP_SECONDS, HAPPINESS_DECAY_PER_SEC, HUNGER_DECAY_PER_SEC, STAGE_COIN_MULT, STAGE_SCALE, STAGE_XP_MULT,
} from '../core/constants';
import { BUILDINGS } from '../data/buildings';
import { CREATURES } from '../data/creatures';
import { FOODS } from '../data/foods';
import { FARMHAND_COINS_PER_CROP, singsInChoir } from '../data/jobs';
import { breedTimeMult, hatchTimeMult } from '../data/breeding';
import { GRID_SIZE } from '../core/constants';
import { footprintCells, isCellUnlocked, rotatedSize } from '../core/grid';
import { clamp } from '../core/rng';
import type { IslandDef } from '../core/types';

// ------------------------------------------------------------------ player level

export function playerXpForNext(level: number): number {
  return Math.round(80 * Math.pow(level, 1.25));
}

export function playerTitle(level: number): string {
  if (level >= 40) return 'Legend of Helios';
  if (level >= 30) return 'Grand Maestro';
  if (level >= 22) return 'Master Composer';
  if (level >= 15) return 'Island Virtuoso';
  if (level >= 10) return 'Band Leader';
  if (level >= 5) return 'Songkeeper';
  if (level >= 2) return 'Apprentice Composer';
  return 'Newcomer';
}

/** True for a finished quest whose reward has not been claimed yet. */
export function isQuestUnclaimed(q: { claimed: boolean; progress: number; def: { target: number } }): boolean {
  return !q.claimed && q.progress >= q.def.target;
}

/** Number of finished quests waiting to be claimed. */
export function countUnclaimedQuests(quests: { claimed: boolean; progress: number; def: { target: number } }[]): number {
  return quests.filter(isQuestUnclaimed).length;
}

// ------------------------------------------------------------------ habitats & creatures

export function habitatCapacity(def: BuildingDef, level: number): number {
  return (def.habitat?.capacity ?? 0) + Math.floor((level - 1) / 2);
}

export function canLiveIn(creature: CreatureDef, habitatDef: BuildingDef): boolean {
  if (!habitatDef.habitat) return false;
  return creature.elements.some((e) => habitatDef.habitat!.elements.includes(e));
}

/** Number of band places on a stage building (0 when the building is not a stage). */
export function bandSlots(def: BuildingDef | null | undefined): number {
  return def?.stage?.slots ?? 0;
}

/** The band of a stage, in stage slot order. Drops missing creatures, duplicates and extra entries past the slots. */
export function bandMembers(b: PlacedBuilding, creatures: Record<string, OwnedCreature>): string[] {
  const slots = bandSlots(BUILDINGS[b.defId]);
  if (slots <= 0 || !Array.isArray(b.band)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const u of b.band) {
    if (out.length >= slots) break;
    if (seen.has(u) || !creatures[u]) continue;
    seen.add(u);
    out.push(u);
  }
  return out;
}

// ------------------------------------------------------------------ bandstand jam
export const STAGE_JAM_PERIOD_SEC = 180;
export const STAGE_JAM_DURATION_SEC = 30;

/** First bandstand (stage building) on an island, or null. */
export function stageBuilding(island: IslandState): PlacedBuilding | null {
  return island.buildings.find((b) => bandSlots(BUILDINGS[b.defId]) > 0) ?? null;
}

/**
 * Automatic jam timing for a bandstand: a jam runs for the first 30 s of every 3 min counted from when the
 * bandstand was built (so placing one starts a jam at once). `nextAt` is always after `now`.
 */
export function stageJamTiming(stage: { builtAt: number }, now: number): { active: boolean; nextAt: number; endsAt: number } {
  const periodMs = STAGE_JAM_PERIOD_SEC * 1000;
  const durMs = STAGE_JAM_DURATION_SEC * 1000;
  const elapsed = now - stage.builtAt;
  if (elapsed < 0) return { active: false, nextAt: stage.builtAt, endsAt: stage.builtAt + durMs };
  const index = Math.floor(elapsed / periodMs);
  const start = stage.builtAt + index * periodMs;
  return { active: now - start < durMs, nextAt: start + periodMs, endsAt: start + durMs };
}

export function totalAppeal(island: IslandState): number {
  let sum = 0;
  for (const b of island.buildings) {
    const def = BUILDINGS[b.defId];
    if (def?.appeal) sum += def.appeal;
  }
  return sum;
}

export function appealCoinBonus(appeal: number): number {
  return Math.min(0.6, appeal * 0.005);
}

/** Coin bonus from bought land expansions: +5% per expansion, up to +20%. */
export const LAND_COIN_BONUS_PER_EXPANSION = 0.05;
export const LAND_COIN_BONUS_MAX = 0.2;
export function landCoinBonus(expansions: number): number {
  return Math.min(LAND_COIN_BONUS_MAX, Math.max(0, expansions) * LAND_COIN_BONUS_PER_EXPANSION);
}

export function siloYieldBonus(island: IslandState): number {
  let bonus = 0;
  for (const b of island.buildings) if (b.defId === 'storage_silo') bonus += 0.1 * b.level;
  return Math.min(1.0, bonus);
}

/** XP multiplier from a creature's evolution stage. */
export function stageXpMult(stage: number): number {
  return STAGE_XP_MULT[stage] ?? 1;
}

export function creatureScale(def: CreatureDef, stage: number): number {
  return def.model.size * (STAGE_SCALE[stage] ?? 1);
}

export function islandHasBuilding(island: IslandState, defId: string): boolean {
  return island.buildings.some((b) => b.defId === defId);
}

export interface CoinRateContext {
  appealBonus: number;
  favoriteDecoration: boolean;
  /** Land expansion coin bonus (0 to 0.2). */
  landBonus?: number;
}

/** Coins per second for one creature living in a habitat. */
export function creatureCoinRatePerSec(c: OwnedCreature, habitatDef: BuildingDef, habitatLevel: number, ctx: CoinRateContext): number {
  const def = CREATURES[c.speciesId];
  if (!def || !habitatDef.habitat) return 0;
  const base = def.coinRate / 60;
  const stageMult = STAGE_COIN_MULT[c.stage] ?? 1;
  const levelMult = 1 + 0.06 * (c.level - 1);
  const habitatMult = habitatDef.habitat.coinRate * (1 + 0.15 * (habitatLevel - 1));
  const happyMult = 0.35 + 0.65 * (clamp(c.happiness, 0, 100) / 100);
  const favMult = ctx.favoriteDecoration ? 1.1 : 1;
  return base * stageMult * levelMult * habitatMult * happyMult * (1 + ctx.appealBonus) * favMult * (1 + (ctx.landBonus ?? 0));
}

/** Pending coins for a creature, capped to OFFLINE_CAP_SECONDS of production. Returns { coins, seconds }. */
export function pendingCoins(c: OwnedCreature, habitatDef: BuildingDef, habitatLevel: number, ctx: CoinRateContext, now: number): { coins: number; seconds: number; rate: number } {
  const rate = creatureCoinRatePerSec(c, habitatDef, habitatLevel, ctx);
  const elapsed = Math.max(0, (now - (c.lastCollect ?? now)) / 1000);
  const seconds = Math.min(elapsed, OFFLINE_CAP_SECONDS);
  return { coins: Math.floor(rate * seconds), seconds, rate };
}

/** Coins that would be produced per minute by the whole island (display helper). */
export function islandIncomePerMinute(island: IslandState, creatures: Record<string, OwnedCreature>): number {
  const appealBonus = appealCoinBonus(totalAppeal(island));
  const landBonus = landCoinBonus(island.expansions);
  let total = 0;
  for (const b of island.buildings) {
    const def = BUILDINGS[b.defId];
    if (!def?.habitat) continue;
    for (const [uid, a] of Object.entries(island.assignments)) {
      if (a.habitatUid !== b.uid) continue;
      const c = creatures[uid];
      if (!c) continue;
      const cdef = CREATURES[c.speciesId];
      const fav = !!(cdef?.favoriteDecoration && islandHasBuilding(island, cdef.favoriteDecoration));
      total += creatureCoinRatePerSec(c, def, b.level, { appealBonus, favoriteDecoration: fav, landBonus }) * 60;
    }
  }
  return Math.round(total * (1 + chorusBonus(island, creatures)) * 10) / 10;
}

// ------------------------------------------------------------------ chorus bonus (sound management)

export const CHORUS_BONUS_PER_ROLE = 0.05;
export const CHORUS_BONUS_MAX = 0.35;

/** Number of distinct musical roles singing on the island: Singer creatures that have a home and are not muted. Farmhands do not count. */
export function chorusRoles(island: IslandState, creatures: Record<string, OwnedCreature>): number {
  const roles = new Set<string>();
  for (const [uid] of Object.entries(island.assignments)) {
    const c = creatures[uid];
    if (!c || c.muted || !singsInChoir(c)) continue;
    const role = CREATURES[c.speciesId]?.music?.role;
    if (role) roles.add(role);
  }
  return roles.size;
}

/** Coin bonus for a varied choir: +5% per distinct voice role playing, up to +35%. Muted voices do not count. */
export function chorusBonus(island: IslandState, creatures: Record<string, OwnedCreature>): number {
  return Math.min(CHORUS_BONUS_MAX, chorusRoles(island, creatures) * CHORUS_BONUS_PER_ROLE);
}

export function pendingHabitatCoins(island: IslandState, habitat: PlacedBuilding, creatures: Record<string, OwnedCreature>, now: number): number {
  const def = BUILDINGS[habitat.defId];
  if (!def?.habitat) return 0;
  const appealBonus = appealCoinBonus(totalAppeal(island));
  const landBonus = landCoinBonus(island.expansions);
  let coins = 0;
  for (const [uid, a] of Object.entries(island.assignments)) {
    if (a.habitatUid !== habitat.uid) continue;
    const c = creatures[uid];
    if (!c) continue;
    const cdef = CREATURES[c.speciesId];
    const fav = !!(cdef?.favoriteDecoration && islandHasBuilding(island, cdef.favoriteDecoration));
    coins += pendingCoins(c, def, habitat.level, { appealBonus, favoriteDecoration: fav, landBonus }, now).coins;
  }
  return Math.floor(coins * (1 + chorusBonus(island, creatures)));
}

/** Happiness and hunger after `elapsedSec` without care. */
export function decayMood(c: OwnedCreature, elapsedSec: number, happinessDecayMult = 1): { happiness: number; hunger: number } {
  const hunger = Math.max(0, c.hunger - elapsedSec * HUNGER_DECAY_PER_SEC);
  const hangry = hunger < 20 ? 1.75 : 1;
  const happiness = Math.max(0, c.happiness - elapsedSec * HAPPINESS_DECAY_PER_SEC * hangry * happinessDecayMult);
  return { happiness, hunger };
}

export function happinessDecayMultiplier(island: IslandState): number {
  return islandHasBuilding(island, 'elem_harmony') ? 0.5 : 1;
}

// ------------------------------------------------------------------ feeding

export interface FeedResult {
  xpGained: number;
  happinessGained: number;
  levelsGained: number;
  favorite: boolean;
}

/** Apply one food to a creature (mutates a copy-free object; caller passes the live OwnedCreature). */
export function feedCreature(c: OwnedCreature, def: CreatureDef, foodId: string): FeedResult {
  const food = FOODS[foodId];
  const favorite = def.favoriteFoods.includes(foodId);
  const xpGained = Math.round(food.xp * stageXpMult(c.stage) * (favorite ? 2 : 1));
  const happinessGained = Math.round(food.happiness * (favorite ? 1.5 : 1));
  c.xp += xpGained;
  c.happiness = clamp(c.happiness + happinessGained, 0, 100);
  c.hunger = clamp(c.hunger + 28, 0, 100);
  c.lastFedAt = Date.now();
  let levelsGained = 0;
  while (c.level < def.maxLevel && c.xp >= xpForNextCreature(def, c.level)) {
    c.xp -= xpForNextCreature(def, c.level);
    c.level++;
    levelsGained++;
  }
  if (c.level >= def.maxLevel) c.xp = 0;
  return { xpGained, happinessGained, levelsGained, favorite };
}

export function xpForNextCreature(def: CreatureDef, level: number): number {
  return Math.round(def.baseXp * Math.pow(1.18, level - 1));
}

// ------------------------------------------------------------------ generators & farms

export function generatorCapacity(def: BuildingDef, level: number): number {
  if (!def.generator) return 0;
  return def.generator.capacity * (1 + 0.15 * (level - 1));
}

export function generatorRatePerSec(def: BuildingDef, level: number): number {
  if (!def.generator) return 0;
  return (def.generator.amount * (1 + 0.1 * (level - 1))) / def.generator.intervalSeconds;
}

/** Current stored amount for a generator building. */
export function generatorStored(b: PlacedBuilding, now: number): number {
  const def = BUILDINGS[b.defId];
  if (!def?.generator) return 0;
  const stored = b.gen?.stored ?? 0;
  const last = b.gen?.lastCollect ?? b.builtAt;
  const elapsed = clamp((now - last) / 1000, 0, OFFLINE_CAP_SECONDS);
  const cap = generatorCapacity(def, b.level);
  return Math.min(cap, stored + generatorRatePerSec(def, b.level) * elapsed);
}

/** Whole units collectable right now from a generator. */
export function generatorCollectable(b: PlacedBuilding, now: number): number {
  return Math.floor(generatorStored(b, now) + 1e-6);
}

export function farmPlotYield(def: BuildingDef, level: number, siloBonus: number): number {
  if (!def.farm) return 0;
  return Math.max(1, Math.round((def.farm.baseYield + (level - 1)) * (1 + siloBonus)));
}

/** Base growth time of a planted crop/meal (from the FoodDef). */
export function plotDurationSeconds(foodId: string): number {
  return FOODS[foodId]?.seconds ?? 30;
}

export function foodIngredients(foodId: string): { foodId: string; count: number }[] {
  return FOODS[foodId]?.ingredients ?? [];
}

// ------------------------------------------------------------------ character jobs

/** True for farms that grow crops only (not kitchens, which cook meals). */
export function isCropFarm(def: BuildingDef | null | undefined): boolean {
  if (!def?.farm || def.farm.recipes.length === 0) return false;
  return def.farm.recipes.every((rid) => FOODS[rid]?.kind === 'crop');
}

/** True for any Food building with farm plots: crop farms and kitchens. */
export function isFoodFarm(def: BuildingDef | null | undefined): boolean {
  return !!def?.farm && def.farm.recipes.length > 0 && def.farm.plots > 0;
}

/** True when the basket holds the ingredients for a recipe. Recipes without ingredients are always free to make. */
export function canMakeRecipe(foodId: string, basket: Readonly<Record<string, number>>): boolean {
  if (!FOODS[foodId]) return false;
  const have: Record<string, number> = { ...basket };
  for (const ing of foodIngredients(foodId)) {
    if ((have[ing.foodId] ?? 0) < ing.count) return false;
    have[ing.foodId] -= ing.count;
  }
  return true;
}

/** Bonus coins a Farmhand earns for harvesting `cropsHarvested` crops or meals. */
export function farmhandBonusCoins(cropsHarvested: number): number {
  return Math.max(0, Math.floor(cropsHarvested)) * FARMHAND_COINS_PER_CROP;
}

export interface FarmhandTendResult {
  /** Ripe plots taken this tick. */
  harvested: { plotIndex: number; cropId: string; amount: number }[];
  /** Empty plots filled this tick: replanted crops, new sowings or meals started in a kitchen. */
  sowed: { plotIndex: number; cropId: string }[];
  /** Basket ingredients eaten by meals started this tick. */
  used: Record<string, number>;
}

/**
 * Plan one Farmhand tick for a Food building (crop farm or kitchen). Does not change the inputs.
 * Crop farms: ripe plots are harvested, replanted with the same crop, and empty plots are sown with the crop
 * already growing on the farm (or the farm's first recipe). Kitchens: ripe meals are collected and empty plots
 * start the first recipe in the kitchen's list whose ingredients are in the basket (freshly harvested crops count).
 * Returns null when there is nothing to do.
 */
export function farmhandTend(
  def: BuildingDef,
  b: { level: number; farm?: PlacedBuilding['farm'] },
  basket: Readonly<Record<string, number>>,
  now: number,
  siloBonus: number,
): FarmhandTendResult | null {
  if (!def?.farm || !b.farm) return null;
  type FarmPlot = NonNullable<PlacedBuilding['farm']>['plots'][number];
  const have: Record<string, number> = { ...basket };
  const harvested: FarmhandTendResult['harvested'] = [];
  const sowed: FarmhandTendResult['sowed'] = [];
  const used: Record<string, number> = {};
  const cropFarm = isCropFarm(def);
  let crop = cropFarm ? (b.farm.plots.find((p) => p)?.cropId ?? def.farm.recipes[0]) : '';
  if (cropFarm && crop && !def.farm.recipes.includes(crop)) crop = def.farm.recipes[0];
  const next: FarmPlot[] = b.farm.plots.slice();
  for (let i = 0; i < next.length; i++) {
    const p = next[i];
    if (!p || now < p.readyAt) continue;
    const amount = farmPlotYield(def, b.level, siloBonus);
    harvested.push({ plotIndex: i, cropId: p.cropId, amount });
    have[p.cropId] = (have[p.cropId] ?? 0) + amount;
    next[i] = null;
    if (cropFarm) {
      // Replant the same crop in the plot it came from.
      sowed.push({ plotIndex: i, cropId: p.cropId });
      next[i] = { cropId: p.cropId, plantedAt: now, readyAt: now + plotDurationSeconds(p.cropId) * 1000 };
    }
  }
  for (let i = 0; i < next.length; i++) {
    if (next[i]) continue;
    if (cropFarm) {
      if (!crop) continue;
      sowed.push({ plotIndex: i, cropId: crop });
      next[i] = { cropId: crop, plantedAt: now, readyAt: now + plotDurationSeconds(crop) * 1000 };
    } else {
      for (const rid of def.farm.recipes) {
        if (!canMakeRecipe(rid, have)) continue;
        for (const ing of foodIngredients(rid)) {
          have[ing.foodId] = (have[ing.foodId] ?? 0) - ing.count;
          used[ing.foodId] = (used[ing.foodId] ?? 0) + ing.count;
        }
        sowed.push({ plotIndex: i, cropId: rid });
        next[i] = { cropId: rid, plantedAt: now, readyAt: now + plotDurationSeconds(rid) * 1000 };
        break;
      }
    }
  }
  if (harvested.length === 0 && sowed.length === 0) return null;
  return { harvested, sowed, used };
}

/**
 * Creature uids that can work as Farmhands on this island right now:
 * they have the Farmhand job, a home in a habitat on the island, and are not busy breeding.
 */
export function farmhandsOnIsland(
  island: IslandState,
  creatures: Record<string, OwnedCreature>,
  busy?: ReadonlySet<string>,
): string[] {
  const out: string[] = [];
  for (const b of island.buildings) {
    if (!BUILDINGS[b.defId]?.habitat) continue;
    const residents = Object.entries(island.assignments)
      .filter(([cuid, a]) => a.habitatUid === b.uid && !!creatures[cuid])
      .sort((a, b2) => a[1].slot - b2[1].slot);
    for (const [cuid] of residents) {
      if (out.includes(cuid)) continue;
      const c = creatures[cuid];
      if (c.job === 'farmhand' && !busy?.has(cuid)) out.push(cuid);
    }
  }
  return out;
}

// ------------------------------------------------------------------ evolution

export interface EvolutionCheck {
  req: EvolutionRequirement;
  ok: boolean;
  missing: string[];
  checks: { label: string; ok: boolean; have: string; need: string }[];
}

export function nextStageRequirement(def: CreatureDef, stageNumber: number): EvolutionRequirement | null {
  return def.stages.find((s) => s.stage === stageNumber) ?? null;
}

export function checkEvolution(
  c: OwnedCreature,
  habitatDef: BuildingDef | null,
  islandId: string,
  essence: Partial<Record<ElementId, number>>,
  fragments: number,
  coins: number,
): EvolutionCheck | null {
  const def = CREATURES[c.speciesId];
  const nextStage = Math.min(5, c.stage + 1);
  if (c.stage >= 5) return null;
  const req = nextStageRequirement(def, nextStage);
  if (!req) return null;
  const element = def.elements[0];
  const needEssence = req.essence ?? 0;
  const haveEssence = essence[element] ?? 0;
  const checks: EvolutionCheck['checks'] = [];
  checks.push({ label: 'Level', ok: c.level >= req.level, have: String(c.level), need: String(req.level) });
  if (needEssence > 0) checks.push({ label: `${element} essence`, ok: haveEssence >= needEssence, have: String(haveEssence), need: String(needEssence) });
  if (req.fragments) checks.push({ label: 'Musical fragments', ok: fragments >= req.fragments, have: String(fragments), need: String(req.fragments) });
  if (req.coins) checks.push({ label: 'Coins', ok: coins >= req.coins, have: String(coins), need: String(req.coins) });
  if (req.habitatElements && req.habitatElements.length) {
    const ok = !!habitatDef?.habitat && req.habitatElements.some((e) => habitatDef.habitat!.elements.includes(e));
    checks.push({ label: `Lives in habitat: ${req.habitatElements.join(' / ')}`, ok, have: ok ? 'Yes' : 'No', need: 'Yes' });
  }
  if (req.island) checks.push({ label: `On ${req.island}`, ok: islandId === req.island, have: islandId, need: req.island });
  const missing = checks.filter((ch) => !ch.ok).map((ch) => ch.label);
  return { req, ok: missing.length === 0, missing, checks };
}

// ------------------------------------------------------------------ placement

export interface PlacementCheck {
  ok: boolean;
  reason?: string;
}

export function validatePlacement(
  islandDef: IslandDef,
  island: IslandState,
  def: BuildingDef,
  gridX: number,
  gridY: number,
  rotation: number,
  ignoreUid?: string,
): PlacementCheck {
  if (!Number.isFinite(gridX) || !Number.isFinite(gridY)) return { ok: false, reason: 'Outside the island.' };
  const cells = footprintCells(gridX, gridY, def.w, def.h, rotation);
  for (const cell of cells) {
    if (cell.x < 0 || cell.y < 0 || cell.x >= GRID_SIZE || cell.y >= GRID_SIZE) return { ok: false, reason: 'Outside the island.' };
    if (!isCellUnlocked(islandDef, island.expansions, cell.x, cell.y)) return { ok: false, reason: 'That land is not unlocked yet.' };
  }
  const occupied = new Set<string>();
  for (const b of island.buildings) {
    if (b.uid === ignoreUid) continue;
    const bdef = BUILDINGS[b.defId];
    if (!bdef) continue;
    for (const c of footprintCells(b.gridX, b.gridY, bdef.w, bdef.h, b.rotation)) occupied.add(`${c.x},${c.y}`);
  }
  for (const cell of cells) if (occupied.has(`${cell.x},${cell.y}`)) return { ok: false, reason: 'Something is already here.' };
  if (def.maxCount) {
    const count = island.buildings.filter((b) => b.defId === def.id && b.uid !== ignoreUid).length;
    if (count >= def.maxCount) return { ok: false, reason: `You can build at most ${def.maxCount} of these per island.` };
  }
  // Island habitat families
  if (def.habitat) {
    const group = def.tags?.find((t) => t !== 'habitat');
    if (group && !islandDef.habitats.includes(group)) return { ok: false, reason: `Not suited to ${islandDef.name}.` };
  }
  return { ok: true };
}

/** Normalised footprint centre in world units (shared with the renderer). */
export function footprintWorldCenter(gridX: number, gridY: number, def: BuildingDef, rotation: number): { x: number; z: number; w: number; h: number } {
  const s = rotatedSize(def.w, def.h, rotation);
  return { x: (gridX + s.w / 2) * 2 - GRID_SIZE, z: (gridY + s.h / 2) * 2 - GRID_SIZE, w: s.w, h: s.h };
}

export function buildingById(island: IslandState, uid: string): PlacedBuilding | undefined {
  return island.buildings.find((b) => b.uid === uid);
}

export function upgradeCost(def: BuildingDef, currentLevel: number): number | null {
  if (!def.upgradeCost || currentLevel >= def.maxLevel) return null;
  return def.upgradeCost(currentLevel + 1);
}

export interface UpgradeBenefit {
  label: string;
  from: string;
  to: string;
}

function benefitNum(n: number): string {
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  return String(Math.abs(n) < 1 ? Math.round(n * 1000) / 1000 : Math.round(n * 100) / 100);
}

/** What the next upgrade of this building changes. Empty when it is at max level. */
export function upgradeBenefits(def: BuildingDef, level: number, siloBonus = 0): UpgradeBenefit[] {
  if (level >= def.maxLevel) return [];
  const next = level + 1;
  const out: UpgradeBenefit[] = [];
  if (def.habitat) {
    out.push({
      label: 'Coins from each resident',
      from: `+${Math.round(0.15 * (level - 1) * 100)}%`,
      to: `+${Math.round(0.15 * (next - 1) * 100)}%`,
    });
    const c0 = habitatCapacity(def, level);
    const c1 = habitatCapacity(def, next);
    if (c1 > c0) out.push({ label: 'Resident slots', from: String(c0), to: String(c1) });
  } else if (def.breedStructure) {
    const p0 = Math.round((1 - breedTimeMult(level)) * 100);
    const p1 = Math.round((1 - breedTimeMult(next)) * 100);
    out.push({ label: 'Breeding time', from: p0 > 0 ? `-${p0}%` : 'Normal', to: `-${p1}%` });
  } else if (def.category === 'nursery') {
    const p0 = Math.round((1 - hatchTimeMult(level)) * 100);
    const p1 = Math.round((1 - hatchTimeMult(next)) * 100);
    out.push({ label: 'Egg incubation time', from: p0 > 0 ? `-${p0}%` : 'Normal', to: `-${p1}%` });
  } else if (def.farm) {
    out.push({ label: 'Yield per plot', from: `×${farmPlotYield(def, level, siloBonus)}`, to: `×${farmPlotYield(def, next, siloBonus)}` });
  } else if (def.generator) {
    out.push({ label: 'Storage cap', from: benefitNum(generatorCapacity(def, level)), to: benefitNum(generatorCapacity(def, next)) });
    out.push({ label: 'Production per minute', from: benefitNum(generatorRatePerSec(def, level) * 60), to: benefitNum(generatorRatePerSec(def, next) * 60) });
  } else if (def.category === 'storage') {
    out.push({ label: 'Farm and kitchen yield', from: `+${level * 10}%`, to: `+${next * 10}%` });
  }
  return out;
}
