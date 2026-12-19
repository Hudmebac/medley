// Helios: Medley — original "sun-seal" icon set, colour edition.
// Every glyph is drawn on a 24x24 grid with round ink strokes in currentColor and a
// three-colour theme (CSS variables --i-a fill, --i-b detail, --i-s highlight):
// class "f" = soft theme fill, "a" = solid theme fill with ink outline, "x" = theme stroke,
// "b" = detail stroke, "c" = detail fill, "s" = highlight fill, "g" = detail stroke, "k" = dark ink dot.
// No emoji, no icon font: the whole set is vector code in this file.
//
// Usage: icon('coin') or, in HTML, `${icon('basket')}`. Old emoji strings also work via EMOJI_ALIAS.

/** Per-glyph theme: [main fill, detail accent, highlight]. Chosen to match the game's data colours. */
type IconPalette = readonly [string, string, string];
const PALETTES: Record<string, IconPalette> = {
  // navigation and core UI
  island: ['#3fcf8e', '#59c7ff', '#ffd45e'],
  creatures: ['#7bd65a', '#ff9fb2', '#ffd45e'],
  breed: ['#ff6f9c', '#ffb3c7', '#ffd45e'],
  sounds: ['#8b7cf6', '#5fd6ff', '#ffd45e'],
  build: ['#ff9f43', '#4dd6c1', '#ffd45e'],
  quests: ['#4f9cf9', '#ffd45e', '#ffd45e'],
  more: ['#a78bfa', '#ff8fab', '#ffd45e'],
  // resources and common UI
  coin: ['#ffcc4d', '#ff9f1c', '#fff3b0'],
  gem: ['#4dd7f0', '#b388ff', '#fff1a8'],
  basket: ['#d99a5b', '#ffd45e', '#ff7a8a'],
  note: ['#b388ff', '#5fd6ff', '#ffd45e'],
  star: ['#fff1a8', '#ff9f1c', '#ffd45e'],
  fragment: ['#4f9cf9', '#ffd45e', '#fff1a8'],
  lock: ['#f2b84b', '#5fd6ff', '#3a2a55'],
  egg: ['#fff1d6', '#ff9fb2', '#ff7a9c'],
  gift: ['#ff6b6b', '#ffd45e', '#fff1a8'],
  heart: ['#ff5c8a', '#ffb3c7', '#ffd45e'],
  spark: ['#ffd45e', '#7bdff2', '#ffd45e'],
  mix: ['#8b7cf6', '#5fd6ff', '#ffd45e'],
  search: ['#5fd6ff', '#ffd45e', '#ffd45e'],
  pin: ['#ff6b6b', '#ffd45e', '#fff1a8'],
  map: ['#6fd08c', '#4f9cf9', '#ffd45e'],
  sprout: ['#7bd65a', '#ffd45e', '#fff1a8'],
  wave: ['#5fd6ff', '#4f9cf9', '#ffd45e'],
  mute: ['#94a3c4', '#ff6b6b', '#ff6b6b'],
  gear: ['#9fb0d0', '#ffd45e', '#ffd45e'],
  cart: ['#ff9f43', '#5fd6ff', '#ffd45e'],
  globe: ['#4f9cf9', '#6fd08c', '#ffd45e'],
  play: ['#7bd65a', '#ffd45e', '#ffd45e'],
  pause: ['#ffd45e', '#ff9f1c', '#fff1a8'],
  rotate: ['#5fd6ff', '#ffd45e', '#ffd45e'],
  check: ['#3fbf7a', '#fff6d8', '#ffd45e'],
  close: ['#ff6b6b', '#ffd45e', '#ffd45e'],
  plus: ['#ffd45e', '#ff9f1c', '#ffd45e'],
  download: ['#5fd6ff', '#ffd45e', '#ffd45e'],
  copy: ['#a78bfa', '#fff1a8', '#ffd45e'],
  link: ['#5fd6ff', '#ffd45e', '#ffd45e'],
  trash: ['#ff7a7a', '#ffd45e', '#ffd45e'],
  bookmark: ['#ff9f43', '#ffd45e', '#ffd45e'],
  target: ['#ff7a7a', '#ffd45e', '#ffd45e'],
  crown: ['#ffd45e', '#ff5c8a', '#fff1a8'],
  whale: ['#4aa8f0', '#9fe4ff', '#d9f7ff'],
  rings: ['#8b7cf6', '#5fd6ff', '#ffd45e'],
  // elements (match src/data/elements.ts)
  'el-nature': ['#57c84d', '#a8ff8a', '#ffd45e'],
  'el-fire': ['#ff6b35', '#ffb36b', '#ffe066'],
  'el-water': ['#3fa9f5', '#8fd8ff', '#ffd45e'],
  'el-earth': ['#c08a52', '#7bd65a', '#ffd45e'],
  'el-air': ['#9ad9ea', '#ffd45e', '#ffd45e'],
  'el-ice': ['#8fe3ff', '#d9f7ff', '#fff3b0'],
  'el-electric': ['#ffd23f', '#fff3a0', '#fff3a0'],
  'el-light': ['#fff3c4', '#ffb347', '#ffd45e'],
  'el-shadow': ['#5f4bb6', '#bca2ff', '#ffd45e'],
  'el-crystal': ['#e58bea', '#ffd0fb', '#ff9ff3'],
  'el-cosmic': ['#6c7bff', '#b5c0ff', '#ffd45e'],
  'el-magic': ['#ff5fa2', '#ffb3d1', '#ffd45e'],
  // foods (match src/data/foods.ts)
  'food-sunberry': ['#ff6b6b', '#ffd1d1', '#ffd45e'],
  'food-glowcorn': ['#ffd166', '#ff9f1c', '#fff1a8'],
  'food-emberroot': ['#f4845f', '#ffd45e', '#ffe066'],
  'food-moonmelon': ['#7bdff2', '#e8fbff', '#ffd45e'],
  'food-crystalpear': ['#b8f2e6', '#8fd8ff', '#e58bea'],
  'food-berrytart': ['#ffcf70', '#ff6b8a', '#ff5c7a'],
  'food-glowloaf': ['#ffd166', '#fff1a8', '#ff9f1c'],
  'food-melodybisque': ['#7bdff2', '#ffd45e', '#ffd45e'],
  'food-starfeast': ['#c77dff', '#ffd45e', '#ffd45e'],
  'food-honeydrop': ['#ffc857', '#fff1a8', '#ffd45e'],
  'food-prismmacaron': ['#ff9ff3', '#8be9fd', '#ffd45e'],
  // voices and instruments
  mic: ['#b388ff', '#ffd45e', '#ffd45e'],
  choir: ['#6fd08c', '#ff9fb2', '#ffd45e'],
  harmony: ['#ffb347', '#5fd6ff', '#ffd45e'],
  beatbox: ['#8b7cf6', '#5fd6ff', '#ffd45e'],
  whistle: ['#4dd6c1', '#ffd45e', '#ff9f43'],
  bassvoice: ['#8b7cf6', '#5fd6ff', '#ffd45e'],
  shaker: ['#ff9f43', '#ffd45e', '#fff1a8'],
  woodblock: ['#d99a5b', '#ffd45e', '#ffd45e'],
  marimba: ['#d99a5b', '#ffd45e', '#ffd45e'],
  tom: ['#ff8a65', '#ffd45e', '#ffd45e'],
  drumkit: ['#ff6f61', '#ffd45e', '#ffd45e'],
  handdrum: ['#ffb347', '#fff1a8', '#ffd45e'],
  pluck: ['#e0a45c', '#ffd45e', '#ffd45e'],
  harp: ['#d4a24c', '#fff1a8', '#ffd45e'],
  cello: ['#d98b4a', '#ffd45e', '#ffd45e'],
  horn: ['#ffc857', '#ff9f43', '#fff1a8'],
  trumpet: ['#ffd45e', '#ff9f43', '#ff9f43'],
  flute: ['#d99a5b', '#ffd45e', '#ffd45e'],
  reed: ['#ffb347', '#5fd6ff', '#ffd45e'],
  synthlead: ['#8b7cf6', '#5fd6ff', '#ffd45e'],
  synthpad: ['#b388ff', '#5fd6ff', '#ffd45e'],
  arp: ['#5fd6ff', '#ff9ff3', '#ffd45e'],
  blip: ['#5fd6ff', '#ff9ff3', '#ffd45e'],
  bell: ['#ffd45e', '#ff9f43', '#fff1a8'],
  noise: ['#9fb0d0', '#ff9ff3', '#ffd45e'],
  bubble: ['#63d2ff', '#ffd1f7', '#ff9ff3'],
  theremin: ['#ff9ff3', '#5fd6ff', '#ffd45e'],
  halo: ['#fff1a8', '#ffd45e', '#ffd45e'],
  gong: ['#e0a45c', '#ffd45e', '#fff1a8'],
  chime: ['#b388ff', '#ffd45e', '#ffd45e'],
  drone: ['#4dd6c1', '#ffd45e', '#ffd45e'],
  flask: ['#6ee7c8', '#ffd45e', '#ff9ff3'],
  // actions and misc
  home: ['#ff9f43', '#ffd45e', '#ffd45e'],
  crate: ['#d99a5b', '#ffd45e', '#ffd45e'],
  arrow: ['#5fd6ff', '#ffd45e', '#ffd45e'],
  dot: ['#9fb0d0', '#5fd6ff', '#ffd45e'],
  pencil: ['#ffd45e', '#ff9f1c', '#ff9f1c'],
  bulb: ['#ffe066', '#ffd45e', '#ff9f1c'],
  ticket: ['#ff9ff3', '#ffd45e', '#ffd45e'],
  calendar: ['#fff1d6', '#ffd45e', '#ff6b6b'],
  guitar: ['#ff9f43', '#ffd45e', '#fff1a8'],
  eye: ['#d9f1ff', '#5fd6ff', '#3fa9f5'],
  up: ['#6fd08c', '#ffd45e', '#ffd45e'],
  move: ['#5fd6ff', '#ffd45e', '#ffd45e'],
  flag: ['#ff7a7a', '#ffd45e', '#ffd45e'],
  grid: ['#4dd6c1', '#ff9f43', '#ffd45e'],
  medal: ['#ffd45e', '#ff5c7a', '#fff3b0'],
  // music themes
  'theme-tropical': ['#3fcf8e', '#ff9f43', '#ffd45e'],
  'theme-orchestral': ['#c97a4a', '#fff1c9', '#ffd45e'],
  'theme-electronic': ['#5fd6ff', '#ff5fd2', '#ffd45e'],
  'theme-jazz': ['#ffb347', '#5fd6ff', '#ffd45e'],
  'theme-rock': ['#e84a5f', '#ffd45e', '#ffe066'],
  'theme-ambient': ['#5f6bbf', '#7ee0d3', '#ffd45e'],
  'theme-tribal': ['#d98b4a', '#4dd6c1', '#ffd45e'],
  'theme-futuristic': ['#4dd6c1', '#b388ff', '#ffd45e'],
  'theme-classical': ['#fff1d6', '#ffd45e', '#ffd45e'],
  'theme-experimental': ['#6ee7c8', '#ffd45e', '#ff9ff3'],
  // buildings and island features
  tree: ['#57c84d', '#a8ff8a', '#ffd45e'],
  forge: ['#ff8c42', '#ffd45e', '#ffe066'],
  shell: ['#ffb3c1', '#8fd8ff', '#fff1a8'],
  temple: ['#fff1d6', '#ffd45e', '#ffd45e'],
  den: ['#7a5fc7', '#bca2ff', '#ffd45e'],
  aerie: ['#8fb3d9', '#fff1c9', '#ffd45e'],
  nest: ['#c98a54', '#ffd45e', '#fff1d6'],
  chamber: ['#9b7cf6', '#e58bea', '#ffd45e'],
  orb: ['#a78bfa', '#ffd45e', '#ffd45e'],
  portal: ['#5fd6ff', '#b388ff', '#ffd45e'],
  cradle: ['#ffb3c1', '#ffd45e', '#ffd45e'],
  sproutrows: ['#7bd65a', '#ffd45e', '#ffd45e'],
  terrace: ['#8bd46b', '#ffd45e', '#ffd45e'],
  greenhouse: ['#8fe3c0', '#ffd45e', '#ffd45e'],
  fruittree: ['#57c84d', '#ffd45e', '#ff6b6b'],
  pot: ['#e0a45c', '#ffd45e', '#ffd45e'],
  vault: ['#8fa3c4', '#ffd45e', '#ffd45e'],
  fountain: ['#5fd6ff', '#8fd8ff', '#ffd45e'],
  tower: ['#c9b8e8', '#ffd45e', '#ffd45e'],
  lantern: ['#ff9f43', '#ffd45e', '#fff1a8'],
  silo: ['#ffd166', '#ff9f43', '#fff1a8'],
  flower: ['#ff7aa8', '#6fd08c', '#ffd45e'],
  arch: ['#ff8fab', '#6fd08c', '#ffd45e'],
  totem: ['#d99a5b', '#4dd6c1', '#ffd45e'],
  stage: ['#ff8fab', '#ffd45e', '#ffd45e'],
  amp: ['#6c5ce7', '#ffd45e', '#63e6ff'],
  organ: ['#d4a24c', '#fff1c9', '#ffd45e'],
  beacon: ['#ffb347', '#ffd45e', '#ffd45e'],
  lotus: ['#ff9ff3', '#7bd65a', '#ffd45e'],
  sunrise: ['#ffb347', '#5fd6ff', '#ffd45e'],
};
const FALLBACK_PALETTE: IconPalette = ['#ffd166', '#7ee0d3', '#ffd166'];

