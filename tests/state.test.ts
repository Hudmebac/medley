import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cloneState, decodeSave, encodeSave, loadPlayerState, migrateSave, newPlayerState, savePlayerState, wipeSave,
} from '../src/game/state';
import { SAVE_KEY } from '../src/core/constants';
import { CREATURES } from '../src/data/creatures';
import { BUILDINGS } from '../src/data/buildings';
import { ISLANDS } from '../src/data/islands';
import { footprintCells, isCellUnlocked } from '../src/core/grid';

function stubLocalStorage(): Map<string, string> {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  });
  return store;
}

afterEach(() => vi.unstubAllGlobals());

describe('new player state', () => {
  it('starts on Verdant Valley with a grove, a farm and two starter creatures', () => {
    const s = newPlayerState(1000);
    expect(s.activeIsland).toBe('verdant');
    expect(s.playerLevel).toBe(1);
    expect(s.resources.coins).toBe(350);
    expect(s.resources.gems).toBe(20);
    expect(s.islands.verdant.buildings.map((b) => b.defId).sort()).toEqual(['farm_meadow', 'hab_grove']);
    expect(Object.keys(s.creatures).sort()).toEqual(['c_pipmoss_start', 'c_thumpot_start']);
    expect(Object.keys(s.discovered).sort()).toEqual(['pipmoss', 'thumpot']);
    expect(s.islands.verdant.assignments.c_pipmoss_start.habitatUid).toBe('b_hab_start');
    for (const c of Object.values(s.creatures)) expect(CREATURES[c.speciesId]).toBeTruthy();
    for (const b of s.islands.verdant.buildings) expect(BUILDINGS[b.defId]).toBeTruthy();
  });

  it('is JSON-serialisable with no undefined-only surprises', () => {
    const s = newPlayerState(1000);
    const copy = cloneState(s);
    expect(copy).toEqual(s);
    expect(copy).not.toBe(s);
  });
});

describe('save encoding', () => {
  it('round-trips a full save through export and import codes', () => {
    const s = newPlayerState(1000);
    s.resources.coins = 12345;
    s.creatures['c_extra'] = { uid: 'c_extra', speciesId: 'mosshorn', level: 4, xp: 12, stage: 1, happiness: 90, hunger: 50, lastFedAt: 1, bornAt: 1, lastCollect: 1 };
    s.songs.push({
      id: 'song1', name: 'Test Mix', islandId: 'verdant', styleId: 'breezy', createdAt: 1, theme: 'tribal', bpm: 104, root: 0, scale: 'major', likes: 0,
      arrangement: [{ speciesId: 'pipmoss', stage: 0, muted: false, volume: 0.8 }],
    });
    s.discovered.mosshorn = 5;
    const code = encodeSave(s);
    expect(typeof code).toBe('string');
    expect(code.length).toBeGreaterThan(100);
    const back = decodeSave(code);
    expect(back).not.toBeNull();
    expect(back!.resources.coins).toBe(12345);
    expect(back!.creatures['c_extra'].speciesId).toBe('mosshorn');
    expect(back!.songs.length).toBe(1);
    expect(back!.discovered.mosshorn).toBe(5);
    expect(back!.islands.verdant.buildings.length).toBe(2);
  });

  it('keeps sound lab settings, harmony and song harmony through save codes', () => {
    const s = newPlayerState(1000);
    s.islands.verdant.tempoOffset = 8;
    s.islands.verdant.pitchShift = -3;
    s.islands.verdant.swing = 0.2;
    s.creatures['c_pipmoss_start'].harmony = 'third';
    s.songs.push({
      id: 'song2', name: 'Harmony Mix', islandId: 'verdant', styleId: 'breezy', createdAt: 1, theme: 'tribal', bpm: 112, root: 60, scale: 'major', likes: 0,
      arrangement: [{ speciesId: 'pipmoss', stage: 0, muted: false, volume: 1, harmony: 'fifth' }],
    });
    const back = decodeSave(encodeSave(s));
    expect(back).not.toBeNull();
    expect(back!.islands.verdant.tempoOffset).toBe(8);
    expect(back!.islands.verdant.pitchShift).toBe(-3);
    expect(back!.islands.verdant.swing).toBe(0.2);
    expect(back!.creatures['c_pipmoss_start'].harmony).toBe('third');
    expect(back!.songs[0].arrangement[0].harmony).toBe('fifth');
  });

  it('rejects garbage and truncated codes safely', () => {
    expect(decodeSave('')).toBeNull();
    expect(decodeSave('not-a-valid-save-code!!!')).toBeNull();
    expect(decodeSave(encodeSave(newPlayerState(1)).slice(0, 25))).toBeNull();
  });

  it('survives unicode in names and songs', () => {
    const s = newPlayerState(1000);
    s.social.profileName = 'Conducteur 🎼 星';
    s.social.bio = 'Hélios — médley ✨';
    const back = decodeSave(encodeSave(s));
    expect(back!.social.profileName).toBe('Conducteur 🎼 星');
    expect(back!.social.bio).toBe('Hélios — médley ✨');
  });
});

