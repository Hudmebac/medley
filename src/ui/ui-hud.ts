import type { IslandId, OwnedCreature, PlacedBuilding } from '../core/types';
import type { Game } from '../game/game';
import type { UiState } from './uistate';
import { BREED_STRUCTURES, BUILDINGS } from '../data/buildings';
import { CREATURES, ROLE_LABELS } from '../data/creatures';
import { ELEMENTS } from '../data/elements';
import { FOODS, farmBadgeState, farmTimerText } from '../data/foods';
import { FARMHAND_COINS_PER_CROP, creatureJobId, jobDef, singsInChoir } from '../data/jobs';
import { ISLANDS } from '../data/islands';
import * as R from '../game/rules';
import { icon } from './icons';
import {
  bar, barRow, buildingIcon, creatureName, creatureOrb, elementChips, esc, fmt, fmtCompact, fmtTime, foodIcon, rarityStars,
  resChip, stageName,
} from './helpers';

export interface HudCtx {
  game: Game;
  s: UiState;
}

// ------------------------------------------------------------------ tutorial

export interface TutorialStep {
  id: string;
  title: string;
  text: (g: Game) => string;
  actions: { label: string; act: string }[];
  completed: (g: Game) => boolean;
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome', title: 'Welcome, Conductor!',
    text: () => 'This is Verdant Valley, the first island of Helios. Every creature here has a voice. Your job is to help them sing together. First, claim your welcome gift in the Quests panel.',
    actions: [{ label: `${icon('quests')} Open Quests`, act: 'tut-quests' }],
    completed: (g) => !!g.state.quests.claimed['q_welcome'],
  },
  {
    id: 'feed', title: 'Snack time',
    text: () => 'Pipmoss is hungry. Open its card and feed it a Sunberry — its favourite food! Feeding raises its level and makes it happier and richer.',
    actions: [{ label: `${icon('basket')} Open Pipmoss`, act: 'tut-feed' }],
    completed: (g) => g.state.stats.totalFeeds >= 1,
  },
  {
    id: 'build', title: 'Build a Cozy Breeding Nest',
    text: (g) => g.state.playerLevel >= 2
      ? 'You reached Conductor level 2! Open the Build menu, choose the Cozy Breeding Nest and place it on the grass.'
      : 'Claim quests and feed creatures to reach Conductor level 2. Then build a Cozy Breeding Nest from the Build menu.',
    actions: [{ label: `${icon('build')} Open Build`, act: 'tut-build' }],
    completed: (g) => g.island().buildings.some((b) => !!BUILDINGS[b.defId]?.breedStructure),
  },
  {
    id: 'breed', title: 'Two voices, one song',
          text: () => 'Tap the Cozy Breeding Nest on your island (or use the button below). Pick Pipmoss as Parent A and Thumpot as Parent B, then start breeding. Parent A leads the duet, so swapping A and B changes the lead child. Two of the same species can sing a Twin Song too!',
    actions: [{ label: `${icon('breed')} Open Breeding`, act: 'tut-breed' }],
    completed: (g) => g.state.stats.totalBreeds >= 1 || g.structuresOnIsland().some((b) => !!b.breed),
  },
  {
    id: 'wait', title: 'The egg is on its way',
    text: () => 'Wonderful! Your pair is breeding. Stay close — the egg will be ready in a few seconds. Keep an eye on the banner at the top.',
    actions: [{ label: `${icon('breed')} Show breeding`, act: 'tut-breed' }],
    completed: (g) => g.state.stats.totalBreeds >= 1,
  },
  {
    id: 'hatch', title: 'Hatch your new friend!',
    text: (g) => {
      const ready = g.island().buildings.some((b) => (b.breed?.outcome && (Date.now() >= (b.breed.hatchAt ?? Infinity))) || (b.hatch && Date.now() >= b.hatch.readyAt));
      return ready ? 'The egg is wiggling! Tap Hatch to meet your new creature.' : 'Almost there — the egg is still warming up. Open the Breeding panel to watch it.';
    },
    actions: [{ label: `${icon('egg')} Open Breeding`, act: 'tut-breed' }],
    completed: (g) => g.state.stats.totalHatches >= 1,
  },
  {
    id: 'mix', title: 'Shape the sound',
    text: () => 'Every creature is a voice in the band. Open Sounds to turn a voice off and on, solo one voice, or try a preset. Muted voices still live on the island — they just stay quiet. More different voice types singing means a bigger Chorus Bonus!',
    actions: [{ label: `${icon('sounds')} Open Sounds`, act: 'tut-music' }],
    completed: (g) => Number(g.state.flags['mix_changes'] ?? 0) >= 1,
  },
  {
    id: 'done', title: 'You are composing!',
    text: () => 'Your creatures play in time, in key and with a backing band. Sounds is your studio: mute, solo, change the volume, try an island style and save your mix as a song. The rest of the game is in More. Have fun!',
    actions: [{ label: `${icon('sounds')} Open Sounds`, act: 'tut-music' }, { label: `${icon('spark')} Finish tutorial`, act: 'tut-finish' }],
    completed: () => false,
  },
];

export function renderTutorialBox(ctx: HudCtx): string {
  const { game } = ctx;
  const tut = game.state.tutorial;
  if (tut.done || tut.skipped) return '';
  let idx = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, tut.step));
  // Auto-advance through completed steps
  while (idx < TUTORIAL_STEPS.length - 1 && TUTORIAL_STEPS[idx].completed(game)) idx++;
  const step = TUTORIAL_STEPS[idx];
  const dots = TUTORIAL_STEPS.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'on' : ''}"></i>`).join('');
  return `<div class="tutorial-box" role="status" aria-live="polite">
    <div class="tut-head"><span class="tut-tag">Tutorial ${idx + 1}/${TUTORIAL_STEPS.length}</span><span class="tut-title">${esc(step.title)}</span></div>
    <div class="tut-text">${esc(step.text(game))}</div>
    <div class="tut-foot">
      <div class="tut-dots">${dots}</div>
      <div class="tut-btns">
        <button class="btn btn-ghost btn-sm" data-act="tut-skip">Skip</button>
        ${step.actions.map((a) => `<button class="btn btn-sm" data-act="${a.act}">${a.label}</button>`).join('')}
      </div>
    </div>
  </div>`;
}

