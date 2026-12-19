// Helios: Medley - shared type contracts.
// Every system (data, state, audio, render, ui) depends on these types and nothing else.

export type ElementId =
  | 'nature' | 'fire' | 'water' | 'earth' | 'air' | 'ice'
  | 'electric' | 'light' | 'shadow' | 'crystal' | 'cosmic' | 'magic';

export type MusicCategory = 'vocal' | 'instrumental' | 'special';

export type MusicRole =
  | 'bass' | 'drums' | 'percussion' | 'vocals' | 'melody'
  | 'harmony' | 'strings' | 'electronic' | 'ambient' | 'special';

/** Species archetypes for musical behaviour. Data-driven; new ones need no engine change. */
export type CreatureArchetype =
  | 'singer' | 'choir' | 'harmonic' | 'beatbox' | 'whistler' | 'deepbass'
  | 'percussion' | 'drums' | 'strings' | 'brass' | 'woodwind' | 'synth'
  | 'electronic' | 'experimental' | 'legendary' | 'mythical' | 'ancient'
  | 'seasonal' | 'celestial' | 'rare' | 'epic';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

/** 0 Hatchling, 1 Young, 2 Mature, 3 Advanced, 4 Ascended, 5 Legendary */
export type EvolutionStage = 0 | 1 | 2 | 3 | 4 | 5;

export const STAGE_NAMES = ['Hatchling', 'Young', 'Mature', 'Advanced', 'Ascended', 'Legendary'] as const;

export type IslandId =
  | 'verdant' | 'ember' | 'tides' | 'thunder' | 'frozen'
  | 'whisperwood' | 'celestial' | 'shadow' | 'astral' | 'arcane';

export type MusicThemeId =
  | 'tropical' | 'orchestral' | 'electronic' | 'jazz' | 'rock'
  | 'ambient' | 'tribal' | 'futuristic' | 'classical' | 'experimental';

// ---------------------------------------------------------------------------
// Music spec (consumed by the audio engine)
// ---------------------------------------------------------------------------

export type VoiceId =
  // vocal voices
  | 'vox-air' | 'vox-choir' | 'vox-harmony' | 'vox-beatbox' | 'vox-whistle' | 'vox-deep'
  // instrumental voices
  | 'perc-shaker' | 'perc-woodblock' | 'perc-marimba' | 'drums-tom' | 'drums-kit' | 'drums-hand'
  | 'str-pluck' | 'str-harp' | 'str-bowed' | 'brass-horn' | 'brass-trumpet'
  | 'wind-flute' | 'wind-reed' | 'synth-lead' | 'synth-pad' | 'synth-arp' | 'elec-blip' | 'elec-bell'
  | 'exp-noise' | 'exp-bubble' | 'exp-theremin'
  // special voices
  | 'special-halo' | 'special-gong' | 'special-chime' | 'special-drone' | 'special-crystal' | 'special-cosmic';

export interface CreatureMusicSpec {
  voice: VoiceId;
  /** This species' own alternative voice (sound). Always a valid choice for its role. */
  altVoice: VoiceId;
  /** This species' own harmony: the interval it sings above its line by default. */
  harmony: HarmonyMode;
  role: MusicRole;
  /** Octave shift relative to the island key, -2..2 */
  register: number;
  /** 0..1 pattern density. Higher = more notes per bar. */
  density: number;
  /** Stable seed for pattern generation. */
  seed: number;
  /** Semitone offset added to island key root. */
  transpose?: number;
}

export interface IslandMusicContext {
  islandId: IslandId;
  theme: MusicThemeId;
  bpm: number;
  /** MIDI note number of the tonic, e.g. 60 = C4 */
  root: number;
  scale: 'major' | 'minor' | 'dorian' | 'mixolydian' | 'lydian' | 'pentatonic' | 'blues' | 'phrygian';
  /** 0..1 amount of backing band */
  backing: number;
  /** Beat swing override, 0..0.4. Undefined = the theme's own swing. */
  swing?: number;
}

/** Extra harmony note a character sings above its own line. */
export type HarmonyMode = 'third' | 'fourth' | 'fifth' | 'sixth' | 'seventh' | 'octave' | 'ninth';

