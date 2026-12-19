import type { EventDef } from '../core/types';

const snowQuestHatch = { coins: 800 } as const;
void snowQuestHatch;

export const EVENTS: EventDef[] = [
  {
    id: 'aurora_solstice', name: 'Aurora Solstice Festival', tagline: 'Chimes, ribbons and northern lights',
    description: 'The skies of Helios shimmer with aurora ribbons. Breed festive creatures, collect Snowflakes and light up your islands.',
    start: { month: 12, day: 1 }, end: { month: 1, day: 5 },
    palette: { primary: '#8fe3ff', secondary: '#b7a6ff', glow: '#ffffff' },
    currencyName: 'Snowflakes', currencyIcon: 'el-ice',
    creatures: ['flurrim', 'tinseltoe', 'frostjingle', 'aurorawren'], buildings: ['event_aurora_lantern', 'event_solstice_tree'],
    quests: [
      { id: 'ev_aurora_hatch', title: 'A Jingling Hello', description: 'Hatch a Flurrim during the festival. Breed a Snowkit with a Glowmoth.', category: 'seasonal', metric: 'hatch', target: 1, filter: 'flurrim', reward: { eventCurrency: { aurora_solstice: 45 }, coins: 600 } },
      { id: 'ev_aurora_spin', title: 'Ribbon Twirl', description: 'Hatch a Tinseltoe. Breed a Hex Bun with a Snowkit in a Fusion Chamber or better.', category: 'seasonal', metric: 'hatch', target: 1, filter: 'tinseltoe', reward: { eventCurrency: { aurora_solstice: 90 }, gems: 8 } },
      { id: 'ev_aurora_sing', title: 'Long Winter Song', description: 'Play 30 bars of island music during the festival.', category: 'seasonal', metric: 'play_music', target: 30, reward: { eventCurrency: { aurora_solstice: 30 }, coins: 500 } },
    ],
    shop: [
      { id: 'shop_aurora_lantern', name: 'Aurora Lantern', description: 'Event decoration. Appeal +6.', cost: 60, kind: 'building', refId: 'event_aurora_lantern', icon: 'lantern' },
      { id: 'shop_solstice_tree', name: 'Solstice Chime Tree', description: 'Event musical structure. Adds festive bells to the band.', cost: 160, kind: 'building', refId: 'event_solstice_tree', icon: 'tree' },
      { id: 'shop_prism_macaron', name: 'Prism Macaron ×2', description: 'Two shimmering premium treats.', cost: 45, kind: 'food', refId: 'prismmacaron', amount: 2, icon: 'food-prismmacaron' },
      { id: 'shop_gems', name: '10 Gems', description: 'A handful of gems.', cost: 100, kind: 'gems', amount: 10, icon: 'gem' },
      { id: 'shop_fragments', name: '3 Musical Fragments', description: 'Fragments for advanced evolution and music unlocks.', cost: 80, kind: 'fragment', amount: 3, icon: 'fragment' },
    ],
    theme: 'classical',
    rewardTrack: [
      { points: 40, reward: { coins: 800 } },
      { points: 100, reward: { gems: 8 } },
      { points: 170, reward: { foodId: 'honeydrop', foodCount: 3 } },
      { points: 260, reward: { coins: 2500 } },
      { points: 380, reward: { gems: 25 } },
    ],
  },
  {
    id: 'emberfall', name: 'Emberfall Revel', tagline: 'Bonfires, drums and harvest lanterns',
    description: 'Leaves glow like embers and the whole of Helios dances around bonfires. Discover the drum-bellied Gourdon.',
    start: { month: 10, day: 10 }, end: { month: 11, day: 5 },
    palette: { primary: '#ff8c42', secondary: '#ffd23f', glow: '#ffb347' },
    currencyName: 'Ember Sparks', currencyIcon: 'el-fire',
    creatures: ['gourdon', 'pumpkix', 'cinderfox', 'harvesthorn'], buildings: ['event_bonfire'],
    quests: [
      { id: 'ev_ember_hatch', title: 'Gourd Vibrations', description: 'Hatch a Gourdon during the revel. Breed a Pipmoss with a Cindercub.', category: 'seasonal', metric: 'hatch', target: 1, filter: 'gourdon', reward: { eventCurrency: { emberfall: 50 }, coins: 600 } },
      { id: 'ev_ember_feed', title: 'Harvest Feast', description: 'Feed creatures 12 times during the revel.', category: 'seasonal', metric: 'feed', target: 12, reward: { eventCurrency: { emberfall: 35 }, coins: 500 } },
      { id: 'ev_ember_sing', title: 'Bonfire Beat', description: 'Play 30 bars of island music during the revel.', category: 'seasonal', metric: 'play_music', target: 30, reward: { eventCurrency: { emberfall: 30 }, coins: 500 } },
    ],
    shop: [
      { id: 'shop_bonfire', name: 'Bonfire Drum', description: 'Event musical structure. Adds bonfire drums to the band.', cost: 150, kind: 'building', refId: 'event_bonfire', icon: 'el-fire' },
      { id: 'shop_ember_food', name: 'Honeydrop ×4', description: 'Four instant treats.', cost: 50, kind: 'food', refId: 'honeydrop', amount: 4, icon: 'food-honeydrop' },
      { id: 'shop_ember_gems', name: '10 Gems', description: 'A handful of gems.', cost: 100, kind: 'gems', amount: 10, icon: 'gem' },
      { id: 'shop_ember_frag', name: '3 Musical Fragments', description: 'Fragments for evolution.', cost: 80, kind: 'fragment', amount: 3, icon: 'fragment' },
    ],
    rewardTrack: [
      { points: 40, reward: { coins: 800 } },
      { points: 100, reward: { gems: 8 } },
      { points: 180, reward: { foodId: 'emberroot', foodCount: 4 } },
      { points: 280, reward: { coins: 2500 } },
      { points: 400, reward: { gems: 25 } },
    ],
  },
  {
    id: 'bloomtide', name: 'Bloomtide Parade', tagline: 'Petals, parades and new beginnings',
    description: 'Blossoms drift across every island and the parade never ends. Meet the lily-antelope Petalope.',
    start: { month: 3, day: 20 }, end: { month: 4, day: 20 },
    palette: { primary: '#ffb3d1', secondary: '#7be0a0', glow: '#fff0f6' },
    currencyName: 'Petals', currencyIcon: 'flower',
    creatures: ['petalope', 'blossomkit', 'dewchoir', 'maypole'], buildings: ['event_bloom_pavilion'],
    quests: [
      { id: 'ev_bloom_hatch', title: 'A Blooming Hello', description: 'Hatch a Petalope during the parade. Breed a Pipmoss with a Prismite.', category: 'seasonal', metric: 'hatch', target: 1, filter: 'petalope', reward: { eventCurrency: { bloomtide: 50 }, coins: 600 } },
      { id: 'ev_bloom_place', title: 'Float Builder', description: 'Place or move 3 buildings during the parade.', category: 'seasonal', metric: 'place_building', target: 3, reward: { eventCurrency: { bloomtide: 35 }, coins: 500 } },
      { id: 'ev_bloom_sing', title: 'Spring Serenade', description: 'Play 30 bars of island music during the parade.', category: 'seasonal', metric: 'play_music', target: 30, reward: { eventCurrency: { bloomtide: 30 }, coins: 500 } },
    ],
    shop: [
      { id: 'shop_bloom_pavilion', name: 'Bloom Pavilion', description: 'Event musical structure. Adds bloom strings to the band.', cost: 150, kind: 'building', refId: 'event_bloom_pavilion', icon: 'flower' },
      { id: 'shop_bloom_food', name: 'Prism Macaron ×2', description: 'Two shimmering premium treats.', cost: 45, kind: 'food', refId: 'prismmacaron', amount: 2, icon: 'food-prismmacaron' },
      { id: 'shop_bloom_gems', name: '10 Gems', description: 'A handful of gems.', cost: 100, kind: 'gems', amount: 10, icon: 'gem' },
      { id: 'shop_bloom_frag', name: '3 Musical Fragments', description: 'Fragments for evolution.', cost: 80, kind: 'fragment', amount: 3, icon: 'fragment' },
    ],
    rewardTrack: [
      { points: 40, reward: { coins: 800 } },
      { points: 100, reward: { gems: 8 } },
      { points: 180, reward: { foodId: 'sunberry', foodCount: 6 } },
      { points: 280, reward: { coins: 2500 } },
      { points: 400, reward: { gems: 25 } },
    ],
  },
  {
    id: 'suncrest', name: 'Suncrest Regatta', tagline: 'Surf, sails and sunny marimbas',
    description: 'The seas of Helios are warm and the regatta is on. Cheer for the wave-drummer Regattan.',
    start: { month: 7, day: 1 }, end: { month: 8, day: 10 },
    palette: { primary: '#3fa9f5', secondary: '#ffd23f', glow: '#8fd8ff' },
    currencyName: 'Sun Shells', currencyIcon: 'shell',
    creatures: ['regattan', 'surfkit', 'suncresthorn'], buildings: ['event_regatta_flag'],
    quests: [
      { id: 'ev_sun_hatch', title: 'Riding the Wave', description: 'Hatch a Regattan during the regatta. Breed a Ripplet with a Zibbin.', category: 'seasonal', metric: 'hatch', target: 1, filter: 'regattan', reward: { eventCurrency: { suncrest: 50 }, coins: 600 } },
      { id: 'ev_sun_collect', title: 'Regatta Sponsor', description: 'Collect 1,000 coins during the regatta.', category: 'seasonal', metric: 'collect_coins', target: 1000, reward: { eventCurrency: { suncrest: 35 }, coins: 500 } },
      { id: 'ev_sun_sing', title: 'Harbour Concert', description: 'Play 30 bars of island music during the regatta.', category: 'seasonal', metric: 'play_music', target: 30, reward: { eventCurrency: { suncrest: 30 }, coins: 500 } },
    ],
    shop: [
      { id: 'shop_regatta_flag', name: 'Regatta Banner', description: 'Event decoration. Appeal +5.', cost: 50, kind: 'building', refId: 'event_regatta_flag', icon: 'flag' },
      { id: 'shop_sun_food', name: 'Honeydrop ×4', description: 'Four instant treats.', cost: 50, kind: 'food', refId: 'honeydrop', amount: 4, icon: 'food-honeydrop' },
      { id: 'shop_sun_gems', name: '10 Gems', description: 'A handful of gems.', cost: 100, kind: 'gems', amount: 10, icon: 'gem' },
      { id: 'shop_sun_frag', name: '3 Musical Fragments', description: 'Fragments for evolution.', cost: 80, kind: 'fragment', amount: 3, icon: 'fragment' },
    ],
    rewardTrack: [
      { points: 40, reward: { coins: 800 } },
      { points: 100, reward: { gems: 8 } },
      { points: 180, reward: { foodId: 'moonmelon', foodCount: 4 } },
      { points: 280, reward: { coins: 2500 } },
      { points: 400, reward: { gems: 25 } },
    ],
  },
];

export const EVENT_MAP: Record<string, EventDef> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

function md(date: Date): number {
  return (date.getMonth() + 1) * 100 + date.getDate();
}

export function isEventActive(def: EventDef, now: number | Date = Date.now()): boolean {
  const d = typeof now === 'number' ? new Date(now) : now;
  const cur = md(d);
  const s = def.start.month * 100 + def.start.day;
  const e = def.end.month * 100 + def.end.day;
  if (s <= e) return cur >= s && cur <= e;
  return cur >= s || cur <= e; // wraps over New Year
}

export function activeEvents(now: number | Date = Date.now()): EventDef[] {
  return EVENTS.filter((e) => isEventActive(e, now));
}
