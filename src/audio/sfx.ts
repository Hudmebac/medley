// Helios: Medley - short UI / gameplay sound effects, fully synthesized.
import type { SfxName } from '../core/types';
import { clamp } from '../core/rng';
import { getNoise, playNoise, playTone, type SynthHost } from './synth';

export function playSfxSynth(host: SynthHost, dest: AudioNode, name: SfxName, opts?: { pan?: number; pitch?: number }): void {
  const ctx = host.ctx;
  const noise = getNoise(ctx);
  const t0 = ctx.currentTime + 0.004;
  const pm = clamp(opts?.pitch ?? 1, 0.5, 2);

  let target: AudioNode = dest;
  let panner: StereoPannerNode | null = null;
  if (opts?.pan && typeof ctx.createStereoPanner === 'function') {
    panner = ctx.createStereoPanner();
    panner.pan.value = clamp(opts.pan, -1, 1);
    panner.connect(dest);
    target = panner;
    window.setTimeout(() => { try { panner?.disconnect(); } catch { /* gone */ } }, 2500);
  }

  const tone = (o: Parameters<typeof playTone>[2]) => playTone(ctx, target, o);
  const nz = (o: Parameters<typeof playNoise>[3]) => playNoise(ctx, noise, target, o);
  const ping = (freq: number, at: number, vel: number, decay = 0.14, type: OscillatorType = 'sine') =>
    tone({ type, freq: freq * pm, time: t0 + at, vel, perc: true, dur: decay, attack: 0.003 });

  switch (name) {
    case 'click':
      ping(920, 0, 0.18, 0.035, 'triangle');
      nz({ time: t0, dur: 0.012, vel: 0.1, type: 'highpass', freq: 5000 });
      break;
    case 'confirm':
      ping(660, 0, 0.24, 0.09, 'triangle');
      ping(990, 0.075, 0.24, 0.14, 'triangle');
      break;
    case 'cancel':
      ping(520, 0, 0.2, 0.07, 'triangle');
      ping(390, 0.065, 0.18, 0.1, 'triangle');
      break;
    case 'error':
      tone({ type: 'square', freq: 155 * pm, time: t0, vel: 0.16, perc: true, dur: 0.13, filt: { type: 'lowpass', freq: 720 } });
      tone({ type: 'square', freq: 124 * pm, time: t0 + 0.09, vel: 0.14, perc: true, dur: 0.13, filt: { type: 'lowpass', freq: 620 } });
      break;
    case 'coin':
      ping(1320, 0, 0.22, 0.09, 'triangle');
      ping(1760, 0.06, 0.24, 0.16, 'triangle');
      ping(2637, 0.06, 0.08, 0.08);
      break;
    case 'gem':
      [1568, 2093, 2637, 3136].forEach((f, i) => ping(f, i * 0.042, 0.17, 0.13));
      nz({ time: t0 + 0.05, dur: 0.2, vel: 0.05, type: 'highpass', freq: 7000, attack: 0.02 });
      break;
    case 'feed':
      tone({ type: 'sine', freq: 300 * pm, glideFrom: 560 * pm, glideTime: 0.07, time: t0, vel: 0.3, perc: true, dur: 0.08 });
      tone({ type: 'sine', freq: 240 * pm, glideFrom: 440 * pm, glideTime: 0.07, time: t0 + 0.11, vel: 0.26, perc: true, dur: 0.08 });
      break;
    case 'place':
      tone({ type: 'sine', freq: 66, glideFrom: 130, glideTime: 0.05, time: t0, vel: 0.42, perc: true, dur: 0.16 });
      ping(470, 0.02, 0.18, 0.05, 'triangle');
      nz({ time: t0, dur: 0.04, vel: 0.14, type: 'lowpass', freq: 900 });
      break;
    case 'hatch':
      nz({ time: t0, dur: 0.05, vel: 0.22, type: 'bandpass', freq: 1900, q: 1.2 });
      [523, 659, 784, 1047].forEach((f, i) => ping(f, 0.08 + i * 0.065, 0.22, 0.2, i % 2 ? 'triangle' : 'sine'));
      nz({ time: t0 + 0.3, dur: 0.22, vel: 0.05, type: 'highpass', freq: 6500, attack: 0.02 });
      break;
    case 'discover':
      [523, 659, 784, 1047, 1319].forEach((f, i) => {
        tone({ type: 'sawtooth', freq: f * pm, time: t0 + i * 0.085, vel: 0.2, dur: 0.32, attack: 0.015, decay: 0.08, sustain: 0.6, release: 0.3, filt: { type: 'lowpass', freq: 2600, q: 1.2 } });
      });
      [1047, 1319, 1568].forEach((f, i) => ping(f, 0.45 + i * 0.05, 0.16, 0.3));
      tone({ type: 'sine', freq: 65, glideFrom: 110, glideTime: 0.08, time: t0, vel: 0.4, perc: true, dur: 0.4 });
      nz({ time: t0 + 0.4, dur: 0.5, vel: 0.055, type: 'highpass', freq: 6000, attack: 0.05 });
      break;
    case 'levelup':
      [392, 523, 659, 784, 1047].forEach((f, i) => ping(f, i * 0.065, 0.22, 0.18, 'triangle'));
      ping(1568, 0.34, 0.14, 0.3);
      break;
    case 'quest':
      tone({ type: 'sine', freq: 988 * pm, time: t0, vel: 0.28, perc: true, dur: 0.4, fm: { ratio: 3.5, index: 1.6, decay: 0.15 } });
      tone({ type: 'sine', freq: 1319 * pm, time: t0 + 0.1, vel: 0.28, perc: true, dur: 0.5, fm: { ratio: 3.5, index: 1.6, decay: 0.18 } });
      ping(784, 0.2, 0.18, 0.35, 'triangle');
      break;
    case 'star':
      ping(2637, 0, 0.2, 0.2, 'triangle');
      ping(3520, 0.04, 0.14, 0.24);
      ping(2093, 0.09, 0.12, 0.3);
      break;
    case 'travel':
      nz({ time: t0, dur: 0.55, vel: 0.2, type: 'bandpass', freq: 320, freqEnd: 2800, q: 1.4, attack: 0.2 });
      ping(392, 0.1, 0.16, 0.3, 'triangle');
      ping(587, 0.28, 0.2, 0.36, 'triangle');
      ping(784, 0.46, 0.16, 0.3);
      break;
    case 'pop':
      tone({ type: 'sine', freq: 380 * pm, glideFrom: 780 * pm, glideTime: 0.035, time: t0, vel: 0.3, perc: true, dur: 0.06 });
      break;
    case 'evolve':
      tone({ type: 'sawtooth', freq: 880 * pm, glideFrom: 220 * pm, glideTime: 0.45, time: t0, vel: 0.2, dur: 0.5, attack: 0.05, decay: 0.1, sustain: 0.7, release: 0.3, filt: { type: 'lowpass', freq: 600, freqEnd: 3600, freqTime: 0.45, q: 2 } });
      [523, 784, 1047, 1568].forEach((f, i) => ping(f, 0.38 + i * 0.06, 0.2, 0.35));
      nz({ time: t0, dur: 0.55, vel: 0.07, type: 'bandpass', freq: 1200, freqEnd: 5200, q: 1.2, attack: 0.3 });
      tone({ type: 'sine', freq: 130, time: t0, vel: 0.36, perc: true, dur: 0.35 });
      break;
    case 'gift':
      nz({ time: t0, dur: 0.04, vel: 0.2, type: 'bandpass', freq: 1500, q: 1.2 });
      [523, 659, 880, 1175].forEach((f, i) => ping(f, 0.05 + i * 0.055, 0.2, 0.18, 'triangle'));
      ping(1760, 0.3, 0.12, 0.28);
      break;
    case 'unlock':
      ping(1250, 0, 0.2, 0.045, 'triangle');
      ping(1650, 0.06, 0.18, 0.06, 'triangle');
      [659, 988, 1319].forEach((f, i) => tone({ type: 'sine', freq: f * pm, time: t0 + 0.12 + i * 0.02, vel: 0.16, dur: 0.3, attack: 0.01, decay: 0.08, sustain: 0.6, release: 0.3 }));
      break;
    default:
      ping(880, 0, 0.16, 0.05, 'triangle');
  }
}
