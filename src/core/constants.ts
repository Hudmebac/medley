export const SAVE_KEY = 'helios-medley-save-v1';
export const BACKUP_KEY = 'helios-medley-backup';
export const SETTINGS_KEY = 'helios-medley-settings';
export const SAVE_VERSION = 4;

/** Island build grid: GRID_SIZE x GRID_SIZE cells. */
export const GRID_SIZE = 14;
/** World units per grid cell. Shared by gameplay collision and the renderer. */
export const GRID_CELL = 2;

/** Tick rates. */
export const TICK_MS = 250;
export const AUTOSAVE_MS = 15000;

/** Offline progression is capped at 8 hours so returning players get a boost, not a broken economy. */
export const OFFLINE_CAP_SECONDS = 8 * 3600;
/** Happiness drains 1 point per 12 minutes; hunger drains 1 point per 8 minutes. */
export const HAPPINESS_DECAY_PER_SEC = 1 / (12 * 60);
export const HUNGER_DECAY_PER_SEC = 1 / (8 * 60);

export const STAGE_SCALE = [0.72, 0.86, 1.0, 1.12, 1.24, 1.36];
export const STAGE_COIN_MULT = [0.5, 0.75, 1.0, 1.3, 1.65, 2.1];
export const STAGE_XP_MULT = [0.8, 0.9, 1.0, 1.15, 1.3, 1.5];

export const MAX_PARTY_SIZE = 12;