/** Player harmony choice for one character: a mode, or 'off'. Undefined = the species' own harmony. */
export type HarmonySetting = HarmonyMode | 'off';

export type ChannelKind = 'creature' | 'backing' | 'ambient';

export interface ChannelSpec {
  id: string;
  name: string;
  kind: ChannelKind;
  music?: CreatureMusicSpec;
  /** Evolution stage, used to add musical layers. */
  stage?: EvolutionStage;
  level?: number;
  /** stable visual id for UI */
  icon?: string;
  /** Extra harmony note above this channel's line (creature channels). */
  harmony?: HarmonyMode;
}

export interface ChannelState {
  id: string;
  name: string;
  kind: ChannelKind;
  mute: boolean;
  solo: boolean;
  volume: number;
  pan: number;
}

export interface MusicSnapshot {
  running: boolean;
  paused: boolean;
  theme: MusicThemeId;
  bpm: number;
  bar: number;
  beat: number;
  beatFloat: number;
  channels: ChannelState[];
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
}

export type SfxName =
  | 'click' | 'confirm' | 'cancel' | 'error' | 'coin' | 'gem' | 'feed' | 'place'
  | 'hatch' | 'discover' | 'levelup' | 'quest' | 'star' | 'travel' | 'pop' | 'evolve' | 'gift' | 'unlock';

// ---------------------------------------------------------------------------
// Creature definitions
// ---------------------------------------------------------------------------

export interface CreatureModelSpec {
  bodyPlan: 'blob' | 'biped' | 'quadruped' | 'bird' | 'serpent' | 'floating' | 'insectoid' | 'crab';
  /** 0.6 small .. 1.8 large */
  size: number;
  bodyColor: string;
  bellyColor: string;
  accentColor: string;
  eyeColor: string;
  pattern?: 'spots' | 'stripes' | 'gradient' | 'scales' | 'none';
  features: {
    ears?: 'none' | 'round' | 'pointed' | 'long' | 'tuft';
    horns?: 'none' | 'single' | 'twin' | 'curled' | 'crown' | 'antenna';
    wings?: 'none' | 'feather' | 'membrane' | 'crystal' | 'energy' | 'leaf';
    tail?: 'none' | 'fluffy' | 'long' | 'fin' | 'club' | 'flame' | 'ribbon';
    arms?: 'none' | 'short' | 'long' | 'flippers';
    legs?: 'none' | 'stubby' | 'hoof' | 'claw' | 'float';
    extra?: (
      | 'halo' | 'shell' | 'mane' | 'fin' | 'crystals' | 'flames' | 'bubbles'
      | 'sparkles' | 'gem' | 'ring' | 'petals' | 'mushroom' | 'aura' | 'ice'
    )[];
  };
  instrument:
    | 'none' | 'drum' | 'xylophone' | 'horn' | 'harp' | 'flute' | 'chime'
    | 'keys' | 'maraca' | 'bass' | 'mask' | 'conch' | 'bell' | 'lute' | 'pad';
  accessoryColor?: string;
  /** Emissive accent colour, e.g. for energy creatures. */
  emissive?: string;
}

export interface EvolutionRequirement {
  stage: EvolutionStage;
  level: number;
  essence?: number;
  fragments?: number;
  coins?: number;
  /** Must be in a habitat matching one of these elements (optional). */
  habitatElements?: ElementId[];
  /** Specific island where evolution must happen (optional). */
  island?: IslandId;
  /** Stage names unlocked. */
  unlocks?: string;
}

export interface SkinDef {
  id: string;
  name: string;
  priceGems: number;
  bodyColor: string;
  bellyColor: string;
  accentColor: string;
}

export type CreatureCategoryTag = 'vocal' | 'instrumental' | 'special';

