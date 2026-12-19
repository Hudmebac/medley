import type {
  IslandId, IslandState, PlayerState, SettingsState, OwnedCreature, PlacedBuilding,
} from '../core/types';
import { BACKUP_KEY, SAVE_KEY, SAVE_VERSION } from '../core/constants';
import { ISLANDS, ISLAND_IDS } from '../data/islands';
import { BUILDINGS } from '../data/buildings';
import { footprintCells, isCellUnlocked } from '../core/grid';
import { dayKey, uid } from '../core/rng';

export function defaultSettings(): SettingsState {
  return {
    masterVolume: 0.8, musicVolume: 0.8, sfxVolume: 0.8,
    reducedMotion: false, highContrast: false, largeText: false, showParticles: true,
    lowQuality: false, cameraShake: true, quality: 'auto', hints: true,
  };
}

export function emptyIslandState(id: IslandId): IslandState {
  return {
    id, discovered: false, buildings: [], assignments: {}, expansions: 0,
    styleId: '', questsDone: [],
  };
}

function starterCreature(speciesId: string, uidVal: string, now: number): OwnedCreature {
  return {
    uid: uidVal, speciesId, level: 1, xp: 0, stage: 0, happiness: 85, hunger: 85,
    lastFedAt: now, bornAt: now, favorite: true, lastCollect: now,
  };
}

/** A brand new player save. Starting island: Verdant Valley with a grove, a berry patch and two starters. */
export function newPlayerState(now: number = Date.now()): PlayerState {
  const islands = {} as Record<IslandId, IslandState>;
  for (const id of ISLAND_IDS) islands[id] = emptyIslandState(id);

  const habitat: PlacedBuilding = {
    uid: 'b_hab_start', defId: 'hab_grove', gridX: 6, gridY: 5, rotation: 0, level: 1, builtAt: now,
  };
  const farm: PlacedBuilding = {
    uid: 'b_farm_start', defId: 'farm_meadow', gridX: 3, gridY: 6, rotation: 0, level: 1, builtAt: now,
    farm: { plots: [null, null, null] },
  };
  islands.verdant.discovered = true;
  islands.verdant.styleId = 'breezy';
  islands.verdant.buildings = [habitat, farm];
  islands.verdant.assignments = { c_pipmoss_start: { habitatUid: 'b_hab_start', slot: 0 } };

  const creatures: Record<string, OwnedCreature> = {
    c_pipmoss_start: starterCreature('pipmoss', 'c_pipmoss_start', now),
    c_thumpot_start: starterCreature('thumpot', 'c_thumpot_start', now),
  };

  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeenAt: now,
    playerLevel: 1,
    playerXp: 58,
    resources: { coins: 350, gems: 20, stars: 0, essence: {}, fragments: 0, eventCurrency: {} },
    discovered: { pipmoss: 1, thumpot: 1 },
    creatures,
    foods: { sunberry: 6, honeydrop: 2 },
    unlockedBuildings: [],
    islands,
    activeIsland: 'verdant',
    quests: { progress: {}, claimed: {} },
    daily: { dayKey: dayKey(now), progress: {}, claimed: {} },
    weekly: { weekKey: '', progress: {}, claimed: {} },
    achievements: {},
    stats: {
      totalHatches: 0, totalBreeds: 0, totalFeeds: 0, totalCoinsCollected: 0, totalBuildingsPlaced: 0,
      totalEvolutions: 0, totalLevelUps: 0, totalSongsSaved: 0, totalVisits: 0, totalPlaySeconds: 0,
      totalMusicBars: 0, totalDiscoveries: 2, totalGemsCollected: 0, themesPlayed: {},
    },
    songs: [],
    settings: defaultSettings(),
    social: {
      profileName: 'New Composer', avatarId: 0, bio: 'Writing my first island song!',
      allowVisits: true, showOnLeaderboard: true, giftedToday: {}, receivedGifts: [], ratings: {}, visits: [],
    },
    tutorial: { step: 0, done: false, skipped: false },
    event: { claimed: {}, points: {}, owned: [] },
    flags: {},
    loginStreak: { day: 0, count: 0 },
  };
}

