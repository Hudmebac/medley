import { describe, expect, it } from 'vitest';
import {
  ALL_VOICES, SCALES, THEME_META, UNPITCHED_VOICES, VOICE_ROLE_HINT,
  applyTranspose, bucketEvents, degreeToMidi, generateAmbience, generateCreaturePattern,
  generateExtraBacking, generateThemePattern, isInScale, noteToFreq, snapToScale,
  swingOffsetSteps,
  type PatternLoop, type ScaleName,
} from '../src/audio/patterns';
import type { CreatureMusicSpec, EvolutionStage, MusicRole, MusicThemeId, VoiceId } from '../src/core/types';
import { CREATURE_LIST } from '../src/data/creatures';
import { ISLANDS, ISLAND_IDS } from '../src/data/islands';

const THEMES: MusicThemeId[] = [
  'tropical', 'orchestral', 'electronic', 'jazz', 'rock', 'ambient', 'tribal', 'futuristic', 'classical', 'experimental',
];
const ALL_SCALES = Object.keys(SCALES) as ScaleName[];

function sig(loop: PatternLoop): string {
  return loop.events.map((e) => `${e.step}:${e.midi}:${Math.round(e.dur * 100)}:${Math.round(e.vel * 100)}:${e.voice ?? ''}:${e.tag ?? ''}:${e.layer ?? 0}`).join('|');
}

function spec(over: Partial<CreatureMusicSpec> & { voice: VoiceId }): CreatureMusicSpec {
  return { role: (VOICE_ROLE_HINT[over.voice] ?? 'melody') as MusicRole, altVoice: 'wind-flute', harmony: 'third', register: 0, density: 0.6, seed: 77, ...over };
}

describe('music theory helpers', () => {
  it('converts MIDI to frequency', () => {
    expect(noteToFreq(69)).toBeCloseTo(440, 5);
    expect(noteToFreq(81)).toBeCloseTo(880, 5);
    expect(noteToFreq(60)).toBeCloseTo(261.6256, 3);
    expect(noteToFreq(57)).toBeCloseTo(220, 5);
  });

  it('maps scale degrees to MIDI notes with octave wrapping', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((d) => degreeToMidi(60, 'major', d))).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((d) => degreeToMidi(60, 'minor', d))).toEqual([60, 62, 63, 65, 67, 68, 70, 72]);
    expect(degreeToMidi(60, 'major', -1)).toBe(59);
    expect(degreeToMidi(60, 'pentatonic', 5)).toBe(72);
    expect(degreeToMidi(60, 'major', 0, 1)).toBe(72);
    expect(degreeToMidi(62, 'dorian', 2)).toBe(65);
  });

  it('keeps every degree of every scale inside the scale', () => {
    for (const scale of ALL_SCALES) {
      const s = SCALES[scale];
      expect(s[0]).toBe(0);
      for (let i = 1; i < s.length; i++) expect(s[i]).toBeGreaterThan(s[i - 1]);
      expect(s[s.length - 1]).toBeLessThan(12);
      for (let root = 48; root <= 72; root += 5) {
        for (let deg = -9; deg <= 20; deg++) {
          const m = degreeToMidi(root, scale, deg);
          expect(isInScale(m, root, scale)).toBe(true);
        }
      }
    }
  });

  it('snaps out-of-scale notes and transposes inside the scale', () => {
    expect(snapToScale(61, 60, 'major')).toBe(62);
    expect(snapToScale(66, 60, 'major')).toBe(67);
    expect(snapToScale(65, 60, 'major')).toBe(65);
    expect(applyTranspose(60, 60, 'major', 12)).toBe(72);
    expect(applyTranspose(60, 60, 'major', 1)).toBe(62);
    for (const scale of ALL_SCALES) {
      for (let semi = -12; semi <= 12; semi++) {
        const m = applyTranspose(degreeToMidi(60, scale, 3), 60, scale, semi);
        expect(isInScale(m, 60, scale)).toBe(true);
      }
    }
  });

  it('keeps harmony notes (3rd, 5th, octave) above the note and inside the scale', () => {
    for (const id of ISLAND_IDS) {
      const m = ISLANDS[id].music;
      for (const midi of [m.root + 12, m.root + 19, m.root + 24]) {
        for (const iv of [4, 7, 12]) {
          const h = snapToScale(midi + iv, m.root, m.scale);
          expect(h, `${id} ${midi}+${iv}`).toBeGreaterThan(midi);
          expect(h).toBeLessThanOrEqual(midi + iv + 11);
          expect(snapToScale(h, m.root, m.scale)).toBe(h);
        }
      }
    }
  });

  it('buckets events by step without losing any', () => {
    const loop = generateCreaturePattern(spec({ voice: 'vox-whistle', role: 'melody', seed: 11 }), { root: 60, scale: 'major' }, 3);
    const buckets = bucketEvents(loop);
    let total = 0;
    for (const [step, evs] of buckets) {
      expect(step).toBeGreaterThanOrEqual(0);
      expect(step).toBeLessThan(loop.steps);
      for (const e of evs) expect(Math.round(e.step) % loop.steps).toBe(step);
      total += evs.length;
    }
    expect(total).toBe(loop.events.length);
  });

  it('reports swing offsets only for offbeat 8ths', () => {
    expect(swingOffsetSteps(2, 0)).toBe(0);
    expect(swingOffsetSteps(2, 0.34)).toBeGreaterThan(0);
    expect(swingOffsetSteps(0, 0.34)).toBe(0);
    expect(swingOffsetSteps(4, 0.34)).toBe(0);
    expect(swingOffsetSteps(18, 0.34)).toBeGreaterThan(0);
  });
});

