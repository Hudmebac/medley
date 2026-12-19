import type {
  BuildingDef, ChannelSpec, ChannelState, CreatureDef, ElementId, GameEventMap, HatchEgg, IslandDef, IslandId,
  IslandMusicContext, IslandState, MusicSnapshot, OwnedCreature, PlacedBuilding, PlayerState, QuestDef, QuestMetric,
  SavedSong, SettingsState, BreedJob, EvolutionStage, FoodDef, VoiceId, HarmonySetting, CreatureJobId,
} from '../core/types';
import {
  AUTOSAVE_MS, GRID_SIZE, OFFLINE_CAP_SECONDS, TICK_MS,
} from '../core/constants';
import { Emitter } from '../core/emitter';
import type { MusicEngineLike, PickedThing, PlacementPreview, RenderCreature, WorldRendererLike } from '../core/services';
import { clamp, dayKey, hashString, mulberry32, uid, weekKey } from '../core/rng';
import { cellOrder, isCellUnlocked, nextExpansionCells, rotatedSize } from '../core/grid';
import { ISLANDS, ISLAND_IDS } from '../data/islands';
import { BREED_STRUCTURES, BUILDINGS } from '../data/buildings';
import { CREATURES, CREATURE_LIST, RARITY_RANK } from '../data/creatures';
import { ELEMENTS } from '../data/elements';
import { FOODS } from '../data/foods';
import { FARMHAND_COINS_PER_CROP, creatureJobId, singsInChoir } from '../data/jobs';
import {
  BLOCK_MESSAGES, breedCost, breedDuration, breedTimeMult, discoverBonusCoins, discoverBonusGems, getBreedEligibility, hatchDuration,
  hatchTimeMult, pendingPairMessage, pickBreedOutcome,
} from '../data/breeding';
import {
  ACHIEVEMENTS, DAILY_POOL, STORY_QUESTS, WEEKLY_POOL, dailyQuests, weeklyQuests,
} from '../data/quests';
import { EVENTS, EVENT_MAP, activeEvents, isEventActive } from '../data/events';
import { CIRCLE, GIFT_KINDS, type CircleComposer } from '../data/social';
import { creatureMusicWithVoice, isVoiceId, voiceChoicesFor } from '../data/voices';
import { isHarmonySetting, resolveHarmony } from '../data/harmony';
import * as R from './rules';
import { loadPlayerState, newPlayerState, savePlayerState, encodeSave, decodeSave, wipeSave, migrateSave } from './state';
import { ROLE_LABELS } from '../data/creatures';

export interface OfflineSummary {
  seconds: number;
  coinsWaiting: number;
  eggsReady: number;
  foodReady: number;
}

export interface OverrideState {
  kind: 'song' | 'friend';
  id: string;
  label: string;
}

export interface ActiveQuestView {
  def: QuestDef;
  kind: 'story' | 'daily' | 'weekly' | 'event';
  progress: number;
  claimed: boolean;
  eventId?: string;
}

export interface PlacementState {
  defId: string;
  movingUid?: string;
  gridX: number;
  gridY: number;
  rotation: 0 | 1 | 2 | 3;
  valid: boolean;
  reason?: string;
}

export type Selection = { type: 'creature' | 'building' | 'expansion'; id: string; grid?: { x: number; y: number } } | null;

export const ROLE_ICONS: Record<string, string> = {
  bass: 'bassvoice', drums: 'drumkit', percussion: 'handdrum', vocals: 'mic', melody: 'trumpet',
  harmony: 'harmony', strings: 'cello', electronic: 'synthlead', ambient: 'synthpad', special: 'bell',
};

export const EVENT_BUILDING_PREFIX = 'event_';

export class Game {
  state!: PlayerState;
  readonly audio: MusicEngineLike;
  readonly renderer: WorldRendererLike;
  readonly events = new Emitter<GameEventMap>();

  placement: PlacementState | null = null;
  selection: Selection = null;
  override: OverrideState | null = null;
  paused = false;
  soloChannel: string | null = null;
  mixVolumes: Record<string, number> = {};
  channelMix: ChannelState[] = [];
  isFreshGame = false;
  started = false;
  /** True when the most recent discovery/hatch was a brand-new species (read by the UI). */
  lastDiscoveryNew = false;

  private tickTimer: number | null = null;
  private autosaveTimer: number | null = null;
  private unsubAudio: (() => void) | null = null;
  private lastTickAt = 0;
  private audioKey = '';
  /** Bandstand jam: last seen live state and a manual jam start time (not saved). */
  private jamActive = false;
  private jamStartAt = 0;
  private notifiedReady = new Set<string>();
  private notifiedQuests = new Set<string>();
  private lastSnapshotBar = -1;
  private lastMusicTime = 0;
  private saveFailedOnce = false;

  constructor(audio: MusicEngineLike, renderer: WorldRendererLike) {
    this.audio = audio;
    this.renderer = renderer;
  }

  // ------------------------------------------------------------------ lifecycle

  hasSave(): boolean {
    try { return !!localStorage.getItem('helios-medley-save-v1'); } catch { return false; }
  }

  /** Start a brand-new game from the title screen. */
  async newGame(): Promise<OfflineSummary> {
    this.state = newPlayerState(Date.now());
    this.isFreshGame = true;
    return this.begin();
  }

  /** Continue from the saved game, or start fresh if no save exists. */
  async continueGame(): Promise<OfflineSummary> {
    const loaded = loadPlayerState();
    if (!loaded) return this.newGame();
    this.state = loaded;
    this.isFreshGame = false;
    return this.begin();
  }

  private async begin(): Promise<OfflineSummary> {
    const now = Date.now();
    const summary = this.isFreshGame
      ? { seconds: 0, coinsWaiting: 0, eggsReady: 0, foodReady: 0 }
      : this.applyOffline(now);
    this.state.lastSeenAt = now;
    this.applyDailyLogin(now);
    this.renderer.onPick((p) => this.handlePick(p));
    this.renderer.onHover?.((g) => this.handlePlacementHover(g));
    this.renderer.onCreatureHover?.((h) => this.handleCreatureHover(h));
    this.unsubAudio = this.audio.subscribe((snap) => this.onAudioSnapshot(snap));
    const island = this.island();
    const def = ISLANDS[island.id];
    if (!island.styleId) island.styleId = def.music.styles[0].id;
    this.applySettingsToSystems();
    await this.renderer.loadIsland(def, island, this.renderOpts());
    this.jamStartAt = 0;
    this.jamActive = this.stageJam(now).active;
    this.refreshScene();
    this.syncAudio(true);
    this.tickMusicTracking(def.music.styles.find((s) => s.id === island.styleId)?.theme ?? def.music.theme);
    this.started = true;
    this.lastTickAt = now;
    this.saveNow();
    this.emitState();
    this.events.emit('nav', { panel: 'none' });
    if (this.tickTimer === null) this.tickTimer = window.setInterval(() => this.tick(), TICK_MS);
    if (this.autosaveTimer === null) this.autosaveTimer = window.setInterval(() => this.saveNow(), AUTOSAVE_MS);
    return summary;
  }

  async unlockAudio(): Promise<void> {
    try { await this.audio.unlock(); } catch (e) { console.warn('[Helios] Audio unlock failed', e); }
    this.paused = false;
    this.audio.setPaused(false);
    this.syncAudio(true);
  }

  async stop(): Promise<void> {
    this.saveNow();
    if (this.tickTimer !== null) { clearInterval(this.tickTimer); this.tickTimer = null; }
    if (this.autosaveTimer !== null) { clearInterval(this.autosaveTimer); this.autosaveTimer = null; }
    this.unsubAudio?.();
    this.unsubAudio = null;
    this.started = false;
  }

  saveNow(): boolean {
    if (!this.state) return false;
    this.state.lastSeenAt = Date.now();
    const ok = savePlayerState(this.state);
    if (!ok && !this.saveFailedOnce) {
      this.saveFailedOnce = true;
      this.toast('Could not save the game. Storage may be full.', 'bad');
    }
    return ok;
  }

  exportSave(): string { return encodeSave(this.state); }

