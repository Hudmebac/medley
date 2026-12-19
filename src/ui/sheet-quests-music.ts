import type { AchievementDef, MusicThemeId } from '../core/types';
import { icon } from './icons';
import type { ActiveQuestView } from '../game/game';
import { ACHIEVEMENTS } from '../data/quests';
import { EVENTS } from '../data/events';
import { CREATURES } from '../data/creatures';
import { FOODS } from '../data/foods';
import { ISLANDS } from '../data/islands';
import * as R from '../game/rules';
import {
  bar, creatureOrb, esc, fmt, fmtTime, rarityStars, rewardChips, roleLabel, stageName,
} from './helpers';
import { emptyState, tabsHtml, type SheetCtx } from './panel';

const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export function midiName(midi: number): string {
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

// ------------------------------------------------------------------ quests

export function questRowHtml(ctx: SheetCtx, q: ActiveQuestView, currency?: { name: string; icon: string }): string {
  void ctx;
  const done = q.progress >= q.def.target;
  const pct = q.def.target > 0 ? (q.progress / q.def.target) * 100 : 100;
  const reward = q.def.reward as Parameters<typeof rewardChips>[0];
  return `<div class="card quest-row ${done && !q.claimed ? 'done' : ''} ${q.claimed ? 'claimed' : ''}">
    <div class="q-top">
      <div class="grow">
        <div class="q-title">${q.claimed ? `${icon('check')} ` : ''}${esc(q.def.title)}</div>
        <div class="q-desc">${esc(q.def.description)}</div>
      </div>
      ${q.claimed ? '<span class="chip">Claimed</span>' : done
        ? `<button class="btn btn-sm" data-act="claim-quest" data-kind="${q.kind}" data-id="${q.def.id}">${icon('gift')} Claim</button>`
        : `<span class="chip">${fmt(q.progress)} / ${fmt(q.def.target)}</span>`}
    </div>
    ${q.def.target > 0 ? bar(pct, done ? '' : 'gold') : ''}
    <div class="reward-chips">${rewardChips(reward, currency)}${q.kind === 'event' ? '' : `<span class="reward">${icon('star')} +25 XP</span>`}</div>
  </div>`;
}

/** Claimable quests first, then quests still in progress. The sort is stable, so the game order stays inside each group. */
function sortQuests(list: ActiveQuestView[]): ActiveQuestView[] {
  const order = (q: ActiveQuestView) => (q.progress >= q.def.target ? 0 : 1);
  return [...list].sort((a, b) => order(a) - order(b));
}

function achievementRowHtml(a: AchievementDef, rec: { progress: number; claimed: boolean }): string {
  const done = rec.progress >= a.target;
  const claimable = done && !rec.claimed;
  const reward = { stars: a.reward.stars, gems: a.reward.gems, coins: a.reward.coins, fragments: a.reward.fragments };
  return `<div class="card quest-row ${claimable ? 'done' : ''} ${rec.claimed ? 'claimed' : ''}">
    <div class="q-top">
      <div class="grow"><div class="q-title">${rec.claimed ? `${icon('medal')} ` : done ? `${icon('star')} ` : ''}${esc(a.title)}${a.reward.title ? ` <span class="chip">Title: ${esc(a.reward.title)}</span>` : ''}</div><div class="q-desc">${esc(a.description)}</div></div>
      ${rec.claimed ? '<span class="chip">Claimed</span>' : claimable ? `<button class="btn btn-sm" data-act="claim-achievement" data-id="${a.id}">${icon('medal')} Claim</button>` : `<span class="chip">${fmt(rec.progress)} / ${fmt(a.target)}</span>`}
    </div>
    ${bar((rec.progress / a.target) * 100, done ? '' : 'gold')}
    <div class="reward-chips">${rewardChips(reward)}</div>
  </div>`;
}

export function renderQuestsPanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const now = Date.now();
  const all = game.listActiveQuests(now);
  const ready = (kind: ActiveQuestView['kind']) => all.filter((q) => q.kind === kind && !q.claimed && q.progress >= q.def.target).length;
  const events = game.activeEventDefs(now);
  game.refreshAchievements(now);
  const claimedAch = ACHIEVEMENTS.filter((a) => game.state.achievements[a.id]?.claimed);
  const claimedTotal = all.filter((q) => q.claimed).length + claimedAch.length;
  const tabs: { id: string; label: string }[] = [
    { id: 'story', label: `Story${ready('story') ? ` (${ready('story')})` : ''}` },
    { id: 'daily', label: `Daily${ready('daily') ? ` (${ready('daily')})` : ''}` },
    { id: 'weekly', label: `Weekly${ready('weekly') ? ` (${ready('weekly')})` : ''}` },
    { id: 'achievements', label: 'Achievements' },
  ];
  if (events.length) tabs.push({ id: 'event', label: `Festival${ready('event') ? ` (${ready('event')})` : ''}` });
  tabs.push({ id: 'claimed', label: `Claimed${claimedTotal ? ` (${claimedTotal})` : ''}` });
  if (s.questsTab === 'event' && events.length === 0) s.questsTab = 'story';
  const tabsHtmlStr = tabsHtml(s.questsTab, tabs, 'quests-tab');
  const claimedNote = `<div style="margin-top:6px">Claimed quests move to the <b>Claimed</b> tab.</div>`;

  if (s.questsTab === 'story') {
    const storyAll = all.filter((q) => q.kind === 'story');
    const list = sortQuests(storyAll.filter((q) => !q.claimed));
    const rows = list.length
      ? `<div class="stack">${list.map((q) => questRowHtml(ctx, q)).join('')}</div>`
      : emptyState('check', 'All story quests claimed!', 'More story quests arrive in future updates.');
    return tabsHtmlStr + `<div class="note-box" style="margin-bottom:10px">${icon('map')} Story quests guide you through Helios. Claim finished quests for coins, gems and XP. <b>${storyAll.filter((q) => q.claimed).length}/${storyAll.length}</b> complete.${claimedNote}</div>${rows}`;
  }
  if (s.questsTab === 'daily') {
    const list = sortQuests(all.filter((q) => q.kind === 'daily' && !q.claimed));
    const rows = list.length
      ? `<div class="stack">${list.map((q) => questRowHtml(ctx, q)).join('')}</div>`
      : emptyState('sunrise', 'All daily quests claimed!', 'Three fresh daily challenges arrive at midnight.');
    return tabsHtmlStr + `<div class="note-box" style="margin-bottom:10px">${icon('sunrise')} Three fresh daily challenges every day. They reset at midnight (your local date).${claimedNote}</div>${rows}`;
  }
  if (s.questsTab === 'weekly') {
    const list = sortQuests(all.filter((q) => q.kind === 'weekly' && !q.claimed));
    const rows = list.length
      ? `<div class="stack">${list.map((q) => questRowHtml(ctx, q)).join('')}</div>`
      : emptyState('calendar', 'All weekly quests claimed!', 'New weekly challenges arrive every Monday.');
    return tabsHtmlStr + `<div class="note-box" style="margin-bottom:10px">${icon('calendar')} Weekly challenges reset every Monday. Bigger rewards for a full week of play.${claimedNote}</div>${rows}`;
  }
  if (s.questsTab === 'event') {
    const chunks = events.map((ev) => {
      const list = sortQuests(all.filter((q) => q.kind === 'event' && q.eventId === ev.id && !q.claimed));
      if (!list.length) return '';
      return `<div class="section-title">${icon(ev.currencyIcon)} ${esc(ev.name)}</div><div class="stack">${list.map((q) => questRowHtml(ctx, q, { name: ev.currencyName, icon: ev.currencyIcon })).join('')}</div>`;
    }).join('');
    return tabsHtmlStr + `<div class="note-box" style="margin-bottom:10px">${icon('spark')} Festival quests are live during the event.${claimedNote}</div>` + (chunks || emptyState('spark', 'All festival quests claimed!', 'Come back when the next festival starts.'));
  }
  if (s.questsTab === 'claimed') {
    const claimedQuests = all.filter((q) => q.claimed);
    const groups: { title: string; glyph: string; rows: string[] }[] = [];
    const addGroup = (title: string, glyph: string, list: ActiveQuestView[], currency?: { name: string; icon: string }) => {
      if (list.length) groups.push({ title, glyph, rows: list.map((q) => questRowHtml(ctx, q, currency)) });
    };
    addGroup('Story', 'map', claimedQuests.filter((q) => q.kind === 'story'));
    addGroup('Daily', 'sunrise', claimedQuests.filter((q) => q.kind === 'daily'));
    addGroup('Weekly', 'calendar', claimedQuests.filter((q) => q.kind === 'weekly'));
    for (const ev of events) addGroup(ev.name, ev.currencyIcon, claimedQuests.filter((q) => q.kind === 'event' && q.eventId === ev.id), { name: ev.currencyName, icon: ev.currencyIcon });
    if (claimedAch.length) groups.push({ title: 'Achievements', glyph: 'medal', rows: claimedAch.map((a) => achievementRowHtml(a, game.state.achievements[a.id])) });
    if (!groups.length) return tabsHtmlStr + emptyState('gift', 'Nothing claimed yet', 'Finish a quest and claim its reward. It will move here.');
    return tabsHtmlStr + `<div class="note-box" style="margin-bottom:10px">${icon('check')} Quests and achievements you have claimed. They stay here for your record.</div>` + groups.map((g) => `<div class="section-title">${icon(g.glyph)} ${esc(g.title)}</div><div class="stack">${g.rows.join('')}</div>`).join('');
  }
  // achievements
  const achList = ACHIEVEMENTS.map((a) => ({ a, rec: game.state.achievements[a.id] ?? { progress: 0, claimed: false } }))
    .filter((x) => !x.rec.claimed)
    .sort((x, y) => Number(y.rec.progress >= y.a.target) - Number(x.rec.progress >= x.a.target));
  const rows = achList.length
    ? `<div class="stack">${achList.map((x) => achievementRowHtml(x.a, x.rec)).join('')}</div>`
    : emptyState('medal', 'All achievements claimed!', 'Every achievement is done. Great work, Conductor!');
  return tabsHtmlStr + `<div class="note-box warm" style="margin-bottom:10px">${icon('medal')} Achievements are permanent. Claim them for <b>stars (★)</b> — spend stars in the Market's Star Stall. You have <b>${fmt(game.state.resources.stars)} ★</b>.${claimedNote}</div>${rows}`;
}