export interface CreatureDef {
  id: string;
  name: string;
  title: string;
  elements: ElementId[];
  species: string;
  category: CreatureCategoryTag;
  archetype: CreatureArchetype;
  rarity: Rarity;
  description: string;
  personality: string;
  /** Meals this creature loves. First entry is the favourite. */
  favoriteFoods: string[];
  favoriteDecoration?: string;
  model: CreatureModelSpec;
  music: CreatureMusicSpec;
  /** Breeding time in seconds. */
  breedSeconds: number;
  /** Coins earned per minute at level 1, mature stage, 100% happiness. */
  coinRate: number;
  /** XP needed to reach level 2 (scales by level). */
  baseXp: number;
  /** Max level. */
  maxLevel: number;
  stages: EvolutionRequirement[];
  unlock: {
    island: IslandId;
    method: 'starter' | 'breed' | 'event' | 'market' | 'quest';
    eventId?: string;
    priceCoins?: number;
    priceGems?: number;
  };
  skins?: SkinDef[];
  /** Small ambient sound the creature makes when idle. */
  callSfx?: 'chirp' | 'chime' | 'rumble' | 'bubble' | 'whistle' | 'purr';
  /** Musical layer unlocked at each stage (visual + audio hints). */
  stageLayers?: string[];
}

// ---------------------------------------------------------------------------
// Breeding
// ---------------------------------------------------------------------------

export type BreedStructureId = 'nest' | 'chamber' | 'fusion' | 'temple' | 'portal';

export interface BreedStructureDef {
  id: BreedStructureId;
  name: string;
  description: string;
  maxParents: 2;
  /** Multiplier on speed; larger = faster. */
  speed: number;
  /** Which rarities this structure can produce. */
  maxRarity: Rarity;
  /** Coin cost of a breeding attempt (base). */
  cost: number;
  /** Unlock requirement. */
  unlockLevel: number;
  /** Minimum islands discovered before unlock. */
  unlockIslands?: number;
  /** Island where it must be built. */
  island?: IslandId;
  /** Allows fusing three elements (one parent may carry 3 elements). */
  allowsTriple?: boolean;
  /** Improves odds of rarer offspring. */
  luck?: number;
  buildingId: string;
}

export interface BreedingRecipe {
  id: string;
  /** Parent species ids. Ordered [slot A, slot B] when `ordered` is true; otherwise either slot order works. */
  parents: [string, string];
  child: string;
  /** Relative weight compared to other eligible outcomes. */
  weight: number;
  /** Only possible in these structures (optional). */
  structures?: BreedStructureId[];
  /** Hidden recipe: shown as "???" until discovered. */
  hidden?: boolean;
  /** Only active while this event id is running. */
  eventId?: string;
  /** Slot order matters: slot A must be parents[0] and slot B must be parents[1]. */
  ordered?: boolean;
}

// ---------------------------------------------------------------------------
// Islands
// ---------------------------------------------------------------------------

export interface IslandDef {
  id: IslandId;
  name: string;
  subtitle: string;
  element: ElementId;
  secondaryElements: ElementId[];
  description: string;
  /** Unlock: coins + level + previous island discovered. */
  unlock: { level: number; coins: number; requires?: IslandId };
  /** Visual palette for the renderer. */
  palette: {
    skyTop: string;
    skyHorizon: string;
    sunColor: string;
    ambient: string;
    fog: string;
    ground: string;
    groundAlt: string;
    cliff: string;
    water: string;
    waterDeep: string;
    foliage: string[];
    accent: string;
    particle: string;
  };
  /** Environment features understood by the renderer. */
  features: {
    waterfall: boolean;
    river: boolean;
    floatingRocks: boolean;
    snow: boolean;
    crystals: boolean;
    embers: boolean;
    lightning: boolean;
    aurora: boolean;
    lava: boolean;
    giantTrees: boolean;
    mushrooms: boolean;
    stars: boolean;
  };
  music: {
    theme: MusicThemeId;
    bpm: number;
    root: number;
    scale: IslandMusicContext['scale'];
    /** Three style presets the player can switch between on this island. */
    styles: { id: string; name: string; theme: MusicThemeId; bpmDelta: number; description: string }[];
  };
  /** 14x14 grid: plots unlock in order. rows = unlock tier (1 = initial, 2 = after expansion 1...). */
  land: { gridSize: number; initialCells: number; expansions: { costCoins: number; level: number; cells: number }[] };
  /** Habitat family keys allowed here (see HABITAT_GROUPS), e.g. 'grove', 'forge'. */
  habitats: string[];
  /** Island-specific creature ids (wild / event spawns). */
  creatureIds: string[];
  npc?: { name: string; role: string; line: string }[];
}

