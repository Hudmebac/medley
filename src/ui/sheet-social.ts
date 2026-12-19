import type { EventDef } from '../core/types';
import { icon } from './icons';
import { EVENTS } from '../data/events';
import { CIRCLE, AVATARS, GIFT_KINDS } from '../data/social';
import { CREATURES } from '../data/creatures';
import { RECIPE_HINTS } from '../data/breeding';
import { ELEMENTS } from '../data/elements';
import { ISLANDS } from '../data/islands';
import { dayKey } from '../core/rng';
import { creatureOrb, elementChips, esc, fmt, fmtTime, rarityStars, rewardChips } from './helpers';
import { emptyState, tabsHtml, type SheetCtx } from './panel';
import { questRowHtml } from './sheet-quests-music';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function eventWindow(ev: EventDef, now: number): { active: boolean; endsIn?: number; startsIn?: number } {
  let nextStart = Infinity;
  let endTs = 0;
  let active = false;
  const y = new Date(now).getFullYear();
  for (let yy = y - 1; yy <= y + 1; yy++) {
    const s = new Date(yy, ev.start.month - 1, ev.start.day, 0, 0, 0).getTime();
    let e = new Date(yy, ev.end.month - 1, ev.end.day, 23, 59, 59).getTime();
    if (e < s) e = new Date(yy + 1, ev.end.month - 1, ev.end.day, 23, 59, 59).getTime();
    if (now >= s && now <= e) { active = true; endTs = e; }
    if (s > now && s < nextStart) nextStart = s;
  }
  return { active, endsIn: active ? (endTs - now) / 1000 : undefined, startsIn: !active && nextStart < Infinity ? (nextStart - now) / 1000 : undefined };
}

function eventDates(ev: EventDef): string {
  return `${MONTHS[ev.start.month - 1]} ${ev.start.day} – ${MONTHS[ev.end.month - 1]} ${ev.end.day}`;
}

// ------------------------------------------------------------------ events

