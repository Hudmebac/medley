// Service contracts between the game orchestrator and the audio / render implementations.
import type {
  IslandDef, IslandState, IslandMusicContext, ChannelSpec, ChannelState, MusicSnapshot,
  SfxName, PlacedBuilding, EvolutionStage, MusicThemeId,
} from './types';

export interface MusicEngineLike {
  readonly isUnlocked: boolean;
  /** Create and resume the AudioContext. Must be called from a user gesture. */
  unlock(): Promise<void>;
  setMasterVolume(v: number): void;
  setMusicVolume(v: number): void;
  setSfxVolume(v: number): void;
  setPaused(paused: boolean): void;
  /** Change island musical context (theme, bpm, root, scale, backing strength). Crossfades smoothly. */
  setContext(ctx: IslandMusicContext): void;
  /** Replace the full channel list (creature players + backing group + ambience). Reconciles smoothly, keeping existing channels playing. */
  setChannels(channels: ChannelSpec[]): void;
  updateChannel(id: string, patch: Partial<Pick<ChannelState, 'mute' | 'solo' | 'volume' | 'pan'>>): void;
  playSfx(name: SfxName, opts?: { pan?: number; pitch?: number }): void;
  /** Audition a creature: plays two bars of just this creature's part, with the backing band quiet. */
  previewCreature(speciesId: string, music: ChannelSpec['music'], stage?: EvolutionStage, harmony?: ChannelSpec['harmony']): void;
  /** Audition a music theme immediately (small interlude with backing band only). */
  previewTheme(theme: MusicThemeId, root: number, scale: IslandMusicContext['scale'], bpm: number): void;
  getSnapshot(): MusicSnapshot;
  subscribe(cb: (snap: MusicSnapshot) => void): () => void;
  dispose(): void;
}

export interface RenderCreature {
  uid: string;
  speciesId: string;
  stage: EvolutionStage;
  level: number;
  /** Habitat the creature lives at, or null when unassigned (shows at plaza). */
  habitatUid: string | null;
  /** Slot index inside that habitat's ring. */
  slot: number;
  /** Stage building where the creature performs as a band member, or null. */
  bandUid?: string | null;
  /** Place on the stage (0 = front centre). */
  bandSlot?: number;
  /** Bandstand where this non-band creature gathers during a jam, or null. */
  jamUid?: string | null;
  /** Place in the jam crowd around the bandstand (0 = front row centre). */
  jamSlot?: number;
  skinId?: string;
  /** True when this creature is audible in the current mix. */
  playing: boolean;
  hunger: number;
  happiness: number;
  /** Nickname shown on hover, optional. */
  name?: string;
}

export interface PlacementPreview {
  defId: string;
  gridX: number;
  gridY: number;
  rotation: 0 | 1 | 2 | 3;
  valid: boolean;
}

export interface PickedThing {
  type: 'creature' | 'building' | 'ground' | 'plot' | 'token';
  id?: string;
  grid?: { x: number; y: number };
}

export interface WorldRendererLike {
  mount(canvas: HTMLCanvasElement): void;
  /** Build and show an island. Resolves when the first frame is ready. */
  loadIsland(
    island: IslandDef,
    state: IslandState,
    opts?: { reducedMotion?: boolean; particles?: boolean; quality?: 'low' | 'medium' | 'high' },
  ): Promise<void>;
  /** Reconcile buildings (placement, removal, rotation, farm/breed state visuals). */
  syncBuildings(buildings: PlacedBuilding[]): void;
  /** Reconcile creatures (spawn, despawn, stage/skin changes, habitat + slot, playing state). */
  syncCreatures(creatures: RenderCreature[]): void;
  /** Debug snapshot of creature ground positions and building footprints (used by tests). */
  layoutSnapshot?(): {
    creatures: { uid: string; x: number; z: number; onStage: boolean; walking: boolean }[];
    footprints: { uid: string; minX: number; maxX: number; minZ: number; maxZ: number }[];
  };
  setSelected(sel: { type: 'creature' | 'building' | 'plot'; id: string } | null): void;
  /** Ghost preview while placing/moving. Cells outside the grid or that collide are shown red when valid=false. */
  setPlacement(preview: PlacementPreview | null): void;
  /** Cells for land expansion highlight; kind 'valid' = buyable next plot, 'range' = owned land outline. */
  setPlotHighlight(cells: { x: number; y: number; kind: 'valid' | 'invalid' | 'range' }[] | null): void;
  /** Floating coin badges above habitats; amount 0 (or missing) hides the badge. Optional. */
  setTokenBadges?(items: { uid: string; amount: number }[]): void;
  /** Small gold particle burst above a building (coin collection). Optional. */
  coinBurst?(uid: string): void;
  /** Raycast client coordinates to ground grid cell. Returns null if no ground hit. */
  screenToGrid(clientX: number, clientY: number): { x: number; y: number } | null;
  /** Screen position (CSS pixels) of a point above a grid cell centre. Optional; used by tests. */
  gridToScreen?(gridX: number, gridY: number, height?: number): { x: number; y: number } | null;
  focusOn(target: { type: 'creature' | 'building' | 'point'; id?: string; x?: number; z?: number; zoom?: number }): void;
  /** Move the view by (dx, dy) screen pixels: positive dx looks further right, positive dy looks further down. Optional. */
  panCamera?(dx: number, dy: number): void;
  /** Multiply the camera distance (under 1 zooms in, over 1 zooms out). Optional. */
  zoomCamera?(factor: number): void;
  /** Go back to the starting view. Optional. */
  resetCamera?(): void;
  onPick(cb: (p: PickedThing) => void): void;
  /** Hover callback: ground cell under the mouse (no button held). Used to slide placement previews. Optional. */
  onHover?(cb: (grid: { x: number; y: number } | null) => void): void;
  /** Hover callback: creature under the mouse (no button held, mouse or pen only). Optional. */
  onCreatureHover?(cb: (hit: { id: string; x: number; y: number } | null) => void): void;
  /** One-shot reaction animation for a creature. */
  react(uid: string, reaction: 'sing' | 'happy' | 'celebrate' | 'feed' | 'pet' | 'levelup' | 'evolve' | 'work'): void;
  /** Beat clock from the music engine, called ~10x/second while music plays. Drives dancing / bounce. */
  setBeat(info: { beatFloat: number; energy: number }): void;
  /** Cinematic camera "showcase" orbit around a creature (discovery / hatch reveal). Pass null to return to normal control. */
  showcaseCreature(uid: string | null): void;
  /** Fly-by camera for cinematic transitions. */
  flyIn(): void;
  resize(): void;
  dispose(): void;
}
