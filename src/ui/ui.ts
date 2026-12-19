import type { CreatureDef, IslandId, MusicThemeId, VoiceId } from '../core/types';
import type { Game, OfflineSummary } from '../game/game';
import { countUnclaimedQuests } from '../game/rules';
import { BUILDINGS } from '../data/buildings';
import { CREATURES, CREATURE_LIST } from '../data/creatures';
import { ELEMENTS } from '../data/elements';
import { ISLANDS } from '../data/islands';
import { CIRCLE } from '../data/social';
import { isVoiceId } from '../data/voices';
import { isHarmonySetting } from '../data/harmony';
import { discoverBonusCoins, discoverBonusGems } from '../data/breeding';
import { createUiState, type PanelId, type UiState } from './uistate';
import { PANEL_META, panelFrame, type SheetCtx } from './panel';
import {
  NAV_ITEMS, TUTORIAL_STEPS, renderCamPad, renderHudTop, renderNav, renderPlacementBanner, renderSelectionSheet, renderTutorialBox, type HudCtx,
} from './ui-hud';
import {
  renderCreaturesPanel, renderCreatureDetail, renderBreedPanel,
} from './sheet-creatures';
import { renderBuildPanel, renderIslandsPanel, renderMarketPanel } from './sheet-world';
import { renderEventsPanel, renderCirclePanel, renderSettingsPanel, renderMorePanel } from './sheet-social';
import { midiName, renderQuestsPanel } from './sheet-quests-music';
import { renderMusicPanel } from './music-panel';
import { creatureName, elementChips, esc, fmt, fmtTime, rarityStars, rewardChips } from './helpers';
import { creaturePortrait, mixColor } from './characterArt';
import { icon } from './icons';

const TITLE_BG = `
  <div class="title-bg" aria-hidden="true">
    <span class="tb-aurora tb-aurora-1"></span><span class="tb-aurora tb-aurora-2"></span>
    <span class="tb-orb tb-orb-1"></span><span class="tb-orb tb-orb-2"></span><span class="tb-orb tb-orb-3"></span><span class="tb-orb tb-orb-4"></span>
    <span class="tb-cloud tb-cloud-1"></span><span class="tb-cloud tb-cloud-2"></span><span class="tb-cloud tb-cloud-3"></span>
    <span class="tb-isle tb-isle-1"></span><span class="tb-isle tb-isle-2"></span><span class="tb-isle tb-isle-3"></span>
    <span class="tb-float tb-float-1"></span><span class="tb-float tb-float-2"></span>
    <span class="tb-glow tb-glow-1"></span><span class="tb-glow tb-glow-2"></span>
  </div>`;

export class Ui {
  readonly game: Game;
  s: UiState = createUiState();
  private roots: Record<string, HTMLElement> = {};
  private lastSnap: { paused: boolean; bar: number } | null = null;
  private lastHudKey = '';
  private lastBannerHtml = '';
  private lastNavHtml = '';
  private lastPanelHtml = '';
  private lastPanelId: PanelId = null;
  private lastOverlayHtml = '';
  private lastTitleHtml = '';
  private lastTutorialHtml = '';
  private lastSheetHtml = '';
  private lastCamHtml = '';
  private hoverTip: HTMLElement | null = null;
  private hoverTipKey = '';
  private scrollMemory: Record<string, number> = {};
  private starting = false;

  constructor(game: Game) {
    this.game = game;
  }

  // ------------------------------------------------------------------ mount

  mount(): void {
    const ui = document.getElementById('ui');
    if (!ui) throw new Error('Missing #ui root');
    ui.innerHTML = `
      <div id="toast-root" class="toast-root" aria-live="polite"></div>
      <div id="title-root"></div>
      <div id="hud-root" class="hidden">
        <div id="hud-top-root"></div>
        <div id="banner-root"></div>
        <div id="sheet-root"></div>
        <div id="tutorial-root"></div>
        <div id="cam-root"></div>
        <div id="nav-root"></div>
      </div>
      <div id="panel-root"></div>
      <div id="overlay-root"></div>
      <div id="hover-tip" class="hover-tip" hidden></div>`;
    for (const id of ['toast-root', 'title-root', 'hud-root', 'hud-top-root', 'banner-root', 'sheet-root', 'tutorial-root', 'cam-root', 'nav-root', 'panel-root', 'overlay-root']) {
      this.roots[id] = document.getElementById(id) as HTMLElement;
    }
    document.addEventListener('click', this.onClick);
    document.addEventListener('input', this.onInput);
    document.addEventListener('change', this.onChange);
    document.addEventListener('keydown', this.onKeyDown);
    this.game.events.on('state', () => this.onState());
    this.game.events.on('toast', (t) => this.showToast(t.text, t.kind, t.icon));
    this.game.events.on('discovery', (d) => this.onDiscovery(d.speciesId, d.creatureUid));
    this.hoverTip = document.getElementById('hover-tip');
    this.game.events.on('hover:creature', (h) => this.showHoverTip(h));
    this.game.events.on('music:snapshot', (snap) => {
      const prev = this.lastSnap;
      this.lastSnap = { paused: snap.paused, bar: snap.bar };
      if (!prev || prev.paused !== snap.paused) this.renderHud(true);
    });
    this.renderTitle();
  }

  private ctx(): SheetCtx & HudCtx {
    return { game: this.game, s: this.s };
  }

  // ------------------------------------------------------------------ title screen

  renderTitle(): void {
    if (this.s.titleHidden || this.game.started) {
      if (this.roots['title-root'].innerHTML !== '') this.roots['title-root'].innerHTML = '';
      this.lastTitleHtml = '';
      return;
    }
    const g = this.game;
    const hasSave = g.hasSave();
    const cast = `<div class="title-cast" aria-hidden="true">
        <div class="tc tc-pipmoss">${creaturePortrait('pipmoss')}</div>
        <div class="tc tc-ripplet">${creaturePortrait('ripplet')}</div>
        <div class="tc tc-cindercub">${creaturePortrait('cindercub')}</div>
        <div class="tc tc-thumpot">${creaturePortrait('thumpot')}</div>
        <div class="tc tc-lumoth">${creaturePortrait('lumoth')}</div>
      </div>
      <div class="title-notes" aria-hidden="true">
        <span class="tn tn-1">${icon('note')}</span><span class="tn tn-2">${icon('note')}</span>
        <span class="tn tn-3">${icon('note')}</span><span class="tn tn-4">${icon('note')}</span>
      </div>`;
    const html = `<div class="title-screen">
      ${TITLE_BG}
      ${cast}
      <div class="title-left"></div>
      <div class="title-logo">
        <div class="title-eyebrow"><span class="te-dot"></span> An original musical creature adventure</div>
        <div class="title-sun" aria-hidden="true"></div>
        <div class="title-name">HELIOS</div>
        <div class="title-sub">Medley</div>
        <div class="title-tag">Every creature has a voice. Every island has a song.</div>
        <div class="title-stats">
          <span class="title-stat">${icon('creatures')} ${CREATURE_LIST.length} creatures</span>
          <span class="title-stat">${icon('island')} 10 singing islands</span>
          <span class="title-stat">${icon('note')} 33 voices</span>
        </div>
      </div>
      <div class="title-menu">
        ${hasSave ? `<button class="btn btn-lg" data-act="title-continue">${icon('play')} Continue your song</button>` : ''}
        <button class="btn btn-lg ${hasSave ? 'btn-ghost' : ''}" data-act="title-new">${icon('sprout')} ${hasSave ? 'Start a new journey' : 'Begin your journey'}</button>
        <div class="title-links center" style="justify-content:center">
          <button data-act="title-howto">How to play</button>
          <button data-act="title-credits">About &amp; credits</button>
        </div>
      </div>
      <div class="title-foot">An original creature collection, breeding &amp; music game · v0.9.0 “First Light”<br/>Use headphones or speakers for the full layered soundtrack ${icon('wave')}</div>
    </div>`;
    if (html !== this.lastTitleHtml) {
      this.lastTitleHtml = html;
      this.roots['title-root'].innerHTML = html;
    }
  }