// ------------------------------------------------------------------ HUD

export function renderHudTop(ctx: HudCtx, pendingCoins: number, snap: { paused: boolean; bar: number } | null): string {
  const { game } = ctx;
  const st = game.state;
  const isl = game.island();
  const def = ISLANDS[isl.id];
  const el = ELEMENTS[def.element];
  const style = game.currentStyle(isl);
  const xpNeed = R.playerXpForNext(st.playerLevel);
  const xpPct = Math.min(100, (st.playerXp / xpNeed) * 100);
  const res = st.resources;
  const foodTotal = Object.values(st.foods).reduce((a, b) => a + b, 0);
  const override = game.override;
  const playing = !game.paused;

  const nowPlaying = override
    ? `<div class="override-banner"><span style="font-size:1.25em">${override.kind === 'friend' ? `${icon('wave')}` : `${icon('note')}`}</span><span class="lbl">${esc(override.label)}<small>${override.kind === 'friend' ? 'Visiting a Circle island — listening to their song' : 'Replaying a saved mix'}</small></span><button class="btn btn-sm" data-act="stop-override">⏹ Stop</button></div>`
    : `<div class="now-playing ${playing ? '' : 'paused'}" title="Island soundtrack">
        <span class="note"><i></i><i></i><i></i></span>
        <span>${esc(style.name)} <span class="muted" style="font-weight:600">· ${esc(def.music.theme)} · ${game.islandBpm(isl)} BPM</span></span>
        <button class="mini-btn" data-act="toggle-pause" title="${playing ? 'Pause music' : 'Play music'}" aria-label="${playing ? 'Pause music' : 'Play music'}">${playing ? `${icon('pause')}` : `${icon('play')}`}</button>
        <button class="mini-btn mix-btn" data-act="open-panel" data-id="music" title="Open Sounds — shape your mix" aria-label="Open Sounds">${icon('sounds')} Mix</button>
      </div>`;

  return `<div class="hud-top">
    <div class="hud-left">
      <button class="hud-pill island-pill" data-act="open-panel" data-id="islands" title="Islands map">
        <span class="island-dot" style="color:${el.color}; background: radial-gradient(circle at 35% 30%, ${el.glow}, ${el.color} 65%, #241b5e)">${icon(el.icon)}</span>
        <span class="island-meta"><b>${esc(def.name)}</b><span>${esc(def.subtitle)}</span></span>
      </button>
      <span class="hud-pill lvl-pill" title="Conductor level — ${esc(R.playerTitle(st.playerLevel))}">
        <span class="lvl-badge">${st.playerLevel}</span>
        <span class="island-meta"><b>${esc(R.playerTitle(st.playerLevel))}</b><span>${fmt(st.playerXp)} / ${fmt(xpNeed)} XP</span></span>
        <span class="lvl-bar"><i style="width:${xpPct}%"></i></span>
      </span>
    </div>
    <div class="hud-center">${nowPlaying}</div>
    <div class="hud-right">
      ${resChip(`${icon('coin')}`, res.coins, 'Coins — earn from habitats, quests and generators')}
      ${resChip(`${icon('gem')}`, res.gems, 'Gems — earned free from discoveries, quests and level-ups', res.gems === 0 ? 'zero' : '')}
      <button class="hud-pill res food-pill" data-act="open-food-market" title="Food in your basket: ${foodTotal} in total (all kinds). Tap to see each food in the Market."><span class="ico">${icon('basket')}</span>${fmtCompact(foodTotal)}</button>
    </div>
  </div>
  <div class="collect-float">
    ${pendingCoins > 0 ? `<button class="collect-btn" data-act="collect-all" title="Collect coins from every habitat on this island"><span class="coin">${icon('coin')}</span> Collect ${fmt(pendingCoins)}</button>` : ''}
  </div>`;
}

export const NAV_ITEMS: { id: string; label: string; icon: string }[] = [
  { id: 'islands', label: 'Island', icon: 'island' },
  { id: 'creatures', label: 'Creatures', icon: 'creatures' },
  { id: 'breed', label: 'Breed', icon: 'breed' },
  { id: 'music', label: 'Sounds', icon: 'sounds' },
  { id: 'build', label: 'Build', icon: 'build' },
  { id: 'quests', label: 'Quests', icon: 'quests' },
  { id: 'more', label: 'More', icon: 'more' },
];

export function renderNav(ctx: HudCtx): string {
  const { game, s } = ctx;
  const now = Date.now();
  const badges: Record<string, { n: number; gold?: boolean }> = {};
  // The Quests badge shows only finished quests whose reward is still unclaimed.
  const unclaimedQuests = R.countUnclaimedQuests(game.listActiveQuests(now));
  if (unclaimedQuests) badges.quests = { n: unclaimedQuests, gold: true };
  const eggsReady = game.island().buildings.reduce((n, b) => n + ((b.breed?.completedAt && now >= (b.breed.hatchAt ?? Infinity)) || (b.hatch && now >= b.hatch.readyAt) ? 1 : 0), 0);
  if (eggsReady) badges.breed = { n: eggsReady, gold: true };
  const harvestReady = game.island().buildings.reduce((n, b) => n + (b.farm ? b.farm.plots.filter((p) => p && now >= p.readyAt).length : 0), 0);
  if (harvestReady && !s.panel) {
    // Small reminder is shown on the selection card; no nav badge needed.
  }
  const gensReady = game.island().buildings.reduce((n, b) => n + (BUILDINGS[b.defId]?.generator && R.generatorCollectable(b, now) > 0 ? 1 : 0), 0);
  void gensReady;
  const unclaimedGifts = game.state.social.receivedGifts.filter((g) => !g.claimed).length;
  const evReady = game.listActiveQuests(now).filter((q) => q.kind === 'event' && !q.claimed && q.progress >= q.def.target).length;
  const moreBadge = evReady + unclaimedGifts;
  if (moreBadge) badges.more = { n: moreBadge, gold: evReady > 0 };
  const morePanels: string[] = ['market', 'events', 'circle', 'settings', 'more'];
  const activeNav = s.panel && morePanels.includes(s.panel) ? 'more' : s.panel;
  return `<nav class="nav-dock" aria-label="Main navigation">${NAV_ITEMS.map((n) => `<button class="nav-btn ${n.id === 'music' ? 'sound' : ''} ${activeNav === n.id ? 'active' : ''}" data-act="open-panel" data-id="${n.id}" aria-label="${esc(n.label)}">
      <span class="ni">${icon(n.icon)}</span><span>${esc(n.label)}</span>
      ${badges[n.id] ? `<span class="dot ${badges[n.id].gold ? 'gold' : ''}">${badges[n.id].n}</span>` : ''}
    </button>`).join('')}</nav>`;
}

