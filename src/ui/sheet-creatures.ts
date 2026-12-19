import type { CreatureDef, OwnedCreature } from '../core/types';
import { icon } from './icons';
import { CREATURES, CREATURE_LIST, RARITY_INFO, RARITY_RANK, ROLE_LABELS } from '../data/creatures';
import { ELEMENTS } from '../data/elements';
import { FOODS } from '../data/foods';
import { CREATURE_JOBS, CREATURE_JOB_MAP, FARMHAND_COINS_PER_CROP, creatureJobId } from '../data/jobs';
import { BREED_STRUCTURES, BUILDINGS } from '../data/buildings';
import {
  BLOCK_MESSAGES, RECIPE_HINTS, breedCost, breedDuration, breedTimeMult, getBreedEligibility, hatchDuration, pendingPairMessage,
} from '../data/breeding';
import { ISLANDS } from '../data/islands';
import { effectiveVoice } from '../data/voices';
import {
  creatureAltButtonHtml, creatureHarmonySelectHtml, creatureVoiceButtonHtml, creatureVoicePickerHtml,
} from './creature-music';
import { xpForNextCreature } from '../game/rules';
import * as R from '../game/rules';
import { STAGE_NAMES } from '../core/types';
import {
  bar, barRow, buildingIcon, creatureName, creatureOrb, elementChips, esc, fmt, fmtTime, foodIcon, rarityBadge,
  rarityStars, stageName, stagePips, rewardChips,
} from './helpers';
import { tabsHtml, emptyState, type SheetCtx } from './panel';

// ------------------------------------------------------------------ creatures panel

export function renderCreaturesPanel(ctx: SheetCtx): string {
  if (ctx.s.creatureDetail && ctx.s.creatureDetail.startsWith('sp:')) {
    const sp = CREATURES[ctx.s.creatureDetail.slice(3)];
    if (sp) return renderSpeciesDetail(ctx, sp);
  }
  if (ctx.s.creatureDetail && ctx.game.state.creatures[ctx.s.creatureDetail]) {
    return renderCreatureDetail(ctx, ctx.game.state.creatures[ctx.s.creatureDetail]);
  }
  ctx.s.creatureDetail = null;
  const owned = Object.values(ctx.game.state.creatures);
  const total = CREATURE_LIST.length;
  const discovered = Object.keys(ctx.game.state.discovered).length;
  const tabs = tabsHtml(ctx.s.creaturesTab, [
    { id: 'owned', label: `My Creatures (${owned.length})` },
    { id: 'journal', label: `Discovery Journal (${discovered}/${total})` },
  ], 'creatures-tab');
  return tabs + (ctx.s.creaturesTab === 'owned' ? renderOwnedList(ctx, owned) : renderJournal(ctx));
}

function renderOwnedList(ctx: SheetCtx, owned: OwnedCreature[]): string {
  const { game, s } = ctx;
  const filters: { id: typeof s.creatureFilter; label: string }[] = [
    { id: 'all', label: 'All' }, { id: 'favorite', label: '★ Favourites' }, { id: 'away', label: 'In collection' },
  ];
  let list = [...owned];
  if (s.creatureFilter === 'favorite') list = list.filter((c) => c.favorite);
  if (s.creatureFilter === 'away') list = list.filter((c) => !game.assignmentOf(c.uid));
  list.sort((a, b) => {
    if (!!b.favorite !== !!a.favorite) return Number(!!b.favorite) - Number(!!a.favorite);
    const ra = RARITY_RANK[CREATURES[a.speciesId]?.rarity ?? 'common'];
    const rb = RARITY_RANK[CREATURES[b.speciesId]?.rarity ?? 'common'];
    if (rb !== ra) return rb - ra;
    return b.level - a.level || b.stage - a.stage;
  });
  if (owned.length === 0) {
    return emptyState(`${icon('egg')}`, 'No creatures yet', 'Breed two creatures or buy an egg from the Market to meet a new voice.');
  }
  const filterHtml = `<div class="row wrap" style="margin-bottom:10px">${filters.map((f) => `<button class="chip ${s.creatureFilter === f.id ? 'active' : ''}" data-act="creature-filter" data-id="${f.id}">${esc(f.label)}</button>`).join('')}</div>`;
  if (list.length === 0) return filterHtml + emptyState(`${icon('search')}`, 'Nothing here', 'No creatures match this filter.');
  const cards = list.map((c) => {
    const def = CREATURES[c.speciesId];
    const a = game.assignmentOf(c.uid);
    const where = a ? `${BUILDINGS[a.habitatUid] ? 'At home on ' + ISLANDS[a.islandId].name : ISLANDS[a.islandId].name}` : 'In collection';
    return `<button class="card selectable creature-card" data-act="open-creature" data-id="${c.uid}" title="Open ${esc(creatureName(c))}">
      <div class="cc-top">${creatureOrb(c.speciesId, '', '', c.skinId)}
        <div class="grow"><div class="name">${esc(creatureName(c))} ${c.favorite ? '<span style="color:var(--gold)">★</span>' : ''}</div>
        <div class="sub">${esc(def.name)} · Lv ${c.level} · ${stageName(c.stage)}${creatureJobId(c) === 'farmhand' ? ' · Farmhand' : ''}</div></div>
      </div>
      <div class="cc-top" style="gap:5px;flex-wrap:wrap">${elementChips(def.elements)} ${rarityStars(def.rarity)}</div>
      <div class="sub" style="display:flex;align-items:center;gap:5px">${a ? `${icon('home')}` : `${icon('crate')}`} ${esc(where)}</div>
      <span class="status-dot ${a ? '' : 'away'}" title="${a ? 'On stage' : 'Not on an island'}"></span>
    </button>`;
  }).join('');
  return filterHtml + `<div class="grid-2">${cards}</div>`;
}

