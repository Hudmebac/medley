// Voice styles: the 33 sounds a character can sing with. Each character keeps its own
// voice style, so one island can have many different sounds at the same time.
import type { CreatureMusicSpec, OwnedCreature, VoiceId } from '../core/types';
import { CREATURES } from './creatures';

export type VoiceFamily = 'vocal' | 'instrumental' | 'special';

export interface VoiceStyleDef {
  id: VoiceId;
  name: string;
  family: VoiceFamily;
  icon: string;
  blurb: string;
}

export const VOICE_FAMILY_LABEL: Record<VoiceFamily, string> = {
  vocal: 'Singers',
  instrumental: 'Instruments',
  special: 'Special sounds',
};

export const VOICE_STYLES: VoiceStyleDef[] = [
  // singers
  { id: 'vox-air', name: 'Air Voice', family: 'vocal', icon: 'mic', blurb: 'Soft, breathy singing voice.' },
  { id: 'vox-choir', name: 'Choir', family: 'vocal', icon: 'choir', blurb: 'A warm group of voices.' },
  { id: 'vox-harmony', name: 'Harmony', family: 'vocal', icon: 'harmony', blurb: 'Sings a third above itself.' },
  { id: 'vox-beatbox', name: 'Beatbox', family: 'vocal', icon: 'beatbox', blurb: 'Makes drum sounds with the mouth.' },
  { id: 'vox-whistle', name: 'Whistle', family: 'vocal', icon: 'whistle', blurb: 'Bright and clear whistle.' },
  { id: 'vox-deep', name: 'Deep Voice', family: 'vocal', icon: 'bassvoice', blurb: 'Low, warm bass voice.' },
  // instruments
  { id: 'perc-shaker', name: 'Shaker', family: 'instrumental', icon: 'shaker', blurb: 'Soft shaking rhythm.' },
  { id: 'perc-woodblock', name: 'Woodblock', family: 'instrumental', icon: 'woodblock', blurb: 'Dry, knocking rhythm.' },
  { id: 'perc-marimba', name: 'Marimba', family: 'instrumental', icon: 'marimba', blurb: 'Bouncy wooden melody.' },
  { id: 'drums-tom', name: 'Tom Drums', family: 'instrumental', icon: 'tom', blurb: 'Deep toms with a steady pulse.' },
  { id: 'drums-kit', name: 'Drum Kit', family: 'instrumental', icon: 'drumkit', blurb: 'Kick, snare and hi-hats.' },
  { id: 'drums-hand', name: 'Hand Drums', family: 'instrumental', icon: 'handdrum', blurb: 'Hand-played groove.' },
  { id: 'str-pluck', name: 'Plucked Strings', family: 'instrumental', icon: 'pluck', blurb: 'Short, bright plucks.' },
  { id: 'str-harp', name: 'Harp', family: 'instrumental', icon: 'harp', blurb: 'Gliding rolled notes.' },
  { id: 'str-bowed', name: 'Bowed Strings', family: 'instrumental', icon: 'cello', blurb: 'Long, singing strings.' },
  { id: 'brass-horn', name: 'Horn', family: 'instrumental', icon: 'horn', blurb: 'Rounded brass call.' },
  { id: 'brass-trumpet', name: 'Trumpet', family: 'instrumental', icon: 'trumpet', blurb: 'Bright brass lead.' },
  { id: 'wind-flute', name: 'Flute', family: 'instrumental', icon: 'flute', blurb: 'Airy, flowing melody.' },
  { id: 'wind-reed', name: 'Reed', family: 'instrumental', icon: 'reed', blurb: 'Reedy, jazzy tone.' },
  { id: 'synth-lead', name: 'Synth Lead', family: 'instrumental', icon: 'synthlead', blurb: 'Bold electronic lead.' },
  { id: 'synth-pad', name: 'Synth Pad', family: 'instrumental', icon: 'synthpad', blurb: 'Soft layers of sound.' },
  { id: 'synth-arp', name: 'Synth Arp', family: 'instrumental', icon: 'arp', blurb: 'Fast rolling notes.' },
  { id: 'elec-blip', name: 'Blips', family: 'instrumental', icon: 'blip', blurb: 'Small, playful beeps.' },
  { id: 'elec-bell', name: 'Electric Bells', family: 'instrumental', icon: 'bell', blurb: 'Clear ringing notes.' },
  { id: 'exp-noise', name: 'Noise', family: 'instrumental', icon: 'noise', blurb: 'Static and hiss.' },
  { id: 'exp-bubble', name: 'Bubbles', family: 'instrumental', icon: 'bubble', blurb: 'Popping, bubbling sounds.' },
  { id: 'exp-theremin', name: 'Theremin', family: 'instrumental', icon: 'theremin', blurb: 'Gliding sci-fi voice.' },
  // special
  { id: 'special-halo', name: 'Halo', family: 'special', icon: 'halo', blurb: 'Shimmering high tones.' },
  { id: 'special-gong', name: 'Gong', family: 'special', icon: 'gong', blurb: 'Slow, ringing strike.' },
  { id: 'special-chime', name: 'Chimes', family: 'special', icon: 'chime', blurb: 'Light, falling sparkles.' },
  { id: 'special-drone', name: 'Drone', family: 'special', icon: 'drone', blurb: 'Held, deep hum.' },
  { id: 'special-crystal', name: 'Crystal', family: 'special', icon: 'gem', blurb: 'Glassy, clear notes.' },
  { id: 'special-cosmic', name: 'Cosmic', family: 'special', icon: 'el-cosmic', blurb: 'Floating space tones.' },
];

