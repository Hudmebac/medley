// Helios: Medley - procedural instrument voices (Web Audio only, no samples).
import type { VoiceId } from '../core/types';
import { clamp } from '../core/rng';
import { noteToFreq } from './patterns';

export interface SynthHost {
  ctx: AudioContext;
  noise: AudioBuffer;
}

export interface VoiceRequest {
  midi: number;
  time: number;
  /** Length in seconds (sustain time before release for sustained voices). */
  dur: number;
  vel: number;
  tag?: string;
}

export interface ToneOpts {
  type?: OscillatorType;
  freq: number;
  time: number;
  dur: number;
  vel: number;
  /** Percussive envelope: fast attack then exponential decay over `dur`. */
  perc?: boolean;
  attack?: number;
  decay?: number;
  sustain?: number;
  release?: number;
  detune?: number;
  glideFrom?: number;
  glideTime?: number;
  vibrato?: { rate: number; cents: number; delay?: number };
  filt?: { type: BiquadFilterType; freq: number; q?: number; freqEnd?: number; freqTime?: number };
  /** Simple FM: sine modulator at freq*ratio driving carrier frequency. */
  fm?: { ratio: number; index: number; decay?: number };
}

export interface NoiseOpts {
  time: number;
  dur: number;
  vel: number;
  type: BiquadFilterType;
  freq: number;
  freqEnd?: number;
  q?: number;
  attack?: number;
}

/** 2 second mono white-noise buffer shared by all noise-based voices. */
export function createNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 0x1234567;
  for (let i = 0; i < len; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 2147483648 - 1) * 0.9;
  }
  return buf;
}

/** Single oscillator voice with filter, ADSR or percussive envelope, vibrato and FM. Cleans itself up. */
export function playTone(ctx: AudioContext, dest: AudioNode, o: ToneOpts): void {
  const t = Math.max(o.time, ctx.currentTime + 0.002);
  const f = Math.max(24, Math.min(9000, o.freq));
  const vel = Math.max(0.0003, Math.min(1.4, o.vel));
  const a = Math.max(0.003, o.attack ?? 0.01);
  let stopAt: number;

  const g = ctx.createGain();
  const osc = ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(f, t);
  if (o.glideFrom && o.glideFrom > 0) {
    osc.frequency.setValueAtTime(Math.max(20, Math.min(12000, o.glideFrom)), t);
    osc.frequency.exponentialRampToValueAtTime(f, t + Math.max(0.01, o.glideTime ?? 0.08));
  }
  if (o.detune) osc.detune.setValueAtTime(o.detune, t);

  let node: AudioNode = osc;
  let filt: BiquadFilterNode | null = null;
  if (o.filt) {
    filt = ctx.createBiquadFilter();
    filt.type = o.filt.type;
    filt.Q.value = o.filt.q ?? 0.8;
    filt.frequency.setValueAtTime(Math.max(30, Math.min(16000, o.filt.freq)), t);
    if (o.filt.freqEnd) {
      filt.frequency.exponentialRampToValueAtTime(Math.max(30, Math.min(16000, o.filt.freqEnd)), t + Math.max(0.02, o.filt.freqTime ?? Math.max(0.06, o.dur)));
    }
    osc.connect(filt);
    node = filt;
  }

  if (o.perc) {
    const hold = Math.max(0.025, o.dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + a);
    g.gain.exponentialRampToValueAtTime(0.0006, t + a + hold);
    stopAt = t + a + hold + 0.04;
  } else {
    const d = Math.max(0.01, o.decay ?? 0.08);
    const sus = Math.max(0.0004, (o.sustain ?? 0.6) * vel);
    const r = Math.max(0.02, o.release ?? 0.15);
    const hold = Math.max(a + 0.01, o.dur);
    const relStart = Math.max(t + a + d, t + hold);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + a);
    g.gain.exponentialRampToValueAtTime(sus, t + a + d);
    g.gain.setValueAtTime(sus, relStart);
    g.gain.exponentialRampToValueAtTime(0.0005, relStart + r);
    stopAt = relStart + r + 0.04;
  }

  node.connect(g);
  g.connect(dest);

  let lfo: OscillatorNode | null = null;
  let lfoGain: GainNode | null = null;
  if (o.vibrato) {
    lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = o.vibrato.rate;
    lfoGain = ctx.createGain();
    const delay = Math.max(0, o.vibrato.delay ?? 0.06);
    lfoGain.gain.setValueAtTime(0, t);
    lfoGain.gain.setValueAtTime(0, t + delay);
    lfoGain.gain.linearRampToValueAtTime(o.vibrato.cents, t + delay + 0.12);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.detune);
    lfo.start(t);
    lfo.stop(stopAt);
  }

  let mod: OscillatorNode | null = null;
  let modGain: GainNode | null = null;
  if (o.fm) {
    mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.value = Math.min(9000, f * o.fm.ratio);
    modGain = ctx.createGain();
    const dec = Math.max(0.04, o.fm.decay ?? 0.2);
    modGain.gain.setValueAtTime(Math.min(4000, f * o.fm.index), t);
    modGain.gain.exponentialRampToValueAtTime(0.5, t + dec);
    mod.connect(modGain);
    modGain.connect(osc.frequency);
    mod.start(t);
    mod.stop(stopAt);
  }

  osc.start(t);
  osc.stop(stopAt);
  osc.onended = () => {
    try {
      osc.disconnect(); filt?.disconnect(); g.disconnect();
      lfo?.disconnect(); lfoGain?.disconnect(); mod?.disconnect(); modGain?.disconnect();
    } catch { /* already gone */ }
  };
}