function journalHint(def: CreatureDef): string {
  const recipe = RECIPE_HINTS[def.id];
  if (recipe) return recipe;
  if (def.unlock.method === 'event') return `Limited-time creature: available during ${def.unlock.eventId === 'aurora_solstice' ? 'Aurora Solstice Festival' : def.unlock.eventId === 'emberfall' ? 'Emberfall Revel' : def.unlock.eventId === 'bloomtide' ? 'Bloomtide Parade' : 'Suncrest Regatta'}.`;
  if (def.unlock.method === 'market') {
    const price = def.unlock.priceCoins ? ` Sold in the Market for ${fmt(def.unlock.priceCoins)} coins (found on ${ISLANDS[def.unlock.island].name}).` : '';
    return `Elements: ${def.elements.map((e) => ELEMENTS[e].name).join(' + ')}.${price}`;
  }
  return `Combine ${def.elements.map((e) => ELEMENTS[e].name).join(' + ')} in a breeding structure${def.elements.length >= 3 ? ' that can fuse three elements' : ''}. Two of the same species can also sing a Twin Song.`;
}

function renderJournal(ctx: SheetCtx): string {
  const { game } = ctx;
  const list = [...CREATURE_LIST].sort((a, b) => {
    const d = Object.keys(game.state.discovered).length;
    void d;
    const da = game.state.discovered[a.id] ? 0 : 1;
    const db = game.state.discovered[b.id] ? 0 : 1;
    if (db !== da) return db - da;
    if (RARITY_RANK[a.rarity] !== RARITY_RANK[b.rarity]) return RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity];
    return a.name.localeCompare(b.name);
  });
  const cards = list.map((def) => {
    const found = !!game.state.discovered[def.id];
    if (found) {
      return `<button class="card selectable creature-card" data-act="open-species" data-id="${def.id}">
        <div class="cc-top">${creatureOrb(def.id)}
          <div class="grow"><div class="name">${esc(def.name)}</div><div class="sub">${esc(def.title)}</div></div>
        </div>
        <div class="row wrap" style="gap:4px">${elementChips(def.elements)}</div>
        <div class="row between"><span class="sub">${esc(ROLE_LABELS[def.music.role])} · ${esc(def.species)}</span>${rarityStars(def.rarity)}</div>
      </button>`;
    }
    return `<div class="card journal-locked creature-card" title="Undiscovered">
      <div class="cc-top"><div class="creature-orb" style="background:linear-gradient(160deg,#4a4680,#2a2658)"><span>${icon('creatures')}</span></div>
        <div class="grow"><div class="name">???</div><div class="sub">${esc(RARITY_INFO[def.rarity].name)} · ${esc(ROLE_LABELS[def.music.role])}</div></div></div>
      <div class="row wrap" style="gap:4px">${elementChips(def.elements)}</div>
      <div class="sub">${rarityStars(def.rarity)} <span style="opacity:.85">${esc(journalHint(def))}</span></div>
    </div>`;
  }).join('');
  return `<div class="note-box" style="margin-bottom:10px">${icon('map')} Every creature has a musical voice. Combine elements to discover new species — some secret recipes are not in the journal at all!</div><div class="grid-2">${cards}</div>`;
}

export function renderSpeciesDetail(ctx: SheetCtx, def: CreatureDef): string {
  const owned = Object.values(ctx.game.state.creatures).filter((c) => c.speciesId === def.id);
  return `<button class="btn btn-ghost btn-sm" data-act="creatures-tab" data-id="journal">← Back to journal</button>
  <div class="card" style="margin-top:10px">
    <div class="row" style="gap:12px;align-items:flex-start">
      ${creatureOrb(def.id, 'xl')}
      <div class="grow">
        <div class="sheet-title" style="font-size:1.5em">${esc(def.name)}</div>
        <div class="muted" style="font-style:italic">${esc(def.title)}</div>
        <div class="row wrap" style="gap:5px;margin-top:6px">${elementChips(def.elements)}</div>
        <div class="row wrap" style="gap:5px;margin-top:5px">${rarityBadge(def.rarity)}${rarityStars(def.rarity)}<span class="chip">${esc(def.species)}</span></div>
      </div>
    </div>
    <p class="card-desc" style="font-size:0.95em;margin-top:10px">${esc(def.description)}</p>
    <div class="grid-2" style="margin-top:10px">
      <div class="card" style="background:rgba(255,255,255,.05)"><div class="card-sub">MUSIC</div><div class="card-title">${esc(ROLE_LABELS[def.music.role])}</div><div class="card-sub">${esc(def.category)} · voice: ${esc(def.music.voice)}</div></div>
      <div class="card" style="background:rgba(255,255,255,.05)"><div class="card-sub">PERSONALITY</div><div class="small">${esc(def.personality)}</div></div>
    </div>
    <div class="row wrap" style="gap:5px;margin-top:8px">
      <span class="card-sub">Loves:</span>${def.favoriteFoods.map((f) => `<span class="chip">${foodIcon(f)} ${esc(FOODS[f]?.name ?? f)}</span>`).join('')}
      ${def.favoriteDecoration && BUILDINGS[def.favoriteDecoration] ? `<span class="chip">${icon('home')} ${esc(BUILDINGS[def.favoriteDecoration].name)}</span>` : ''}
    </div>
    <div class="card-sub" style="margin-top:8px">You own ${owned.length} ${def.name}${owned.length === 1 ? '' : 's'}.</div>
  </div>`;
}