export function renderCamPad(ctx: HudCtx): string {
  const { game } = ctx;
  if (!game.started) return '';
  return `<div class="cam-pad" role="group" aria-label="Move the view">
    <button class="cam-btn" data-act="cam-up" title="Move view up (↑ or W)" aria-label="Move view up">▲</button>
    <div class="cam-row">
      <button class="cam-btn" data-act="cam-left" title="Move view left (← or A)" aria-label="Move view left">◀</button>
      <button class="cam-btn cam-home" data-act="cam-reset" title="Reset view (Home)" aria-label="Reset view">⌂</button>
      <button class="cam-btn" data-act="cam-right" title="Move view right (→ or D)" aria-label="Move view right">${icon('play')}</button>
    </div>
    <button class="cam-btn" data-act="cam-down" title="Move view down (↓ or S)" aria-label="Move view down">▼</button>
    <div class="cam-row">
      <button class="cam-btn" data-act="cam-zoom-in" title="Zoom in (+)" aria-label="Zoom in">＋</button>
      <button class="cam-btn" data-act="cam-zoom-out" title="Zoom out (−)" aria-label="Zoom out">−</button>
    </div>
  </div>`;
}

export function renderPlacementBanner(ctx: HudCtx): string {
  const { game } = ctx;
  const pl = game.placement;
  if (!pl) {
    const jam = game.stageJam();
    if (jam.active && jam.stage) {
      const stageDef = BUILDINGS[jam.stage.defId];
      return `<div class="banners"><div class="banner jam">
        <span style="font-size:1.25em">${buildingIcon(stageDef.id)}</span>
        <span><b>Bandstand Jam!</b> <span class="hint">All creatures are meeting at the ${esc(stageDef.name)} and playing their own music · ${jam.secondsLeft}s</span></span>
      </div></div>`;
    }
    return '';
  }
  const def = BUILDINGS[pl.defId];
  return `<div class="banners"><div class="banner ${pl.valid ? '' : 'invalid'}">
    <span style="font-size:1.25em">${buildingIcon(def.id)}</span>
    <span><b>${pl.movingUid ? 'Move' : 'Place'} ${esc(def.name)}</b> <span class="hint">${pl.valid ? (pl.movingUid ? 'Click or tap the new spot on the island. Click it again (or press Move here) to move it.' : 'Click or tap a spot on the island. Click it again (or press Place) to build.') : esc(pl.reason ?? 'Cannot place here.')}</span></span>
    <button class="btn btn-sm" data-act="placement-rotate" title="Rotate (R)">${icon('rotate')} Rotate</button>
    <button class="btn btn-mint btn-sm" data-act="placement-confirm" ${pl.valid ? '' : 'disabled'}>${icon('check')} ${pl.movingUid ? 'Move here' : `Place · ${icon('coin')} ${fmt(def.costCoins)}`}</button>
    <button class="btn btn-ghost btn-sm" data-act="placement-cancel">${icon('close')} Cancel</button>
  </div></div>`;
}

// ------------------------------------------------------------------ selection card

function renderFoodPicker(ctx: HudCtx, c: OwnedCreature): string {
  const { game } = ctx;
  const def = CREATURES[c.speciesId];
  const foods = Object.keys(game.state.foods).filter((f) => (game.state.foods[f] ?? 0) > 0).sort((x, y) => FOODS[y].xp - FOODS[x].xp);
  if (foods.length === 0) {
    return `<div class="picker"><div class="card-sub">No food in your basket. Harvest a farm or buy some in the Market.</div><div class="row wrap" style="gap:6px"><button class="btn btn-ghost btn-sm" data-act="open-panel" data-id="market">${icon('cart')} Open Market</button><button class="btn btn-ghost btn-sm" data-act="goto-food">${icon('build')} Plant a farm</button></div></div>`;
  }
  const totalFood = Object.values(game.state.foods).reduce((a, b) => a + b, 0);
  return `<div class="picker"><div class="picker-head">${icon('basket')} In your basket: <b>${totalFood}</b> food in total. Tap one to feed — each feed uses 1.</div>${foods.map((fid) => {
    const f = FOODS[fid];
    const fav = def.favoriteFoods.includes(fid);
    const n = game.state.foods[fid] ?? 0;
    return `<button class="food-row can" data-act="feed" data-id="${c.uid}" data-arg="${fid}">
      <span class="food-ico">${icon(f.icon)}</span>
      <span class="grow" style="text-align:left"><b>${esc(f.name)}</b> <span class="food-count">${n} left</span><br><span class="card-sub">+${fmt(f.xp * (fav ? 2 : 1) * R.stageXpMult(c.stage))} XP · +${Math.round(f.happiness * (fav ? 1.5 : 1))} mood${fav ? ` · ${icon('heart')} FAVOURITE ×2` : ''}</span></span>
      <span>${fav ? `${icon('heart')}` : `${icon('basket')}`}</span>
    </button>`;
  }).join('')}</div>`;
}

