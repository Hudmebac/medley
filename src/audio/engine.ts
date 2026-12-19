// Helios: Medley - real-time layered music engine (Web Audio, procedural synthesis).
import type {
  ChannelKind, ChannelSpec, ChannelState, EvolutionStage, IslandMusicContext, MusicSnapshot,
  MusicThemeId, SfxName,
} from '../core/types';
import type { MusicEngineLike } from '../core/services';
import { clamp } from '../core/rng';
import {
  bucketEvents, generateAmbience, generateCreaturePattern, generateExtraBacking, generateThemePattern, HARMONY_INTERVALS,
  snapToScale, swingOffsetSteps, THEME_META, UNPITCHED_VOICES, type NoteEvent, type PatternLoop, type ScaleName,
} from './patterns';
import { createNoiseBuffer, triggerVoice, type SynthHost } from './synth';
import { playSfxSynth } from './sfx';

const BASE_GAIN: Record<ChannelKind, number> = { creature: 0.6, backing: 0.5, ambient: 0.22 };
const LOOKAHEAD = 0.12;
const TICK_MS = 25;
const STEPS_PER_BAR = 16;
const MAX_ACTIVE_NOTES = 48;
const NOTE_WINDOW_MS = 170;

interface Runtime {
  id: string;
  spec: ChannelSpec;
  state: ChannelState;
  gain: GainNode | null;
  panner: StereoPannerNode | null;
  pattern: PatternLoop | null;
  buckets: Map<number, NoteEvent[]> | null;
  patternKey: string;
  dead: boolean;
  preview: boolean;
}

interface CachedPattern {
  pattern: PatternLoop;
  buckets: Map<number, NoteEvent[]>;
}

type PitchCtx = { root: number; scale: ScaleName };