/** Filtered noise burst with fast attack and exponential decay. */
export function playNoise(ctx: AudioContext, noise: AudioBuffer, dest: AudioNode, o: NoiseOpts): void {
  const t = Math.max(o.time, ctx.currentTime + 0.002);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = o.type;
  filt.Q.value = o.q ?? 0.8;
  filt.frequency.setValueAtTime(Math.max(30, Math.min(16000, o.freq)), t);
  if (o.freqEnd) filt.frequency.exponentialRampToValueAtTime(Math.max(30, Math.min(16000, o.freqEnd)), t + Math.max(0.02, o.dur));
  const g = ctx.createGain();
  const a = Math.max(0.002, o.attack ?? 0.004);
  const hold = Math.max(0.02, o.dur);
  const vel = Math.max(0.0003, Math.min(1.4, o.vel));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + a);
  g.gain.exponentialRampToValueAtTime(0.0005, t + a + hold);
  src.connect(filt);
  filt.connect(g);
  g.connect(dest);
  const stopAt = t + a + hold + 0.04;
  src.start(t, (t * 0.37) % 1.5);
  src.stop(stopAt);
  src.onended = () => {
    try { src.disconnect(); filt.disconnect(); g.disconnect(); } catch { /* already gone */ }
  };
}

/** Decaying sine partial (for mallets, bells, gongs). */
function partial(ctx: AudioContext, dest: AudioNode, freq: number, time: number, vel: number, decay: number, attack = 0.004, type: OscillatorType = 'sine'): void {
  playTone(ctx, dest, { type, freq, time, vel, perc: true, dur: decay, attack });
}

function kick(ctx: AudioContext, dest: AudioNode, t: number, vel: number, low = 46, high = 150, decay = 0.24): void {
  playTone(ctx, dest, { type: 'sine', freq: low, glideFrom: high, glideTime: 0.055, time: t, vel: vel * 1.15, perc: true, dur: decay, attack: 0.004 });
  playNoise(ctx, NULL_NOISE(ctx), dest, { time: t, dur: 0.018, vel: vel * 0.25, type: 'lowpass', freq: 900 });
}

/** Cached noise buffer per context so helpers can stay simple. */
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function NULL_NOISE(ctx: AudioContext): AudioBuffer {
  let b = noiseCache.get(ctx);
  if (!b) { b = createNoiseBuffer(ctx); noiseCache.set(ctx, b); }
  return b;
}

export function getNoise(ctx: AudioContext): AudioBuffer {
  return NULL_NOISE(ctx);
}