function renderAssignPicker(ctx: HudCtx, creatureUid: string, habitatUid?: string): string {
  const { game } = ctx;
  const isl = game.island();
  if (habitatUid) {
    const b = R.buildingById(isl, habitatUid);
    const bdef = b ? BUILDINGS[b.defId] : null;
    if (!b || !bdef) return '';
    // Stage: pick any free creature that lives on this island for the band.
    if (bdef.stage) {
      const busy = game.busyCreatureUids();
      const slots = R.bandSlots(bdef);
      const band = R.bandMembers(b, game.state.creatures);
      if (band.length >= slots) return `<div class="picker"><div class="card-sub">The band is full (${slots}/${slots}). Remove a performer to add another.</div></div>`;
      const cands = Object.values(game.state.creatures).filter((c) => !busy.has(c.uid) && !band.includes(c.uid));
      if (cands.length === 0) return `<div class="picker"><div class="card-sub">No free creatures right now. Breeding parents are busy; hatch the egg first.</div></div>`;
      return `<div class="picker">${cands.map((c) => {
        const a = game.assignmentOf(c.uid);
        const elsewhere = isl.buildings.some((x) => x.uid !== b.uid && R.bandMembers(x, game.state.creatures).includes(c.uid));
        const home = a && a.islandId === isl.id ? R.buildingById(isl, a.habitatUid) : null;
        const homeDef = home ? BUILDINGS[home.defId] : null;
        const where = elsewhere ? 'on another stage' : homeDef ? `from ${esc(homeDef.name)}` : a ? `lives on ${esc(ISLANDS[a.islandId].name)}` : 'in your collection';
        return `<button class="food-row can" data-act="band-add" data-id="${c.uid}" data-arg="${b.uid}">
          ${creatureOrb(c.speciesId, '', '', c.skinId)}<span class="grow" style="text-align:left"><b>${esc(creatureName(c))}</b><br><span class="card-sub">${esc(CREATURES[c.speciesId].name)} · Lv ${c.level} · ${where}</span></span><span>${icon('plus')}</span></button>`;
      }).join('')}</div>`;
    }
    if (!bdef.habitat) return '';
    const busy = game.busyCreatureUids();
    const cands = Object.values(game.state.creatures).filter((c) => {
      if (busy.has(c.uid)) return false;
      if (isl.assignments[c.uid]?.habitatUid === habitatUid) return false;
      return R.canLiveIn(CREATURES[c.speciesId], bdef);
    });
    if (cands.length === 0) return `<div class="picker"><div class="card-sub">No compatible creatures are free. Compatible elements: ${bdef.habitat.elements.map((e) => `${icon(ELEMENTS[e].icon)} ${ELEMENTS[e].name}`).join(', ')}.</div></div>`;
    return `<div class="picker">${cands.map((c) => `<button class="food-row can" data-act="assign" data-id="${c.uid}" data-arg="${habitatUid}">
      ${creatureOrb(c.speciesId, '', '', c.skinId)}<span class="grow" style="text-align:left"><b>${esc(creatureName(c))}</b><br><span class="card-sub">${esc(CREATURES[c.speciesId].name)} · Lv ${c.level} · ${game.assignmentOf(c.uid) ? 'moves from ' + ISLANDS[game.assignmentOf(c.uid)!.islandId].name : 'in collection'}</span></span><span>${icon('plus')}</span></button>`).join('')}</div>`;
  }
  const c = game.state.creatures[creatureUid];
  if (!c) return '';
  const cdef = CREATURES[c.speciesId];
  const habitats = isl.buildings.filter((b) => {
    const bd = BUILDINGS[b.defId];
    return bd?.habitat && R.canLiveIn(cdef, bd);
  });
  if (habitats.length === 0) {
    return `<div class="picker"><div class="card-sub">No suitable habitat on ${esc(ISLANDS[isl.id].name)}. ${esc(cdef.name)} needs ${cdef.elements.map((e) => ELEMENTS[e].name).join(' / ')}.</div><button class="btn btn-ghost btn-sm" data-act="goto-habitat">${icon('build')} Open Build → Habitats</button></div>`;
  }
  return `<div class="picker">${habitats.map((b) => {
    const bd = BUILDINGS[b.defId];
    const cap = R.habitatCapacity(bd, b.level);
    const used = Object.entries(isl.assignments).filter(([u, a]) => a.habitatUid === b.uid && u !== creatureUid).length;
    const full = used >= cap;
    return `<button class="food-row ${full ? 'disabled' : 'can'}" data-act="assign" data-id="${creatureUid}" data-arg="${b.uid}" ${full ? 'disabled' : ''}>
      <span class="food-ico">${buildingIcon(b.defId)}</span><span class="grow" style="text-align:left"><b>${esc(bd.name)}</b> Lv ${b.level}<br><span class="card-sub">${full ? 'Full' : 'Space available'} · ${used}/${cap}</span></span><span>${full ? `${icon('lock')}` : `${icon('arrow')}`}</span></button>`;
  }).join('')}</div>`;
}

