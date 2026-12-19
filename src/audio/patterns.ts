// Helios: Medley - pure music pattern generator (no Web Audio, no DOM).
// Everything here is deterministic and unit-testable in Node.
import type {
  CreatureMusicSpec, EvolutionStage, HarmonyMode, IslandMusicContext, MusicRole, MusicThemeId, VoiceId,
} from '../core/types';
import { clamp, hashString, mulberry32 } from '../core/rng';

export type ScaleName = IslandMusicContext['scale'];

export const SCALES: Record<ScaleName, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  pentatonic: [0, 2, 4, 7, 9],
  blues: [0, 3, 5, 6, 7, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

export const ALL_VOICES: VoiceId[] = [
  'vox-air', 'vox-choir', 'vox-harmony', 'vox-beatbox', 'vox-whistle', 'vox-deep',
  'perc-shaker', 'perc-woodblock', 'perc-marimba', 'drums-tom', 'drums-kit', 'drums-hand',
  'str-pluck', 'str-harp', 'str-bowed', 'brass-horn', 'brass-trumpet', 'wind-flute', 'wind-reed',
  'synth-lead', 'synth-pad', 'synth-arp', 'elec-blip', 'elec-bell', 'exp-noise', 'exp-bubble', 'exp-theremin',
  'special-halo', 'special-gong', 'special-chime', 'special-drone', 'special-crystal', 'special-cosmic',
];

/** Semitones above the main note for each harmony mode. The engine snaps the result to the island scale. */
export const HARMONY_INTERVALS: Record<HarmonyMode, number> = {
  third: 4, fourth: 5, fifth: 7, sixth: 9, seventh: 10, octave: 12, ninth: 14,
};

/** Voices that do not carry a tonal pitch. */
export const UNPITCHED_VOICES: ReadonlySet<VoiceId> = new Set<VoiceId>([
  'perc-shaker', 'perc-woodblock', 'drums-tom', 'drums-kit', 'drums-hand', 'vox-beatbox', 'exp-noise',
]);

export const VOICE_ROLE_HINT: Partial<Record<VoiceId, MusicRole>> = {
  'vox-beatbox': 'percussion',
  'perc-shaker': 'percussion', 'perc-woodblock': 'percussion', 'perc-marimba': 'percussion',
  'drums-tom': 'drums', 'drums-kit': 'drums', 'drums-hand': 'drums',
  'str-pluck': 'strings', 'str-harp': 'strings', 'str-bowed': 'strings',
  'synth-arp': 'electronic', 'elec-blip': 'electronic', 'elec-bell': 'electronic',
  'exp-noise': 'percussion', 'exp-bubble': 'electronic', 'exp-theremin': 'melody',
  'special-chime': 'ambient', 'special-drone': 'ambient', 'special-cosmic': 'ambient',
  'special-gong': 'special', 'special-halo': 'special', 'special-crystal': 'special',
};

export interface NoteEvent {
  /** Step within the loop, 0..steps-1 (16th-note grid, 16 steps per bar). */
  step: number;
  /** MIDI pitch. Ignored by unpitched voices (tags select the drum sound). */
  midi: number;
  /** Length in 16th steps (fractional allowed). */
  dur: number;
  /** Velocity 0..1. */
  vel: number;
  /** Voice override (sparkle layers, backing instruments). */
  voice?: VoiceId;
  /** Sub-sound selector, e.g. 'kick' | 'snare' | 'hat' | 'low' | 'slap'. */
  tag?: string;
  /** Role of the part within a backing arrangement. */
  part?: 'drums' | 'perc' | 'bass' | 'chords' | 'arp' | 'lead' | 'pad' | 'drone' | 'accent';
  /** 0 = main voice, 1 = counter-line (stage 3), 2 = sparkle (stage 4), 3 = doubling/chords (stage 5). */
  layer?: number;
}

export interface PatternLoop {
  steps: number;
  events: NoteEvent[];
}

// ---------------------------------------------------------------------------
// Music theory helpers
// ---------------------------------------------------------------------------

export function noteToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Scale degree -> MIDI note. Negative degrees and degrees >= scale length wrap octaves. */
export function degreeToMidi(root: number, scale: ScaleName, degree: number, octave = 0): number {
  const s = SCALES[scale] ?? SCALES.major;
  const len = s.length;
  const oct = Math.floor(degree / len) + octave;
  const idx = ((degree % len) + len) % len;
  return root + oct * 12 + s[idx];
}

export function isInScale(midi: number, root: number, scale: ScaleName): boolean {
  const s = SCALES[scale] ?? SCALES.major;
  const pc = (((midi - root) % 12) + 12) % 12;
  return s.includes(pc);
}

/** Snap a MIDI note to the nearest note of the scale (ties prefer upward). */
export function snapToScale(midi: number, root: number, scale: ScaleName): number {
  if (isInScale(midi, root, scale)) return midi;
  for (let d = 1; d <= 6; d++) {
    if (isInScale(midi + d, root, scale)) return midi + d;
    if (isInScale(midi - d, root, scale)) return midi - d;
  }
  return midi;
}

/** Transpose by semitones, staying in scale. */
export function applyTranspose(midi: number, root: number, scale: ScaleName, semitones: number): number {
  if (!semitones) return snapToScale(midi, root, scale);
  return snapToScale(midi + semitones, root, scale);
}

/** Number of scale degrees in one octave for the given scale. */
export function scaleLen(scale: ScaleName): number {
  return (SCALES[scale] ?? SCALES.major).length;
}

// ---------------------------------------------------------------------------
// Deterministic creature pattern generation
// ---------------------------------------------------------------------------

const ROLE_OCTAVE: Record<MusicRole, number> = {
  bass: 0, drums: 0, percussion: 1, vocals: 0, melody: 0, harmony: -1, strings: 0, electronic: 1, ambient: 0, special: -1,
};

interface PitchCtx {
  root: number;
  scale: ScaleName;
}

function makePitch(music: CreatureMusicSpec, pc: PitchCtx): (degree: number) => number {
  const oct = music.register + (ROLE_OCTAVE[music.role] ?? 0);
  return (degree: number) => {
    const raw = degreeToMidi(pc.root, pc.scale, degree, oct) + (music.transpose ?? 0);
    return snapToScale(raw, pc.root, pc.scale);
  };
}

/** Weighted sampling of `count` distinct slot indices by strength. Deterministic for a given rng. */
function pickSlots(rng: () => number, slots: number[], strength: (s: number) => number, count: number): number[] {
  const scored = slots.map((s) => ({ s, k: -Math.log(Math.max(1e-6, rng())) / Math.max(0.05, strength(s)) }));
  scored.sort((a, b) => a.k - b.k);
  return scored.slice(0, Math.min(count, scored.length)).map((o) => o.s).sort((a, b) => a - b);
}

const melStrength = (s: number): number => {
  const b = s % 16;
  if (b === 0) return 1;
  if (b === 8) return 0.9;
  if (b === 4 || b === 12) return 0.68;
  if (b % 4 === 2) return 0.5;
  return 0.32;
};

function genDrums(music: CreatureMusicSpec, d: number, rng: () => number, root: number): PatternLoop {
  const v = music.voice;
  const tables: Partial<Record<VoiceId, number[]>> = {
    'drums-hand': [1, 0.1, 0.35, 0.15, 0.9, 0.1, 0.4, 0.15, 1, 0.1, 0.35, 0.15, 0.85, 0.2, 0.5, 0.25],
    'drums-tom': [1, 0.05, 0.1, 0.5, 0.15, 0.1, 0.5, 0.1, 0.95, 0.05, 0.2, 0.5, 0.15, 0.2, 0.55, 0.2],
    'drums-kit': [1, 0.1, 0.25, 0.1, 1, 0.1, 0.3, 0.15, 1, 0.1, 0.25, 0.1, 0.95, 0.15, 0.35, 0.2],
    'vox-beatbox': [1, 0.05, 0.3, 0.2, 0.9, 0.05, 0.35, 0.2, 1, 0.05, 0.3, 0.2, 0.85, 0.15, 0.45, 0.3],
  };
  const acc = tables[v] ?? [1, 0.05, 0.2, 0.1, 0.75, 0.05, 0.3, 0.12, 0.95, 0.05, 0.2, 0.1, 0.75, 0.1, 0.35, 0.15];
  const events: NoteEvent[] = [];
  for (let step = 0; step < 16; step++) {
    const a = acc[step];
    let p = clamp(d * (0.25 + 1.9 * a), 0, 0.97);
    if (a >= 0.85) p = Math.max(p, 0.9);
    if (step === 0) p = 1;
    if (rng() >= p) continue;
    let tag: string | undefined;
    if (v === 'drums-kit') tag = step === 0 || step === 8 ? 'kick' : step === 4 || step === 12 ? 'snare' : 'hat';
    else if (v === 'drums-hand') tag = step % 4 === 0 ? 'low' : step === 6 || step === 10 || step === 14 ? 'slap' : 'high';
    else if (v === 'drums-tom') tag = step % 8 < 4 ? 'low' : 'mid';
    else if (v === 'vox-beatbox') tag = step % 4 === 0 ? 'boots' : step === 4 || step === 12 ? 'pf' : 'ts';
    events.push({ step, midi: root, dur: 0.5, vel: clamp(0.5 + 0.45 * a, 0.3, 1) * (0.9 + 0.1 * rng()), tag });
  }
  if (events.length === 0) events.push({ step: 0, midi: root, dur: 0.5, vel: 0.7 });
  return { steps: 16, events };
}

function genPercussion(music: CreatureMusicSpec, d: number, rng: () => number, pc: PitchCtx, pitch: (deg: number) => number): PatternLoop {
  const events: NoteEvent[] = [];
  if (music.voice === 'perc-shaker') {
    for (let step = 0; step < 16; step++) {
      const a = step % 4 === 2 ? 1 : step % 2 === 0 ? 0.62 : 0.22;
      const p = clamp(d * (0.32 + 1.55 * a), 0, 0.95);
      if (step === 2 || rng() < p) events.push({ step, midi: pc.root, dur: 0.4, vel: clamp(0.3 + 0.4 * a, 0.25, 0.9) * (0.9 + 0.1 * rng()), tag: a >= 0.9 ? 'accent' : 'shaker' });
    }
    if (events.length === 0) events.push({ step: 2, midi: pc.root, dur: 0.4, vel: 0.4, tag: 'shaker' });
    return { steps: 16, events };
  }
  if (music.voice === 'perc-woodblock') {
    const acc = [1, 0.05, 0.4, 0.1, 0.7, 0.1, 0.45, 0.25, 0.95, 0.05, 0.35, 0.1, 0.65, 0.15, 0.55, 0.3];
    const degs = [0, 2, 1, 3, 0, 2, 4, 2];
    let k = 0;
    for (let step = 0; step < 16; step++) {
      const a = acc[step];
      let p = clamp(d * (0.25 + 1.75 * a), 0, 0.96);
      if (a >= 0.9) p = Math.max(p, 0.85);
      if (step === 0) p = 1;
      if (rng() >= p) continue;
      events.push({ step, midi: pitch(degs[k % degs.length]), dur: 0.4, vel: clamp(0.45 + 0.4 * a, 0.3, 1), tag: 'wood' });
      k++;
    }
    return { steps: 16, events };
  }
  // Pitched mallet percussion (marimba etc.): bouncy ostinato.
  const acc = [1, 0.1, 0.5, 0.2, 0.85, 0.1, 0.55, 0.25, 0.95, 0.1, 0.5, 0.2, 0.8, 0.15, 0.6, 0.3];
  const pool = [0, 2, 4, 2, 5, 4, 3, 2, 1, 4, 2, 5];
  const motif: number[] = [];
  for (let i = 0; i < 8; i++) motif.push(pool[Math.floor(rng() * pool.length)]);
  motif[0] = 0;
  let k = 0;
  for (let step = 0; step < 16; step++) {
    const a = acc[step];
    let p = clamp(d * (0.3 + 1.65 * a), 0, 0.96);
    if (a >= 0.85) p = Math.max(p, 0.88);
    if (step === 0 || step === 8) p = 1;
    if (rng() >= p) continue;
    events.push({ step, midi: pitch(motif[k % motif.length]), dur: 0.9, vel: clamp(0.45 + 0.4 * a, 0.3, 1) * (0.92 + 0.08 * rng()) });
    k++;
  }
  return { steps: 16, events };
}

function genBass(music: CreatureMusicSpec, d: number, rng: () => number, pitch: (deg: number) => number, pc: PitchCtx): PatternLoop {
  const len = scaleLen(pc.scale);
  const byStep = new Map<number, { deg: number; vel: number }>();
  byStep.set(0, { deg: 0, vel: 0.88 });
  byStep.set(8, { deg: d > 0.5 && rng() < 0.5 ? 4 : 0, vel: 0.8 });
  const extras: [number, number, number][] = [
    [4, 4, 0.8], [3, 0, 0.3], [6, 2, 0.5], [10, 4, 0.7], [11, len, 0.3], [12, 0, 0.6], [14, 2, 0.45], [15, len, 0.25], [7, 2, 0.3],
  ];
  for (const [step, deg, prob] of extras) {
    if (rng() < clamp(d * prob * 1.5, 0, 0.95)) byStep.set(step, { deg: deg % (len + 1), vel: 0.62 + 0.1 * rng() });
  }
  const steps = [...byStep.keys()].sort((a, b) => a - b);
  const events: NoteEvent[] = steps.map((step, i) => {
    const next = i + 1 < steps.length ? steps[i + 1] : steps[0] + 16;
    const info = byStep.get(step)!;
    return { step, midi: pitch(info.deg), dur: clamp(next - step, 1, 4) * 0.92, vel: info.vel };
  });
  return { steps: 16, events };
}

function genElectronic(music: CreatureMusicSpec, d: number, rng: () => number, pitch: (deg: number) => number, pc: PitchCtx): PatternLoop {
  const len = scaleLen(pc.scale);
  const motifPool = [0, 4, 2, 4, 1, 4, 3, 4, 0, 4, 2, 5, 1, 4, 3, 2];
  const events: NoteEvent[] = [];
  const grid = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15];
  for (const step of grid) {
    const force = step === 0 || step === 8;
    if (!force && rng() >= clamp(d * 1.32, 0, 0.95)) continue;
    let deg = motifPool[(step + Math.floor(rng() * 3)) % motifPool.length];
    if (step % 8 === 4 && rng() < 0.5) deg += len;
    events.push({ step, midi: pitch(deg), dur: step % 2 === 0 ? 1.1 : 0.7, vel: 0.58 + 0.15 * rng() });
  }
  return { steps: 16, events };
}