const GLYPHS: Record<string, string> = {
  // ---------------------------------------------------------------- navigation and core UI
  island:
    '<circle class="s" cx="12" cy="7.6" r="2.5"/><path d="M12 2.4v1.5M6.6 4.7l1.1 1.1M17.4 4.7l-1.1 1.1M3.8 7.6h1.6M18.6 7.6h1.6"/>' +
    '<path class="f" d="M3.2 18.6c2-3.6 5-5.2 8.8-5.2s6.8 1.6 8.8 5.2z"/><path d="M3.2 18.6c2-3.6 5-5.2 8.8-5.2s6.8 1.6 8.8 5.2"/>' +
    '<path d="M12 18v-4.4"/><path class="s" d="M12 13.6c-1.8-1.8-3.6-2-5.2-1.2 1.2 1.6 3 2.2 5.2 1.2zM12 13.6c1.8-1.8 3.6-2 5.2-1.2-1.2 1.6-3 2.2-5.2 1.2z"/>' +
    '<path class="b" d="M4.4 21c1.3.8 2.6.8 3.8 0s2.5-.8 3.8 0 2.5.8 3.8 0 2.5-.8 3.8 0"/>',
  creatures:
    '<path class="f" d="M5.5 14.5c0-4 2.8-6.8 6.5-6.8s6.5 2.8 6.5 6.8a6.5 6.5 0 0 1-13 0z"/><path d="M5.5 14.5c0-4 2.8-6.8 6.5-6.8s6.5 2.8 6.5 6.8a6.5 6.5 0 0 1-13 0z"/>' +
    '<path d="M7.9 8.8C7.2 5.8 8.2 4 10 3.2c.2 1.4-.2 2.7-1.3 3.8M16.1 8.8c.7-3-.3-4.8-2.1-5.6-.2 1.4.2 2.7 1.3 3.8"/>' +
    '<circle class="k" cx="9.7" cy="14" r=".9"/><circle class="k" cx="14.3" cy="14" r=".9"/><circle class="c" cx="7.7" cy="16" r="1.1"/><circle class="c" cx="16.3" cy="16" r="1.1"/><path d="M10.6 16.7c.9.7 1.9.7 2.8 0"/>',
  breed:
    '<path class="f" d="M12 19.4 6.8 14.2a3.2 3.2 0 0 1 4.5-4.5l.7.7.7-.7a3.2 3.2 0 0 1 4.5 4.5z"/><path d="M12 19.4 6.8 14.2a3.2 3.2 0 0 1 4.5-4.5l.7.7.7-.7a3.2 3.2 0 0 1 4.5 4.5z"/>' +
    '<path class="g" d="M8.8 11.6c.2-.9.8-1.5 1.7-1.7"/><path d="M12 10.4V4.4c2.2.3 3.6 1.4 4.1 3"/><path class="s" d="M12 1.6l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/>',
  sounds:
    '<path class="f" d="M8 3.8h2.8v7a1.2 1.2 0 0 0 2.4 0v-7H16v7a4 4 0 0 1-3 3.8v3.6h2.6V20H8.4v-1.8H11v-3.6a4 4 0 0 1-3-3.8z"/>' +
    '<path d="M8 3.8h2.8v7a1.2 1.2 0 0 0 2.4 0v-7H16v7a4 4 0 0 1-3 3.8v3.6h2.6V20H8.4v-1.8H11v-3.6a4 4 0 0 1-3-3.8z"/>' +
    '<path class="b" d="M3.4 5.8c-.9 2.7-.9 5.3 0 8M20.6 5.8c.9 2.7.9 5.3 0 8"/><circle class="s" cx="12" cy="10.8" r="1.3"/>',
  build:
    '<path class="f" d="M3 12.4 12 4.4l9 8z"/><path d="M3 12.4 12 4.4l9 8"/>' +
    '<path class="c" d="M5.6 12.6h12.8v8H5.6z"/><path d="M5.6 12.6h12.8v8H5.6z"/>' +
    '<path class="s" d="M10.2 20.6v-4.2a1.8 1.8 0 0 1 3.6 0v4.2z"/>' +
    '<path class="c" d="M14.6 4.2h2.2v3.4h-2.2z"/><path d="M14.6 4.2h2.2v3.4h-2.2"/>',
  quests:
    '<path class="f" d="M6 4.5h12a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 15.5V6A1.5 1.5 0 0 1 6 4.5z"/>' +
    '<path d="M6 4.5h12a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 15.5V6A1.5 1.5 0 0 1 6 4.5z"/>' +
    '<path class="g" d="M8 9h8M8 12h5"/><path d="M4.5 19.5c0-1.7 1.4-3 3.1-3h8.8c1.7 0 3.1 1.3 3.1 3"/><circle class="s" cx="17.4" cy="15.6" r="2.1"/>',
  more:
    '<circle class="f" cx="5.4" cy="12" r="1.9"/><circle class="s" cx="12" cy="12" r="2.4"/><circle class="f" cx="18.6" cy="12" r="1.9"/>' +
    '<circle cx="5.4" cy="12" r="1.9"/><circle cx="18.6" cy="12" r="1.9"/>' +
    '<path class="g" d="M12 7.4v-.9M12 17.5v-.9M7.4 12h-.9M17.5 12h-.9"/>',

  coin:
    '<circle class="f" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><circle class="s" cx="12" cy="12" r="3"/>' +
    '<path class="g" d="M12 5.6v1.5M12 16.9v1.5M5.6 12h1.5M16.9 12h1.5M7.5 7.5l1 1M15.5 15.5l1 1M16.5 7.5l-1 1M8.5 15.5l-1 1"/>',
  gem:
    '<path class="f" d="M7.2 4.5h9.6l3.2 5-8 10-8-10z"/><path d="M7.2 4.5h9.6l3.2 5-8 10-8-10z"/>' +
    '<path class="g" d="M4 9.5h16M9.6 9.5 12 19.5l2.4-10M7.2 4.5l2.4 5 2.4-5 2.4 5 2.4-5"/>' +
    '<path class="s" d="M8.2 5.8h3.2l-1.9 2.8z"/>',
  basket:
    '<path class="f" d="M4 10.5h16l-1.8 7.2a2 2 0 0 1-1.9 1.5H7.7a2 2 0 0 1-1.9-1.5z"/><path d="M4 10.5h16l-1.8 7.2a2 2 0 0 1-1.9 1.5H7.7a2 2 0 0 1-1.9-1.5z"/>' +
    '<path d="M7.8 10.5C7.8 6.6 9.4 4.4 12 4.4s4.2 2.2 4.2 6.1"/><path class="g" d="M8 14.2h8M9 17.6h6"/>' +
    '<circle class="s" cx="9.8" cy="9.2" r="1.6"/><circle class="s" cx="14" cy="8.8" r="1.3"/>',
  note:
    '<path d="M9.6 17.4V6.2l8-1.9v3.2l-8 1.9"/><ellipse class="f" cx="7.2" cy="17.6" rx="3.2" ry="2.5"/><ellipse cx="7.2" cy="17.6" rx="3.2" ry="2.5"/>' +
    '<circle class="s" cx="17.6" cy="7.8" r="1.6"/>',
  star:
    '<path class="s" d="M12 2.6l2.2 7.2 7.2 2.2-7.2 2.2L12 21.4l-2.2-7.2L2.6 12l7.2-2.2z"/>' +
    '<path class="f" d="M12 7.8l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z"/>',
  fragment:
    '<path class="f" d="M5 4.6h14v9.2L9.6 19.4H5z"/><path d="M5 4.6h14v9.2L9.6 19.4H5z"/><path d="M9.6 19.4v-5.6H5"/>' +
    '<path class="g" d="M8 8.4h8M8 11.2h5"/><circle class="s" cx="16.4" cy="16.6" r="1.7"/>',
  lock:
    '<rect class="f" x="5.2" y="10.4" width="13.6" height="10.2" rx="2.4"/><rect x="5.2" y="10.4" width="13.6" height="10.2" rx="2.4"/>' +
    '<path class="b" d="M8.2 10.4V7.8a3.8 3.8 0 0 1 7.6 0v2.6"/><path class="s" d="M12 13.6l1.2 2.3-1.2 1.6-1.2-1.6z"/>',
  egg:
    '<path class="f" d="M12 3c3.6 0 6.2 4.4 6.2 9.4S15.4 21 12 21s-6.2-3.6-6.2-8.6S8.4 3 12 3z"/><path d="M12 3c3.6 0 6.2 4.4 6.2 9.4S15.4 21 12 21s-6.2-3.6-6.2-8.6S8.4 3 12 3z"/>' +
    '<path class="g" d="M8.6 12.6l2.3 1.3 1.1-2 1.1 2 2.3-1.3"/>' +
    '<circle class="s" cx="9.2" cy="8.8" r="1"/><circle class="s" cx="14.8" cy="12.4" r="1.2"/>',
  gift:
    '<path class="f" d="M4.6 10h14.8v9.6H4.6z"/><path d="M4.6 10h14.8v9.6H4.6z"/><path d="M3.4 6.6h17.2V10H3.4zM12 6.6v13"/>' +
    '<path d="M12 6.6C10 3.4 6.6 3.4 6.8 5.4c.2 1.6 2.8 1.6 5.2 1.2zM12 6.6c2-3.2 5.4-3.2 5.2-1.2-.2 1.6-2.8 1.6-5.2 1.2z"/><circle class="s" cx="12" cy="14" r="1.6"/>',
  heart:
    '<path class="f" d="M12 20.2 5.4 14A4.4 4.4 0 0 1 12 8.2 4.4 4.4 0 0 1 18.6 14z"/><path d="M12 20.2 5.4 14A4.4 4.4 0 0 1 12 8.2 4.4 4.4 0 0 1 18.6 14z"/>' +
    '<path class="g" d="M9.2 11.2a2 2 0 0 1 1.6-1.6"/>',
  spark:
    '<path class="s" d="M11 3.2l1.8 5.4 5.4 1.8-5.4 1.8L11 17.6l-1.8-5.4L3.8 10.4l5.4-1.8z"/>' +
    '<path class="c" d="M18 14.6l.9 2.5 2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9z"/><path d="M18 14.6l.9 2.5 2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9z"/>',
  mix:
    '<path class="g" d="M5 7h2M11 7h8M5 12h8M17 12h2M5 17h1M10 17h9"/><circle class="f" cx="9" cy="7" r="2"/><circle class="s" cx="15" cy="12" r="2"/><circle class="f" cx="8" cy="17" r="2"/>' +
    '<circle cx="9" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  search:
    '<circle class="a" cx="10.6" cy="10.6" r="6.2"/><circle cx="10.6" cy="10.6" r="6.2"/><path d="M15.2 15.2l5 5"/><path class="s" d="M10.6 7.4l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8z"/>',
  pin:
    '<path class="f" d="M12 21c4-4.4 6.4-7.6 6.4-10.8a6.4 6.4 0 1 0-12.8 0C5.6 13.4 8 16.6 12 21z"/><path d="M12 21c4-4.4 6.4-7.6 6.4-10.8a6.4 6.4 0 1 0-12.8 0C5.6 13.4 8 16.6 12 21z"/>' +
    '<circle class="s" cx="12" cy="10.2" r="2.2"/>',
  map:
    '<path class="f" d="M3.6 6.6 9 4.4l6 2.2 5.4-2.2v13l-5.4 2.2-6-2.2-5.4 2.2z"/><path d="M3.6 6.6 9 4.4l6 2.2 5.4-2.2v13l-5.4 2.2-6-2.2-5.4 2.2z"/>' +
    '<path d="M9 4.4v13M15 6.6v13"/><circle class="s" cx="12" cy="11.6" r="1.8"/>',
  sprout:
    '<path d="M12 21v-8.4"/><path class="f" d="M12 12.6C12 8.4 9.4 5.6 5 5.2c0 4.4 2.8 7.4 7 7.4z"/><path d="M12 12.6C12 8.4 9.4 5.6 5 5.2c0 4.4 2.8 7.4 7 7.4z"/>' +
    '<path class="f" d="M12 11c0-4.4 2.8-6.4 7.2-6.8 0 4.6-2.8 7.8-7.2 7.8z"/><path d="M12 11c0-4.4 2.8-6.4 7.2-6.8 0 4.6-2.8 7.8-7.2 7.8z"/><circle class="s" cx="12" cy="3.2" r="1.4"/>',
  wave:
    '<path class="f" d="M4 9.6h3.2L12 6v12l-4.8-3.6H4z"/><path d="M4 9.6h3.2L12 6v12l-4.8-3.6H4z"/>' +
    '<path class="b" d="M15 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4"/>',
  mute:
    '<path class="f" d="M4 9.6h3.2L12 6v12l-4.8-3.6H4z"/><path d="M4 9.6h3.2L12 6v12l-4.8-3.6H4z"/>' +
    '<path class="g" d="M15.4 9.6l4.8 4.8M20.2 9.6l-4.8 4.8"/>',
  gear:
    '<path class="a" d="M10.2 2.8h3.6l.5 2.2c.7.2 1.4.5 2 .9l2.1-.8 1.8 3.1-1.7 1.5c.1.7.1 1.4 0 2.1l1.7 1.5-1.8 3.1-2.1-.8c-.6.4-1.3.7-2 .9l-.5 2.2h-3.6l-.5-2.2c-.7-.2-1.4-.5-2-.9l-2.1.8-1.8-3.1 1.7-1.5c-.1-.7-.1-1.4 0-2.1L4.1 8.2 5.9 5.1l2.1.8c.6-.4 1.3-.7 2-.9z"/>' +
    '<path d="M10.2 2.8h3.6l.5 2.2c.7.2 1.4.5 2 .9l2.1-.8 1.8 3.1-1.7 1.5c.1.7.1 1.4 0 2.1l1.7 1.5-1.8 3.1-2.1-.8c-.6.4-1.3.7-2 .9l-.5 2.2h-3.6l-.5-2.2c-.7-.2-1.4-.5-2-.9l-2.1.8-1.8-3.1 1.7-1.5c-.1-.7-.1-1.4 0-2.1L4.1 8.2 5.9 5.1l2.1.8c.6-.4 1.3-.7 2-.9z"/>' +
    '<circle class="s" cx="12" cy="12" r="2.4"/>',
  cart:
    '<path class="x" d="M3.4 5h2.8l2.4 9.6h8.6l2-7H7.2"/><path class="g" d="M8.4 12.4h9.2"/>' +
    '<circle class="s" cx="9.4" cy="18.6" r="1.7"/><circle class="s" cx="16.6" cy="18.6" r="1.7"/>',
  globe:
    '<circle class="a" cx="12" cy="12" r="6.4"/><ellipse class="b" cx="12" cy="12" rx="10.4" ry="3.6" transform="rotate(-18 12 12)"/><circle class="s" cx="12" cy="12" r="2.4"/>',
  play:
    '<path class="a" d="M8 5.4l10 6.6-10 6.6z"/>',
  pause:
    '<rect class="a" x="7" y="5.6" width="3.4" height="12.8" rx="1.4"/><rect class="a" x="13.6" y="5.6" width="3.4" height="12.8" rx="1.4"/>',
  rotate:
    '<path class="x" d="M19.4 12a7.4 7.4 0 1 1-2.2-5.2"/><path class="x" d="M19.4 4.6v4h-4"/><circle class="s" cx="12" cy="12" r="1.6"/>',
  check:
    '<circle class="a" cx="12" cy="12" r="8.4"/><path class="g" d="M8 12.4l2.8 2.8 5.2-6"/>',
  close:
    '<path class="x" d="M6 6l12 12M18 6 6 18"/>',
  plus:
    '<path class="x" d="M12 5v14M5 12h14"/>',
  download:
    '<path class="x" d="M12 3.8v10.4M8.2 10.2 12 14l3.8-3.8"/><path class="g" d="M4.6 15.6v2.6a2 2 0 0 0 2 2h10.8a2 2 0 0 0 2-2v-2.6"/>',
  copy:
    '<rect class="a" x="8.4" y="8.4" width="11" height="11.6" rx="2"/><path d="M5.2 15.4V6a2 2 0 0 1 2-2h8.4"/><path class="g" d="M11.4 12.4h5M11.4 15.8h3"/>',
  link:
    '<path class="x" d="M10 14.6a3.6 3.6 0 0 0 5.1 0l2.6-2.6a3.6 3.6 0 0 0-5.1-5.1l-1 1"/><path class="x" d="M14 9.4a3.6 3.6 0 0 0-5.1 0l-2.6 2.6a3.6 3.6 0 0 0 5.1 5.1l1-1"/><circle class="s" cx="12" cy="12" r="1.4"/>',
  trash:
    '<path class="x" d="M4.6 6.8h14.8M9.4 6.8V4.6h5.2v2.2M6.6 6.8l1 12.6h8.8l1-12.6"/><path d="M10 10.6v5.4M14 10.6v5.4"/>',
  bookmark:
    '<path class="f" d="M6.4 3.8h11.2v16.4L12 16.6l-5.6 3.6z"/><path d="M6.4 3.8h11.2v16.4L12 16.6l-5.6 3.6z"/><circle class="s" cx="12" cy="10" r="2"/>',
  target:
    '<circle class="a" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.4"/><circle class="s" cx="12" cy="12" r="1.6"/>',
  crown:
    '<path class="f" d="M4.4 17.6 3.4 7.4l5 3.6L12 4.6l3.6 6.4 5-3.6-1 10.2z"/><path d="M4.4 17.6 3.4 7.4l5 3.6L12 4.6l3.6 6.4 5-3.6-1 10.2z"/>' +
    '<path class="g" d="M4.4 17.6h15.2"/><circle class="c" cx="8.2" cy="13.4" r="1.1"/><circle class="s" cx="12" cy="13.2" r="1.5"/><circle class="c" cx="15.8" cy="13.4" r="1.1"/>',
  whale:
    '<path class="f" d="M3.6 14.8c2-4.6 6-6.8 10-6.2 2.4.4 4 1.8 4.6 3.8 1.2-2 2.4-2.8 3.8-2.8-.2 2.2-1 3.8-2.4 4.8.8.6 1.2 1.4 1.4 2.4-2.2.4-4-.2-5.2-1.4-2.4 1.8-6 2.4-9.4 1.4-1.8-.6-2.8-1.4-2.8-2z"/>' +
    '<path d="M3.6 14.8c2-4.6 6-6.8 10-6.2 2.4.4 4 1.8 4.6 3.8 1.2-2 2.4-2.8 3.8-2.8-.2 2.2-1 3.8-2.4 4.8.8.6 1.2 1.4 1.4 2.4-2.2.4-4-.2-5.2-1.4-2.4 1.8-6 2.4-9.4 1.4-1.8-.6-2.8-1.4-2.8-2z"/>' +
    '<circle class="k" cx="8.6" cy="12.4" r=".9"/><path class="g" d="M8.2 9c-.6-1.6-.4-3 .6-4.2"/><circle class="s" cx="9.4" cy="4.4" r="1.1"/><circle class="s" cx="7.2" cy="5.2" r=".8"/>',
  rings:
    '<circle class="a" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="2.4"/><circle class="s" cx="12" cy="12" r="1.1"/>',

  // ---------------------------------------------------------------- elements
  'el-nature':
    '<path class="f" d="M19.6 4.4C10.8 4.4 5.2 8 5.2 14.4c0 1.5.4 2.9 1 4 1.1.6 2.5 1 4 1 6.4 0 9.4-5.6 9.4-15z"/>' +
    '<path d="M19.6 4.4C10.8 4.4 5.2 8 5.2 14.4c0 1.5.4 2.9 1 4 1.1.6 2.5 1 4 1 6.4 0 9.4-5.6 9.4-15z"/><path d="M5.4 19.6C8 15 12 11.6 16.6 9.8"/><circle class="s" cx="15.8" cy="9.6" r="1.6"/>',
  'el-fire':
    '<path class="f" d="M12 3.2c.8 3.2 4.8 5 4.8 9.8a4.8 4.8 0 0 1-9.6 0c0-2 .8-3.4 1.8-4.6.3 1.4 1 2.2 2 2.6-.4-3 .2-5.6 1-7.8z"/>' +
    '<path d="M12 3.2c.8 3.2 4.8 5 4.8 9.8a4.8 4.8 0 0 1-9.6 0c0-2 .8-3.4 1.8-4.6.3 1.4 1 2.2 2 2.6-.4-3 .2-5.6 1-7.8z"/>' +
    '<path class="s" d="M12 14.4c1.2 1 1.8 2 1.8 3a1.8 1.8 0 0 1-3.6 0c0-1 .6-2 1.8-3z"/>',
  'el-water':
    '<path class="f" d="M12 3.2c3.6 4.2 6 7.2 6 10.4a6 6 0 0 1-12 0c0-3.2 2.4-6.2 6-10.4z"/><path d="M12 3.2c3.6 4.2 6 7.2 6 10.4a6 6 0 0 1-12 0c0-3.2 2.4-6.2 6-10.4z"/>' +
    '<path class="g" d="M8.6 13.8c1.1-.9 2.2-.9 3.4 0s2.3.9 3.4 0"/>',
  'el-earth':
    '<path class="f" d="M4.4 18.6c0-4.6 3.2-7.8 7.6-7.8s7.6 3.2 7.6 7.8z"/><path d="M4.4 18.6c0-4.6 3.2-7.8 7.6-7.8s7.6 3.2 7.6 7.8z"/>' +
    '<path d="M8.2 18.6c.4-2.6 1.8-4.4 3.8-5.2M12 9.4V6.4"/><path class="g" d="M12 6.4c-1.6-2.2-3.4-2.6-5-2 .4 2.2 2.2 3.2 5 3.2M12 6.4c1.6-2.2 3.4-2.6 5-2-.4 2.2-2.2 3.2-5 3.2"/>',
  'el-air':
    '<path class="x" d="M3.6 9.2h9.2a2.6 2.6 0 1 0-2.6-2.6"/><path class="x" d="M3.6 13.2h13.6a2.8 2.8 0 1 1-2.8 2.8"/><path class="b" d="M6 17.4h5.6a2.2 2.2 0 1 1-2.2 2.2"/><circle class="s" cx="19.4" cy="7.4" r="1.6"/>',
  'el-ice':
    '<path class="x" d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path class="b" d="M9.6 4.8 12 7.2l2.4-2.4M9.6 19.2 12 16.8l2.4 2.4"/><circle class="s" cx="12" cy="12" r="2"/>',
  'el-electric':
    '<path class="f" d="M13.6 2.8 5.8 13.6h5.2l-1.4 7.6 8-11.2h-5.4z"/><path d="M13.6 2.8 5.8 13.6h5.2l-1.4 7.6 8-11.2h-5.4z"/><circle class="s" cx="17.8" cy="4.4" r="1.4"/>',
  'el-light':
    '<circle class="a" cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="8.2"/><circle class="s" cx="12" cy="12" r="4.2"/>' +
    '<path class="b" d="M12 1.6v1.6M12 20.8v1.6M1.6 12h1.6M20.8 12h1.6M4.6 4.6l1.2 1.2M18.2 18.2l1.2 1.2M19.4 4.6l-1.2 1.2M5.8 18.2l-1.2 1.2"/>',
  'el-shadow':
    '<path class="f" d="M19 15.2A8.2 8.2 0 0 1 8.8 5 8.2 8.2 0 1 0 19 15.2z"/><path d="M19 15.2A8.2 8.2 0 0 1 8.8 5 8.2 8.2 0 1 0 19 15.2z"/>' +
    '<path class="s" d="M16.6 5.4l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z"/>',
  'el-crystal':
    '<path class="f" d="M12 2.8 18.6 8l-2.2 10.4L12 21.2l-4.4-2.8L5.4 8z"/><path d="M12 2.8 18.6 8l-2.2 10.4L12 21.2l-4.4-2.8L5.4 8z"/>' +
    '<path d="M5.4 8h13.2M12 2.8 9.4 8l2.6 13.2L14.6 8"/><circle class="s" cx="12" cy="12.4" r="1.6"/>',
  'el-cosmic':
    '<path class="x" d="M12 12.6a2.6 2.6 0 1 1 2.6-2.6c0 3.2-2.8 5.4-6 5.4a5.6 5.6 0 0 1-5.4-5.6c0-4 3.4-6.8 7.6-6.8a9 9 0 0 1 8.8 9c0 4.6-3.6 8.2-8.6 8.2"/>' +
    '<path class="s" d="M17.6 3.6l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/><circle class="s" cx="5.6" cy="16.8" r="1.1"/>',
  'el-magic':
    '<path class="f" d="M14 3.6l1.7 4.7 4.7 1.7-4.7 1.7L14 16.4l-1.7-4.7-4.7-1.7 4.7-1.7z"/><path d="M14 3.6l1.7 4.7 4.7 1.7-4.7 1.7L14 16.4l-1.7-4.7-4.7-1.7 4.7-1.7z"/>' +
    '<path class="g" d="M9 15.4 4.4 20M17.4 18.6l2 2"/><circle class="s" cx="5" cy="6.4" r="1.6"/>',

  // ---------------------------------------------------------------- foods
  'food-sunberry':
    '<circle class="f" cx="12" cy="14.2" r="6.4"/><circle cx="12" cy="14.2" r="6.4"/>' +
    '<path d="M12 7.8C10 5 7.6 4.4 5.6 5c.6 2.4 2.8 3.8 6.4 3.6M12 7.8c2-2.8 4.4-3.4 6.4-2.8-.6 2.4-2.8 3.8-6.4 2.8"/>' +
    '<path class="g" d="M9.2 12.2a2.2 2.2 0 0 1 1.8-1.6"/><circle class="k" cx="9.8" cy="15.4" r=".7"/><circle class="k" cx="13" cy="16.6" r=".7"/><circle class="k" cx="14.8" cy="13.4" r=".7"/>',
  'food-glowcorn':
    '<path class="f" d="M12 3.4c3 0 4.6 3.4 4.6 8.2 0 4.4-1.8 8-4.6 8s-4.6-3.6-4.6-8c0-4.8 1.6-8.2 4.6-8.2z"/>' +
    '<path d="M12 3.4c3 0 4.6 3.4 4.6 8.2 0 4.4-1.8 8-4.6 8s-4.6-3.6-4.6-8c0-4.8 1.6-8.2 4.6-8.2z"/>' +
    '<path d="M8.4 6.6c-2.4 1.6-3.4 5-2.6 8.4 1.6-.4 2.8-1.6 3.6-3.4M15.6 6.6c2.4 1.6 3.4 5 2.6 8.4-1.6-.4-2.8-1.6-3.6-3.4"/>' +
    '<path class="g" d="M10.2 8h3.6M9.6 11h4.8M9.8 14h4.4M10.6 17h2.8"/><circle class="s" cx="19.4" cy="4.6" r="1.4"/>',
  'food-emberroot':
    '<path class="f" d="M12 3.6c.6 2.4 2.6 3.2 2.6 5.4 0 1.4-1.2 2.4-2.6 2.4s-2.6-1-2.6-2.4c0-2.2 2-3 2.6-5.4z"/>' +
    '<path d="M12 3.6c.6 2.4 2.6 3.2 2.6 5.4 0 1.4-1.2 2.4-2.6 2.4s-2.6-1-2.6-2.4c0-2.2 2-3 2.6-5.4z"/>' +
    '<path d="M12 11.4c2.2 0 3.4 1.6 3.4 3.8 0 2.8-1.4 5.4-3.4 5.4s-3.4-2.6-3.4-5.4c0-2.2 1.2-3.8 3.4-3.8z"/><path class="g" d="M9.8 14.6h4.4M10.6 17.2h2.8"/>',
  'food-moonmelon':
    '<circle class="f" cx="12" cy="12.4" r="7.4"/><circle cx="12" cy="12.4" r="7.4"/><path d="M4.6 12.4h14.8M6.6 8.4c1.4-2 3.4-3 5.4-3s4 1 5.4 3M7.2 16.6c1.4 1.8 3 2.6 4.8 2.6s3.4-.8 4.8-2.6"/>' +
    '<path class="g" d="M9.6 10.2a3.6 3.6 0 0 0-1 3.4"/><circle class="s" cx="12" cy="17" r="1.1"/>',
  'food-crystalpear':
    '<path class="f" d="M12 3.6c1.6 0 2.4 1.8 2.4 3.6 0 1.6 3 3.2 3 7a5.4 5.4 0 0 1-10.8 0c0-3.8 3-5.4 3-7 0-1.8.8-3.6 2.4-3.6z"/>' +
    '<path d="M12 3.6c1.6 0 2.4 1.8 2.4 3.6 0 1.6 3 3.2 3 7a5.4 5.4 0 0 1-10.8 0c0-3.8 3-5.4 3-7 0-1.8.8-3.6 2.4-3.6z"/>' +
    '<path d="M8.8 10.6 12 12.4l3.2-1.8M12 12.4v7.4M8.6 14.8h6.8"/><circle class="s" cx="12" cy="16.6" r="1.4"/>',
  'food-berrytart':
    '<path class="f" d="M4 11.4h16l-1.6 6.6a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6z"/><path d="M4 11.4h16l-1.6 6.6a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6z"/>' +
    '<path d="M4.8 11.4c.8-3 3.6-4.6 7.2-4.6s6.4 1.6 7.2 4.6"/><circle class="s" cx="9" cy="7.8" r="1.5"/><circle cx="12.4" cy="6.8" r="1.7"/><circle class="s" cx="15.6" cy="8" r="1.5"/><path class="g" d="M7.6 14.6h8.8"/>',
  'food-glowloaf':
    '<path class="f" d="M4 13.4c0-3.6 3.4-6.2 8-6.2s8 2.6 8 6.2v3.2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>' +
    '<path d="M4 13.4c0-3.6 3.4-6.2 8-6.2s8 2.6 8 6.2v3.2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>' +
    '<path class="g" d="M8.6 10.6 9.8 12M12 9.8l1.2 1.8M15.4 10.6 16.6 12M12 3.2v2M6.6 4.4l1 1.8M17.4 4.4l-1 1.8"/><path d="M4.6 15.8h14.8"/>',
  'food-melodybisque':
    '<path class="f" d="M4 12.4h16c0 4.4-3.4 7.4-8 7.4s-8-3-8-7.4z"/><path d="M4 12.4h16c0 4.4-3.4 7.4-8 7.4s-8-3-8-7.4z"/>' +
    '<path d="M8.6 20.6h6.8"/><path class="g" d="M9.4 9.6c-1.2-1.4-.4-3 1-3.2 1.4-.2 2.2 1 1.6 2.2M14.6 9.6c1.2-1.2 1-2.6-.2-3.2"/>',
  'food-starfeast':
    '<path class="f" d="M4.4 16.4a7.6 7.6 0 0 1 15.2 0z"/><path d="M4.4 16.4a7.6 7.6 0 0 1 15.2 0z"/><path d="M3.4 16.4h17.2M4.4 19.8h15.2"/>' +
    '<circle class="s" cx="12" cy="7.4" r="1.7"/><path class="g" d="M7 12.8c1.4-1.8 3.2-2.8 5-2.8s3.6 1 5 2.8"/>',
  'food-honeydrop':
    '<path class="f" d="M12 4.2c3 3.6 5 6.2 5 8.8a5 5 0 0 1-10 0c0-2.6 2-5.2 5-8.8z"/><path d="M12 4.2c3 3.6 5 6.2 5 8.8a5 5 0 0 1-10 0c0-2.6 2-5.2 5-8.8z"/>' +
    '<path class="g" d="M9.6 13.2c1.6-1.4 3.2-1.4 4.8 0M10.4 16c1.1-.9 2.1-.9 3.2 0"/>',
  'food-prismmacaron':
    '<path class="f" d="M5 10.4c0-2.8 3-4.6 7-4.6s7 1.8 7 4.6z"/><path d="M5 10.4c0-2.8 3-4.6 7-4.6s7 1.8 7 4.6z"/>' +
    '<path class="c" d="M5 13.6c0 2.8 3 4.6 7 4.6s7-1.8 7-4.6z"/><path d="M5 13.6c0 2.8 3 4.6 7 4.6s7-1.8 7-4.6z"/><path class="g" d="M5.6 12h12.8M9.6 8.2l1.4 1.2M13 8l1.4 1.4"/>',

  // ---------------------------------------------------------------- instruments and voices
  mic:
    '<rect class="f" x="9" y="2.8" width="6" height="10.4" rx="3"/><rect x="9" y="2.8" width="6" height="10.4" rx="3"/>' +
    '<path d="M5.6 11a6.4 6.4 0 0 0 12.8 0M12 17.4v3.4M8.6 20.8h6.8"/><path class="g" d="M9.4 7.4h5.2"/>',
  choir:
    '<circle class="s" cx="8" cy="7.4" r="2.6"/><circle class="f" cx="16" cy="7.4" r="2.6"/><circle cx="16" cy="7.4" r="2.6"/>' +
    '<path d="M3.4 18.6a4.6 4.6 0 0 1 9.2 0M11.6 18.6a4.6 4.6 0 0 1 9.2 0"/>',
  harmony:
    '<circle class="s" cx="7.6" cy="16.6" r="2.3"/><circle class="f" cx="15.6" cy="14.6" r="2.3"/><circle cx="15.6" cy="14.6" r="2.3"/>' +
    '<path d="M9.9 16.6V6.4l8-2v10.2"/><path class="g" d="M9.9 9.4l8-2"/>',
  beatbox:
    '<rect class="f" x="8.6" y="4" width="6.8" height="8.4" rx="3.4"/><rect x="8.6" y="4" width="6.8" height="8.4" rx="3.4"/><path d="M12 12.4v3M8.6 19.8h6.8"/>' +
    '<path class="g" d="M4 5.4v3M2.4 6.2v1.4M20 5.4v3M21.6 6.2v1.4"/>',
  whistle:
    '<path class="f" d="M3.4 9.4h11.2a4.4 4.4 0 0 1 0 8.8H8.6a5.2 5.2 0 0 1-5.2-5.2z"/><path d="M3.4 9.4h11.2a4.4 4.4 0 0 1 0 8.8H8.6a5.2 5.2 0 0 1-5.2-5.2z"/>' +
    '<circle class="s" cx="16" cy="11.6" r="1.8"/><path class="g" d="M15.4 3.6c1.4 1 1.4 2.6 0 3.6M18.8 2.6c2.2 1.6 2.2 4 0 5.6"/>',
  bassvoice:
    '<path class="x" d="M4 18.6V11a8 8 0 0 1 16 0v7.6"/><path class="b" d="M7.4 18.6v-6.2a4.6 4.6 0 0 1 9.2 0v6.2"/><path class="s" d="M9.6 13.6h4.8v3.4H9.6z"/>',
  shaker:
    '<path class="f" d="M7.6 9.4h8.8l1.6 9.6a1.6 1.6 0 0 1-1.6 1.8H7.6A1.6 1.6 0 0 1 6 19z"/><path d="M7.6 9.4h8.8l1.6 9.6a1.6 1.6 0 0 1-1.6 1.8H7.6A1.6 1.6 0 0 1 6 19z"/>' +
    '<path d="M8.8 9.4c0-3 1.4-5 3.2-5s3.2 2 3.2 5"/><path class="g" d="M9.6 13.4h4.8M10.4 16.6h3.2"/><circle class="s" cx="18.6" cy="6.4" r="1.3"/>',
  woodblock:
    '<rect class="f" x="3.8" y="9.4" width="12.4" height="8.4" rx="2.6"/><rect x="3.8" y="9.4" width="12.4" height="8.4" rx="2.6"/><path d="M7.6 9.4V7.8M12.4 9.4V7.8"/>' +
    '<path d="M16.2 6.8l3.6-2.4M16.6 10.4l4 .4"/><circle class="s" cx="10" cy="13.6" r="1.8"/>',
  marimba:
    '<path class="a" d="M3.8 9.4h16.4l1 6.8H2.8z"/><path d="M7.4 9.4v4.6M12 9.4v5.6M16.6 9.4v4.6"/><path d="M4.6 19.6h14.8"/>' +
    '<circle class="s" cx="9.7" cy="16.4" r="1.7"/><circle class="s" cx="14.3" cy="16.4" r="1.7"/>',
  tom:
    '<ellipse class="f" cx="12" cy="8" rx="7.4" ry="3"/><ellipse cx="12" cy="8" rx="7.4" ry="3"/><path d="M4.6 8v7.4c0 1.7 3.3 3 7.4 3s7.4-1.3 7.4-3V8"/>' +
    '<path class="g" d="M7.6 10.6v6.6M12 11v7M16.4 10.6v6.6"/>',
  drumkit:
    '<ellipse class="f" cx="12" cy="13" rx="6.4" ry="5.8"/><ellipse cx="12" cy="13" rx="6.4" ry="5.8"/><ellipse cx="12" cy="13" rx="2.4" ry="2.1"/>' +
    '<path d="M5.4 6.4 9.6 10M18.6 6.4 14.4 10"/><circle class="s" cx="4.6" cy="5.6" r="1.4"/><circle class="s" cx="19.4" cy="5.6" r="1.4"/>',
  handdrum:
    '<path class="f" d="M4.6 12.4c0-3.4 3.3-5.8 7.4-5.8s7.4 2.4 7.4 5.8v3.8c0 2.2-3.3 3.8-7.4 3.8s-7.4-1.6-7.4-3.8z"/>' +
    '<path d="M4.6 12.4c0-3.4 3.3-5.8 7.4-5.8s7.4 2.4 7.4 5.8v3.8c0 2.2-3.3 3.8-7.4 3.8s-7.4-1.6-7.4-3.8z"/><ellipse cx="12" cy="12.4" rx="7.4" ry="3"/>' +
    '<path class="g" d="M8.4 13.4l7.2 2.8M15.6 13.4l-7.2 2.8"/>',
  pluck:
    '<path class="f" d="M8.6 18.8a3.4 3.4 0 1 1 0-6.8c1.6 0 2.4.8 3.2.8H19"/><path d="M8.6 18.8a3.4 3.4 0 1 1 0-6.8c1.6 0 2.4.8 3.2.8H19"/>' +
    '<path d="M19 12V4.6M15.2 12V6.4"/><circle class="s" cx="12" cy="15.4" r="1.5"/>',
  harp:
    '<path class="x" d="M5.6 20.4V4h3.2c6 0 9.4 3.8 9.4 9.8v6.6"/><path class="x" d="M5.6 4c2.6.6 4.2 2.2 4.6 4.6"/><path class="g" d="M8.8 20.4V10M12.4 20.4V10.8M16 20.4V12"/>',
  cello:
    '<path class="f" d="M9.2 20.4c-2.8 0-4.8-2-4.8-4.6 0-1.8.8-3 1.6-3.8-.8-.8-1.4-2-1.4-3.2C4.6 6 6.8 4 9.6 4c.6 0 1.2.2 1.8.4"/>' +
    '<path d="M9.2 20.4c-2.8 0-4.8-2-4.8-4.6 0-1.8.8-3 1.6-3.8-.8-.8-1.4-2-1.4-3.2C4.6 6 6.8 4 9.6 4c.6 0 1.2.2 1.8.4"/><path d="M12.6 3.8 11.4 9M19 5.6 9.6 17.6"/>' +
    '<circle class="s" cx="8.4" cy="12.4" r="1.2"/>',
  horn:
    '<path class="f" d="M4.4 10.4c2.6 0 4.4 2 4.4 4.4 0 2 1.6 3.6 3.4 3.6s3.4-1.6 3.4-4.2c0-3.4 1.8-5.4 4-5.4"/><path d="M4.4 10.4c2.6 0 4.4 2 4.4 4.4 0 2 1.6 3.6 3.4 3.6s3.4-1.6 3.4-4.2c0-3.4 1.8-5.4 4-5.4"/>' +
    '<path d="M4.4 10.4V8.6h3.4"/><ellipse class="s" cx="19.6" cy="8.8" rx="1.6" ry="2.6"/>',
  trumpet:
    '<path class="f" d="M3.6 10h11.6l4.4-3.8v11.6L15.2 14H3.6z"/><path d="M3.6 10h11.6l4.4-3.8v11.6L15.2 14H3.6z"/>' +
    '<path d="M5.6 10V7.2h3.2V10"/><circle class="s" cx="8.4" cy="12" r="1.6"/>',
  flute:
    '<path class="x" d="M4.6 18.8 19 4.4"/><path class="g" d="M6.8 16.6l2 2M10 13.4l2 2M13.2 10.2l2 2"/><circle class="s" cx="17.4" cy="16.6" r="1.6"/>',
  reed:
    '<path class="x" d="M17.4 3.4 15 6.4v7.2a5.4 5.4 0 0 1-10.8 0V9"/><path class="g" d="M16 3.4h3M14 6.2h3.6"/><circle class="s" cx="16.4" cy="18.8" r="1.6"/><path class="g" d="M6.6 18.6h4.6"/>',
  synthlead:
    '<rect class="f" x="3.4" y="7.4" width="17.2" height="10" rx="2.2"/><rect x="3.4" y="7.4" width="17.2" height="10" rx="2.2"/>' +
    '<path class="g" d="M6.6 11.6h3M11 11.6h3M15.4 11.6h2.4"/><circle class="s" cx="8" cy="14.6" r="1.1"/><circle class="s" cx="12.4" cy="14.6" r="1.1"/><circle class="s" cx="16.6" cy="14.6" r="1.1"/>',
  synthpad:
    '<path class="x" d="M5.4 9.4c1.6-2.6 4-3.8 6.6-3.8s5 1.2 6.6 3.8M4.4 14c2-3.2 4.8-4.8 7.6-4.8s5.6 1.6 7.6 4.8"/><path class="g" d="M7 19c1.6-2 3.2-3 5-3s3.4 1 5 3"/>',
  arp:
    '<path class="x" d="M3.6 15.4h2.6l2.2-7 2.8 10 2.8-8.4 2 5.4h4.4"/><circle class="s" cx="17.6" cy="10.4" r="1.5"/>',
  blip:
    '<rect class="a" x="4.4" y="8.4" width="8.8" height="8.4" rx="2"/><path class="g" d="M13.2 10.4h4.4a2.6 2.6 0 0 1 0 5.2h-4.4"/><circle class="s" cx="8" cy="12.6" r="1.4"/><path class="g" d="M17.6 15.6l2 2M19.6 15.6l-2 2"/>',
  bell:
    '<path class="f" d="M12 2.6a6 6 0 0 0-6 6c0 5-2 6.4-2 6.4h16s-2-1.4-2-6.4a6 6 0 0 0-6-6z"/><path d="M12 2.6a6 6 0 0 0-6 6c0 5-2 6.4-2 6.4h16s-2-1.4-2-6.4a6 6 0 0 0-6-6z"/>' +
    '<path d="M10 18.8a2 2 0 0 0 4 0"/><circle class="s" cx="12" cy="2.8" r="1.5"/>',
  noise:
    '<rect class="a" x="3.4" y="5.4" width="17.2" height="13.2" rx="2.2"/><path class="g" d="M6 9.4h3.4l1.2-2.4 2 7 1.6-4.6 1.2 2.2H18" /><circle class="s" cx="17.6" cy="15" r="1.3"/>',
  bubble:
    '<circle class="f" cx="9" cy="14.6" r="4.4"/><circle cx="9" cy="14.6" r="4.4"/><circle class="f" cx="16.4" cy="8.4" r="2.6"/><circle cx="16.4" cy="8.4" r="2.6"/>' +
    '<circle class="s" cx="18.6" cy="14.4" r="1.6"/><path class="g" d="M7.2 13.4a2.2 2.2 0 0 1 1.6-1.8"/>',
  theremin:
    '<circle class="a" cx="9" cy="12" r="4.6"/><path class="x" d="M9 3.4v2.4M9 18.2v2.4M2.4 12H5M13 12h2.6"/><path class="g" d="M17 5.6c2.2 2 2.2 10.8 0 12.8M20 8.4c1.2 1.4 1.2 5.8 0 7.2"/><circle class="s" cx="9" cy="12" r="1.5"/>',
  halo:
    '<ellipse class="x" cx="12" cy="6.4" rx="6.4" ry="2.2"/><path class="x" d="M12 8.6v10.8"/><path class="g" d="M5.6 6.4c1.8-2.2 11-2.2 12.8 0"/><circle class="s" cx="12" cy="14" r="2"/>',
  gong:
    '<circle class="f" cx="12" cy="11.4" r="7"/><circle cx="12" cy="11.4" r="7"/><circle cx="12" cy="11.4" r="2.6"/>' +
    '<path d="M12 4.4V2.4M4 20.4h16M8 18.4v2M16 18.4v2"/><circle class="s" cx="12" cy="11.4" r="1.2"/>',
  chime:
    '<path class="x" d="M5.4 4.6h13.2"/><path class="b" d="M8 7.4v7.2M12 7.4v9.6M16 7.4v5.6"/><circle class="s" cx="8" cy="15.6" r="1.3"/><circle class="s" cx="12" cy="18" r="1.3"/><circle class="s" cx="16" cy="14" r="1.3"/>',
  drone:
    '<circle class="f" cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="3.4"/><ellipse cx="12" cy="12" rx="10" ry="3.4"/><circle class="s" cx="12" cy="12" r="1.2"/>',
  flask:
    '<path class="x" d="M9.4 3.6h5.2M10.4 3.6v5.2L5.6 17.4a2 2 0 0 0 1.8 3h9.2a2 2 0 0 0 1.8-3l-4.8-8.6V3.6"/><circle class="s" cx="10.6" cy="15.6" r="1.5"/><circle class="c" cx="14" cy="17.6" r="1"/><path class="g" d="M7.4 18.2h9.2"/>',
  home: '<path class="f" d="M3.8 20.4V11L12 4.2l8.2 6.8v9.4z"/><path d="M3.8 20.4V11L12 4.2l8.2 6.8v9.4zM9.4 20.4v-5.8h5.2v5.8"/><circle class="s" cx="12" cy="10.4" r="1.6"/>',
  crate: '<path class="f" d="M4 8h16v11.6H4z"/><path d="M4 8h16v11.6H4zM4 12.4h16M12 8v11.6"/><path class="g" d="M8 8V5.4h8V8"/>',
  arrow: '<path class="x" d="M4.6 12h13.8M13 6.6l5.4 5.4-5.4 5.4"/>',
  dot: '<circle class="b" cx="12" cy="12" r="7.6" stroke-dasharray="2.4 3.2"/>',
  pencil: '<path class="f" d="M4.6 19.4l1-4.4L15.8 4.8l3.4 3.4L9 18.4z"/><path d="M4.6 19.4l1-4.4L15.8 4.8l3.4 3.4L9 18.4zM13.8 6.8l3.4 3.4M5.6 15l3.4 3.4"/><circle class="s" cx="17.6" cy="17.6" r="1.5"/>',
  bulb: '<path class="f" d="M12 3.4a6 6 0 0 0-3.4 11c.8.6 1.2 1.4 1.2 2.2h4.4c0-.8.4-1.6 1.2-2.2A6 6 0 0 0 12 3.4z"/><path d="M12 3.4a6 6 0 0 0-3.4 11c.8.6 1.2 1.4 1.2 2.2h4.4c0-.8.4-1.6 1.2-2.2A6 6 0 0 0 12 3.4zM10 20.4h4M10.4 17.6v2.8M13.6 17.6v2.8"/><circle class="s" cx="12" cy="11.4" r="1.6"/>',
  ticket: '<path class="f" d="M3.4 8.4h17.2v2.4a1.8 1.8 0 0 0 0 3.6v2.4H3.4v-2.4a1.8 1.8 0 0 0 0-3.6z"/><path d="M3.4 8.4h17.2v2.4a1.8 1.8 0 0 0 0 3.6v2.4H3.4v-2.4a1.8 1.8 0 0 0 0-3.6z"/><path class="g" d="M9.4 8.8v1.4M9.4 11.6v1.6M9.4 14.8v1.4"/><circle class="s" cx="15.4" cy="12.4" r="1.6"/>',
  calendar: '<rect class="f" x="4" y="5.6" width="16" height="14" rx="2.2"/><rect x="4" y="5.6" width="16" height="14" rx="2.2"/><path d="M4 10.2h16M8.4 3.4v4M15.6 3.4v4"/><circle class="s" cx="12" cy="15" r="1.7"/>',
  guitar: '<path class="f" d="M12 3.4c4.2 0 8.4 3 8.4 8.2 0 4.6-4.4 8.6-8.4 9-4-.4-8.4-4.4-8.4-9 0-5.2 4.2-8.2 8.4-8.2z"/><path d="M12 3.4c4.2 0 8.4 3 8.4 8.2 0 4.6-4.4 8.6-8.4 9-4-.4-8.4-4.4-8.4-9 0-5.2 4.2-8.2 8.4-8.2zM8.6 9.6v5.4M12 8.4v8M15.4 9.6v5.4"/><circle class="s" cx="12" cy="19" r="1.3"/>',
  eye: '<path class="f" d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.8"/><circle class="s" cx="12" cy="12" r="1.3"/>',
  up: '<path class="x" d="M12 20V4.6M6.4 10.2 12 4.6l5.6 5.6M4.6 20h14.8"/>',
  move: '<path class="x" d="M12 3.4v17.2M3.4 12h17.2M9.2 6.2 12 3.4l2.8 2.8M9.2 17.8 12 20.6l2.8-2.8M6.2 9.2 3.4 12l2.8 2.8M17.8 9.2 20.6 12l-2.8 2.8"/>',
  flag: '<path d="M6 21V4"/><circle class="s" cx="6" cy="3.2" r="1.2"/><path class="f" d="M6 4.6h12l-2.6 3.8L18 12.2H6z"/><path d="M6 4.6h12l-2.6 3.8L18 12.2H6"/>',
  grid: '<rect class="f" x="4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="4" y="4" width="6.6" height="6.6" rx="1.6"/><rect class="f" x="13.4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.6"/><rect class="c" x="4" y="13.4" width="6.6" height="6.6" rx="1.6"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.6"/><circle class="s" cx="16.7" cy="16.7" r="2.4"/>',
  medal:
    '<path class="b" d="M7.4 3.4 10 8M16.6 3.4 14 8"/><circle class="f" cx="12" cy="14.4" r="6"/><circle cx="12" cy="14.4" r="6"/><path class="s" d="M12 11.4l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',

  // ---------------------------------------------------------------- themes
  'theme-tropical':
    '<path class="x" d="M11.4 21c0-6.2.8-10.4 2.8-13.4"/><path class="x" d="M14.2 7.6c-2.6-2.8-6.4-2.8-8.6-.6 2.6 1.8 5.8 2 8.6.6zM14.2 7.6c2.6-2.8 6.4-2.8 8.6-.6-2.6 1.8-5.8 2-8.6.6zM14.2 7.6c-.4-3.4-1.8-5.2-4-6.2.2 2.8 1 4.6 4 6.2z"/>' +
    '<circle class="s" cx="15.8" cy="9.6" r="1.7"/><path class="g" d="M8 18.8h7.4M9 20.8h5.6"/>',
  'theme-orchestral':
    '<path class="x" d="M5.6 20.4V4h3.2c6 0 9.4 3.8 9.4 9.8v6.6"/><path class="g" d="M8.8 20.4V10M12.4 20.4V10.8M16 20.4V12"/><path class="x" d="M18.4 4.6 9.6 14.4"/>',
  'theme-electronic':
    '<circle class="x" cx="12" cy="12" r="8.6"/><path class="g" d="M6.4 12h1.8l1.2-4 2 8 2-10 1.8 6h2.4"/><circle class="s" cx="18.8" cy="5.2" r="1.3"/>',
  'theme-jazz':
    '<path class="x" d="M17 3.4 15 6v7.4a5.4 5.4 0 0 1-10.8 0V9"/><path class="b" d="M15.6 3.4h3M13.8 6.2h3.6"/><circle class="s" cx="16.6" cy="18.6" r="1.6"/><path class="g" d="M6.6 18.4h4.6"/>',
  'theme-rock':
    '<path class="f" d="M12 3.4c4.2 0 8.4 3 8.4 8.2 0 4.6-4.4 8.6-8.4 9-4-.4-8.4-4.4-8.4-9 0-5.2 4.2-8.2 8.4-8.2z"/>' +
    '<path d="M12 3.4c4.2 0 8.4 3 8.4 8.2 0 4.6-4.4 8.6-8.4 9-4-.4-8.4-4.4-8.4-9 0-5.2 4.2-8.2 8.4-8.2z"/><path class="s" d="M13 6.6l-4 6h3l-1 4.2 4.2-6.2h-3z"/>',
  'theme-ambient':
    '<path class="f" d="M18 14.6A7.4 7.4 0 0 1 9.4 6 7.4 7.4 0 1 0 18 14.6z"/><path d="M18 14.6A7.4 7.4 0 0 1 9.4 6 7.4 7.4 0 1 0 18 14.6z"/>' +
    '<path class="s" d="M16.4 5.4l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/><circle class="s" cx="7" cy="17.4" r="1.2"/>',
  'theme-tribal':
    '<ellipse class="f" cx="12" cy="9.6" rx="7.4" ry="3.4"/><ellipse cx="12" cy="9.6" rx="7.4" ry="3.4"/><path d="M4.6 9.6v4.8c0 1.9 3.3 3.4 7.4 3.4s7.4-1.5 7.4-3.4V9.6"/>' +
    '<path class="g" d="M9 10.8l6 2.4M15 10.8l-6 2.4"/>',
  'theme-futuristic':
    '<circle class="f" cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="4.8"/><ellipse class="b" cx="12" cy="12" rx="10.2" ry="3.2" transform="rotate(-24 12 12)"/><circle class="s" cx="10" cy="10.6" r="1.3"/>',
  'theme-classical':
    '<rect class="a" x="3.6" y="5.4" width="16.8" height="13.2" rx="2"/><path d="M8 5.4v13.2M12 5.4v13.2M16 5.4v13.2"/><rect class="k" x="6.4" y="5.4" width="2.4" height="6"/><rect class="k" x="10.4" y="5.4" width="2.4" height="6"/><rect class="k" x="14.4" y="5.4" width="2.4" height="6"/><circle class="s" cx="12" cy="15.6" r="1.3"/>',

  // ---------------------------------------------------------------- buildings
  tree:
    '<path d="M12 21v-6M9.6 21h4.8"/><path class="f" d="M12 3.4c-4.6 0-7.8 3.2-7.4 6.6.4 2.8 2.8 4.4 7.4 4.4s7-1.6 7.4-4.4C19.8 6.6 16.6 3.4 12 3.4z"/>' +
    '<path d="M12 3.4c-4.6 0-7.8 3.2-7.4 6.6.4 2.8 2.8 4.4 7.4 4.4s7-1.6 7.4-4.4C19.8 6.6 16.6 3.4 12 3.4z"/><circle class="s" cx="12" cy="9.6" r="2"/>',
  forge:
    '<path class="f" d="M4 10.4h9.6c2 0 3.6 1 4.4 2.6h-3.2l-.8 2.6H6.2L5.4 13H4z"/><path d="M4 10.4h9.6c2 0 3.6 1 4.4 2.6h-3.2l-.8 2.6H6.2L5.4 13H4z"/>' +
    '<path d="M6 20.4h12M9 20.4v-4.8M15 20.4v-4.8"/><path class="s" d="M12 2.6c.5 1.8 2.2 2.6 2.2 4.4a2.2 2.2 0 0 1-4.4 0c0-1.8 1.7-2.6 2.2-4.4z"/>',
  shell:
    '<path class="f" d="M12 20.4c-5-1.6-8-5.6-8-9.8C4 6.6 7.4 3.6 12 3.6s8 3 8 7c0 4.2-3 8.2-8 9.8z"/><path d="M12 20.4c-5-1.6-8-5.6-8-9.8C4 6.6 7.4 3.6 12 3.6s8 3 8 7c0 4.2-3 8.2-8 9.8z"/>' +
    '<path d="M12 20.4V5M7.4 18l2.4-11.4M16.6 18l-2.4-11.4M4.4 12.6 8 8.6M19.6 12.6 16 8.6"/><circle class="s" cx="12" cy="19" r="1.4"/>',
  temple:
    '<circle class="s" cx="12" cy="6" r="2.2"/><path class="f" d="M3.8 9.6 12 4.4l8.2 5.2z"/><path d="M3.8 9.6 12 4.4l8.2 5.2"/><path d="M5.4 10.4h13.2M5.4 20.4h13.2M7.6 10.4v10M12 10.4v10M16.4 10.4v10"/>',
  den:
    '<path class="f" d="M3.8 20.4V13a8.2 8.2 0 0 1 16.4 0v7.4z"/><path d="M3.8 20.4V13a8.2 8.2 0 0 1 16.4 0v7.4z"/><path d="M12 20.4v-6.2a3 3 0 0 0-3-3"/>' +
    '<path class="s" d="M15.8 8.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>',
  aerie:
    '<path class="f" d="M2.8 20.4 9.6 7.6l3 5.2 1.8-2.8 6.8 10.4z"/><path d="M2.8 20.4 9.6 7.6l3 5.2 1.8-2.8 6.8 10.4z"/><path class="g" d="M13.6 8.6c1.2-1 2.4-1 3.6 0M15.8 5.4c1.2-1 2.4-1 3.6 0"/>',
  nest:
    '<path class="f" d="M3.6 14h16.8c0 4.4-3.6 7-8.4 7s-8.4-2.6-8.4-7z"/><path d="M3.6 14h16.8c0 4.4-3.6 7-8.4 7s-8.4-2.6-8.4-7z"/><path d="M5.8 17c2 .8 4 .8 6.2 0s4.2-.8 6.2 0"/>' +
    '<ellipse class="s" cx="8.8" cy="11.8" rx="1.9" ry="2.3"/><ellipse cx="12" cy="10.6" rx="2" ry="2.5"/><ellipse class="s" cx="15.2" cy="11.8" rx="1.9" ry="2.3"/>',
  chamber:
    '<path class="f" d="M4.4 19.6 7 8.4 12 4.6l5 3.8 2.6 11.2z"/><path d="M4.4 19.6 7 8.4 12 4.6l5 3.8 2.6 11.2z"/><path d="M4.4 19.6h15.2M9.6 8.8 12 19.6l2.4-10.8M7 8.4l5 1.6 5-1.6"/><circle class="s" cx="12" cy="11.4" r="1.5"/>',
  orb:
    '<circle class="f" cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="5.4"/><ellipse cx="12" cy="12" rx="10.2" ry="3.4" transform="rotate(28 12 12)"/><circle class="s" cx="12" cy="12" r="1.8"/>',
  portal:
    '<path class="x" d="M5 20.4V12a7 7 0 0 1 14 0v8.4"/><path class="g" d="M12 17.2a2.6 2.6 0 1 1 2.6-2.6c0 2.2-2 3.6-4 2.6"/><path d="M3.4 20.4h17.2"/><circle class="s" cx="12" cy="14.4" r="1.2"/>',
  cradle:
    '<path class="f" d="M4.4 13.6h15.2c0 3.8-3 6.4-7.6 6.4s-7.6-2.6-7.6-6.4z"/><path d="M4.4 13.6h15.2c0 3.8-3 6.4-7.6 6.4s-7.6-2.6-7.6-6.4z"/><path d="M4.4 13.6c1-3.8 4-6.2 7.6-6.2s6.6 2.4 7.6 6.2M8.6 20v1.4M15.4 20v1.4"/>' +
    '<circle class="s" cx="12" cy="11.6" r="1.7"/>',
  sproutrows:
    '<path class="x" d="M12 18.6v-6M12 12.6c-2.4 0-4-1.6-4.4-4 2.8.2 4.4 1.6 4.4 4zM12 12.6c2.4 0 4-1.6 4.4-4-2.8.2-4.4 1.6-4.4 4z"/>' +
    '<path d="M4 18.6h16M6.4 21h11.2"/><circle class="s" cx="12" cy="12.6" r="1.3"/>',
  terrace:
    '<path class="f" d="M3.4 20.4v-3.4h4.4V13h4.6V9.6h4.6V6.2h3.6v14.2z"/><path d="M3.4 20.4h17.2M3.4 17h4.4v-4h4.6V9.6h4.6V6.2h3.6"/>' +
    '<path class="s" d="M7.4 15.8l.9 1.8 1.8.9-1.8.9-.9 1.8-.9-1.8-1.8-.9 1.8-.9z"/>',
  greenhouse:
    '<path class="f" d="M4.4 19.6v-6.8L12 5l7.6 7.8v6.8z"/><path d="M4.4 19.6v-6.8L12 5l7.6 7.8v6.8z"/><path d="M3.4 19.6h17.2M12 5v14.6M7.4 12v7.6M16.6 12v7.6"/><path class="g" d="M9 9.4c1.8-1.4 4.2-1.4 6 0"/>',
  fruittree:
    '<path d="M12 21v-7"/><circle class="f" cx="12" cy="9.4" r="5.8"/><circle cx="12" cy="9.4" r="5.8"/><circle class="s" cx="9.6" cy="8.4" r="1.4"/><circle class="s" cx="14" cy="10.4" r="1.4"/><circle class="s" cx="12.6" cy="6.8" r="1.2"/>',
  pot:
    '<path class="f" d="M4.6 10.4h14.8v4.8a4 4 0 0 1-4 4H8.6a4 4 0 0 1-4-4z"/><path d="M4.6 10.4h14.8v4.8a4 4 0 0 1-4 4H8.6a4 4 0 0 1-4-4z"/><path d="M3 10.4h18"/><path class="g" d="M8.6 7.6c0-1.6 1.2-2.4 1.2-3.6M12 7.6c0-1.6 1.2-2.4 1.2-3.6"/>',
  vault:
    '<rect class="f" x="4" y="4.4" width="16" height="15.2" rx="2.4"/><rect x="4" y="4.4" width="16" height="15.2" rx="2.4"/><circle cx="12" cy="12" r="4"/><circle class="s" cx="12" cy="12" r="1.6"/><path d="M12 8v1.4M12 14.6V16M8 12h1.4M14.6 12H16"/>',
  fountain:
    '<path d="M4.4 20.4h15.2M6 20.4v-4.2h12v4.2"/><path class="x" d="M12 3.4v9M8.4 7.4c0 2.8 1.4 4.4 3.6 5M15.6 7.4c0 2.8-1.4 4.4-3.6 5"/>' +
    '<path class="g" d="M6.4 13.4c1.8-1.2 3.6-1.2 5.6-.2s3.8 1 5.6-.4"/><circle class="s" cx="12" cy="3.4" r="1.4"/>',
  tower:
    '<path class="f" d="M6.4 20.4V9.4h11.2v11z"/><path d="M6.4 20.4V9.4h11.2v11z"/><path d="M4.8 9.4 12 3.4l7.2 6M3.6 20.4h16.8"/><path d="M10 20.4v-4.2a2 2 0 0 1 4 0v4.2"/><circle class="s" cx="12" cy="12.4" r="1.4"/>',
  lantern:
    '<path class="f" d="M7.4 8.2h9.2l1.6 8.4H5.8z"/><path d="M12 2.8v2.4M8 5.2h8M7.4 8.2h9.2l1.6 8.4H5.8zM9 20.4h6"/><path class="s" d="M12 10.6c1.2 1.4 1.8 2.4 1.8 3.4a1.8 1.8 0 0 1-3.6 0c0-1 .6-2 1.8-3.4z"/>',
  silo:
    '<path class="f" d="M6.4 20.4V9.6h11.2v10.8z"/><path d="M6.4 20.4V9.6h11.2v10.8z"/><path d="M5 9.6c1-3.4 3.6-5.4 7-5.4s6 2 7 5.4M3.6 20.4h16.8M6.4 13.4h11.2M6.4 16.8h11.2"/><circle class="s" cx="12" cy="11.4" r="1.2"/>',
  flower:
    '<path class="f" d="M5.4 9.2c1.8.2 3.2 1 4.2 2.4.6-2.4 1.4-3.8 2.4-4.6 1 .8 1.8 2.2 2.4 4.6 1-1.4 2.4-2.2 4.2-2.4.4 4.2-2.2 7.4-6.6 7.4s-7-3.2-6.6-7.4z"/>' +
    '<path d="M5.4 9.2c1.8.2 3.2 1 4.2 2.4.6-2.4 1.4-3.8 2.4-4.6 1 .8 1.8 2.2 2.4 4.6 1-1.4 2.4-2.2 4.2-2.4.4 4.2-2.2 7.4-6.6 7.4s-7-3.2-6.6-7.4z"/><path d="M12 16.6v4.8"/><path class="g" d="M12 19c1.6 0 2.8-.8 3.4-2.4"/>',
  arch:
    '<path class="x" d="M4.6 20.4V10a7.4 7.4 0 0 1 14.8 0v10.4"/><path class="g" d="M8.2 20.4V10.4a3.8 3.8 0 0 1 7.6 0v10M3.4 20.4h17.2"/><circle class="s" cx="12" cy="6.4" r="1.5"/>',
  totem:
    '<path d="M7.6 20.4V4.6h8.8v15.8"/><path d="M5.4 8.6h13.2M5.4 13.2h13.2M8.6 20.4h6.8"/><circle class="s" cx="10.2" cy="10.8" r="1.3"/><circle class="s" cx="13.8" cy="10.8" r="1.3"/><path d="M9.8 15.6h4.4"/>',
  stage:
    '<path class="f" d="M4.4 11.6c0-4.4 3.4-7.2 7.6-7.2s7.6 2.8 7.6 7.2z"/><path d="M4.4 11.6c0-4.4 3.4-7.2 7.6-7.2s7.6 2.8 7.6 7.2z"/><path d="M3.4 11.6h17.2M4.4 20.4h15.2M7 11.6v8.8M17 11.6v8.8M12 11.6v8.8"/><circle class="s" cx="12" cy="4.2" r="1.4"/>',
  amp:
    '<rect class="f" x="5.4" y="3.4" width="13.2" height="17.2" rx="2.2"/><rect x="5.4" y="3.4" width="13.2" height="17.2" rx="2.2"/><circle cx="12" cy="13.8" r="3.8"/><circle class="s" cx="12" cy="13.8" r="1.6"/><path class="g" d="M9.4 6.8h5.2"/>',
  organ:
    '<path class="x" d="M5 20.4V9.4h3.2v11M9.8 20.4V5h3.2v15.4M14.6 20.4V7.4h3.2v13"/><path d="M3.6 20.4h16.8"/><path class="g" d="M5 18.2h3.2M9.8 18.2h3.2M14.6 18.2h3.2"/><circle class="s" cx="11.4" cy="19.4" r="1"/>',
  beacon:
    '<path class="f" d="M8 20.4 9.2 7.4h5.6L16 20.4z"/><path d="M8 20.4 9.2 7.4h5.6L16 20.4z"/><path d="M8.6 7.4V5h6.8v2.4M9.6 11.4h4.8M9.2 15.6h5.6M3.6 20.4h16.8"/>' +
    '<path class="g" d="M6.4 4.2 3.4 3M17.6 4.2l3-1.2M6.8 6.8 3.6 7.8M17.2 6.8l3.2 1"/>',
  lotus:
    '<path class="f" d="M12 19.6c-3-1.4-4.6-4-4.6-7 0-2.2 1.4-4.2 4.6-6.2 3.2 2 4.6 4 4.6 6.2 0 3-1.6 5.6-4.6 7z"/>' +
    '<path d="M12 19.6c-3-1.4-4.6-4-4.6-7 0-2.2 1.4-4.2 4.6-6.2 3.2 2 4.6 4 4.6 6.2 0 3-1.6 5.6-4.6 7z"/><path d="M3.6 13.6c1.8 0 3.6.8 5 2.2M20.4 13.6c-1.8 0-3.6.8-5 2.2M3.4 19.6h17.2"/><circle class="s" cx="12" cy="14.6" r="1.4"/>',
};