export function renderEventsPanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const now = Date.now();
  const active = EVENTS.filter((e) => eventWindow(e, now).active);
  const ev = active[0] ?? EVENTS[0];
  const win = eventWindow(ev, now);
  if (active.length === 0) {
    const cards = EVENTS.map((e) => {
      const w = eventWindow(e, now);
      return `<div class="card">
        <div class="row between wrap"><div class="card-title">${e.currencyIcon} ${esc(e.name)}</div><span class="chip">${esc(eventDates(e))}</span></div>
        <div class="card-sub">${esc(e.tagline)}</div>
        <div class="card-desc">${esc(e.description)}</div>
        <div class="card-sub" style="margin-top:6px">⏳ ${w.startsIn !== undefined ? `Starts in ${fmtTime(w.startsIn)}` : 'Returns next year'} · Limited creatures: ${e.creatures.map((id) => esc(CREATURES[id]?.name ?? id)).join(', ')}</div>
      </div>`;
    }).join('');
    return `<div class="note-box" style="margin-bottom:10px">${icon('spark')} No festival is running right now. Festivals return every year with limited-time creatures, decorations, quests and music.</div><div class="stack">${cards}</div>`;
  }
  const tabs = tabsHtml(s.eventTab, [
    { id: 'overview', label: 'Festival' }, { id: 'shop', label: `Shop (${game.state.resources.eventCurrency[ev.id] ?? 0} ${icon(ev.currencyIcon)})` }, { id: 'rewards', label: 'Reward Track' },
  ], 'event-tab');
  const cur = game.state.resources.eventCurrency[ev.id] ?? 0;
  const pts = game.state.event.points[ev.id] ?? 0;

  if (s.eventTab === 'overview') {
    const hero = `<div class="event-hero" style="background: linear-gradient(135deg, ${ev.palette.primary} 0%, ${ev.palette.secondary} 55%, #2a1f6b 100%); --ev-glow:${ev.palette.glow}">
      <div class="row between wrap"><span class="ribbon chip" style="background:rgba(0,0,0,.28);color:#fff;box-shadow:none">${icon(ev.currencyIcon)} Live now</span><span class="chip" style="background:rgba(0,0,0,.28);color:#fff;box-shadow:none">⏳ Ends in ${fmtTime(win.endsIn ?? 0)}</span></div>
      <h3 style="margin-top:8px">${esc(ev.name)}</h3>
      <div style="font-style:italic;opacity:.95">${esc(ev.tagline)}</div>
      <p style="margin-top:6px;font-size:0.9em">${esc(ev.description)}</p>
      <div class="row wrap" style="gap:6px;margin-top:10px">
        <span class="chip" style="background:rgba(0,0,0,.3);color:#fff;box-shadow:none">${icon(ev.currencyIcon)} ${fmt(cur)} ${esc(ev.currencyName)}</span>
        <span class="chip" style="background:rgba(0,0,0,.3);color:#fff;box-shadow:none">${icon('ticket')} ${fmt(pts)} festival points</span>
      </div>
    </div>`;
    const creatures = ev.creatures.map((id) => {
      const def = CREATURES[id];
      if (!def) return '';
      const found = !!game.state.discovered[id];
      return `<div class="card">
        <div class="row" style="gap:9px;align-items:flex-start">
          ${found ? creatureOrb(id, 'lg') : `<div class="creature-orb lg" style="background:linear-gradient(160deg,#5b3fa8,#2a1f6b)"><span>${icon('creatures')}</span></div>`}
          <div class="grow"><div class="card-title">${found ? esc(def.name) : '??? ' + esc(def.title)}</div><div class="card-sub">${esc(def.title)} · limited-time ${esc(def.rarity)}</div>
          <div class="row wrap" style="gap:3px;margin-top:4px">${elementChips(def.elements)} ${rarityStars(def.rarity)}</div></div>
        </div>
        <div class="card-desc">${found ? esc(def.description) : esc(RECIPE_HINTS[id] ?? 'Breed during the festival to discover this creature.')}</div>
      </div>`;
    }).join('');
    const quests = ev.quests.map((def) => questRowHtml(ctx, {
      def, kind: 'event', eventId: ev.id, progress: game.state.quests.progress[def.id] ?? 0, claimed: !!game.state.quests.claimed[def.id],
    }, { name: ev.currencyName, icon: ev.currencyIcon })).join('');
    const buildings = ev.buildings.map((id) => {
      const owned = game.state.event.owned.includes(id);
      return `<span class="chip">${owned ? `${icon('check')}` : `${icon('cart')}`} ${esc(id.replace('event_', '').replace(/_/g, ' '))}</span>`;
    }).join('');
    return `${tabs}${hero}
      <div class="section-title">Limited-time creatures <small>breed them before the festival ends</small></div>
      <div class="stack">${creatures}</div>
      <div class="section-title">Festival quests <small>earn ${esc(ev.currencyName)}</small></div>
      <div class="stack">${quests}</div>
      <div class="section-title">Festival items <small>available in the shop</small></div>
      <div class="row wrap" style="gap:5px">${buildings}</div>`;
  }

  if (s.eventTab === 'shop') {
    const offers = ev.shop.map((o) => {
      const av = game.eventOfferAvailable(ev.id, o.id);
      return `<div class="card"><div class="offer-row">
        <span class="offer-ico">${icon(o.icon)}</span>
        <div class="grow"><div class="card-title">${esc(o.name)}</div><div class="card-sub">${esc(o.description)}</div></div>
        <button class="btn btn-sm" data-act="buy-offer" data-event="${ev.id}" data-id="${o.id}" ${av.ok ? '' : 'disabled'}>${icon(ev.currencyIcon)} ${o.cost}</button>
      </div>${!av.ok && av.reason ? `<div class="card-sub" style="margin-top:5px">${esc(av.reason)}</div>` : ''}</div>`;
    }).join('');
    return `${tabs}<div class="note-box warm" style="margin-bottom:10px">${icon(ev.currencyIcon)} You have <b>${fmt(cur)} ${esc(ev.currencyName)}</b>. Earn more from festival quests and by hatching the limited-time creatures. Event buildings are free to place once bought.</div><div class="stack">${offers}</div>`;
  }

  // rewards
  const maxPts = ev.rewardTrack[ev.rewardTrack.length - 1]?.points ?? 1;
  const rows = ev.rewardTrack.map((t, i) => {
    const claimed = game.eventTrackClaimed(ev.id, i);
    const reachable = pts >= t.points;
    return `<div class="track-row ${reachable && !claimed ? 'done' : ''} ${claimed ? 'claimed' : ''}">
      <div class="pts">${t.points}</div>
      <div class="reward-chips">${rewardChips(t.reward, { name: ev.currencyName, icon: ev.currencyIcon })}</div>
      ${claimed ? '<span class="chip">Claimed</span>' : `<button class="btn btn-sm" data-act="claim-track" data-event="${ev.id}" data-arg="${i}" ${reachable ? '' : 'disabled'}>${reachable ? `${icon('gift')} Claim` : `Need ${t.points - pts}`}</button>`}
    </div>`;
  }).join('');
  return `${tabs}<div class="card"><div class="row between wrap"><b>${icon('ticket')} Festival progress</b><span class="card-sub">${fmt(pts)} / ${fmt(maxPts)} points</span></div><div style="margin-top:6px">${(awaitBar(pts, maxPts))}</div><div class="card-sub" style="margin-top:6px">Festival points come from festival quests and discoveries of limited-time creatures.</div></div><div class="stack" style="margin-top:10px">${rows}</div>`;
}