/** Main entry: play one note of a creature/backing voice. Returns false for unknown voices. */
export function triggerVoice(host: SynthHost, dest: AudioNode, voice: VoiceId, req: VoiceRequest): boolean {
  const ctx = host.ctx;
  const noise = host.noise;
  const t = req.time;
  const v = clamp(req.vel, 0.01, 1.25);
  const midi = req.midi;
  const f = noteToFreq(midi);
  const dur = clamp(req.dur, 0.045, 2.6);
  const tag = req.tag ?? '';
  const tone = (o: ToneOpts) => playTone(ctx, dest, o);
  const nz = (o: NoiseOpts) => playNoise(ctx, noise, dest, o);

  switch (voice) {
    // ------------------------------------------------------------- vocals
    case 'vox-air':
      tone({ type: 'triangle', freq: f, time: t, dur: Math.min(dur, 0.7), vel: v * 0.7, attack: 0.05, decay: 0.1, sustain: 0.72, release: 0.2, vibrato: { rate: 5.5, cents: 14 }, filt: { type: 'lowpass', freq: 2800, q: 0.6 } });
      tone({ type: 'sine', freq: f, time: t, dur: Math.min(dur, 0.7), vel: v * 0.32, attack: 0.06, decay: 0.1, sustain: 0.8, release: 0.2, filt: { type: 'bandpass', freq: 1100, q: 2.2 } });
      break;
    case 'vox-choir':
      for (const [det, lvl] of [[-9, 0.3], [0, 0.32], [9, 0.28]] as [number, number][]) {
        tone({ type: 'sawtooth', freq: f, detune: det, time: t, dur: Math.min(dur, 1.1), vel: v * lvl, attack: 0.12, decay: 0.12, sustain: 0.82, release: 0.34, vibrato: { rate: 4.6, cents: 10, delay: 0.1 }, filt: { type: 'lowpass', freq: 1300, q: 0.9 } });
      }
      tone({ type: 'sine', freq: f, time: t, dur: Math.min(dur, 1.1), vel: v * 0.3, attack: 0.14, decay: 0.1, sustain: 0.8, release: 0.3, filt: { type: 'bandpass', freq: 720, q: 2.0 } });
      break;
    case 'vox-harmony':
      tone({ type: 'triangle', freq: f, time: t, dur: Math.min(dur, 0.9), vel: v * 0.6, attack: 0.06, decay: 0.1, sustain: 0.75, release: 0.22, vibrato: { rate: 5, cents: 10 }, filt: { type: 'lowpass', freq: 2200 } });
      tone({ type: 'sine', freq: f * 1.498, time: t, dur: Math.min(dur, 0.9), vel: v * 0.34, attack: 0.09, decay: 0.1, sustain: 0.78, release: 0.24, vibrato: { rate: 5.2, cents: 8 } });
      break;
    case 'vox-beatbox':
      if (tag === 'boots' || tag === 'low') {
        tone({ type: 'sine', freq: 68, glideFrom: 150, glideTime: 0.04, time: t, vel: v * 0.95, perc: true, dur: 0.12 });
        nz({ time: t, dur: 0.02, vel: v * 0.2, type: 'lowpass', freq: 700 });
      } else if (tag === 'pf' || tag === 'snare') {
        nz({ time: t, dur: 0.1, vel: v * 0.6, type: 'bandpass', freq: 1500, q: 1.3 });
        tone({ type: 'sine', freq: 195, time: t, vel: v * 0.4, perc: true, dur: 0.07 });
      } else {
        nz({ time: t, dur: 0.04, vel: v * 0.46, type: 'highpass', freq: 5600, q: 1 });
        nz({ time: t, dur: 0.025, vel: v * 0.24, type: 'bandpass', freq: 2600, q: 1.6 });
      }
      break;
    case 'vox-whistle':
      tone({ type: 'sine', freq: f, glideFrom: f * 0.94, glideTime: 0.035, time: t, dur: Math.min(dur, 0.72), vel: v * 0.72, attack: 0.02, decay: 0.05, sustain: 0.82, release: 0.12, vibrato: { rate: 6, cents: 22, delay: 0.05 } });
      tone({ type: 'triangle', freq: f * 2, time: t, dur: Math.min(dur, 0.6), vel: v * 0.1, attack: 0.03, decay: 0.06, sustain: 0.6, release: 0.1 });
      break;
    case 'vox-deep':
      tone({ type: 'sawtooth', freq: f, time: t, dur: Math.min(dur, 1.3), vel: v * 0.6, attack: 0.06, decay: 0.12, sustain: 0.78, release: 0.26, vibrato: { rate: 4, cents: 8 }, filt: { type: 'lowpass', freq: 600, q: 0.8 } });
      tone({ type: 'sine', freq: f / 2, time: t, dur: Math.min(dur, 1.3), vel: v * 0.55, attack: 0.07, decay: 0.1, sustain: 0.85, release: 0.24 });
      tone({ type: 'sine', freq: f, time: t, dur: Math.min(dur, 1.3), vel: v * 0.24, attack: 0.08, decay: 0.1, sustain: 0.8, release: 0.24, filt: { type: 'bandpass', freq: 360, q: 2.4 } });
      break;

    // ------------------------------------------------------------- percussion
    case 'perc-shaker':
      nz({ time: t, dur: tag === 'accent' ? 0.085 : 0.05, vel: v * (tag === 'accent' ? 0.72 : 0.5), type: 'highpass', freq: tag === 'accent' ? 6800 : 6000, q: 0.7, attack: 0.008 });
      if (tag === 'accent') nz({ time: t + 0.012, dur: 0.05, vel: v * 0.3, type: 'highpass', freq: 8600, q: 0.8, attack: 0.006 });
      break;
    case 'perc-woodblock': {
      const wf = Math.max(500, Math.min(3200, f * 2));
      tone({ type: 'triangle', freq: wf, time: t, vel: v * 0.62, perc: true, dur: 0.05, attack: 0.002 });
      tone({ type: 'square', freq: wf * 1.5, time: t, vel: v * 0.18, perc: true, dur: 0.02, attack: 0.002 });
      nz({ time: t, dur: 0.018, vel: v * 0.26, type: 'bandpass', freq: 3000, q: 2.2 });
      break;
    }
    case 'perc-marimba':
      partial(ctx, dest, f, t, v * 0.72, 0.26, 0.004);
      partial(ctx, dest, f * 4, t, v * 0.24, 0.06, 0.003);
      partial(ctx, dest, f * 9.8, t, v * 0.08, 0.025, 0.002);
      nz({ time: t, dur: 0.012, vel: v * 0.16, type: 'bandpass', freq: 2200, q: 1.2 });
      break;
    case 'drums-tom': {
      const base = tag === 'mid' ? 128 : tag === 'hi' ? 170 : 92;
      tone({ type: 'sine', freq: base, glideFrom: base * 1.55, glideTime: 0.07, time: t, vel: v * 0.95, perc: true, dur: tag === 'hi' ? 0.18 : 0.3, attack: 0.004 });
      partial(ctx, dest, base * 1.6, t, v * 0.18, 0.08, 0.003);
      nz({ time: t, dur: 0.05, vel: v * 0.2, type: 'lowpass', freq: 480 });
      break;
    }
    case 'drums-kit':
      if (tag === 'snare') {
        nz({ time: t, dur: 0.15, vel: v * 0.62, type: 'bandpass', freq: 1900, q: 0.85 });
        nz({ time: t, dur: 0.09, vel: v * 0.26, type: 'highpass', freq: 4200 });
        tone({ type: 'triangle', freq: 188, glideFrom: 240, glideTime: 0.03, time: t, vel: v * 0.48, perc: true, dur: 0.08 });
      } else if (tag === 'hat') {
        nz({ time: t, dur: 0.04, vel: v * 0.4, type: 'highpass', freq: 7600, q: 0.9 });
      } else if (tag === 'openhat') {
        nz({ time: t, dur: 0.2, vel: v * 0.34, type: 'highpass', freq: 7000, q: 0.9 });
      } else if (tag === 'ride') {
        nz({ time: t, dur: 0.22, vel: v * 0.3, type: 'highpass', freq: 5400, q: 1.2 });
        tone({ type: 'triangle', freq: 3600, time: t, vel: v * 0.09, perc: true, dur: 0.2, attack: 0.004 });
        tone({ type: 'triangle', freq: 5110, time: t, vel: v * 0.06, perc: true, dur: 0.16, attack: 0.004 });
      } else if (tag === 'crash') {
        nz({ time: t, dur: 0.7, vel: v * 0.42, type: 'highpass', freq: 4600, q: 0.6, attack: 0.006 });
      } else if (tag === 'tom') {
        tone({ type: 'sine', freq: 105, glideFrom: 160, glideTime: 0.06, time: t, vel: v * 0.85, perc: true, dur: 0.22 });
      } else {
        kick(ctx, dest, t, v * 0.9, 46, 150, 0.24);
      }
      break;
    case 'drums-hand':
      if (tag === 'low') {
        tone({ type: 'sine', freq: 86, glideFrom: 152, glideTime: 0.045, time: t, vel: v * 0.95, perc: true, dur: 0.14, attack: 0.003 });
      } else if (tag === 'slap') {
        nz({ time: t, dur: 0.05, vel: v * 0.5, type: 'bandpass', freq: 1300, q: 1.4 });
        tone({ type: 'sine', freq: 255, time: t, vel: v * 0.4, perc: true, dur: 0.05, attack: 0.002 });
      } else {
        tone({ type: 'sine', freq: 238, glideFrom: 310, glideTime: 0.03, time: t, vel: v * 0.62, perc: true, dur: 0.075, attack: 0.003 });
        nz({ time: t, dur: 0.025, vel: v * 0.2, type: 'bandpass', freq: 880, q: 1.2 });
      }
      break;

    // ------------------------------------------------------------- strings
    case 'str-pluck':
      tone({ type: 'sawtooth', freq: f, time: t, dur: Math.min(0.55, Math.max(0.06, dur)), vel: v * 0.52, attack: 0.004, decay: 0.09, sustain: 0.32, release: 0.12, filt: { type: 'lowpass', freq: 2100, q: 1.2, freqEnd: 520, freqTime: 0.14 } });
      tone({ type: 'triangle', freq: f, time: t, dur: Math.min(0.5, Math.max(0.06, dur)), vel: v * 0.42, attack: 0.003, decay: 0.1, sustain: 0.25, release: 0.12 });
      break;
    case 'str-harp':
      partial(ctx, dest, f, t, v * 0.56, Math.min(0.6, 0.28 + dur * 0.15), 0.006);
      partial(ctx, dest, f * 2, t, v * 0.2, 0.16, 0.005);
      tone({ type: 'triangle', freq: f, time: t, dur: Math.min(0.5, Math.max(0.08, dur)), vel: v * 0.22, attack: 0.008, decay: 0.14, sustain: 0.25, release: 0.24 });
      break;
    case 'str-bowed':
      tone({ type: 'sawtooth', freq: f, time: t, dur: Math.min(1.6, dur), vel: v * 0.4, attack: 0.14, decay: 0.1, sustain: 0.76, release: 0.26, vibrato: { rate: 5, cents: 9, delay: 0.16 }, filt: { type: 'lowpass', freq: 1250, q: 0.8 } });
      tone({ type: 'sawtooth', freq: f, detune: 8, time: t, dur: Math.min(1.6, dur), vel: v * 0.22, attack: 0.18, decay: 0.1, sustain: 0.76, release: 0.26, filt: { type: 'lowpass', freq: 900, q: 0.7 } });
      break;
    case 'brass-horn':
      tone({ type: 'sawtooth', freq: f, time: t, dur: Math.min(1.4, dur), vel: v * 0.58, attack: 0.06, decay: 0.1, sustain: 0.78, release: 0.2, vibrato: { rate: 4.5, cents: 7, delay: 0.2 }, filt: { type: 'lowpass', freq: 480, q: 1.1, freqEnd: 1500, freqTime: 0.09 } });
      tone({ type: 'triangle', freq: f / 2, time: t, dur: Math.min(1.3, dur), vel: v * 0.24, attack: 0.07, decay: 0.1, sustain: 0.8, release: 0.2 });
      break;
    case 'brass-trumpet':
      tone({ type: 'sawtooth', freq: f, time: t, dur: Math.min(1.0, dur), vel: v * 0.46, attack: 0.028, decay: 0.07, sustain: 0.74, release: 0.11, vibrato: { rate: 6, cents: 8, delay: 0.16 }, filt: { type: 'lowpass', freq: 850, q: 1.6, freqEnd: 3200, freqTime: 0.045 } });
      tone({ type: 'square', freq: f, time: t, dur: Math.min(1.0, dur), vel: v * 0.16, attack: 0.03, decay: 0.06, sustain: 0.7, release: 0.1, filt: { type: 'lowpass', freq: 2600, q: 0.8 } });
      break;

    // ------------------------------------------------------------- woodwind
    case 'wind-flute':
      tone({ type: 'sine', freq: f, time: t, dur: Math.min(1.1, dur), vel: v * 0.66, attack: 0.045, decay: 0.06, sustain: 0.82, release: 0.14, vibrato: { rate: 5.2, cents: 12, delay: 0.1 } });
      tone({ type: 'triangle', freq: f * 2, time: t, dur: Math.min(1.0, dur), vel: v * 0.1, attack: 0.05, decay: 0.06, sustain: 0.7, release: 0.14 });
      nz({ time: t, dur: Math.min(0.22, dur + 0.05), vel: v * 0.07, type: 'bandpass', freq: 2600, q: 0.9, attack: 0.03 });
      break;
    case 'wind-reed':
      tone({ type: 'square', freq: f, time: t, dur: Math.min(1.0, dur), vel: v * 0.34, attack: 0.04, decay: 0.06, sustain: 0.76, release: 0.11, vibrato: { rate: 5.8, cents: 10, delay: 0.1 }, filt: { type: 'lowpass', freq: 2300, q: 1.4 } });
      tone({ type: 'triangle', freq: f, time: t, dur: Math.min(1.0, dur), vel: v * 0.26, attack: 0.045, decay: 0.06, sustain: 0.78, release: 0.11, filt: { type: 'bandpass', freq: 1500, q: 1.8 } });
      break;

    // ------------------------------------------------------------- synth / electronic
    case 'synth-lead':
      tone({ type: 'sawtooth', freq: f, time: t, dur: Math.min(0.9, dur), vel: v * 0.36, attack: 0.012, decay: 0.1, sustain: 0.62, release: 0.12, filt: { type: 'lowpass', freq: 3200, q: 1.2 } });
      tone({ type: 'sawtooth', freq: f, detune: 11, time: t, dur: Math.min(0.9, dur), vel: v * 0.26, attack: 0.016, decay: 0.1, sustain: 0.62, release: 0.12, filt: { type: 'lowpass', freq: 2400, q: 0.9 } });
      tone({ type: 'square', freq: f / 2, time: t, dur: Math.min(0.9, dur), vel: v * 0.14, attack: 0.012, decay: 0.1, sustain: 0.6, release: 0.12, filt: { type: 'lowpass', freq: 900 } });
      break;
    case 'synth-pad':
      tone({ type: 'sawtooth', freq: f, detune: -9, time: t, dur: Math.min(2.4, dur), vel: v * 0.24, attack: Math.min(0.4, Math.max(0.08, dur * 0.3)), decay: 0.2, sustain: 0.82, release: 0.7, filt: { type: 'lowpass', freq: 950, q: 0.9 } });
      tone({ type: 'sawtooth', freq: f, detune: 8, time: t, dur: Math.min(2.4, dur), vel: v * 0.24, attack: Math.min(0.45, Math.max(0.1, dur * 0.32)), decay: 0.2, sustain: 0.82, release: 0.75, filt: { type: 'lowpass', freq: 820, q: 0.8 } });
      tone({ type: 'sine', freq: f * 2, time: t, dur: Math.min(2.2, dur), vel: v * 0.07, attack: 0.5, decay: 0.2, sustain: 0.7, release: 0.6 });
      break;
    case 'synth-arp':
      tone({ type: 'square', freq: f, time: t, dur: Math.min(0.4, Math.max(0.05, dur)), vel: v * 0.42, attack: 0.004, decay: 0.07, sustain: 0.28, release: 0.08, filt: { type: 'lowpass', freq: 2500, q: 2.2, freqEnd: 1400, freqTime: 0.12 } });
      tone({ type: 'sawtooth', freq: f, detune: 6, time: t, dur: Math.min(0.35, Math.max(0.05, dur)), vel: v * 0.2, attack: 0.004, decay: 0.06, sustain: 0.2, release: 0.07, filt: { type: 'lowpass', freq: 1800 } });
      break;
    case 'elec-blip':
      tone({ type: 'square', freq: f, glideFrom: f * 1.7, glideTime: 0.03, time: t, vel: v * 0.4, perc: true, dur: 0.08, attack: 0.003, filt: { type: 'lowpass', freq: 3600 } });
      break;
    case 'elec-bell':
      tone({ type: 'sine', freq: f, time: t, vel: v * 0.6, perc: true, dur: 0.48, attack: 0.004, fm: { ratio: 3.5, index: 2.1, decay: 0.16 } });
      partial(ctx, dest, f * 2, t, v * 0.18, 0.24, 0.004);
      partial(ctx, dest, f * 4.2, t, v * 0.06, 0.08, 0.003);
      break;
    case 'exp-noise':
      nz({ time: t, dur: 0.14, vel: v * 0.36, type: 'bandpass', freq: 420, freqEnd: 3400, q: 2.4, attack: 0.02 });
      break;
    case 'exp-bubble':
      tone({ type: 'sine', freq: f * 1.5, glideFrom: f * 0.55, glideTime: 0.06, time: t, vel: v * 0.5, perc: true, dur: 0.085, attack: 0.004 });
      break;
    case 'exp-theremin':
      tone({ type: 'sine', freq: f, glideFrom: f * 0.86, glideTime: 0.13, time: t, dur: Math.min(1.2, dur), vel: v * 0.5, attack: 0.08, decay: 0.08, sustain: 0.8, release: 0.22, vibrato: { rate: 6, cents: 38, delay: 0.05 } });
      break;

    // ------------------------------------------------------------- special
    case 'special-halo':
      tone({ type: 'sine', freq: f, time: t, dur: Math.min(2.0, dur), vel: v * 0.44, attack: 0.12, decay: 0.3, sustain: 0.72, release: 0.9, vibrato: { rate: 3.8, cents: 6, delay: 0.2 } });
      tone({ type: 'sine', freq: f * 1.5, time: t, dur: Math.min(2.0, dur), vel: v * 0.22, attack: 0.16, decay: 0.3, sustain: 0.7, release: 0.9, vibrato: { rate: 4.2, cents: 6, delay: 0.25 } });
      tone({ type: 'triangle', freq: f * 2, time: t, dur: Math.min(1.8, dur), vel: v * 0.12, attack: 0.2, decay: 0.3, sustain: 0.6, release: 0.8 });
      break;
    case 'special-gong':
      partial(ctx, dest, f, t, v * 0.52, 2.2, 0.005, 'sine');
      partial(ctx, dest, f * 1.48, t, v * 0.26, 1.7, 0.005, 'sine');
      partial(ctx, dest, f * 2.1, t, v * 0.18, 1.2, 0.004, 'sine');
      partial(ctx, dest, f * 2.9, t, v * 0.12, 0.8, 0.004, 'sine');
      partial(ctx, dest, f * 0.5, t, v * 0.3, 2.4, 0.01, 'sine');
      nz({ time: t, dur: 0.22, vel: v * 0.2, type: 'lowpass', freq: 320, q: 0.8, attack: 0.008 });
      break;
    case 'special-chime':
      partial(ctx, dest, f, t, v * 0.46, 0.58, 0.003, 'sine');
      partial(ctx, dest, f * 2.76, t, v * 0.2, 0.24, 0.002, 'sine');
      partial(ctx, dest, f * 5.4, t, v * 0.09, 0.1, 0.002, 'sine');
      break;
    case 'special-drone':
      tone({ type: 'sawtooth', freq: f, time: t, dur: Math.min(2.6, dur), vel: v * 0.34, attack: Math.min(0.5, Math.max(0.1, dur * 0.3)), decay: 0.2, sustain: 0.86, release: 0.9, filt: { type: 'lowpass', freq: 380, q: 0.9 } });
      tone({ type: 'sine', freq: f / 2, time: t, dur: Math.min(2.6, dur), vel: v * 0.38, attack: Math.min(0.45, Math.max(0.1, dur * 0.3)), decay: 0.2, sustain: 0.88, release: 0.9 });
      break;
    case 'special-crystal':
      tone({ type: 'sine', freq: f, time: t, vel: v * 0.46, perc: true, dur: 0.42, attack: 0.003, fm: { ratio: 7, index: 1.3, decay: 0.1 } });
      partial(ctx, dest, f * 2, t, v * 0.2, 0.22, 0.003);
      partial(ctx, dest, f * 3.02, t, v * 0.09, 0.12, 0.003);
      break;
    case 'special-cosmic':
      tone({ type: 'sine', freq: f, detune: 7, time: t, dur: Math.min(2.4, dur), vel: v * 0.34, attack: Math.min(0.48, Math.max(0.1, dur * 0.3)), decay: 0.2, sustain: 0.82, release: 1.0 });
      tone({ type: 'sine', freq: f, detune: -7, time: t, dur: Math.min(2.4, dur), vel: v * 0.34, attack: Math.min(0.52, Math.max(0.1, dur * 0.32)), decay: 0.2, sustain: 0.82, release: 1.0 });
      tone({ type: 'triangle', freq: f * 2, detune: 4, time: t, dur: Math.min(2.0, dur), vel: v * 0.1, attack: 0.5, decay: 0.2, sustain: 0.6, release: 0.8, vibrato: { rate: 0.8, cents: 18, delay: 0 } });
      break;
    default:
      return false;
  }
  return true;
}
