import type { IslandId, MusicThemeId } from '../core/types';

/**
 * Simulated community ("Helios Circle") used for friends, island visits and leaderboards.
 * It follows the same data shape a real online service would return, so a backend can
 * replace this module without touching the UI or gameplay code.
 */
export interface CircleComposer {
  id: string;
  name: string;
  title: string;
  level: number;
  avatarId: number;
  bio: string;
  homeIsland: IslandId;
  theme: MusicThemeId;
  bpm: number;
  root: number;
  scale: 'major' | 'minor' | 'dorian' | 'mixolydian' | 'lydian' | 'pentatonic' | 'blues' | 'phrygian';
  likes: number;
  weeklyStars: number;
  /** Song arrangement: species ids with stage. */
  song: { speciesId: string; stage: 0 | 1 | 2 | 3 | 4 | 5; volume?: number }[];
  songName: string;
}

export const CIRCLE: CircleComposer[] = [
  {
    id: 'c_lyra', name: 'Lyra Moonbell', title: 'Chorus Weaver', level: 28, avatarId: 1, bio: 'I collect soft voices and slow mornings.',
    homeIsland: 'verdant', theme: 'tropical', bpm: 100, root: 60, scale: 'major', likes: 1284, weeklyStars: 312,
    songName: 'Valley Sunrise',
    song: [
      { speciesId: 'pipmoss', stage: 4 }, { speciesId: 'seedwing', stage: 3 }, { speciesId: 'lilylo', stage: 3 },
      { speciesId: 'cloudfin', stage: 4 }, { speciesId: 'mosshorn', stage: 3 }, { speciesId: 'thumpot', stage: 4 },
    ],
  },
  {
    id: 'c_orn', name: 'Orrin Brasshoof', title: 'Brass Leader', level: 34, avatarId: 2, bio: 'More horns. Always more horns.',
    homeIsland: 'ember', theme: 'rock', bpm: 122, root: 57, scale: 'minor', likes: 2110, weeklyStars: 540,
    songName: 'Canyon Thunder',
    song: [
      { speciesId: 'cindercub', stage: 4 }, { speciesId: 'flintail', stage: 4 }, { speciesId: 'pyrewing', stage: 3 },
      { speciesId: 'stormhorn', stage: 3 }, { speciesId: 'steamuff', stage: 4 }, { speciesId: 'solmane', stage: 2 },
    ],
  },
  {
    id: 'c_maris', name: 'Maris Tidewhisper', title: 'Lagoon Composer', level: 22, avatarId: 3, bio: 'Jazz, sea glass and a little bit of rain.',
    homeIsland: 'tides', theme: 'jazz', bpm: 96, root: 62, scale: 'dorian', likes: 956, weeklyStars: 287,
    songName: 'Crystal Shuffle',
    song: [
      { speciesId: 'prismite', stage: 4 }, { speciesId: 'coralyn', stage: 3 }, { speciesId: 'cloudfin', stage: 3 },
      { speciesId: 'steamuff', stage: 2 }, { speciesId: 'ripplet', stage: 4 },
    ],
  },
  {
    id: 'c_volt', name: 'Volt & Vex', title: 'Circuit Twins', level: 31, avatarId: 4, bio: 'Two composers, one very loud keyboard.',
    homeIsland: 'thunder', theme: 'electronic', bpm: 128, root: 55, scale: 'minor', likes: 1870, weeklyStars: 498,
    songName: 'Storm Circuit',
    song: [
      { speciesId: 'zibbin', stage: 5 }, { speciesId: 'arcwisp', stage: 3 }, { speciesId: 'pyrewing', stage: 4 },
      { speciesId: 'stormhorn', stage: 3 }, { speciesId: 'shadelet', stage: 3 },
    ],
  },
  {
    id: 'c_elowen', name: 'Elowen Frostquill', title: 'Silver Composer', level: 26, avatarId: 5, bio: 'Every song should feel like first snow.',
    homeIsland: 'frozen', theme: 'classical', bpm: 86, root: 65, scale: 'major', likes: 1420, weeklyStars: 366,
    songName: 'First Snow Waltz',
    song: [
      { speciesId: 'frostbun', stage: 4 }, { speciesId: 'snowl', stage: 4 }, { speciesId: 'berglet', stage: 3 },
      { speciesId: 'sunpip', stage: 3 }, { speciesId: 'coralyn', stage: 3 }, { speciesId: 'lumoth', stage: 2 },
    ],
  },
  {
    id: 'c_bramble', name: 'Bramble & Moss', title: 'Forest Duo', level: 19, avatarId: 6, bio: 'We recorded this in a hollow tree. You can hear the owls.',
    homeIsland: 'whisperwood', theme: 'tribal', bpm: 100, root: 57, scale: 'dorian', likes: 874, weeklyStars: 243,
    songName: 'Roots and Rain',
    song: [
      { speciesId: 'trufflet', stage: 4 }, { speciesId: 'bramblit', stage: 4 }, { speciesId: 'elderbark', stage: 2 },
      { speciesId: 'lilylo', stage: 3 }, { speciesId: 'mosshorn', stage: 3 },
    ],
  },
  {
    id: 'c_sol', name: 'Solis Dawnbringer', title: 'Sky Composer', level: 38, avatarId: 7, bio: 'Big orchestras under big skies.',
    homeIsland: 'celestial', theme: 'orchestral', bpm: 92, root: 67, scale: 'lydian', likes: 2630, weeklyStars: 615,
    songName: 'Heights Overture', 
    song: [
      { speciesId: 'lumoth', stage: 4 }, { speciesId: 'sunpip', stage: 4 }, { speciesId: 'seedwing', stage: 4 },
      { speciesId: 'stormhorn', stage: 4 }, { speciesId: 'solmane', stage: 3 }, { speciesId: 'glimfish', stage: 3 },
    ],
  },
  {
    id: 'c_nyx', name: 'Nyx Velvet', title: 'Midnight DJ', level: 33, avatarId: 8, bio: 'The best songs happen after midnight.',
    homeIsland: 'shadow', theme: 'experimental', bpm: 90, root: 51, scale: 'phrygian', likes: 2030, weeklyStars: 521,
    songName: 'Violet Static',
    song: [
      { speciesId: 'gloamkin', stage: 5 }, { speciesId: 'shadelet', stage: 4 }, { speciesId: 'elderbark', stage: 3 },
      { speciesId: 'arcwisp', stage: 3 }, { speciesId: 'runelet', stage: 4 },
    ],
  },
  {
    id: 'c_astra', name: 'Astra Lumen', title: 'Star Choir', level: 40, avatarId: 9, bio: 'Singing to the stars, one island at a time.',
    homeIsland: 'astral', theme: 'ambient', bpm: 84, root: 60, scale: 'lydian', likes: 3120, weeklyStars: 704,
    songName: 'Nebula Lullaby',
    song: [
      { speciesId: 'orbitlo', stage: 4 }, { speciesId: 'nebulyn', stage: 3 }, { speciesId: 'stellark', stage: 4 },
      { speciesId: 'glimfish', stage: 4 }, { speciesId: 'lumoth', stage: 4 },
    ],
  },
  {
    id: 'c_hex', name: 'Hex & Harmonia', title: 'Nexus Ensemble', level: 45, avatarId: 10, bio: 'Ten islands. One very large song.',
    homeIsland: 'arcane', theme: 'futuristic', bpm: 110, root: 61, scale: 'dorian', likes: 3890, weeklyStars: 890,
    songName: 'Nexus Pulse',
    song: [
      { speciesId: 'heliarch', stage: 2 }, { speciesId: 'runelet', stage: 5 }, { speciesId: 'mystiquil', stage: 4 },
      { speciesId: 'arcwisp', stage: 4 }, { speciesId: 'stellark', stage: 4 }, { speciesId: 'nebulyn', stage: 4 },
    ],
  },
];

export const AVATARS = ['note', 'el-nature', 'el-fire', 'el-water', 'el-electric', 'el-ice', 'el-shadow', 'el-light', 'el-cosmic', 'spark', 'el-magic', 'sounds'];

export const GIFT_KINDS: { kind: 'coins' | 'gems' | 'fragments'; amount: number; label: string; icon: string }[] = [
  { kind: 'coins', amount: 250, label: '250 Coins', icon: 'coin' },
  { kind: 'gems', amount: 2, label: '2 Gems', icon: 'gem' },
  { kind: 'fragments', amount: 1, label: '1 Fragment', icon: 'fragment' },
];
