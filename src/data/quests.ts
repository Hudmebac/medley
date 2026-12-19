import type { AchievementDef, QuestDef } from '../core/types';
import { dayKey, weekKey, hashString } from '../core/rng';

const c = (coins: number) => ({ coins });
const g = (gems: number) => ({ gems });

export const STORY_QUESTS: QuestDef[] = [
  { id: 'q_place', title: 'A Place to Sing', description: 'Place a habitat or decoration on Verdant Valley from the Build menu.', category: 'building', metric: 'place_building', target: 1, reward: c(120), prerequisite: 'q_welcome' },
  { id: 'q_welcome', title: 'First Steps', description: 'Welcome to Helios! Look around your island.', category: 'discovery', metric: 'place_building', target: 0, reward: c(50) },
  { id: 'q_firstmix', title: 'Find Your Sound', description: 'Open Sounds and change the mix: turn a voice off and on, solo a voice, or try a preset.', category: 'music', metric: 'mix', target: 1, reward: { coins: 120, gems: 1 }, prerequisite: 'q_welcome' },
  { id: 'q_feed', title: 'Snack Time', description: 'Feed any creature once. Tap a creature, then choose a food.', category: 'feeding', metric: 'feed', target: 1, reward: { coins: 80 }, prerequisite: 'q_place' },
  { id: 'q_breed1', title: 'Two Voices, One Song', description: 'Start a breeding pair in the Cozy Breeding Nest.', category: 'breeding', metric: 'breed', target: 1, reward: { coins: 160, gems: 3 }, prerequisite: 'q_feed' },
  { id: 'q_hatch1', title: 'Hello, Little One', description: 'Hatch your first egg at the Hatchling Nursery.', category: 'breeding', metric: 'hatch', target: 1, reward: { coins: 220, gems: 2 }, prerequisite: 'q_breed1' },
  { id: 'q_farm', title: 'Green Thumb', description: 'Build a Sunberry Patch from the Build menu.', category: 'building', metric: 'place_building', target: 1, filter: 'food', reward: { coins: 160, essence: { nature: 1 } }, prerequisite: 'q_hatch1' },
  { id: 'q_discover3', title: 'Curious Collector', description: 'Discover 3 different species.', category: 'discovery', metric: 'discover', target: 3, reward: { coins: 260, gems: 3 }, prerequisite: 'q_hatch1' },
  { id: 'q_feed5', title: 'Hungry Chorus', description: 'Feed creatures 5 times. Happier creatures earn more coins.', category: 'feeding', metric: 'feed', target: 5, reward: { coins: 320, gems: 2 }, prerequisite: 'q_feed' },
  { id: 'q_music1', title: 'First Encore', description: 'Let the island play for 8 bars with creatures on stage.', category: 'music', metric: 'play_music', target: 8, reward: { coins: 300, fragments: 1 }, prerequisite: 'q_hatch1' },
  { id: 'q_place3', title: 'Making It Home', description: 'Place 3 buildings or decorations on Verdant Valley.', category: 'building', metric: 'place_building', target: 3, reward: { coins: 350, gems: 3 }, prerequisite: 'q_place' },
  { id: 'q_level5', title: 'Rising Stars', description: 'Level up your creatures 5 times in total.', category: 'feeding', metric: 'level_creature', target: 5, reward: { coins: 600, gems: 4 }, prerequisite: 'q_feed' },
  { id: 'q_decoration', title: 'Home Sweet Home', description: 'Place 3 decorations. Appeal makes every creature happier and richer.', category: 'building', metric: 'place_building', target: 3, filter: 'decoration', reward: { coins: 420, gems: 3 }, prerequisite: 'q_place' },
  { id: 'q_breeder3', title: 'Matchmaker', description: 'Finish 3 breeding pairs.', category: 'breeding', metric: 'breed', target: 3, reward: { coins: 900, gems: 5 }, prerequisite: 'q_breed1' },
  { id: 'q_discover6', title: 'Valley Ensemble', description: 'Discover 6 different species.', category: 'discovery', metric: 'discover', target: 6, reward: { coins: 700, gems: 5 }, prerequisite: 'q_discover3' },
  { id: 'q_save', title: 'Composer\'s Notebook', description: 'Save a song mix from the Music panel.', category: 'music', metric: 'music_save', target: 1, reward: { coins: 500, fragments: 2 }, prerequisite: 'q_music1' },
  { id: 'q_evolve1', title: 'Growing Up', description: 'Evolve a creature in its info panel. Evolution needs level and Elemental Essence.', category: 'discovery', metric: 'evolve', target: 1, reward: { coins: 900, gems: 8 }, prerequisite: 'q_level5' },
  { id: 'q_travel', title: 'Beyond the Valley', description: 'Travel to another island from the Islands map.', category: 'exploration', metric: 'travel', target: 1, reward: { coins: 900, gems: 5 }, prerequisite: 'q_breeder3' },
  { id: 'q_generator', title: 'Power of the Elements', description: 'Build a resource building: a Sun Vault, Essence Wellspring, Echo Shrine or Star Lantern.', category: 'building', metric: 'place_building', target: 1, filter: 'resource', reward: { coins: 1200, fragments: 1 }, prerequisite: 'q_place3' },
  { id: 'q_ember', title: 'Ember Expedition', description: 'Unlock and travel to Ember Highlands.', category: 'exploration', metric: 'travel', target: 1, filter: 'ember', reward: { coins: 1800, gems: 8 }, prerequisite: 'q_travel' },
  { id: 'q_theme', title: 'Style Shift', description: 'Try 3 different musical styles on your islands from the Music panel.', category: 'music', metric: 'play_theme', target: 3, reward: { coins: 1500, fragments: 2 }, prerequisite: 'q_save' },
  { id: 'q_discover10', title: 'Seasoned Collector', description: 'Discover 10 different species.', category: 'discovery', metric: 'discover', target: 10, reward: { coins: 2200, gems: 10 }, prerequisite: 'q_discover6' },
  { id: 'q_visit', title: 'Island Hop', description: 'Visit another composer\'s island from the Circle panel and listen to their song.', category: 'exploration', metric: 'visit_friend', target: 1, reward: { coins: 1000, gems: 6 }, prerequisite: 'q_travel' },
  { id: 'q_level10', title: 'Band Leader', description: 'Reach Conductor level 10.', category: 'collection', metric: 'reach_level', target: 10, reward: { coins: 2500, gems: 15 }, prerequisite: 'q_discover6' },
  { id: 'q_evolve3', title: 'Star Ascendant', description: 'Evolve 3 creatures.', category: 'discovery', metric: 'evolve', target: 3, reward: { coins: 3000, fragments: 3 }, prerequisite: 'q_evolve1' },
  { id: 'q_thunder', title: 'Storm Chaser', description: 'Unlock and travel to Thunder Peaks.', category: 'exploration', metric: 'travel', target: 1, filter: 'thunder', reward: { coins: 5000, gems: 12 }, prerequisite: 'q_ember' },
  { id: 'q_discover15', title: 'Helios Naturalist', description: 'Discover 15 different species.', category: 'collection', metric: 'discover', target: 15, reward: { coins: 6000, gems: 15 }, prerequisite: 'q_discover10' },
  { id: 'q_breeder10', title: 'Master Composer', description: 'Finish 10 breeding pairs.', category: 'breeding', metric: 'breed', target: 10, reward: { coins: 4000, gems: 10, fragments: 2 }, prerequisite: 'q_breeder3' },
  { id: 'q_level25', title: 'Island Legend', description: 'Reach Conductor level 25.', category: 'collection', metric: 'reach_level', target: 25, reward: { coins: 12000, gems: 25 }, prerequisite: 'q_level10' },
  { id: 'q_discover25', title: 'Living Encyclopedia', description: 'Discover 25 different species.', category: 'collection', metric: 'discover', target: 25, reward: { coins: 15000, gems: 25, fragments: 5 }, prerequisite: 'q_discover15' },
];

