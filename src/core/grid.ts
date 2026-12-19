import { GRID_SIZE } from './constants';
import type { IslandDef } from './types';

export interface Cell {
  x: number;
  y: number;
}

/** All grid cells ordered from the centre outwards. Deterministic; shared by logic and renderer. */
let cachedOrder: Cell[] | null = null;
export function cellOrder(): Cell[] {
  if (cachedOrder) return cachedOrder;
  const cells: Cell[] = [];
  const c = (GRID_SIZE - 1) / 2;
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) cells.push({ x, y });
  }
  cells.sort((a, b) => {
    const da = (a.x - c) ** 2 + (a.y - c) ** 2;
    const db = (b.x - c) ** 2 + (b.y - c) ** 2;
    if (da !== db) return da - db;
    if (a.y !== b.y) return a.y - b.y;
    return a.x - b.x;
  });
  cachedOrder = cells;
  return cells;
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