function genStrings(music: CreatureMusicSpec, d: number, rng: () => number, pitch: (deg: number) => number, pc: PitchCtx): PatternLoop {
  const L = scaleLen(pc.scale);
  const fig = [0, 2, 4, 2, 5, 4, 2, 1];
  const barChords = [0, [3, 4, 5][Math.floor(rng() * 3)]];
  const events: NoteEvent[] = [];
  for (let bar = 0; bar < 2; bar++) {
    const base = bar * 16;
    const c = barChords[bar];
    for (let slot = 0; slot < 8; slot++) {
      const step = base + slot * 2;
      const p = slot === 0 ? 1 : clamp(d * (0.55 + 0.6 * melStrength(step)), 0, 0.95);
      if (rng() >= p) continue;
      let deg = c + fig[slot];
      if (deg >= c + L) deg += 1; // keep above the chord root
      events.push({ step, midi: pitch(deg), dur: 2, vel: 0.48 + 0.18 * melStrength(step) * rng() + 0.1 });
      if (d > 0.72 && rng() < 0.3) {
        events.push({ step: step + 1, midi: pitch(Math.max(0, deg - 1)), dur: 0.8, vel: 0.36 });
      }
    }
  }
  if (events.length < 4) events.push({ step: 0, midi: pitch(0), dur: 2, vel: 0.55 }, { step: 8, midi: pitch(4), dur: 2, vel: 0.5 });
  return { steps: 32, events };
}

