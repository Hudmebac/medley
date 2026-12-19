import type { BuildingDef, ElementId } from '../core/types';
import { icon } from './icons';
import { BUILDINGS, BUILDING_LIST } from '../data/buildings';
import { ISLANDS, ISLAND_IDS } from '../data/islands';
import { ELEMENTS } from '../data/elements';
import { CREATURES, CATEGORY_LABELS, RARITY_RANK } from '../data/creatures';
import { FOODS, FOOD_IDS } from '../data/foods';
import { nextExpansionCells, unlockedCells } from '../core/grid';
import * as R from '../game/rules';
import {
  bar, buildingIcon, creatureOrb, elementChip, elementChips, esc, fmt, fmtTime, rarityStars, rewardChips,
} from './helpers';
import { emptyState, tabsHtml, type SheetCtx } from './panel';

// ------------------------------------------------------------------ islands

export function renderIslandsPanel(ctx: SheetCtx): string {
  const { game } = ctx;
  const active = game.state.activeIsland;
  const activeDef = ISLANDS[active];
  const isl = game.island();
  const nextExp = game.nextExpansion();
  const tilesOpen = unlockedCells(activeDef, isl.expansions).length;
  const tilesTotal = activeDef.land.gridSize * activeDef.land.gridSize;
  const landPct = Math.round(R.landCoinBonus(isl.expansions) * 100);
  const perExpPct = Math.round(R.LAND_COIN_BONUS_PER_EXPANSION * 100);
  const appeal = R.totalAppeal(isl);
  const income = R.islandIncomePerMinute(isl, game.state.creatures);
  const ownedHere = Object.keys(isl.assignments).length;
  const curStyle = game.currentStyle(isl);

  const overview = `
    <div class="card">
      <div class="row between wrap"><div><div class="card-title" style="font-family:var(--font-display);font-size:1.2em">${elementChip(activeDef.element)} ${esc(activeDef.name)}</div><div class="card-sub">${esc(activeDef.subtitle)}</div></div>
      <span class="chip">${elementChip(activeDef.element, false)} ${esc(ELEMENTS[activeDef.element].name)} island</span></div>
      <p class="card-desc">${esc(activeDef.description)}</p>
      <div class="grid-3" style="margin-top:10px">
        <div class="card" style="background:rgba(255,255,255,.05)"><div class="card-sub">COINS / MIN</div><b>${icon('coin')} ${fmt(income)}</b></div>
        <div class="card" style="background:rgba(255,255,255,.05)"><div class="card-sub">APPEAL</div><b>${icon('spark')} ${fmt(appeal)}</b><div class="card-sub">+${Math.round(R.appealCoinBonus(appeal) * 100)}% coins</div></div>
        <div class="card" style="background:rgba(255,255,255,.05)"><div class="card-sub">ON STAGE</div><b>${icon('mic')} ${ownedHere}</b><div class="card-sub">${isl.buildings.length} buildings</div></div>
      </div>
    </div>
    <div class="section-title">Musical identity <small>${esc(curStyle.name)} · ${currStyleMeta(ctx)}</small></div>
    <div class="grid-3">${activeDef.music.styles.map((st) => `<button class="card selectable ${st.id === isl.styleId ? 'selected' : ''}" data-act="set-style" data-id="${st.id}">
      <div class="card-title">${esc(st.name)}</div><div class="card-sub">${esc(st.theme)} · ${Math.max(60, activeDef.music.bpm + st.bpmDelta)} BPM</div><div class="card-desc">${esc(st.description)}</div>
    </button>`).join('')}</div>
    <div class="section-title">Land <small>${isl.expansions}/${activeDef.land.expansions.length} expansions bought</small></div>
    <div class="card">
      <div class="row between wrap" style="margin-bottom:4px"><span class="card-sub">Tiles open: <b>${tilesOpen} / ${tilesTotal}</b></span><span class="card-sub">Land bonus: <b>+${landPct}% coins</b></span></div>
      ${nextExp ? `<div class="row between wrap"><div><b>Next expansion: +${nextExp.cells} tiles and +${perExpPct}% coins</b><div class="card-sub">Cost ${icon('coin')} ${fmt(nextExp.costCoins)} · requires Conductor level ${nextExp.level}</div></div>
        <button class="btn btn-sm" data-act="expand-land" ${game.state.resources.coins >= nextExp.costCoins && game.state.playerLevel >= nextExp.level ? '' : 'disabled'}>${icon('map')} Expand land</button></div>`
        : `<div class="card-sub">This island is fully expanded. Every tile is yours!</div>`}
      <div class="card-sub" style="margin-top:6px">Tip: the glowing gold tiles around your island show the next plot. Tap them to expand.</div>
    </div>`;

  const cards = ISLAND_IDS.map((id) => {
    const def = ISLANDS[id];
    const st = game.state.islands[id];
    const chk = game.islandUnlockCheck(id);
    const p = def.palette;
    const art = `background: linear-gradient(180deg, ${p.skyTop} 0%, ${p.skyHorizon} 55%, ${p.ground} 56%, ${p.water} 100%);`;
    if (st.discovered) {
      return `<div class="card island-card ${id === active ? 'current' : ''}">
        <div class="island-art" style="${art}"><span class="big">${icon(ELEMENTS[def.element].icon)}</span></div>
        <div class="card-title">${esc(def.name)} ${id === active ? '<span class="badge ready" style="position:static">Here now</span>' : ''}</div>
        <div class="card-sub">${esc(def.subtitle)}</div>
        <div class="row wrap" style="gap:4px;margin-top:6px">${elementChips(def.secondaryElements.length ? [def.element, ...def.secondaryElements] : [def.element])}</div>
        <div class="card-desc">${esc(def.description)}</div>
        <div class="card-sub" style="margin-top:6px">${icon('note')} ${esc(def.music.theme)} · ${def.music.bpm} BPM · ${esc(def.music.scale)}</div>
        <div class="card-foot"><button class="btn btn-sm" data-act="travel" data-id="${id}" ${id === active ? 'disabled' : ''}>${id === active ? 'You are here' : `${icon('map')} Travel here`}</button>
        <span class="card-sub">${Object.keys(st.assignments).length} creatures · ${st.expansions} expansions</span></div>
      </div>`;
    }
    return `<div class="card island-card locked">
      <div class="island-art" style="${art}"><span class="big" style="opacity:.75">${chk.ok ? icon(ELEMENTS[def.element].icon) : icon('lock')}</span></div>
      <div class="card-title">${esc(def.name)}</div>
      <div class="card-sub">${esc(def.subtitle)}</div>
      <div class="reqs">${chk.reasons.map((r) => `<span class="no">• ${esc(r)}</span>`).join('') || '<span class="ok">• Ready to discover!</span>'}</div>
      <div class="card-desc">${esc(def.description)}</div>
      <div class="card-sub" style="margin-top:6px">${icon('note')} ${esc(def.music.theme)} · ${def.music.bpm} BPM</div>
      <div class="card-foot"><button class="btn btn-sm" data-act="unlock-island" data-id="${id}" ${chk.ok ? '' : 'disabled'}>${icon('map')} Unlock for ${icon('coin')} ${fmt(def.unlock.coins)}</button></div>
    </div>`;
  }).join('');

  return `${overview}<div class="section-title">Island map <small>${ISLAND_IDS.filter((i) => game.state.islands[i].discovered).length}/${ISLAND_IDS.length} discovered</small></div><div class="grid-2">${cards}</div>`;
}

