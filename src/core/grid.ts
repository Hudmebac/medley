import { GRID_SIZE } from './constants';
import type { IslandDef } from './types';

export interface Cell {
  x: number;
  y: number;
}

/** Sort cells from the centre of a region outwards. */
function byCentre(cells: Cell[], cx: number, cy: number): Cell[] {
  return cells.sort((a, b) => {
    const da = (a.x - cx) ** 2 + (a.y - cy) ** 2;
    const db = (b.x - cx) ** 2 + (b.y - cy) ** 2;
    if (da !== db) return da - db;
    if (a.y !== b.y) return a.y - b.y;
    return a.x - b.x;
  });
}

/**
 * All grid cells grouped by unlock step. Deterministic; shared by logic and renderer.
 * The 14x14 grid starts with a central 8x8 square (64 cells). Each of the four
 * expansions opens a 7x7 corner plot minus its inner 4x4 overlap (33 cells),
 * which gives a 3-cell-wide L shape that fits several 3x3 and 2x2 buildings.
 */
let cachedOrder: Cell[] | null = null;
export function cellOrder(): Cell[] {
  if (cachedOrder) return cachedOrder;
  const half = GRID_SIZE / 2; // 7
  const startLo = half - 4; // 3
  const startHi = half + 3; // 10
  const inStart = (x: number, y: number) => x >= startLo && x <= startHi && y >= startLo && y <= startHi;
  const order: Cell[] = [];

  const start: Cell[] = [];
  for (let y = startLo; y <= startHi; y++) for (let x = startLo; x <= startHi; x++) start.push({ x, y });
  order.push(...byCentre(start, (GRID_SIZE - 1) / 2, (GRID_SIZE - 1) / 2));

  const quadrants = [
    { x0: 0, y0: 0, x1: half - 1, y1: half - 1 },
    { x0: half, y0: 0, x1: GRID_SIZE - 1, y1: half - 1 },
    { x0: 0, y0: half, x1: half - 1, y1: GRID_SIZE - 1 },
    { x0: half, y0: half, x1: GRID_SIZE - 1, y1: GRID_SIZE - 1 },
  ];
  for (const q of quadrants) {
    const cells: Cell[] = [];
    for (let y = q.y0; y <= q.y1; y++) {
      for (let x = q.x0; x <= q.x1; x++) if (!inStart(x, y)) cells.push({ x, y });
    }
    order.push(...byCentre(cells, (q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2));
  }
  cachedOrder = order;
  return order;
}

export function totalUnlockedCells(island: IslandDef, expansions: number): number {
  let n = island.land.initialCells;
  for (let i = 0; i < expansions && i < island.land.expansions.length; i++) n += island.land.expansions[i].cells;
  return Math.min(n, GRID_SIZE * GRID_SIZE);
}

export function isCellUnlocked(island: IslandDef, expansions: number, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return false;
  const n = totalUnlockedCells(island, expansions);
  const order = cellOrder();
  for (let i = 0; i < n; i++) if (order[i].x === x && order[i].y === y) return true;
  return false;
}

export function unlockedCells(island: IslandDef, expansions: number): Cell[] {
  return cellOrder().slice(0, totalUnlockedCells(island, expansions));
}

/** Cells that the next expansion would unlock (empty when fully expanded). */
export function nextExpansionCells(island: IslandDef, expansions: number): Cell[] {
  if (expansions >= island.land.expansions.length) return [];
  const before = totalUnlockedCells(island, expansions);
  const after = totalUnlockedCells(island, expansions + 1);
  return cellOrder().slice(before, after);
}

export function footprintCells(gridX: number, gridY: number, w: number, h: number, rotation: number): Cell[] {
  const rw = rotation % 2 === 0 ? w : h;
  const rh = rotation % 2 === 0 ? h : w;
  const out: Cell[] = [];
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) out.push({ x: gridX + x, y: gridY + y });
  return out;
}

export function rotatedSize(w: number, h: number, rotation: number): { w: number; h: number } {
  return rotation % 2 === 0 ? { w, h } : { w: h, h: w };
}