const BY_ID = new Map<VoiceId, VoiceStyleDef>(VOICE_STYLES.map((v) => [v.id, v]));

export function voiceStyle(id: VoiceId): VoiceStyleDef | undefined {
  return BY_ID.get(id);
}

export function voiceStyleName(id: VoiceId): string {
  return BY_ID.get(id)?.name ?? id;
}

export function isVoiceId(v: unknown): v is VoiceId {
  return typeof v === 'string' && BY_ID.has(v as VoiceId);
}

/** Voices that make drums, not pitched notes. Must match UNPITCHED_VOICES in the audio layer. */
const UNPITCHED: ReadonlySet<VoiceId> = new Set<VoiceId>([
  'perc-shaker', 'perc-woodblock', 'drums-tom', 'drums-kit', 'drums-hand', 'vox-beatbox', 'exp-noise',
]);

/** True when a voice sings notes (so it can also sing a harmony). */
export function isPitchedVoice(id: VoiceId): boolean {
  return !UNPITCHED.has(id);
}

/** Drum voices that fit a drums-role character. */
const DRUM_VOICES: VoiceId[] = ['drums-hand', 'drums-tom', 'drums-kit', 'vox-beatbox'];
/** Percussion voices (shakers, woodblocks and pitched mallets) that fit a percussion-role character. */
const PERC_VOICES: VoiceId[] = ['perc-marimba', 'perc-shaker', 'perc-woodblock', 'vox-beatbox', 'elec-bell', 'special-chime', 'str-harp'];

/**
 * Voice styles that fit a species. Pitched roles can use any pitched voice.
 * Drums and percussion roles get their own drum and mallet voices. The species'
 * original voice comes first, then its own alternative voice.
 */
export function voiceChoicesFor(music: CreatureMusicSpec): VoiceStyleDef[] {
  let ids: VoiceId[];
  if (music.role === 'drums') ids = DRUM_VOICES;
  else if (music.role === 'percussion') ids = PERC_VOICES;
  else ids = VOICE_STYLES.filter((v) => !UNPITCHED.has(v.id)).map((v) => v.id);
  const list = ids.map((id) => BY_ID.get(id)).filter((v): v is VoiceStyleDef => !!v);
  const rank = (id: VoiceId): number => (id === music.voice ? 0 : id === music.altVoice ? 1 : 2);
  return list.sort((a, b) => rank(a.id) - rank(b.id));
}

/** The species' own alternative voice style. */
export function alternativeVoice(music: CreatureMusicSpec): VoiceStyleDef | undefined {
  return BY_ID.get(music.altVoice);
}

/** The voice a creature sings with: its own choice, or the species voice. */
export function effectiveVoice(c: Pick<OwnedCreature, 'speciesId' | 'voiceOverride'>): VoiceId {
  const own = CREATURES[c.speciesId]?.music.voice ?? 'vox-air';
  return c.voiceOverride ?? own;
}

/** Same melody rules and role, different sound. */
export function creatureMusicWithVoice(music: CreatureMusicSpec, voice?: VoiceId | null): CreatureMusicSpec {
  return voice && voice !== music.voice ? { ...music, voice } : music;
}
