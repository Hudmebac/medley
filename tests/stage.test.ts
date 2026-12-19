import { describe, expect, it } from 'vitest';
import * as R from '../src/game/rules';
import { BUILDINGS } from '../src/data/buildings';
import { migrateSave, newPlayerState } from '../src/game/state';
import { blockCenter } from '../src/render/util';
import {
  CREATURE_PAD, findWalkPath, footprintRect, insideRect, isBlocked, pushOut, stageApproach, stageSpot, STAGE_PLATFORM_Y, STAGE_SLOTS,
} from '../src/render/collision';
import type { PlacedBuilding } from '../src/core/types';

describe('stage band', () => {
  it('the Moonlit Stage holds a band of 3 and other buildings are not stages', () => {
    expect(R.bandSlots(BUILDINGS.deco_stage)).toBe(3);
    expect(R.bandSlots(BUILDINGS.hab_grove)).toBe(0);
    expect(R.bandSlots(null)).toBe(0);
  });

  it('bandMembers keeps slot order, drops missing and duplicate creatures and caps at the slots', () => {
    const s = newPlayerState(0);
    const ids = Object.keys(s.creatures);
    const b: PlacedBuilding = {
      uid: 'b_stage', defId: 'deco_stage', gridX: 0, gridY: 0, rotation: 0, level: 1, builtAt: 0,
      band: ['ghost', ids[0], ids[0], ...ids.slice(1), ...ids],
    };
    const members = R.bandMembers(b, s.creatures);
    expect(members).toEqual(ids.slice(0, 3));
  });

  it('a habitat building has no band', () => {
    const s = newPlayerState(0);
    const b = s.islands.verdant.buildings.find((x) => x.defId === 'hab_grove')!;
    expect(R.bandMembers({ ...b, band: Object.keys(s.creatures) }, s.creatures)).toEqual([]);
  });

  it('save migration drops band entries for missing or duplicate creatures', () => {
    const s = newPlayerState(0);
    // c_thumpot_start is in the collection (no home) and can still perform.
    s.islands.verdant.buildings.push({ uid: 'b_stage', defId: 'deco_stage', gridX: 4, gridY: 4, rotation: 0, level: 1, builtAt: 0, band: ['ghost', 'c_thumpot_start', 'c_thumpot_start'] });
    const clean = migrateSave(JSON.parse(JSON.stringify(s)))!;
    expect(clean.islands.verdant.buildings.find((b) => b.uid === 'b_stage')!.band).toEqual(['c_thumpot_start']);
    s.islands.verdant.buildings.find((b) => b.uid === 'b_stage')!.band = ['ghost'];
    const empty = migrateSave(JSON.parse(JSON.stringify(s)))!;
    expect(empty.islands.verdant.buildings.find((b) => b.uid === 'b_stage')!.band).toBeUndefined();
  });
});

describe('stage spots', () => {
  it('the front place stands on the platform and faces the front', () => {
    const sp = stageSpot(4, -2, 0, 0);
    expect(sp.x).toBeCloseTo(4, 5);
    expect(sp.z).toBeCloseTo(-2 + STAGE_SLOTS[0][1], 5);
    expect(sp.y).toBe(STAGE_PLATFORM_Y);
    expect(sp.facing).toBeCloseTo(0, 5);
  });

  it('all band places stay inside the 3x3 stage footprint at every rotation', () => {
    const c = blockCenter(2, 3, 3, 3);
    const fp = footprintRect('stage', c.x, c.z, 3, 3);
    for (let rot = 0; rot < 4; rot++) {
      for (let i = 0; i < 3; i++) {
        const sp = stageSpot(c.x, c.z, rot, i);
        expect(sp.x).toBeGreaterThan(fp.minX);
        expect(sp.x).toBeLessThan(fp.maxX);
        expect(sp.z).toBeGreaterThan(fp.minZ);
        expect(sp.z).toBeLessThan(fp.maxZ);
        expect(sp.facing).toBeCloseTo(-rot * Math.PI * 0.5, 5);
      }
    }
  });

  it('rotation follows the building model (rotation 1 turns the front toward -x)', () => {
    const sp = stageSpot(0, 0, 1, 0);
    expect(sp.x).toBeCloseTo(-STAGE_SLOTS[0][1], 5);
    expect(sp.z).toBeCloseTo(0, 5);
    expect(sp.facing).toBeCloseTo(-Math.PI * 0.5, 5);
  });

  it('the approach spot waits in front of the steps, outside the padded footprint, at every rotation', () => {
    const c = blockCenter(2, 3, 3, 3);
    const fp = footprintRect('stage', c.x, c.z, 3, 3);
    for (let rot = 0; rot < 4; rot++) {
      const sp = stageSpot(c.x, c.z, rot, 0);
      const ap = stageApproach(c.x, c.z, rot, 3);
      const vx = Math.sin(sp.facing);
      const vz = Math.cos(sp.facing);
      expect((ap.x - c.x) * vx + (ap.z - c.z) * vz).toBeGreaterThan(3 + CREATURE_PAD);
      expect(isBlocked([fp], ap.x, ap.z)).toBe(false);
    }
  });
});