function genHarmony(music: CreatureMusicSpec, d: number, rng: () => number, pitch: (deg: number) => number): PatternLoop {
  const bars = [[2, 4], [4, 5], [5, 4], [4, 2]];
  const events: NoteEvent[] = [];
  let i = 0;
  for (const [a, b] of bars) {
    events.push({ step: i, midi: pitch(a), dur: 7.4, vel: 0.5 + 0.1 * rng() });
    if (d > 0.42 || i === 0) events.push({ step: i + 8, midi: pitch(b), dur: 7.4, vel: 0.44 + 0.1 * rng() });
    if (rng() < d * 0.6) events.push({ step: i + 4, midi: pitch(a + 1), dur: 3, vel: 0.36 });
    if (rng() < d * 0.5) events.push({ step: i + 12, midi: pitch(b - 1), dur: 3, vel: 0.34 });
    if (d > 0.6) events.push({ step: i, midi: pitch(b), dur: 7.4, vel: 0.3 });
    i += 16;
  }
  return { steps: 32, events };
}

function genAmbientPart(music: CreatureMusicSpec, d: number, rng: () => number, pitch: (deg: number) => number): PatternLoop {
  const chords = [[0, 4], [4, 6], [2, 5], [4, 4]];
  const events: NoteEvent[] = [];
  chords.forEach(([a, b], i) => {
    const step = i * 8;
    events.push({ step, midi: pitch(a), dur: 8.6, vel: 0.42 + 0.08 * rng() });
    if (d > 0.45) events.push({ step, midi: pitch(b), dur: 8.2, vel: 0.3 });
    if (d > 0.7 && rng() < 0.6) events.push({ step: step + 4, midi: pitch(b + 2), dur: 3.6, vel: 0.26 });
  });
  return { steps: 32, events };
}