function renderBuildingSheet(ctx: HudCtx, b: PlacedBuilding, now: number): string {
  const { game, s } = ctx;
  const isl = game.island();
  const def = BUILDINGS[b.defId];
  if (!def) return '';
  const body: string[] = [];
  let quick = '';
  const curPill = (n: number) => `<span class="chip">Lv ${b.level}${def.maxLevel > 1 ? ` / ${def.maxLevel}` : ''}</span>`;

  if (def.habitat) {
    const cap = R.habitatCapacity(def, b.level);
    const occ = Object.entries(isl.assignments).filter(([, a]) => a.habitatUid === b.uid).sort((x, y) => x[1].slot - y[1].slot);
    const pending = R.pendingHabitatCoins(isl, b, game.state.creatures, now);
    quick = pending > 0 ? `<button class="btn btn-sm" data-act="collect-habitat" data-id="${b.uid}">${icon('coin')} Collect ${fmt(pending)}</button>` : '';
    body.push(`<div class="row between wrap"><span class="card-sub">Residents ${occ.length}/${cap}</span><span class="card-sub">Houses ${def.habitat.elements.map((e) => icon(ELEMENTS[e].icon) + ' ' + ELEMENTS[e].name).join(' · ')}</span></div>`);
    body.push(occ.length
      ? `<div class="stack" style="gap:6px">${occ.map(([cuid]) => {
          const c = game.state.creatures[cuid];
          if (!c) return '';
          const cdef = CREATURES[c.speciesId];
          return `<div class="row" style="gap:8px">${creatureOrb(c.speciesId, '', '', c.skinId)}<div class="grow"><b>${esc(creatureName(c))}</b> <span class="card-sub">· ${stageName(c.stage)} · Lv ${c.level}</span><div class="card-sub">+${fmt(R.pendingCoins(c, def, b.level, { appealBonus: R.appealCoinBonus(R.totalAppeal(isl)), favoriteDecoration: !!(cdef.favoriteDecoration && R.islandHasBuilding(isl, cdef.favoriteDecoration)), landBonus: R.landCoinBonus(isl.expansions) }, now).rate * 60, 1)} coins/min</div></div>
          <button class="mini-btn" data-act="open-creature" data-id="${c.uid}" title="Open ${esc(creatureName(c))}">${icon('eye')}</button></div>`;
        }).join('')}</div>`
      : `<div class="card-sub">Nobody lives here yet. Add a creature that matches this habitat's elements and it will start singing and earning coins!</div>`);
    body.push(`<button class="btn btn-ghost btn-block btn-sm" data-act="assign-picker" data-id="${b.uid}">${icon('plus')} Add a creature${s.assignPickerFor === b.uid ? ' (close)' : ''}</button>`);
    if (s.assignPickerFor === b.uid) body.push(renderAssignPicker(ctx, '', b.uid));
  } else if (def.stage) {
    const slots = R.bandSlots(def);
    const band = R.bandMembers(b, game.state.creatures);
    const islName = ISLANDS[isl.id].name;
    const jam = game.stageJam(now);
    const jamMinutes = Math.round(R.STAGE_JAM_PERIOD_SEC / 60);
    const jamHtml = jam.stage
      ? jam.active
        ? `<div class="farm-status ready jam">${icon('stage')}<b>Bandstand Jam!</b><span>All creatures on ${esc(islName)} are meeting here and playing their own music · ${jam.secondsLeft}s left</span></div>`
        : `<div class="farm-status growing jam">${icon('stage')}<span>Next jam in</span><b class="farm-timer">${fmtTime(Math.max(0, (jam.nextAt - now) / 1000))}</b><button class="btn btn-sm jam-start" data-act="start-jam">${icon('note')} Start jam now</button></div>`
      : '';
    body.push(`<div class="row between wrap"><span class="card-sub">${icon('mic')} Band ${band.length}/${slots}</span><span class="card-sub">${icon('note')} All creatures meet here every ${jamMinutes} min</span></div>`);
    body.push(jamHtml);
    body.push(band.length
      ? `<div class="stack" style="gap:6px">${band.map((cuid) => {
          const c = game.state.creatures[cuid];
          if (!c) return '';
          const cdef = CREATURES[c.speciesId];
          return `<div class="row" style="gap:8px">${creatureOrb(c.speciesId, '', '', c.skinId)}<div class="grow"><b>${esc(creatureName(c))}</b> <span class="card-sub">· ${esc(cdef.name)} · Lv ${c.level}</span><div class="card-sub">${icon('note')} ${esc(ROLE_LABELS[cdef.music.role])} on stage</div></div>
          <button class="mini-btn" data-act="band-remove" data-id="${b.uid}" data-arg="${cuid}" title="Leave the stage" aria-label="Leave the stage">${icon('close')}</button></div>`;
        }).join('')}</div>`
      : `<div class="card-sub">No lead performers yet. Add up to ${slots} creatures to the band. Every ${jamMinutes} minutes all creatures on this island meet at the bandstand for a jam and play their own music.</div>`);
    if (def.appeal) body.push(`<div class="card-sub">${icon('spark')} Appeal +${def.appeal} — boosts coins for every creature on ${esc(islName)}.</div>`);
    body.push(`<div class="note-box">${icon('note')} <b>Bandstand Jam:</b> every ${jamMinutes} minutes (or press <b>Start jam now</b>), all creatures on ${esc(islName)} gather around the bandstand for ${R.STAGE_JAM_DURATION_SEC} seconds. The island backing band stays quiet during a jam, so you hear only the creatures' own voices and instruments.</div>`);
    body.push(`<button class="btn btn-ghost btn-block btn-sm" data-act="assign-picker" data-id="${b.uid}">${icon('plus')} Add a performer${s.assignPickerFor === b.uid ? ' (close)' : ''}</button>`);
    if (s.assignPickerFor === b.uid) body.push(renderAssignPicker(ctx, '', b.uid));
  } else if (def.breedStructure) {
    const job = b.breed;
    if (!job) {
      quick = `<button class="btn btn-sm" data-act="goto-breed" data-id="${b.uid}">${icon('breed')} Breed here</button>`;
      body.push(`<div class="card-sub">Ready for a new pairing. Up to ${esc(BREED_STRUCTURES[def.breedStructure].maxRarity)} discoveries.</div>`);
    } else if (!job.completedAt) {
      const pct = Math.min(100, ((now - job.startedAt) / Math.max(1, job.endsAt - job.startedAt)) * 100);
      body.push(`<div class="card-sub">${icon('breed')} Breeding… ${fmtTime(Math.max(0, job.endsAt - now) / 1000)} until the egg is laid.</div>${bar(pct, 'pink')}`);
    } else if (now < (job.hatchAt ?? 0)) {
      const pct = Math.min(100, ((now - job.endsAt) / Math.max(1, (job.hatchAt ?? now) - job.endsAt)) * 100);
      body.push(`<div class="card-sub">${icon('egg')} Egg incubating… ${fmtTime(Math.max(0, (job.hatchAt ?? 0) - now) / 1000)} left.</div>${bar(pct, 'gold')}`);
    } else {
      quick = `<button class="btn btn-sm" data-act="hatch-structure" data-id="${b.uid}">${icon('egg')} Hatch!</button>`;
      body.push(`<div class="card-sub">${icon('egg')} The egg is ready! Tap Hatch to meet your new creature.</div>`);
    }
  } else if (def.category === 'nursery') {
    const egg = b.hatch;
    if (!egg) body.push(`<div class="card-sub">${icon('cradle')} Empty cradle. Eggs laid at a breeding structure move here automatically when a cradle is free.</div>`);
    else if (now < egg.readyAt) {
      const pct = Math.min(100, ((now - egg.laidAt) / Math.max(1, egg.readyAt - egg.laidAt)) * 100);
      body.push(`<div class="card-sub">${icon('egg')} ${egg.isNew ? 'Mystery egg' : 'Egg'} incubating… ${fmtTime((egg.readyAt - now) / 1000)} left.</div>${bar(pct, 'gold')}`);
    } else {
      quick = `<button class="btn btn-sm" data-act="hatch-nursery" data-id="${b.uid}">${icon('egg')} Hatch!</button>`;
      body.push(`<div class="card-sub">${icon('egg')} ${egg.isNew ? 'Mystery egg' : 'Egg'} is ready to hatch!</div>`);
    }
  } else if (def.farm && b.farm) {
    const silo = R.siloYieldBonus(isl);
    const plots = b.farm.plots;
    const badge = farmBadgeState(plots, now);
    const readyCount = badge?.readyCount ?? 0;
    const nextTimer = badge?.mode === 'ready' && badge.nextReadyAt !== null ? `next in ${farmTimerText((badge.nextReadyAt - now) / 1000)}` : '';
    const harvestBtn = readyCount > 0 ? `<button class="btn btn-sm farm-harvest" data-act="harvest-building" data-id="${b.uid}">${icon('basket')} Harvest ${readyCount} ready</button>` : '';
    const statusHtml = badge
      ? badge.mode === 'ready'
        ? `<div class="farm-status ready">${icon('basket')}<b>${esc(badge.label)}</b>${nextTimer ? `<span class="muted">· ${nextTimer}</span>` : ''}${harvestBtn}</div>`
        : `<div class="farm-status growing">${icon(FOODS[badge.cropId].icon)}<span>Next food in</span><b class="farm-timer">${esc(badge.label)}</b>${badge.plantedCount > 1 ? `<span class="muted">· ${badge.plantedCount} plots</span>` : ''}</div>`
      : '';
    body.push(`${statusHtml}<div class="farm-plots" style="gap:6px">${plots.map((p) => {
      if (!p) return `<div class="card center plot-card empty"><div class="plot-ico"><span style="opacity:.5">${icon('sprout')}</span></div><div class="card-sub">Empty plot</div></div>`;
      const f = FOODS[p.cropId];
      const ready = now >= p.readyAt;
      const pct = Math.min(100, ((now - p.plantedAt) / Math.max(1, p.readyAt - p.plantedAt)) * 100);
      return `<div class="card center plot-card ${ready ? 'ready' : 'growing'}"><div class="plot-ico">${icon(f.icon)}</div><div class="plot-time">${ready ? `${icon('check')} Ready!` : farmTimerText((p.readyAt - now) / 1000)}</div>${bar(pct, ready ? '' : 'gold')}</div>`;
    }).join('')}</div>`);
    body.push(`<div class="card-sub">Yield per plot: ×${R.farmPlotYield(def, b.level, silo)}${silo > 0 ? ` (includes +${Math.round(silo * 100)}% Granary bonus)` : ''}.</div>`);
    if (R.isFoodFarm(def)) {
      // Every farm and kitchen names its Farmhand (or says that none is set), so the player always knows who works it.
      const hands = game.farmhandsOnIsland(isl.id, true);
      if (hands.length) {
        const busyNow = game.busyCreatureUids();
        body.push(`<div class="note-box">${icon('sprout')} <b>Farmhand${hands.length > 1 ? 's' : ''}:</b> ${hands.map((h) => esc(creatureName(h))).join(', ')} — sows empty plots, harvests and replants crops, and cooks meals (+${FARMHAND_COINS_PER_CROP} coin per crop or meal) while the game is open.${hands.some((h) => busyNow.has(h.uid)) ? ' One is on a breeding break.' : ''}</div>`);
      } else {
        const away: string[] = [];
        for (const id of Object.keys(game.state.islands)) {
          const otherId = id as IslandId;
          if (otherId === isl.id || !game.state.islands[otherId].discovered) continue;
          for (const h of game.farmhandsOnIsland(otherId, true)) away.push(`${creatureName(h)} (${ISLANDS[otherId].name})`);
        }
        body.push(`<div class="note-box">${icon('sprout')} <b>Farmhand:</b> none on ${esc(ISLANDS[isl.id].name)} yet. Give a resident the Farmhand job in Details (they need a home here) to sow, harvest and cook.${away.length ? ` Farmhand elsewhere: ${esc(away.join(', '))}.` : ''}</div>`);
      }
    }
    body.push(`<div class="row wrap farm-recipes" style="gap:6px">${def.farm.recipes.map((rid) => {
      const f = FOODS[rid];
      const can = game.canPlantRecipe(rid);
      const ing = f.ingredients?.map((x) => `${x.count} ${icon(FOODS[x.foodId].icon)}`).join(' + ');
      return `<button class="btn btn-ghost btn-sm" data-act="plant-all" data-id="${b.uid}" data-arg="${rid}" ${can ? '' : 'disabled'} title="${esc(f.name)}">${icon(f.icon)} Plant ${esc(f.name)}${ing ? ` (${ing})` : ''}</button>`;
    }).join('')}</div>`);
    if (def.category === 'food' && def.farm.recipes.every((r) => FOODS[r].kind === 'meal')) body.push(`<div class="note-box">${icon('pot')} Kitchen: meals cook on their own from basket ingredients and give far more XP than raw crops.</div>`);
  } else if (def.generator && b.gen) {
    const stored = R.generatorStored(b, now);
    const cap = R.generatorCapacity(def, b.level);
    const whole = R.generatorCollectable(b, now);
    const res = def.generator.resource;
    if (whole > 0) quick = `<button class="btn btn-sm" data-act="collect-generator" data-id="${b.uid}">${icon('spark')} Collect ${whole}</button>`;
    const label = res === 'essence' ? `${ELEMENTS[ISLANDS[isl.id].element].name} Essence` : res === 'fragments' ? 'Musical Fragments' : res === 'gems' ? 'Gems' : 'Coins';
    body.push(`<div class="card-sub">Stores ${label}: ${fmt(Math.floor(stored))} / ${fmt(Math.floor(cap))}</div>${bar((stored / cap) * 100, res === 'gems' ? 'pink' : res === 'coins' ? 'gold' : 'violet')}`);
    body.push(`<div class="card-sub">Rate: +${fmt(R.generatorRatePerSec(def, b.level) * 60, 2)} per minute. It keeps producing for up to ${fmtTime(R.generatorRatePerSec(def, b.level) > 0 ? cap / R.generatorRatePerSec(def, b.level) : 0)} while full, and while you are away.</div>`);
  } else {
    if (def.appeal) body.push(`<div class="card-sub">${icon('spark')} Appeal +${def.appeal} — boosts coins for every creature on ${esc(ISLANDS[isl.id].name)}.</div>`);
    if (def.musical) body.push(`<div class="note-box" style="margin-top:4px">${icon('sounds')} Adds <b>${esc(def.musical.name)}</b> to the island backing band.</div>`);
    if (def.category === 'storage') body.push(`<div class="card-sub">${icon('silo')} All farms and kitchens on this island gain +${Math.round(b.level * 10)}% yield per harvest.</div>`);
    if (def.id === 'elem_harmony') body.push(`<div class="note-box" style="margin-top:4px">${icon('lotus')} Creatures on this island lose happiness at half speed.</div>`);
  }

  const upCost = R.upgradeCost(def, b.level);
  const canUp = upCost !== null && game.state.resources.coins >= upCost;
  const upBenefits = upCost !== null ? R.upgradeBenefits(def, b.level, R.siloYieldBonus(isl)) : [];
  const slotNote = def.habitat && upCost !== null && R.habitatCapacity(def, b.level + 1) === R.habitatCapacity(def, b.level)
    ? `<br><span class="card-sub">Resident slots stay at ${R.habitatCapacity(def, b.level)}. The next slot opens at level ${b.level + 2}.</span>`
    : '';
  const upBox = upCost !== null
    ? `<div class="note-box" style="margin-top:4px">${icon('up')} <b>Upgrade to level ${b.level + 1} gives:</b> ${upBenefits.map((x) => `${esc(x.label)} <b>${esc(x.from)} → ${esc(x.to)}</b>`).join(' · ')}${slotNote}</div>`
    : '';
  const actions = `<div class="sheet-actions">
    ${upCost !== null ? `<button class="btn btn-ghost btn-sm" data-act="upgrade-building" data-id="${b.uid}" ${canUp ? '' : 'disabled'}>${icon('up')} Upgrade to Lv ${b.level + 1} · ${icon('coin')} ${fmt(upCost)}</button>` : ''}
    <button class="btn btn-ghost btn-sm" data-act="move-building" data-id="${b.uid}">${icon('move')} Move</button>
    <button class="btn btn-ghost btn-sm" data-act="remove-building" data-id="${b.uid}">${icon('trash')} Remove</button>
  </div>`;

  return `<div class="sheet-head">
    <div class="mini-avatar">${buildingIcon(def.id)}</div>
    <div class="grow"><div class="sheet-title">${esc(def.name)} ${curPill(0)}</div><div class="sheet-sub">${esc(def.category)} · ${def.w}×${def.h}</div></div>
    <button class="icon-btn" data-act="deselect" aria-label="Close">${icon('close')}</button>
  </div>
  <div class="card-desc" style="margin-bottom:8px">${esc(def.description)}</div>
  <div class="stack">${body.join('')}</div>
  ${upBox}
  ${quick ? `<div class="sheet-actions">${quick}</div>` : ''}
  ${actions}`;
}

