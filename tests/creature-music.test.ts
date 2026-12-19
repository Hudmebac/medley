import { describe, expect, it } from 'vitest';
import { CREATURES, CREATURE_LIST } from '../src/data/creatures';
import { HARMONY_LABELS, HARMONY_MODES, HARMONY_SHORT } from '../src/data/harmony';
import { voiceChoicesFor, voiceStyle } from '../src/data/voices';
import {
  creatureAltButtonHtml, creatureHarmonySelectHtml, creatureVoiceButtonHtml, creatureVoicePickerHtml,
} from '../src/ui/creature-music';

describe('per-character music controls (shared by Sounds and Character Details)', () => {
  it('draws a sound button, alternative button and grouped picker for every species', () => {
    for (const def of CREATURE_LIST) {
      const uid = `c_${def.id}`;
      const voiceId = def.music.voice;
      const base = { uid, name: def.name, def, voiceId, hasOverride: false, open: false };
      const btn = creatureVoiceButtonHtml(base);
      expect(btn, def.id).toContain(`data-act="voice-picker"`);
      expect(btn, def.id).toContain(`data-id="${uid}"`);
      expect(btn, def.id).toContain('aria-expanded="false"');
      expect(btn, def.id).toContain(voiceStyle(voiceId)!.name);
      expect(creatureVoicePickerHtml(base), def.id).toBe('');

      const alt = creatureAltButtonHtml({ uid, def, voiceId });
      expect(alt, def.id).toContain('data-act="set-creature-voice"');
      expect(alt, def.id).toContain(`data-arg="${def.music.altVoice}"`);
      expect(alt, def.id).toContain('aria-pressed="false"');
      if (voiceId === def.music.altVoice) expect(alt, def.id).toContain('aria-pressed="true"');

      const picker = creatureVoicePickerHtml({ ...base, open: true });
      expect(picker, def.id).toContain('class="voice-picker"');
      expect(picker, def.id).toContain('role="group"');
      expect(picker, def.id).toContain('aria-label="Sound for ');
      expect(picker, def.id).not.toContain('undefined');
      const choices = voiceChoicesFor(def.music);
      for (const v of choices) {
        expect(picker, `${def.id}:${v.id}`).toContain(`data-arg="${v.id}"`);
        expect(picker, `${def.id}:${v.id}`).toContain(`data-id="${uid}"`);
      }
      expect(picker, def.id).not.toContain('data-arg="default"');
      expect(picker, def.id).toContain('★');
      expect(picker, def.id).toContain('◆');
    }
  });

  it('shows the open state, the own-sound badge and the back-to-original chip', () => {
    const def = CREATURES.pipmoss;
    const uid = 'c_pipmoss';
    const voiceId = def.music.altVoice;
    const p = { uid, name: 'Pipmoss', def, voiceId, hasOverride: true, open: true };
    const btn = creatureVoiceButtonHtml(p);
    expect(btn).toContain('aria-expanded="true"');
    expect(btn).toContain('✎');
    expect(btn).toContain(voiceStyle(voiceId)!.name);
    const alt = creatureAltButtonHtml({ uid, def, voiceId });
    expect(alt).toContain('aria-pressed="true"');
    expect(alt).toContain('btn-mint');
    const picker = creatureVoicePickerHtml(p);
    expect(picker).toContain('data-arg="default"');
    expect(picker).toContain('Back to the original voice');
    expect(picker).toContain(voiceStyle(def.music.voice)!.name);
    const groups = [...picker.matchAll(/class="voice-group-label">([^<]+)</g)].map((m) => m[1]);
    expect(groups.length).toBeGreaterThan(0);
    expect(new Set(groups).size).toBe(groups.length);
  });

  it('draws the harmony picker with own harmony, all modes and off', () => {
    const def = CREATURES.pipmoss;
    const own = creatureHarmonySelectHtml('c_pipmoss', def);
    expect(own).toContain('data-select="harmony"');
    expect(own).toContain('data-id="c_pipmoss"');
    expect(own).toContain(`Own: ${HARMONY_SHORT[def.music.harmony]}`);
    for (const m of HARMONY_MODES) expect(own, m).toContain(`value="${m}"`);
    expect(own).toContain('value="off"');
    expect(own).toMatch(/<option value="" selected>/);

    const chosen = creatureHarmonySelectHtml('c_pipmoss', def, 'fifth');
    expect(chosen).toMatch(/<option value="fifth" selected>/);
    expect(chosen).toContain(HARMONY_LABELS.fifth);
    expect(chosen).not.toMatch(/<option value="" selected>/);

    const off = creatureHarmonySelectHtml('c_pipmoss', def, 'off');
    expect(off).toMatch(/<option value="off" selected>/);
  });
});