function genSpecial(music: CreatureMusicSpec, d: number, rng: () => number, pitch: (deg: number) => number): PatternLoop {
  const events: NoteEvent[] = [
    { step: 0, midi: pitch(0), dur: 13, vel: 0.85 },
    { step: 16, midi: pitch(4), dur: 11, vel: 0.68 },
  ];
  if (rng() < 0.4 + d * 0.55) events.push({ step: 8, midi: pitch(2), dur: 6, vel: 0.5 });
  if (rng() < 0.35 + d * 0.6) events.push({ step: 24, midi: pitch(4), dur: 6, vel: 0.52 });
  if (rng() < d * 0.6) events.push({ step: 12, midi: pitch(7), dur: 1.5, vel: 0.42 });
  if (rng() < d * 0.55) events.push({ step: 28, midi: pitch(7), dur: 1.5, vel: 0.42 });
  if (rng() < d * 0.5) events.push({ step: 30, midi: pitch(9), dur: 1.5, vel: 0.36 });
  return { steps: 32, events };
}

function genMelody(music: CreatureMusicSpec, d: number, rng: () => number, pitch: (deg: number) => number): PatternLoop {
  const isVocals = music.role === 'vocals';
  const slots: number[] = [];
  for (let s = 0; s < 32; s += 2) slots.push(s);
  const target = Math.round(5 + d * 9 + (isVocals ? -1 : 0));
  const chosen = pickSlots(rng, slots, melStrength, target);
  if (!chosen.includes(0)) chosen.unshift(0);
  chosen.sort((a, b) => a - b);

  const events: NoteEvent[] = [];
  const n = chosen.length;
  let deg = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const step = chosen[i];
    const next = i + 1 < n ? chosen[i + 1] : 32;
    let dDeg = deg;
    if (i === 0) dDeg = [0, 2, 4][Math.floor(rng() * 3)];
    else if (i === n - 1) dDeg = [0, 2, 4][Math.floor(rng() * 3)];
    else {
      const r = rng();
      let move: number;
      if (isVocals) move = r < 0.55 ? 1 : r < 0.82 ? -1 : r < 0.94 ? 2 : -2;
      else move = r < 0.34 ? 1 : r < 0.62 ? -1 : r < 0.8 ? 2 : r < 0.92 ? -2 : r < 0.97 ? 3 : -3;
      dDeg = deg + move;
      if (dDeg > 10) dDeg = 10 - (dDeg - 10);
      if (dDeg < 0) dDeg = -dDeg;
    }
    deg = clamp(dDeg, 0, 10);
    const gap = next - step;
    const dur = clamp(isVocals ? gap * 0.95 : gap * 0.88, 0.8, isVocals ? 7 : 5);
    events.push({ step, midi: pitch(deg), dur, vel: clamp(0.5 + 0.34 * melStrength(step), 0.4, 0.95) * (0.92 + 0.08 * rng()) });
    // Grace pickup in busy passages.
    if (d > 0.68 && gap >= 3 && rng() < (d - 0.55) * 1.1) {
      const pickDeg = clamp(deg + (rng() < 0.5 ? 1 : -1), 0, 10);
      events.push({ step: step + gap - 1, midi: pitch(pickDeg), dur: 0.8, vel: 0.38 });
    }
  }
  return { steps: 32, events };
}

/** Add evolution-stage layers on top of the main loop. Deterministic; only consumes rng when a stage needs it. */
function addStageLayers(loop: PatternLoop, music: CreatureMusicSpec, pc: PitchCtx, stage: EvolutionStage, rng: () => number, unpitched: boolean): void {
  const N = loop.steps;
  const bars = N / 16;
  const main = loop.events.filter((e) => !e.layer);
  const mainSteps = new Set(main.map((e) => e.step));
  const pitchedMain = main.filter((e) => !UNPITCHED_VOICES.has(e.voice ?? music.voice) && isInScale(e.midi, pc.root, pc.scale));

  const nearest = (step: number): NoteEvent | null => {
    let best: NoteEvent | null = null;
    let bestD = 999;
    for (const e of pitchedMain) {
      const dd = Math.min(Math.abs(e.step - step), Math.abs(e.step + N - step), Math.abs(e.step - N - step));
      if (dd < bestD) { bestD = dd; best = e; }
    }
    return best;
  };

  // Stage >= 3: counter-line (harmony third/fifth) or rhythmic ghost layer.
  if (stage >= 3) {
    let added = 0;
    for (let b = 0; b < bars; b++) {
      for (const s of [6, 14, 22, 30]) {
        if (s >= (b + 1) * 16 || mainSteps.has(s)) continue;
        if (rng() < 0.55) {
          const anchor = nearest(s);
          if (pitchedMain.length > 0) {
            const ref = anchor ? anchor.midi : pc.root + 12;
            const up = rng() < 0.5;
            const midi = snapToScale(ref + (up ? 3 : -4), pc.root, pc.scale);
            loop.events.push({ step: s, midi, dur: 1.6, vel: 0.42, layer: 1 });
          } else {
            loop.events.push({ step: s, midi: pc.root, dur: 0.5, vel: 0.36, layer: 1, tag: 'ghost' });
          }
          added++;
        }
      }
    }
    if (added === 0) {
      const s = mainSteps.has(6) ? 14 : 6;
      if (pitchedMain.length > 0) loop.events.push({ step: s, midi: snapToScale(pc.root + 12 + 4, pc.root, pc.scale), dur: 1.6, vel: 0.4, layer: 1 });
      else loop.events.push({ step: s, midi: pc.root, dur: 0.5, vel: 0.36, layer: 1, tag: 'ghost' });
    }
  }

  // Stage >= 4: sparkle notes high above the part.
  if (stage >= 4) {
    let added = 0;
    for (let b = 0; b < bars; b++) {
      for (const s of [4, 12, 20, 28]) {
        if (s >= (b + 1) * 16) continue;
        if (rng() < 0.62) {
          const anchor = nearest(s);
          const baseMidi = anchor ? anchor.midi + 12 : pc.root + 24;
          const midi = snapToScale(baseMidi + (rng() < 0.5 ? 0 : 3), pc.root, pc.scale);
          loop.events.push({ step: s, midi, dur: 1.2, vel: 0.34, layer: 2, voice: 'special-chime', tag: 'sparkle' });
          added++;
        }
      }
    }
    if (added === 0) {
      loop.events.push({ step: 4, midi: snapToScale(pc.root + 24, pc.root, pc.scale), dur: 1.2, vel: 0.34, layer: 2, voice: 'special-chime', tag: 'sparkle' });
    }
  }

  // Stage 5: octave doubling / fuller chord hits.
  if (stage >= 5) {
    let added = 0;
    for (const e of main) {
      if (e.step % 8 === 0 && !UNPITCHED_VOICES.has(e.voice ?? music.voice)) {
        const midi = snapToScale(e.midi + 12, pc.root, pc.scale);
        loop.events.push({ step: e.step, midi, dur: e.dur, vel: 0.36, layer: 3, voice: e.voice ?? music.voice });
        const third = snapToScale(e.midi + 4, pc.root, pc.scale);
        loop.events.push({ step: e.step, midi: third, dur: e.dur * 0.85, vel: 0.28, layer: 3, voice: e.voice ?? music.voice });
        added += 2;
      }
    }
    if (added === 0 || unpitched) {
      for (const s of [2, 10, 13]) {
        if (!mainSteps.has(s)) {
          loop.events.push({ step: s, midi: pc.root, dur: 0.5, vel: 0.34, layer: 3, tag: main[0]?.tag });
          added++;
        }
      }
    }
  }
}