  async importSave(code: string): Promise<boolean> {
    const loaded = decodeSave(code);
    if (!loaded) return false;
    this.state = loaded;
    this.isFreshGame = false;
    this.placement = null;
    this.selection = null;
    this.override = null;
    this.renderer.setPlacement(null);
    this.renderer.setSelected(null);
    await this.reloadIsland(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  /** Wipe progress and begin again (used by Settings → Reset). */
  async resetGame(): Promise<void> {
    wipeSave();
    this.state = newPlayerState(Date.now());
    this.isFreshGame = true;
    this.placement = null;
    this.selection = null;
    this.override = null;
    await this.reloadIsland(true);
    this.saveNow();
    this.emitState();
  }

  // ------------------------------------------------------------------ offline, login

  private applyOffline(now: number): OfflineSummary {
    const elapsed = clamp((now - (this.state.lastSeenAt || now)) / 1000, 0, OFFLINE_CAP_SECONDS);
    if (elapsed < 30) return { seconds: Math.max(0, elapsed), coinsWaiting: 0, eggsReady: 0, foodReady: 0 };
    for (const isl of Object.values(this.state.islands)) {
      const mult = R.happinessDecayMultiplier(isl);
      for (const c of Object.values(this.state.creatures)) {
        const m = R.decayMood(c, elapsed, mult);
        c.happiness = m.happiness;
        c.hunger = m.hunger;
      }
    }
    const isl = this.state.islands[this.state.activeIsland];
    let coinsWaiting = 0, eggsReady = 0, foodReady = 0;
    for (const b of isl.buildings) {
      const def = BUILDINGS[b.defId];
      if (def?.habitat) coinsWaiting += R.pendingHabitatCoins(isl, b, this.state.creatures, now);
      if (b.breed?.completedAt && b.breed.hatchAt && now >= b.breed.hatchAt) eggsReady++;
      if (b.hatch && now >= b.hatch.readyAt) eggsReady++;
      if (b.farm) foodReady += b.farm.plots.filter((p) => p && now >= p.readyAt).length;
    }
    return { seconds: elapsed, coinsWaiting, eggsReady, foodReady };
  }

  private applyDailyLogin(now: number): void {
    const today = dayKey(now);
    const ls = this.state.loginStreak;
    if (ls.day === 0) {
      ls.day = now; ls.count = 1;
      return;
    }
    const prevKey = dayKey(ls.day);
    if (prevKey === today) return;
    const yesterday = dayKey(ls.day + 24 * 3600 * 1000);
    // Compare calendar days instead of raw 24h windows
    const dayDiff = Math.round((new Date(today).getTime() - new Date(prevKey).getTime()) / 86400000);
    void yesterday;
    ls.count = dayDiff === 1 ? Math.min(7, ls.count + 1) : 1;
    ls.day = now;
    if (!this.isFreshGame) {
      const bonus = 60 + 40 * ls.count;
      this.state.resources.coins += bonus;
      if (ls.count >= 3) this.state.resources.gems += 1;
      this.toast(`Daily welcome gift: ${bonus} coins (day ${ls.count} streak)`, 'good', 'gift');
    }
  }

  // ------------------------------------------------------------------ time

  tick(): void {
    if (!this.started || !this.state) return;
    const now = Date.now();
    const dt = clamp((now - this.lastTickAt) / 1000, 0, 60);
    this.lastTickAt = now;
    this.state.stats.totalPlaySeconds += dt;
    this.refreshPeriods(now);

    const isl = this.island();
    const def = ISLANDS[isl.id];
    const moodMult = R.happinessDecayMultiplier(isl);
    for (const c of Object.values(this.state.creatures)) {
      if (dt > 0) {
        const m = R.decayMood(c, dt, moodMult);
        c.happiness = m.happiness;
        c.hunger = m.hunger;
      }
    }
    for (const b of isl.buildings) this.processBuildingTimers(b, isl, def, now);
    for (const id of ISLAND_IDS) {
      const other = this.state.islands[id];
      if (other?.discovered) this.processFarmhands(other, now, id === isl.id);
    }
    this.syncJam(now);
    this.syncTokenBadges();
    this.refreshAchievements(now);
    this.state.lastSeenAt = now;
    this.emitState();
  }

  private refreshPeriods(now: number): void {
    const dk = dayKey(now);
    if (this.state.daily.dayKey !== dk) {
      this.state.daily = { dayKey: dk, progress: {}, claimed: {} };
    }
    const wk = weekKey(now);
    if (this.state.weekly.weekKey !== wk) {
      this.state.weekly = { weekKey: wk, progress: {}, claimed: {} };
    }
  }

  // ------------------------------------------------------------------ accessors

  island(id: IslandId = this.state.activeIsland): IslandState {
    return this.state.islands[id];
  }

  islandDef(id: IslandId = this.state.activeIsland): IslandDef {
    return ISLANDS[id];
  }

  activeIslandDef(): IslandDef { return ISLANDS[this.state.activeIsland]; }

  /** Where a creature lives right now. */
  assignmentOf(uidVal: string): { islandId: IslandId; habitatUid: string; slot: number } | null {
    for (const id of ISLAND_IDS) {
      const a = this.state.islands[id].assignments[uidVal];
      if (a) return { islandId: id, ...a };
    }
    return null;
  }

  activeEventIds(now: number = Date.now()): string[] {
    return activeEvents(now).map((e) => e.id);
  }

  activeEventDefs(now: number = Date.now()) {
    return activeEvents(now);
  }

  currentStyle(isl: IslandState = this.island()) {
    const def = ISLANDS[isl.id];
    return def.music.styles.find((s) => s.id === isl.styleId) ?? def.music.styles[0];
  }

  /** Island tempo in BPM: island base + style change + the player's tempo setting. */
  islandBpm(isl: IslandState = this.island()): number {
    const def = ISLANDS[isl.id];
    const style = this.currentStyle(isl);
    return clamp(Math.round(def.music.bpm + style.bpmDelta + (isl.tempoOffset ?? 0)), 60, 180);
  }

  /** Island key root (MIDI note) with the player's pitch shift. */
  islandRoot(isl: IslandState = this.island()): number {
    const def = ISLANDS[isl.id];
    return clamp(def.music.root + (isl.pitchShift ?? 0), 36, 84);
  }

  renderOpts() {
    const s = this.state.settings;
    let quality: 'low' | 'medium' | 'high' = 'high';
    if (s.quality === 'low' || s.lowQuality) quality = 'low';
    else if (s.quality === 'medium') quality = 'medium';
    else if (s.quality === 'auto') {
      const mobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
      quality = mobile || cores <= 4 ? 'medium' : 'high';
    } else if (s.quality === 'high') quality = 'high';
    return { reducedMotion: s.reducedMotion, particles: s.showParticles, quality };
  }

  // ------------------------------------------------------------------ audio sync

  private buildMusicContext(): IslandMusicContext {
    if (this.override) {
      if (this.override.kind === 'friend') {
        const f = CIRCLE.find((c) => c.id === this.override!.id);
        if (f) return { islandId: f.homeIsland, theme: f.theme, bpm: f.bpm, root: f.root, scale: f.scale, backing: 0.6 };
      }
      if (this.override.kind === 'song') {
        const s = this.state.songs.find((x) => x.id === this.override!.id);
        if (s) return { islandId: s.islandId, theme: s.theme, bpm: s.bpm, root: s.root, scale: s.scale as IslandMusicContext['scale'], backing: 0.55 };
      }
    }
    const isl = this.island();
    const def = ISLANDS[isl.id];
    const style = this.currentStyle(isl);
    const musicStructures = isl.buildings.filter((b) => BUILDINGS[b.defId]?.musical).length;
    return {
      islandId: isl.id, theme: style.theme, bpm: this.islandBpm(isl),
      root: this.islandRoot(isl), scale: def.music.scale, backing: clamp(0.45 + 0.12 * musicStructures, 0.45, 1),
      ...(isl.swing !== undefined ? { swing: isl.swing } : {}),
    };
  }

  buildChannels(): ChannelSpec[] {
    const SOLO_PREFIX = 'cr_';
    if (this.override) {
      const out: ChannelSpec[] = [{ id: 'backing', name: 'Backing Band', kind: 'backing' }];
      if (this.override.kind === 'friend') {
        const f = CIRCLE.find((c) => c.id === this.override!.id);
        if (f) f.song.forEach((s, i) => {
          const def = CREATURES[s.speciesId];
          if (!def) return;
          out.push({ id: `ov_${i}`, name: def.name, kind: 'creature', music: def.music, stage: s.stage, level: 20, harmony: def.music.harmony });
        });
      } else {
        const s = this.state.songs.find((x) => x.id === this.override!.id);
        if (s) s.arrangement.filter((a) => !a.muted).forEach((a, i) => {
          const def = CREATURES[a.speciesId];
          if (!def) return;
          out.push({ id: `ov_${i}`, name: def.name, kind: 'creature', music: creatureMusicWithVoice(def.music, a.voice), stage: a.stage, level: 20, harmony: resolveHarmony(def.music.harmony, a.harmony) ?? undefined });
        });
      }
      out.push({ id: 'ambient', name: 'Island Ambience', kind: 'ambient' });
      return out;
    }
    const isl = this.island();
    const out: ChannelSpec[] = [];
    // creatures in habitat order
    for (const b of isl.buildings) {
      const def = BUILDINGS[b.defId];
      if (!def?.habitat) continue;
      const occ = Object.entries(isl.assignments)
        .filter(([, a]) => a.habitatUid === b.uid)
        .sort((x, y) => x[1].slot - y[1].slot);
      for (const [cuid] of occ) {
        const c = this.state.creatures[cuid];
        if (!c) continue;
        // Farmhands do not sing in the choir, so they get no voice channel.
        if (!singsInChoir(c)) continue;
        const cdef = CREATURES[c.speciesId];
        if (!cdef) continue;
        out.push({
          id: `${SOLO_PREFIX}${cuid}`, name: c.nickname || cdef.name, kind: 'creature', music: creatureMusicWithVoice(cdef.music, c.voiceOverride),
          stage: c.stage, level: c.level, icon: ROLE_ICONS[cdef.music.role], harmony: resolveHarmony(cdef.music.harmony, c.harmony) ?? undefined,
        });
      }
    }
    out.push({ id: 'backing', name: 'Backing Band', kind: 'backing' });
    for (const b of isl.buildings) {
      const def = BUILDINGS[b.defId];
      if (def?.musical) out.push({ id: `st_${b.uid}`, name: def.musical.name, kind: 'backing', icon: '🎼' });
    }
    out.push({ id: 'ambient', name: 'Island Ambience', kind: 'ambient' });
    return out;
  }

  /** Push context + channels + mix to the audio engine. Cheap when nothing changed. */
  syncAudio(force = false): void {
    if (!this.state) return;
    const ctx = this.buildMusicContext();
    const specs = this.buildChannels();
    const mix = this.computeMix(specs);
    const key = JSON.stringify({ ctx, specs, mix, paused: this.paused });
    if (!force && key === this.audioKey) return;
    this.audioKey = key;
    this.audio.setContext(ctx);
    this.audio.setChannels(specs);
    this.audio.setPaused(this.paused);
    this.channelMix = mix;
    this.applyMix();
  }

  private computeMix(specs: ChannelSpec[]): ChannelState[] {
    // During a bandstand jam only the creatures' own voices play; the backing band and ambience rest.
    const jam = !this.override && this.stageJam().active;
    return specs.map((s) => {
      let mute = false;
      let volume = 1;
      if (s.kind === 'creature') {
        const c = this.state.creatures[s.id.slice(3)];
        mute = !!c?.muted;
        volume = c?.volume ?? 1;
      } else {
        mute = !!this.state.flags[`mute_${s.id}`];
        volume = this.mixVolumes[s.id] ?? 1;
      }
      if (jam && s.kind !== 'creature') mute = true;
      const solo = !jam && this.soloChannel === s.id;
      const audible = !mute && (jam || this.soloChannel === null || solo);
      return { id: s.id, name: s.name, kind: s.kind, mute, solo, volume, pan: 0, audible } as ChannelState & { audible: boolean };
    });
  }

  applyMix(): void {
    for (const ch of this.channelMix) {
      this.audio.updateChannel(ch.id, { mute: ch.mute, solo: ch.solo, volume: ch.volume, pan: ch.pan });
    }
  }

  toggleSolo(channelId: string): void {
    this.soloChannel = this.soloChannel === channelId ? null : channelId;
    this.noteMixChange();
    this.audioKey = '';
    this.syncAudio(true);
    this.refreshScene();
    this.emitState();
  }

  setChannelMute(channelId: string, mute: boolean): void {
    if (channelId.startsWith('cr_')) {
      const c = this.state.creatures[channelId.slice(3)];
      if (c) c.muted = mute;
    } else {
      this.state.flags[`mute_${channelId}`] = mute;
    }
    this.noteMixChange();
    this.audioKey = '';
    this.syncAudio(true);
    this.refreshScene();
    this.emitState();
  }

  /** One-tap mix changes: everything on, only the creature voices, or only the band. */
  applyMixPreset(preset: 'all' | 'voices' | 'band'): void {
    const specs = this.buildChannels();
    this.soloChannel = null;
    for (const s of specs) {
      if (s.kind === 'creature') {
        const c = this.state.creatures[s.id.slice(3)];
        if (c) c.muted = preset === 'band';
      } else {
        this.state.flags[`mute_${s.id}`] = preset === 'voices';
      }
    }
    this.noteMixChange();
    this.audioKey = '';
    this.syncAudio(true);
    this.refreshScene();
    this.emitState();
  }

  /** Remember that the player has shaped the mix (tutorial, quests, achievements). */
  noteMixChange(): void {
    this.state.flags['mix_touched'] = true;
    this.state.flags['mix_changes'] = Number(this.state.flags['mix_changes'] ?? 0) + 1;
    this.bumpProgress('mix', { delta: 1 });
    this.refreshAchievements(Date.now());
  }

  setChannelVolume(channelId: string, volume: number): void {
    const v = clamp(volume, 0, 1);
    if (channelId.startsWith('cr_')) {
      const c = this.state.creatures[channelId.slice(3)];
      if (c) c.volume = v;
    } else {
      this.mixVolumes[channelId] = v;
    }
    for (const ch of this.channelMix) if (ch.id === channelId) ch.volume = v;
    this.audio.updateChannel(channelId, { volume: v });
    this.emitState();
  }

  private onAudioSnapshot(snap: MusicSnapshot): void {
    const islandChannels = snap.channels.filter((c) => c.kind === 'creature').length;
    if (snap.running && !snap.paused && (islandChannels > 0 || this.override)) {
      this.renderer.setBeat({ beatFloat: snap.beatFloat, energy: 0.6 });
      if (snap.bar !== this.lastSnapshotBar) {
        this.lastSnapshotBar = snap.bar;
        this.state.stats.totalMusicBars += 1;
        this.bumpProgress('play_music', { delta: 1 });
      }
    }
    this.events.emit('music:snapshot', snap);
  }

  private tickMusicTracking(theme: string): void {
    const tp = this.state.stats.themesPlayed;
    tp[theme] = (tp[theme] ?? 0) + 1;
    const distinct = Object.keys(tp).length;
    this.bumpProgress('play_theme', { value: distinct, set: true });
  }

  togglePause(): void {
    this.paused = !this.paused;
    this.audioKey = '';
    this.syncAudio(true);
    this.emitState();
  }

  previewTheme(theme: IslandDef['music']['theme']): void {
    const isl = this.island();
    const def = ISLANDS[isl.id];
    const bpm = this.islandBpm(isl);
    void this.audio.unlock().then(() => {
      this.audio.previewTheme(theme, def.music.root, def.music.scale, bpm);
    });
  }

  // ------------------------------------------------------------------ scene sync

  renderCreatureList(): RenderCreature[] {
    const isl = this.island();
    // Stage bands: creature uid -> stage building + place on the stage.
    const bands = new Map<string, { uid: string; slot: number }>();
    for (const b of isl.buildings) {
      if (!R.bandSlots(BUILDINGS[b.defId])) continue;
      R.bandMembers(b, this.state.creatures).forEach((u, i) => {
        if (bands.has(u)) return;
        bands.set(u, { uid: b.uid, slot: i });
      });
    }
    // Bandstand jam: every creature on the island that is not in a band gathers in front of the bandstand.
    const jam = this.stageJam();
    const jamUid = jam.active && jam.stage ? jam.stage.uid : null;
    let jamSlot = 0;
    // creatures that live on this island, plus band members that are still in the collection
    const uids = new Set<string>([...Object.keys(isl.assignments), ...bands.keys()]);
    const out: RenderCreature[] = [];
    for (const cuid of uids) {
      const c = this.state.creatures[cuid];
      if (!c) continue;
      const a = isl.assignments[cuid];
      const chId = `cr_${cuid}`;
      const audible = this.override === null && singsInChoir(c) && !c.muted && (this.soloChannel === null || this.soloChannel === chId);
      const band = bands.get(cuid);
      const guest = !!jamUid && !band;
      out.push({
        uid: cuid, speciesId: c.speciesId, stage: c.stage, level: c.level, habitatUid: a?.habitatUid ?? null, slot: a?.slot ?? 0,
        bandUid: band?.uid ?? null, bandSlot: band?.slot ?? 0,
        jamUid: guest ? jamUid : null, jamSlot: guest ? jamSlot++ : 0,
        skinId: c.skinId, playing: audible, hunger: c.hunger, happiness: c.happiness, name: c.nickname || CREATURES[c.speciesId]?.name,
      });
    }
    return out;
  }

  refreshScene(): void {
    if (!this.state) return;
    const isl = this.island();
    this.renderer.syncBuildings(isl.buildings);
    this.renderer.syncCreatures(this.renderCreatureList());
    this.syncTokenBadges();
  }

  /** Push floating coin badge amounts for every habitat with coins ready to collect. */
  private syncTokenBadges(): void {
    if (!this.state) return;
    const isl = this.island();
    const now = Date.now();
    const items: { uid: string; amount: number }[] = [];
    for (const b of isl.buildings) {
      if (!BUILDINGS[b.defId]?.habitat) continue;
      const amount = R.pendingHabitatCoins(isl, b, this.state.creatures, now);
      if (amount > 0) items.push({ uid: b.uid, amount });
    }
    this.renderer.setTokenBadges?.(items);
  }

  async reloadIsland(flyIn = false): Promise<void> {
    const isl = this.island();
    const def = ISLANDS[isl.id];
    this.placement = null;
    this.selection = null;
    this.renderer.setPlacement(null);
    this.renderer.setSelected(null);
    this.jamStartAt = 0;
    await this.renderer.loadIsland(def, isl, this.renderOpts());
    this.jamActive = this.stageJam().active;
    this.refreshScene();
    this.highlightExpansion();
    this.syncAudio(true);
    if (flyIn) this.renderer.flyIn();
  }

  // ------------------------------------------------------------------ picking & selection

  /** Mouse hover over a creature: tell the UI which creature to name (not while placing). */
  private handleCreatureHover(hit: { id: string; x: number; y: number } | null): void {
    if (!hit || this.placement || !this.started || !this.state.creatures[hit.id]) {
      this.events.emit('hover:creature', null);
      return;
    }
    this.events.emit('hover:creature', { uid: hit.id, x: hit.x, y: hit.y });
  }

  /** Mouse hover while placing or moving: slide the preview to the cell under the cursor. */
  private handlePlacementHover(grid: { x: number; y: number } | null): void {
    if (!this.placement || !grid) return;
    const def = BUILDINGS[this.placement.defId];
    const size = rotatedSize(def.w, def.h, this.placement.rotation);
    const gx = grid.x - Math.floor((size.w - 1) / 2);
    const gy = grid.y - Math.floor((size.h - 1) / 2);
    if (gx !== this.placement.gridX || gy !== this.placement.gridY) this.updatePlacement(gx, gy);
  }

  private handlePick(p: PickedThing): void {
    if (this.placement) {
      // While placing or moving, any click with a ground cell under it chooses the spot:
      // ground, locked land, a creature or a building all work. Clicking the same spot again confirms.
      if (p.grid) {
        const def = BUILDINGS[this.placement.defId];
        const size = rotatedSize(def.w, def.h, this.placement.rotation);
        const gx = p.grid.x - Math.floor((size.w - 1) / 2);
        const gy = p.grid.y - Math.floor((size.h - 1) / 2);
        if (p.type !== 'plot' && gx === this.placement.gridX && gy === this.placement.gridY && this.placement.valid) {
          this.confirmPlacement();
        } else {
          this.updatePlacement(gx, gy);
        }
      }
      return;
    }
    if (p.type === 'token' && p.id) {
      const n = this.collectHabitat(p.id);
      if (n > 0) this.toast(`Collected ${n.toLocaleString()} coins!`, 'good', '🪙');
      return;
    }
    if (p.type === 'creature' && p.id && this.state.creatures[p.id]) {
      this.select({ type: 'creature', id: p.id });
      this.audio.playSfx('click');
    } else if (p.type === 'building' && p.id && R.buildingById(this.island(), p.id)) {
      this.select({ type: 'building', id: p.id });
      this.audio.playSfx('click');
    } else if (p.type === 'plot' && p.grid) {
      const isl = this.island();
      const def = ISLANDS[isl.id];
      const next = nextExpansionCells(def, isl.expansions);
      if (next.some((c) => c.x === p.grid!.x && c.y === p.grid!.y)) {
        this.select({ type: 'expansion', id: 'next', grid: p.grid });
        this.audio.playSfx('click');
      } else {
        this.select(null);
      }
    } else {
      this.select(null);
    }
  }

  select(sel: Selection): void {
    this.selection = sel;
    if (!sel) this.renderer.setSelected(null);
    else if (sel.type === 'expansion') this.renderer.setSelected(null);
    else this.renderer.setSelected({ type: sel.type, id: sel.id });
    if (!this.placement) this.highlightExpansion();
    this.emitState();
  }

  /** Glowing gold tiles for the next land expansion. Hidden while placing or when fully expanded. */
  private highlightExpansion(): void {
    const isl = this.island();
    const next = nextExpansionCells(ISLANDS[isl.id], isl.expansions);
    this.renderer.setPlotHighlight(next.length ? next.map((c) => ({ ...c, kind: 'valid' as const })) : null);
  }

  /** Cells that the next land expansion would unlock (empty when fully expanded). */
  expansionCells(): { x: number; y: number }[] {
    const isl = this.island();
    return nextExpansionCells(ISLANDS[isl.id], isl.expansions);
  }

  focusSelected(): void {
    if (!this.selection) return;
    const sel = this.selection;
    if (sel.type === 'expansion') return;
    this.renderer.focusOn({ type: sel.type, id: sel.id, zoom: 16 });
  }

  showcaseCreature(uidVal: string | null): void {
    this.renderer.showcaseCreature(uidVal);
  }

  // ------------------------------------------------------------------ toast helpers

  toast(text: string, kind: 'info' | 'good' | 'warn' | 'bad' | 'discovery' = 'info', icon?: string): void {
    this.events.emit('toast', { text, kind, icon });
  }

  emitState(): void {
    this.events.emit('state', undefined);
  }

  // ------------------------------------------------------------------ islands

  islandUnlockCheck(id: IslandId): { ok: boolean; reasons: string[]; def: IslandDef } {
    const def = ISLANDS[id];
    const isl = this.state.islands[id];
    const reasons: string[] = [];
    if (isl.discovered) return { ok: true, reasons, def };
    if (this.state.playerLevel < def.unlock.level) reasons.push(`Reach Conductor level ${def.unlock.level}`);
    if (def.unlock.requires && !this.state.islands[def.unlock.requires].discovered) reasons.push(`Discover ${ISLANDS[def.unlock.requires].name} first`);
    if (this.state.resources.coins < def.unlock.coins) reasons.push(`Needs ${def.unlock.coins.toLocaleString()} coins`);
    return { ok: reasons.length === 0, reasons, def };
  }

  unlockIsland(id: IslandId): boolean {
    const chk = this.islandUnlockCheck(id);
    if (!chk.ok) {
      this.toast(chk.reasons[0] ?? 'This island is still locked.', 'warn');
      this.audio.playSfx('error');
      return false;
    }
    const def = chk.def;
    this.state.resources.coins -= def.unlock.coins;
    const isl = this.state.islands[id];
    isl.discovered = true;
    isl.styleId = def.music.styles[0].id;
    this.gainPlayerXp(100);
    this.audio.playSfx('unlock');
    this.toast(`${def.name} discovered!`, 'discovery', ELEMENTS[def.element].icon);
    this.saveNow();
    this.emitState();
    return true;
  }

  async travelTo(id: IslandId): Promise<boolean> {
    if (!this.state.islands[id]?.discovered) {
      this.toast('Unlock this island first.', 'warn');
      this.audio.playSfx('error');
      return false;
    }
    if (this.override) this.stopOverride();
    this.placement = null;
    this.selection = null;
    this.state.activeIsland = id;
    const isl = this.island();
    const def = ISLANDS[id];
    if (!isl.styleId) isl.styleId = def.music.styles[0].id;
    isl.visitedAt = Date.now();
    this.audio.playSfx('travel');
    await this.reloadIsland(true);
    this.tickMusicTracking(this.currentStyle(isl).theme);
    this.bumpProgress('travel', { filter: id });
    this.syncAudio(true);
    this.saveNow();
    this.events.emit('travel', { islandId: id });
    this.emitState();
    return true;
  }

  setStyle(styleId: string): void {
    const isl = this.island();
    const def = ISLANDS[isl.id];
    const style = def.music.styles.find((s) => s.id === styleId);
    if (!style) return;
    isl.styleId = styleId;
    this.tickMusicTracking(style.theme);
    this.syncAudio(true);
    this.audio.playSfx('confirm');
    this.toast(`Island style: ${style.name}`, 'good', '🎵');
    this.saveNow();
    this.emitState();
  }

  // ------------------------------------------------------------------ land expansion

  nextExpansion(): { costCoins: number; level: number; cells: number; index: number } | null {
    const isl = this.island();
    const def = ISLANDS[isl.id];
    if (isl.expansions >= def.land.expansions.length) return null;
    return { ...def.land.expansions[isl.expansions], index: isl.expansions };
  }

  expandLand(): boolean {
    const isl = this.island();
    const next = this.nextExpansion();
    if (!next) { this.toast('This island is fully expanded.', 'info'); return false; }
    if (this.state.playerLevel < next.level) { this.toast(`Reach Conductor level ${next.level} to expand.`, 'warn'); this.audio.playSfx('error'); return false; }
    if (this.state.resources.coins < next.costCoins) { this.toast(`Needs ${next.costCoins.toLocaleString()} coins.`, 'warn'); this.audio.playSfx('error'); return false; }
    this.state.resources.coins -= next.costCoins;
    isl.expansions += 1;
    this.selection = null;
    this.renderer.setSelected(null);
    const pct = Math.round(R.LAND_COIN_BONUS_PER_EXPANSION * 100);
    this.gainPlayerXp(60);
    this.audio.playSfx('unlock');
    this.toast(`Land expanded! +${next.cells} tiles and +${pct}% island coins.`, 'good', '🏝️');
    void this.reloadIsland(false);
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ buildings: placement

  buildingAvailability(def: BuildingDef): { ok: boolean; reason?: string } {
    const isl = this.island();
    const defIsland = ISLANDS[isl.id];
    const eventTag = def.tags?.find((t) => t.startsWith('event:'));
    if (eventTag) {
      const evId = eventTag.slice(6);
      if (!this.state.event.owned.includes(def.id)) return { ok: false, reason: `Event item: buy it in the ${EVENT_MAP[evId]?.name ?? 'event'} shop` };
      return { ok: true };
    }
    if (def.islands && !def.islands.includes(isl.id)) return { ok: false, reason: 'Not available on this island' };
    const needIslands = def.tags?.find((t) => t.startsWith('islands:'))?.slice(8);
    if (needIslands) {
      const discovered = ISLAND_IDS.filter((i) => this.state.islands[i].discovered).length;
      if (discovered < Number(needIslands)) return { ok: false, reason: `Discover ${needIslands} islands to unlock` };
    }
    if (this.state.playerLevel < def.unlockLevel) return { ok: false, reason: `Reach Conductor level ${def.unlockLevel}` };
    if (def.habitat) {
      const group = def.tags?.find((t) => t !== 'habitat');
      if (group && !defIsland.habitats.includes(group)) return { ok: false, reason: `Not suited to ${defIsland.name}` };
    }
    if (def.maxCount) {
      const count = isl.buildings.filter((b) => b.defId === def.id).length;
      if (count >= def.maxCount) return { ok: false, reason: `Limit reached (${def.maxCount} per island)` };
    }
    return { ok: true };
  }

  private firstValidCell(def: BuildingDef, rotation: number, ignoreUid?: string): { x: number; y: number } | null {
    const isl = this.island();
    const defIsland = ISLANDS[isl.id];
    const size = rotatedSize(def.w, def.h, rotation);
    for (const c of cellOrder()) {
      const gx = c.x - Math.floor((size.w - 1) / 2);
      const gy = c.y - Math.floor((size.h - 1) / 2);
      if (R.validatePlacement(defIsland, isl, def, gx, gy, rotation, ignoreUid).ok) return { x: gx, y: gy };
    }
    return null;
  }

  beginPlacement(defId: string): boolean {
    const def = BUILDINGS[defId];
    if (!def) return false;
    const avail = this.buildingAvailability(def);
    if (!avail.ok) { this.toast(avail.reason ?? 'Not available.', 'warn'); this.audio.playSfx('error'); return false; }
    if (this.state.resources.coins < def.costCoins) { this.toast(`Needs ${def.costCoins.toLocaleString()} coins.`, 'warn'); this.audio.playSfx('error'); return false; }
    const pos = this.firstValidCell(def, 0) ?? { x: 4, y: 4 };
    this.selection = null;
    this.renderer.setSelected(null);
    this.placement = { defId, gridX: pos.x, gridY: pos.y, rotation: 0, valid: true };
    this.renderer.setPlotHighlight(null);
    this.updatePlacement(pos.x, pos.y);
    this.audio.playSfx('click');
    this.emitState();
    return true;
  }

  beginMove(uidVal: string): boolean {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b) return false;
    const def = BUILDINGS[b.defId];
    this.selection = null;
    this.renderer.setSelected(null);
    this.placement = { defId: b.defId, movingUid: b.uid, gridX: b.gridX, gridY: b.gridY, rotation: b.rotation, valid: true };
    this.renderer.setPlotHighlight(null);
    this.updatePlacement(b.gridX, b.gridY);
    this.audio.playSfx('click');
    this.emitState();
    return true;
  }

  updatePlacement(gridX: number, gridY: number, rotation?: number): void {
    if (!this.placement) return;
    const def = BUILDINGS[this.placement.defId];
    const isl = this.island();
    const defIsland = ISLANDS[isl.id];
    if (rotation !== undefined) this.placement.rotation = (((rotation % 4) + 4) % 4) as 0 | 1 | 2 | 3;
    this.placement.gridX = gridX;
    this.placement.gridY = gridY;
    const res = R.validatePlacement(defIsland, isl, def, gridX, gridY, this.placement.rotation, this.placement.movingUid);
    this.placement.valid = res.ok;
    this.placement.reason = res.reason;
    const preview: PlacementPreview = { defId: this.placement.defId, gridX, gridY, rotation: this.placement.rotation, valid: res.ok };
    this.renderer.setPlacement(preview);
    this.emitState();
  }

  rotatePlacement(): void {
    if (!this.placement) return;
    const def = BUILDINGS[this.placement.defId];
    const newRot = ((this.placement.rotation + 1) % 4) as 0 | 1 | 2 | 3;
    const sizeOld = rotatedSize(def.w, def.h, this.placement.rotation);
    const sizeNew = rotatedSize(def.w, def.h, newRot);
    // Keep the footprint visually centred while rotating
    const cx = this.placement.gridX + sizeOld.w / 2;
    const cy = this.placement.gridY + sizeOld.h / 2;
    const gx = Math.round(cx - sizeNew.w / 2);
    const gy = Math.round(cy - sizeNew.h / 2);
    this.updatePlacement(gx, gy, newRot);
    this.audio.playSfx('pop');
  }

  cancelPlacement(): void {
    if (!this.placement) return;
    this.placement = null;
    this.renderer.setPlacement(null);
    this.highlightExpansion();
    this.audio.playSfx('cancel');
    this.emitState();
  }

  confirmPlacement(): boolean {
    if (!this.placement) return false;
    const pl = this.placement;
    const def = BUILDINGS[pl.defId];
    const isl = this.island();
    const defIsland = ISLANDS[isl.id];
    const now = Date.now();
    const res = R.validatePlacement(defIsland, isl, def, pl.gridX, pl.gridY, pl.rotation, pl.movingUid);
    if (!res.ok) { this.toast(res.reason ?? 'Cannot place here.', 'warn'); this.audio.playSfx('error'); return false; }

    if (pl.movingUid) {
      const b = R.buildingById(isl, pl.movingUid);
      if (!b) { this.placement = null; this.renderer.setPlacement(null); return false; }
      b.gridX = pl.gridX; b.gridY = pl.gridY; b.rotation = pl.rotation;
      this.placement = null;
      this.renderer.setPlacement(null);
      this.highlightExpansion();
      this.audio.playSfx('place');
      this.bumpProgress('place_building', { filter: def.category });
      this.refreshScene();
      this.selection = { type: 'building', id: b.uid };
      this.renderer.setSelected({ type: 'building', id: b.uid });
      this.saveNow();
      this.emitState();
      return true;
    }

    if (this.state.resources.coins < def.costCoins) {
      this.toast(`Needs ${def.costCoins.toLocaleString()} coins.`, 'warn');
      this.audio.playSfx('error');
      return false;
    }
    this.state.resources.coins -= def.costCoins;
    const building: PlacedBuilding = {
      uid: uid('b'), defId: def.id, gridX: pl.gridX, gridY: pl.gridY, rotation: pl.rotation, level: 1, builtAt: now,
    };
    if (def.farm) building.farm = { plots: Array.from({ length: def.farm.plots }, () => null) };
    if (def.generator) building.gen = { stored: 0, lastCollect: now };
    if (def.breedStructure) building.breed = null;
    if (def.category === 'nursery') building.hatch = null;
    isl.buildings.push(building);
    this.state.stats.totalBuildingsPlaced += 1;
    this.placement = null;
    this.renderer.setPlacement(null);
    this.highlightExpansion();
    this.gainPlayerXp(10);
    this.bumpProgress('place_building', { filter: def.category });
    this.audio.playSfx('place');
    this.toast(`${def.name} placed!`, 'good', '🏗️');
    this.refreshScene();
    this.syncAudio(true);
    this.selection = { type: 'building', id: building.uid };
    this.renderer.setSelected({ type: 'building', id: building.uid });
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ buildings: manage

  removeBuilding(uidVal: string): boolean {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b) return false;
    const def = BUILDINGS[b.defId];
    if (def.habitat) {
      const occ = Object.entries(isl.assignments).filter(([, a]) => a.habitatUid === b.uid);
      if (occ.length > 0) { this.toast('Move the creatures out of this habitat first.', 'warn'); this.audio.playSfx('error'); return false; }
    }
    if (b.breed) { this.toast('This structure is busy breeding or hatching an egg.', 'warn'); this.audio.playSfx('error'); return false; }
    if (b.hatch) { this.toast('Hatch or move the egg first.', 'warn'); this.audio.playSfx('error'); return false; }
    const refund = Math.round(def.costCoins * 0.4);
    isl.buildings = isl.buildings.filter((x) => x.uid !== uidVal);
    this.state.resources.coins += refund;
    if (this.selection?.id === uidVal) this.select(null);
    this.audio.playSfx('cancel');
    this.toast(`${def.name} removed. +${refund} coins refunded.`, 'info');
    this.refreshScene();
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  upgradeBuilding(uidVal: string): boolean {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b) return false;
    const def = BUILDINGS[b.defId];
    const cost = R.upgradeCost(def, b.level);
    if (cost === null) { this.toast('Already at maximum level.', 'info'); return false; }
    if (this.state.resources.coins < cost) { this.toast(`Needs ${cost.toLocaleString()} coins.`, 'warn'); this.audio.playSfx('error'); return false; }
    const now = Date.now();
    const benefits = R.upgradeBenefits(def, b.level, R.siloYieldBonus(isl));
    this.state.resources.coins -= cost;
    if (b.gen && def.generator) {
      const storedNow = R.generatorStored(b, now);
      b.gen.stored = storedNow;
      b.gen.lastCollect = now;
    }
    // Upgrades speed up work already in progress (breeding job or incubating egg).
    if (b.breed && !b.breed.completedAt) {
      const job = b.breed;
      const ratio = breedTimeMult(b.level + 1) / breedTimeMult(b.level);
      const oldEnds = job.endsAt;
      job.endsAt = now + Math.max(0, oldEnds - now) * ratio;
      if (job.hatchAt) job.hatchAt = job.endsAt + Math.max(0, job.hatchAt - oldEnds);
    }
    if (b.hatch) {
      const egg = b.hatch;
      const ratio = hatchTimeMult(b.level + 1) / hatchTimeMult(b.level);
      egg.readyAt = now + Math.max(0, egg.readyAt - now) * ratio;
    }
    b.level += 1;
    this.gainPlayerXp(8);
    this.audio.playSfx('levelup');
    const gainText = benefits.map((x) => `${x.label}: ${x.from} → ${x.to}`).join(' · ');
    this.toast(`${def.name} upgraded to level ${b.level}!${gainText ? ` ${gainText}` : ''}`, 'good', '⬆️');
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ building timers

  /** Farmhands on an island. Set includeBusy to also list ones that are breeding. */
  farmhandsOnIsland(islandId: IslandId = this.state.activeIsland, includeBusy = false): OwnedCreature[] {
    const isl = this.state.islands[islandId];
    if (!isl) return [];
    const busy = includeBusy ? undefined : this.busyCreatureUids();
    return R.farmhandsOnIsland(isl, this.state.creatures, busy)
      .map((u) => this.state.creatures[u])
      .filter((c): c is OwnedCreature => !!c);
  }

  /**
   * Farmhands on an island tend every Food building (crop farms and kitchens): ready crops and meals are harvested,
   * crops are replanted, empty farm plots are sown, empty kitchen plots start meals when the basket has the
   * ingredients, and every harvested crop or meal earns bonus coins. Runs on every tick for each discovered island.
   */
  private processFarmhands(isl: IslandState, now: number, announce: boolean): boolean {
    let hasCandidate = false;
    for (const cuid of Object.keys(isl.assignments)) {
      if (this.state.creatures[cuid]?.job === 'farmhand') { hasCandidate = true; break; }
    }
    if (!hasCandidate) return false;
    const foodFarms = isl.buildings.filter((b) => b.farm && R.isFoodFarm(BUILDINGS[b.defId]));
    if (foodFarms.length === 0) return false;
    const hands = R.farmhandsOnIsland(isl, this.state.creatures, this.busyCreatureUids());
    const worker = hands.length ? this.state.creatures[hands[0]] : null;
    if (!worker) return false;
    const silo = R.siloYieldBonus(isl);
    let harvested = 0;
    let sowedPlots = 0;
    const got: Record<string, number> = {};
    const collected: Record<string, number> = {};
    const started: Record<string, number> = {};
    let burstUid = '';
    let acted = false;
    for (const b of foodFarms) {
      const def = BUILDINGS[b.defId];
      const farm = b.farm;
      if (!def?.farm || !farm) continue;
      const plan = R.farmhandTend(def, b, this.state.foods, now, silo);
      if (!plan) continue;
      acted = true;
      // Add harvested food to the basket first, so a kitchen can cook with crops gathered in the same tick.
      for (const h of plan.harvested) {
        this.state.foods[h.cropId] = (this.state.foods[h.cropId] ?? 0) + h.amount;
        if (FOODS[h.cropId]?.kind === 'meal') collected[h.cropId] = (collected[h.cropId] ?? 0) + h.amount;
        else got[h.cropId] = (got[h.cropId] ?? 0) + h.amount;
        harvested += h.amount;
        if (!burstUid) burstUid = b.uid;
      }
      for (const [fid, n] of Object.entries(plan.used)) {
        this.state.foods[fid] = (this.state.foods[fid] ?? 0) - n;
      }
      for (const s of plan.sowed) {
        farm.plots[s.plotIndex] = { cropId: s.cropId, plantedAt: now, readyAt: now + R.plotDurationSeconds(s.cropId) * 1000 };
        if (FOODS[s.cropId]?.kind === 'meal') started[s.cropId] = (started[s.cropId] ?? 0) + 1;
        else sowedPlots++;
      }
    }
    if (!acted) return false;
    this.state.foods = Object.fromEntries(Object.entries(this.state.foods).filter(([, n]) => n > 0));
    const bonus = R.farmhandBonusCoins(harvested);
    if (bonus > 0) {
      this.state.resources.coins += bonus;
      this.state.stats.totalCoinsCollected += bonus;
      this.bumpProgress('collect_coins', { delta: bonus });
    }
    if (harvested > 0) this.gainPlayerXp(Math.min(20, Math.ceil(harvested / 2)));
    if (announce) {
      const cdef = CREATURES[worker.speciesId];
      const workerName = worker.nickname || cdef?.name || 'Farmhand';
      const list = (m: Record<string, number>) => Object.entries(m).map(([fid, n]) => `${n} ${FOODS[fid]?.name ?? fid}`).join(', ');
      const parts: string[] = [];
      const harvestBits: string[] = [];
      if (Object.keys(got).length > 0) harvestBits.push(`harvested ${list(got)}`);
      if (Object.keys(collected).length > 0) harvestBits.push(`collected ${list(collected)}`);
      if (harvestBits.length > 0) parts.push(`${harvestBits.join(' and ')}${bonus > 0 ? ` (+${bonus} coins)` : ''}`);
      if (sowedPlots > 0) parts.push(`sowed ${sowedPlots} plot${sowedPlots === 1 ? '' : 's'}`);
      if (Object.keys(started).length > 0) parts.push(`started ${list(started)}`);
      this.toast(`${workerName} ${parts.join(' · ')}!`, 'good', 'basket');
      this.audio.playSfx(harvested > 0 ? 'coin' : 'pop');
      this.refreshScene();
      this.renderer.react(worker.uid, 'work');
      if (burstUid) this.renderer.coinBurst?.(burstUid);
    }
    this.saveNow();
    return true;
  }

  private processBuildingTimers(b: PlacedBuilding, isl: IslandState, defIsland: IslandDef, now: number): void {
    void defIsland;
    if (b.breed) {
      const job = b.breed;
      if (!job.completedAt && now >= job.endsAt) {
        this.onBreedLaid(b, isl, job, now);
        if (b.breed !== job) return; // egg moved into a nursery
      }
      if (b.breed && b.breed.completedAt && b.breed.hatchAt && now >= b.breed.hatchAt) {
        const key = `ready_${b.breed.id}`;
        if (!this.notifiedReady.has(key)) {
          this.notifiedReady.add(key);
          this.toast('An egg is ready to hatch! Tap the breeding structure.', 'good', '🥚');
          this.audio.playSfx('pop');
          this.refreshScene();
        }
      }
    }
    if (b.hatch && now >= b.hatch.readyAt) {
      const key = `ready_${b.hatch.id}`;
      if (!this.notifiedReady.has(key)) {
        this.notifiedReady.add(key);
        this.toast('An egg is ready to hatch at the nursery!', 'good', '🥚');
        this.audio.playSfx('pop');
        this.refreshScene();
      }
    }
  }

  private onBreedLaid(b: PlacedBuilding, isl: IslandState, job: BreedJob, now: number): void {
    job.completedAt = now;
    const child = job.outcome;
    if (!child) { b.breed = null; return; }
    this.state.stats.totalBreeds += 1;
    this.bumpProgress('breed', { filter: child });
    this.gainPlayerXp(12);
    this.audio.playSfx('hatch');
    const nursery = isl.buildings.find((x) => BUILDINGS[x.defId]?.category === 'nursery' && !x.hatch);
    if (nursery && job.hatchAt) {
      nursery.hatch = {
        id: uid('egg'), creatureId: child, laidAt: job.endsAt,
        readyAt: job.endsAt + hatchDuration(CREATURES[child], nursery.level) * 1000,
        structureUid: b.uid, isNew: !this.state.discovered[child],
        parentSpecies: job.parentSpecies ?? [
          this.state.creatures[job.parentA]?.speciesId ?? '',
          this.state.creatures[job.parentB]?.speciesId ?? '',
        ],
      };
      b.breed = null;
      this.toast('An egg was laid and tucked into the nursery!', 'good', '🥚');
    } else {
      this.toast('An egg was laid! It is incubating right here.', 'good', '🥚');
    }
    this.refreshScene();
    this.saveNow();
  }

  // ------------------------------------------------------------------ generators, farms & kitchens

  collectGenerator(uidVal: string): number {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b) return 0;
    const def = BUILDINGS[b.defId];
    if (!def?.generator) return 0;
    const now = Date.now();
    const whole = R.generatorCollectable(b, now);
    if (whole <= 0) { this.toast('Nothing to collect yet.', 'info'); return 0; }
    const stored = R.generatorStored(b, now);
    const leftover = stored - whole;
    const res = def.generator.resource;
    let label = '';
    const mult = 1 + 0.15 * (b.level - 1);
    void mult;
    if (res === 'coins') { this.state.resources.coins += whole; label = `${whole} coins`; this.bumpProgress('collect_coins', { delta: whole }); this.audio.playSfx('coin'); }
    else if (res === 'gems') { this.state.resources.gems += whole; this.state.stats.totalGemsCollected += whole; label = `${whole} gems`; this.bumpProgress('collect_gems', { delta: whole }); this.audio.playSfx('gem'); }
    else if (res === 'fragments') { this.state.resources.fragments += whole; label = `${whole} musical fragments`; this.audio.playSfx('star'); }
    else {
      const el = ISLANDS[isl.id].element;
      this.state.resources.essence[el] = (this.state.resources.essence[el] ?? 0) + whole;
      label = `${whole} ${ELEMENTS[el].name} essence`; this.audio.playSfx('gem');
    }
    b.gen = { stored: leftover, lastCollect: now };
    this.toast(`Collected ${label}!`, 'good', '✨');
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return whole;
  }

  /** Check whether the player has the ingredients (if any) to plant a recipe. */
  canPlantRecipe(recipeId: string): boolean {
    return R.canMakeRecipe(recipeId, this.state.foods);
  }

  plantPlot(uidVal: string, plotIndex: number, recipeId: string): boolean {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b?.farm) return false;
    const def = BUILDINGS[b.defId];
    if (!def?.farm || !def.farm.recipes.includes(recipeId)) return false;
    if (plotIndex < 0 || plotIndex >= b.farm.plots.length) return false;
    if (b.farm.plots[plotIndex]) { this.toast('This plot is already growing something.', 'info'); return false; }
    if (!this.canPlantRecipe(recipeId)) {
      const ing = R.foodIngredients(recipeId).map((x) => `${x.count} ${FOODS[x.foodId].name}`).join(' + ');
      this.toast(`Missing ingredients: ${ing}`, 'warn');
      this.audio.playSfx('error');
      return false;
    }
    const need = R.foodIngredients(recipeId);
    for (const ing of need) this.state.foods[ing.foodId] = (this.state.foods[ing.foodId] ?? 0) - ing.count;
    if (need.length) this.state.foods = Object.fromEntries(Object.entries(this.state.foods).filter(([, n]) => n > 0));
    const now = Date.now();
    b.farm.plots[plotIndex] = { cropId: recipeId, plantedAt: now, readyAt: now + R.plotDurationSeconds(recipeId) * 1000 };
    this.audio.playSfx('pop');
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return true;
  }

  plantAll(uidVal: string, recipeId: string): number {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b?.farm) return 0;
    let planted = 0;
    for (let i = 0; i < b.farm.plots.length; i++) {
      if (b.farm.plots[i]) continue;
      if (!this.canPlantRecipe(recipeId)) break;
      if (this.plantPlot(uidVal, i, recipeId)) planted++;
    }
    if (planted === 0) {
      if (b.farm.plots.every((p) => p)) this.toast('All plots are already planted.', 'info');
      else {
        const ing = R.foodIngredients(recipeId).map((x) => `${x.count} ${FOODS[x.foodId].name}`).join(' + ');
        this.toast(`Missing ingredients: ${ing}`, 'warn');
      }
    }
    return planted;
  }