  private async startGameFlow(mode: 'new' | 'continue'): Promise<void> {
    if (this.starting) return;
    this.starting = true;
    try {
      // Unlock audio inside the click gesture as early as possible.
      const unlockPromise = this.game.audio.unlock().catch(() => undefined);
      const summary = mode === 'new' ? await this.game.newGame() : await this.game.continueGame();
      this.s.titleHidden = true;
      this.roots['title-root'].innerHTML = '';
      this.lastTitleHtml = '';
      this.roots['hud-root'].classList.remove('hidden');
      document.getElementById('boot')?.classList.add('hidden');
      await unlockPromise;
      this.s.panel = null;
      this.s.creatureDetail = null;
      this.lastHudKey = '';
      this.lastBannerHtml = '';
      this.lastNavHtml = '';
      this.lastPanelHtml = '';
      this.renderAll();
      this.game.renderer.flyIn();
      await this.game.unlockAudio();
      if (mode === 'continue' && summary.seconds >= 30) {
        this.s.offline = summary;
        this.renderOverlay();
      }
      if (mode === 'new') {
        this.showToast('Welcome to Verdant Valley! Your island is alive.', 'good', `${icon('el-nature')}`);
      }
      this.game.saveNow();
    } catch (err) {
      console.error('[Helios] Failed to start game', err);
      this.showToast('Something went wrong while starting. Please reload the page.', 'bad');
    } finally {
      this.starting = false;
    }
  }

  // ------------------------------------------------------------------ render pipeline

  renderAll(): void {
    this.renderTitle();
    this.renderHud(true);
    this.renderPanel(true);
    this.renderOverlay();
  }

  private onState(): void {
    if (!this.game.started) return;
    const ae = document.activeElement as HTMLElement | null;
    const ui = document.getElementById('ui');
    const focusedInput = !!ae && !!ui && ui.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT');
    if (focusedInput) return; // do not destroy inputs while the player is typing or dragging
    this.renderHud(true);
    if (this.s.panel) this.renderPanel(false);
    this.updateTutorialState();
  }

  private renderHud(includeSheet: boolean): void {
    if (!this.game.started || this.s.titleHidden === false) return;
    const ctx = this.ctx();
    const pending = this.game.pendingIslandCoins();
    const topHtml = renderHudTop(ctx, pending, this.lastSnap);
    const key = topHtml + '|' + pending;
    if (key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.roots['hud-top-root'].innerHTML = topHtml;
    }
    const bannerHtml = renderPlacementBanner(ctx);
    if (bannerHtml !== this.lastBannerHtml) {
      this.lastBannerHtml = bannerHtml;
      this.roots['banner-root'].innerHTML = bannerHtml;
    }
    const navHtml = renderNav(ctx);
    if (navHtml !== this.lastNavHtml) {
      this.lastNavHtml = navHtml;
      this.roots['nav-root'].innerHTML = navHtml;
      // On narrow screens the dock scrolls sideways: keep the active button in view.
      const dock = this.roots['nav-root'].querySelector('.nav-dock') as HTMLElement | null;
      const activeBtn = dock?.querySelector('.nav-btn.active') as HTMLElement | null;
      if (dock && activeBtn && dock.scrollWidth > dock.clientWidth + 4) {
        dock.scrollLeft = Math.max(0, activeBtn.offsetLeft - (dock.clientWidth - activeBtn.offsetWidth) / 2);
      }
    }
    if (includeSheet) {
      const sheetHtml = renderSelectionSheet(ctx);
      if (sheetHtml !== this.lastSheetHtml) {
        const sheetRoot = this.roots['sheet-root'];
        const prevSheet = sheetRoot.querySelector('.sheet') as HTMLElement | null;
        const prevScroll = prevSheet ? prevSheet.scrollTop : 0;
        this.lastSheetHtml = sheetHtml;
        sheetRoot.innerHTML = sheetHtml;
        const newSheet = sheetRoot.querySelector('.sheet') as HTMLElement | null;
        if (newSheet && prevSheet) {
          // Same card, new text (for example a countdown): keep it still, do not replay the open animation.
          newSheet.classList.add('still');
          if (prevScroll > 0) newSheet.scrollTop = prevScroll;
        }
        document.body.classList.toggle('has-sheet', sheetHtml !== '');
      }
    }
    const tutHtml = renderTutorialBox(ctx);
    if (tutHtml !== this.lastTutorialHtml) {
      this.lastTutorialHtml = tutHtml;
      this.roots['tutorial-root'].innerHTML = tutHtml;
    }
    const camHtml = renderCamPad(ctx);
    if (camHtml !== this.lastCamHtml) {
      this.lastCamHtml = camHtml;
      this.roots['cam-root'].innerHTML = camHtml;
    }
  }

  private panelSubtitle(panel: Exclude<PanelId, null>): string {
    const g = this.game;
    const now = Date.now();
    switch (panel) {
      case 'islands': return `${esc(ISLANDS[g.state.activeIsland].name)} · ${Object.values(g.state.islands).filter((i) => i.discovered).length}/10 islands discovered`;
      case 'creatures': return `${Object.keys(g.state.creatures).length} creatures · ${Object.keys(g.state.discovered).length}/${CREATURE_LIST.length} species discovered`;
      case 'breed': return 'Pair any two creatures, even two of a kind, to compose a new voice';
      case 'build': return `${esc(ISLANDS[g.state.activeIsland].name)} · Conductor level ${g.state.playerLevel} · ${icon('coin')} ${fmt(g.state.resources.coins)}`;
      case 'market': return 'Eggs, food, star trades and skins';
      case 'quests': {
        const ready = countUnclaimedQuests(g.listActiveQuests(now));
        return ready ? `${ready} reward${ready === 1 ? '' : 's'} ready to claim!` : 'Story, daily and weekly goals';
      }
      case 'music': {
        const st = g.currentStyle();
        return `${esc(st.name)} · ${esc(st.theme)} · ${g.islandBpm()} BPM`;
      }
      case 'events': {
        const ev = g.activeEventDefs(now)[0];
        return ev ? `${esc(ev.name)} · live now` : 'Festival calendar';
      }
      case 'circle': return `${CIRCLE.length} composers in the circle · listen, rate & gift`;
      case 'settings': return 'Audio, graphics, accessibility & save data';
      case 'more': return 'Market, events, Circle and settings';
    }
  }

  private panelBody(panel: Exclude<PanelId, null>): string {
    const ctx = this.ctx();
    switch (panel) {
      case 'islands': return renderIslandsPanel(ctx);
      case 'creatures': return renderCreaturesPanel(ctx);
      case 'breed': return renderBreedPanel(ctx);
      case 'build': return renderBuildPanel(ctx);
      case 'market': return renderMarketPanel(ctx);
      case 'quests': return renderQuestsPanel(ctx);
      case 'music': return renderMusicPanel(ctx);
      case 'events': return renderEventsPanel(ctx);
      case 'circle': return renderCirclePanel(ctx);
      case 'settings': return renderSettingsPanel(ctx);
      case 'more': return renderMorePanel(ctx);
    }
  }