describe('creature pattern generation', () => {
  it('is deterministic for the same seed and differs between seeds', () => {
    const a: CreatureMusicSpec = spec({ voice: 'vox-air', role: 'vocals', seed: 110 });
    const b: CreatureMusicSpec = { ...a, seed: 111 };
    const ctx = { root: 60, scale: 'major' as ScaleName };
    expect(sig(generateCreaturePattern(a, ctx, 0))).toBe(sig(generateCreaturePattern(a, ctx, 0)));
    expect(sig(generateCreaturePattern(a, ctx, 2))).toBe(sig(generateCreaturePattern(a, ctx, 2)));
    expect(sig(generateCreaturePattern(a, ctx, 0))).not.toBe(sig(generateCreaturePattern(b, ctx, 0)));
    const d1 = spec({ voice: 'drums-hand', role: 'drums', seed: 5 });
    const d2 = spec({ voice: 'drums-hand', role: 'drums', seed: 6 });
    expect(sig(generateCreaturePattern(d1, ctx, 0))).not.toBe(sig(generateCreaturePattern(d2, ctx, 0)));
  });

  it('produces at least one valid event for every voice', () => {
    const ctx = { root: 60, scale: 'minor' as ScaleName };
    for (const voice of ALL_VOICES) {
      for (const seed of [1, 42, 777]) {
        const m = spec({ voice, density: 0.9, seed });
        const loop = generateCreaturePattern(m, ctx, 0);
        expect(loop.events.length, `${voice} seed ${seed}`).toBeGreaterThan(0);
        expect(loop.steps % 16).toBe(0);
        for (const e of loop.events) {
          expect(e.step).toBeGreaterThanOrEqual(0);
          expect(e.step).toBeLessThan(loop.steps);
          expect(e.dur).toBeGreaterThan(0);
          expect(e.vel).toBeGreaterThan(0);
          expect(e.vel).toBeLessThanOrEqual(1.05);
          expect(Number.isFinite(e.midi)).toBe(true);
          if (!UNPITCHED_VOICES.has(e.voice ?? voice)) expect(isInScale(e.midi, ctx.root, ctx.scale)).toBe(true);
        }
      }
    }
  });

  it('increases onset count with density', () => {
    const ctx = { root: 60, scale: 'major' as ScaleName };
    const cases: { voice: VoiceId; role: MusicRole }[] = [
      { voice: 'vox-whistle', role: 'melody' },
      { voice: 'str-harp', role: 'strings' },
      { voice: 'perc-marimba', role: 'percussion' },
      { voice: 'drums-kit', role: 'drums' },
      { voice: 'drums-hand', role: 'drums' },
      { voice: 'str-pluck', role: 'bass' },
      { voice: 'synth-arp', role: 'electronic' },
      { voice: 'perc-shaker', role: 'percussion' },
    ];
    for (const c of cases) {
      let lo = 0;
      let hi = 0;
      for (let seed = 1; seed <= 12; seed++) {
        lo += generateCreaturePattern(spec({ ...c, density: 0.25, seed }), ctx, 0).events.length;
        hi += generateCreaturePattern(spec({ ...c, density: 0.85, seed }), ctx, 0).events.length;
      }
      expect(hi, `${c.voice} density scaling`).toBeGreaterThan(lo * 1.15);
    }
  });

  it('adds evolution layers only from the right stage', () => {
    const ctx = { root: 60, scale: 'major' as ScaleName };
    const m = spec({ voice: 'vox-whistle', role: 'melody', seed: 101, density: 0.5 });
    const layers = (stage: EvolutionStage) => new Set(generateCreaturePattern(m, ctx, stage).events.map((e) => e.layer ?? 0));
    expect(layers(0).has(1)).toBe(false);
    expect(layers(0).has(2)).toBe(false);
    expect(layers(0).has(3)).toBe(false);
    expect(layers(3).has(1)).toBe(true);
    expect(layers(3).has(2)).toBe(false);
    expect(layers(4).has(2)).toBe(true);
    expect(layers(5).has(3)).toBe(true);
    const drum = spec({ voice: 'drums-hand', role: 'drums', seed: 102 });
    expect(generateCreaturePattern(drum, ctx, 5).events.some((e) => e.layer === 1 || e.layer === 3)).toBe(true);
  });

  it('shifts pitch by an octave when register or transpose changes by 12', () => {
    const ctx = { root: 60, scale: 'major' as ScaleName };
    const base = spec({ voice: 'vox-air', role: 'vocals', register: 0, seed: 110, density: 0.5 });
    const p0 = generateCreaturePattern(base, ctx, 0).events;
    const p1 = generateCreaturePattern({ ...base, register: 1 }, ctx, 0).events;
    const p12 = generateCreaturePattern({ ...base, transpose: 12 }, ctx, 0).events;
    expect(p1.length).toBe(p0.length);
    expect(p12.length).toBe(p0.length);
    p0.forEach((e, i) => {
      expect(p1[i].step).toBe(e.step);
      expect(p1[i].midi - e.midi).toBe(12);
      expect(p12[i].midi - e.midi).toBe(12);
    });
    const bass = spec({ voice: 'vox-deep', role: 'bass', register: -1, seed: 105, density: 0.5 });
    const b0 = generateCreaturePattern(bass, ctx, 0).events;
    const b1 = generateCreaturePattern({ ...bass, register: 0 }, ctx, 0).events;
    expect(b0.length).toBe(b1.length);
    b0.forEach((e, i) => expect(b1[i].midi - e.midi).toBe(12));
    // A semitone transpose still lands in scale.
    const t1 = generateCreaturePattern({ ...base, transpose: 1 }, ctx, 0).events;
    for (const e of t1) expect(isInScale(e.midi, ctx.root, ctx.scale)).toBe(true);
  });

  it('keeps every creature in scale on every island, at every stage', () => {
    for (const c of CREATURE_LIST) {
      for (const id of ISLAND_IDS) {
        const isl = ISLANDS[id];
        const ctx = { root: isl.music.root, scale: isl.music.scale };
        for (const stage of [0, 3, 5] as EvolutionStage[]) {
          const loop = generateCreaturePattern(c.music, ctx, stage);
          expect(loop.events.length, `${c.id} on ${id}`).toBeGreaterThan(0);
          for (const e of loop.events) {
            if (UNPITCHED_VOICES.has(e.voice ?? c.music.voice)) continue;
            if (!isInScale(e.midi, ctx.root, ctx.scale)) {
              throw new Error(`${c.id}@${id} stage ${stage}: midi ${e.midi} (${e.voice ?? c.music.voice}) not in ${ctx.scale} rooted at ${ctx.root}`);
            }
          }
        }
      }
    }
  });

  it('gives every creature a unique seed and a non-empty default pattern', () => {
    const seeds = new Set<number>();
    for (const c of CREATURE_LIST) {
      expect(seeds.has(c.music.seed), `duplicate seed ${c.music.seed} (${c.id})`).toBe(false);
      seeds.add(c.music.seed);
      const loop = generateCreaturePattern(c.music, { root: 60, scale: 'major' }, 0);
      expect(loop.events.length, c.id).toBeGreaterThan(0);
    }
  });
});