function awaitBar(value: number, max: number): string {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return `<div class="bar gold"><i style="width:${pct.toFixed(1)}%"></i></div>`;
}

// ------------------------------------------------------------------ Helios Circle (social)

export function renderCirclePanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const so = game.state.social;
  const unclaimed = so.receivedGifts.filter((g) => !g.claimed).length;
  const tabs = tabsHtml(s.circleTab, [
    { id: 'friends', label: 'Friends' },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'gifts', label: `Gifts${unclaimed ? ` (${unclaimed})` : ''}` },
    { id: 'profile', label: 'My Profile' },
  ], 'circle-tab');
  const now = Date.now();

  if (s.circleTab === 'friends') {
    const cards = CIRCLE.map((f) => {
      const rating = so.ratings[f.id] ?? 0;
      const gifted = so.giftedToday[f.id] === dayKey(now);
      return `<div class="card">
        <div class="friend-row">
          <div class="friend-avatar">${icon(AVATARS[f.avatarId % AVATARS.length])}</div>
          <div class="grow"><div class="card-title">${esc(f.name)} <span class="chip">Lv ${f.level}</span></div>
            <div class="card-sub">${esc(f.title)} · ${esc(ISLANDS[f.homeIsland].name)} ${icon(ELEMENTS[ISLANDS[f.homeIsland].element].icon)}</div>
            <div class="card-desc">“${esc(f.bio)}”</div>
            <div class="card-sub" style="margin-top:4px">${icon('note')} “${esc(f.songName)}” · ${esc(f.theme)} · ${f.bpm} BPM · ${f.song.length} voices · ${icon('heart')} ${fmt(f.likes)}</div>
          </div>
        </div>
        <div class="card-foot">
          <button class="btn btn-sm" data-act="visit-friend" data-id="${f.id}">${icon('wave')} Visit & listen</button>
          <button class="btn btn-ghost btn-sm" data-act="send-gift" data-id="${f.id}" ${gifted ? 'disabled' : ''}>${gifted ? `${icon('gift')} Sent today` : `${icon('gift')} Send gift (50${icon('coin')})`}</button>
          <span class="row" style="gap:2px">${[1, 2, 3, 4, 5].map((n) => `<button class="mini-btn ${rating >= n ? 'on-s' : ''}" data-act="rate-friend" data-id="${f.id}" data-arg="${n}" title="Rate ${n} stars" aria-label="Rate ${esc(f.name)} ${n} stars">★</button>`).join('')}</span>
        </div>
      </div>`;
    }).join('');
    return `${tabs}<div class="note-box" style="margin-bottom:10px">${icon('globe')} The Helios Circle is a friendly community of composers. Visit their islands to hear their songs playing on your stage. No chat, no strangers — only music. <button class="btn btn-ghost btn-sm" data-act="stop-override" style="margin-left:6px">⏹ Stop listening</button></div><div class="stack">${cards}</div>`;
  }

  if (s.circleTab === 'leaderboard') {
    const rows = game.leaderboard(now);
    const html = rows.map((r, i) => {
      const medal = i < 3 ? `<span class="medal-no m${i + 1}">${icon('medal')}</span>` : `#${i + 1}`;
      return `<div class="lb-row ${r.isPlayer ? 'me' : ''}">
        <div class="lb-rank">${medal}</div>
        <div class="friend-avatar" style="width:34px;height:34px;font-size:1.05em">${icon(AVATARS[(r.avatarId ?? 0) % AVATARS.length])}</div>
        <div class="grow"><b>${esc(r.name)}</b>${r.isPlayer ? ' <span class="chip">You</span>' : ''}<div class="card-sub">${esc(r.title)} · Lv ${r.level}</div></div>
        <div style="text-align:right"><b>${fmt(r.score)}</b><div class="card-sub">weekly stars ★</div></div>
      </div>`;
    }).join('');
    return `${tabs}<div class="note-box" style="margin-bottom:10px">${icon('medal')} Weekly leaderboard of the Helios Circle. Your score grows with discoveries, saved songs, islands, achievements and music played. Hide yourself in My Profile if you prefer.</div><div class="stack" style="gap:6px">${html}</div>`;
  }

  if (s.circleTab === 'gifts') {
    const gifts = so.receivedGifts.length
      ? [...so.receivedGifts].reverse().map((g) => {
          const idx = so.receivedGifts.indexOf(g);
          const f = CIRCLE.find((c) => c.id === g.from);
          const meta = GIFT_KINDS.find((k) => k.kind === g.kind);
          return `<div class="card"><div class="offer-row">
            <span class="offer-ico">${icon('gift')}</span>
            <div class="grow"><div class="card-title">${esc(meta?.label ?? g.kind)} from ${esc(f?.name ?? 'a friend')}</div><div class="card-sub">${new Date(g.at).toLocaleString()}</div></div>
            ${g.claimed ? '<span class="chip">Claimed</span>' : `<button class="btn btn-sm" data-act="claim-gift" data-arg="${idx}">Claim</button>`}
          </div></div>`;
        }).join('')
      : emptyState(`${icon('gift')}`, 'No gifts yet', 'Send a gift to a friend from the Friends tab (50 coins). They will send something back!');
    return `${tabs}<div class="note-box" style="margin-bottom:10px">${icon('gift')} Gifts are small thank-yous between composers. Sending one costs 50 coins; your friend always sends a little something back. Claimed gifts are added to your resources.</div><div class="stack">${gifts}</div>`;
  }

  // profile
  const avatars = AVATARS.map((a, i) => `<button class="avatar-pick ${so.avatarId === i ? 'active' : ''}" data-act="avatar-pick" data-arg="${i}" aria-label="Avatar ${i + 1}">${icon(a)}</button>`).join('');
  return `${tabs}
    <div class="card stack">
      <label class="field-label" for="profile-name">Composer name</label>
      <input class="input" id="profile-name" maxlength="20" value="${esc(so.profileName)}" placeholder="Your composer name" />
      <label class="field-label" for="profile-bio">Short bio</label>
      <textarea class="input" id="profile-bio" maxlength="120" placeholder="Tell the Circle about your music…">${esc(so.bio)}</textarea>
      <span class="field-label">Avatar</span>
      <div class="avatar-grid">${avatars}</div>
      <button class="btn btn-ghost ${so.allowVisits ? 'on' : ''}" data-act="toggle-privacy" data-id="allowVisits">${so.allowVisits ? `${icon('check')}` : `${icon('dot')}`} Friends may visit my island</button>
      <button class="btn btn-ghost ${so.showOnLeaderboard ? 'on' : ''}" data-act="toggle-privacy" data-id="showOnLeaderboard">${so.showOnLeaderboard ? `${icon('check')}` : `${icon('dot')}`} Show me on the weekly leaderboard</button>
      <button class="btn" data-act="save-profile">${icon('bookmark')} Save profile</button>
      <div class="note-box">${icon('lock')} Privacy: only your composer name, avatar, bio and island song are shared. There is no chat, no location and no personal data. The Circle is a safe, moderated-style community space for all ages.</div>
    </div>`;
}