/** Old emoji values map to the matching sun-seal glyph, so nothing falls back to an emoji. */
const EMOJI_ALIAS: Record<string, string> = {
  '🏝️': 'island', '🐾': 'creatures', '💞': 'breed', '🎚️': 'sounds', '🏗️': 'build', '📜': 'quests', '⋯': 'more',
  '🪙': 'coin', '💰': 'coin', '💎': 'gem', '🧺': 'basket', '🎵': 'note', '🎶': 'note', '🎼': 'fragment', '⭐': 'star', '🌟': 'star', '✨': 'spark', '🎉': 'spark',
  '❔': 'creatures', '🧭': 'map', '🏡': 'home', '📦': 'crate', '🚫': 'lock', '➡️': 'arrow', '⬜': 'dot', '✏️': 'pencil', '🔈': 'wave', '💡': 'bulb', '🎟️': 'ticket', '🔎': 'search', '📅': 'calendar', '🥇': 'medal', '🥈': 'medal', '🥉': 'medal', '🌴': 'theme-tropical', '🎸': 'guitar', '🔬': 'flask',
  '🔒': 'lock', '🥚': 'egg', '🎁': 'gift', '💛': 'heart', '❤️': 'heart', '🤗': 'heart',
  '🔇': 'mute', '🎧': 'wave', '📍': 'pin', '🗺️': 'map', '🌱': 'sprout', '🌿': 'el-nature',
  '🎤': 'mic', '🎙️': 'bassvoice', '👥': 'choir', '🗣️': 'beatbox', '😗': 'whistle', '🐻': 'bassvoice',
  '🪘': 'handdrum', '🥁': 'drumkit', '🎻': 'cello', '🎺': 'trumpet', '🪈': 'flute', '🎹': 'synthlead', '🎛️': 'sounds', '🔮': 'orb',
  '🌳': 'tree', '🐋': 'whale', '☀️': 'el-light', '👑': 'crown', '🔥': 'el-fire', '💧': 'el-water', '🪨': 'el-earth', '🌬️': 'el-air',
  '❄️': 'el-ice', '⚡': 'el-electric', '🌙': 'el-shadow', '🌌': 'el-cosmic', '💠': 'chamber', '🌀': 'portal',
  '🪺': 'nest', '🏛️': 'temple', '🍼': 'cradle', '🍓': 'food-sunberry', '🌽': 'food-glowcorn', '🥕': 'food-emberroot', '🍈': 'food-moonmelon', '🍐': 'food-crystalpear',
  '🥧': 'food-berrytart', '🍞': 'food-glowloaf', '🍲': 'pot', '🍱': 'food-starfeast', '🍬': 'food-honeydrop', '🧁': 'food-prismmacaron', '🍽️': 'basket',
  '⛲': 'fountain', '🔔': 'bell', '🏮': 'lantern', '🌾': 'silo', '🌷': 'flower', '🎐': 'chime', '🌸': 'flower', '🗿': 'totem', '🎪': 'stage', '🐚': 'shell',
  '🗼': 'beacon', '🪷': 'lotus', '🛒': 'cart', '🌍': 'globe', '⚙️': 'gear', '🎯': 'target', '🔄': 'rotate', '✅': 'check', '✕': 'close', '➕': 'plus',
  '📋': 'copy', '💾': 'bookmark', '🔗': 'link', '🗑️': 'trash', '📥': 'download', '▶': 'play', '⏸': 'pause', '🔍': 'search',
  '🧂': 'shaker', '🪵': 'woodblock', '👐': 'handdrum', '🪕': 'pluck', '📯': 'horn', '🎷': 'reed', '☁️': 'synthpad', '🎮': 'blip', '📻': 'noise', '🫧': 'bubble', '📡': 'theremin',
  '😇': 'halo', '🛎️': 'gong', '🛸': 'drone', '🍽': 'basket', '🎚': 'sounds', '🏗': 'build', '🗺': 'map', '✎': 'note',
  '🌅': 'sunrise',
};