export const DAILY_POOL: QuestDef[] = [
  { id: 'd_feed', title: 'Breakfast Chorus', description: 'Feed any creatures 5 times today.', category: 'daily', metric: 'feed', target: 5, reward: { coins: 260, gems: 2 } },
  { id: 'd_collect', title: 'Coin Run', description: 'Collect 300 coins from habitats today.', category: 'daily', metric: 'collect_coins', target: 300, reward: { coins: 160, gems: 1 } },
  { id: 'd_hatch', title: 'Fresh Faces', description: 'Hatch an egg today.', category: 'daily', metric: 'hatch', target: 1, reward: { coins: 150, gems: 3 } },
  { id: 'd_breed', title: 'Love Songs', description: 'Finish a breeding pair today.', category: 'daily', metric: 'breed', target: 1, reward: { coins: 220, gems: 2 } },
  { id: 'd_play', title: 'Island Jam', description: 'Play 12 bars of island music today.', category: 'daily', metric: 'play_music', target: 12, reward: { coins: 220, fragments: 1 } },
  { id: 'd_place', title: 'Builder\'s Hour', description: 'Place or move a building today.', category: 'daily', metric: 'place_building', target: 1, reward: { coins: 220, gems: 2 } },
  { id: 'd_buy', title: 'Market Day', description: 'Buy 3 foods from the Market today.', category: 'daily', metric: 'buy_food', target: 3, reward: { coins: 160, gems: 1 } },
  { id: 'd_visit', title: 'Say Hello', description: 'Listen to a friend\'s island song today.', category: 'daily', metric: 'visit_friend', target: 1, reward: { coins: 200, gems: 2 } },
  { id: 'd_mix', title: 'Sound Check', description: 'Change your mix 3 times today: mute, solo or use a preset in Sounds.', category: 'daily', metric: 'mix', target: 3, reward: { coins: 240, gems: 2 } },
];