  /** Name and level tag that follows the mouse over a creature on the island. */
  private showHoverTip(hit: { uid: string; x: number; y: number } | null): void {
    const tip = this.hoverTip;
    if (!tip) return;
    const c = hit ? this.game.state.creatures[hit.uid] : null;
    if (!hit || !c || this.s.panel || this.s.confirm || this.s.prompt || this.game.placement) {
      this.hideHoverTip();
      return;
    }
    const key = `${hit.uid}|${c.level}|${creatureName(c)}`;
    if (key !== this.hoverTipKey) {
      this.hoverTipKey = key;
      tip.innerHTML = `<span class="hover-tip-name">${esc(creatureName(c))}</span><span class="hover-tip-lv">Lv ${c.level}</span>`;
    }
    tip.hidden = false;
    const pad = 8;
    const w = tip.offsetWidth || 120;
    const h = tip.offsetHeight || 30;
    tip.style.left = `${Math.max(pad, Math.min(window.innerWidth - w - pad, hit.x + 14))}px`;
    tip.style.top = `${Math.max(pad, Math.min(window.innerHeight - h - pad, hit.y + 18))}px`;
  }

  private hideHoverTip(): void {
    if (this.hoverTip && !this.hoverTip.hidden) this.hoverTip.hidden = true;
    this.hoverTipKey = '';
  }

  private renderPanel(force: boolean): void {
    const panel = this.s.panel;
    const root = this.roots['panel-root'];
    if (panel) this.hideHoverTip();
    if (!panel) {
      if (root.innerHTML !== '') { root.innerHTML = ''; this.lastPanelHtml = ''; this.lastPanelId = null; this.lastSheetHtml = 'x'; document.body.classList.remove('has-sheet'); }
      return;
    }
    let body = '';
    try {
      body = this.panelBody(panel);
    } catch (err) {
      console.error('[Helios] Panel render failed', err);
      body = `<div class="note-box warm">This panel hit a problem. Your save is safe. Try closing and reopening it.</div>`;
    }
    const html = panelFrame(panel, this.panelSubtitle(panel), body);
    if (!force && html === this.lastPanelHtml) return;
    const prevBody = root.querySelector('#panel-body') as HTMLElement | null;
    const samePanel = this.lastPanelId === panel && !!root.querySelector('.panel');
    if (prevBody && samePanel) this.scrollMemory[panel] = prevBody.scrollTop;
    this.lastPanelHtml = html;
    this.lastPanelId = panel;
    root.innerHTML = html;
    if (samePanel) {
      // Same panel, new text (for example a breeding countdown): do not replay the slide-in animation.
      root.querySelectorAll('.panel, .panel-backdrop').forEach((el) => el.classList.add('still'));
    }
    const newBody = root.querySelector('#panel-body') as HTMLElement | null;
    if (newBody && this.scrollMemory[panel]) newBody.scrollTop = this.scrollMemory[panel];
  }

  refreshPanel(): void {
    this.renderPanel(true);
  }

  // ------------------------------------------------------------------ overlays

  private renderOverlay(): void {
    const s = this.s;
    const g = this.game;
    let html = '';
    if (s.prompt || s.confirm) this.hideHoverTip();
    if (s.prompt) {
      const p = s.prompt;
      html = `<div class="overlay"><div class="modal" role="dialog" aria-label="${esc(p.title)}">
        <div class="modal-title">${esc(p.title)}</div>
        <label class="field-label" for="prompt-input">${esc(p.label)}</label>
        <input class="input" id="prompt-input" maxlength="${p.maxLength}" value="${esc(p.value)}" />
        <div class="modal-actions"><button class="btn btn-ghost" data-act="prompt-cancel">Cancel</button><button class="btn" data-act="prompt-ok">${esc(p.ok)}</button></div>
      </div></div>`;
    } else if (s.confirm) {
      const c = s.confirm;
      html = `<div class="overlay"><div class="modal" role="dialog" aria-label="${esc(c.title)}">
        <div class="modal-title">${esc(c.title)}</div>
        <p class="muted">${esc(c.text)}</p>
        <div class="modal-actions"><button class="btn btn-ghost" data-act="confirm-no">Cancel</button><button class="btn ${c.yes.toLowerCase().includes('reset') || c.yes.toLowerCase().includes('delete') || c.yes.toLowerCase().includes('release') ? 'btn-danger' : ''}" data-act="confirm-yes">${esc(c.yes)}</button></div>
      </div></div>`;
    } else if (s.discovery) {
      html = this.discoveryHtml(s.discovery.speciesId, s.discovery.creatureUid, s.discovery.isNew);
    } else if (s.offline) {
      html = this.offlineHtml(s.offline);
    } else if (s.info) {
      html = `<div class="overlay"><div class="modal" role="dialog" aria-label="${esc(s.info.title)}">
        <div class="modal-title">${esc(s.info.title)}</div>
        <div class="card-desc" style="font-size:0.93em;line-height:1.55">${s.info.html}</div>
        <div class="modal-actions"><button class="btn" data-act="info-close">Got it</button></div>
      </div></div>`;
    }
    if (html !== this.lastOverlayHtml) {
      this.lastOverlayHtml = html;
      this.roots['overlay-root'].innerHTML = html;
      const el = document.getElementById('prompt-input') as HTMLInputElement | null;
      if (el) { el.focus(); el.select(); }
    }
  }

  private discoveryHtml(speciesId: string, creatureUid: string, isNew: boolean): string {
    const def = CREATURES[speciesId];
    if (!def) return '';
    const m = def.model;
    const skinId = this.game.state.creatures[creatureUid]?.skinId;
    const skin = skinId ? def.skins?.find((s) => s.id === skinId) : undefined;
    const body = skin?.bodyColor ?? m.bodyColor;
    const accent = skin?.accentColor ?? m.accentColor;
    const orbBg = `background: radial-gradient(circle at 34% 28%, rgba(255,255,255,.75), transparent 55%), linear-gradient(160deg, ${mixColor(body, '#fff8ec', 0.68)} 0%, ${mixColor(accent, '#efe4ff', 0.76)} 100%); box-shadow: inset 0 0 0 4px ${mixColor(accent, '#ffffff', 0.35)}dd, 0 0 60px ${mixColor(body, '#ffffff', 0.45)}aa, 0 16px 30px rgba(0,0,0,.4);`;
    const portrait = creaturePortrait(speciesId, skinId);
    const onIsland = this.game.island().assignments[creatureUid] || false;
    void onIsland;
    return `<div class="overlay"><div class="discovery ${isNew ? '' : 'duplicate'}" role="dialog" aria-label="${esc(def.name)}">
      <div class="rays"></div>
      <span class="ribbon">${isNew ? `${icon('spark')} New Discovery! ${icon('spark')}` : `${icon('spark')} A New Friend!`}</span>
      <div class="disc-orb" style="${orbBg}">${portrait}</div>
      <div class="disc-name">${esc(def.name)}</div>
      <div class="disc-title">${esc(def.title)} · ${esc(def.species)}</div>
      <div class="row wrap" style="justify-content:center;gap:5px;margin-top:8px">${elementChips(def.elements)} ${rarityStars(def.rarity)}</div>
      <div class="disc-desc">${isNew ? esc(def.description) : `${esc(def.name)} is eager to sing with your choir. Give it a habitat home to hear its voice in the mix!`}</div>
      ${isNew ? `<div class="reward-chips" style="justify-content:center;margin-bottom:12px">
        <span class="reward">${icon('coin')} +${fmt(discoverBonusCoins(def))} discovery bonus</span>
        <span class="reward">${icon('gem')} +${discoverBonusGems(def)}</span>
        <span class="reward">${esc(def.music.role)} voice</span>
      </div>` : ''}
      <div class="row wrap" style="justify-content:center;gap:8px">
        <button class="btn btn-ghost" data-act="discovery-audition" data-id="${creatureUid}">${icon('wave')} ${isNew ? 'Hear its voice' : 'Sing a note'}</button>
        <button class="btn btn-lg" data-act="discovery-close" data-id="${creatureUid}">${isNew ? 'Welcome home!' : 'Lovely!'}</button>
      </div>
    </div></div>`;
  }

