// The Sounds panel: the heart of Helios: Medley. Big one-tap sound controls first,
// then styles, themes, songbook and levels.
import type { ChannelSpec } from '../core/types';
import * as R from '../game/rules';
import { CREATURES } from '../data/creatures';
import { ISLANDS } from '../data/islands';
import { VOICE_FAMILY_LABEL, voiceChoicesFor, voiceStyle } from '../data/voices';
import { HARMONY_LABELS, HARMONY_MODES, HARMONY_SHORT } from '../data/harmony';
import { icon } from './icons';
import { THEME_META } from '../audio/patterns';
import { esc, roleLabel, stageName } from './helpers';
import type { SheetCtx } from './panel';
import { ALL_THEMES, midiName } from './sheet-quests-music';

export function renderMusicPanel(ctx: SheetCtx): string {
  const { game, s } = ctx;
  const isl = game.island();
  const def = ISLANDS[isl.id];
  const style = game.currentStyle(isl);
  const baseBpm = Math.max(60, def.music.bpm + style.bpmDelta);
  const bpm = game.islandBpm(isl);
  const tempoOff = isl.tempoOffset ?? 0;
  const themeSwing = THEME_META[style.theme]?.swing ?? 0;
  const swingVal = isl.swing ?? themeSwing;
  const swingPct = Math.round((swingVal / 0.35) * 100);
  const swingWord = (v: number) => (v <= 0.02 ? 'Straight' : v <= 0.12 ? 'Light swing' : v <= 0.24 ? 'Swing' : 'Heavy swing');
  const root = game.islandRoot(isl);
  const pitchShift = isl.pitchShift ?? 0;
  const specs = game.buildChannels();
  const mixById = new Map(game.channelMix.map((c) => [c.id, c]));
  const voices = specs.filter((c) => c.kind === 'creature');
  const others = specs.filter((c) => c.kind !== 'creature');
  const playing = !game.paused;
  const roles = R.chorusRoles(isl, game.state.creatures);
  const bonusPct = Math.round(R.chorusBonus(isl, game.state.creatures) * 100);
  const audibleVoices = voices.filter((v) => {
    const m = mixById.get(v.id);
    return m && !m.mute && (game.soloChannel === null || game.soloChannel === v.id);
  }).length;
  const presetOn = (id: 'all' | 'voices' | 'band'): boolean => {
    if (voices.length === 0 && id !== 'band') return false;
    const voiceMuted = (c: ChannelSpec) => !!mixById.get(c.id)?.mute;
    const otherMuted = (c: ChannelSpec) => !!mixById.get(c.id)?.mute;
    if (id === 'all') return game.soloChannel === null && specs.every((c) => !mixById.get(c.id)?.mute);
    if (id === 'voices') return voices.every((c) => !voiceMuted(c)) && others.every(otherMuted);
    return voices.every(voiceMuted) && others.every((c) => !otherMuted(c));
  };

  // ---------------- voice tiles (creature channels)
  const voiceRows = voices.map((sp) => {
    const m = mixById.get(sp.id);
    if (!m) return '';
    const cuid = sp.id.slice(3);
    const c = game.state.creatures[cuid];
    const cdef = c ? CREATURES[c.speciesId] : null;
    const sub = cdef ? `${roleLabel(cdef.music.role)} · Lv ${c?.level ?? 1} · ${stageName(c?.stage ?? 0)}` : '';
    const solo = game.soloChannel === sp.id;
    const quietBySolo = !m.mute && game.soloChannel !== null && game.soloChannel !== sp.id;
    const stateTxt = m.mute ? 'quiet' : quietBySolo ? 'waiting for solo' : solo ? 'solo' : 'singing';
    const own = c?.voiceOverride;
    const voiceId = sp.music?.voice ?? 'vox-air';
    const ownHarmony = cdef?.music.harmony ?? 'third';
    const harmony = c?.harmony ?? '';
    const harmonySel = `<label class="harmony-pick"><span class="card-sub">Harmony:</span><select class="input input-sm" data-select="harmony" data-id="${cuid}" aria-label="Harmony for ${esc(sp.name)}">
          <option value="" ${harmony === '' ? 'selected' : ''}>Own: ${HARMONY_SHORT[ownHarmony]}</option>
          ${HARMONY_MODES.map((m) => `<option value="${m}" ${harmony === m ? 'selected' : ''}>${HARMONY_LABELS[m]}</option>`).join('')}
          <option value="off" ${harmony === 'off' ? 'selected' : ''}>Off</option>
        </select></label>`;
    const vs = voiceStyle(voiceId);
    const altId = cdef?.music.altVoice;
    const alt = altId ? voiceStyle(altId) : null;
    const isAlt = !!altId && voiceId === altId;
    const altBtn = altId && alt
      ? `<button class="btn btn-sm voice-btn ${isAlt ? 'btn-mint' : 'btn-ghost'}" data-act="set-creature-voice" data-id="${cuid}" data-arg="${altId}" title="Use this species' alternative voice" aria-pressed="${isAlt}">${icon(alt.icon)} Alt: ${esc(alt.name)}</button>`
      : '';
    const open = s.voicePickerFor === cuid;
    let picker = '';
    if (open && cdef) {
      const choices = voiceChoicesFor(cdef.music);
      const groups = (['vocal', 'instrumental', 'special'] as const).map((fam) => {
        const list = choices.filter((x) => x.family === fam);
        if (list.length === 0) return '';
        return `<div class="voice-group"><span class="voice-group-label">${VOICE_FAMILY_LABEL[fam]}</span><div class="row wrap" style="gap:5px">${list.map((v) => {
          const on = voiceId === v.id;
          const orig = v.id === cdef.music.voice;
          const isAlternative = v.id === cdef.music.altVoice;
          return `<button class="chip voice-chip ${on ? 'sel' : ''}" data-act="set-creature-voice" data-id="${cuid}" data-arg="${v.id}" title="${esc(v.blurb)}" aria-pressed="${on}">${icon(v.icon)} ${esc(v.name)}${orig ? ' ★' : isAlternative ? ' ◆' : ''}</button>`;
        }).join('')}</div></div>`;
      }).join('');
      picker = `<div class="voice-picker" role="group" aria-label="Sound for ${esc(sp.name)}">
        ${own ? `<div><button class="chip voice-chip" data-act="set-creature-voice" data-id="${cuid}" data-arg="default">↩ Back to the original voice (${esc(voiceStyle(cdef.music.voice)?.name ?? cdef.music.voice)})</button></div>` : ''}
        ${groups}
        ${alt ? `<div><button class="chip voice-chip ${isAlt ? 'sel' : ''}" data-act="set-creature-voice" data-id="${cuid}" data-arg="${alt.id}" title="${esc(alt.blurb)}">${icon(alt.icon)} ◆ This species' alternative: ${esc(alt.name)}</button></div>` : ''}
        <div class="card-sub">★ is this species' original voice. ◆ is its own alternative voice. Tap a sound to hear it. Each character keeps its own sound, so one island can have many different sounds.</div>
      </div>`;
    }
    return `<div class="chan-row voice ${m.mute ? 'muted' : ''} ${quietBySolo ? 'shadowed' : ''}">
      <div class="chan-name"><span class="ch-ico">${icon(sp.icon ?? 'creatures')}</span>
        <span class="nm">${esc(sp.name)}${solo ? ' <span class="chip" style="padding:1px 7px">SOLO</span>' : ''}<small>${esc(sub)} · ${stateTxt}</small></span></div>
      <div class="chan-btns">
        <button class="btn btn-sm sound-toggle ${m.mute ? '' : 'btn-mint'}" data-act="toggle-mute" data-id="${sp.id}" aria-pressed="${m.mute}">${m.mute ? `${icon('mute')} Off — tap to sing` : `${icon('wave')} On — tap to mute`}</button>
        <button class="mini-btn ${solo ? 'on-s' : ''}" data-act="toggle-solo" data-id="${sp.id}" title="Solo this voice" aria-label="Solo ${esc(sp.name)}" aria-pressed="${solo}">S</button>
        <button class="mini-btn" data-act="preview-creature" data-uid="${cuid}" title="Audition this voice" aria-label="Audition ${esc(sp.name)}">${icon('wave')}</button>
      </div>
      <div class="chan-vol"><span>Vol</span><input type="range" min="0" max="1" step="0.05" value="${m.volume}" data-slider="channel-volume" data-id="${sp.id}" aria-label="Volume for ${esc(sp.name)}" /><span style="width:34px;text-align:right">${Math.round(m.volume * 100)}%</span></div>
      <div class="voice-line"><span class="card-sub">Sound:</span>
        <button class="btn btn-ghost btn-sm voice-btn" data-act="voice-picker" data-id="${cuid}" title="Change the sound for ${esc(sp.name)}" aria-expanded="${open}">        ${vs ? icon(vs.icon) + ' ' + esc(vs.name) : icon('note') + ' Sound'}${own ? ' ✎' : ''} ▾</button>
        ${altBtn}
        ${own ? '<span class="chip" style="padding:1px 7px">own sound</span>' : '<span class="card-sub">original</span>'}
        ${harmonySel}
      </div>
      ${picker}
    </div>`;
  }).join('');

  const otherRows = others.map((sp) => {
    const m = mixById.get(sp.id);
    if (!m) return '';
    const sub = sp.kind === 'ambient' ? 'Soft island atmosphere' : sp.id === 'backing' ? 'Island band (drums, bass, chords)' : 'Musical structure layer';
    return `<div class="chan-row ${m.mute ? 'muted' : ''}">
      <div class="chan-name"><span class="ch-ico">${icon(sp.icon ?? (sp.id === 'backing' ? 'sounds' : 'el-nature'))}</span>
        <span class="nm">${esc(sp.name)}${m.solo ? ' <span class="chip" style="padding:1px 7px">SOLO</span>' : ''}<small>${esc(sub)} · ${m.mute ? 'quiet' : 'playing'}</small></span></div>
      <div class="chan-btns">
        <button class="mini-btn ${m.mute ? 'on-m' : ''}" data-act="toggle-mute" data-id="${sp.id}" title="Mute / unmute" aria-label="Mute ${esc(sp.name)}" aria-pressed="${m.mute}">M</button>
        <button class="mini-btn ${m.solo ? 'on-s' : ''}" data-act="toggle-solo" data-id="${sp.id}" title="Solo this channel" aria-label="Solo ${esc(sp.name)}" aria-pressed="${m.solo}">S</button>
      </div>
      <div class="chan-vol"><span>Vol</span><input type="range" min="0" max="1" step="0.05" value="${m.volume}" data-slider="channel-volume" data-id="${sp.id}" aria-label="Volume for ${esc(sp.name)}" /><span style="width:34px;text-align:right">${Math.round(m.volume * 100)}%</span></div>
    </div>`;
  }).join('');

  const presets = `<div class="mix-presets">
    <button class="btn btn-sm ${presetOn('all') ? 'btn-mint' : 'btn-ghost'}" data-act="mix-preset" data-id="all">${icon('wave')} All on</button>
    <button class="btn btn-sm ${presetOn('voices') ? 'btn-mint' : 'btn-ghost'}" data-act="mix-preset" data-id="voices">${icon('mic')} Voices only</button>
    <button class="btn btn-sm ${presetOn('band') ? 'btn-mint' : 'btn-ghost'}" data-act="mix-preset" data-id="band">${icon('sounds')} Band only</button>
  </div>`;

  const styleBtns = `<div class="grid-3">${def.music.styles.map((st) => `<button class="card selectable ${st.id === isl.styleId ? 'selected' : ''}" data-act="set-style" data-id="${st.id}">
    <div class="card-title">${icon(ALL_THEMES.find((t) => t.id === st.theme)?.icon ?? 'note')} ${esc(st.name)}</div>
    <div class="card-sub">${esc(st.theme)} · ${Math.max(60, def.music.bpm + st.bpmDelta)} BPM</div>
    <div class="card-desc">${esc(st.description)}</div></button>`).join('')}</div>`;

  const themeChips = ALL_THEMES.map((t) => `<button class="chip" data-act="preview-theme" data-id="${t.id}" title="${esc(t.blurb)}">${icon(t.icon)} ${esc(t.name)}</button>`).join('');

  const songs = game.state.songs.map((song) => `<div class="card">
    <div class="row between wrap">
      <div class="grow"><div class="card-title">${icon('note')} ${esc(song.name)}</div>
        <div class="card-sub">${esc(ISLANDS[song.islandId].name)} · ${esc(song.theme)} · ${song.bpm} BPM · ${song.arrangement.length} voices · ${new Date(song.createdAt).toLocaleDateString()}</div>
        <div class="row wrap" style="gap:3px;margin-top:5px">${song.arrangement.slice(0, 8).map((a) => `<span class="chip">${esc(CREATURES[a.speciesId]?.name ?? a.speciesId)}${a.muted ? ` ${icon('mute')}` : ''}</span>`).join('')}</div>
      </div>
      <div class="row wrap" style="gap:5px">
        <button class="btn btn-sm" data-act="play-song" data-id="${song.id}">${icon('play')} Play</button>
        <button class="btn btn-ghost btn-sm" data-act="share-song" data-id="${song.id}">${icon('link')} Share</button>
        <button class="btn btn-ghost btn-sm" data-act="delete-song" data-id="${song.id}" title="Delete song">${icon('trash')}</button>
      </div>
    </div>
  </div>`).join('');

  const shareBox = s.shareCode
    ? `<div class="picker"><div class="card-sub">Share this code with a friend — they can import it in their Sounds panel.</div><textarea class="input" id="share-code-box" readonly rows="3">${esc(s.shareCode)}</textarea><div class="row wrap" style="gap:6px"><button class="btn btn-sm" data-act="copy-share">${icon('copy')} Copy code</button><button class="btn btn-ghost btn-sm" data-act="close-share">Close</button></div></div>`
    : '';

  return `
    <div class="card">
      <div class="row between wrap">
        <div class="grow"><div class="card-title">${esc(def.name)} — ${esc(style.name)}</div>
          <div class="card-sub">${esc(style.theme)} · ${bpm} BPM · key ${midiName(root)} ${esc(def.music.scale)} · ${audibleVoices} of ${voices.length} voice${voices.length === 1 ? '' : 's'} playing</div></div>
        <div class="row" style="gap:6px">
          <button class="btn ${playing ? 'btn-ghost' : ''} btn-sm" data-act="toggle-pause">${playing ? `${icon('pause')} Pause music` : `${icon('play')} Play music`}</button>
        </div>
      </div>
      <div class="note-box" style="margin-top:8px">${icon('sounds')} <b>Chorus Bonus: +${bonusPct}% coins</b> — ${roles} voice type${roles === 1 ? '' : 's'} singing. Each different voice type adds +5% coins on this island (max +35%). Muted voices do not count.</div>
    </div>

    <div class="section-title">Tempo, beats &amp; pitch <small>changes the whole island</small></div>
    <div class="card stack sound-lab">
      <label class="field-label" for="sl-tempo">Tempo — <span id="tempo-val">${bpm} BPM</span> <span class="card-sub">(style default ${baseBpm})</span></label>
      <input id="sl-tempo" type="range" min="-30" max="30" step="1" value="${tempoOff}" data-slider="tempo" aria-label="Tempo offset in beats per minute" />
      <label class="field-label" for="sl-swing">Beats — <span id="swing-val">${swingWord(swingVal)} (${Math.round(swingVal * 100)}%)</span> <span class="card-sub">${isl.swing === undefined ? 'theme default' : 'your setting'}</span></label>
      <input id="sl-swing" type="range" min="0" max="100" step="1" value="${swingPct}" data-slider="swing" aria-label="Beat swing" />
      <label class="field-label" for="sl-pitch">Pitch — <span id="pitch-val">${esc(midiName(root))} ${esc(def.music.scale)}</span> <span class="card-sub">${pitchShift === 0 ? 'island key' : `${pitchShift > 0 ? '+' : ''}${pitchShift} semitone${Math.abs(pitchShift) === 1 ? '' : 's'}`}</span></label>
      <input id="sl-pitch" type="range" min="-6" max="6" step="1" value="${pitchShift}" data-slider="pitch" aria-label="Pitch shift in semitones" />
      <div class="row wrap" style="gap:6px;align-items:center"><button class="btn btn-ghost btn-sm" data-act="reset-sound-lab">${icon('rotate')} Reset tempo, beats &amp; pitch</button><span class="card-sub">Volume: use each voice's Vol slider below, or Levels at the bottom.</span></div>
    </div>

    <div class="section-title">Voices on stage <small>tap a voice to turn it off or on</small></div>
    ${presets}
    <div class="stack" style="margin-top:8px">${voiceRows || `<div class="card card-sub">No creatures are on stage yet. Give a creature a home from its card ("Find a home"), then come back to mix its voice.</div>`}</div>

    <div class="section-title">Band &amp; atmosphere <small>the backing behind your voices</small></div>
    <div class="stack">${otherRows}</div>

    <div class="section-title">Island style <small>changes the backing band and tempo</small></div>
    ${styleBtns}
    <div class="section-title">Try a theme <small>4-bar preview over your island</small></div>
    <div class="row wrap" style="gap:5px">${themeChips}</div>

    <div class="section-title">Songbook <small>${game.state.songs.length}/30 saved mixes</small></div>
    <div class="row wrap" style="gap:6px;margin-bottom:8px">
      <input class="input" id="song-name-input" placeholder="Name your mix…" maxlength="32" style="flex:1;min-width:170px" />
      <button class="btn btn-sm" data-act="save-song">${icon('bookmark')} Save current mix</button>
    </div>
    ${shareBox}
    <div class="stack" style="margin-top:8px">${songs || `<div class="card card-sub">No saved songs yet. Shape a mix you like, then save it here. Saved songs replay with the same voices, mute states and style.</div>`}</div>

    <div class="section-title">Import a shared song</div>
    <div class="row wrap" style="gap:6px">
      <input class="input" id="song-import-input" placeholder="Paste a HELIOS1.… song code" style="flex:1;min-width:180px" />
      <button class="btn btn-ghost btn-sm" data-act="import-song">${icon('download')} Import</button>
    </div>

    <div class="section-title">Levels</div>
    <div class="card stack">
      <label class="field-label" for="vol-master">Master volume — ${Math.round(game.state.settings.masterVolume * 100)}%</label>
      <input id="vol-master" type="range" min="0" max="1" step="0.05" value="${game.state.settings.masterVolume}" data-slider="master" />
      <label class="field-label" for="vol-music">Music volume — ${Math.round(game.state.settings.musicVolume * 100)}%</label>
      <input id="vol-music" type="range" min="0" max="1" step="0.05" value="${game.state.settings.musicVolume}" data-slider="music" />
      <label class="field-label" for="vol-sfx">Sound effects volume — ${Math.round(game.state.settings.sfxVolume * 100)}%</label>
      <input id="vol-sfx" type="range" min="0" max="1" step="0.05" value="${game.state.settings.sfxVolume}" data-slider="sfx" />
    </div>`;
}