export function renderCreatureDetail(ctx: SheetCtx, c: OwnedCreature): string {
  const { game, s } = ctx;
  const def = CREATURES[c.speciesId];
  const now = Date.now();
  const need = xpForNextCreature(def, c.level);
  const a = game.assignmentOf(c.uid);
  const busy = game.busyCreatureUids().has(c.uid);
  const bandStage = (!a || a.islandId === game.state.activeIsland) ? game.bandStageOf(c.uid) : null;
  const jobId = creatureJobId(c);
  const job = CREATURE_JOB_MAP[jobId];
  const jobIsland = a ? ISLANDS[a.islandId] : null;
  const jobFoodFarms = a ? game.state.islands[a.islandId].buildings.filter((b) => R.isFoodFarm(BUILDINGS[b.defId])) : [];
  const nextStage = Math.min(5, c.stage + 1);
  const evo = game.evolutionInfo(c.uid);
  const isActiveIsland = a?.islandId === game.state.activeIsland;
  // habitats on the active island that suit this creature
  const habitats = game.island().buildings.filter((b) => {
    const bd = BUILDINGS[b.defId];
    return bd?.habitat && R.canLiveIn(def, bd);
  });

  const foods = Object.keys(game.state.foods).filter((f) => (game.state.foods[f] ?? 0) > 0).sort((x, y) => FOODS[y].xp - FOODS[x].xp);
  const totalFood = Object.values(game.state.foods).reduce((a, b) => a + b, 0);
  const foodPicker = s.foodPickerFor === c.uid
    ? `<div class="picker">${foods.length === 0 ? `<div class="card-sub">No food in your basket. Harvest a farm or buy food in the Market.</div>` : `<div class="picker-head">${icon('basket')} In your basket: <b>${totalFood}</b> food in total. Tap one to feed — each feed uses 1.</div>${foods.map((fid) => {
        const f = FOODS[fid];
        const fav = def.favoriteFoods.includes(fid);
        const n = game.state.foods[fid] ?? 0;
        return `<button class="food-row can" data-act="feed" data-id="${c.uid}" data-arg="${fid}">
          <span class="food-ico">${icon(f.icon)}</span>
          <span class="grow" style="text-align:left"><b>${esc(f.name)}</b> <span class="food-count">${n} left</span><br><span class="card-sub">+${fmt(f.xp * (fav ? 2 : 1) * R.stageXpMult(c.stage))} XP · +${Math.round(f.happiness * (fav ? 1.5 : 1))} mood${fav ? ` · ${icon('heart')} FAVOURITE ×2` : ''}</span></span>
          <span>${fav ? `${icon('heart')}` : `${icon('basket')}`}</span>
        </button>`;
      }).join('')}`}</div>`
    : '';

  const assignPicker = s.assignPickerFor === c.uid
    ? `<div class="picker">${habitats.length === 0
        ? `<div class="card-sub">No suitable habitat on ${esc(ISLANDS[game.state.activeIsland].name)} yet. Build one that matches ${def.elements.map((e) => ELEMENTS[e].name).join(' / ')}.</div>`
        : habitats.map((b) => {
            const bd = BUILDINGS[b.defId];
            const cap = R.habitatCapacity(bd, b.level);
            const used = Object.values(game.island().assignments).filter((x) => x.habitatUid === b.uid && Object.entries(game.island().assignments).some(([u, y]) => u === c.uid && y.habitatUid === b.uid ? false : x.habitatUid === b.uid)).length;
            const curUsed = Object.entries(game.island().assignments).filter(([u, y]) => y.habitatUid === b.uid && u !== c.uid).length;
            void used;
            const full = curUsed >= cap;
            return `<button class="food-row ${full ? 'disabled' : 'can'}" data-act="assign" data-id="${c.uid}" data-arg="${b.uid}" ${full ? 'disabled' : ''}>
              <span class="food-ico">${buildingIcon(b.defId)}</span>
              <span class="grow" style="text-align:left"><b>${esc(bd.name)}</b> (Lv ${b.level})<br><span class="card-sub">${full ? 'Full' : 'Space available'} · ${curUsed}/${cap} residents</span></span>
              <span>${full ? `${icon('lock')}` : `${icon('arrow')}`}</span>
            </button>`;
          }).join('')}</div>`
    : '';

  const skins = def.skins && def.skins.length
    ? `<div class="section-title">Looks</div><div class="row wrap">
        <button class="chip ${!c.skinId ? 'active' : ''}" data-act="apply-skin" data-id="${c.uid}" data-arg="">Original</button>
        ${def.skins.map((sk) => {
          const owned = game.skinOwned(def.id, sk.id);
          const active = c.skinId === sk.id;
          return `<button class="chip ${active ? 'active' : ''}" data-act="${owned ? 'apply-skin' : 'buy-skin'}" data-id="${owned ? c.uid : def.id}" data-arg="${sk.id}" title="${esc(sk.name)}">${icon('spark')} ${esc(sk.name)} ${owned ? '' : `· ${sk.priceGems}${icon('gem')}`}</button>`;
        }).join('')}
      </div>`
    : '';

  const evoHtml = evo
    ? `<div class="section-title">Evolution <small>Stage ${c.stage + 1} of 6 → ${STAGE_NAMES[nextStage]}</small></div>
      <div class="card stack">
        <div class="row between wrap"><b>${esc(STAGE_NAMES[nextStage])} form</b><span class="card-sub">${esc(evo.req.unlocks ?? '')}</span></div>
        ${evo.checks.map((ch) => `<div class="row between small"><span>${ch.ok ? `${icon('check')}` : `${icon('dot')}`} ${esc(ch.label)}</span><span class="muted">${esc(ch.have)} / ${esc(ch.need)}</span></div>`).join('')}
        <button class="btn btn-mint btn-block" data-act="evolve" data-id="${c.uid}" ${evo.ok ? '' : 'disabled'}>${icon('star')} Evolve to ${esc(STAGE_NAMES[nextStage])}</button>
      </div>`
    : `<div class="section-title">Evolution</div><div class="note-box warm">${icon('crown')} ${esc(def.name)} has reached its final Legendary form.</div>`;

  const favFoods = def.favoriteFoods.map((f) => `<span class="chip">${foodIcon(f)} ${esc(FOODS[f]?.name ?? f)}</span>`).join('');

  // Music controls for this character: same picker and harmony choices as the Sounds panel.
  const currentVoice = effectiveVoice(c);
  const hasOverride = !!c.voiceOverride && c.voiceOverride !== def.music.voice;
  const pickerOpen = s.voicePickerFor === c.uid;
  const channelId = `cr_${c.uid}`;
  const singing = jobId === 'singer';
  const mixable = !!a && isActiveIsland && singing;
  const soloOn = game.soloChannel === channelId;
  const volume = c.volume ?? 1;
  const voiceParams = { uid: c.uid, name: creatureName(c), def, voiceId: currentVoice, hasOverride, open: pickerOpen };
  const soundBtn = creatureVoiceButtonHtml(voiceParams);
  const altBtn = creatureAltButtonHtml({ uid: c.uid, def, voiceId: currentVoice });
  const picker = creatureVoicePickerHtml(voiceParams);
  const harmonySel = creatureHarmonySelectHtml(c.uid, def, c.harmony);

  const jobStatus = jobId === 'farmhand'
    ? !a
      ? `${icon('sprout')} Give ${esc(creatureName(c))} a home on an island to start working as a Farmhand. A Farmhand does not sing in the choir.`
      : busy
        ? `${icon('breed')} On a breeding break. ${esc(creatureName(c))} returns to the farms on ${esc(jobIsland!.name)} when the egg is laid. Not singing while a Farmhand.`
        : jobFoodFarms.length === 0
          ? `${icon('sprout')} At home on ${esc(jobIsland!.name)}, but there is no farm or kitchen there yet. Build one and ${esc(creatureName(c))} will tend it. Not singing while a Farmhand.`
          : `${icon('check')} Working on ${esc(jobIsland!.name)}: empty plots are sown, crops and meals are harvested, crops are replanted, kitchens cook meals and every harvested crop or meal earns +${FARMHAND_COINS_PER_CROP} bonus coin while the game is open. Not singing in the choir while a Farmhand.`
    : `${icon('mic')} ${esc(creatureName(c))} sings with the choir and earns coins from its habitat as usual. Switch to Farmhand for automatic crop harvests and bonus coins, but a Farmhand does not sing.`;
  const jobCard = `<div class="section-title">Job <small>${esc(job.name)} · what ${esc(creatureName(c))} does on the island</small></div>
  <div class="card stack" style="gap:8px">
    <div class="row wrap" style="gap:6px">
      ${CREATURE_JOBS.map((j) => `<button class="btn btn-sm ${jobId === j.id ? '' : 'btn-ghost'}" data-act="set-job" data-id="${c.uid}" data-arg="${j.id}" aria-pressed="${jobId === j.id}" ${jobId === j.id ? 'disabled' : ''}>${icon(j.icon)} ${esc(j.name)}</button>`).join('')}
    </div>
    <div class="card-sub"><b>${esc(job.name)}:</b> ${esc(job.description)}</div>
    <div class="card-sub">${jobStatus}</div>
  </div>`;

  return `
  <div class="row between wrap" style="gap:6px">
    <button class="btn btn-ghost btn-sm" data-act="creatures-tab" data-id="owned">← All creatures</button>
    <div class="row" style="gap:5px">
      <button class="btn btn-ghost btn-sm" data-act="favorite" data-id="${c.uid}">${c.favorite ? '★ Favourite' : '☆ Favourite'}</button>
      <button class="btn btn-ghost btn-sm" data-act="rename" data-id="${c.uid}">${icon('pencil')} Rename</button>
    </div>
  </div>
  <div class="card" style="margin-top:10px">
    <div class="row" style="gap:12px;align-items:flex-start">
      ${creatureOrb(c.speciesId, 'xl', c.skinId ? 'skinned' : '', c.skinId)}
      <div class="grow">
        <div class="sheet-title" style="font-size:1.45em">${esc(creatureName(c))}</div>
        <div class="muted" style="font-style:italic">${esc(def.title)} · ${esc(def.species)}</div>
        <div class="row wrap" style="gap:5px;margin-top:6px">${elementChips(def.elements)}</div>
        <div class="row wrap" style="gap:5px;margin-top:5px">${rarityStars(def.rarity)}<span class="chip">${esc(ROLE_LABELS[def.music.role])}</span><span class="chip">${esc(stageName(c.stage))}</span><span class="chip">${icon(job.icon)} ${esc(job.name)}</span></div>
      </div>
    </div>
    <div class="stack" style="margin-top:10px">
      <div class="bar-row"><span>Level ${c.level}${c.level >= def.maxLevel ? ' MAX' : ''}</span>${bar(c.level >= def.maxLevel ? 100 : (c.xp / need) * 100, 'gold')}<span>${c.level >= def.maxLevel ? 'MAX' : `${fmt(c.xp)}/${fmt(need)}`}</span></div>
      <div class="stages-row">${STAGE_NAMES.map((n, i) => `<span>${i === c.stage ? `<b>${n}</b>` : n}</span>${i < 5 ? '<span class="stage-arrow">›</span>' : ''}`).join('')}</div>
      <div>${stagePips(c.stage)}</div>
      ${barRow('Happiness', Math.round(c.happiness), 100, c.happiness < 30 ? 'low' : 'pink')}
      ${barRow('Fullness', Math.round(c.hunger), 100, c.hunger < 25 ? 'low' : 'gold')}
      <div class="bar-row"><span>Coins / min</span><span class="muted" style="grid-column: span 2; text-align:left">≈ ${fmt(estimatedCreatureCoins(ctx, c) * 60, 1)} coins (when happy & at home)</span></div>
    </div>
    <div class="row wrap" style="margin-top:10px;gap:6px">
      <button class="btn btn-sm" data-act="feed-open" data-id="${c.uid}">${s.foodPickerFor === c.uid ? `${icon('close')} Close food` : `${icon('basket')} Feed · ${icon('basket')} ${totalFood}`}</button>
      <button class="btn btn-ghost btn-sm" data-act="pet" data-id="${c.uid}">${icon('heart')} Pet</button>
      ${a && isActiveIsland ? `<button class="btn btn-ghost btn-sm" data-act="find-creature" data-id="${c.uid}" title="Close this panel and move the camera to this creature on the island">${icon('pin')} Find on island</button>` : ''}
    </div>
    ${foodPicker}
  </div>

  <div class="section-title">Home <small>${a ? `on ${esc(ISLANDS[a.islandId].name)}` : 'not on an island'}</small></div>
  <div class="card stack">
    ${a ? `<div class="row between wrap"><b>${icon('home')} At home</b><span class="card-sub">${esc(ISLANDS[a.islandId].name)}</span></div>` : `<div class="card-sub">${esc(creatureName(c))} is resting in your collection. Give it a home to hear its voice and earn coins.</div>`}
    ${busy ? `<div class="note-box">${icon('breed')} Breeding in progress — this creature is busy until the egg is laid.</div>` : ''}
    ${bandStage ? `<div class="note-box">${icon('note')} On stage at the ${esc(BUILDINGS[bandStage.building.defId].name)} — performing with the band.</div>` : ''}
    <div class="row wrap" style="gap:6px">
      <button class="btn ${a ? 'btn-ghost' : ''} btn-sm" data-act="assign-open" data-id="${c.uid}" ${busy ? 'disabled' : ''}>${s.assignPickerFor === c.uid ? `${icon('close')} Close list` : `${icon('home')} Choose a habitat`}</button>
      ${!a ? `<button class="btn btn-ghost btn-sm" data-act="auto-assign" data-id="${c.uid}" ${busy ? 'disabled' : ''}>${icon('spark')} Find a home</button>` : ''}
      ${a && isActiveIsland ? `<button class="btn btn-ghost btn-sm" data-act="unassign" data-id="${c.uid}" ${busy ? 'disabled' : ''}>${icon('crate')} Move to collection</button>` : ''}
    </div>
    ${assignPicker}
  </div>

  ${jobCard}

  ${evoHtml}

  <div class="section-title">Music <small>${esc(ROLE_LABELS[def.music.role])} · ${esc(def.category)}</small></div>
  <div class="card stack" style="gap:8px">
    <div class="card-sub">${icon('note')} Manage this character's sound, harmony and volume here. Tap a sound to hear it.</div>
    <div class="voice-line">
      <span class="card-sub">Sound:</span>
      ${soundBtn}
      ${altBtn}
      ${hasOverride ? `<span class="chip" style="padding:1px 7px">own sound</span>` : `<span class="card-sub">original</span>`}
      ${harmonySel}
    </div>
    ${picker}
    <div class="row wrap" style="gap:6px;align-items:center">
      <button class="btn btn-sm ${c.muted ? '' : 'btn-ghost'}" data-act="toggle-mute" data-id="${channelId}" aria-pressed="${!!c.muted}" ${singing ? '' : 'disabled'} title="${singing ? 'Mute or unmute this voice' : 'Farmhand — not in the choir'}">${!singing ? `${icon('mute')} Not singing (Farmhand)` : c.muted ? `${icon('mute')} Voice off — turn on` : `${icon('wave')} Voice on — mute`}</button>
      <button class="btn btn-sm ${soloOn ? '' : 'btn-ghost'}" data-act="toggle-solo" data-id="${channelId}" ${mixable ? '' : 'disabled'} title="${mixable ? 'Solo this voice on this island' : singing ? 'Put this creature in a habitat on this island to solo it' : 'Farmhand — change to Singer to sing'}" aria-pressed="${soloOn}">${soloOn ? `${icon('wave')} Solo on — stop` : `${icon('wave')} Solo this voice`}</button>
      <button class="btn btn-ghost btn-sm" data-act="audition" data-id="${c.uid}">${icon('wave')} Audition voice</button>
      <label class="row" style="gap:6px;align-items:center;flex:1;min-width:170px"><span class="card-sub">Vol</span><input type="range" min="0" max="1" step="0.05" value="${volume}" data-slider="channel-volume" data-id="${channelId}" aria-label="Volume for ${esc(creatureName(c))}" style="flex:1;min-width:70px" /><span style="width:34px;text-align:right;font-weight:700">${Math.round(volume * 100)}%</span></label>
    </div>
    ${singing ? '' : `<div class="note-box">${icon('mute')} <b>Farmhand — not singing.</b> ${esc(creatureName(c))} is quiet in the choir while in this job. Change the job back to Singer to hear this voice on the island.</div>`}
    ${singing && !mixable ? `<div class="card-sub">${a ? 'This creature lives on another island. Its sound, harmony and volume apply wherever it sings.' : 'Give this creature a home on this island to solo it in the mix.'}</div>` : ''}
    <div class="row wrap" style="gap:5px">${favFoods}</div>
    <div class="card-desc">${esc(def.description)}</div>
    <div class="card-sub">Every character keeps its own sound, harmony and volume. Higher stages add new musical layers. Every creature plays in time with the island.</div>
  </div>

  ${skins}

  <div class="section-title">Care</div>
  <div class="card">
    <div class="row between wrap">
      <div class="card-sub">Favourite foods give double XP. A favourite decoration on the island adds +10% coins.</div>
      <button class="btn btn-danger btn-sm" data-act="release" data-id="${c.uid}" ${busy ? 'disabled' : ''}>Release</button>
    </div>
  </div>`;
}