describe('walk paths', () => {
  it('a clear walk goes straight to the goal', () => {
    const path = findWalkPath([], { x: 0, z: 0 }, { x: 3, z: 4 });
    expect(path).toEqual([{ x: 3, z: 4 }]);
  });

  it('a walk around a building stays outside the padded footprint and ends at the goal', () => {
    const wall = footprintRect('wall', 0, 0, 2, 2); // -2..2
    const from = { x: 0, z: -5 };
    const to = { x: 0, z: 5 };
    const path = findWalkPath([wall], from, to);
    expect(path.length).toBeGreaterThan(1);
    expect(path[path.length - 1]).toEqual(to);
    let px = from.x;
    let pz = from.z;
    for (const p of path) {
      expect(isBlocked([wall], p.x, p.z)).toBe(false);
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const x = px + (p.x - px) * t;
        const z = pz + (p.z - pz) * t;
        expect(isBlocked([wall], x, z)).toBe(false);
      }
      px = p.x;
      pz = p.z;
    }
  });

  it('a walk past a building stops outside the building wall', () => {
    const wall = footprintRect('wall', 4, 0, 2, 2); // 2..6
    const path = findWalkPath([wall], { x: 0, z: 0 }, { x: 8, z: 0 });
    expect(path.length).toBeGreaterThan(1);
    for (const p of path) expect(insideRect(wall, p.x, p.z)).toBe(false);
  });

  it('a walk that starts on a wall edge steps clear and goes around the building', () => {
    const wall = footprintRect('wall', 0, 2, 2, 2); // -2..2, 0..4
    const pad = CREATURE_PAD + 0.06;
    const edge = { x: 2 + CREATURE_PAD, z: 4 + CREATURE_PAD }; // on the looser footprint edge, inside the walker margin
    const start = pushOut([wall], edge.x, edge.z, pad);
    expect(start.moved).toBe(true);
    expect(isBlocked([wall], start.x, start.z, pad)).toBe(false);
    const goal = { x: -5, z: 2.85 };
    const path = findWalkPath([wall], start, goal, pad);
    expect(path.length).toBeGreaterThan(1);
    expect(path[path.length - 1]).toEqual(goal);
    let px = start.x;
    let pz = start.z;
    for (const p of path) {
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        expect(insideRect(wall, px + (p.x - px) * t, pz + (p.z - pz) * t)).toBe(false);
      }
      px = p.x;
      pz = p.z;
    }
  });
});

describe('building footprints', () => {
  const fp = footprintRect('hab', 0, 0, 2, 2); // 2x2 cells = 4x4 world units

  it('a footprint matches the rotated block', () => {
    expect(fp).toEqual({ uid: 'hab', minX: -2, maxX: 2, minZ: -2, maxZ: 2 });
  });

  it('points inside the padded footprint are blocked, outside points are free', () => {
    expect(isBlocked([fp], 0, 0)).toBe(true);
    expect(isBlocked([fp], 2 + CREATURE_PAD - 0.01, 0)).toBe(true);
    expect(isBlocked([fp], 2 + CREATURE_PAD + 0.01, 0)).toBe(false);
    expect(isBlocked([fp], 0, -3)).toBe(false);
  });

  it('pushOut moves a creature to the nearest free side and leaves free creatures alone', () => {
    const inside = pushOut([fp], 1.9, 0.2);
    expect(inside.moved).toBe(true);
    expect(inside.x).toBeCloseTo(2 + CREATURE_PAD, 5);
    expect(inside.z).toBeCloseTo(0.2, 5);
    expect(isBlocked([fp], inside.x, inside.z)).toBe(false);
    const top = pushOut([fp], 0.1, -2.3);
    expect(top.z).toBeCloseTo(-2 - CREATURE_PAD, 5);
    expect(pushOut([fp], 5, 5)).toEqual({ x: 5, z: 5, moved: false });
  });

  it('pushOut fills no gap between two flush buildings', () => {
    const a = footprintRect('a', 0, 0, 2, 2); // x -2..2
    const b = footprintRect('b', 4, 0, 2, 2); // x 2..6
    for (const [x, z] of [[2, 0.2], [1.8, -1.2], [2.2, 1.4], [2, 0]]) {
      const p = pushOut([a, b], x, z);
      expect(p.moved).toBe(true);
      expect(isBlocked([a, b], p.x, p.z)).toBe(false);
    }
  });
});