describe('save migration', () => {
  it('fills in missing fields from older partial saves', () => {
    const base = newPlayerState(1000);
    const partial = { activeIsland: 'verdant', playerLevel: 7, playerXp: 10, resources: { coins: 999 }, creatures: base.creatures, discovered: base.discovered, islands: { verdant: base.islands.verdant } };
    const m = migrateSave(partial);
    expect(m).not.toBeNull();
    expect(m!.playerLevel).toBe(7);
    expect(m!.resources.coins).toBe(999);
    expect(m!.resources.gems).toBe(20); // default kept
    expect(m!.settings.musicVolume).toBeGreaterThan(0);
    expect(Object.keys(m!.islands).length).toBeGreaterThanOrEqual(10);
  });

  it('falls back to Verdant Valley and drops orphaned assignments', () => {
    const base = newPlayerState(1000);
    const broken = cloneState(base);
    broken.activeIsland = 'ember';
    broken.islands.ember.discovered = false;
    broken.islands.verdant.assignments['ghost_creature'] = { habitatUid: 'b_hab_start', slot: 1 };
    broken.islands.verdant.assignments['c_pipmoss_start'] = { habitatUid: 'missing_habitat', slot: 0 };
    const m = migrateSave(broken);
    expect(m!.activeIsland).toBe('verdant');
    expect(m!.islands.verdant.assignments['ghost_creature']).toBeUndefined();
    expect(m!.islands.verdant.assignments['c_pipmoss_start']).toBeUndefined();
  });

  it('shifts version 3 buildings onto the 14x14 grid and keeps them on unlocked land', () => {
    const base = newPlayerState(1000);
    const old = cloneState(base);
    old.version = 3;
    old.islands.verdant.buildings = [
      { ...old.islands.verdant.buildings[0], gridX: 5, gridY: 4 },
      { ...old.islands.verdant.buildings[1], gridX: 2, gridY: 5 },
    ];
    const m = migrateSave(old)!;
    expect(m.version).toBe(4);
    expect(m.islands.verdant.buildings.map((b) => [b.gridX, b.gridY])).toEqual([[6, 5], [3, 6]]);
    expect(m.islands.verdant.expansions).toBe(0);

    const edge = cloneState(old);
    edge.islands.verdant.buildings.push({ uid: 'b_old_edge', defId: 'deco_lantern', gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0 });
    const m2 = migrateSave(edge)!;
    expect(m2.islands.verdant.buildings.find((b) => b.uid === 'b_old_edge')).toMatchObject({ gridX: 1, gridY: 1 });
    expect(m2.islands.verdant.expansions).toBeGreaterThanOrEqual(1);
    for (const b of m2.islands.verdant.buildings) {
      const def = BUILDINGS[b.defId];
      for (const c of footprintCells(b.gridX, b.gridY, def.w, def.h, b.rotation)) {
        expect(isCellUnlocked(ISLANDS.verdant, m2.islands.verdant.expansions, c.x, c.y)).toBe(true);
      }
    }
  });

  it('returns null for non-objects', () => {
    expect(migrateSave(null)).toBeNull();
    expect(migrateSave(42)).toBeNull();
    expect(migrateSave('hello')).toBeNull();
  });
});

describe('browser storage round trip', () => {
  it('saves, loads, and wipes with a rolling backup', () => {
    const store = stubLocalStorage();
    const s = newPlayerState(1000);
    s.resources.coins = 777;
    expect(savePlayerState(s)).toBe(true);
    expect(store.has(SAVE_KEY)).toBe(true);
    const loaded = loadPlayerState();
    expect(loaded).not.toBeNull();
    expect(loaded!.resources.coins).toBe(777);
    wipeSave();
    expect(loadPlayerState()).toBeNull();
  });

  it('falls back to the backup when the main save is corrupt', () => {
    const store = stubLocalStorage();
    const s = newPlayerState(1000);
    s.resources.coins = 500;
    savePlayerState(s);
    s.resources.coins = 800;
    savePlayerState(s); // main = 800, backup = 500
    store.set(SAVE_KEY, '{broken json');
    const loaded = loadPlayerState();
    expect(loaded).not.toBeNull();
    expect(loaded!.resources.coins).toBe(500);
  });
});