/**
 * Generate the looping musical contribution of one creature.
 * Deterministic for a given (music, context, stage). All pitched notes stay in the island scale.
 */
export function generateCreaturePattern(music: CreatureMusicSpec, pc: PitchCtx, stage: EvolutionStage = 0): PatternLoop {
  const rng = mulberry32((Math.imul(music.seed >>> 0, 2654435761) ^ 0x9e3779b9) >>> 0);
  const d = clamp(music.density + (stage >= 2 ? 0.06 : 0) + (stage >= 3 ? 0.04 : 0), 0.05, 1);
  const voice = music.voice;
  const unpitched = UNPITCHED_VOICES.has(voice);
  const pitch = makePitch(music, pc);
  let loop: PatternLoop;
  switch (music.role) {
    case 'drums': loop = genDrums(music, d, rng, pc.root); break;
    case 'percussion': loop = genPercussion(music, d, rng, pc, pitch); break;
    case 'bass': loop = genBass(music, d, rng, pitch, pc); break;
    case 'electronic': loop = genElectronic(music, d, rng, pitch, pc); break;
    case 'strings': loop = genStrings(music, d, rng, pitch, pc); break;
    case 'harmony': loop = genHarmony(music, d, rng, pitch); break;
    case 'ambient': loop = genAmbientPart(music, d, rng, pitch); break;
    case 'special': loop = genSpecial(music, d, rng, pitch); break;
    case 'vocals':
    case 'melody':
    default: loop = genMelody(music, d, rng, pitch); break;
  }
  addStageLayers(loop, music, pc, stage, rng, unpitched);
  loop.events.sort((a, b) => a.step - b.step || (a.layer ?? 0) - (b.layer ?? 0) || a.midi - b.midi);
  return loop;
}

// ---------------------------------------------------------------------------
// Island theme backing band (4 bars = 64 steps)
// ---------------------------------------------------------------------------

export const THEME_META: Record<MusicThemeId, { label: string; swing: number; description: string }> = {
  tropical: { label: 'Tropical', swing: 0.12, description: 'Marimba comp, congas and warm plucked bass.' },
  orchestral: { label: 'Orchestral', swing: 0, description: 'String pads, timpani and horn swells.' },
  electronic: { label: 'Electronic', swing: 0, description: 'Four-on-the-floor kick, offbeat hats, synth bass and arps.' },
  jazz: { label: 'Jazz', swing: 0.34, description: 'Swung ride, walking upright bass and electric piano chords.' },
  rock: { label: 'Rock', swing: 0, description: 'Driving kick, snare backbeat, overdriven power chords.' },
  ambient: { label: 'Ambient', swing: 0, description: 'Evolving pads, drones and sparse bells. No drums.' },
  tribal: { label: 'Tribal', swing: 0.08, description: 'Hand drums, shakers, marimba ostinato and flute.' },
  futuristic: { label: 'Futuristic', swing: 0, description: 'Glassy pad, gated arp, soft kick and blips.' },
  classical: { label: 'Classical', swing: 0, description: 'Plucked harpsichord arpeggios and strings.' },
  experimental: { label: 'Experimental', swing: 0, description: 'Glitch percussion, detuned pads and theremin.' },
};

const PROGRESSIONS: Record<MusicThemeId, number[]> = {
  tropical: [0, 4, 5, 3],
  orchestral: [0, 5, 3, 4],
  electronic: [5, 3, 0, 4],
  jazz: [1, 4, 0, 5],
  rock: [0, 4, 3, 4],
  ambient: [0, 3, 5, 3],
  tribal: [0, 6, 5, 0],
  futuristic: [0, 2, 5, 3],
  classical: [0, 3, 4, 0],
  experimental: [0, 1, 6, 4],
};

interface ChordFn {
  bass: (deg: number) => number;
  chord: (deg: number, offset?: number, octave?: number) => number;
}

function chordFns(pc: PitchCtx): ChordFn {
  return {
    bass: (deg) => snapToScale(degreeToMidi(pc.root, pc.scale, deg, -1), pc.root, pc.scale),
    chord: (deg, offset = 0, octave = 0) => snapToScale(degreeToMidi(pc.root, pc.scale, deg + offset, octave), pc.root, pc.scale),
  };
}