function currStyleMeta(ctx: SheetCtx): string {
  return `${ctx.game.islandBpm()} BPM · ${ctx.game.activeIslandDef().music.scale}`;
}

// ------------------------------------------------------------------ build panel

const BUILD_TABS: { id: string; label: string }[] = [
  { id: 'all', label: `${icon('spark')} All` }, { id: 'homes', label: `${icon('home')} Homes` }, { id: 'breeding', label: `${icon('breed')} Breeding` },
  { id: 'food', label: `${icon('food-sunberry')} Food` }, { id: 'extras', label: `${icon('note')} Extras` },
];

const BUILD_CATEGORY_LABEL: Record<string, string> = {
  habitat: 'Home', breeding: 'Breeding', nursery: 'Nursery', food: 'Food', resource: 'Resource', decoration: 'Decoration',
  musical: 'Musical', monument: 'Monument', elemental: 'Elemental', storage: 'Storage', event: 'Event', generator: 'Generator',
};

export function renderBuildPanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const isl = game.island();
  const defIsland = ISLANDS[isl.id];
  const coins = game.state.resources.coins;
  const inTab = (d: BuildingDef, tab: string): boolean => {
    if (tab === 'homes') return d.category === 'habitat';
    if (tab === 'breeding') return d.category === 'breeding' || d.category === 'nursery';
    if (tab === 'food') return d.category === 'food';
    if (tab === 'extras') return !['habitat', 'breeding', 'nursery', 'food'].includes(d.category);
    return true;
  };
  const tabs = tabsHtml(s.buildTab, BUILD_TABS.map((t) => ({ id: t.id, label: `${t.label} ${BUILDING_LIST.filter((d) => inTab(d, t.id)).length}` })), 'build-tab');
  const q = s.buildSearch.trim().toLowerCase();
  let defs = BUILDING_LIST.filter((d) => inTab(d, s.buildTab));
  if (s.buildTab === 'all' && !q && !s.buildAffordOnly && defs.length > 30) {
    // In "All" show only things relevant now or already unlocked to keep the list friendly
    const avail = defs.filter((d) => game.buildingAvailability(d).ok || (coins >= d.costCoins * 0.5 && (d.tags?.some((t) => t.startsWith('event:')) ? game.state.event.owned.includes(d.id) : true)));
    defs = avail.length >= 8 ? avail : defs.slice(0, 16);
  }
  if (q) defs = defs.filter((d) => `${d.name} ${d.description} ${d.category} ${BUILD_CATEGORY_LABEL[d.category] ?? ''} ${d.musical?.name ?? ''}`.toLowerCase().includes(q));
  if (s.buildAffordOnly) defs = defs.filter((d) => game.buildingAvailability(d).ok && coins >= d.costCoins);
  defs = [...defs].sort((a, b) => {
    const aa = game.buildingAvailability(a);
    const bb = game.buildingAvailability(b);
    if (aa.ok !== bb.ok) return aa.ok ? -1 : 1;
    return a.costCoins - b.costCoins || a.unlockLevel - b.unlockLevel;
  });
  const tools = `<div class="build-tools">
    <span class="build-search-ico">${icon('search')}</span>
    <input class="input" id="build-search" type="search" data-input="build-search" placeholder="Search buildings by name or use…" value="${esc(s.buildSearch)}" aria-label="Search buildings" />
    <button class="chip ${s.buildAffordOnly ? 'sel' : ''}" data-act="build-afford" aria-pressed="${s.buildAffordOnly}" title="Show only buildings you can place right now">${icon('coin')} Can build now</button>
  </div>`;
  if (defs.length === 0) {
    const msg = q ? `Nothing matches “${esc(s.buildSearch)}”. Try another word or tab.` : s.buildAffordOnly ? 'Nothing here can be built right now. Turn off “Can build now” or try another tab.' : 'Try another category tab.';
    return `${tabs}${tools}${emptyState(`${icon('search')}`, 'No buildings to show', msg)}`;
  }

  const ownedCount = (defId: string) => isl.buildings.filter((b) => b.defId === defId).length;
  const cards = defs.map((d) => {
    const av = game.buildingAvailability(d);
    const afford = coins >= d.costCoins;
    const count = ownedCount(d.id);
    const tags: string[] = [];
    if (d.habitat) tags.push(`Houses ${d.habitat.capacity}+ · ${d.habitat.elements.map((e: ElementId) => icon(ELEMENTS[e].icon)).join(' ')}`);
    if (d.farm) tags.push(`Plots ${d.farm.plots} · ${d.farm.recipes.map((r) => FOODS[r].name).join(', ')}`);
    if (d.generator) tags.push(`+${d.generator.amount} ${d.generator.resource} every ${fmtTime(d.generator.intervalSeconds)} · cap ${d.generator.capacity}`);
    if (d.musical) tags.push(`Adds ${d.musical.name} to the band`);
    if (d.stage) tags.push(`Stage: band of ${d.stage.slots}`);
    if (d.appeal) tags.push(`Appeal +${d.appeal}`);
    if (d.maxLevel > 1) tags.push(`Upgrades: ${d.maxLevel} levels`);
    if (d.maxCount) tags.push(`Max ${d.maxCount} per island`);
    return `<div class="card ${av.ok ? '' : 'locked'}">
      <div class="row" style="gap:9px;align-items:flex-start">
        <div class="mini-avatar" style="background:radial-gradient(circle at 35% 30%, rgba(255,255,255,.3), rgba(255,255,255,.04) 70%), var(--night-2)">${buildingIcon(d.id)}</div>
        <div class="grow">
          <div class="row between wrap"><div class="card-title">${esc(d.name)}</div><span class="card-sub">${d.w}×${d.h}</span></div>
          <div class="card-sub">${esc(BUILD_CATEGORY_LABEL[d.category] ?? d.category)}${count ? ` · you have ${count} here` : ''}</div>
        </div>
      </div>
      <div class="card-desc">${esc(d.description)}</div>
      <div class="row wrap" style="gap:4px;margin-top:6px">${tags.map((t) => `<span class="chip">${t}</span>`).join('')}</div>
      <div class="card-foot">
        <span class="chip">${icon('coin')} ${fmt(d.costCoins)}</span>
        ${av.ok
          ? (afford
            ? `<button class="btn btn-sm" data-act="begin-place" data-id="${d.id}">${icon('pin')} Place</button>`
            : `<span class="card-sub">Need ${fmt(d.costCoins - coins)} more coins</span><button class="btn btn-sm" data-act="begin-place" data-id="${d.id}" disabled>${icon('pin')} Place</button>`)
          : `<span class="card-sub">${icon('lock')} ${esc(av.reason ?? 'Locked')}</span>`}
      </div>
    </div>`;
  }).join('');

  const nextExp = game.nextExpansion();
  const perExpPct = Math.round(R.LAND_COIN_BONUS_PER_EXPANSION * 100);
  const landPct = Math.round(R.landCoinBonus(game.island().expansions) * 100);
  const expandHtml = `<div class="card" style="margin-bottom:10px">
    <div class="row between wrap">
      <div><b>${icon('map')} Expand your island</b><div class="card-sub">${nextExp ? `Next: +${nextExp.cells} tiles and +${perExpPct}% coins for ${icon('coin')} ${fmt(nextExp.costCoins)} · requires level ${nextExp.level}` : 'Fully expanded!'} · Land bonus now +${landPct}% coins</div></div>
      ${nextExp ? `<button class="btn btn-sm" data-act="expand-land" ${coins >= nextExp.costCoins && game.state.playerLevel >= nextExp.level ? '' : 'disabled'}>Expand</button>` : ''}
    </div>
  </div>`;
  return `${tabs}${tools}${expandHtml}<div class="note-box" style="margin-bottom:10px">${icon('island')} ${esc(defIsland.name)} accepts: ${defIsland.habitats.map((h) => `<b>${esc(h)}</b>`).join(', ')} habitats. Buildings can be moved, rotated, upgraded or removed at any time from their info card.</div><div class="grid-2">${cards}</div>`;
}

