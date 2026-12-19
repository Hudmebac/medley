import { describe, it, expect } from 'vitest';
import { ALL_VOICES, HARMONY_INTERVALS, UNPITCHED_VOICES } from '../src/audio/patterns';
import { VOICE_STYLES, alternativeVoice, voiceChoicesFor, voiceStyle, voiceStyleName, isVoiceId, isPitchedVoice, effectiveVoice, creatureMusicWithVoice } from '../src/data/voices';
import { HARMONY_LABELS, HARMONY_MODES, HARMONY_SHORT, isHarmonyMode, isHarmonySetting, resolveHarmony } from '../src/data/harmony';
import { CREATURES, CREATURE_LIST } from '../src/data/creatures';

describe('voice styles (own sound for each character)', () => {
  it('lists every synth voice exactly once with a name, icon and family', () => {
    expect(VOICE_STYLES.length).toBe(ALL_VOICES.length);
    expect(new Set(VOICE_STYLES.map((v) => v.id)).size).toBe(ALL_VOICES.length);
    for (const id of ALL_VOICES) {
      const v = voiceStyle(id);
      expect(v, `missing style for ${id}`).toBeTruthy();
      expect(v!.name.length).toBeGreaterThan(2);
      expect(v!.icon.length).toBeGreaterThan(0);
      expect(v!.blurb.length).toBeGreaterThan(4);
      expect(voiceStyleName(id)).toBe(v!.name);
    }
    expect(isVoiceId('wind-flute')).toBe(true);
    expect(isVoiceId('not-a-voice')).toBe(false);
    expect(isVoiceId(undefined)).toBe(false);
  });

  it('every species can keep its original voice, listed first with no duplicates', () => {
    for (const def of CREATURE_LIST) {
      const choices = voiceChoicesFor(def.music);
      expect(choices.length, def.id).toBeGreaterThan(2);
      expect(choices[0].id, def.id).toBe(def.music.voice);
      expect(choices[1].id, def.id).toBe(def.music.altVoice);
      expect(choices.filter((c) => c.id === def.music.voice).length, def.id).toBe(1);
      expect(new Set(choices.map((c) => c.id)).size).toBe(choices.length);
    }
  });

  it('gives every species its own harmony and its own alternative voice', () => {
    const harmonies = new Set<string>();
    const alts = new Set<string>();
    for (const def of CREATURE_LIST) {
      const m = def.music;
      expect(isHarmonyMode(m.harmony), def.id).toBe(true);
      expect(HARMONY_INTERVALS[m.harmony], def.id).toBeGreaterThan(0);
      expect(isVoiceId(m.altVoice), def.id).toBe(true);
      expect(m.altVoice, def.id).not.toBe(m.voice);
      expect(voiceChoicesFor(m).map((c) => c.id), def.id).toContain(m.altVoice);
      expect(alternativeVoice(m)?.id, def.id).toBe(m.altVoice);
      harmonies.add(m.harmony);
      alts.add(m.altVoice);
    }
    expect(harmonies.size).toBe(HARMONY_MODES.length);
    expect(alts.size).toBeGreaterThan(15);
  });

  it('resolves the species harmony, a player choice, or off', () => {
    expect(resolveHarmony('fifth')).toBe('fifth');
    expect(resolveHarmony('fifth', undefined)).toBe('fifth');
    expect(resolveHarmony('fifth', 'ninth')).toBe('ninth');
    expect(resolveHarmony('fifth', 'off')).toBeNull();
    expect(isHarmonySetting('off')).toBe(true);
    expect(isHarmonySetting('third')).toBe(true);
    expect(isHarmonySetting('nope')).toBe(false);
    expect(isHarmonyMode('octave')).toBe(true);
    expect(isHarmonyMode('off')).toBe(false);
    expect(HARMONY_MODES.every((m) => HARMONY_LABELS[m].length > 2 && HARMONY_SHORT[m].length > 1)).toBe(true);
    expect(Object.keys(HARMONY_INTERVALS).sort()).toEqual([...HARMONY_MODES].sort());
    expect(HARMONY_INTERVALS.third).toBeLessThan(HARMONY_INTERVALS.fifth);
    expect(HARMONY_INTERVALS.fifth).toBeLessThan(HARMONY_INTERVALS.octave);
    expect(HARMONY_INTERVALS.octave).toBeLessThan(HARMONY_INTERVALS.ninth);
  });

  it('pitched roles never get unpitched voices; drums and percussion get matching sounds', () => {
    for (const def of CREATURE_LIST) {
      const choices = voiceChoicesFor(def.music);
      if (def.music.role === 'drums') {
        expect(['drums-hand', 'drums-tom', 'drums-kit', 'vox-beatbox']).toContain(def.music.voice);
        expect(choices.every((c) => ['drums-hand', 'drums-tom', 'drums-kit', 'vox-beatbox'].includes(c.id))).toBe(true);
      } else if (def.music.role === 'percussion') {
        expect(choices.every((c) => !UNPITCHED_VOICES.has(c.id) || ['perc-shaker', 'perc-woodblock', 'vox-beatbox'].includes(c.id))).toBe(true);
      } else {
        expect(choices.every((c) => !UNPITCHED_VOICES.has(c.id)), def.id).toBe(true);
        expect(choices.some((c) => c.id === 'wind-flute')).toBe(true);
      }
    }
  });

  it('knows which voices can sing a harmony (pitched) and which cannot (drums)', () => {
    for (const id of ALL_VOICES) expect(isPitchedVoice(id), id).toBe(!UNPITCHED_VOICES.has(id));
    expect(ALL_VOICES.filter((id) => isPitchedVoice(id)).length).toBeGreaterThan(20);
    expect(ALL_VOICES.filter((id) => !isPitchedVoice(id)).length).toBe(UNPITCHED_VOICES.size);
  });

  it('effectiveVoice uses the own sound when set and the species voice otherwise', () => {
    const base = { speciesId: 'pipmoss' };
    const speciesVoice = CREATURES.pipmoss.music.voice;
    expect(effectiveVoice(base)).toBe(speciesVoice);
    expect(effectiveVoice({ speciesId: 'pipmoss', voiceOverride: 'wind-flute' })).toBe('wind-flute');
  });

  it('creatureMusicWithVoice swaps only the voice and keeps role, register and seed', () => {
    const m = CREATURES.pipmoss.music;
    expect(creatureMusicWithVoice(m, undefined)).toBe(m);
    expect(creatureMusicWithVoice(m, m.voice)).toBe(m);
    const next = creatureMusicWithVoice(m, 'elec-bell');
    expect(next).not.toBe(m);
    expect(next.voice).toBe('elec-bell');
    expect(next.role).toBe(m.role);
    expect(next.register).toBe(m.register);
    expect(next.seed).toBe(m.seed);
    expect(next.density).toBe(m.density);
    expect(creatureMusicWithVoice(m, 'wind-flute').voice).toBe('wind-flute');
  });
});
