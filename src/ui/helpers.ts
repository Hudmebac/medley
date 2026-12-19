import type { CreatureDef, ElementId, MusicRole, OwnedCreature, Rarity, Resources } from '../core/types';
import { CREATURES, RARITY_INFO, ROLE_LABELS } from '../data/creatures';
import { ELEMENTS } from '../data/elements';
import { BUILDINGS } from '../data/buildings';
import { STAGE_NAMES } from '../core/types';
import { icon } from './icons';
import { creaturePortrait, mixColor } from './characterArt';

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export function fmt(n: number, decimals = 0): string {
  const p = Math.pow(10, decimals);
  return (Math.round(n * p) / p).toLocaleString('en-US', { maximumFractionDigits: decimals });
}

export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 100_000) return `${Math.round(n / 1000)}k`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1)}k`;
  return fmt(n);
}

export function fmtTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.ceil(totalSeconds));
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m < 60) return `${m}m ${s.toString().padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${(m % 60).toString().padStart(2, '0')}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

// Sun-seal glyph names (see icons.ts).
export const ARCHETYPE_ICONS: Record<string, string> = {
  singer: 'mic', choir: 'choir', harmonic: 'harmony', beatbox: 'beatbox', whistler: 'whistle', deepbass: 'bassvoice',
  percussion: 'handdrum', drums: 'drumkit', strings: 'harp', brass: 'trumpet', woodwind: 'flute', synth: 'synthlead',
  electronic: 'sounds', experimental: 'flask', legendary: 'star', mythical: 'whale', ancient: 'rings',
  seasonal: 'gift', celestial: 'el-light', rare: 'gem', epic: 'crown',
};

export const BUILDING_ICONS: Record<string, string> = {
  'hab-grove': 'tree', 'hab-forge': 'forge', 'hab-lagoon': 'shell', 'hab-sanctum': 'temple', 'hab-umbra': 'den', 'hab-aerie': 'aerie',
  'breed-nest': 'nest', 'breed-chamber': 'chamber', 'breed-fusion': 'orb', 'breed-temple': 'temple', 'breed-portal': 'portal',
  nursery: 'cradle', 'farm-meadow': 'sproutrows', 'farm-terrace': 'terrace', 'farm-greenhouse': 'greenhouse', 'farm-orchard': 'fruittree',
  kitchen: 'pot', vault: 'vault', wellspring: 'fountain', echo: 'bell', starlamp: 'lantern', silo: 'silo',
  flowerbed: 'flower', lantern: 'lantern', windchime: 'chime', arch: 'arch', fountain: 'fountain', statue: 'totem', totem: 'totem', stage: 'stage',
  tower: 'tower', amp: 'amp', drumcircle: 'handdrum', shell: 'shell', synth: 'synthlead', organ: 'organ', spire: 'beacon', beacon: 'beacon',
  harmonyshrine: 'lotus', resonator: 'gem',
};

export function elementChip(id: ElementId, label = true): string {
  const e = ELEMENTS[id];
  if (!e) return '';
  return `<span class="el-chip" style="--el:${e.color}"><span class="el-dot">${icon(e.icon)}</span>${label ? esc(e.name) : ''}</span>`;
}

export function elementChips(ids: ElementId[]): string {
  return ids.map((e) => elementChip(e)).join('');
}

export function rarityStars(rarity: Rarity | string): string {
  const info = RARITY_INFO[rarity as Rarity] ?? RARITY_INFO.common;
  return `<span class="stars" style="color:${info.color}" title="${info.name}">${'★'.repeat(info.stars)}${'☆'.repeat(Math.max(0, 6 - info.stars))}</span>`;
}

export function rarityBadge(rarity: Rarity | string): string {
  const info = RARITY_INFO[rarity as Rarity] ?? RARITY_INFO.common;
  return `<span class="chip" style="color:${info.color}">${info.name}</span>`;
}

export function creatureOrb(speciesId: string, size: '' | 'lg' | 'xl' = '', extraClass = '', skinId?: string): string {
  const def = CREATURES[speciesId];
  if (!def) return `<div class="creature-orb ${size} ${extraClass}"><span>${icon('creatures')}</span></div>`;
  const m = def.model;
  const skin = skinId ? def.skins?.find((s) => s.id === skinId) : undefined;
  const body = skin?.bodyColor ?? m.bodyColor;
  const accent = skin?.accentColor ?? m.accentColor;
  const bg = `background: radial-gradient(circle at 34% 26%, rgba(255,255,255,.72), transparent 55%), linear-gradient(160deg, ${mixColor(body, '#fff8ec', 0.68)} 0%, ${mixColor(accent, '#efe4ff', 0.76)} 100%); box-shadow: inset 0 0 0 2px ${mixColor(accent, '#ffffff', 0.35)}cc, 0 4px 12px rgba(0,0,0,.3);`;
  return `<div class="creature-orb ${size} ${extraClass}" style="${bg}">${creaturePortrait(speciesId, skinId)}</div>`;
}

export function buildingIcon(defId: string): string {
  const def = BUILDINGS[defId];
  return icon(def ? BUILDING_ICONS[def.icon] ?? 'build' : 'build');
}

export function buildingColor(defId: string): string {
  const def = BUILDINGS[defId];
  if (!def) return '#8f7bff';
  if (def.habitat) return ELEMENTS[def.habitat.elements[0]]?.color ?? '#8f7bff';
  if (def.generator) return def.generator.resource === 'gems' ? '#ff9fd8' : def.generator.resource === 'coins' ? '#ffd166' : def.generator.resource === 'fragments' ? '#b28dff' : '#6fc7ff';
  return '#b28dff';
}

export interface RewardLike {
  coins?: number; gems?: number; stars?: number; fragments?: number;
  essence?: Partial<Record<ElementId, number>>; eventCurrency?: Record<string, number>;
  foodId?: string; foodCount?: number; xpFood?: number;
}

export function rewardChips(r: RewardLike, currencyInfo?: { name: string; icon: string }): string {
  const out: string[] = [];
  if (r.coins) out.push(`<span class="reward">${icon('coin')} ${fmt(r.coins)}</span>`);
  if (r.gems) out.push(`<span class="reward">${icon('gem')} ${fmt(r.gems)}</span>`);
  if (r.stars) out.push(`<span class="reward">${icon('star')} ${fmt(r.stars)}</span>`);
  if (r.fragments) out.push(`<span class="reward">${icon('fragment')} ${fmt(r.fragments)}</span>`);
  if (r.essence) for (const [el, n] of Object.entries(r.essence)) if (n) out.push(`<span class="reward">${icon(ELEMENTS[el as ElementId].icon)} ${n} ${ELEMENTS[el as ElementId].name}</span>`);
  if (r.eventCurrency) for (const [ev, n] of Object.entries(r.eventCurrency)) if (n) out.push(`<span class="reward">${icon(currencyInfo?.icon ?? 'gift')} ${n} ${currencyInfo?.name ?? 'Event'}</span>`);
  if (r.foodId && r.foodCount) out.push(`<span class="reward">${foodIcon(r.foodId)} ${r.foodCount} ${esc(foodName(r.foodId))}</span>`);
  return out.join('');
}

export function foodIcon(foodId: string): string {
  return icon(FOOD_ICON_MAP[foodId] ?? 'basket');
}
export function foodName(foodId: string): string {
  return FOOD_NAME_MAP[foodId] ?? foodId;
}
import { FOODS } from '../data/foods';
const FOOD_ICON_MAP: Record<string, string> = Object.fromEntries(Object.values(FOODS).map((f) => [f.id, f.icon]));
const FOOD_NAME_MAP: Record<string, string> = Object.fromEntries(Object.values(FOODS).map((f) => [f.id, f.name]));

export function bar(pct: number, cls = ''): string {
  const w = Math.max(0, Math.min(100, pct));
  return `<div class="bar ${cls}"><i style="width:${w.toFixed(1)}%"></i></div>`;
}

export function barRow(label: string, value: number, max: number, cls = ''): string {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return `<div class="bar-row"><span>${esc(label)}</span>${bar(pct, cls)}<span>${fmt(value)}/${fmt(max)}</span></div>`;
}

export function creatureName(c: OwnedCreature): string {
  return c.nickname || CREATURES[c.speciesId]?.name || 'Creature';
}

export function creatureDef(speciesId: string): CreatureDef {
  return CREATURES[speciesId];
}

export function stageName(stage: number): string {
  return STAGE_NAMES[Math.max(0, Math.min(5, stage))] ?? 'Hatchling';
}

export function roleLabel(role: MusicRole): string {
  return ROLE_LABELS[role] ?? role;
}

export function stagePips(stage: number): string {
  let html = '<div class="pips">';
  for (let i = 0; i < 6; i++) html += `<span class="pip ${i < stage ? 'on' : i === stage ? 'now' : ''}"></span>`;
  html += '</div>';
  return html;
}

export function resChip(glyph: string, value: number | string, title: string, cls = ''): string {
  return `<span class="hud-pill res ${cls}" title="${esc(title)}"><span class="ico">${glyph.startsWith('<svg') ? glyph : icon(glyph)}</span>${typeof value === 'number' ? fmtCompact(value) : esc(value)}</span>`;
}

export function rewardFromResources(r: Resources): RewardLike {
  return { coins: r.coins, gems: r.gems };
}

/** Display label for quest metric progress ("Feed creatures"). */
export function questMetricLabel(metric: string): string {
  const map: Record<string, string> = {
    hatch: 'Hatch', breed: 'Breed', discover: 'Discover species', feed: 'Feed creatures', collect_coins: 'Collect coins',
    place_building: 'Place buildings', level_creature: 'Level up creatures', evolve: 'Evolve', play_music: 'Play music bars',
    travel: 'Travel', buy_food: 'Buy food', discover_combined: 'Breech discoveries', reach_level: 'Conductor level', collect_gems: 'Collect gems',
    play_theme: 'Play styles', visit_friend: 'Visit islands', music_save: 'Save songs',
  };
  return map[metric] ?? metric;
}