/** Experimental theme shares the flask glyph. */
GLYPHS['theme-experimental'] = GLYPHS.flask;

/** Sun rising over the sea (welcome-back card). */
GLYPHS.sunrise =
  '<path class="s" d="M6.4 14.4a5.6 5.6 0 0 1 11.2 0z"/><path d="M2.6 14.4h18.8"/><path class="b" d="M4.6 18.4c1.6-1.2 3.2-1.2 4.8 0s3.2 1.2 4.8 0 3.2-1.2 4.8 0"/>' +
  '<path class="b" d="M12 3.4v2.4M5.6 6l1.6 1.6M18.4 6l-1.6 1.6M2.8 10.4h2M19.2 10.4h2"/>';

/** All glyph names (for tests and docs). */
export function glyphNames(): string[] {
  return Object.keys(GLYPHS);
}

/** Resolve a glyph name (or a legacy emoji) to its SVG inner markup. */
function glyphBody(name: string): string {
  return GLYPHS[name] ?? GLYPHS[EMOJI_ALIAS[name] ?? ''] ?? GLYPHS.star;
}

/** Theme palette for a glyph name (or legacy emoji). */
export function glyphPalette(name: string): IconPalette {
  return PALETTES[name] ?? PALETTES[EMOJI_ALIAS[name] ?? ''] ?? FALLBACK_PALETTE;
}

/** Inline SVG icon. `name` is a glyph name from this file (or a legacy emoji). */
export function icon(name: string, cls = ''): string {
  const [a, b, s] = glyphPalette(name);
  return `<svg class="hx${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="--i-a:${a};--i-b:${b};--i-s:${s}">${glyphBody(name)}</svg>`;
}

/** True when a glyph exists for this name (or legacy emoji). */
export function hasIcon(name: string): boolean {
  return !!GLYPHS[name] || !!EMOJI_ALIAS[name];
}