describe('theme backing band', () => {
  it('defines metadata for all 10 themes', () => {
    for (const theme of THEMES) {
      expect(THEME_META[theme]).toBeTruthy();
      expect(THEME_META[theme].label.length).toBeGreaterThan(1);
    }
  });

  it('generates a 4-bar loop with multiple parts and in-scale pitches for every theme', () => {
    const signatures = new Set<string>();
    for (const theme of THEMES) {
      for (const scale of ['major', 'minor'] as ScaleName[]) {
        const loop = generateThemePattern(theme, { root: 60, scale });
        expect(loop.steps, theme).toBe(64);
        expect(loop.events.length, theme).toBeGreaterThanOrEqual(16);
        const parts = new Set(loop.events.map((e) => e.part));
        expect(parts.size, `${theme} parts`).toBeGreaterThanOrEqual(2);
        for (const e of loop.events) {
          expect(e.voice, `${theme} voice`).toBeTruthy();
          expect(e.step).toBeGreaterThanOrEqual(0);
          expect(e.step).toBeLessThan(64);
          expect(e.dur).toBeGreaterThan(0);
          expect(e.vel).toBeGreaterThan(0);
          if (e.voice && !UNPITCHED_VOICES.has(e.voice)) {
            expect(isInScale(e.midi, 60, scale), `${theme}/${scale} midi ${e.midi} voice ${e.voice}`).toBe(true);
          }
        }
        if (scale === 'major') signatures.add(sig(loop));
      }
    }
    // Each theme must have a recognisably different arrangement.
    expect(signatures.size).toBe(THEMES.length);
  });

  it('has the expected signature instruments per theme', () => {
    const has = (theme: MusicThemeId, pred: (v: string | undefined, tag?: string) => boolean) =>
      generateThemePattern(theme, { root: 60, scale: 'major' }).events.some((e) => pred(e.voice, e.tag));
    expect(has('ambient', (v) => (v ?? '').startsWith('drums'))).toBe(false);
    expect(has('electronic', (v, tag) => v === 'drums-kit' && tag === 'kick')).toBe(true);
    expect(has('jazz', (v, tag) => v === 'drums-kit' && tag === 'ride')).toBe(true);
    expect(has('rock', (v, tag) => v === 'drums-kit' && tag === 'snare')).toBe(true);
    expect(has('tropical', (v) => v === 'perc-marimba')).toBe(true);
    expect(has('orchestral', (v) => v === 'brass-horn')).toBe(true);
    expect(has('tribal', (v) => v === 'drums-hand')).toBe(true);
    expect(has('futuristic', (v) => v === 'synth-arp')).toBe(true);
    expect(has('classical', (v) => v === 'str-pluck')).toBe(true);
    expect(has('experimental', (v) => v === 'exp-theremin')).toBe(true);
    expect(THEME_META.jazz.swing).toBeGreaterThan(0.2);
  });

  it('produces ambience and extra backing layers for every building name', () => {
    for (const theme of THEMES) {
      for (const scale of ALL_SCALES) {
        const amb = generateAmbience(theme, { root: 60, scale });
        expect(amb.steps).toBe(64);
        expect(amb.events.length).toBeGreaterThan(0);
        for (const e of amb.events) {
          expect(e.voice).toBeTruthy();
          if (e.voice && !UNPITCHED_VOICES.has(e.voice)) expect(isInScale(e.midi, 60, scale)).toBe(true);
        }
      }
    }
    const names = ['Bell Carillon', 'Celestial Organ', 'Resonance Amp', 'Thunder Drums', 'Bloom Strings', 'Helios Spire', 'Mystery Box'];
    const sigs = new Set<string>();
    for (const n of names) {
      for (const scale of ALL_SCALES) {
        const loop = generateExtraBacking(n, { root: 60, scale });
        expect(loop.steps).toBe(16);
        expect(loop.events.length, n).toBeGreaterThan(0);
        for (const e of loop.events) {
          expect(e.voice).toBeTruthy();
          if (e.voice && !UNPITCHED_VOICES.has(e.voice)) expect(isInScale(e.midi, 60, scale)).toBe(true);
        }
      }
      sigs.add(sig(generateExtraBacking(n, { root: 60, scale: 'major' })));
    }
    expect(sigs.size).toBeGreaterThanOrEqual(5);
  });
});