// ------------------------------------------------------------------ settings

// ------------------------------------------------------------------ more hub

export function renderMorePanel(ctx: SheetCtx): string {
  const { game } = ctx;
  const st = game.state;
  const now = Date.now();
  const readyEvents = game.listActiveQuests(now).filter((q) => q.kind === 'event' && !q.claimed && q.progress >= q.def.target).length;
  const gifts = st.social.receivedGifts.filter((g) => !g.claimed).length;
  const ev = game.activeEventDefs(now)[0];
  const cards = [
    { id: 'market', icon: 'cart', title: 'Market', desc: 'Buy food, adopt eggs, trade stars and pick skins.', note: `${icon('coin')} ${fmt(st.resources.coins)} · ${icon('gem')} ${fmt(st.resources.gems)}` },
    { id: 'events', icon: 'spark', title: 'Events', desc: 'Festival goals, free rewards and the event shop.', note: readyEvents ? `${readyEvents} reward${readyEvents === 1 ? '' : 's'} ready` : (ev ? `${ev.name} is live` : 'Festival calendar') },
    { id: 'circle', icon: 'globe', title: 'Helios Circle', desc: 'Listen to other composers, rate them and send gifts.', note: gifts ? `${gifts} gift${gifts === 1 ? '' : 's'} to open` : `${CIRCLE.length} composers (simulated)` },
    { id: 'settings', icon: 'gear', title: 'Settings', desc: 'Volumes, graphics, comfort options and save data.', note: 'Audio · access · save' },
  ];
  return `<div class="more-grid">${cards.map((c) => `<button class="card selectable more-card" data-act="open-panel" data-id="${c.id}">
      <div class="more-ico">${icon(c.icon)}</div>
      <div class="grow" style="text-align:left"><div class="card-title">${esc(c.title)}</div><div class="card-desc">${c.desc}</div><div class="card-sub">${c.note}</div></div>
      <span class="more-arrow">›</span>
    </button>`).join('')}</div>
    <div class="note-box" style="margin-top:10px">Everything here is optional. The heart of Helios: Medley is on your island and in <b>Sounds</b>.</div>`;
}