/** Fill in any fields missing from an older save. Keeps the original object where possible. */
export function migrateSave(raw: unknown): PlayerState | null {
  if (!raw || typeof raw !== 'object') return null;
  try {
    const fresh = newPlayerState();
    const data = raw as Partial<PlayerState>;
    // Version 4 moved from a 12x12 grid to a 14x14 grid: old grid positions shift by +1 on both axes.
    const oldGrid = typeof data.version === 'number' && data.version < 4;
    const out: PlayerState = {
      ...fresh,
      ...data,
      version: SAVE_VERSION,
      resources: { ...fresh.resources, ...(data.resources ?? {}) },
      stats: { ...fresh.stats, ...(data.stats ?? {}) },
      settings: { ...fresh.settings, ...(data.settings ?? {}) },
      social: { ...fresh.social, ...(data.social ?? {}) },
      tutorial: { ...fresh.tutorial, ...(data.tutorial ?? {}) },
      event: { ...fresh.event, ...(data.event ?? {}) },
      quests: { progress: {}, claimed: {}, ...(data.quests ?? {}) },
      daily: { ...fresh.daily, ...(data.daily ?? {}) },
      weekly: { weekKey: '', progress: {}, claimed: {}, ...(data.weekly ?? {}) },
      islands: { ...fresh.islands, ...(data.islands ?? {}) } as Record<IslandId, IslandState>,
      creatures: { ...(data.creatures ?? {}) },
      discovered: { ...(data.discovered ?? {}) },
      foods: { ...fresh.foods, ...(data.foods ?? {}) },
      songs: data.songs ?? [],
      achievements: data.achievements ?? {},
      flags: data.flags ?? {},
      unlockedBuildings: data.unlockedBuildings ?? [],
      loginStreak: data.loginStreak ?? fresh.loginStreak,
    };
    if (!out.islands[out.activeIsland]?.discovered) out.activeIsland = 'verdant';
    for (const id of ISLAND_IDS) {
      const isl = out.islands[id];
      if (!isl) { out.islands[id] = emptyIslandState(id); continue; }
      const merged: IslandState = {
        ...emptyIslandState(id), ...isl,
        buildings: (isl.buildings ?? []).map((b) => (oldGrid ? { ...b, gridX: b.gridX + 1, gridY: b.gridY + 1 } : b)),
        assignments: isl.assignments ?? {},
      };
      if (oldGrid) {
        // Keep every saved building on unlocked land after the grid change.
        const def = ISLANDS[id];
        const locked = (b: PlacedBuilding) => {
          const bd = BUILDINGS[b.defId];
          return !!bd && footprintCells(b.gridX, b.gridY, bd.w, bd.h, b.rotation)
            .some((c) => !isCellUnlocked(def, merged.expansions, c.x, c.y));
        };
        while (merged.expansions < def.land.expansions.length && merged.buildings.some(locked)) merged.expansions++;
      }
      out.islands[id] = merged;
    }
    // Drop assignments for creatures or habitats that no longer exist
    for (const id of ISLAND_IDS) {
      const isl = out.islands[id];
      for (const [cuid, a] of Object.entries(isl.assignments)) {
        if (!out.creatures[cuid] || !isl.buildings.some((b) => b.uid === a.habitatUid)) delete isl.assignments[cuid];
      }
    }
    // Normalise jobs: only 'farmhand' is stored; unknown values are removed.
    for (const c of Object.values(out.creatures)) {
      if (c.job !== 'farmhand') delete c.job;
    }
    // Drop stage band entries for creatures that no longer exist or appear twice
    for (const id of ISLAND_IDS) {
      const isl = out.islands[id];
      for (const b of isl.buildings) {
        if (!Array.isArray(b.band)) continue;
        const seen = new Set<string>();
        b.band = b.band.filter((u) => {
          if (seen.has(u) || !out.creatures[u]) return false;
          seen.add(u);
          return true;
        });
        if (b.band.length === 0) delete b.band;
      }
    }
    return out;
  } catch {
    return null;
  }
}

export function loadPlayerState(): PlayerState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = migrateSave(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch (e) {
    console.warn('[Helios] Primary save could not be read, trying backup.', e);
  }
  try {
    const backup = localStorage.getItem(BACKUP_KEY);
    if (backup) return migrateSave(JSON.parse(backup));
  } catch (e) {
    console.warn('[Helios] Backup save could not be read.', e);
  }
  return null;
}

/** Write the save. Keeps the previous save as a rolling backup. Returns true on success. */
export function savePlayerState(state: PlayerState): boolean {
  try {
    const previous = localStorage.getItem(SAVE_KEY);
    const json = JSON.stringify(state);
    if (previous && previous !== json) localStorage.setItem(BACKUP_KEY, previous);
    localStorage.setItem(SAVE_KEY, json);
    return true;
  } catch (e) {
    console.error('[Helios] Save failed.', e);
    return false;
  }
}

export function encodeSave(state: PlayerState): string {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function decodeSave(code: string): PlayerState | null {
  try {
    const bin = atob(code.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return migrateSave(JSON.parse(json));
  } catch {
    return null;
  }
}

export function wipeSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch { /* ignore */ }
}

/** Copy a save for export without runtime-only noise. */
export function cloneState(state: PlayerState): PlayerState {
  return JSON.parse(JSON.stringify(state)) as PlayerState;
}

export function newUid(prefix: string): string {
  return uid(prefix);
}