/** Generate the built-in backing band loop for a theme (4 bars, 64 steps). */
export function generateThemePattern(theme: MusicThemeId, pc: PitchCtx, _variant = 0): PatternLoop {
  const prog = PROGRESSIONS[theme] ?? PROGRESSIONS.tropical;
  const cf = chordFns(pc);
  const len = scaleLen(pc.scale);
  const ev: NoteEvent[] = [];
  const push = (step: number, midi: number, dur: number, vel: number, voice: VoiceId, part: NoteEvent['part'], tag?: string) => {
    ev.push({ step: ((step % 64) + 64) % 64, midi, dur, vel, voice, part, tag });
  };
  const bars = [0, 1, 2, 3];

  for (const bar of bars) {
    const base = bar * 16;
    const c = prog[bar];
    const nextC = prog[(bar + 1) % 4];

    switch (theme) {
      case 'tropical': {
        for (const [s, tag, v] of [[0, 'low', 0.5], [3, 'high', 0.3], [6, 'low', 0.44], [8, 'slap', 0.5], [10, 'low', 0.34], [11, 'high', 0.3], [14, 'slap', 0.44]] as [number, string, number][]) {
          push(base + s, pc.root, 0.5, v, 'drums-hand', 'perc', tag);
        }
        for (const s of [2, 6, 10, 14]) push(base + s, pc.root, 0.4, 0.2, 'perc-shaker', 'perc');
        push(base + 0, cf.bass(c), 2.2, 0.8, 'str-pluck', 'bass');
        push(base + 6, cf.bass(c + 2), 1.8, 0.62, 'str-pluck', 'bass');
        push(base + 10, cf.bass(c + 4), 1.8, 0.66, 'str-pluck', 'bass');
        push(base + 14, cf.bass(c + 2), 1.5, 0.55, 'str-pluck', 'bass');
        for (const s of [0, 6, 10]) {
          push(base + s, cf.chord(c, 0), 1.1, 0.48, 'perc-marimba', 'chords');
          push(base + s, cf.chord(c, 2), 1.1, 0.4, 'perc-marimba', 'chords');
        }
        if (bar % 2 === 1) {
          [0, 2, 4, 2, 5, 4].forEach((o, i) => push(base + 4 + i * 1.5, cf.chord(c, o, 1), 1.2, 0.3, 'elec-bell', 'arp'));
        }
        break;
      }
      case 'orchestral': {
        for (const o of [0, 2, 4]) push(base, cf.chord(c, o), 15.6, 0.3, 'str-bowed', 'chords');
        push(base, cf.bass(c), 7.6, 0.6, 'str-bowed', 'bass');
        push(base + 8, cf.bass(c + 4), 7.6, 0.5, 'str-bowed', 'bass');
        push(base, cf.bass(c) - 12, 3.4, 0.55, 'drums-tom', 'drums', 'low');
        push(base + 8, cf.bass(c) - 12, 3.4, 0.42, 'drums-tom', 'drums', 'low');
        if (bar % 2 === 1) for (const s of [12, 13, 14, 15]) push(base + s, cf.bass(c) - 12, 0.8, 0.26 + 0.04 * (s - 12), 'drums-tom', 'drums', 'low');
        push(base, cf.chord(c, 2), 5.5, 0.42, 'brass-horn', 'lead');
        push(base + 8, cf.chord(c, 4), 5.5, 0.38, 'brass-horn', 'lead');
        if (bar % 2 === 1) [0, 2, 4, 5, 4, 2].forEach((o, i) => push(base + 8 + i, cf.chord(c, o, 1), 1.4, 0.3, 'str-harp', 'arp'));
        break;
      }
      case 'electronic': {
        for (const s of [0, 4, 8, 12]) push(base + s, pc.root, 0.5, s % 8 === 0 ? 0.85 : 0.72, 'drums-kit', 'drums', 'kick');
        for (const s of [2, 6, 10, 14]) push(base + s, pc.root, 0.3, 0.34, 'drums-kit', 'drums', 'hat');
        if (bar % 2 === 1) for (const s of [3, 7, 11, 15]) push(base + s, pc.root, 0.25, 0.18, 'drums-kit', 'drums', 'hat');
        push(base + 12, pc.root, 0.4, 0.52, 'drums-kit', 'drums', 'snare');
        if (bar >= 2) push(base + 4, pc.root, 0.4, 0.44, 'drums-kit', 'drums', 'snare');
        for (const [s, deg, v] of [[0, c, 0.8], [3, c, 0.6], [6, c + len, 0.66], [8, c, 0.78], [11, c + 4, 0.6], [14, c + len, 0.64]] as [number, number, number][]) {
          push(base + s, cf.bass(deg), 1.1, v, 'synth-arp', 'bass');
        }
        const arpSeq = [0, 2, 4, len, 4, 2, 4, len];
        for (let i = 0; i < 16; i++) {
          if (bar % 2 === 1 && (i === 3 || i === 11)) continue;
          push(base + i, cf.chord(c, arpSeq[i % arpSeq.length], 1), 0.8, 0.3 + (i % 4 === 0 ? 0.08 : 0), 'synth-lead', 'arp');
        }
        for (const o of [0, 2, 4]) push(base, cf.chord(c, o), 15.4, 0.24, 'synth-pad', 'pad');
        break;
      }
      case 'jazz': {
        for (const s of [0, 2, 4, 6, 8, 10, 12, 14]) {
          push(base + s, pc.root, 0.5, s % 8 === 0 ? 0.42 : 0.3, 'drums-kit', 'drums', 'ride');
        }
        push(base + 4, pc.root, 0.3, 0.22, 'drums-kit', 'drums', 'hat');
        push(base + 12, pc.root, 0.3, 0.24, 'drums-kit', 'drums', 'hat');
        const walk = [c, c + 2, c + 4, c + len - 2];
        const lastDeg = nextC - 1;
        for (let q = 0; q < 4; q++) {
          const deg = q === 3 ? lastDeg : walk[q];
          push(base + q * 4, cf.bass(deg), 3.5, q === 0 ? 0.72 : 0.62, 'str-bowed', 'bass');
        }
        for (const [s, v] of [[0, 0.42], [6, 0.36], [10, 0.38]] as [number, number][]) {
          for (const o of [0, 2, 4, 6]) push(base + s, cf.chord(c, o), 2.4, v, 'elec-bell', 'chords');
        }
        if (bar % 2 === 1) {
          const lick: [number, number, number][] = [[9, 4, 0.9], [10, 5, 0.7], [12, 4, 0.8], [14, 2, 0.9], [15, 1, 0.6]];
          for (const [s, o, d] of lick) push(base + s, cf.chord(c, o, 1), d, 0.36, 'brass-trumpet', 'lead');
        }
        break;
      }
      case 'rock': {
        push(base + 0, pc.root, 0.5, 0.85, 'drums-kit', 'drums', 'kick');
        push(base + 8, pc.root, 0.5, 0.82, 'drums-kit', 'drums', 'kick');
        if (bar % 2 === 1) push(base + 10, pc.root, 0.5, 0.6, 'drums-kit', 'drums', 'kick');
        push(base + 4, pc.root, 0.4, 0.76, 'drums-kit', 'drums', 'snare');
        push(base + 12, pc.root, 0.4, 0.78, 'drums-kit', 'drums', 'snare');
        for (let i = 0; i < 8; i++) push(base + i * 2, pc.root, 0.3, i % 2 === 0 ? 0.36 : 0.26, 'drums-kit', 'drums', 'hat');
        for (let i = 0; i < 8; i++) push(base + i * 2, cf.bass(i === 6 ? c + len : i === 7 ? c + 4 : c), 0.85, 0.68, 'synth-arp', 'bass');
        for (const [s, d, v] of [[0, 3, 0.46], [6, 1.5, 0.4], [8, 3, 0.46]] as [number, number, number][]) {
          push(base + s, cf.chord(c, 0), d, v, 'synth-lead', 'chords');
          push(base + s, cf.chord(c, 4), d, v * 0.9, 'synth-lead', 'chords');
        }
        break;
      }
      case 'ambient': {
        for (const o of [0, 2, 4, len]) push(base, cf.chord(c, o), 16.5, o === 0 ? 0.3 : 0.24, 'synth-pad', 'pad');
        push(base, cf.bass(c) - 12, 16.5, 0.36, 'special-drone', 'drone');
        if (bar % 2 === 1) {
          for (const [s, o] of [[4, 4], [11, 2]] as [number, number][]) push(base + s, cf.chord(c, o, 1), 3, 0.26, 'special-chime', 'accent');
        }
        break;
      }
      case 'tribal': {
        for (const s of [0, 3, 6, 8, 11, 14]) push(base + s, pc.root, 0.5, 0.52, 'drums-hand', 'drums', 'low');
        for (const s of [2, 5, 7, 10, 13, 15]) push(base + s, pc.root, 0.4, 0.3, 'drums-hand', 'drums', 'high');
        for (let i = 0; i < 16; i += 2) push(base + i, pc.root, 0.3, i % 4 === 2 ? 0.28 : 0.16, 'perc-shaker', 'perc');
        push(base, cf.bass(c) - 12, 16.5, 0.4, 'special-drone', 'drone');
        [0, 2, 4, 2, 0, 2, 5, 4].forEach((o, i) => push(base + i * 2, cf.chord(c, o), 1.6, 0.42, 'perc-marimba', 'arp'));
        if (bar % 2 === 1) {
          const phrase: [number, number, number][] = [[8, 4, 1.8], [10, 5, 1.2], [12, 4, 1.8], [14, 2, 2.4]];
          for (const [s, o, d] of phrase) push(base + s, cf.chord(c, o, 1), d, 0.38, 'wind-flute', 'lead');
        }
        break;
      }
      case 'futuristic': {
        push(base + 0, pc.root, 0.5, 0.58, 'drums-kit', 'drums', 'kick');
        push(base + 8, pc.root, 0.5, 0.52, 'drums-kit', 'drums', 'kick');
        push(base + 4, pc.root, 0.3, 0.24, 'drums-kit', 'drums', 'hat');
        push(base + 12, pc.root, 0.3, 0.24, 'drums-kit', 'drums', 'hat');
        for (const o of [0, 2, 4, len]) push(base, cf.chord(c, o), 16.2, o === 0 ? 0.3 : 0.23, 'synth-pad', 'pad');
        const seq = [0, 2, 4, len];
        for (let i = 0; i < 16; i++) {
          if (i === 3 || i === 7 || i === 11 || i === 15) continue;
          push(base + i, cf.chord(c, seq[i % 4], 1), 0.7, 0.3, 'synth-arp', 'arp');
        }
        push(base + 0, cf.bass(c), 3.2, 0.6, 'synth-arp', 'bass');
        push(base + 8, cf.bass(c), 3.2, 0.56, 'synth-arp', 'bass');
        push(base + 10, cf.bass(c + 4), 1.6, 0.5, 'synth-arp', 'bass');
        if (bar % 2 === 1) for (const [s, o] of [[3, 4], [7, 5], [11, len], [15, 4]] as [number, number][]) push(base + s, cf.chord(c, o, 1), 0.6, 0.3, 'elec-blip', 'accent');
        break;
      }
      case 'classical': {
        const arp = [0, 2, 4, 2, 5, 4, 2, 4];
        arp.forEach((o, i) => push(base + i * 2, cf.chord(c, o), 1.9, 0.42, 'str-pluck', 'arp'));
        for (const o of [0, 2, 4]) push(base, cf.chord(c, o), 15.6, 0.28, 'str-bowed', 'chords');
        push(base, cf.bass(c), 7.4, 0.58, 'str-bowed', 'bass');
        push(base + 8, cf.bass(c + 4), 7.4, 0.5, 'str-bowed', 'bass');
        if (bar === 2) [4, 5, len, 5, len, len + 2].forEach((o, i) => push(base + 8 + i, cf.chord(c, o, 1), 1.4, 0.36, 'str-harp', 'lead'));
        break;
      }
      case 'experimental': {
        const gl = [0, 3, 5, 6, 11, 13];
        gl.forEach((s, i) => push(base + s, cf.chord(c, [0, 4, 2, 7, 4, 1][i % 6], 1), 0.5, 0.36, 'perc-woodblock', 'perc', 'wood'));
        push(base + 7, pc.root, 0.8, 0.28, 'exp-noise', 'perc');
        push(base + 15, pc.root, 0.8, 0.26, 'exp-noise', 'perc');
        push(base + 0, pc.root, 0.5, 0.5, 'drums-tom', 'drums', 'low');
        push(base + 10, pc.root, 0.5, 0.42, 'drums-tom', 'drums', 'mid');
        for (const o of [0, 2, 4, 6]) push(base, cf.chord(c, o), 8.2, 0.28, 'synth-pad', 'pad');
        push(base + 8, cf.bass(c + 1), 7.6, 0.34, 'synth-pad', 'pad');
        if (bar % 2 === 1) for (const [s, o, d] of [[8, 4, 3], [12, 2, 3]] as [number, number, number][]) push(base + s, cf.chord(c, o, 1), d, 0.34, 'exp-theremin', 'lead');
        if (bar % 2 === 0) for (const [s, o] of [[2, 4], [9, len], [14, 2]] as [number, number][]) push(base + s, cf.chord(c, o, 2), 0.7, 0.3, 'exp-bubble', 'accent');
        break;
      }
    }
  }
  ev.sort((a, b) => a.step - b.step);
  return { steps: 64, events: ev };
}