export function renderSettingsPanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const st = game.state.settings;
  const sw = (key: 'reducedMotion' | 'showParticles' | 'largeText' | 'highContrast' | 'hints', label: string, desc: string) =>
    `<button class="switch ${st[key] ? 'on' : ''}" data-toggle="${key}" role="switch" aria-checked="${st[key]}"><span><b>${esc(label)}</b><br><span class="card-sub">${esc(desc)}</span></span><span class="knob"></span></button>`;
  const resume = game.override ? '' : '';
  void resume;
  return `
    <div class="section-title">Audio</div>
    <div class="card stack">
      <label class="field-label" for="set-master">Master volume — ${Math.round(st.masterVolume * 100)}%</label>
      <input id="set-master" type="range" min="0" max="1" step="0.05" value="${st.masterVolume}" data-slider="master" />
      <label class="field-label" for="set-music">Music volume — ${Math.round(st.musicVolume * 100)}%</label>
      <input id="set-music" type="range" min="0" max="1" step="0.05" value="${st.musicVolume}" data-slider="music" />
      <label class="field-label" for="set-sfx">Sound effects volume — ${Math.round(st.sfxVolume * 100)}%</label>
      <input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${st.sfxVolume}" data-slider="sfx" />
    </div>

    <div class="section-title">Graphics &amp; comfort</div>
    <div class="card stack">
      <label class="field-label" for="set-quality">Graphics quality</label>
      <select class="input" id="set-quality" data-select="quality">
        ${(['auto', 'low', 'medium', 'high'] as const).map((q) => `<option value="${q}" ${st.quality === q ? 'selected' : ''}>${q === 'auto' ? 'Auto (recommended)' : q[0].toUpperCase() + q.slice(1)}</option>`).join('')}
      </select>
      ${sw('reducedMotion', 'Reduce motion', 'Stops camera drift and calms ambient movement.')}
      ${sw('showParticles', 'Ambient particles', 'Sparkles, pollen, snow and embers.')}
      ${sw('largeText', 'Large text', 'Bigger interface text for easier reading.')}
      ${sw('highContrast', 'High contrast', 'Stronger borders and darker panels.')}
      ${sw('hints', 'Show tips', 'Helpful notes in panels and on the island.')}
    </div>

    <div class="section-title">Save &amp; data</div>
    <div class="card stack">
      <div class="card-sub">Your game saves automatically every 15 seconds and when you leave. A backup copy of the previous save is kept.</div>
      <div class="row wrap" style="gap:6px">
        <button class="btn btn-sm" data-act="save-now">${icon('bookmark')} Save now</button>
        <button class="btn btn-ghost btn-sm" data-act="export-save">${icon('download')} Export save code</button>
        <button class="btn btn-danger btn-sm" data-act="reset-game">${icon('rotate')} Reset game…</button>
      </div>
      ${s.exportedCode ? `<div class="picker"><div class="card-sub">Save code (keep it safe — anyone with this code can load your save):</div><textarea class="input" id="export-save-box" readonly rows="4">${esc(s.exportedCode)}</textarea><button class="btn btn-ghost btn-sm" data-act="copy-export">${icon('copy')} Copy save code</button></div>` : ''}
      <label class="field-label" for="import-save-input">Import a save code</label>
      <div class="row wrap" style="gap:6px">
        <input class="input" id="import-save-input" placeholder="Paste a save code…" style="flex:1;min-width:170px" />
        <button class="btn btn-ghost btn-sm" data-act="import-save">${icon('download')} Import save</button>
      </div>
      <div class="card-sub">Importing replaces your current save. Cloud saves can be added by connecting an account service in a future update.</div>
    </div>

    <div class="section-title">About Helios: Medley</div>
    <div class="card card-desc">
      <b>Version 0.9.0 — “First Light” build.</b><br/>
      An original creature-collection, breeding, music and island-building game. All ${Object.keys(CREATURES).length} creatures, 10 islands, 3D models, music voices, backing styles and sound effects are original and generated in code — no third-party art or audio assets are used.<br/><br/>
      <b>Controls:</b> drag to orbit, scroll or pinch to zoom, right-drag or two-finger drag to pan, tap/click to select. Tap a building or creature to interact. While placing, tap the ground to position and tap again (or press Place) to build. Press <b>Esc</b> to cancel or close. Arrow keys +/− zoom the camera.<br/><br/>
      <b>Music engine:</b> Web Audio API, 16th-note scheduler, shared tempo and key, ${'10'} backing themes, per-creature procedural voices, mute/solo/volume mixer.<br/><br/>
      <b>Privacy:</b> everything runs in your browser. Save data stays on this device unless you export it yourself.
    </div>`;
}
