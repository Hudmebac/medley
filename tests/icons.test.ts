import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { glyphNames, glyphPalette, hasIcon, icon } from '../src/ui/icons';
import { ELEMENTS } from '../src/data/elements';
import { FOODS } from '../src/data/foods';
import { VOICE_STYLES } from '../src/data/voices';
import { ALL_THEMES } from '../src/ui/sheet-quests-music';
import { ARCHETYPE_ICONS, BUILDING_ICONS } from '../src/ui/helpers';
import { CREATURE_LIST } from '../src/data/creatures';
import { BUILDINGS } from '../src/data/buildings';
import { EVENTS } from '../src/data/events';
import { AVATARS, GIFT_KINDS } from '../src/data/social';
import { NAV_ITEMS } from '../src/ui/ui-hud';
import { PANEL_META } from '../src/ui/panel';

describe('Helios icon set (sun-seal glyphs)', () => {
  it('lists unique glyph names that all draw real SVG shapes', () => {
    const names = glyphNames();
    expect(names.length).toBeGreaterThan(100);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) {
      const svg = icon(n);
      expect(svg, n).toMatch(/^<svg class="hx[^"]*" viewBox="0 0 24 24"/);
      expect(svg, n).toMatch(/<(path|circle|rect|ellipse)/);
      expect(svg, n).not.toMatch(/undefined|NaN/);
    }
    expect(icon('coin')).toContain('class="hx"');
    expect(icon('coin', 'lg')).toContain('class="hx lg"');
  });

  it('themes every glyph with a three-colour palette and coloured shapes', () => {
    const names = glyphNames();
    for (const n of names) {
      const p = glyphPalette(n);
      expect(p, n).toHaveLength(3);
      for (const c of p) expect(c, n).toMatch(/^#[0-9a-f]{6}$/i);
      const svg = icon(n);
      expect(svg, n).toContain(`style="--i-a:${p[0]};--i-b:${p[1]};--i-s:${p[2]}"`);
      expect(svg, n).toMatch(/class="(?:f|a|x|b|c|s|g)"/);
    }
    expect(new Set(names.map((n) => glyphPalette(n).join(','))).size).toBeGreaterThan(100);
    expect(glyphPalette('coin')).toEqual(['#ffcc4d', '#ff9f1c', '#fff3b0']);
    expect(glyphPalette('theme-experimental')).toEqual(glyphPalette('flask'));
    expect(glyphPalette('🪙')).toEqual(glyphPalette('coin'));
  });

  it('gives every element, food, voice style and theme its own glyph', () => {
    const els = Object.values(ELEMENTS).map((e) => e.icon);
    expect(new Set(els).size).toBe(12);
    for (const g of els) expect(hasIcon(g), g).toBe(true);
    const foods = Object.values(FOODS).map((f) => f.icon);
    expect(new Set(foods).size).toBe(foods.length);
    for (const g of foods) expect(hasIcon(g), g).toBe(true);
    for (const v of VOICE_STYLES) expect(hasIcon(v.icon), v.id).toBe(true);
    for (const t of ALL_THEMES) expect(hasIcon(t.icon), t.id).toBe(true);
  });

  it('covers archetypes, buildings, navigation, panels, events, gifts and avatars', () => {
    for (const [k, g] of Object.entries(ARCHETYPE_ICONS)) expect(hasIcon(g), k).toBe(true);
    for (const c of CREATURE_LIST) expect(hasIcon(ARCHETYPE_ICONS[c.archetype] ?? ''), c.archetype).toBe(true);
    for (const [k, g] of Object.entries(BUILDING_ICONS)) expect(hasIcon(g), k).toBe(true);
    for (const b of Object.values(BUILDINGS)) expect(BUILDING_ICONS[b.icon], b.id).toBeTruthy();
    for (const n of NAV_ITEMS) expect(hasIcon(n.icon), n.id).toBe(true);
    for (const [id, meta] of Object.entries(PANEL_META)) expect(hasIcon(meta.icon), id).toBe(true);
    for (const ev of EVENTS) {
      expect(hasIcon(ev.currencyIcon), ev.id).toBe(true);
      for (const o of ev.shop) expect(hasIcon(o.icon), o.id).toBe(true);
    }
    for (const a of AVATARS) expect(hasIcon(a), a).toBe(true);
    for (const k of GIFT_KINDS) expect(hasIcon(k.icon), k.kind).toBe(true);
  });

  it('keeps old emoji values working through the alias table', () => {
    expect(icon('🪙')).toBe(icon('coin'));
    expect(icon('🧺')).toBe(icon('basket'));
    expect(icon('🎚️')).toBe(icon('sounds'));
    expect(hasIcon('not-a-real-glyph')).toBe(false);
  });

  it('UI code uses the icon set, not emoji', () => {
    const dir = path.join(process.cwd(), 'src', 'ui');
    const emoji = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;
    const offenders: string[] = [];
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.ts') || f === 'icons.ts') continue;
      const text = fs.readFileSync(path.join(dir, f), 'utf8');
      text.split('\n').forEach((line, i) => {
        // Rating stars and music accidentals are typographic symbols, not emoji.
        const cleaned = line.replace(/[★☆♯♭✎]/g, '');
        if (emoji.test(cleaned)) offenders.push(`${f}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });
});
