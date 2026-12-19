// Pure space helpers for creatures on the island: building footprints, push-out and stage spots.
// No Three.js objects here so the logic is unit-testable.
import { GRID_CELL } from '../core/constants';

export interface Footprint {
  uid: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Distance kept between a creature centre and a building wall (world units). */
export const CREATURE_PAD = 0.5;

/** Top of the Moonlit Stage platform, in world units. */
export const STAGE_PLATFORM_Y = 0.46;

/** World distance over which a walking creature climbs onto the stage platform. */
export const STAGE_RAMP = 1.0;

/** Stage slot offsets in the stage's own space (x right, z to the front steps). */
export const STAGE_SLOTS: [number, number][] = [
  [0, 0.85],
  [-1.45, -0.25],
  [1.45, -0.25],
  [0, -1.45],
];

/** World rectangle of a building footprint, from its grid block centre and rotated size (in cells). */
export function footprintRect(uid: string, cx: number, cz: number, rw: number, rh: number): Footprint {
  const hw = (rw * GRID_CELL) / 2;
  const hd = (rh * GRID_CELL) / 2;
  return { uid, minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd };
}

/** True when the point (x, z) is inside any footprint grown by `pad`. */
export function isBlocked(colliders: Footprint[], x: number, z: number, pad = CREATURE_PAD): boolean {
  for (const c of colliders) {
    if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
  }
  return false;
}

/** Move a point out of every footprint (grown by `pad`) to the nearest free spot (axis exits, then corners, then far exits). */
export function pushOut(colliders: Footprint[], x: number, z: number, pad = CREATURE_PAD): { x: number; z: number; moved: boolean } {
  if (!isBlocked(colliders, x, z, pad)) return { x, z, moved: false };
  let bx = x;
  let bz = z;
  let bd = Infinity;
  const consider = (cx: number, cz: number) => {
    if (isBlocked(colliders, cx, cz, pad)) return;
    const dx = cx - x;
    const dz = cz - z;
    const d = dx * dx + dz * dz;
    if (d < bd) { bd = d; bx = cx; bz = cz; }
  };
  let allMinX = Infinity;
  let allMaxX = -Infinity;
  let allMinZ = Infinity;
  let allMaxZ = -Infinity;
  for (const c of colliders) {
    const minX = c.minX - pad;
    const maxX = c.maxX + pad;
    const minZ = c.minZ - pad;
    const maxZ = c.maxZ + pad;
    allMinX = Math.min(allMinX, minX);
    allMaxX = Math.max(allMaxX, maxX);
    allMinZ = Math.min(allMinZ, minZ);
    allMaxZ = Math.max(allMaxZ, maxZ);
    // axis exits and corners of this footprint
    consider(minX, z); consider(maxX, z); consider(x, minZ); consider(x, maxZ);
    consider(minX, minZ); consider(minX, maxZ); consider(maxX, minZ); consider(maxX, maxZ);
  }
  // far exits outside every footprint (always free)
  consider(allMinX, z); consider(allMaxX, z); consider(x, allMinZ); consider(x, allMaxZ);
  return { x: bx, z: bz, moved: true };
}

/** World spot (and facing) for one band member on a stage. `rotation` is the building rotation (0-3). */
export function stageSpot(cx: number, cz: number, rotation: number, slot: number): { x: number; z: number; y: number; facing: number } {
  const th = -rotation * Math.PI * 0.5;
  const [lx, lz] = STAGE_SLOTS[((slot % STAGE_SLOTS.length) + STAGE_SLOTS.length) % STAGE_SLOTS.length];
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  return {
    x: cx + lx * cos + lz * sin,
    z: cz - lx * sin + lz * cos,
    y: STAGE_PLATFORM_Y,
    facing: th,
  };
}

/** Free spot on the ground in front of the stage steps, where band members start to climb up. */
export function stageApproach(cx: number, cz: number, rotation: number, halfDepth: number): { x: number; z: number } {
  const th = -rotation * Math.PI * 0.5;
  const frontX = Math.sin(th);
  const frontZ = Math.cos(th);
  const r = halfDepth + CREATURE_PAD + 0.35;
  return { x: cx + frontX * r, z: cz + frontZ * r };
}

/** Ground spot in front of a stage where a jam guest stands and dances (slot 0 = front row centre). */
export function jamSpot(cx: number, cz: number, rotation: number, halfDepth: number, slot: number): { x: number; z: number; facing: number } {
  const th = -rotation * Math.PI * 0.5;
  const perRow = 6;
  const s = Math.max(0, Math.floor(slot));
  const row = Math.floor(s / perRow);
  const col = s % perRow;
  const across = (col / (perRow - 1)) * 2 - 1;
  const lx = across * (halfDepth * 0.85 + row * 0.5);
  const lz = halfDepth + CREATURE_PAD + 0.85 + row * 1.0 - Math.abs(across) * 0.35;
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  const x = cx + lx * cos + lz * sin;
  const z = cz - lx * sin + lz * cos;
  return { x, z, facing: Math.atan2(cx - x, cz - z) };
}

/** True when the point is inside the (not padded) rectangle. */
export function insideRect(fp: Footprint, x: number, z: number): boolean {
  return x > fp.minX && x < fp.maxX && z > fp.minZ && z < fp.maxZ;
}

export interface WalkPoint {
  x: number;
  z: number;
}

/** True when the open segment from a to b crosses the open interior of a rectangle. */
function segmentHitsRect(ax: number, az: number, bx: number, bz: number, r: Footprint): boolean {
  let tmin = 0;
  let tmax = 1;
  const dx = bx - ax;
  const dz = bz - az;
  const axis = (p: number, d: number, min: number, max: number): boolean => {
    const eps = 1e-6;
    if (Math.abs(d) < 1e-9) return p > min + eps && p < max - eps;
    let t1 = (min - p) / d;
    let t2 = (max - p) / d;
    if (t1 > t2) {
      const t = t1;
      t1 = t2;
      t2 = t;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    return tmax - tmin > eps;
  };
  if (!axis(ax, dx, r.minX, r.maxX)) return false;
  if (!axis(az, dz, r.minZ, r.maxZ)) return false;
  return tmax > 0 && tmin < 1 && tmax - tmin > 1e-6;
}

/** Shortest walk path around building footprints. Returns waypoints after `from`, ending at `to`. */
export function findWalkPath(
  colliders: Footprint[],
  from: WalkPoint,
  to: WalkPoint,
  pad = CREATURE_PAD,
  ignoreUid?: string,
): WalkPoint[] {
  const rects: Footprint[] = [];
  for (const c of colliders) {
    if (ignoreUid && c.uid === ignoreUid) continue;
    rects.push({ uid: c.uid, minX: c.minX - pad, maxX: c.maxX + pad, minZ: c.minZ - pad, maxZ: c.maxZ + pad });
  }
  const clear = (a: WalkPoint, b: WalkPoint): boolean => {
    for (const r of rects) if (segmentHitsRect(a.x, a.z, b.x, b.z, r)) return false;
    return true;
  };
  if (clear(from, to)) return [{ x: to.x, z: to.z }];

  const nodes: WalkPoint[] = [{ x: from.x, z: from.z }, { x: to.x, z: to.z }];
  const eps = 1e-4;
  for (const r of rects) {
    for (const [x, z] of [[r.minX, r.minZ], [r.minX, r.maxZ], [r.maxX, r.minZ], [r.maxX, r.maxZ]]) {
      if (!rects.some((o) => x > o.minX + eps && x < o.maxX - eps && z > o.minZ + eps && z < o.maxZ - eps)) {
        nodes.push({ x, z });
      }
    }
  }
  // Dijkstra over the visibility graph of footprint corners.
  const n = nodes.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  dist[0] = 0;
  for (let step = 0; step < n; step++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!done[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u < 0) break;
    if (u === 1) break;
    done[u] = true;
    for (let v = 0; v < n; v++) {
      if (done[v] || v === u) continue;
      const w = Math.hypot(nodes[v].x - nodes[u].x, nodes[v].z - nodes[u].z);
      if (dist[u] + w >= dist[v]) continue;
      if (!clear(nodes[u], nodes[v])) continue;
      dist[v] = dist[u] + w;
      prev[v] = u;
    }
  }
  if (!Number.isFinite(dist[1])) return [{ x: to.x, z: to.z }];
  const out: WalkPoint[] = [];
  for (let cur = 1; cur !== 0 && cur >= 0; cur = prev[cur]) out.push(nodes[cur]);
  out.reverse();
  return out;
}
