import { describe, expect, it } from 'vitest';
import { CREATURE_LIST } from '../src/data/creatures';
import { creaturePortrait, mixColor } from '../src/ui/characterArt';
import { creatureOrb } from '../src/ui/helpers';

describe('cute character portraits', () => {
  it('draws a real, procedural SVG portrait for every species', () => {
    const seen = new Set<string>();
    const plans = new Set<string>();
    for (const def of CREATURE_LIST) {
      const svg = creaturePortrait(def.id);
      expect(svg, def.id).toMatch(/^<svg class="cport" viewBox="0 0 64 64"/);
      expect(svg, def.id).toContain('</svg>');
      expect(svg, def.id).not.toMatch(/undefined|NaN|<image|href=|data:|<text/);
      expect((svg.match(/<(path|circle|ellipse|rect)/g) ?? []).length, def.id).toBeGreaterThan(10);
      // a face: two eye glints, a mouth and pink blush
      expect((svg.match(/fill="#fff"/g) ?? []).length, def.id).toBeGreaterThanOrEqual(2);
      expect(svg, def.id).toContain('#ff8fab');
      // the creature's own body colour and dark ink outline are used
      expect(svg.toLowerCase(), def.id).toContain(def.model.bodyColor.toLowerCase());
      expect(svg, def.id).toContain('#2a2038');
      // instrument charm is drawn for species with an instrument
      if (def.model.instrument !== 'none') {
        const hasCharm = svg.includes(def.model.accessoryColor ?? '#ffd166') ||
          (def.model.instrument === 'keys' && svg.includes('rx="1.2" fill="#fff6e8"'));
        expect(hasCharm, def.id).toBe(true);
      }
      seen.add(svg);
      plans.add(def.model.bodyPlan);
    }
    expect(seen.size).toBe(CREATURE_LIST.length);
    expect(plans.size).toBe(8);
  });

  it('uses skin colours for owned creatures and keeps a stable portrait', () => {
    for (const def of CREATURE_LIST) {
      expect(creaturePortrait(def.id), def.id).toBe(creaturePortrait(def.id));
    }
    const withSkin = CREATURE_LIST.find((d) => (d.skins?.length ?? 0) > 0)!;
    const skin = withSkin.skins![0];
    const base = creaturePortrait(withSkin.id);
    const skinned = creaturePortrait(withSkin.id, skin.id);
    expect(skinned).not.toBe(base);
    expect(skinned.toLowerCase()).toContain(skin.bodyColor.toLowerCase());
    expect(creaturePortrait(withSkin.id, 'missing-skin')).toBe(base);
  });

  it('puts the portrait, not a generic archetype glyph, in creature orbs', () => {
    const def = CREATURE_LIST[0];
    const orb = creatureOrb(def.id);
    expect(orb).toContain('class="creature-orb');
    expect(orb).toContain('class="cport"');
    expect(orb).not.toContain('class="hx');
    expect(orb).toContain(creaturePortrait(def.id));
    expect(creatureOrb(def.id, 'xl', 'skinned', undefined)).toContain('creature-orb xl skinned');

    const withSkin = CREATURE_LIST.find((d) => (d.skins?.length ?? 0) > 0)!;
    const skin = withSkin.skins![0];
    expect(creatureOrb(withSkin.id, 'lg', '', skin.id)).toContain(creaturePortrait(withSkin.id, skin.id));
    expect(creatureOrb('not-a-species')).toContain('class="hx');
  });

  it('mixes colours and clamps the blend factor', () => {
    expect(mixColor('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixColor('#ff0000', '#0000ff', -1)).toBe('#ff0000');
    expect(mixColor('#ff0000', '#0000ff', 2)).toBe('#0000ff');
  });
});