// ------------------------------------------------------------------ market panel

export function renderMarketPanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const tabs = tabsHtml(s.marketTab, [
    { id: 'eggs', label: `${icon('egg')} Creature Eggs` }, { id: 'food', label: `${icon('food-sunberry')} Food` }, { id: 'stars', label: `${icon('star')} Star Stall` }, { id: 'skins', label: `${icon('spark')} Skins` },
  ], 'market-tab');
  const coins = game.state.resources.coins;
  const gems = game.state.resources.gems;
  const stars = game.state.resources.stars;

  if (s.marketTab === 'eggs') {
    const list = Object.values(CREATURES).filter((c) => c.unlock.method === 'market' && c.unlock.priceCoins).sort((a, b) => (a.unlock.priceCoins ?? 0) - (b.unlock.priceCoins ?? 0));
    const cards = list.map((c) => {
      const av = game.marketAvailable(c.id);
      const price = av.price;
      const afford = coins >= price;
      const known = !!game.state.discovered[c.id];
      return `<div class="card ${av.ok ? '' : 'locked'}">
        <div class="row" style="gap:9px;align-items:flex-start">
          ${creatureOrb(c.id, 'lg')}
          <div class="grow">
            <div class="card-title">${esc(c.name)} ${known ? '' : '<span class="badge event" style="position:static">New</span>'}</div>
            <div class="card-sub">${esc(c.title)}</div>
            <div class="row wrap" style="gap:3px;margin-top:4px">${elementChips(c.elements)}</div>
            <div class="row wrap" style="gap:4px;margin-top:4px"><span class="chip">${esc(c.species)}</span>${rarityStars(c.rarity)}<span class="chip">${esc(c.music.role)}</span></div>
          </div>
        </div>
        <div class="card-desc">${esc(c.description)}</div>
        <div class="card-foot">
          ${av.ok
            ? `<button class="btn btn-sm" data-act="buy-creature" data-id="${c.id}" ${afford ? '' : 'disabled'}>${icon('coin')} ${fmt(price)} ${afford ? '· Adopt' : '· Not enough'}</button>`
            : `<span class="card-sub">${icon('lock')} ${esc(av.reason)}</span>`}
          ${known ? `<span class="chip">${icon('check')} Discovered</span>` : ''}
        </div>
      </div>`;
    }).join('');
    return `${tabs}<div class="note-box" style="margin-bottom:10px">${icon('egg')} Egg Market: single-element creatures from islands you have discovered. Two different creatures can breed a brand-new species!</div><div class="stack">${cards}</div>`;
  }

  if (s.marketTab === 'food') {
    const crops = FOOD_IDS.filter((id) => FOODS[id].priceCoins > 0);
    const treats = FOOD_IDS.filter((id) => !!FOODS[id].priceGems);
    const meals = FOOD_IDS.filter((id) => FOODS[id].kind === 'meal');
    const row = (id: string) => {
      const f = FOODS[id];
      const owned = game.state.foods[id] ?? 0;
      return `<div class="card"><div class="food-row" style="background:transparent;box-shadow:none;padding:0">
        <span class="food-ico" style="box-shadow: inset 0 0 0 2px ${f.color}99">${icon(f.icon)}</span>
        <div class="grow"><b>${esc(f.name)}</b> <span class="card-sub">· you have ${owned}</span><div class="card-sub">+${f.xp} XP · +${f.happiness} mood · ${esc(f.kind)}${f.seconds ? ` · ${fmtTime(f.seconds)}` : ''}</div></div>
        ${f.priceCoins > 0 ? `<button class="btn btn-sm" data-act="buy-food" data-id="${id}" ${coins >= f.priceCoins ? '' : 'disabled'}>${icon('coin')} ${fmt(f.priceCoins)}</button>` : ''}
      </div>
      <div class="card-sub" style="margin-top:5px">${esc(f.description)}${f.ingredients ? ` · Needs ${f.ingredients.map((i) => `${i.count} ${FOODS[i.foodId].name}`).join(' + ')} (cook in a Kitchen)` : ''}</div>
      ${f.priceGems && owned < 3 ? `<div class="card-foot"><button class="btn btn-ghost btn-sm" data-act="buy-treat" data-id="${id}" ${gems >= f.priceGems ? '' : 'disabled'}>${icon('gem')} ${f.priceGems} · Buy treat</button></div>` : ''}
      </div>`;
    };
    return `${tabs}
      <div class="section-title">Crops <small>also grown on farms for free</small></div><div class="stack">${crops.map(row).join('')}</div>
      <div class="section-title">Treats <small>instant joy</small></div><div class="stack">${treats.map(row).join('')}</div>
      <div class="section-title">Meals <small>cooked in kitchens</small></div><div class="stack">${meals.map(row).join('')}</div>`;
  }

  if (s.marketTab === 'stars') {
    const el = ISLANDS[game.state.activeIsland].element;
    return `${tabs}
      <div class="note-box warm" style="margin-bottom:10px">${icon('star')} Stars are your achievement currency. Complete achievements in the Quests panel to earn more. You have <b>${fmt(stars)} ★</b>.</div>
      <div class="stack">
        <div class="card"><div class="row between wrap"><div><div class="card-title">${icon('sounds')} Musical Fragment</div><div class="card-sub">Used to evolve creatures into Advanced, Ascended and Legendary forms.</div></div>
        <button class="btn btn-sm" data-act="buy-star" data-id="fragment" ${stars >= 5 ? '' : 'disabled'}>${icon('star')} 5 · Trade</button></div></div>
        <div class="card"><div class="row between wrap"><div><div class="card-title">${icon(ELEMENTS[el].icon)} ${esc(ELEMENTS[el].name)} Essence ×2</div><div class="card-sub">Essence of the current island's element. Used for evolution.</div></div>
        <button class="btn btn-sm" data-act="buy-star" data-id="essence" ${stars >= 8 ? '' : 'disabled'}>${icon('star')} 8 · Trade</button></div></div>
      </div>
      <div class="section-title">How to earn stars</div>
      <div class="card card-desc">Every achievement in the Quests panel rewards stars (★). Hatch, breed, discover, evolve and explore to unlock them — nothing here needs real money.</div>`;
  }

  // Skins
  const withSkins = Object.values(CREATURES).filter((c) => c.skins && c.skins.length > 0);
  const cards = withSkins.map((c) => {
    const owned = Object.values(game.state.creatures).some((x) => x.speciesId === c.id);
    return `<div class="card ${owned ? '' : 'dim'}"><div class="row" style="gap:9px">${creatureOrb(c.id, 'lg')}<div class="grow"><div class="card-title">${esc(c.name)}</div><div class="card-sub">${owned ? 'You own this species' : 'Adopt or hatch this species to wear its looks'}</div>
      <div class="row wrap" style="gap:5px;margin-top:6px">${(c.skins ?? []).map((sk) => {
        const have = game.skinOwned(c.id, sk.id);
        return `<button class="chip ${have ? '' : ''}" data-act="buy-skin" data-id="${c.id}" data-arg="${sk.id}" ${have ? 'disabled' : ''} style="box-shadow: inset 0 0 0 1.5px ${sk.accentColor}">${have ? icon('check') : `${icon('gem')} ` + sk.priceGems} ${esc(sk.name)}</button>`;
      }).join('')}</div></div></div>
      <div class="card-sub" style="margin-top:6px">Apply an owned look in the creature's info panel.</div></div>`;
  }).join('');
  return `${tabs}<div class="note-box" style="margin-bottom:10px">${icon('spark')} Skins are purely cosmetic. Gems come from discoveries, quests, level-ups, achievements and Star Lanterns — free players can collect every one.</div>${cards ? `<div class="stack">${cards}</div>` : emptyState(`${icon('spark')}`, 'No skins yet', 'More looks are coming soon.')}`;
}