export interface IslandState {
  id: IslandId;
  discovered: boolean;
  buildings: PlacedBuilding[];
  /** Creature uid -> habitat uid, and per-habitat slot assignment. */
  assignments: Record<string, { habitatUid: string; slot: number }>;
  /** Number of expansions bought. */
  expansions: number;
  styleId: string;
  /** Quest completion ids that belong to this island. */
  questsDone: string[];
  /** Sound lab settings for this island. Undefined = island/style default. */
  tempoOffset?: number;
  pitchShift?: number;
  swing?: number;
  /** Decoration theme colour override (cosmetic). */
  themeSkin?: string;
  visitedAt?: number;
  /** Snapshot of the player's last song rating on this island. */
  songRating?: number;
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------

export type BuildingCategory =
  | 'habitat' | 'breeding' | 'nursery' | 'food' | 'resource' | 'storage'
  | 'decoration' | 'musical' | 'monument' | 'elemental';

export interface BuildingDef {
  id: string;
  name: string;
  description: string;
  category: BuildingCategory;
  /** Footprint in grid cells. */
  w: number;
  h: number;
  /** Coin cost. */
  costCoins: number;
  costGems?: number;
  /** Building level required. */
  unlockLevel: number;
  /** Only buildable on these islands (undefined = all). */
  islands?: IslandId[];
  /** Resource cost (elemental essence). */
  costEssence?: Partial<Record<ElementId, number>>;
  maxCount?: number;
  /** Habitat: elements accepted + capacity. */
  habitat?: { elements: ElementId[]; capacity: number; coinRate: number };
  /** Food building: recipe and production. */
  farm?: { recipes: string[]; plots: number; growSeconds: number; baseYield: number };
  /** Resource generator. */
  generator?: { resource: 'coins' | 'gems' | 'essence' | 'fragments'; amount: number; intervalSeconds: number; capacity: number };
  /** Breeding structure link. */
  breedStructure?: BreedStructureId;
  /** Stage: creatures can join a band here and perform on it. */
  stage?: { slots: number };
  /** Decoration appeal value used for happiness aura. */
  appeal?: number;
  /** Musical structure: alters island music (adds backing instrument). */
  musical?: { backingBoost: number; styleHint?: MusicThemeId; name: string };
  /** Upgrade levels. */
  maxLevel: number;
  upgradeCost?: (level: number) => number;
  /** Icon key for UI. */
  icon: string;
  /** Renderer model key. */
  model: string;
  /** Extra description for UI badges. */
  tags?: string[];
}

export interface PlacedBuilding {
  uid: string;
  defId: string;
  gridX: number;
  gridY: number;
  rotation: 0 | 1 | 2 | 3;
  level: number;
  /** Food farm state. */
  farm?: { recipeId?: string; plantedAt?: number; readyAt?: number; plots: (null | { cropId: string; plantedAt: number; readyAt: number })[] };
  /** Resource generator state. */
  gen?: { stored: number; lastCollect: number };
  /** Breeding structure state. */
  breed?: BreedJob | null;
  /** Incubator / nursery state. */
  hatch?: HatchEgg | null;
  /** Musical structure instanced state. */
  /** Stage state: creature uids in the band, in stage slot order. */
  band?: string[];
  builtAt: number;
}

export interface BreedJob {
  id: string;
  parentA: string;
  parentB: string;
  /** Species ids of the two parents, in slot order (A, B). Kept so the pair can be blocked while an egg is on the way. */
  parentSpecies?: [string, string];
  startedAt: number;
  endsAt: number;
  structure: BreedStructureId;
  /** Outcome is decided at start and hidden until finish. */
  outcomeUidSeed: number;
  /** Decided species, unknown to the player until the egg hatches. */
  outcome?: string;
  /** When the egg becomes ready to hatch (breed end + incubation). */
  hatchAt?: number;
  /** Set when an egg has moved to a nursery. */
  movedToNursery?: boolean;
  /** Timestamp when the breed finished (the egg was laid). */
  completedAt?: number;
}

export interface HatchEgg {
  id: string;
  creatureId: string;
  laidAt: number;
  readyAt: number;
  structureUid: string;
  isNew: boolean;
  /** Species ids of the two parents (A, B). Missing in older saves. */
  parentSpecies?: [string, string];
}

// ---------------------------------------------------------------------------
// Creatures (owned instances)
// ---------------------------------------------------------------------------

/** Island job for an owned creature. Undefined = 'singer'. */
export type CreatureJobId = 'singer' | 'farmhand';

export interface OwnedCreature {
  uid: string;
  speciesId: string;
  nickname?: string;
  level: number;
  xp: number;
  stage: EvolutionStage;
  happiness: number; // 0..100
  hunger: number; // 0..100, 100 = full
  lastFedAt: number;
  bornAt: number;
  skinId?: string;
  favorite?: boolean;
  /** Music mute for this individual. */
  muted?: boolean;
  volume?: number;
  /** Own voice style (sound) for this individual. Undefined = the species voice. */
  voiceOverride?: VoiceId;
  /** Extra harmony note above this character's line. Undefined = the species' own harmony; 'off' = none. */
  harmony?: HarmonySetting;
  /** Timestamp of last coin collection. */
  lastCollect?: number;
  /** Discovery count bonus. */
  generation?: number;
  /** Island job. Undefined = 'singer'. */
  job?: CreatureJobId;
}

// ---------------------------------------------------------------------------
// Resources & inventory
// ---------------------------------------------------------------------------

export interface Resources {
  coins: number;
  gems: number;
  stars: number;
  essence: Partial<Record<ElementId, number>>;
  fragments: number;
  /** Event currency keyed by event id. */
  eventCurrency: Record<string, number>;
}

export interface InventoryItem {
  id: string;
  count: number;
}

/** Foods: crops are grown, meals are cooked, both can be fed. */
export interface FoodDef {
  id: string;
  name: string;
  description: string;
  kind: 'crop' | 'meal' | 'treat';
  tier: number;
  xp: number;
  happiness: number;
  /** Time to grow or cook, in seconds (0 = instantly buyable in market). */
  seconds: number;
  /** Coin price in market if buyable, 0 otherwise. */
  priceCoins: number;
  priceGems?: number;
  icon: string;
  color: string;
  /** Ingredients for meals. */
  ingredients?: { foodId: string; count: number }[];
}

// ---------------------------------------------------------------------------
// Quests, achievements, events
// ---------------------------------------------------------------------------

export type QuestMetric =
  | 'hatch' | 'breed' | 'discover' | 'feed' | 'collect_coins' | 'place_building'
  | 'level_creature' | 'evolve' | 'play_music' | 'travel' | 'buy_food' | 'discover_combined'
  | 'reach_level' | 'collect_gems' | 'play_theme' | 'visit_friend' | 'music_save' | 'mix';

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  category: 'discovery' | 'breeding' | 'building' | 'feeding' | 'music' | 'exploration' | 'collection' | 'seasonal' | 'daily' | 'weekly';
  metric: QuestMetric;
  target: number;
  /** Optional filter: creature id, element, theme id, etc. */
  filter?: string;
  reward: Partial<Pick<Resources, 'coins' | 'gems' | 'stars' | 'fragments'>> & { essence?: Partial<Record<ElementId, number>>; eventCurrency?: Record<string, number>; xpFood?: number };
  prerequisite?: string;
  island?: IslandId;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric: QuestMetric | 'total_creatures' | 'total_species' | 'total_buildings' | 'total_levels' | 'total_songs' | 'islands_discovered' | 'total_stars' | 'max_level';
  target: number;
  filter?: string;
  reward: { stars: number; gems?: number; coins?: number; fragments?: number; title?: string };
}