  /** Give a creature a job. 'singer' clears the stored job; 'farmhand' enables crop work on its home island. */
  setCreatureJob(uidVal: string, job: CreatureJobId): boolean {
    const c = this.state.creatures[uidVal];
    if (!c) return false;
    if (job !== 'singer' && job !== 'farmhand') return false;
    if (creatureJobId(c) === job) return false;
    if (job === 'singer') delete c.job; else c.job = job;
    // A Farmhand is not in the choir: drop any solo on its voice and re-mix at once.
    if (this.soloChannel === `cr_${c.uid}`) this.soloChannel = null;
    const cdef = CREATURES[c.speciesId];
    const name = c.nickname || cdef?.name || 'Creature';
    if (job === 'farmhand') {
      const a = this.assignmentOf(c.uid);
      const quiet = `${name} no longer sings in the choir.`;
      if (a) this.toast(`${name} is now a Farmhand on ${ISLANDS[a.islandId].name}! Empty plots are sown, crops and meals are harvested and kitchens cook (+${FARMHAND_COINS_PER_CROP} coin per crop or meal). ${quiet}`, 'good', 'sprout');
      else this.toast(`${name} is now a Farmhand! Give them a home on an island to start tending farms. ${quiet}`, 'good', 'sprout');
    } else {
      this.toast(`${name} is now a Singer — back in the island choir.`, 'info', 'mic');
    }
    this.audio.playSfx('confirm');
    this.refreshScene();
    this.audioKey = '';
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  harvestBuilding(uidVal: string): number {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b?.farm) return 0;
    const def = BUILDINGS[b.defId];
    if (!def?.farm) return 0;
    const now = Date.now();
    const silo = R.siloYieldBonus(isl);
    let harvested = 0;
    const got: Record<string, number> = {};
    b.farm.plots.forEach((p, i) => {
      if (!p || now < p.readyAt) return;
      const yieldN = R.farmPlotYield(def, b.level, silo);
      this.state.foods[p.cropId] = (this.state.foods[p.cropId] ?? 0) + yieldN;
      got[p.cropId] = (got[p.cropId] ?? 0) + yieldN;
      harvested += yieldN;
      b.farm!.plots[i] = null;
    });
    if (harvested === 0) {
      const readyLater = b.farm.plots.some((p) => p && now < p.readyAt);
      this.toast(readyLater ? 'Still growing… check back soon.' : 'Nothing is planted here. Tap a plot to plant!', 'info');
      return 0;
    }
    const parts = Object.entries(got).map(([id, n]) => `${n} ${FOODS[id].name}`);
    this.toast(`Harvested ${parts.join(', ')}!`, 'good', '🧺');
    this.audio.playSfx('feed');
    this.gainPlayerXp(Math.min(20, Math.ceil(harvested / 2)));
    this.bumpProgress('place_building', { delta: 0 });
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return harvested;
  }