/** Extra backing layer contributed by a musical building (name-matched). Returns a 1-bar (16 step) loop. */
export function generateExtraBacking(name: string, pc: PitchCtx): PatternLoop {
  const n = name.toLowerCase();
  const cf = chordFns(pc);
  const len = scaleLen(pc.scale);
  const ev: NoteEvent[] = [];
  const push = (step: number, midi: number, dur: number, vel: number, voice: VoiceId, tag?: string) => {
    ev.push({ step, midi, dur, vel, voice, part: 'accent', tag, layer: 0 });
  };
  if (/bell|carillon|chime/.test(n)) {
    [0, 4, 8, 12].forEach((s, i) => push(s, cf.chord(0, [len, 4, 2, 4][i], 1), 3.2, 0.34, 'elec-bell'));
    push(6, cf.chord(0, 2, 2), 1.5, 0.22, 'special-chime');
  } else if (/organ/.test(n)) {
    for (const o of [0, 2, 4, len]) push(0, cf.chord(0, o), 15.2, 0.3, 'synth-pad', 'organ');
    push(8, cf.chord(0, 4, 1), 7.4, 0.26, 'brass-horn');
  } else if (/amp/.test(n)) {
    for (let i = 0; i < 8; i++) push(i * 2, cf.bass(i === 6 ? len : 0), 0.9, i % 2 === 0 ? 0.36 : 0.28, 'synth-arp');
  } else if (/drum|bonfire/.test(n)) {
    for (const [s, tag, v] of [[0, 'low', 0.42], [4, 'low', 0.36], [6, 'high', 0.28], [8, 'slap', 0.4], [12, 'low', 0.34], [14, 'high', 0.28]] as [number, string, number][]) {
      push(s, pc.root, 0.5, v, 'drums-hand', tag);
    }
  } else if (/string|bloom/.test(n)) {
    for (const o of [0, 2, 4]) push(0, cf.chord(0, o), 7.6, 0.3, 'str-bowed');
    for (const o of [2, 4, len]) push(8, cf.chord(0, o), 7.6, 0.26, 'str-bowed');
  } else if (/spire/.test(n)) {
    for (const o of [0, 2, 4, len]) push(0, cf.chord(0, o), 15, 0.3, 'str-bowed');
    push(0, cf.chord(0, 4, 1), 15, 0.24, 'special-halo');
  } else {
    for (const o of [0, 2, 4]) push(0, cf.chord(0, o), 15, 0.26, 'synth-pad');
    for (const s of [4, 12]) push(s, cf.chord(0, 4, 1), 2, 0.24, 'special-chime');
  }
  ev.sort((a, b) => a.step - b.step);
  return { steps: 16, events: ev };
}

