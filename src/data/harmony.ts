// Harmony modes: the extra note a creature sings above its own line.
// Every species has its own default harmony (see CreatureMusicSpec.harmony).
import type { HarmonyMode, HarmonySetting } from '../core/types';

export const HARMONY_MODES: HarmonyMode[] = ['third', 'fourth', 'fifth', 'sixth', 'seventh', 'octave', 'ninth'];

export const HARMONY_LABELS: Record<HarmonyMode, string> = {
  third: '3rd above',
  fourth: '4th above',
  fifth: '5th above',
  sixth: '6th above',
  seventh: '7th above',
  octave: 'Octave',
  ninth: '9th above',
};

export const HARMONY_SHORT: Record<HarmonyMode, string> = {
  third: '3rd',
  fourth: '4th',
  fifth: '5th',
  sixth: '6th',
  seventh: '7th',
  octave: 'Octave',
  ninth: '9th',
};

export function isHarmonyMode(v: unknown): v is HarmonyMode {
  return typeof v === 'string' && (HARMONY_MODES as string[]).includes(v);
}

export function isHarmonySetting(v: unknown): v is HarmonySetting {
  return v === 'off' || isHarmonyMode(v);
}

/** The harmony a character actually sings: its own setting, or the species' own harmony. */
export function resolveHarmony(speciesHarmony: HarmonyMode, setting?: HarmonySetting): HarmonyMode | null {
  if (setting === 'off') return null;
  return setting ?? speciesHarmony;
}