  collectHabitat(uidVal: string): number {
    const isl = this.island();
    const b = R.buildingById(isl, uidVal);
    if (!b) return 0;
    const def = BUILDINGS[b.defId];
    if (!def?.habitat) return 0;
    const now = Date.now();
    const amount = R.pendingHabitatCoins(isl, b, this.state.creatures, now);
    const occ = Object.entries(isl.assignments).filter(([, a]) => a.habitatUid === b.uid);
    for (const [cuid] of occ) {
      const c = this.state.creatures[cuid];
      if (c) c.lastCollect = now;
    }
    if (amount <= 0) { this.syncTokenBadges(); return 0; }
    this.state.resources.coins += amount;
    this.state.stats.totalCoinsCollected += amount;
    this.bumpProgress('collect_coins', { delta: amount });
    const pan = Math.max(-0.8, Math.min(0.8, ((b.gridX + def.w / 2) / GRID_SIZE - 0.5) * 1.6));
    this.audio.playSfx('coin', { pan });
    this.renderer.coinBurst?.(b.uid);
    for (const [cuid] of occ) this.renderer.react(cuid, 'happy');
    this.syncTokenBadges();
    this.saveNow();
    this.emitState();
    return amount;
  }

  /** Coins waiting in all habitats on the active island. */
  pendingIslandCoins(): number {
    const isl = this.island();
    const now = Date.now();
    let total = 0;
    for (const b of isl.buildings) {
      if (BUILDINGS[b.defId]?.habitat) total += R.pendingHabitatCoins(isl, b, this.state.creatures, now);
    }
    return total;
  }