export const WEEKLY_POOL: QuestDef[] = [
  { id: 'w_breed', title: 'Prolific Composer', description: 'Finish 7 breeding pairs this week.', category: 'weekly', metric: 'breed', target: 7, reward: { coins: 1600, gems: 15 } },
  { id: 'w_discover', title: 'New Voices', description: 'Discover 2 new species this week.', category: 'weekly', metric: 'discover', target: 2, reward: { gems: 12, fragments: 3 } },
  { id: 'w_evolve', title: 'Metamorphosis', description: 'Evolve a creature this week.', category: 'weekly', metric: 'evolve', target: 1, reward: { gems: 10, fragments: 4 } },
  { id: 'w_play', title: 'Long Set', description: 'Play 60 bars of music this week.', category: 'weekly', metric: 'play_music', target: 60, reward: { coins: 900, fragments: 3 } },
  { id: 'w_collect', title: 'Treasure Tune', description: 'Collect 5,000 coins from habitats this week.', category: 'weekly', metric: 'collect_coins', target: 5000, reward: { coins: 1200, gems: 12 } },
  { id: 'w_mix', title: 'Studio Week', description: 'Change your mix 20 times this week in Sounds.', category: 'weekly', metric: 'mix', target: 20, reward: { coins: 1000, gems: 10 } },
];

