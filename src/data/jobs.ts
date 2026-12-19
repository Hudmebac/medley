import type { CreatureJobId } from '../core/types';

/** Bonus coins paid to the worker for each crop harvested by a Farmhand. */
export const FARMHAND_COINS_PER_CROP = 1;

export interface CreatureJobDef {
  id: CreatureJobId;
  name: string;
  icon: string;
  summary: string;
  description: string;
}

export const CREATURE_JOBS: CreatureJobDef[] = [
  {
    id: 'singer',
    name: 'Singer',
    icon: 'mic',
    summary: 'Sings with the island choir.',
    description: 'Sings with the island choir and earns habitat coins as usual. No extra island duty.',
  },
  {
    id: 'farmhand',
    name: 'Farmhand',
    icon: 'sprout',
    summary: 'Sows, harvests, replants and cooks. Does not sing.',
    description: `Tends every farm and kitchen on the island where this character lives: empty farm plots are sown, ready crops and meals are harvested, crops are replanted at once, and empty kitchen plots start meals when the basket has the ingredients. Every harvested crop or meal earns +${FARMHAND_COINS_PER_CROP} bonus coin. A Farmhand does not sing in the choir and does not count for the Chorus Bonus. Switch back to Singer to return to the choir.`,
  },
];

export const CREATURE_JOB_MAP: Record<CreatureJobId, CreatureJobDef> = {
  singer: CREATURE_JOBS[0],
  farmhand: CREATURE_JOBS[1],
};

export function isCreatureJobId(value: unknown): value is CreatureJobId {
  return value === 'singer' || value === 'farmhand';
}

/** The current job of a creature. No stored job means Singer. */
export function creatureJobId(c: { job?: unknown } | null | undefined): CreatureJobId {
  return c?.job === 'farmhand' ? 'farmhand' : 'singer';
}

/** True when the creature sings in the island choir. Only Singers sing: a Farmhand is quiet, with or without a farm to tend. */
export function singsInChoir(c: { job?: unknown } | null | undefined): boolean {
  return !!c && creatureJobId(c) === 'singer';
}

export function jobDef(id: CreatureJobId): CreatureJobDef {
  return CREATURE_JOB_MAP[id] ?? CREATURE_JOB_MAP.singer;
}