  collectAll(): number {
    const isl = this.island();
    const now = Date.now();
    let coins = 0;
    for (const b of isl.buildings) {
      const def = BUILDINGS[b.defId];
      if (def?.habitat) {
        const amt = R.pendingHabitatCoins(isl, b, this.state.creatures, now);
        coins += amt;
        if (amt > 0) this.renderer.coinBurst?.(b.uid);
        for (const [cuid, a] of Object.entries(isl.assignments)) {
          if (a.habitatUid !== b.uid) continue;
          const c = this.state.creatures[cuid];
          if (c) c.lastCollect = now;
        }
      }
      if (def?.generator) {
        const whole = R.generatorCollectable(b, now);
        if (whole > 0) {
          const stored = R.generatorStored(b, now);
          const res = def.generator.resource;
          b.gen = { stored: stored - whole, lastCollect: now };
          if (res === 'coins') { this.state.resources.coins += whole; coins += whole; }
          else if (res === 'gems') { this.state.resources.gems += whole; this.state.stats.totalGemsCollected += whole; }
          else if (res === 'fragments') this.state.resources.fragments += whole;
          else {
            const el = ISLANDS[isl.id].element;
            this.state.resources.essence[el] = (this.state.resources.essence[el] ?? 0) + whole;
          }
        }
      }
    }
    if (coins > 0) {
      this.state.resources.coins += coins;
      this.state.stats.totalCoinsCollected += coins;
      this.bumpProgress('collect_coins', { delta: coins });
      this.audio.playSfx('coin');
      this.toast(`Collected ${coins.toLocaleString()} coins!`, 'good', '🪙');
    } else {
      this.toast('Nothing to collect right now.', 'info');
    }
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return coins;
  }

  // ------------------------------------------------------------------ breeding & hatching

  structuresOnIsland(): PlacedBuilding[] {
    return this.island().buildings.filter((b) => !!BUILDINGS[b.defId]?.breedStructure);
  }

  /**
   * A pending egg (breeding job or nursery egg) from the same two species, in either slot order.
   * Once that egg is hatched (the offspring is released), the pair can breed again.
   */
  pendingPair(speciesA: string, speciesB: string): { childId: string } | null {
    const key = (x: string, y: string) => (x < y ? `${x}|${y}` : `${y}|${x}`);
    const want = key(speciesA, speciesB);
    for (const isl of Object.values(this.state.islands)) {
      for (const b of isl.buildings) {
        const job = b.breed;
        if (job?.outcome) {
          const pa = job.parentSpecies?.[0] ?? this.state.creatures[job.parentA]?.speciesId;
          const pb = job.parentSpecies?.[1] ?? this.state.creatures[job.parentB]?.speciesId;
          if (pa && pb && key(pa, pb) === want) return { childId: job.outcome };
        }
        if (b.hatch) {
          const pa = b.hatch.parentSpecies?.[0];
          const pb = b.hatch.parentSpecies?.[1];
          if (pa && pb && key(pa, pb) === want) return { childId: b.hatch.creatureId };
        }
      }
    }
    return null;
  }

  /** Creatures currently taking part in a breeding job (not yet laid). */
  busyCreatureUids(): Set<string> {
    const busy = new Set<string>();
    for (const isl of Object.values(this.state.islands)) {
      for (const b of isl.buildings) {
        if (b.breed && !b.breed.completedAt) { busy.add(b.breed.parentA); busy.add(b.breed.parentB); }
      }
    }
    return busy;
  }

  startBreed(structureUid: string, parentA: string, parentB: string): { ok: boolean; message: string } {
    const isl = this.island();
    const b = R.buildingById(isl, structureUid);
    if (!b) return { ok: false, message: 'Pick a breeding structure first.' };
    const def = BUILDINGS[b.defId];
    if (!def?.breedStructure) return { ok: false, message: 'That building cannot breed.' };
    if (parentA === parentB) return { ok: false, message: 'Pick two different creatures (two of the same species is fine).' };
    const a = this.state.creatures[parentA];
    const bb = this.state.creatures[parentB];
    if (!a || !bb) return { ok: false, message: 'Pick two creatures.' };
    const pending = this.pendingPair(a.speciesId, bb.speciesId);
    if (pending) {
      const msg = pendingPairMessage(a.speciesId, bb.speciesId, pending.childId, !!this.state.discovered[pending.childId]);
      this.toast(msg, 'warn');
      this.audio.playSfx('error');
      return { ok: false, message: msg };
    }
    if (b.breed) return { ok: false, message: 'This structure is already busy. Hatch or wait for its egg first.' };
    const busy = this.busyCreatureUids();
    if (busy.has(parentA) || busy.has(parentB)) return { ok: false, message: 'One of these creatures is already busy breeding.' };
    const structureId = def.breedStructure;
    const eligibility = getBreedEligibility(a.speciesId, bb.speciesId, structureId, this.activeEventIds());
    if (!eligibility.ok) {
      const msg = BLOCK_MESSAGES[eligibility.reason ?? 'incompatible'];
      this.toast(msg, 'warn');
      this.audio.playSfx('error');
      return { ok: false, message: msg };
    }
    const cost = breedCost(structureId, [CREATURES[a.speciesId].rarity, CREATURES[bb.speciesId].rarity]);
    if (this.state.resources.coins < cost) {
      const msg = `Breeding costs ${cost} coins.`;
      this.toast(msg, 'warn');
      this.audio.playSfx('error');
      return { ok: false, message: msg };
    }
    const now = Date.now();
    const seed = (hashString(`${structureUid}|${parentA}|${parentB}|${now}`) ^ (now & 0xffffffff)) >>> 0;
    const rng = mulberry32(seed);
    const childId = pickBreedOutcome(a.speciesId, bb.speciesId, structureId, this.activeEventIds(), rng);
    if (!childId) return { ok: false, message: BLOCK_MESSAGES.incompatible };
    const child = CREATURES[childId];
    let duration = breedDuration(child, structureId, [a.level, bb.level], b.level);
    let incubation = hatchDuration(child);
    // Gentle first-time boost so new players see the full loop quickly.
    if (this.state.stats.totalBreeds === 0) { duration = Math.min(duration, 10); incubation = Math.min(incubation, 8); }
    this.state.resources.coins -= cost;
    const job: BreedJob = {
      id: uid('breed'), parentA, parentB, parentSpecies: [a.speciesId, bb.speciesId], startedAt: now, endsAt: now + duration * 1000,
      structure: structureId, outcomeUidSeed: seed, outcome: childId, hatchAt: now + (duration + incubation) * 1000,
    };
    // Parents leave the stage while they are busy breeding.
    this.stripFromBands(parentA);
    this.stripFromBands(parentB);
    b.breed = job;
    this.audio.playSfx('confirm');
    this.toast(`Breeding started! ${duration}s to lay the egg.`, 'good', '💞');
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return { ok: true, message: 'Breeding started!' };
  }

  /** Hatch an egg sitting in a breeding structure. */
  hatchFromStructure(uidVal: string): boolean {
    const b = R.buildingById(this.island(), uidVal);
    if (!b?.breed?.completedAt || !b.breed.outcome) return false;
    const now = Date.now();
    if (now < (b.breed.hatchAt ?? 0)) { this.toast('The egg is still incubating…', 'info'); this.audio.playSfx('error'); return false; }
    const child = b.breed.outcome;
    b.breed = null;
    return this.hatchCreature(child, b, 'structure');
  }

  /** Hatch an egg incubating in a nursery. */
  hatchFromNursery(uidVal: string): boolean {
    const b = R.buildingById(this.island(), uidVal);
    if (!b?.hatch) return false;
    const egg: HatchEgg = b.hatch;
    if (Date.now() < egg.readyAt) { this.toast('The egg is still incubating…', 'info'); this.audio.playSfx('error'); return false; }
    b.hatch = null;
    return this.hatchCreature(egg.creatureId, b, 'nursery');
  }