export interface EventDef {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** Month/day window (inclusive), recurs yearly. */
  start: { month: number; day: number };
  end: { month: number; day: number };
  palette: { primary: string; secondary: string; glow: string };
  currencyName: string;
  currencyIcon: string;
  creatures: string[];
  /** Decorations/buildings available only during event. */
  buildings: string[];
  /** Quests active during event. */
  quests: QuestDef[];
  /** Event shop offers. */
  shop: { id: string; name: string; description: string; cost: number; kind: 'building' | 'decoration' | 'food' | 'gems' | 'fragment'; refId?: string; amount?: number; icon: string }[];
  /** Exclusive music theme. */
  theme?: MusicThemeId;
  rewardTrack: { points: number; reward: { coins?: number; gems?: number; stars?: number; fragments?: number; eventCurrency?: Record<string, number>; essence?: Partial<Record<ElementId, number>>; foodId?: string; foodCount?: number; buildingId?: string } }[];
}

// ---------------------------------------------------------------------------
// Player state (the whole save)
// ---------------------------------------------------------------------------

export interface SettingsState {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  reducedMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
  showParticles: boolean;
  lowQuality: boolean;
  cameraShake: boolean;
  quality: 'auto' | 'low' | 'medium' | 'high';
  hints: boolean;
}