// ------------------------------------------------------------------ music mixer

export const ALL_THEMES: { id: MusicThemeId; name: string; icon: string; blurb: string }[] = [
  { id: 'tropical', name: 'Tropical', icon: 'theme-tropical', blurb: 'Sunny marimbas and congas' },
  { id: 'orchestral', name: 'Orchestral', icon: 'theme-orchestral', blurb: 'Sweeping strings and brass' },
  { id: 'electronic', name: 'Electronic', icon: 'theme-electronic', blurb: 'Four-on-the-floor and arps' },
  { id: 'jazz', name: 'Jazz', icon: 'theme-jazz', blurb: 'Swung brushes and walking bass' },
  { id: 'rock', name: 'Rock', icon: 'theme-rock', blurb: 'Driving drums and power chords' },
  { id: 'ambient', name: 'Ambient', icon: 'theme-ambient', blurb: 'Soft pads and distant bells' },
  { id: 'tribal', name: 'Tribal', icon: 'theme-tribal', blurb: 'Hand drums and earthy grooves' },
  { id: 'futuristic', name: 'Futuristic', icon: 'theme-futuristic', blurb: 'Glassy synths and gated arps' },
  { id: 'classical', name: 'Classical', icon: 'theme-classical', blurb: 'Plucked arpeggios and strings' },
  { id: 'experimental', name: 'Experimental', icon: 'theme-experimental', blurb: 'Glitchy, curious textures' },
];


export function renderMusicTip(ctx: SheetCtx): string {
  void ctx;
  return '';
}

export function themeName(id: string): string {
  return ALL_THEMES.find((t) => t.id === id)?.name ?? id;
}

export function eventList() {
  return EVENTS;
}

export function foodCount(ctx: SheetCtx, id: string): number {
  return ctx.game.state.foods[id] ?? 0;
}

export function foodDef(id: string) {
  return FOODS[id];
}

export function nextXpLabel(ctx: SheetCtx): string {
  const { game } = ctx;
  return `${fmt(game.state.playerXp)} / ${fmt(R.playerXpForNext(game.state.playerLevel))} XP`;
}

export function creatureThumb(id: string): string {
  return creatureOrb(id, 'lg');
}

export function rarityLine(id: string): string {
  const def = CREATURES[id];
  return def ? rarityStars(def.rarity) : '';
}