  private hatchCreature(creatureId: string, building: PlacedBuilding, source: 'structure' | 'nursery'): boolean {
    void building; void source;
    const now = Date.now();
    const def = CREATURES[creatureId];
    if (!def) return false;
    const c: OwnedCreature = {
      uid: uid('c'), speciesId: creatureId, level: 1, xp: 0, stage: 0, happiness: 78, hunger: 65,
      lastFedAt: now, bornAt: now, lastCollect: now,
    };
    this.state.creatures[c.uid] = c;
    this.state.stats.totalHatches += 1;
    this.bumpProgress('hatch', { filter: creatureId });
    this.lastDiscoveryNew = false;
    const isNew = !this.state.discovered[creatureId];
    if (isNew) this.registerDiscovery(creatureId, 'hatch');
    else {
      this.gainPlayerXp(15);
    }
    this.audio.playSfx('hatch');
    this.events.emit('discovery', { speciesId: creatureId, creatureUid: c.uid });
    this.refreshScene();
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  private registerDiscovery(speciesId: string, source: 'hatch' | 'market' | 'event'): void {
    if (this.state.discovered[speciesId]) return;
    const def = CREATURES[speciesId];
    if (!def) return;
    this.lastDiscoveryNew = true;
    this.state.discovered[speciesId] = Date.now();
    this.state.stats.totalDiscoveries += 1;
    const coins = discoverBonusCoins(def);
    const gems = discoverBonusGems(def);
    this.state.resources.coins += coins;
    this.state.resources.gems += gems;
    this.state.stats.totalGemsCollected += gems;
    if (isEventActive(EVENT_MAP[def.unlock.eventId ?? ''] ?? EVENTS[0])) {
      if (def.unlock.method === 'event' && def.unlock.eventId) {
        this.state.event.points[def.unlock.eventId] = (this.state.event.points[def.unlock.eventId] ?? 0) + 10;
      }
    }
    this.gainPlayerXp(40);
    this.bumpProgress('discover', { filter: speciesId });
    this.bumpProgress('discover_combined', { filter: speciesId });
    void source;
  }

  // ------------------------------------------------------------------ creatures: care & progression

  evolutionInfo(uidVal: string): R.EvolutionCheck | null {
    const c = this.state.creatures[uidVal];
    if (!c) return null;
    const a = this.assignmentOf(uidVal);
    let habitatDef: BuildingDef | null = null;
    let islandId: IslandId = this.state.activeIsland;
    if (a) {
      const b = R.buildingById(this.state.islands[a.islandId], a.habitatUid);
      if (b) habitatDef = BUILDINGS[b.defId] ?? null;
      islandId = a.islandId;
    }
    return R.checkEvolution(c, habitatDef, islandId, this.state.resources.essence, this.state.resources.fragments, this.state.resources.coins);
  }

  feedCreature(uidVal: string, foodId: string): boolean {
    const c = this.state.creatures[uidVal];
    const food = FOODS[foodId];
    if (!c || !food) return false;
    if ((this.state.foods[foodId] ?? 0) <= 0) { this.toast(`No ${food.name} left. Grow or buy more!`, 'warn'); this.audio.playSfx('error'); return false; }
    const def = CREATURES[c.speciesId];
    const res = R.feedCreature(c, def, foodId);
    this.state.foods[foodId] = (this.state.foods[foodId] ?? 0) - 1;
    if (this.state.foods[foodId] <= 0) delete this.state.foods[foodId];
    this.state.stats.totalFeeds += 1;
    this.bumpProgress('feed', { filter: foodId });
    if (res.levelsGained > 0) {
      this.state.stats.totalLevelUps += res.levelsGained;
      this.bumpProgress('level_creature', { delta: res.levelsGained });
      this.gainPlayerXp(8 * res.levelsGained);
      this.toast(`${c.nickname || def.name} reached level ${c.level}!`, 'good', '⬆️');
      this.audio.playSfx('levelup');
      this.renderer.react(uidVal, 'levelup');
      this.events.emit('levelup', { creatureUid: uidVal });
    } else {
      this.renderer.react(uidVal, 'feed');
      this.audio.playSfx('feed');
      this.gainPlayerXp(2);
    }
    if (res.favorite) this.toast(`${c.nickname || def.name} loved the ${food.name}! +${res.xpGained} XP`, 'good', '💛');
    this.saveNow();
    this.emitState();
    return true;
  }

  petCreature(uidVal: string): void {
    const c = this.state.creatures[uidVal];
    if (!c) return;
    c.happiness = clamp(c.happiness + 5, 0, 100);
    this.renderer.react(uidVal, 'pet');
    this.audio.playSfx('pop');
    this.emitState();
  }

  evolveCreature(uidVal: string): boolean {
    const c = this.state.creatures[uidVal];
    if (!c) return false;
    const def = CREATURES[c.speciesId];
    const info = this.evolutionInfo(uidVal);
    if (!info) { this.toast('This creature has reached its final form.', 'info'); return false; }
    if (!info.ok) {
      this.toast(`Not ready yet: ${info.missing.join(', ')}`, 'warn');
      this.audio.playSfx('error');
      return false;
    }
    const element = def.elements[0];
    const req = info.req;
    if (req.essence) this.state.resources.essence[element] = (this.state.resources.essence[element] ?? 0) - req.essence;
    if (req.fragments) this.state.resources.fragments -= req.fragments;
    if (req.coins) this.state.resources.coins -= req.coins;
    c.stage = Math.min(5, c.stage + 1) as EvolutionStage;
    this.state.stats.totalEvolutions += 1;
    this.bumpProgress('evolve', { filter: c.speciesId });
    this.gainPlayerXp(45 * c.stage);
    this.audio.playSfx('evolve');
    this.renderer.react(uidVal, 'evolve');
    this.toast(`${c.nickname || def.name} evolved into its ${['Hatchling', 'Young', 'Mature', 'Advanced', 'Ascended', 'Legendary'][c.stage]} form!`, 'discovery', '🌟');
    this.events.emit('evolve', { creatureUid: uidVal, stage: c.stage });
    this.refreshScene();
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ creatures: homes

  assignCreature(creatureUid: string, habitatUid: string): boolean {
    const c = this.state.creatures[creatureUid];
    const isl = this.island();
    const b = R.buildingById(isl, habitatUid);
    const def = b ? BUILDINGS[b.defId] : null;
    const cdef = c ? CREATURES[c.speciesId] : null;
    if (!c || !b || !def?.habitat || !cdef) return false;
    if (!R.canLiveIn(cdef, def)) {
      this.toast(`${cdef.name} cannot live in a ${def.name}. It needs a habitat for ${cdef.elements.map((e) => ELEMENTS[e].name).join(' or ')}.`, 'warn');
      this.audio.playSfx('error');
      return false;
    }
    const cap = R.habitatCapacity(def, b.level);
    const used = new Set<number>();
    for (const [u, a] of Object.entries(isl.assignments)) {
      if (a.habitatUid === habitatUid && u !== creatureUid) used.add(a.slot);
    }
    let slot = -1;
    for (let i = 0; i < cap; i++) if (!used.has(i)) { slot = i; break; }
    if (slot < 0) {
      this.toast(`${def.name} is full (${cap}/${cap}). Upgrade it or build another habitat.`, 'warn');
      this.audio.playSfx('error');
      return false;
    }
    for (const id of ISLAND_IDS) {
      const a = this.state.islands[id].assignments[creatureUid];
      if (a && a.habitatUid === habitatUid && id === isl.id) return true;
      if (id !== isl.id) this.stripFromBands(creatureUid, id);
      delete this.state.islands[id].assignments[creatureUid];
    }
    isl.assignments[creatureUid] = { habitatUid, slot };
    c.lastCollect = Date.now();
    if (c.hunger < 30) c.hunger = 30;
    this.audio.playSfx('place');
    this.toast(`${c.nickname || cdef.name} moved into ${def.name}!`, 'good', '🏡');
    this.override = null;
    this.refreshScene();
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  autoAssign(creatureUid: string): boolean {
    const c = this.state.creatures[creatureUid];
    if (!c) return false;
    const cdef = CREATURES[c.speciesId];
    const isl = this.island();
    for (const b of isl.buildings) {
      const def = BUILDINGS[b.defId];
      if (!def?.habitat) continue;
      if (!R.canLiveIn(cdef, def)) continue;
      const cap = R.habitatCapacity(def, b.level);
      const used = new Set(Object.values(isl.assignments).filter((a) => a.habitatUid === b.uid).map((a) => a.slot));
      let free = false;
      for (let i = 0; i < cap; i++) if (!used.has(i)) { free = true; break; }
      if (free) return this.assignCreature(creatureUid, b.uid);
    }
    return false;
  }

  // ------------------------------------------------------------------ stage band

  /** Stage where the creature performs on the active island, or null. */
  bandStageOf(creatureUid: string): { building: PlacedBuilding; slot: number } | null {
    const isl = this.island();
    for (const b of isl.buildings) {
      if (!R.bandSlots(BUILDINGS[b.defId])) continue;
      const slot = R.bandMembers(b, this.state.creatures).indexOf(creatureUid);
      if (slot >= 0) return { building: b, slot };
    }
    return null;
  }

  addToBand(stageUid: string, creatureUid: string): boolean {
    const isl = this.island();
    const b = R.buildingById(isl, stageUid);
    const def = b ? BUILDINGS[b.defId] : null;
    const slots = R.bandSlots(def);
    const c = this.state.creatures[creatureUid];
    const cdef = c ? CREATURES[c.speciesId] : null;
    if (!b || !def || slots <= 0 || !c || !cdef) return false;
    const band = R.bandMembers(b, this.state.creatures);
    if (band.includes(creatureUid)) return true;
    const cname = c.nickname || cdef.name;
    if (this.busyCreatureUids().has(creatureUid)) {
      this.toast(`${cname} is busy breeding.`, 'warn');
      this.audio.playSfx('error');
      return false;
    }
    if (band.length >= slots) {
      this.toast(`The band on the ${def.name} is full (${slots}/${slots}).`, 'warn');
      this.audio.playSfx('error');
      return false;
    }
    this.stripFromBands(creatureUid);
    b.band = [...band, creatureUid];
    this.audio.playSfx('confirm');
    this.toast(`${cname} joined the band on the ${def.name}!`, 'good', '🎶');
    this.override = null;
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return true;
  }

  removeFromBand(stageUid: string, creatureUid: string): boolean {
    const isl = this.island();
    const b = R.buildingById(isl, stageUid);
    if (!b || !R.bandSlots(BUILDINGS[b.defId]) || !b.band?.includes(creatureUid)) return false;
    const c = this.state.creatures[creatureUid];
    const cname = c ? (c.nickname || CREATURES[c.speciesId]?.name || 'Creature') : 'Creature';
    b.band = b.band.filter((u) => u !== creatureUid);
    if (b.band.length === 0) delete b.band;
    this.audio.playSfx('cancel');
    this.toast(`${cname} left the stage.`, 'info');
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return true;
  }

  /** Remove a creature from every stage band (all islands, or one island). */
  private stripFromBands(creatureUid: string, islandId?: IslandId): void {
    for (const id of ISLAND_IDS) {
      if (islandId && id !== islandId) continue;
      for (const b of this.state.islands[id].buildings) {
        if (!b.band?.includes(creatureUid)) continue;
        b.band = b.band.filter((u) => u !== creatureUid);
        if (b.band.length === 0) delete b.band;
      }
    }
  }

  // ------------------------------------------------------------------ bandstand jam

  /** Bandstand jam state for the active island: automatic every 3 min, or started with Start jam now. */
  stageJam(now = Date.now()): { stage: PlacedBuilding | null; active: boolean; nextAt: number; secondsLeft: number } {
    if (!this.state) return { stage: null, active: false, nextAt: 0, secondsLeft: 0 };
    const stage = R.stageBuilding(this.island());
    if (!stage) return { stage: null, active: false, nextAt: 0, secondsLeft: 0 };
    const timing = R.stageJamTiming(stage, now);
    const forcedEnd = this.jamStartAt > 0 ? this.jamStartAt + R.STAGE_JAM_DURATION_SEC * 1000 : 0;
    const forced = now < forcedEnd;
    const active = timing.active || forced;
    const endsAt = Math.max(timing.active ? timing.endsAt : 0, forced ? forcedEnd : 0);
    return { stage, active, nextAt: timing.nextAt, secondsLeft: active ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0 };
  }

  /** Start a bandstand jam right now. False when there is no bandstand or a jam is already live. */
  startStageJam(now = Date.now()): boolean {
    if (!this.state) return false;
    const jam = this.stageJam(now);
    if (!jam.stage || jam.active) return false;
    this.jamStartAt = now;
    this.audio.playSfx('confirm');
    this.refreshScene();
    this.audioKey = '';
    this.syncAudio(true);
    this.emitState();
    return true;
  }

  /** Watch for jam start/end: gather or release the creatures, switch the mix and announce the jam. */
  private syncJam(now: number): void {
    if (!this.state) return;
    const active = this.stageJam(now).active;
    if (active === this.jamActive) return;
    this.jamActive = active;
    if (active) {
      const stage = R.stageBuilding(this.island());
      const def = stage ? BUILDINGS[stage.defId] : null;
      this.toast(`Bandstand Jam! All creatures are meeting at the ${def?.name ?? 'bandstand'} and playing their own music.`, 'good', 'stage');
    }
    this.refreshScene();
    this.audioKey = '';
    this.syncAudio(true);
  }

  unassignCreature(creatureUid: string): boolean {
    let removed = false;
    this.stripFromBands(creatureUid);
    for (const id of ISLAND_IDS) {
      if (this.state.islands[id].assignments[creatureUid]) { delete this.state.islands[id].assignments[creatureUid]; removed = true; }
    }
    if (!removed) return false;
    this.audio.playSfx('cancel');
    if (this.selection?.id === creatureUid) this.select(null);
    this.refreshScene();
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  renameCreature(uidVal: string, name: string): void {
    const c = this.state.creatures[uidVal];
    if (!c) return;
    const clean = name.trim().slice(0, 18);
    c.nickname = clean || undefined;
    this.saveNow();
    this.emitState();
  }

  toggleFavoriteCreature(uidVal: string): void {
    const c = this.state.creatures[uidVal];
    if (!c) return;
    c.favorite = !c.favorite;
    this.saveNow();
    this.emitState();
  }

  auditionCreature(uidVal: string): void {
    const c = this.state.creatures[uidVal];
    if (!c) return;
    const def = CREATURES[c.speciesId];
    void this.audio.unlock().then(() => this.audio.previewCreature(def.id, creatureMusicWithVoice(def.music, c.voiceOverride), c.stage, resolveHarmony(def.music.harmony, c.harmony) ?? undefined));
    this.audio.playSfx('pop');
  }

  // ------------------------------------------------------------------ sound lab (tempo, beats, pitch, harmony)

  /** Tempo offset in BPM from the island style (-30..+30). 0 = style default. */
  setTempoOffset(offset: number): void {
    const isl = this.island();
    const v = clamp(Math.round(offset), -30, 30);
    if (v === 0) delete isl.tempoOffset; else isl.tempoOffset = v;
    this.audioKey = '';
    this.syncAudio(true);
    this.emitState();
  }

  /** Beat swing for the whole island (0..0.35). null = the theme's own swing. */
  setSwing(swing: number | null): void {
    const isl = this.island();
    if (swing === null) delete isl.swing; else isl.swing = clamp(swing, 0, 0.35);
    this.audioKey = '';
    this.syncAudio(true);
    this.emitState();
  }

  /** Key shift in semitones (-6..+6). 0 = island key. */
  setPitchShift(semitones: number): void {
    const isl = this.island();
    const v = clamp(Math.round(semitones), -6, 6);
    if (v === 0) delete isl.pitchShift; else isl.pitchShift = v;
    this.audioKey = '';
    this.syncAudio(true);
    this.emitState();
  }

  /** Back to the island defaults for tempo, beats and pitch. */
  resetSoundLab(): void {
    const isl = this.island();
    delete isl.tempoOffset; delete isl.swing; delete isl.pitchShift;
    this.noteMixChange();
    this.audioKey = '';
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
  }

  /** Harmony for one character: a mode, 'off', or null to go back to the species' own harmony. */
  setCreatureHarmony(uidVal: string, mode: HarmonySetting | null): void {
    const c = this.state.creatures[uidVal];
    if (!c) return;
    if (mode !== null && !isHarmonySetting(mode)) return;
    if (mode) c.harmony = mode; else delete c.harmony;
    this.noteMixChange();
    this.audioKey = '';
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
  }

  /** Give one character its own voice style (sound). Pass null to go back to the species voice. */
  setCreatureVoice(uidVal: string, voice: VoiceId | null): void {
    const c = this.state.creatures[uidVal];
    if (!c) return;
    const def = CREATURES[c.speciesId];
    if (!def) return;
    if (voice && voice !== def.music.voice && !voiceChoicesFor(def.music).some((v) => v.id === voice)) return;
    if (!voice || voice === def.music.voice) delete c.voiceOverride;
    else c.voiceOverride = voice;
    this.noteMixChange();
    this.audioKey = '';
    this.syncAudio(true);
    this.auditionCreature(uidVal);
    this.saveNow();
    this.emitState();
  }

  // ------------------------------------------------------------------ market

  marketAvailable(speciesId: string): { ok: boolean; reason?: string; price: number } {
    const def = CREATURES[speciesId];
    if (!def || def.unlock.method !== 'market' || !def.unlock.priceCoins) return { ok: false, reason: 'Not sold in the egg market', price: 0 };
    if (!this.state.islands[def.unlock.island].discovered) return { ok: false, reason: `Discover ${ISLANDS[def.unlock.island].name} first`, price: def.unlock.priceCoins };
    return { ok: true, price: def.unlock.priceCoins };
  }

  buyMarketCreature(speciesId: string): boolean {
    const avail = this.marketAvailable(speciesId);
    const def = CREATURES[speciesId];
    if (!avail.ok || !def) { this.toast(avail.reason ?? 'Not available.', 'warn'); this.audio.playSfx('error'); return false; }
    if (this.state.resources.coins < avail.price) { this.toast(`Needs ${avail.price.toLocaleString()} coins.`, 'warn'); this.audio.playSfx('error'); return false; }
    this.state.resources.coins -= avail.price;
    const now = Date.now();
    const c: OwnedCreature = {
      uid: uid('c'), speciesId, level: 1, xp: 0, stage: 0, happiness: 80, hunger: 70, lastFedAt: now, bornAt: now, lastCollect: now,
    };
    this.state.creatures[c.uid] = c;
    this.lastDiscoveryNew = false;
    const isNew = !this.state.discovered[speciesId];
    if (isNew) this.registerDiscovery(speciesId, 'market');
    this.audio.playSfx('gem');
    this.events.emit('discovery', { speciesId, creatureUid: c.uid });
    this.saveNow();
    this.emitState();
    return true;
  }

  buyFood(foodId: string, count = 1): boolean {
    const food: FoodDef | undefined = FOODS[foodId];
    if (!food) return false;
    if (food.priceCoins > 0) {
      const total = food.priceCoins * count;
      if (this.state.resources.coins < total) { this.toast(`Needs ${total.toLocaleString()} coins.`, 'warn'); this.audio.playSfx('error'); return false; }
      this.state.resources.coins -= total;
      this.state.foods[foodId] = (this.state.foods[foodId] ?? 0) + count;
      this.bumpProgress('buy_food', { delta: count });
      this.audio.playSfx('coin');
      this.toast(`Bought ${count} ${food.name}.`, 'good', food.icon);
    } else if (food.priceGems) {
      const total = food.priceGems * count;
      if (this.state.resources.gems < total) { this.toast(`Needs ${total} gems.`, 'warn'); this.audio.playSfx('error'); return false; }
      this.state.resources.gems -= total;
      this.state.foods[foodId] = (this.state.foods[foodId] ?? 0) + count;
      this.audio.playSfx('gem');
      this.toast(`Bought ${count} ${food.name}.`, 'good', food.icon);
    } else return false;
    this.saveNow();
    this.emitState();
    return true;
  }

  buyStarOffer(kind: 'fragment' | 'essence'): boolean {
    const cost = kind === 'fragment' ? 5 : 8;
    if (this.state.resources.stars < cost) { this.toast(`Needs ${cost} stars. Complete achievements to earn stars!`, 'warn'); this.audio.playSfx('error'); return false; }
    this.state.resources.stars -= cost;
    if (kind === 'fragment') {
      this.state.resources.fragments += 1;
      this.toast('Exchanged 5 stars for 1 Musical Fragment.', 'good', '🎼');
    } else {
      const el = ISLANDS[this.state.activeIsland].element;
      this.state.resources.essence[el] = (this.state.resources.essence[el] ?? 0) + 2;
      this.toast(`Exchanged 8 stars for 2 ${ELEMENTS[el].name} Essence.`, 'good', '✨');
    }
    this.audio.playSfx('star');
    this.saveNow();
    this.emitState();
    return true;
  }

  skinOwned(speciesId: string, skinId: string): boolean {
    return !!this.state.flags[`skin_${speciesId}_${skinId}`];
  }

  buySkin(speciesId: string, skinId: string): boolean {
    const def = CREATURES[speciesId];
    const skin = def?.skins?.find((s) => s.id === skinId);
    if (!skin) return false;
    if (this.skinOwned(speciesId, skinId)) return true;
    if (this.state.resources.gems < skin.priceGems) { this.toast(`Needs ${skin.priceGems} gems.`, 'warn'); this.audio.playSfx('error'); return false; }
    this.state.resources.gems -= skin.priceGems;
    this.state.flags[`skin_${speciesId}_${skinId}`] = true;
    this.audio.playSfx('gem');
    this.toast(`Unlocked the ${skin.name} look for ${def.name}!`, 'good', '🎨');
    this.saveNow();
    this.emitState();
    return true;
  }

  applySkin(creatureUid: string, skinId: string | undefined): boolean {
    const c = this.state.creatures[creatureUid];
    if (!c) return false;
    if (skinId && !this.skinOwned(c.speciesId, skinId)) return false;
    c.skinId = skinId;
    this.refreshScene();
    this.saveNow();
    this.emitState();
    return true;
  }

  releaseCreature(creatureUid: string): boolean {
    const c = this.state.creatures[creatureUid];
    if (!c) return false;
    const isl = this.island();
    const busyHere = isl.buildings.some((b) => b.breed && !b.breed.completedAt && (b.breed.parentA === creatureUid || b.breed.parentB === creatureUid));
    if (busyHere) { this.toast('This creature is busy breeding.', 'warn'); return false; }
    const def = CREATURES[c.speciesId];
    const refund = Math.round(def.coinRate * 15);
    this.unassignCreature(creatureUid);
    delete this.state.creatures[creatureUid];
    this.state.resources.coins += refund;
    this.toast(`${c.nickname || def.name} flew off to join the wild chorus. +${refund} coins.`, 'info', '🕊️');
    if (this.selection?.id === creatureUid) this.select(null);
    this.refreshScene();
    this.syncAudio(true);
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ player XP, rewards, quests

  gainPlayerXp(amount: number): void {
    if (amount <= 0 || !this.state) return;
    this.state.playerXp += amount;
    let leveled = 0;
    while (this.state.playerLevel < 60 && this.state.playerXp >= R.playerXpForNext(this.state.playerLevel)) {
      this.state.playerXp -= R.playerXpForNext(this.state.playerLevel);
      this.state.playerLevel += 1;
      leveled += 1;
      this.state.resources.gems += 2;
    }
    if (leveled > 0) {
      this.toast(`Conductor level ${this.state.playerLevel} — ${R.playerTitle(this.state.playerLevel)}! +${leveled * 2} gems`, 'good', '⭐');
      this.audio.playSfx('levelup');
      this.bumpProgress('reach_level', { value: this.state.playerLevel, set: true });
    }
  }

  /** Every quest currently visible to the player with live progress. */
  listActiveQuests(now: number = Date.now()): ActiveQuestView[] {
    const out: ActiveQuestView[] = [];
    for (const def of STORY_QUESTS) {
      out.push({ def, kind: 'story', progress: this.state.quests.progress[def.id] ?? 0, claimed: !!this.state.quests.claimed[def.id] });
    }
    for (const def of dailyQuests(now)) {
      out.push({ def, kind: 'daily', progress: this.state.daily.progress[def.id] ?? 0, claimed: !!this.state.daily.claimed[def.id] });
    }
    for (const def of weeklyQuests(now)) {
      out.push({ def, kind: 'weekly', progress: this.state.weekly.progress[def.id] ?? 0, claimed: !!this.state.weekly.claimed[def.id] });
    }
    for (const ev of activeEvents(now)) {
      for (const def of ev.quests) {
        out.push({ def, kind: 'event', eventId: ev.id, progress: this.state.quests.progress[def.id] ?? 0, claimed: !!this.state.quests.claimed[def.id] });
      }
    }
    return out;
  }

  /** Advance every active quest that listens to `metric`. */
  bumpProgress(metric: QuestMetric, opts: { filter?: string; delta?: number; value?: number; set?: boolean } = {}): void {
    if (!this.state) return;
    const now = Date.now();
    for (const q of this.listActiveQuests(now)) {
      if (q.def.metric !== metric) continue;
      if (q.def.filter && q.def.filter !== opts.filter) continue;
      if (q.def.target <= 0) continue;
      if (q.claimed) continue;
      const store = q.kind === 'daily' ? this.state.daily.progress : q.kind === 'weekly' ? this.state.weekly.progress : this.state.quests.progress;
      const cur = store[q.def.id] ?? 0;
      if (cur >= q.def.target) continue;
      const next = opts.set ? Math.max(cur, opts.value ?? 0) : cur + (opts.delta ?? 1);
      store[q.def.id] = clamp(next, 0, q.def.target);
      if (store[q.def.id] >= q.def.target) {
        const key = `${q.kind}:${q.def.id}`;
        if (!this.notifiedQuests.has(key)) {
          this.notifiedQuests.add(key);
          this.toast(`Quest ready to claim: ${q.def.title}`, 'good', '📜');
          this.audio.playSfx('quest');
        }
      }
    }
  }

  claimQuest(kind: ActiveQuestView['kind'], questId: string): boolean {
    const q = this.listActiveQuests().find((x) => x.kind === kind && x.def.id === questId);
    if (!q) return false;
    const reward = q.def.reward as Parameters<Game['grantReward']>[0];
    if (q.claimed) return false;
    if (q.progress < q.def.target) { this.toast('Quest is not finished yet.', 'warn'); this.audio.playSfx('error'); return false; }
    const store = kind === 'daily' ? this.state.daily.claimed : kind === 'weekly' ? this.state.weekly.claimed : this.state.quests.claimed;
    store[questId] = true;
    this.grantReward(reward, q.eventId);
    this.gainPlayerXp(25);
    this.audio.playSfx('quest');
    this.toast(`Quest complete: ${q.def.title}!`, 'good', '🎉');
    this.saveNow();
    this.emitState();
    return true;
  }

  grantReward(reward: {
    coins?: number; gems?: number; stars?: number; fragments?: number;
    essence?: Partial<Record<ElementId, number>>; eventCurrency?: Record<string, number>;
    foodId?: string; foodCount?: number;
  }, eventId?: string): void {
    const r = this.state.resources;
    if (reward.coins) r.coins += reward.coins;
    if (reward.gems) { r.gems += reward.gems; this.state.stats.totalGemsCollected += reward.gems; }
    if (reward.stars) r.stars += reward.stars;
    if (reward.fragments) r.fragments += reward.fragments;
    if (reward.essence) for (const [el, n] of Object.entries(reward.essence)) {
      if (n) r.essence[el as ElementId] = (r.essence[el as ElementId] ?? 0) + n;
    }
    if (reward.eventCurrency) for (const [evId, n] of Object.entries(reward.eventCurrency)) {
      if (!n) continue;
      r.eventCurrency[evId] = (r.eventCurrency[evId] ?? 0) + n;
      this.state.event.points[evId] = (this.state.event.points[evId] ?? 0) + n;
    }
    if (reward.foodId && reward.foodCount) this.state.foods[reward.foodId] = (this.state.foods[reward.foodId] ?? 0) + reward.foodCount;
    void eventId;
  }

  refreshAchievements(_now: number): void {
    if (!this.state) return;
    this.bumpProgress('reach_level', { value: this.state.playerLevel, set: true });
    const s = this.state.stats;
    let maxLevel = 0;
    let totalLevels = 0;
    for (const c of Object.values(this.state.creatures)) { if (c.level > maxLevel) maxLevel = c.level; totalLevels += c.level; }
    const values: Record<string, number> = {
      hatch: s.totalHatches, breed: s.totalBreeds, discover: Object.keys(this.state.discovered).length, feed: s.totalFeeds,
      evolve: s.totalEvolutions, max_level: maxLevel, islands_discovered: ISLAND_IDS.filter((i) => this.state.islands[i].discovered).length,
      total_buildings: s.totalBuildingsPlaced, total_songs: this.state.songs.length,
      total_creatures: Object.keys(this.state.creatures).length, total_species: Object.keys(this.state.discovered).length,
      total_levels: totalLevels, total_stars: this.state.resources.stars, reach_level: this.state.playerLevel,
      collect_coins: s.totalCoinsCollected, place_building: s.totalBuildingsPlaced, visit_friend: s.totalVisits,
      music_save: s.totalSongsSaved, play_music: s.totalMusicBars, level_creature: s.totalLevelUps,
      mix: Number(this.state.flags['mix_changes'] ?? 0),
    };
    for (const a of ACHIEVEMENTS) {
      const value = Math.min(a.target, values[a.metric] ?? 0);
      const prev = this.state.achievements[a.id] ?? { progress: 0, claimed: false };
      if (value !== prev.progress) prev.progress = value;
      this.state.achievements[a.id] = prev;
      if (value >= a.target && !prev.claimed && !this.notifiedQuests.has(`ach:${a.id}`)) {
        this.notifiedQuests.add(`ach:${a.id}`);
        this.toast(`Achievement unlocked: ${a.title}!`, 'good', '🏆');
        this.audio.playSfx('star');
      }
    }
  }

  claimAchievement(id: string): boolean {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) return false;
    this.refreshAchievements(Date.now());
    const rec = this.state.achievements[id] ?? { progress: 0, claimed: false };
    if (rec.claimed) return false;
    if (rec.progress < a.target) { this.toast('Keep going — not unlocked yet.', 'info'); return false; }
    rec.claimed = true;
    this.state.achievements[id] = rec;
    this.grantReward(a.reward);
    if (a.reward.title) this.state.flags['title'] = a.reward.title;
    this.gainPlayerXp(20);
    this.audio.playSfx('star');
    this.toast(`Achievement claimed: ${a.title}! +${a.reward.stars} ★`, 'good', '🏆');
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ events

  eventTrackClaimed(eventId: string, index: number): boolean {
    return !!this.state.event.claimed[`track_${eventId}_${index}`];
  }

  claimEventTrack(eventId: string, index: number): boolean {
    const ev = EVENT_MAP[eventId];
    if (!ev || !isEventActive(ev)) return false;
    const tier = ev.rewardTrack[index];
    if (!tier) return false;
    const key = `track_${eventId}_${index}`;
    if (this.state.event.claimed[key]) return false;
    const points = this.state.event.points[eventId] ?? 0;
    if (points < tier.points) { this.toast(`Collect ${tier.points - points} more ${ev.currencyName} to claim.`, 'info'); return false; }
    this.state.event.claimed[key] = true;
    this.grantReward(tier.reward, eventId);
    this.audio.playSfx('gift');
    this.toast('Festival reward claimed!', 'good', ev.currencyIcon);
    this.saveNow();
    this.emitState();
    return true;
  }

  eventOfferAvailable(eventId: string, offerId: string): { ok: boolean; reason?: string } {
    const ev = EVENT_MAP[eventId];
    const offer = ev?.shop.find((o) => o.id === offerId);
    if (!ev || !offer) return { ok: false, reason: 'Unknown offer' };
    if (!isEventActive(ev)) return { ok: false, reason: 'Event has ended' };
    if (offer.kind === 'building' && offer.refId && this.state.event.owned.includes(offer.refId)) return { ok: false, reason: 'Already owned' };
    const bal = this.state.resources.eventCurrency[eventId] ?? 0;
    if (bal < offer.cost) return { ok: false, reason: `Needs ${offer.cost} ${ev.currencyName}` };
    return { ok: true };
  }

  buyEventOffer(eventId: string, offerId: string): boolean {
    const ev = EVENT_MAP[eventId];
    const offer = ev?.shop.find((o) => o.id === offerId);
    if (!ev || !offer) return false;
    const av = this.eventOfferAvailable(eventId, offerId);
    if (!av.ok) { this.toast(av.reason ?? 'Not available.', 'warn'); this.audio.playSfx('error'); return false; }
    const bal = this.state.resources.eventCurrency[eventId] ?? 0;
    this.state.resources.eventCurrency[eventId] = bal - offer.cost;
    if (offer.kind === 'building' && offer.refId) {
      this.state.event.owned.push(offer.refId);
      if (!this.state.unlockedBuildings.includes(offer.refId)) this.state.unlockedBuildings.push(offer.refId);
      this.toast(`Unlocked ${offer.name}! Place it from the Build menu.`, 'good', '🏗️');
    } else if (offer.kind === 'food' && offer.refId) {
      this.state.foods[offer.refId] = (this.state.foods[offer.refId] ?? 0) + (offer.amount ?? 1);
      this.toast(`Received ${offer.name}!`, 'good', FOODS[offer.refId]?.icon ?? '🍬');
    } else if (offer.kind === 'gems') {
      this.state.resources.gems += offer.amount ?? 1;
      this.toast(`Received ${offer.amount ?? 1} gems!`, 'good', '💎');
    } else if (offer.kind === 'fragment') {
      this.state.resources.fragments += offer.amount ?? 1;
      this.toast(`Received ${offer.amount ?? 1} musical fragments!`, 'good', '🎼');
    }
    this.audio.playSfx('gift');
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ songs: save, replay, share

  private b64Encode(value: unknown): string {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  }

  private b64Decode<T>(code: string): T | null {
    try {
      const norm = code.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
      const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
      const bin = atob(padded);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes)) as T;
    } catch { return null; }
  }

  saveSong(name: string): SavedSong | null {
    const isl = this.island();
    const def = ISLANDS[isl.id];
    const style = this.currentStyle(isl);
    const arrangement: SavedSong['arrangement'] = [];
    for (const b of isl.buildings) {
      const bdef = BUILDINGS[b.defId];
      if (!bdef?.habitat) continue;
      const occ = Object.entries(isl.assignments).filter(([, a]) => a.habitatUid === b.uid).sort((x, y) => x[1].slot - y[1].slot);
      for (const [cuid] of occ) {
        const c = this.state.creatures[cuid];
        if (!c) continue;
        arrangement.push({ speciesId: c.speciesId, stage: c.stage, muted: !!c.muted, volume: c.volume ?? 1, ...(c.voiceOverride ? { voice: c.voiceOverride } : {}), ...(c.harmony ? { harmony: c.harmony } : {}) });
      }
    }
    if (arrangement.length === 0) {
      this.toast('Move some creatures into habitats before saving a song.', 'warn');
      this.audio.playSfx('error');
      return null;
    }
    const song: SavedSong = {
      id: uid('song'), name: (name.trim() || `${def.name} Mix`).slice(0, 32), islandId: isl.id, styleId: style.id,
      createdAt: Date.now(), arrangement, theme: style.theme, bpm: this.islandBpm(isl),
      root: this.islandRoot(isl), scale: def.music.scale, likes: 0,
    };
    this.state.songs.unshift(song);
    if (this.state.songs.length > 30) this.state.songs.length = 30;
    this.state.stats.totalSongsSaved += 1;
    this.bumpProgress('music_save', { filter: isl.id });
    this.gainPlayerXp(15);
    this.audio.playSfx('confirm');
    this.toast(`Saved "${song.name}" to your songbook.`, 'good', '💾');
    this.saveNow();
    this.emitState();
    return song;
  }

  deleteSong(id: string): void {
    if (this.override?.kind === 'song' && this.override.id === id) this.stopOverride();
    this.state.songs = this.state.songs.filter((s) => s.id !== id);
    this.saveNow();
    this.emitState();
  }

  playSavedSong(id: string): boolean {
    const song = this.state.songs.find((s) => s.id === id);
    if (!song) return false;
    const islDef = ISLANDS[song.islandId];
    void this.audio.unlock().then(() => {
      this.override = { kind: 'song', id, label: `Songbook · ${song.name}` };
      this.soloChannel = null;
      this.syncAudio(true);
      this.refreshScene();
      this.emitState();
    });
    void islDef;
    return true;
  }

  shareSongCode(id: string): string | null {
    const song = this.state.songs.find((s) => s.id === id);
    if (!song) return null;
    return `HELIOS1.${this.b64Encode({ n: song.name, i: song.islandId, t: song.theme, b: song.bpm, r: song.root, s: song.scale, a: song.arrangement })}`;
  }

  importSongCode(code: string): boolean {
    const trimmed = code.trim();
    const payload = trimmed.startsWith('HELIOS1.') ? trimmed.slice(8) : trimmed;
    const data = this.b64Decode<{ n?: string; i?: string; t?: string; b?: number; r?: number; s?: string; a?: SavedSong['arrangement'] }>(payload);
    if (!data || !Array.isArray(data.a) || !data.t || typeof data.b !== 'number' || typeof data.r !== 'number') {
      this.toast('That song code is not valid.', 'bad');
      this.audio.playSfx('error');
      return false;
    }
    const arr = data.a.filter((a) => a && CREATURES[a.speciesId]).slice(0, 12).map((a) => {
      const def = CREATURES[a.speciesId];
      const voice = isVoiceId(a.voice) && a.voice !== def.music.voice && voiceChoicesFor(def.music).some((v) => v.id === a.voice) ? a.voice : undefined;
      const harmony: HarmonySetting | undefined = isHarmonySetting(a.harmony) ? a.harmony : undefined;
      return {
        speciesId: a.speciesId, stage: clamp(Number(a.stage) || 0, 0, 5) as EvolutionStage, muted: !!a.muted, volume: clamp(Number(a.volume) || 1, 0, 1),
        ...(voice ? { voice } : {}), ...(harmony ? { harmony } : {}),
      };
    });
    if (arr.length === 0) { this.toast('That song has no creatures.', 'bad'); return false; }
    const islandId = (ISLAND_IDS as string[]).includes(data.i ?? '') ? (data.i as IslandId) : 'verdant';
    const song: SavedSong = {
      id: uid('song'), name: (data.n || 'Shared Song').slice(0, 32), islandId, styleId: ISLANDS[islandId].music.styles[0].id,
      createdAt: Date.now(), arrangement: arr, theme: data.t as SavedSong['theme'], bpm: clamp(data.b, 60, 180), root: clamp(data.r, 36, 84),
      scale: data.s || 'major', likes: 0,
    };
    this.state.songs.unshift(song);
    if (this.state.songs.length > 30) this.state.songs.length = 30;
    this.audio.playSfx('quest');
    this.toast(`Imported song "${song.name}"!`, 'good', '🎵');
    this.saveNow();
    this.emitState();
    return true;
  }

  // ------------------------------------------------------------------ social circle

  visitFriend(friendId: string): boolean {
    const f = CIRCLE.find((c) => c.id === friendId);
    if (!f) return false;
    void this.audio.unlock().then(() => {
      this.override = { kind: 'friend', id: friendId, label: `${f.name} · ${f.songName}` };
      this.soloChannel = null;
      this.state.stats.totalVisits += 1;
      this.state.social.visits.push({ friendId, at: Date.now() });
      if (this.state.social.visits.length > 50) this.state.social.visits.shift();
      this.bumpProgress('visit_friend', { filter: friendId });
      this.gainPlayerXp(10);
      this.syncAudio(true);
      this.refreshScene();
      this.audio.playSfx('travel');
      this.saveNow();
      this.emitState();
    });
    return true;
  }

  stopOverride(): void {
    if (!this.override) return;
    this.override = null;
    this.soloChannel = null;
    this.syncAudio(true);
    this.refreshScene();
    this.audio.playSfx('cancel');
    this.emitState();
  }

  rateFriend(friendId: string, stars: number): void {
    const f = CIRCLE.find((c) => c.id === friendId);
    if (!f) return;
    const prev = this.state.social.ratings[friendId] ?? 0;
    this.state.social.ratings[friendId] = clamp(Math.round(stars), 1, 5);
    if (prev === 0) f.likes += 1;
    this.audio.playSfx('star');
    this.toast(`You rated ${f.name}'s island ${clamp(Math.round(stars), 1, 5)} ★`, 'good', '⭐');
    this.saveNow();
    this.emitState();
  }

  sendGift(friendId: string): boolean {
    const f = CIRCLE.find((c) => c.id === friendId);
    if (!f) return false;
    const today = dayKey(Date.now());
    if (this.state.social.giftedToday[friendId] === today) { this.toast(`You already sent ${f.name} a gift today.`, 'info'); return false; }
    const cost = 50;
    if (this.state.resources.coins < cost) { this.toast('Sending a gift costs 50 coins.', 'warn'); this.audio.playSfx('error'); return false; }
    this.state.resources.coins -= cost;
    this.state.social.giftedToday[friendId] = today;
    const gift = GIFT_KINDS[hashString(friendId + today) % GIFT_KINDS.length];
    this.state.social.receivedGifts.push({ from: friendId, kind: gift.kind, amount: gift.amount, at: Date.now(), claimed: false });
    if (this.state.social.receivedGifts.length > 30) this.state.social.receivedGifts.shift();
    this.audio.playSfx('gift');
    this.toast(`Gift sent to ${f.name}! They sent back ${gift.label}. Claim it in the Circle.`, 'good', '🎁');
    this.saveNow();
    this.emitState();
    return true;
  }

  claimGift(index: number): boolean {
    const g = this.state.social.receivedGifts[index];
    if (!g || g.claimed) return false;
    g.claimed = true;
    if (g.kind === 'coins') this.state.resources.coins += g.amount;
    else if (g.kind === 'gems') { this.state.resources.gems += g.amount; this.state.stats.totalGemsCollected += g.amount; }
    else this.state.resources.fragments += g.amount;
    const f = CIRCLE.find((c) => c.id === g.from);
    this.audio.playSfx('gem');
    this.toast(`Claimed ${g.amount} ${g.kind} from ${f?.name ?? 'a friend'}!`, 'good', '🎁');
    this.saveNow();
    this.emitState();
    return true;
  }

  updateProfile(patch: Partial<{ profileName: string; avatarId: number; bio: string; allowVisits: boolean; showOnLeaderboard: boolean }>): void {
    const s = this.state.social;
    if (patch.profileName !== undefined) s.profileName = patch.profileName.trim().slice(0, 20) || 'Composer';
    if (patch.avatarId !== undefined) s.avatarId = clamp(Math.round(patch.avatarId), 0, 11);
    if (patch.bio !== undefined) s.bio = patch.bio.slice(0, 120);
    if (patch.allowVisits !== undefined) s.allowVisits = patch.allowVisits;
    if (patch.showOnLeaderboard !== undefined) s.showOnLeaderboard = patch.showOnLeaderboard;
    this.saveNow();
    this.emitState();
  }

  leaderboard(now: number = Date.now()): { id: string; name: string; title: string; avatarId: number; level: number; score: number; isPlayer: boolean; composer?: CircleComposer }[] {
    const rows: { id: string; name: string; title: string; avatarId: number; level: number; score: number; isPlayer: boolean; composer?: CircleComposer }[] = CIRCLE.map((c) => ({
      id: c.id, name: c.name, title: c.title, avatarId: c.avatarId, level: c.level, score: c.weeklyStars, isPlayer: false, composer: c,
    }));
    if (this.state.social.showOnLeaderboard) {
      void now;
      const islands = ISLAND_IDS.filter((i) => this.state.islands[i].discovered).length;
      const score = this.state.resources.stars * 12 + this.state.stats.totalDiscoveries * 10 + this.state.songs.length * 15 + islands * 30 + this.state.playerLevel * 8 + Math.floor(this.state.stats.totalMusicBars / 4);
      rows.push({
        id: 'player', name: this.state.social.profileName, title: String(this.state.flags['title'] || R.playerTitle(this.state.playerLevel)),
        avatarId: this.state.social.avatarId, level: this.state.playerLevel, score, isPlayer: true,
      });
    }
    rows.sort((a, b) => b.score - a.score);
    return rows;
  }

  // ------------------------------------------------------------------ settings

  applySettingsToSystems(): void {
    const s = this.state.settings;
    this.audio.setMasterVolume(s.masterVolume);
    this.audio.setMusicVolume(s.musicVolume);
    this.audio.setSfxVolume(s.sfxVolume);
    this.applySettingsToDom();
  }

  private applySettingsToDom(): void {
    if (typeof document === 'undefined') return;
    const s = this.state.settings;
    const root = document.documentElement;
    root.classList.toggle('large-text', s.largeText);
    root.classList.toggle('high-contrast', s.highContrast);
    root.classList.toggle('reduced-motion', s.reducedMotion);
    root.dataset.quality = s.quality;
  }

  updateSettings(patch: Partial<SettingsState>): void {
    const prev = { ...this.state.settings };
    this.state.settings = { ...this.state.settings, ...patch };
    this.applySettingsToSystems();
    const s = this.state.settings;
    const renderChanged = prev.quality !== s.quality || prev.reducedMotion !== s.reducedMotion || prev.showParticles !== s.showParticles || prev.lowQuality !== s.lowQuality;
    if (renderChanged && this.started) void this.reloadIsland(false);
    this.saveNow();
    this.emitState();
  }
}