export interface SocialState {
  profileName: string;
  avatarId: number;
  bio: string;
  allowVisits: boolean;
  showOnLeaderboard: boolean;
  giftedToday: Record<string, string>; // friendId -> dayKey
  receivedGifts: { from: string; kind: 'coins' | 'gems' | 'fragments'; amount: number; at: number; claimed: boolean }[];
  ratings: Record<string, number>; // islandId -> stars given by player
  visits: { friendId: string; at: number }[];
}

export interface TutorialState {
  step: number;
  done: boolean;
  skipped: boolean;
}

export interface PlayerStats {
  totalHatches: number;
  totalBreeds: number;
  totalFeeds: number;
  totalCoinsCollected: number;
  totalBuildingsPlaced: number;
  totalEvolutions: number;
  totalLevelUps: number;
  totalSongsSaved: number;
  totalVisits: number;
  totalPlaySeconds: number;
  totalMusicBars: number;
  totalDiscoveries: number;
  totalGemsCollected: number;
  themesPlayed: Record<string, number>;
}

export interface SavedSong {
  id: string;
  name: string;
  islandId: IslandId;
  styleId: string;
  createdAt: number;
  /** Compact arrangement: species ids with settings. */
  arrangement: { speciesId: string; stage: EvolutionStage; muted: boolean; volume: number; voice?: VoiceId; harmony?: HarmonySetting }[];
  theme: MusicThemeId;
  bpm: number;
  root: number;
  scale: string;
  likes: number;
}

export interface PlayerState {
  version: number;
  createdAt: number;
  lastSeenAt: number;
  playerLevel: number;
  playerXp: number;
  resources: Resources;
  /** speciesId -> { discoveredAt, count? } */
  discovered: Record<string, number>;
  creatures: Record<string, OwnedCreature>;
  /** Inventory of foods (foodId -> count). */
  foods: Record<string, number>;
  /** Unlocked / owned decoration or building blueprints beyond level unlocks. */
  unlockedBuildings: string[];
  islands: Record<IslandId, IslandState>;
  activeIsland: IslandId;
  quests: {
    progress: Record<string, number>;
    claimed: Record<string, boolean>;
  };
  daily: { dayKey: string; progress: Record<string, number>; claimed: Record<string, boolean> };
  weekly: { weekKey: string; progress: Record<string, number>; claimed: Record<string, boolean> };
  achievements: Record<string, { progress: number; claimed: boolean }>;
  stats: PlayerStats;
  songs: SavedSong[];
  settings: SettingsState;
  social: SocialState;
  tutorial: TutorialState;
  event: { claimed: Record<string, boolean>; points: Record<string, number>; owned: string[] };
  /** Timers / misc. */
  flags: Record<string, number | boolean | string>;
  loginStreak: { day: number; count: number };
}

// ---------------------------------------------------------------------------
// UI + game events
// ---------------------------------------------------------------------------

export type GameEventMap = {
  state: void;
  toast: { text: string; kind?: 'info' | 'good' | 'warn' | 'bad' | 'discovery'; icon?: string };
  discovery: { speciesId: string; creatureUid: string };
  levelup: { creatureUid: string };
  evolve: { creatureUid: string; stage: EvolutionStage };
  questComplete: { questId: string };
  achievement: { id: string };
  'tutorial:step': { step: number };
  'music:snapshot': MusicSnapshot;
  'pick': { type: 'creature' | 'building' | 'ground' | 'plot'; id?: string };
  'hatch:ready': { creatureId: string };
  'breed:ready': { structureUid: string };
  'nav': { panel: string };
  'travel': { islandId: IslandId };
  /** Mouse hover over a creature on the island (null when the mouse leaves it). */
  'hover:creature': { uid: string; x: number; y: number } | null;
};
