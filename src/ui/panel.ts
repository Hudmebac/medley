import type { Game } from '../game/game';
import type { PanelId, UiState } from './uistate';
import { esc } from './helpers';
import { icon } from './icons';

export interface SheetCtx {
  game: Game;
  s: UiState;
}

export const PANEL_META: Record<Exclude<PanelId, null>, { title: string; icon: string }> = {
  islands: { title: 'Islands', icon: 'island' },
  creatures: { title: 'Creatures', icon: 'creatures' },
  breed: { title: 'Breeding', icon: 'breed' },
  build: { title: 'Build', icon: 'build' },
  market: { title: 'Market', icon: 'cart' },
  quests: { title: 'Quests', icon: 'quests' },
  music: { title: 'Sounds', icon: 'sounds' },
  events: { title: 'Events', icon: 'spark' },
  circle: { title: 'Helios Circle', icon: 'globe' },
  settings: { title: 'Settings', icon: 'gear' },
  more: { title: 'More', icon: 'more' },
};

export function panelFrame(panel: Exclude<PanelId, null>, subtitle: string, body: string): string {
  const meta = PANEL_META[panel];
  return `
  <div class="panel-backdrop" data-act="close-panel"></div>
  <section class="panel" role="dialog" aria-label="${esc(meta.title)}" data-panel="${panel}">
    <header class="panel-head">
      <div class="ph-icon">${icon(meta.icon)}</div>
      <div class="grow">
        <div class="panel-title">${esc(meta.title)}</div>
        <div class="panel-sub">${subtitle}</div>
      </div>
      <button class="icon-btn" data-act="close-panel" aria-label="Close panel" title="Close (Esc)">${icon('close')}</button>
    </header>
    <div class="panel-body" id="panel-body">${body}</div>
  </section>`;
}

export function tabsHtml(active: string, tabs: { id: string; label: string }[], act: string, badge?: Record<string, string>): string {
  return `<div class="tabs" role="tablist">${tabs
    .map((t) => `<button class="tab ${t.id === active ? 'active' : ''}" role="tab" aria-selected="${t.id === active}" data-act="${act}" data-id="${esc(t.id)}">${t.label}${badge?.[t.id] ? ` <span class="badge ${badge[t.id] === 'ready' ? 'ready' : ''}" style="position:static;margin-left:4px">${esc(badge[t.id])}</span>` : ''}</button>`)
    .join('')}</div>`;
}

export function emptyState(glyph: string, title: string, text: string, action = ''): string {
  return `<div class="card center" style="padding:26px 14px">
    <div style="font-size:2.4em;line-height:1.1">${glyph.startsWith('<svg') ? glyph : icon(glyph)}</div>
    <div class="card-title" style="margin-top:6px;font-family:var(--font-display);font-size:1.15em">${esc(title)}</div>
    <div class="card-desc">${text}</div>
    ${action ? `<div style="margin-top:12px">${action}</div>` : ''}
  </div>`;
}

export function listReward(reward: Record<string, unknown>): string {
  return Object.entries(reward).filter(([, v]) => v).map(([k, v]) => `<span class="reward">${esc(k)}: ${esc(v)}</span>`).join('');
}