/** Soft island ambience bed (4 bars): pads and distant blips. No drums. */
export function generateAmbience(theme: MusicThemeId, pc: PitchCtx): PatternLoop {
  const cf = chordFns(pc);
  const len = scaleLen(pc.scale);
  const rng = mulberry32(hashString(`amb-${theme}`) >>> 0);
  const ev: NoteEvent[] = [];
  ev.push({ step: 0, midi: cf.chord(0, 0, 0), dur: 30, vel: 0.22, voice: 'synth-pad', part: 'pad' });
  ev.push({ step: 0, midi: cf.chord(0, 2, 0), dur: 30, vel: 0.15, voice: 'synth-pad', part: 'pad' });
  ev.push({ step: 32, midi: cf.chord(3, 0, 0), dur: 30, vel: 0.2, voice: 'synth-pad', part: 'pad' });
  ev.push({ step: 32, midi: cf.chord(3, 2, 0), dur: 30, vel: 0.14, voice: 'synth-pad', part: 'pad' });
  ev.push({ step: 0, midi: cf.bass(0), dur: 44, vel: 0.16, voice: 'special-drone', part: 'drone' });
  const blips: [number, VoiceId][] = [[7, 'special-chime'], [19, 'elec-blip'], [29, 'special-chime'], [45, 'exp-bubble'], [53, 'special-chime'], [61, 'elec-blip']];
  const offsets = [4, 2, len, 5, 2, 4];
  blips.forEach(([s, voice], i) => {
    if (rng() < 0.8) ev.push({ step: (s + Math.floor(rng() * 3)) % 64, midi: cf.chord(0, offsets[i % offsets.length] + (i >= 3 ? 3 : 0), 1), dur: 2.4, vel: 0.16 + 0.06 * rng(), voice, part: 'accent' });
  });
  ev.sort((a, b) => a.step - b.step);
  return { steps: 64, events: ev };
}

/** Bucket events by step for O(1) lookup in the scheduler. */
export function bucketEvents(loop: PatternLoop): Map<number, NoteEvent[]> {
  const map = new Map<number, NoteEvent[]>();
  for (const e of loop.events) {
    const s = ((Math.round(e.step) % loop.steps) + loop.steps) % loop.steps;
    let arr = map.get(s);
    if (!arr) { arr = []; map.set(s, arr); }
    arr.push(e);
  }
  return map;
}

/** Swing offset in steps for the given local step (delays offbeat 8ths). */
export function swingOffsetSteps(localStep: number, swing: number): number {
  if (!swing) return 0;
  const b = ((localStep % 16) + 16) % 16;
  return b % 4 === 2 ? swing * 0.66 : 0;
}