const nowMs = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export class MusicEngine implements MusicEngineLike {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private host: SynthHost | null = null;
  private channels = new Map<string, Runtime>();
  private previewCh: Runtime | null = null;
  private info: IslandMusicContext = { islandId: 'verdant', theme: 'tropical', bpm: 104, root: 60, scale: 'major', backing: 0.7 };
  private masterVolume = 0.9;
  private musicVolume = 0.8;
  private sfxVolume = 0.8;
  private paused = false;
  private started = false;
  private timer: number | null = null;
  private previewTimer: number | null = null;
  private themeTimer: number | null = null;
  private nextStepTime = 0;
  private steps = 0;
  private lastStepTime = 0;
  private lastStepIndex = 0;
  private subs = new Set<(snap: MusicSnapshot) => void>();
  private previewDuck = false;
  private previewCreatureUntil = -1;
  private themeOverride: { theme: MusicThemeId; bpm: number; root: number; scale: ScaleName; untilStep: number } | null = null;
  private noteTimes: number[] = [];
  private lastSfxAt = new Map<string, number>();
  private lastEmitMs = 0;
  private themePatterns = new Map<string, CachedPattern>();
  private extraPatterns = new Map<string, CachedPattern>();
  private ambPatterns = new Map<string, CachedPattern>();
  private extraBackingCount = 0;
  private onVisibility = (): void => {
    if (typeof document !== 'undefined' && !document.hidden && this.ctx && this.ctx.state === 'suspended' && this.started) {
      this.ctx.resume().catch(() => undefined);
    }
  };
  private disposed = false;

  // --------------------------------------------------------------- public API

  get isUnlocked(): boolean {
    return this.ctx !== null;
  }

  get isRunning(): boolean {
    return !!this.ctx && this.timer !== null && this.ctx.state === 'running';
  }

  async unlock(): Promise<void> {
    if (this.disposed) return;
    if (!this.ctx) {
      const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      const AC = w.AudioContext ?? w.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC({ latencyHint: 'interactive' });
      this.ctx = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = clamp(this.masterVolume, 0, 1);
      this.masterGain.connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.paused ? 0 : clamp(this.musicVolume, 0, 1);
      this.musicBus.connect(this.masterGain);
      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = clamp(this.sfxVolume, 0, 1);
      this.sfxGain.connect(this.masterGain);
      this.host = { ctx, noise: createNoiseBuffer(ctx) };
      for (const rt of this.channels.values()) this.attachBus(rt);
      ctx.addEventListener?.('statechange', () => this.emit(true));
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility);
      this.nextStepTime = ctx.currentTime + 0.1;
      this.steps = 0;
    }
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch { /* needs a user gesture */ }
    }
    if (this.timer === null) this.timer = window.setInterval(this.tick, TICK_MS);
    if (!this.started) {
      this.started = true;
      this.nextStepTime = this.ctx.currentTime + 0.08;
    }
    this.applyAllGains();
    this.emit(true);
  }

  setMasterVolume(v: number): void {
    this.masterVolume = clamp(v, 0, 1);
    if (this.ctx && this.masterGain) this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.03);
    this.emit(true);
  }

  setMusicVolume(v: number): void {
    this.musicVolume = clamp(v, 0, 1);
    this.updateMusicBus(0.05);
    this.emit(true);
  }

  setSfxVolume(v: number): void {
    this.sfxVolume = clamp(v, 0, 1);
    if (this.ctx && this.sfxGain) this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
    this.emit(true);
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.endPreview();
      this.updateMusicBus(0.12);
    } else {
      if (this.ctx) {
        // Resume cleanly on the next bar boundary.
        this.steps = Math.ceil(this.steps / STEPS_PER_BAR) * STEPS_PER_BAR;
        this.nextStepTime = this.ctx.currentTime + 0.06;
      }
      this.updateMusicBus(0.1);
    }
    this.emit(true);
  }

  setContext(ctx: IslandMusicContext): void {
    if (!ctx) return;
    this.info = {
      islandId: ctx.islandId,
      theme: ctx.theme,
      bpm: clamp(ctx.bpm, 50, 200),
      root: clamp(Math.round(ctx.root), 36, 96),
      scale: ctx.scale,
      backing: clamp(ctx.backing, 0, 1),
      swing: ctx.swing === undefined ? undefined : clamp(ctx.swing, 0, 0.4),
    };
    this.emit(true);
  }

  setChannels(specs: ChannelSpec[]): void {
    const full: ChannelSpec[] = [];
    const seen = new Set<string>();
    for (const s of specs ?? []) {
      if (!s || !s.id || seen.has(s.id)) continue;
      seen.add(s.id);
      full.push(s);
    }
    if (!full.some((s) => s.kind === 'backing')) full.unshift({ id: 'backing', name: 'Backing Band', kind: 'backing' });
    if (!full.some((s) => s.kind === 'ambient')) full.push({ id: 'ambient', name: 'Island Ambience', kind: 'ambient' });

    const next = new Map<string, Runtime>();
    for (const spec of full) {
      const existing = this.channels.get(spec.id);
      if (existing && existing.spec.kind === spec.kind) {
        const prevMusic = existing.spec.music;
        const changed = prevMusic !== spec.music || existing.spec.stage !== spec.stage;
        existing.spec = spec;
        existing.state.name = spec.name;
        if (changed) existing.patternKey = '';
        next.set(spec.id, existing);
      } else {
        if (existing) this.retire(existing);
        const rt = this.makeRuntime(spec, { id: spec.id, name: spec.name, kind: spec.kind, mute: false, solo: false, volume: 1, pan: 0 }, false);
        next.set(spec.id, rt);
      }
    }
    for (const [id, rt] of this.channels) if (!next.has(id)) this.retire(rt);
    this.channels = next;
    this.extraBackingCount = [...next.values()].filter((r) => r.spec.kind === 'backing' && r.id !== 'backing').length;
    this.applyAllGains();
    this.emit(true);
  }

  updateChannel(id: string, patch: Partial<Pick<ChannelState, 'mute' | 'solo' | 'volume' | 'pan'>>): void {
    const rt = this.channels.get(id);
    if (!rt) return;
    if (typeof patch.mute === 'boolean') rt.state.mute = patch.mute;
    if (typeof patch.solo === 'boolean') rt.state.solo = patch.solo;
    if (typeof patch.volume === 'number') rt.state.volume = clamp(patch.volume, 0, 1.5);
    if (typeof patch.pan === 'number') rt.state.pan = clamp(patch.pan, -1, 1);
    this.applyAllGains();
    this.emit(true);
  }

  playSfx(name: SfxName, opts?: { pan?: number; pitch?: number }): void {
    const ctx = this.ctx;
    if (!ctx || !this.host || !this.sfxGain || this.disposed) return;
    if (ctx.state !== 'running') return;
    const now = nowMs();
    const last = this.lastSfxAt.get(name) ?? -1000;
    if (now - last < 30) return;
    this.lastSfxAt.set(name, now);
    try {
      playSfxSynth(this.host, this.sfxGain, name, opts);
    } catch { /* audio failure must never break gameplay */ }
  }

  previewCreature(speciesId: string, music: ChannelSpec['music'], stage: EvolutionStage = 0, harmony?: ChannelSpec['harmony']): void {
    const ctx = this.ctx;
    if (!ctx || !music || this.disposed) return;
    this.endPreview();
    const spec: ChannelSpec = { id: `preview:${speciesId}`, name: speciesId, kind: 'creature', music, stage, harmony };
    const rt = this.makeRuntime(spec, { id: spec.id, name: speciesId, kind: 'creature', mute: false, solo: false, volume: 1.2, pan: 0 }, true);
    this.previewCh = rt;
    this.previewDuck = true;
    this.previewCreatureUntil = this.steps + 32;
    this.applyAllGains();

    const eff = this.effectiveContext();
    const stepDur = 60 / eff.bpm / 4;
    if (this.previewTimer !== null) window.clearTimeout(this.previewTimer);
    const token = rt;
    this.previewTimer = window.setTimeout(() => {
      if (this.previewCh === token) this.endPreview();
    }, (32 * stepDur + 0.4) * 1000);

    if (this.paused || ctx.state !== 'running' || this.timer === null) {
      this.runInterlude('creature', eff, 2);
    }
    this.emit(true);
  }

  previewTheme(theme: MusicThemeId, root: number, scale: ScaleName, bpm: number): void {
    const ctx = this.ctx;
    if (!ctx || this.disposed) return;
    const eff: IslandMusicContext = { ...this.info, theme, root: clamp(Math.round(root), 36, 96), scale, bpm: clamp(bpm, 50, 200) };
    this.themeOverride = { theme: eff.theme, bpm: eff.bpm, root: eff.root, scale: eff.scale, untilStep: this.steps + 64 };
    const stepDur = 60 / eff.bpm / 4;
    if (this.themeTimer !== null) window.clearTimeout(this.themeTimer);
    this.themeTimer = window.setTimeout(() => {
      if (this.themeOverride) {
        this.themeOverride = null;
        this.emit(true);
      }
    }, (64 * stepDur + 0.4) * 1000);
    if (this.paused || ctx.state !== 'running' || this.timer === null) {
      this.runInterlude('theme', eff, 4);
    }
    this.emit(true);
  }

  getSnapshot(): MusicSnapshot {
    const eff = this.effectiveContext();
    const ctx = this.ctx;
    const running = !!ctx && ctx.state === 'running' && this.timer !== null;
    const stepDur = 60 / eff.bpm / 4;
    let stepInBar = this.steps % STEPS_PER_BAR;
    let bar = Math.floor(this.steps / STEPS_PER_BAR);
    let frac = 0;
    if (running && !this.paused) {
      const last = this.lastStepIndex;
      bar = Math.floor(last / STEPS_PER_BAR);
      stepInBar = ((last % STEPS_PER_BAR) + STEPS_PER_BAR) % STEPS_PER_BAR;
      frac = clamp((ctx!.currentTime - this.lastStepTime) / stepDur, 0, 1);
    }
    const beatFloat = clamp((stepInBar + frac) / 4, 0, 3.9999);
    return {
      running,
      paused: this.paused,
      theme: eff.theme,
      bpm: eff.bpm,
      bar,
      beat: Math.floor(beatFloat),
      beatFloat,
      channels: [...this.channels.values()].map((r) => ({ ...r.state })),
      masterVolume: this.masterVolume,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
    };
  }

  subscribe(cb: (snap: MusicSnapshot) => void): () => void {
    this.subs.add(cb);
    return () => { this.subs.delete(cb); };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.timer !== null) window.clearInterval(this.timer);
    if (this.previewTimer !== null) window.clearTimeout(this.previewTimer);
    if (this.themeTimer !== null) window.clearTimeout(this.themeTimer);
    this.timer = null;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility);
    this.subs.clear();
    try {
      for (const rt of this.channels.values()) { rt.gain?.disconnect(); rt.panner?.disconnect(); }
      this.channels.clear();
      this.previewCh?.gain?.disconnect();
      this.previewCh?.panner?.disconnect();
      this.previewCh = null;
      this.masterGain?.disconnect();
      this.musicBus?.disconnect();
      this.sfxGain?.disconnect();
      this.ctx?.close().catch(() => undefined);
    } catch { /* ignore */ }
    this.ctx = null;
    this.host = null;
  }

  // --------------------------------------------------------------- internals

  private makeRuntime(spec: ChannelSpec, state: ChannelState, preview: boolean): Runtime {
    const rt: Runtime = { id: spec.id, spec, state, gain: null, panner: null, pattern: null, buckets: null, patternKey: '', dead: false, preview };
    if (this.ctx) this.attachBus(rt);
    return rt;
  }

  private attachBus(rt: Runtime): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus || rt.gain) return;
    rt.gain = ctx.createGain();
    rt.gain.gain.value = 0;
    rt.panner = ctx.createStereoPanner();
    rt.panner.pan.value = rt.state.pan;
    rt.gain.connect(rt.panner);
    rt.panner.connect(this.musicBus);
  }

  private retire(rt: Runtime): void {
    rt.dead = true;
    const ctx = this.ctx;
    if (ctx && rt.gain && rt.panner) {
      const g = rt.gain;
      const p = rt.panner;
      try {
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      } catch { /* ignore */ }
      window.setTimeout(() => { try { g.disconnect(); p.disconnect(); } catch { /* gone */ } }, 220);
    }
    rt.gain = null;
    rt.panner = null;
    rt.pattern = null;
    rt.buckets = null;
  }

  private anySolo(): boolean {
    for (const rt of this.channels.values()) if (rt.state.solo) return true;
    return false;
  }

  private targetGain(rt: Runtime): number {
    if (rt.dead) return 0;
    const s = rt.state;
    if (s.mute) return 0;
    const solo = this.anySolo();
    if (solo && !s.solo) return 0;
    let g = BASE_GAIN[s.kind] * clamp(s.volume, 0, 1.5);
    if (this.previewDuck && rt !== this.previewCh) {
      if (rt.preview) return 0;
      if (s.kind === 'backing') g *= rt.id === 'backing' ? 0.4 : 0.25;
      else if (s.kind === 'ambient') g *= 0.3;
      else g = 0;
    }
    return g;
  }

  private applyAllGains(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const apply = (rt: Runtime | null): void => {
      if (!rt || !rt.gain) return;
      try {
        rt.gain.gain.setTargetAtTime(this.targetGain(rt), t, 0.03);
        if (rt.panner) rt.panner.pan.setTargetAtTime(clamp(rt.state.pan, -1, 1), t, 0.03);
      } catch { /* ignore */ }
    };
    for (const rt of this.channels.values()) apply(rt);
    apply(this.previewCh);
  }

  private updateMusicBus(timeConstant: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    try {
      this.musicBus.gain.setTargetAtTime(this.paused ? 0 : clamp(this.musicVolume, 0, 1), ctx.currentTime, timeConstant);
    } catch { /* ignore */ }
  }

  private effectiveContext(): IslandMusicContext {
    const o = this.themeOverride;
    if (!o) return this.info;
    if (this.steps >= o.untilStep && !this.paused) {
      this.themeOverride = null;
      return this.info;
    }
    if (o.untilStep < -1e9) return this.info;
    return { ...this.info, theme: o.theme, bpm: o.bpm, root: o.root, scale: o.scale };
  }

  private backingIntensity(eff: IslandMusicContext): number {
    return clamp(eff.backing + this.extraBackingCount * 0.15, 0, 1.3);
  }

  private getThemePattern(theme: MusicThemeId, pc: PitchCtx): CachedPattern {
    const key = `${theme}|${pc.root}|${pc.scale}`;
    let c = this.themePatterns.get(key);
    if (!c) {
      const pattern = generateThemePattern(theme, pc);
      c = { pattern, buckets: bucketEvents(pattern) };
      if (this.themePatterns.size > 120) this.themePatterns.clear();
      this.themePatterns.set(key, c);
    }
    return c;
  }

  private getExtraPattern(name: string, pc: PitchCtx): CachedPattern {
    const key = `${name}|${pc.root}|${pc.scale}`;
    let c = this.extraPatterns.get(key);
    if (!c) {
      const pattern = generateExtraBacking(name, pc);
      c = { pattern, buckets: bucketEvents(pattern) };
      if (this.extraPatterns.size > 120) this.extraPatterns.clear();
      this.extraPatterns.set(key, c);
    }
    return c;
  }

  private getAmbiencePattern(theme: MusicThemeId, pc: PitchCtx): CachedPattern {
    const key = `${theme}|${pc.root}|${pc.scale}`;
    let c = this.ambPatterns.get(key);
    if (!c) {
      const pattern = generateAmbience(theme, pc);
      c = { pattern, buckets: bucketEvents(pattern) };
      if (this.ambPatterns.size > 60) this.ambPatterns.clear();
      this.ambPatterns.set(key, c);
    }
    return c;
  }

  private ensureCreaturePattern(rt: Runtime, eff: IslandMusicContext): void {
    const m = rt.spec.music;
    if (!m) { rt.pattern = null; rt.buckets = null; return; }
    const stage = rt.spec.stage ?? 0;
    const key = `${m.voice}|${m.role}|${m.register}|${m.density}|${m.seed}|${m.transpose ?? 0}|${eff.root}|${eff.scale}|${stage}`;
    if (rt.patternKey === key && rt.buckets) return;
    const pattern = generateCreaturePattern(m, { root: eff.root, scale: eff.scale }, stage);
    rt.pattern = pattern;
    rt.buckets = bucketEvents(pattern);
    rt.patternKey = key;
  }

  private reserveVoice(unlimited: boolean): boolean {
    const now = nowMs();
    // prune old timestamps
    while (this.noteTimes.length > 0 && now - this.noteTimes[0] > NOTE_WINDOW_MS) this.noteTimes.shift();
    if (unlimited) return true;
    if (this.noteTimes.length >= MAX_ACTIVE_NOTES) return false;
    this.noteTimes.push(now);
    return true;
  }

  private scheduleBucket(rt: Runtime, cached: CachedPattern, virtualStep: number, time: number, stepDur: number, swing: number, eff: IslandMusicContext, isBacking: boolean, gainMul = 1, unlimited = false): void {
    const host = this.host;
    if (!host || !rt.gain || rt.dead) return;
    const loopSteps = cached.pattern.steps;
    const local = ((virtualStep % loopSteps) + loopSteps) % loopSteps;
    const evs = cached.buckets.get(local);
    if (!evs) return;
    const t = time + swingOffsetSteps(local, swing) * stepDur;
    const hasSolo = this.anySolo();
    const silentByMix = rt.state.mute || (hasSolo && !rt.state.solo) || (this.previewDuck && !rt.preview && rt.spec.kind === 'creature');
    if (silentByMix) return;
    const intensity = isBacking ? clamp(0.42 + 0.7 * this.backingIntensity(eff), 0, 1.25) : 1;
    const previewQuiet = this.previewDuck && isBacking ? 0.55 : 1;
    for (const e of evs) {
      let vel = e.vel * intensity * gainMul * previewQuiet;
      if (e.layer === 2 && rt.spec.stage !== undefined && rt.spec.stage < 4) continue;
      if (vel < 0.04) continue;
      if (!this.reserveVoice(unlimited)) continue;
      const voice = e.voice ?? rt.spec.music?.voice;
      if (!voice) continue;
      const durSec = clamp(e.dur, 0.2, 16) * stepDur;
      try {
        triggerVoice(host, rt.gain, voice, { midi: e.midi, time: t, dur: durSec, vel: clamp(vel, 0.02, 1.2), tag: e.tag });
      } catch { /* never let audio break the game */ }
      // Harmony: a second, softer note above the line, kept in the island scale.
      // Drum and noise voices get a soft rhythm echo instead (half a step later).
      const harmony = rt.spec.harmony;
      if (harmony && this.reserveVoice(unlimited)) {
        if (UNPITCHED_VOICES.has(voice)) {
          try {
            triggerVoice(host, rt.gain, voice, { midi: e.midi, time: t + stepDur * 0.5, dur: durSec, vel: clamp(vel * 0.42, 0.02, 1.2), tag: e.tag });
          } catch { /* never let audio break the game */ }
        } else {
          const iv = HARMONY_INTERVALS[harmony] ?? 4;
          const hMidi = snapToScale(e.midi + iv, eff.root, eff.scale);
          if (hMidi !== e.midi) {
            try {
              triggerVoice(host, rt.gain, voice, { midi: hMidi, time: t, dur: durSec, vel: clamp(vel * 0.5, 0.02, 1.2), tag: e.tag });
            } catch { /* never let audio break the game */ }
          }
        }
      }
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number, eff: IslandMusicContext): void {
    const pc: PitchCtx = { root: eff.root, scale: eff.scale };
    const swing = eff.swing ?? THEME_META[eff.theme]?.swing ?? 0;
    const previewing = this.previewDuck;
    for (const rt of this.channels.values()) {
      if (!rt.gain || rt.dead) continue;
      if (rt.state.mute) continue;
      if (previewing && rt.spec.kind === 'creature') continue;
      switch (rt.spec.kind) {
        case 'creature': {
          this.ensureCreaturePattern(rt, eff);
          if (rt.pattern && rt.buckets) {
            this.scheduleBucket(rt, { pattern: rt.pattern, buckets: rt.buckets }, step, time, stepDur, swing, eff, false);
          }
          break;
        }
        case 'backing': {
          const cached = rt.id === 'backing' ? this.getThemePattern(eff.theme, pc) : this.getExtraPattern(rt.spec.name, pc);
          this.scheduleBucket(rt, cached, step, time, stepDur, swing, eff, true);
          break;
        }
        case 'ambient': {
          const cached = this.getAmbiencePattern(eff.theme, pc);
          this.scheduleBucket(rt, cached, step, time, stepDur, swing, eff, false);
          break;
        }
      }
    }
    // Preview creature channel (auditioned alone over a quiet backing bed).
    if (previewing && this.previewCh && this.previewCh.gain && step < this.previewCreatureUntil) {
      this.ensureCreaturePattern(this.previewCh, eff);
      if (this.previewCh.pattern && this.previewCh.buckets) {
        this.scheduleBucket(this.previewCh, { pattern: this.previewCh.pattern, buckets: this.previewCh.buckets }, step, time, stepDur, swing, eff, false, 1.1);
      }
    }
  }

  private tick = (): void => {
    const ctx = this.ctx;
    if (!ctx || !this.host || this.disposed) return;
    if (this.paused || ctx.state !== 'running') {
      this.maybeEmit(nowMs());
      return;
    }
    const eff = this.effectiveContext();
    const stepDur = 60 / clamp(eff.bpm, 50, 200) / 4;
    const now = ctx.currentTime;
    if (this.nextStepTime <= 0) this.nextStepTime = now + 0.08;
    if (this.nextStepTime < now - 0.25) {
      // Tab was throttled or the clock jumped: skip ahead, never burst past notes.
      const skip = Math.ceil((now - this.nextStepTime) / stepDur);
      this.steps += skip;
      this.nextStepTime += skip * stepDur;
    }
    let guard = 0;
    while (this.nextStepTime < now + LOOKAHEAD && guard++ < 8) {
      this.scheduleStep(this.steps, this.nextStepTime, stepDur, eff);
      this.lastStepTime = this.nextStepTime;
      this.lastStepIndex = this.steps;
      this.steps++;
      this.nextStepTime += stepDur;
    }
    if (this.previewDuck && this.steps >= this.previewCreatureUntil) this.endPreview();
    this.maybeEmit(nowMs());
  };

  private endPreview(): void {
    if (this.previewTimer !== null) { window.clearTimeout(this.previewTimer); this.previewTimer = null; }
    if (this.previewCh) this.retire(this.previewCh);
    this.previewCh = null;
    const was = this.previewDuck;
    this.previewDuck = false;
    this.previewCreatureUntil = -1;
    if (was) {
      this.applyAllGains();
      this.emit(true);
    }
  }

  /** Direct scheduling for previews while the main clock is paused. */
  private runInterlude(kind: 'creature' | 'theme', eff: IslandMusicContext, bars: number): void {
    const ctx = this.ctx;
    const host = this.host;
    if (!ctx || !host || ctx.state !== 'running') return;
    const pc: PitchCtx = { root: eff.root, scale: eff.scale };
    const stepDur = 60 / clamp(eff.bpm, 50, 200) / 4;
    const swing = eff.swing ?? THEME_META[eff.theme]?.swing ?? 0;
    const start = ctx.currentTime + 0.08;
    const total = bars * STEPS_PER_BAR;
    for (let i = 0; i < total; i++) {
      const time = start + i * stepDur;
      if (kind === 'creature') {
        const ch = this.previewCh;
        if (ch && ch.gain && ch.buckets && ch.pattern) {
          this.scheduleBucket(ch, { pattern: ch.pattern, buckets: ch.buckets }, i, time, stepDur, swing, eff, false, 1.15, true);
        }
        const back = this.channels.get('backing');
        if (back && back.gain && !back.state.mute) {
          this.scheduleBucket(back, this.getThemePattern(eff.theme, pc), i, time, stepDur, swing, eff, true, 0.7, true);
        }
      } else {
        const back = this.channels.get('backing');
        if (back && back.gain) {
          // Temporarily ignore mute for auditions: schedule via a raw pass.
          const wasMute = back.state.mute;
          const wasSolo = this.anySolo();
          back.state.mute = false;
          if (wasSolo && !back.state.solo) { this.scheduleForced(back, this.getThemePattern(eff.theme, pc), i, time, stepDur, swing, eff); }
          else this.scheduleBucket(back, this.getThemePattern(eff.theme, pc), i, time, stepDur, swing, eff, true, 1, true);
          back.state.mute = wasMute;
        }
        const amb = this.channels.get('ambient');
        if (amb && amb.gain && !amb.state.mute) {
          this.scheduleBucket(amb, this.getAmbiencePattern(eff.theme, pc), i, time, stepDur, swing, eff, false, 1, true);
        }
      }
    }
  }

  private scheduleForced(rt: Runtime, cached: CachedPattern, virtualStep: number, time: number, stepDur: number, swing: number, eff: IslandMusicContext): void {
    const host = this.host;
    if (!host || !rt.gain) return;
    const local = ((virtualStep % cached.pattern.steps) + cached.pattern.steps) % cached.pattern.steps;
    const evs = cached.buckets.get(local);
    if (!evs) return;
    const t = time + swingOffsetSteps(local, swing) * stepDur;
    const intensity = clamp(0.42 + 0.7 * this.backingIntensity(eff), 0, 1.25);
    for (const e of evs) {
      if (e.voice && e.vel * intensity >= 0.04) {
        try { triggerVoice(host, rt.gain, e.voice, { midi: e.midi, time: t, dur: clamp(e.dur, 0.2, 16) * stepDur, vel: clamp(e.vel * intensity, 0.02, 1.2), tag: e.tag }); } catch { /* ignore */ }
      }
    }
  }

  private maybeEmit(ms: number): void {
    if (ms - this.lastEmitMs < 95) return;
    this.lastEmitMs = ms;
    this.emit(false);
  }

  private emit(force: boolean): void {
    if (this.subs.size === 0) return;
    if (force) this.lastEmitMs = nowMs();
    let snap: MusicSnapshot;
    try { snap = this.getSnapshot(); } catch { return; }
    for (const cb of this.subs) {
      try { cb(snap); } catch { /* subscriber errors are isolated */ }
    }
  }
}

export function createMusicEngine(): MusicEngineLike {
  return new MusicEngine();
}