function estimatedCreatureCoins(ctx: SheetCtx, c: OwnedCreature): number {
  const a = ctx.game.assignmentOf(c.uid);
  if (!a) return 0;
  const isl = ctx.game.state.islands[a.islandId];
  const b = isl.buildings.find((x) => x.uid === a.habitatUid);
  if (!b) return 0;
  const hdef = BUILDINGS[b.defId];
  const def = CREATURES[c.speciesId];
  return R.creatureCoinRatePerSec(c, hdef, b.level, {
    appealBonus: R.appealCoinBonus(R.totalAppeal(isl)),
    favoriteDecoration: !!(def.favoriteDecoration && R.islandHasBuilding(isl, def.favoriteDecoration)),
    landBonus: R.landCoinBonus(isl.expansions),
  });
}

// ------------------------------------------------------------------ breeding panel

export function renderBreedPanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const now = Date.now();
  const isl = game.island();
  const structures = game.structuresOnIsland();
  const nurseries = isl.buildings.filter((b) => BUILDINGS[b.defId]?.category === 'nursery');

  if (structures.length === 0) {
    return emptyState(`${icon('breed')}`, 'No breeding structure yet', 'Build a <b>Cozy Breeding Nest</b> to pair two creatures. They must be different species, and their elements combine to make a new voice.',
      `<button class="btn" data-act="goto-build" data-id="breeding">${icon('build')} Open Build → Breeding</button>`);
  }
  // default structure: egg ready > first idle > first
  if (!s.breedStructure || !structures.some((b) => b.uid === s.breedStructure)) {
    const ready = structures.find((b) => b.breed?.completedAt && now >= (b.breed.hatchAt ?? 0));
    const idle = structures.find((b) => !b.breed);
    s.breedStructure = (ready ?? idle ?? structures[0]).uid;
  }
  const structCards = structures.map((b) => {
    const def = BUILDINGS[b.defId];
    const job = b.breed;
    let stateHtml = '';
    let badge = '';
    if (!job) {
      stateHtml = `<div class="card-sub">Ready for a new pairing.</div>`;
    } else if (!job.completedAt) {
      const total = Math.max(1, job.endsAt - job.startedAt);
      const left = Math.max(0, job.endsAt - now);
      const pct = Math.min(100, ((now - job.startedAt) / total) * 100);
      stateHtml = `<div class="card-sub">${icon('breed')} Breeding ${esc(creatureName(game.state.creatures[job.parentA] ?? {} as OwnedCreature))} × ${esc(creatureName(game.state.creatures[job.parentB] ?? {} as OwnedCreature))} · ${fmtTime(left / 1000)} left</div>${bar(pct, 'pink')}`;
    } else if (now < (job.hatchAt ?? 0)) {
      const total = Math.max(1, (job.hatchAt ?? now) - (job.endsAt));
      const left = Math.max(0, (job.hatchAt ?? 0) - now);
      const pct = Math.min(100, ((now - job.endsAt) / total) * 100);
      stateHtml = `<div class="card-sub">${icon('egg')} Egg incubating… ${fmtTime(left / 1000)} left</div>${bar(pct, 'gold')}`;
    } else {
      badge = '<span class="badge ready" style="position:static">Egg ready!</span>';
      stateHtml = `<div class="card-sub">${icon('egg')} An egg is warm and ready to hatch!</div><button class="btn btn-block" data-act="hatch-structure" data-id="${b.uid}">${icon('egg')} Hatch the egg!</button>`;
    }
    return `<div class="card ${s.breedStructure === b.uid && !job ? 'selected selectable' : ''}" ${!job ? `data-act="breed-select-structure" data-id="${b.uid}"` : ''}>
      <div class="row" style="align-items:flex-start;gap:10px">
        <div class="mini-avatar">${buildingIcon(b.defId)}</div>
        <div class="grow">
          <div class="row between wrap"><div class="card-title">${esc(def.name)} ${badge}</div><span class="card-sub">Lv ${b.level}${b.level > 1 ? ` · -${Math.round((1 - breedTimeMult(b.level)) * 100)}% time` : ''} · up to ${esc(RARITY_INFO[BREED_STRUCTURES[def.breedStructure!].maxRarity].name)}</span></div>
          <div style="margin-top:5px">${stateHtml}</div>
        </div>
      </div>
    </div>`;
  }).join('');

  const nurseryCards = nurseries.map((b) => {
    const egg = b.hatch;
    if (!egg) {
      return `<div class="card"><div class="row" style="gap:10px"><div class="mini-avatar">${icon('cradle')}</div><div class="grow"><div class="card-title">Hatchling Nursery</div><div class="card-sub">Empty cradle. Laid eggs move here automatically so your breeding structure is free sooner.</div></div></div></div>`;
    }
    const left = egg.readyAt - now;
    if (left > 0) {
      const total = Math.max(1, egg.readyAt - egg.laidAt);
      return `<div class="card"><div class="row" style="gap:10px"><div class="mini-avatar">${icon('egg')}</div><div class="grow"><div class="card-title">${egg.isNew ? 'Mystery egg' : 'Egg'} · incubating</div><div class="card-sub">${fmtTime(left / 1000)} left · keep an ear out for the pop!</div>${bar(((now - egg.laidAt) / total) * 100, 'gold')}</div></div></div>`;
    }
    return `<div class="card"><div class="row" style="gap:10px"><div class="mini-avatar">${icon('egg')}</div><div class="grow"><div class="card-title">${egg.isNew ? 'Mystery egg' : 'Egg'} is ready! <span class="badge ready" style="position:static">Tap to hatch</span></div><div class="card-sub">Something is knocking from inside…</div><button class="btn btn-block" style="margin-top:6px" data-act="hatch-nursery" data-id="${b.uid}">${icon('egg')} Hatch!</button></div></div></div>`;
  }).join('');

  // ----- composer for selected idle structure
  const sel = structures.find((b) => b.uid === s.breedStructure && !b.breed);
  let composer = '';
  if (sel) {
    const sdef = BUILDINGS[sel.defId];
    const structureId = sdef.breedStructure!;
    const A = s.breedA ? game.state.creatures[s.breedA] : null;
    const B = s.breedB ? game.state.creatures[s.breedB] : null;
    if ((s.breedA && !A) || (s.breedB && !B)) { s.breedA = null; s.breedB = null; }
    const busy = game.busyCreatureUids();
    const owned = Object.values(game.state.creatures).sort((a, b) => {
      if (!!b.favorite !== !!a.favorite) return Number(!!b.favorite) - Number(!!a.favorite);
      return RARITY_RANK[CREATURES[b.speciesId].rarity] - RARITY_RANK[CREATURES[a.speciesId].rarity] || b.level - a.level;
    });
    const slot = (c: OwnedCreature | null, label: string) => c
      ? `<div class="card selected" style="flex:1;min-width:150px"><div class="row" style="gap:8px">${creatureOrb(c.speciesId, '', '', c.skinId)}<div class="grow"><div class="card-title">${esc(creatureName(c))}</div><div class="card-sub">Slot ${label} · ${esc(CREATURES[c.speciesId].name)} · Lv ${c.level}</div><div class="row wrap" style="gap:3px;margin-top:4px">${elementChips(CREATURES[c.speciesId].elements)}</div></div></div></div>`
      : `<div class="card" style="flex:1;min-width:150px;display:grid;place-items:center;min-height:84px;border:1.5px dashed var(--line-strong);background:rgba(255,255,255,.03)"><div class="center"><div style="font-size:1.6em">${icon('plus')}</div><div class="card-sub">Pick parent ${label} below</div></div></div>`;

    let outcomeHtml = '';
    const events = game.activeEventIds();
    if (A && B) {
      // Same pair already has an egg on the way: block it and name the offspring if the player knows it.
      const pending = game.pendingPair(A.speciesId, B.speciesId);
      const el = getBreedEligibility(A.speciesId, B.speciesId, structureId, events);
      if (pending) {
        outcomeHtml = `<div class="note-box warm">${icon('egg')} ${esc(pendingPairMessage(A.speciesId, B.speciesId, pending.childId, !!game.state.discovered[pending.childId]))}</div>`;
      } else if (!el.ok) {
        outcomeHtml = `<div class="note-box warm">${icon('bulb')} ${esc(BLOCK_MESSAGES[el.reason ?? 'incompatible'])}</div>`;
      } else {
        const cost = breedCost(structureId, [CREATURES[A.speciesId].rarity, CREATURES[B.speciesId].rarity]);
        const sameSpecies = A.speciesId === B.speciesId;
        const intro = sameSpecies
          ? 'Twin Song! Two of a kind sing a new creature of their element into the lead. Other element-mates are rare surprises.'
          : 'Possible offspring (chances are shown for known species). Parent A leads the duet: swapping A and B changes the lead child and usually the outcome.';
        const rows = el.candidates.map((cand) => {
          const cdef = CREATURES[cand.childId];
          const known = !!game.state.discovered[cand.childId];
          const pct = Math.round(cand.probability * 100);
          const sourceTag = cand.source === 'recipe'
            ? ` · ${icon('spark')} secret recipe`
            : cand.source === 'fold'
              ? ' · folded chord'
              : cand.source === 'chorus'
                ? ' · twin chorus'
                : '';
          const leadBadge = cand.isLead ? ' <span class="lead-tag">Lead</span>' : '';
          const rowAttr = `class="row between"${cand.isLead ? ' data-lead="1"' : ''}`;
          const attrs = `${esc(ROLE_LABELS[cdef.music.role])} · ${esc(fmt(cdef.coinRate))} coins/min`;
          if (known) {
            return `<div ${rowAttr}><div class="row" style="gap:8px">${creatureOrb(cand.childId)}<div><b>${esc(cdef.name)}</b>${leadBadge}<div class="card-sub">${esc(cdef.title)} · ${attrs}${sourceTag}</div></div></div><div class="right"><b>${pct}%</b><br>${rarityStars(cdef.rarity)}</div></div>`;
          }
          return `<div ${rowAttr}><div class="row" style="gap:8px"><div class="creature-orb" style="background:linear-gradient(160deg,#4a4680,#2a2658)"><span>${icon('creatures')}</span></div><div><b>Mystery discovery!</b>${leadBadge}<div class="card-sub">${esc(RARITY_INFO[cdef.rarity].name)} · ${attrs} · unknown voice${sourceTag}</div><div class="row wrap" style="gap:3px;margin-top:3px">${elementChips(cdef.elements)}</div></div></div><div class="right"><b>${pct}%</b><br>${rarityStars(cdef.rarity)}</div></div>`;
        }).join('');
        const avgDur = el.candidates.reduce((sum, cand) => {
          let d = breedDuration(CREATURES[cand.childId], structureId, [A.level, B.level], sel.level);
          if (game.state.stats.totalBreeds === 0) d = Math.min(d, 10);
          return sum + cand.probability * d;
        }, 0);
        const canAfford = game.state.resources.coins >= cost;
        outcomeHtml = `<div class="picker"><div class="card-sub">${esc(intro)}</div>${rows}
          <div class="row between wrap" style="margin-top:4px"><span class="card-sub">${icon('breed')} About ${fmtTime(avgDur)} to lay the egg</span><span class="card-sub">Cost: ${icon('coin')} ${fmt(cost)} · ${esc(sdef.name)} speed ×${R_HATCH_SPEED(structureId)}</span></div>
          <button class="btn btn-block" data-act="breed-start" data-id="${sel.uid}" ${canAfford ? '' : 'disabled'}>${canAfford ? `${icon('breed')} Start breeding` : `Needs ${fmt(cost)} coins`}</button>
        </div>`;
      }
    }

    const creatureCards = owned.map((c) => {
      const cdef = CREATURES[c.speciesId];
      const isBusy = busy.has(c.uid);
      const picked = s.breedA === c.uid || s.breedB === c.uid;
      return `<button class="card selectable creature-card ${picked ? 'selected' : ''} ${isBusy ? 'dim' : ''}" data-act="breed-pick" data-id="${c.uid}" ${isBusy ? 'disabled' : ''}>
        <div class="cc-top">${creatureOrb(c.speciesId, '', '', c.skinId)}<div class="grow"><div class="name">${esc(creatureName(c))}</div><div class="sub">${esc(cdef.name)} · Lv ${c.level}${isBusy ? ` · ${icon('breed')} busy` : ''}</div></div></div>
        <div class="row wrap" style="gap:3px">${elementChips(cdef.elements)}</div>
        ${picked ? `<span class="badge">${s.breedA === c.uid ? 'Parent A' : 'Parent B'}</span>` : ''}
      </button>`;
    }).join('');

    // Rumours for hidden recipes whose parents are both discovered and child is not
    const rumours = Object.entries(RECIPE_HINTS).filter(([childId]) => !game.state.discovered[childId] && CREATURES[childId] && !RECIPES_EVENT(childId)).slice(0, 3);

    composer = `<div class="section-title">Compose a pair <small>in ${esc(sdef.name)}</small></div>
      <div class="card">
        <div class="row wrap" style="gap:8px">${slot(A, 'A')}${slot(B, 'B')}</div>
        <div class="row wrap" style="gap:6px;margin-top:8px">
          ${s.breedA || s.breedB ? `<button class="btn btn-ghost btn-sm" data-act="breed-clear">${icon('close')} Clear picks</button>` : ''}
          <span class="card-sub">${esc(sdef.description)}</span>
        </div>
        <div style="margin-top:8px">${outcomeHtml}</div>
      </div>
      <div class="section-title">Pick parents <small>any two creatures, even the same species</small></div>
      <div class="grid-2">${creatureCards || emptyState(`${icon('egg')}`, 'No creatures', 'Get a creature first!')}</div>
      ${rumours.length ? `<div class="section-title">Rumours <small>secret recipes</small></div><div class="note-box">${rumours.map(([id, hint]) => `<div style="margin-bottom:4px">${icon('orb')} <b>${esc(CREATURES[id].name)}</b>: ${esc(hint)}</div>`).join('')}</div>` : ''}`;
  } else if (structures.every((b) => !!b.breed)) {
    composer = `<div class="note-box" style="margin-top:12px">Every breeding structure is busy right now. Hatch the egg, or build another structure from the Build menu.</div>`;
  }

  return `
    <div class="section-title">Breeding structures <small>tap an idle one to compose a pair</small></div>
    <div class="stack">${structCards}</div>
    ${nurseries.length ? `<div class="section-title">Nurseries <small>eggs incubate here when a cradle is free</small></div><div class="stack">${nurseryCards}</div>` : ''}
    ${composer}`;
}

function R_HATCH_SPEED(structureId: string): string {
  const table: Record<string, string> = { nest: '1.0', chamber: '1.4', fusion: '1.8', temple: '2.3', portal: '2.8' };
  return table[structureId] ?? '1.0';
}

function RECIPES_EVENT(childId: string): boolean {
  return CREATURES[childId]?.unlock.method === 'event';
}

export function renderBreedComposerNote(def: { name: string }): string {
  void def;
  return '';
}

export { hatchDuration };