export function renderSelectionSheet(ctx: HudCtx): string {
  const { game, s } = ctx;
  const sel = game.selection;
  if (!sel || game.placement || s.panel) return '';
  const now = Date.now();
  if (sel.type === 'creature') {
    const c = game.state.creatures[sel.id];
    if (!c) return '';
    const def = CREATURES[c.speciesId];
    const need = R.xpForNextCreature(def, c.level);
    const a = game.assignmentOf(c.uid);
    const busy = game.busyCreatureUids().has(c.uid);
    const jobId = creatureJobId(c);
    const job = jobDef(jobId);
    const singing = singsInChoir(c);
    return `<div class="sheet" role="dialog" aria-label="${esc(creatureName(c))}">
      <div class="sheet-head">
        ${creatureOrb(c.speciesId, 'lg', '', c.skinId)}
        <div class="grow">
          <div class="sheet-title">${esc(creatureName(c))} ${c.favorite ? '<span style="color:var(--gold)">★</span>' : ''}</div>
          <div class="sheet-sub">${esc(def.name)} · Lv ${c.level} · ${stageName(c.stage)} · ${rarityStars(def.rarity)}</div>
          <div class="row wrap" style="gap:4px;margin-top:5px">${elementChips(def.elements)}<span class="chip">${icon(job.icon)} ${esc(job.name)}</span></div>
        </div>
        <button class="icon-btn" data-act="deselect" aria-label="Close">${icon('close')}</button>
      </div>
      <div class="stack" style="gap:6px">
        <div class="bar-row"><span>Level ${c.level}</span>${bar(c.level >= def.maxLevel ? 100 : (c.xp / need) * 100, 'gold')}<span>${c.level >= def.maxLevel ? 'MAX' : `${fmt(c.xp)}/${fmt(need)}`}</span></div>
        ${barRow('Happiness', Math.round(c.happiness), 100, c.happiness < 30 ? 'low' : 'pink')}
        ${barRow('Fullness', Math.round(c.hunger), 100, c.hunger < 25 ? 'low' : 'gold')}
        <div class="card-sub">${busy ? `${icon('breed')} Busy breeding…` : a ? `${icon('home')} At home on ${esc(ISLANDS[a.islandId].name)}${a.islandId !== game.state.activeIsland ? ' (another island)' : ''}` : `${icon('crate')} In your collection — not on stage yet.`} ${c.hunger < 25 ? ` · ${icon('creatures')} Very hungry!` : ''}${c.muted ? ` · ${icon('mute')} Muted` : ''}</div>
        <div class="card-sub">${jobId === 'farmhand' ? `${icon('sprout')} Farmhand${a ? ` on ${esc(ISLANDS[a.islandId].name)}` : ' — needs a home'}${busy ? ' · breeding break' : ''} · does not sing · +${FARMHAND_COINS_PER_CROP} coin per crop or meal` : `${icon('mic')} Singer — sings with the island choir`}</div>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-sm" data-act="feed-open" data-id="${c.uid}">${s.foodPickerFor === c.uid ? `${icon('close')} Close food` : `${icon('basket')} Feed · ${icon('basket')} ${Object.values(game.state.foods).reduce((x, y) => x + y, 0)}`}</button>
        <button class="btn ${c.muted ? '' : 'btn-ghost'} btn-sm" data-act="toggle-mute" data-id="cr_${c.uid}" ${singing ? '' : 'disabled'} title="${singing ? 'Mute or unmute this voice' : 'Farmhand — not in the choir'}">${singing ? (c.muted ? `${icon('mute')} Voice off — turn on` : `${icon('wave')} Voice on — mute`) : `${icon('mute')} Not singing (Farmhand)`}</button>
        <button class="btn ${game.soloChannel === `cr_${c.uid}` ? '' : 'btn-ghost'} btn-sm" data-act="toggle-solo" data-id="cr_${c.uid}" ${a && a.islandId === game.state.activeIsland && singing ? '' : 'disabled'} title="${singing ? 'Solo this voice' : 'Farmhand — change to Singer to sing'}">${game.soloChannel === `cr_${c.uid}` ? `${icon('wave')} Solo on — stop` : `${icon('wave')} Solo this voice`}</button>
        <button class="btn btn-ghost btn-sm" data-act="pet" data-id="${c.uid}">${icon('heart')} Pet</button>
        <button class="btn btn-ghost btn-sm" data-act="set-job" data-id="${c.uid}" data-arg="${jobId === 'farmhand' ? 'singer' : 'farmhand'}">${icon(jobId === 'farmhand' ? 'mic' : 'sprout')} ${jobId === 'farmhand' ? 'Change to Singer' : 'Make Farmhand'}</button>
        <button class="btn btn-ghost btn-sm" data-act="open-creature" data-id="${c.uid}">${icon('copy')} Details</button>
      </div>
      ${s.foodPickerFor === c.uid ? renderFoodPicker(ctx, c) : ''}
      ${s.assignPickerFor === c.uid ? renderAssignPicker(ctx, c.uid) : ''}
    </div>`;
  }
  if (sel.type === 'building') {
    const b = R.buildingById(game.island(), sel.id);
    if (!b) return '';
    return `<div class="sheet" role="dialog" aria-label="${esc(BUILDINGS[b.defId]?.name ?? 'Building')}">${renderBuildingSheet(ctx, b, now)}</div>`;
  }
  if (sel.type === 'expansion') {
    const next = game.nextExpansion();
    if (!next || !sel.grid) return '';
    const perPct = Math.round(R.LAND_COIN_BONUS_PER_EXPANSION * 100);
    const nowPct = Math.round(R.landCoinBonus(game.island().expansions) * 100);
    const shortCoins = Math.max(0, next.costCoins - game.state.resources.coins);
    const shortLevel = Math.max(0, next.level - game.state.playerLevel);
    return `<div class="sheet" role="dialog" aria-label="Expand land">
      <div class="sheet-head"><div class="mini-avatar">${icon('map')}</div><div class="grow"><div class="sheet-title">Expand ${esc(ISLANDS[game.state.activeIsland].name)}</div><div class="sheet-sub">Grow your buildable land</div></div><button class="icon-btn" data-act="deselect" aria-label="Close">${icon('close')}</button></div>
      <div class="card-desc">Golden tiles show the next plot you can unlock. Expansion ${next.index + 1} of ${ISLANDS[game.state.activeIsland].land.expansions.length} adds <b>+${next.cells} tiles</b> of flat, buildable grass and <b>+${perPct}% island coins</b>.</div>
      <div class="stack" style="margin-top:8px">
        <div class="row between small"><span>Cost</span><b>${icon('coin')} ${fmt(next.costCoins)}</b></div>
        <div class="row between small"><span>Conductor level</span><b>${game.state.playerLevel} / ${next.level}</b></div>
        <div class="row between small"><span>Land bonus after</span><b>+${nowPct + perPct}% coins</b></div>
        ${shortCoins > 0 ? `<div class="card-sub">Need ${fmt(shortCoins)} more coins.</div>` : ''}
        ${shortLevel > 0 ? `<div class="card-sub">Reach Conductor level ${next.level} first.</div>` : ''}
      </div>
      <div class="sheet-actions"><button class="btn btn-block" data-act="expand-land" ${game.state.resources.coins >= next.costCoins && game.state.playerLevel >= next.level ? '' : 'disabled'}>${icon('map')} Expand land</button></div>
    </div>`;
  }
  return '';
}
