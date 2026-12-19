// Shared music controls for one creature (used in the Sounds panel and in Character Details).
import type { CreatureDef, HarmonySetting, VoiceId } from '../core/types';
import { VOICE_FAMILY_LABEL, voiceChoicesFor, voiceStyle } from '../data/voices';
import { HARMONY_LABELS, HARMONY_MODES, HARMONY_SHORT } from '../data/harmony';
import { icon } from './icons';
import { esc } from './helpers';

export interface VoiceControlParams {
  uid: string;
  name: string;
  def: CreatureDef;
  voiceId: VoiceId;
  hasOverride: boolean;
  open: boolean;
}

/** Button that opens or closes the sound picker for one creature. */
export function creatureVoiceButtonHtml(p: VoiceControlParams): string {
  const vs = voiceStyle(p.voiceId);
  return `<button class="btn btn-ghost btn-sm voice-btn" data-act="voice-picker" data-id="${p.uid}" title="Change the sound for ${esc(p.name)}" aria-expanded="${p.open}">${vs ? icon(vs.icon) + ' ' + esc(vs.name) : icon('note') + ' Sound'}${p.hasOverride ? ' ✎' : ''} ▾</button>`;
}

/** Quick button for this species' own alternative voice. Empty when the species has none. */
export function creatureAltButtonHtml(p: { uid: string; def: CreatureDef; voiceId: VoiceId }): string {
  const altId = p.def.music.altVoice;
  const alt = altId ? voiceStyle(altId) : null;
  if (!altId || !alt) return '';
  const isAlt = p.voiceId === altId;
  return `<button class="btn btn-sm voice-btn ${isAlt ? 'btn-mint' : 'btn-ghost'}" data-act="set-creature-voice" data-id="${p.uid}" data-arg="${altId}" title="Use this species' alternative voice" aria-pressed="${isAlt}">${icon(alt.icon)} Alt: ${esc(alt.name)}</button>`;
}

/** Grouped sound picker. Empty when closed. */
export function creatureVoicePickerHtml(p: VoiceControlParams): string {
  if (!p.open) return '';
  const choices = voiceChoicesFor(p.def.music);
  const groups = (['vocal', 'instrumental', 'special'] as const).map((fam) => {
    const list = choices.filter((x) => x.family === fam);
    if (list.length === 0) return '';
    return `<div class="voice-group"><span class="voice-group-label">${VOICE_FAMILY_LABEL[fam]}</span><div class="row wrap" style="gap:5px">${list.map((v) => {
      const on = p.voiceId === v.id;
      const orig = v.id === p.def.music.voice;
      const isAlternative = v.id === p.def.music.altVoice;
      return `<button class="chip voice-chip ${on ? 'sel' : ''}" data-act="set-creature-voice" data-id="${p.uid}" data-arg="${v.id}" title="${esc(v.blurb)}" aria-pressed="${on}">${icon(v.icon)} ${esc(v.name)}${orig ? ' ★' : isAlternative ? ' ◆' : ''}</button>`;
    }).join('')}</div></div>`;
  }).join('');
  const altId = p.def.music.altVoice;
  const alt = altId ? voiceStyle(altId) : null;
  const isAlt = !!altId && p.voiceId === altId;
  return `<div class="voice-picker" role="group" aria-label="Sound for ${esc(p.name)}">
    ${p.hasOverride ? `<div><button class="chip voice-chip" data-act="set-creature-voice" data-id="${p.uid}" data-arg="default">↩ Back to the original voice (${esc(voiceStyle(p.def.music.voice)?.name ?? p.def.music.voice)})</button></div>` : ''}
    ${groups}
    ${alt ? `<div><button class="chip voice-chip ${isAlt ? 'sel' : ''}" data-act="set-creature-voice" data-id="${p.uid}" data-arg="${alt.id}" title="${esc(alt.blurb)}">${icon(alt.icon)} ◆ This species' alternative: ${esc(alt.name)}</button></div>` : ''}
    <div class="card-sub">★ is this species' original voice. ◆ is its own alternative voice. Tap a sound to hear it. Each character keeps its own sound, so one island can have many different sounds.</div>
  </div>`;
}

/** Harmony picker for one creature. Undefined = the species' own harmony. */
export function creatureHarmonySelectHtml(uid: string, def: CreatureDef, harmony?: HarmonySetting): string {
  const ownHarmony = def.music.harmony ?? 'third';
  const value = harmony ?? '';
  return `<label class="harmony-pick"><span class="card-sub">${icon('harmony')} Harmony:</span><select class="input input-sm" data-select="harmony" data-id="${uid}" aria-label="Harmony for ${esc(def.name)}">
    <option value="" ${value === '' ? 'selected' : ''}>Own: ${HARMONY_SHORT[ownHarmony]}</option>
    ${HARMONY_MODES.map((m) => `<option value="${m}" ${value === m ? 'selected' : ''}>${HARMONY_LABELS[m]}</option>`).join('')}
    <option value="off" ${value === 'off' ? 'selected' : ''}>Off</option>
  </select></label>`;
}