  private offlineHtml(o: OfflineSummary): string {
    return `<div class="overlay"><div class="modal welcome-back" role="dialog" aria-label="Welcome back">
      <div class="wb-ico">${icon('sunrise')}</div>
      <div class="modal-title">Welcome back, Conductor!</div>
      <p class="muted">You were away for <b>${esc(fmtTime(o.seconds))}</b>. Your island kept singing. (Offline earnings are capped at 8 hours.)</p>
      <div class="wb-grid">
        <div class="wb-cell"><b>${icon('coin')} ${fmt(o.coinsWaiting)}</b><span>coins waiting</span></div>
        <div class="wb-cell"><b>${icon('egg')} ${o.eggsReady}</b><span>eggs ready</span></div>
        <div class="wb-cell"><b>${icon('basket')} ${o.foodReady}</b><span>plots ready</span></div>
      </div>
      <div class="row wrap" style="justify-content:center;gap:8px">
        <button class="btn btn-ghost" data-act="offline-close">Look around first</button>
        <button class="btn btn-lg" data-act="offline-collect">${icon('coin')} Collect ${fmt(o.coinsWaiting)}</button>
      </div>
    </div></div>`;
  }

  private onDiscovery(speciesId: string, creatureUid: string): void {
    const isNew = this.game.lastDiscoveryNew;
    // Close any open panel so the creature reveal is front and centre.
    this.s.panel = null;
    this.s.creatureDetail = null;
    this.s.foodPickerFor = null;
    this.s.assignPickerFor = null;
    this.s.discovery = { speciesId, creatureUid, isNew };
    this.lastPanelHtml = '';
    this.roots['panel-root'].innerHTML = '';
    this.game.select(null);
    const onStage = this.game.island().assignments[creatureUid] && BUILDINGS ? true : false;
    if (onStage) {
      this.game.showcaseCreature(creatureUid);
      this.game.renderer.react(creatureUid, 'celebrate');
    }
    try { this.game.audio.playSfx(isNew ? 'discover' : 'hatch'); } catch { /* ignore */ }
    this.renderOverlay();
    this.renderHud(true);
  }

  private closeDiscovery(): void {
    const d = this.s.discovery;
    this.s.discovery = null;
    this.game.showcaseCreature(null);
    this.renderOverlay();
    this.renderHud(true);
    this.updateTutorialState();
    void d;
  }

  // ------------------------------------------------------------------ toasts

  showToast(text: string, kind: 'info' | 'good' | 'warn' | 'bad' | 'discovery' = 'info', iconName?: string): void {
    const root = this.roots['toast-root'];
    if (!root) return;
    // Collapse duplicates of the same text that are still on screen.
    for (const el of Array.from(root.children) as HTMLElement[]) {
      if (el.dataset.text === text) return;
    }
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.dataset.text = text;
    const ico = iconName ? (iconName.startsWith('<svg') ? iconName : icon(iconName)) : '';
    el.innerHTML = `${ico ? `<span class="toast-ico">${ico}</span>` : ''}<span>${esc(text)}</span>`;
    root.appendChild(el);
    while (root.children.length > 4) root.removeChild(root.firstElementChild as Element);
    window.setTimeout(() => { el.remove(); }, 3500);
  }

  // ------------------------------------------------------------------ tutorial

  private updateTutorialState(): void {
    const tut = this.game.state.tutorial;
    if (tut.done || tut.skipped) return;
    const steps = TUTORIAL_STEPS;
    let idx = Math.max(0, Math.min(steps.length - 1, tut.step));
    let changed = false;
    while (idx < steps.length - 1 && steps[idx].completed(this.game)) { idx++; changed = true; }
    if (changed && idx !== tut.step) {
      tut.step = idx;
      this.renderHud(true);
    }
  }

  // ------------------------------------------------------------------ dom events

  private onClick = (ev: MouseEvent): void => {
    const target = ev.target as HTMLElement | null;
    const el = target?.closest?.('[data-act]') as HTMLElement | null;
    if (el) {
      if ((el as HTMLButtonElement).disabled) return;
      ev.preventDefault();
      void this.handleAction(el.dataset.act || '', el.dataset);
      return;
    }
    const tog = target?.closest?.('[data-toggle]') as HTMLElement | null;
    if (tog) {
      ev.preventDefault();
      this.handleToggle(tog.dataset.toggle || '');
    }
  };

  /** Settings switches (role="switch" with data-toggle). */
  private handleToggle(key: string): void {
    const g = this.game;
    const st = g.state.settings;
    if (key === 'reducedMotion' || key === 'showParticles' || key === 'largeText' || key === 'highContrast' || key === 'hints') {
      g.updateSettings({ [key]: !st[key] });
      g.audio.playSfx('click');
      this.renderAll();
    }
  }

  private onInput = (ev: Event): void => {
    const el = ev.target as HTMLInputElement | null;
    if (!el || el.tagName !== 'INPUT') return;
    if (el.type !== 'range') {
      // Build panel search: filter the list and keep the cursor in the box.
      if (el.dataset.input === 'build-search') {
        this.s.buildSearch = el.value;
        this.renderPanel(true);
        const inp = document.getElementById('build-search') as HTMLInputElement | null;
        if (inp) {
          inp.focus();
          const n = inp.value.length;
          try { inp.setSelectionRange(n, n); } catch { /* ignore */ }
        }
      }
      return;
    }
    const slider = el.dataset.slider;
    if (!slider) return;
    const val = Number(el.value);
    const g = this.game;
    if (slider === 'channel-volume' && el.dataset.id) {
      g.setChannelVolume(el.dataset.id, val);
      const sib = el.nextElementSibling as HTMLElement | null;
      if (sib) sib.textContent = `${Math.round(val * 100)}%`;
    } else if (slider === 'master' || slider === 'music' || slider === 'sfx') {
      g.updateSettings({ [`${slider}Volume`]: val });
      const lbl = el.previousElementSibling as HTMLElement | null;
      if (lbl && lbl.classList.contains('field-label')) {
        const cap = slider[0].toUpperCase() + slider.slice(1);
        lbl.textContent = `${cap} volume — ${Math.round(val * 100)}%`;
      }
    } else if (slider === 'tempo') {
      g.setTempoOffset(val);
      const out = document.getElementById('tempo-val');
      if (out) out.textContent = `${g.islandBpm()} BPM`;
    } else if (slider === 'swing') {
      const sw = (val / 100) * 0.35;
      g.setSwing(sw);
      const out = document.getElementById('swing-val');
      if (out) out.textContent = `${val <= 6 ? 'Straight' : val <= 34 ? 'Light swing' : val <= 68 ? 'Swing' : 'Heavy swing'} (${Math.round(sw * 100)}%)`;
    } else if (slider === 'pitch') {
      g.setPitchShift(val);
      const out = document.getElementById('pitch-val');
      if (out) out.textContent = `${midiName(g.islandRoot())} ${g.activeIslandDef().music.scale}`;
    }
  };