/** Deterministic daily selection: 3 quests per UTC day. */
export function dailyQuests(ts: number): QuestDef[] {
  const key = dayKey(ts);
  const seed = hashString(`daily-${key}`);
  const pool = [...DAILY_POOL];
  const out: QuestDef[] = [];
  let s = seed;
  for (let i = 0; i < 3 && pool.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const idx = s % pool.length;
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function weeklyQuests(ts: number): QuestDef[] {
  const key = weekKey(ts);
  const pool = [...WEEKLY_POOL];
  const out: QuestDef[] = [];
  let s = hashString(`weekly-${key}`);
  for (let i = 0; i < 2 && pool.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const idx = s % pool.length;
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'a_first_hatch', title: 'New Life', description: 'Hatch your first creature.', metric: 'hatch', target: 1, reward: { stars: 1 } },
  { id: 'a_hatch10', title: 'Nursery Rhymes', description: 'Hatch 10 creatures.', metric: 'hatch', target: 10, reward: { stars: 2, coins: 600 } },
  { id: 'a_hatch50', title: 'Full House', description: 'Hatch 50 creatures.', metric: 'hatch', target: 50, reward: { stars: 5, gems: 20 } },
  { id: 'a_discover5', title: 'Field Notes', description: 'Discover 5 species.', metric: 'discover', target: 5, reward: { stars: 2, coins: 400 } },
  { id: 'a_discover12', title: 'Valley Complete', description: 'Discover 12 species.', metric: 'discover', target: 12, reward: { stars: 3, gems: 8 } },
  { id: 'a_discover20', title: 'Rare Air', description: 'Discover 20 species.', metric: 'discover', target: 20, reward: { stars: 5, gems: 18 } },
  { id: 'a_discover30', title: 'Living Songbook', description: 'Discover 30 species.', metric: 'discover', target: 30, reward: { stars: 8, gems: 35 } },
  { id: 'a_discover_all', title: 'Every Voice Heard', description: 'Discover every species in Helios.', metric: 'discover', target: 129, reward: { stars: 15, gems: 80, title: 'Voice of Helios' } },
  { id: 'a_breed1', title: 'First Pair', description: 'Finish your first breeding pair.', metric: 'breed', target: 1, reward: { stars: 1 } },
  { id: 'a_mix20', title: 'Mix Master', description: 'Change your mix 20 times in Sounds.', metric: 'mix', target: 20, reward: { stars: 3, gems: 6 } },
  { id: 'a_breed15', title: 'Heart of the Nest', description: 'Finish 15 breeding pairs.', metric: 'breed', target: 15, reward: { stars: 3, gems: 10 } },
  { id: 'a_breed50', title: 'Matchmaker Supreme', description: 'Finish 50 breeding pairs.', metric: 'breed', target: 50, reward: { stars: 6, gems: 25 } },
  { id: 'a_feed10', title: 'Well Fed', description: 'Feed creatures 10 times.', metric: 'feed', target: 10, reward: { stars: 1, coins: 300 } },
  { id: 'a_feed100', title: 'Feast Maestro', description: 'Feed creatures 100 times.', metric: 'feed', target: 100, reward: { stars: 4, gems: 12 } },
  { id: 'a_evolve1', title: 'Metamorphosis', description: 'Evolve a creature.', metric: 'evolve', target: 1, reward: { stars: 2 } },
  { id: 'a_evolve10', title: 'Shape of Song', description: 'Evolve creatures 10 times.', metric: 'evolve', target: 10, reward: { stars: 5, gems: 20 } },
  { id: 'a_level10', title: 'Rising Voice', description: 'Raise a creature to level 10.', metric: 'max_level', target: 10, reward: { stars: 2, coins: 800 } },
  { id: 'a_level25', title: 'Star Soloist', description: 'Raise a creature to level 25.', metric: 'max_level', target: 25, reward: { stars: 5, gems: 25 } },
  { id: 'a_islands3', title: 'Island Hopper', description: 'Discover 3 islands.', metric: 'islands_discovered', target: 3, reward: { stars: 3, coins: 1500 } },
  { id: 'a_islands6', title: 'Grand Tour', description: 'Discover 6 islands.', metric: 'islands_discovered', target: 6, reward: { stars: 5, gems: 20 } },
  { id: 'a_islands10', title: 'World Composer', description: 'Discover all 10 islands.', metric: 'islands_discovered', target: 10, reward: { stars: 10, gems: 60, title: 'World Composer' } },
  { id: 'a_buildings10', title: 'Hammer and Song', description: 'Place 10 buildings.', metric: 'total_buildings', target: 10, reward: { stars: 2, coins: 500 } },
  { id: 'a_buildings40', title: 'Island Architect', description: 'Place 40 buildings.', metric: 'total_buildings', target: 40, reward: { stars: 5, gems: 20 } },
  { id: 'a_songs5', title: 'Composer\'s Shelf', description: 'Save 5 song mixes.', metric: 'total_songs', target: 5, reward: { stars: 3, fragments: 3 } },
  { id: 'a_songs15', title: 'Concert Programme', description: 'Save 15 song mixes.', metric: 'total_songs', target: 15, reward: { stars: 5, fragments: 6 } },
];