  private onChange = (ev: Event): void => {
    const el = ev.target as HTMLInputElement | HTMLSelectElement | null;
    if (!el) return;
    if (el.dataset.select === 'quality') {
      this.game.updateSettings({ quality: el.value as 'auto' | 'low' | 'medium' | 'high' });
      el.blur();
      this.renderAll();
      return;
    }
    if (el.dataset.select === 'harmony' && el.dataset.id) {
      const v = el.value;
      this.game.setCreatureHarmony(el.dataset.id, v === '' ? null : isHarmonySetting(v) ? v : null);
      el.blur();
      this.renderPanel(true);
      return;
    }
    if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'range') {
      const sl = (el as HTMLInputElement).dataset.slider;
      if (sl === 'tempo' || sl === 'swing' || sl === 'pitch') { this.game.noteMixChange(); this.game.saveNow(); }
      el.blur();
      this.renderHud(true);
      if (this.s.panel) this.renderPanel(true);
    }
  };

  private onKeyDown = (ev: KeyboardEvent): void => {
    const ae = document.activeElement as HTMLElement | null;
    const typing = !!ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT');
    if (ev.key === 'Escape') {
      if (this.s.prompt) { this.s.prompt = null; this.renderOverlay(); return; }
      if (this.s.confirm) { this.s.confirm = null; this.renderOverlay(); return; }
      if (this.s.info) { this.s.info = null; this.renderOverlay(); return; }
      if (this.s.discovery) { this.closeDiscovery(); return; }
      if (this.s.offline) { this.s.offline = null; this.renderOverlay(); return; }
      if (this.s.panel) { this.closePanel(); return; }
      if (this.game.placement) { this.game.cancelPlacement(); return; }
      if (this.game.selection) { this.game.select(null); this.s.foodPickerFor = null; this.s.assignPickerFor = null; this.renderAll(); }
      return;
    }
    if (typing) {
      if (ev.key === 'Enter' && this.s.prompt) {
        ev.preventDefault();
        (document.querySelector('[data-act="prompt-ok"]') as HTMLElement | null)?.click();
      }
      return;
    }
    if ((ev.key === 'r' || ev.key === 'R') && this.game.placement) this.game.rotatePlacement();
    if (ev.key === 'Enter' && this.game.placement && this.game.placement.valid) this.game.confirmPlacement();
    // Camera keys: arrows or WASD move the view, + and - zoom, Home resets. Only when no panel or overlay is open.
    if (!this.s.panel && !this.s.prompt && !this.s.confirm && !this.s.info && !this.s.discovery && !this.s.offline) {
      const r = this.game.renderer;
      const k = ev.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { ev.preventDefault(); r.panCamera?.(0, -120); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { ev.preventDefault(); r.panCamera?.(0, 120); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { ev.preventDefault(); r.panCamera?.(-120, 0); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { ev.preventDefault(); r.panCamera?.(120, 0); }
      else if (k === '+' || k === '=') { ev.preventDefault(); r.zoomCamera?.(0.85); }
      else if (k === '-' || k === '_') { ev.preventDefault(); r.zoomCamera?.(1.18); }
      else if (k === 'Home') { ev.preventDefault(); r.resetCamera?.(); }
    }
  };

  private closePanel(): void {
    this.s.panel = null;
    this.s.creatureDetail = null;
    this.s.foodPickerFor = null;
    this.s.assignPickerFor = null;
    this.s.shareCode = null;
    this.s.exportedCode = null;
    this.game.audio.playSfx('cancel');
    this.renderAll();
  }

  private askConfirm(title: string, text: string, yes: string, onYes: () => void): void {
    this.s.confirm = { title, text, yes, onYes };
    this.renderOverlay();
  }

  private askPrompt(title: string, label: string, value: string, maxLength: number, ok: string, onOk: (v: string) => void): void {
    this.s.prompt = { title, label, value, maxLength, ok, onOk };
    this.renderOverlay();
  }

  private async copyText(text: string | null | undefined, label = 'Copied to clipboard!'): Promise<void> {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      this.showToast(label, 'good', `${icon('copy')}`);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        this.showToast(ok ? label : 'Could not copy automatically — select the code and copy it.', ok ? 'good' : 'warn', `${icon('copy')}`);
      } catch {
        this.showToast('Could not copy automatically — select the code and copy it.', 'warn');
      }
    }
  }

  // ------------------------------------------------------------------ actions

  private async handleAction(act: string, data: DOMStringMap): Promise<void> {
    const g = this.game;
    const s = this.s;
    const id = data.id;
    const arg = data.arg;
    switch (act) {
      // ----- title & modals
      case 'title-continue': void this.startGameFlow('continue'); break;
      case 'title-new':
        if (g.hasSave()) this.askConfirm('Start a new journey?', 'A new game will replace your current save. This cannot be undone.', 'Start new game', () => { void this.startGameFlow('new'); });
        else void this.startGameFlow('new');
        break;
      case 'title-howto': s.info = { title: 'How to play Helios: Medley', html: this.howtoHtml() }; this.renderOverlay(); break;
      case 'title-credits': s.info = { title: 'About Helios: Medley', html: this.creditsHtml() }; this.renderOverlay(); break;
      case 'info-close': s.info = null; this.renderOverlay(); break;
      case 'confirm-no': s.confirm = null; this.renderOverlay(); break;
      case 'confirm-yes': { const cb = s.confirm?.onYes; s.confirm = null; this.renderOverlay(); cb?.(); break; }
      case 'prompt-cancel': s.prompt = null; this.renderOverlay(); break;
      case 'prompt-ok': {
        const p = s.prompt;
        const input = document.getElementById('prompt-input') as HTMLInputElement | null;
        const val = input ? input.value : '';
        s.prompt = null;
        this.renderOverlay();
        p?.onOk(val);
        break;
      }
      case 'discovery-close': this.closeDiscovery(); break;
      case 'discovery-audition': if (id) g.auditionCreature(id); break;
      case 'offline-close': s.offline = null; this.renderOverlay(); break;
      case 'offline-collect': s.offline = null; this.renderOverlay(); g.collectAll(); break;

      // ----- panels
      case 'open-panel': {
        const p = id as PanelId;
        if (!p) break;
        s.panel = p;
        s.foodPickerFor = null;
        s.assignPickerFor = null;
        s.shareCode = null;
        s.voicePickerFor = null;
        if (p === 'creatures') { s.creatureDetail = null; s.creaturesTab = 'owned'; s.creatureFilter = 'all'; }
        if (p === 'build') { s.buildSearch = ''; s.buildAffordOnly = false; }
        g.audio.playSfx('click');
        this.lastPanelId = null;
        this.renderAll();
        break;
      }
      case 'close-panel': this.closePanel(); break;
      case 'open-creature': {
        if (!id || !g.state.creatures[id]) break;
        s.panel = 'creatures'; s.creatureDetail = id; s.creaturesTab = 'owned';
        s.foodPickerFor = null; s.assignPickerFor = null; s.voicePickerFor = null;
        g.audio.playSfx('click');
        this.lastPanelId = null;
        this.renderAll();
        break;
      }
      case 'open-species': if (id) { s.panel = 'creatures'; s.creatureDetail = `sp:${id}`; this.lastPanelId = null; this.renderAll(); } break;
      case 'creatures-tab': s.creaturesTab = (id as 'owned' | 'journal') || 'owned'; s.creatureDetail = null; s.foodPickerFor = null; s.assignPickerFor = null; s.voicePickerFor = null; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'creature-filter': s.creatureFilter = (id as UiState['creatureFilter']) || 'all'; this.renderPanel(true); break;
      case 'feed-open': s.foodPickerFor = s.foodPickerFor === id ? null : id || null; if (!s.panel && id) g.select({ type: 'creature', id }); g.audio.playSfx('click'); this.renderAll(); break;
      case 'feed': if (id && arg) { g.feedCreature(id, arg); this.renderAll(); } break;
      case 'open-food-market': s.panel = 'market'; s.marketTab = 'food'; s.foodPickerFor = null; s.assignPickerFor = null; s.shareCode = null; s.voicePickerFor = null; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); break;
      case 'pet': if (id) g.petCreature(id); break;
      case 'audition': if (id) g.auditionCreature(id); break;
      case 'evolve': if (id) { g.evolveCreature(id); this.renderAll(); } break;
      case 'assign-open':
        s.assignPickerFor = s.assignPickerFor === id ? null : id || null;
        s.foodPickerFor = null;
        if (!s.panel && id) g.select({ type: 'creature', id });
        g.audio.playSfx('click');
        this.renderAll();
        break;
      case 'assign-picker': s.assignPickerFor = s.assignPickerFor === id ? null : id || null; g.audio.playSfx('click'); this.renderAll(); break;
      case 'assign': if (id && arg) { if (g.assignCreature(id, arg)) s.assignPickerFor = null; this.renderAll(); } break;
      case 'band-add': if (id && arg) { if (g.addToBand(arg, id)) s.assignPickerFor = null; this.renderAll(); } break;
      case 'band-remove': if (id && arg) { g.removeFromBand(id, arg); this.renderAll(); } break;
      case 'auto-assign': if (id && !g.autoAssign(id)) { this.showToast('No free compatible habitat on this island. Build one from the Build menu first.', 'warn'); g.audio.playSfx('error'); } this.renderAll(); break;
      case 'unassign': if (id) { g.unassignCreature(id); this.renderAll(); } break;
      case 'favorite': if (id) { g.toggleFavoriteCreature(id); this.renderAll(); } break;
      case 'rename': {
        const c = id ? g.state.creatures[id] : null;
        if (!c || !id) break;
        const current = c.nickname || CREATURES[c.speciesId].name;
        this.askPrompt('Rename creature', 'Give your friend a name (or clear it to use the species name).', current, 18, 'Save name', (v) => { g.renameCreature(id, v); this.renderAll(); });
        break;
      }
      case 'apply-skin': if (id) { g.applySkin(id, arg || undefined); this.renderAll(); } break;
      case 'buy-skin': if (id && arg) { g.buySkin(id, arg); this.renderPanel(true); } break;
      case 'release': {
        const c = id ? g.state.creatures[id] : null;
        if (!c || !id) break;
        const def = CREATURES[c.speciesId];
        this.askConfirm(`Release ${c.nickname || def.name}?`, 'It will fly off to join the wild chorus. You get a small coin gift, and you can always hatch another. Discoveries stay in your journal.', 'Release', () => { g.releaseCreature(id); s.creatureDetail = null; this.renderAll(); });
        break;
      }

      // ----- breeding
      case 'breed-select-structure': s.breedStructure = id || null; s.breedA = null; s.breedB = null; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'breed-pick':
        if (!id) break;
        if (s.breedA === id) s.breedA = null;
        else if (s.breedB === id) s.breedB = null;
        else if (!s.breedA) s.breedA = id;
        else if (!s.breedB) s.breedB = id;
        else { s.breedA = s.breedB; s.breedB = id; }
        g.audio.playSfx('click');
        this.renderPanel(true);
        break;
      case 'breed-clear': s.breedA = null; s.breedB = null; this.renderPanel(true); break;
      case 'breed-start': {
        const st = g.structuresOnIsland().find((b) => b.uid === id);
        if (!st || !s.breedA || !s.breedB) break;
        const res = g.startBreed(st.uid, s.breedA, s.breedB);
        if (res.ok) { s.breedA = null; s.breedB = null; }
        this.renderAll();
        break;
      }
      case 'hatch-structure': if (id) { g.hatchFromStructure(id); this.renderAll(); } break;
      case 'hatch-nursery': if (id) { g.hatchFromNursery(id); this.renderAll(); } break;
      case 'goto-build': g.select(null); s.panel = 'build'; s.buildTab = id || 'all'; s.foodPickerFor = null; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); break;
      case 'goto-habitat': s.panel = 'build'; s.buildTab = 'homes'; s.assignPickerFor = null; this.lastPanelId = null; this.renderAll(); break;
      case 'goto-food': s.panel = 'build'; s.buildTab = 'food'; s.foodPickerFor = null; this.lastPanelId = null; this.renderAll(); break;
      case 'goto-breed': g.select(null); s.panel = 'breed'; s.breedStructure = id || null; s.breedA = null; s.breedB = null; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); break;

      // ----- building & placement
      case 'build-tab': s.buildTab = id || 'all'; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'build-afford': s.buildAffordOnly = !s.buildAffordOnly; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'reset-sound-lab': g.resetSoundLab(); g.audio.playSfx('confirm'); this.renderAll(); break;
      case 'begin-place':
        if (id && g.beginPlacement(id)) { s.panel = null; s.foodPickerFor = null; this.lastPanelHtml = ''; this.roots['panel-root'].innerHTML = ''; this.lastPanelId = null; this.renderAll(); }
        break;
      case 'placement-rotate': g.rotatePlacement(); break;
      case 'placement-confirm': g.confirmPlacement(); break;
      case 'placement-cancel': g.cancelPlacement(); break;
      case 'deselect': g.select(null); s.foodPickerFor = null; s.assignPickerFor = null; g.audio.playSfx('cancel'); this.renderAll(); break;
      case 'move-building': if (id && g.beginMove(id)) { s.panel = null; s.foodPickerFor = null; this.lastPanelHtml = ''; this.roots['panel-root'].innerHTML = ''; this.lastPanelId = null; this.renderAll(); } break;
      case 'remove-building': {
        const b = id ? g.island().buildings.find((x) => x.uid === id) : null;
        if (!b || !id) break;
        const def = BUILDINGS[b.defId];
        this.askConfirm(`Remove ${def.name}?`, `You get 40% of its cost back (${fmt(Math.round(def.costCoins * 0.4))} coins). Anything stored inside is lost.`, 'Remove', () => { g.removeBuilding(id); this.renderAll(); });
        break;
      }
      case 'upgrade-building': if (id) { g.upgradeBuilding(id); this.renderAll(); } break;
      case 'collect-all': g.collectAll(); break;
      case 'collect-habitat': if (id) { const n = g.collectHabitat(id); if (n > 0) this.showToast(`Collected ${fmt(n)} coins!`, 'good', `${icon('coin')}`); this.renderAll(); } break;
      case 'collect-generator': if (id) { g.collectGenerator(id); this.renderAll(); } break;
      case 'harvest-building': if (id) { g.harvestBuilding(id); this.renderAll(); } break;
      case 'start-jam': g.startStageJam(); this.renderAll(); break;
      case 'plant-all': if (id && arg) { g.plantAll(id, arg); this.renderAll(); } break;
      case 'set-job': if (id) { g.setCreatureJob(id, arg === 'farmhand' ? 'farmhand' : 'singer'); this.renderAll(); } break;

      // ----- islands
      case 'travel': if (id) { const ok = await g.travelTo(id as IslandId); if (ok) { s.panel = null; s.creatureDetail = null; s.foodPickerFor = null; this.renderAll(); } } break;
      case 'unlock-island': if (id) { g.unlockIsland(id as IslandId); this.renderPanel(true); } break;
      case 'set-style': if (id) { g.setStyle(id); this.renderAll(); } break;
      case 'expand-land': { const ok = g.expandLand(); if (ok) { g.select(null); } this.renderAll(); break; }

      // ----- market
      case 'market-tab': s.marketTab = (id as UiState['marketTab']) || 'eggs'; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'buy-creature': if (id) { g.buyMarketCreature(id); this.renderAll(); } break;
      case 'buy-food': case 'buy-treat': if (id) { g.buyFood(id, 1); this.renderPanel(true); } break;
      case 'buy-star': if (id === 'fragment' || id === 'essence') { g.buyStarOffer(id); this.renderPanel(true); } break;

      // ----- quests & events
      case 'quests-tab': s.questsTab = (id as UiState['questsTab']) || 'story'; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'claim-quest': if (id && data.kind) { g.claimQuest(data.kind as 'story' | 'daily' | 'weekly' | 'event', id); this.renderPanel(true); } break;
      case 'claim-achievement': if (id) { g.claimAchievement(id); this.renderPanel(true); } break;
      case 'event-tab': s.eventTab = (id as UiState['eventTab']) || 'overview'; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'buy-offer': if (data.event && id) { g.buyEventOffer(data.event, id); this.renderPanel(true); } break;
      case 'claim-track': if (data.event && arg !== undefined) { g.claimEventTrack(data.event, Number(arg)); this.renderPanel(true); } break;

      // ----- music
      case 'toggle-pause': g.togglePause(); this.renderAll(); break;
      case 'toggle-solo': if (id) { g.toggleSolo(id); this.renderPanel(true); this.renderHud(true); } break;
      case 'mix-preset':
        if (id === 'all' || id === 'voices' || id === 'band') { g.applyMixPreset(id); g.audio.playSfx('click'); this.renderAll(); }
        break;
      case 'toggle-mute': {
        if (!id) break;
        const ch = g.channelMix.find((c) => c.id === id);
        g.setChannelMute(id, !(ch?.mute ?? false));
        this.renderAll();
        break;
      }
      case 'voice-picker': if (id) { s.voicePickerFor = s.voicePickerFor === id ? null : id; g.audio.playSfx('click'); this.renderPanel(true); } break;
      case 'set-creature-voice': {
        if (!id) break;
        const v = arg && arg !== 'default' ? arg : null;
        if (v === null || isVoiceId(v)) { g.setCreatureVoice(id, v as VoiceId | null); s.voicePickerFor = null; this.renderAll(); }
        break;
      }
      case 'preview-creature': if (data.uid) g.auditionCreature(data.uid); break;
      // ----- camera pad
      case 'cam-up': g.renderer.panCamera?.(0, -120); break;
      case 'cam-down': g.renderer.panCamera?.(0, 120); break;
      case 'cam-left': g.renderer.panCamera?.(-120, 0); break;
      case 'cam-right': g.renderer.panCamera?.(120, 0); break;
      case 'cam-zoom-in': g.renderer.zoomCamera?.(0.85); break;
      case 'cam-zoom-out': g.renderer.zoomCamera?.(1.18); break;
      case 'cam-reset': g.renderer.resetCamera?.(); g.audio.playSfx('click'); break;
      case 'find-creature': {
        if (!id) break;
        s.panel = null; s.creatureDetail = null; s.foodPickerFor = null; s.assignPickerFor = null; s.shareCode = null; s.voicePickerFor = null;
        this.lastPanelHtml = ''; this.roots['panel-root'].innerHTML = ''; this.lastPanelId = null;
        g.select({ type: 'creature', id });
        g.focusSelected();
        g.audio.playSfx('click');
        this.renderAll();
        break;
      }
      case 'preview-theme': if (id) { g.previewTheme(id as MusicThemeId); this.showToast('Theme preview playing for 4 bars…', 'info', `${icon('note')}`); } break;
      case 'save-song': {
        const inp = document.getElementById('song-name-input') as HTMLInputElement | null;
        const name = inp ? inp.value : '';
        inp?.blur();
        const song = g.saveSong(name);
        if (song) this.renderPanel(true);
        break;
      }
      case 'play-song': if (id) { s.panel = null; s.shareCode = null; this.lastPanelHtml = ''; this.roots['panel-root'].innerHTML = ''; this.lastPanelId = null; g.playSavedSong(id); this.renderAll(); this.showToast('Replaying your saved mix. Press Stop in the top banner to return.', 'info', `${icon('note')}`); } break;
      case 'stop-override': g.stopOverride(); this.renderAll(); break;
      case 'share-song': if (id) { const code = g.shareSongCode(id); if (code) { s.shareCode = code; this.renderPanel(true); void this.copyText(code, 'Song code copied! Paste it to a friend.'); } } break;
      case 'close-share': s.shareCode = null; this.renderPanel(true); break;
      case 'copy-share': void this.copyText(s.shareCode); break;
      case 'delete-song': if (id) this.askConfirm('Delete this song?', 'The saved mix will be removed from your songbook. Your creatures are not affected.', 'Delete song', () => { g.deleteSong(id); this.renderPanel(true); }); break;
      case 'import-song': {
        const inp = document.getElementById('song-import-input') as HTMLInputElement | null;
        const code = inp ? inp.value : '';
        inp?.blur();
        if (!code.trim()) { this.showToast('Paste a song code first.', 'warn'); break; }
        if (g.importSongCode(code)) this.renderPanel(true);
        break;
      }

      // ----- circle
      case 'circle-tab': s.circleTab = (id as UiState['circleTab']) || 'friends'; g.audio.playSfx('click'); this.renderPanel(true); break;
      case 'visit-friend': if (id) { s.panel = null; s.shareCode = null; this.lastPanelHtml = ''; this.roots['panel-root'].innerHTML = ''; this.lastPanelId = null; g.visitFriend(id); this.renderAll(); const f = CIRCLE.find((c) => c.id === id); if (f) this.showToast(`You are visiting ${f.name}'s island. Their song “${f.songName}” is playing on your stage.`, 'good', `${icon('wave')}`); } break;
      case 'rate-friend': if (id && arg) g.rateFriend(id, Number(arg)); this.renderPanel(true); break;
      case 'send-gift': if (id) { g.sendGift(id); this.renderPanel(true); } break;
      case 'claim-gift': if (arg !== undefined) { g.claimGift(Number(arg)); this.renderPanel(true); } break;
      case 'avatar-pick': {
        const nameEl = document.getElementById('profile-name') as HTMLInputElement | null;
        const bioEl = document.getElementById('profile-bio') as HTMLTextAreaElement | null;
        g.updateProfile({ avatarId: Number(arg) || 0, ...(nameEl ? { profileName: nameEl.value } : {}), ...(bioEl ? { bio: bioEl.value } : {}) });
        if (nameEl) nameEl.blur();
        if (bioEl) bioEl.blur();
        this.renderPanel(true);
        break;
      }
      case 'toggle-privacy': {
        if (id !== 'allowVisits' && id !== 'showOnLeaderboard') break;
        g.updateProfile({ [id]: !g.state.social[id] });
        this.renderPanel(true);
        break;
      }
      case 'save-profile': {
        const nameEl = document.getElementById('profile-name') as HTMLInputElement | null;
        const bioEl = document.getElementById('profile-bio') as HTMLTextAreaElement | null;
        g.updateProfile({ profileName: nameEl?.value ?? g.state.social.profileName, bio: bioEl?.value ?? g.state.social.bio });
        nameEl?.blur();
        bioEl?.blur();
        this.showToast('Profile saved!', 'good', `${icon('globe')}`);
        this.renderPanel(true);
        break;
      }

      // ----- settings & save data
      case 'save-now': { const ok = g.saveNow(); this.showToast(ok ? 'Game saved.' : 'Save failed — browser storage may be full.', ok ? 'good' : 'bad', `${icon('bookmark')}`); break; }
      case 'export-save': s.exportedCode = g.exportSave(); this.renderPanel(true); void this.copyText(s.exportedCode, 'Save code copied!'); break;
      case 'copy-export': void this.copyText(s.exportedCode, 'Save code copied!'); break;
      case 'import-save': {
        const inp = document.getElementById('import-save-input') as HTMLInputElement | null;
        const code = inp ? inp.value.trim() : '';
        inp?.blur();
        if (!code) { this.showToast('Paste a save code first.', 'warn'); break; }
        this.askConfirm('Import this save?', 'Importing replaces your current save with the code you pasted. Export your current save first if you want to keep it.', 'Import save', async () => {
          const ok = await g.importSave(code);
          if (ok) { s.panel = null; s.exportedCode = null; this.lastPanelHtml = ''; this.lastPanelId = null; this.showToast('Save imported! Welcome back, Conductor.', 'good', `${icon('download')}`); this.renderAll(); }
          else { this.showToast('That save code is not valid.', 'bad'); g.audio.playSfx('error'); }
        });
        break;
      }
      case 'reset-game': this.askConfirm('Reset your game?', 'All progress, creatures, islands, songs and purchases in this save will be permanently deleted. This cannot be undone.', 'Reset everything', async () => {
        await g.resetGame();
        s.panel = null; s.creatureDetail = null; s.foodPickerFor = null; s.assignPickerFor = null; s.exportedCode = null;
        this.lastPanelHtml = ''; this.lastPanelId = null; this.lastHudKey = '';
        this.showToast('A fresh start! Welcome back to Verdant Valley.', 'good', `${icon('sprout')}`);
        this.renderAll();
      }); break;

      // ----- tutorial
      case 'tut-quests': s.panel = 'quests'; s.questsTab = 'story'; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); break;
      case 'tut-feed': {
        const c = Object.values(g.state.creatures).find((x) => x.speciesId === 'pipmoss') ?? Object.values(g.state.creatures)[0];
        if (c) { s.panel = 'creatures'; s.creatureDetail = c.uid; s.foodPickerFor = c.uid; s.creaturesTab = 'owned'; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); }
        break;
      }
      case 'tut-build': s.panel = 'build'; s.buildTab = 'breeding'; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); break;
      case 'tut-breed': s.panel = 'breed'; s.breedStructure = null; s.breedA = null; s.breedB = null; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); break;
      case 'tut-music': s.panel = 'music'; g.audio.playSfx('click'); this.lastPanelId = null; this.renderAll(); break;
      case 'tut-finish': g.state.tutorial.done = true; g.state.tutorial.step = TUTORIAL_STEPS.length - 1; g.saveNow(); this.showToast('Tutorial complete — the islands of Helios are yours to compose!', 'good', `${icon('star')}`); g.audio.playSfx('quest'); this.renderAll(); break;
      case 'tut-skip': g.state.tutorial.skipped = true; g.saveNow(); this.showToast('Tutorial skipped. Tips are always available in each panel.', 'info'); this.renderAll(); break;
      default: break;
    }
  }

  // ------------------------------------------------------------------ help text

  private howtoHtml(): string {
    return `
      <b>${icon('target')} Your goal</b><br/>Build a choir of musical creatures. Every creature plays its own part in time with the island backing band. Mix voices, breed new species and discover all 10 islands.<br/><br/>
      <b>${icon('creatures')} Creatures</b><br/>Tap a creature on the island to feed it, pet it and hear its voice. Feeding gives XP and levels it up. Happier, well-fed creatures earn more coins. Open its card to see its favourite food and evolution path.<br/><br/>
      <b>${icon('breed')} Breeding</b><br/>Place a Cozy Breeding Nest, pick two <i>different</i> creatures, and wait for the egg. A child inherits the combined elements of both parents (up to three elements need a Fusion Chamber). Secret recipes exist too!<br/><br/>
      <b>${icon('sounds')} Music</b><br/>Open the Music Mixer to mute, solo and set the volume of every voice. Switch the island style (three per island) and try all 10 backing themes. Save your mixes, replay them or share a song code with friends.<br/><br/>
      <b>${icon('build')} Building</b><br/>Place habitats, farms, kitchens, generators, decorations and musical structures. Decorations raise <i>appeal</i>, which boosts coins for the whole island. Expand your land with coins as you level up.<br/><br/>
      <b>${icon('target')} Controls</b><br/>Drag to orbit the camera. Scroll or pinch to zoom. Right-drag, Shift-drag or two-finger drag to pan. Use the camera pad (bottom right) or the arrow keys / WASD to move the view, <b>+</b> and <b>−</b> to zoom and <b>Home</b> to reset. Tap/click to select. In the Creatures panel, <b>${icon('pin')} Find on island</b> jumps the camera to that creature. While placing: tap to position, tap again or press <b>Place</b> to build, <b>R</b> to rotate, <b>Esc</b> to cancel.<br/><br/>
      <b>${icon('gem')} Fair play</b><br/>Gems, stars, fragments and essence are all earned by playing. There are no mandatory ads, no pay-to-win and no punishing timers.`;
  }

  private creditsHtml(): string {
    return `
      <b>Helios: Medley</b> — v0.9.0 “First Light”.<br/>
      An original creature-collection, breeding, layered-music and island-building game.<br/><br/>
      <b>Originality:</b> all ${CREATURE_LIST.length} creatures, ${Object.keys(ISLANDS).length} islands, building models, 3D art, music voices, backing themes and sound effects were created for this game. Three.js renders the 3D world. All audio is synthesised live with the Web Audio API — there are no sample libraries.<br/><br/>
      <b>Technology:</b> TypeScript, Three.js, Web Audio API, Vite. Procedural 3D models; bloom lighting; shader water, sky, aurora and waterfalls.<br/><br/>
      <b>Save data:</b> stored only in this browser. Use Settings → Export save code to back it up or move it to another device.`;
  }
}
