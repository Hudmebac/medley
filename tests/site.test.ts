import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8');

describe('public site pages', () => {
  it('home page links to Lore, Play Game and How Tos and does not load the game', () => {
    const html = read('index.html');
    expect(html).toContain('href="lore.html"');
    expect(html).toContain('href="play.html"');
    expect(html).toContain('href="download.html"');
    expect(html).toContain('href="how-to.html"');
    expect(html).toContain('Play in Browser');
    expect(html).toContain('Download for Windows');
    expect(html).toContain('/src/site.css');
    expect(html).not.toContain('/src/main.ts');
    expect(html).toMatch(/<h1[ >]/);
  });

  it('game shell lives on play.html and loads the game', () => {
    const html = read('play.html');
    expect(html).toContain('/src/main.ts');
    expect(html).toContain('/src/styles.css');
    expect(html).toContain('id="scene"');
    expect(html).toContain('id="ui"');
  });

  it('lore and how-to pages load the site style and link back to the game and each other', () => {
    for (const name of ['lore.html', 'how-to.html']) {
      const html = read(name);
      expect(html, name).toContain('/src/site.css');
      expect(html, name).toContain('href="play.html"');
      expect(html, name).toContain('href="index.html"');
      expect(html, name).toContain('href="how-to.html"');
      expect(html, name).toContain('href="lore.html"');
      expect(html, name).toContain('href="download.html"');
      expect(html, name).toMatch(/<h1[ >]/);
    }
    const lore = read('lore.html');
    for (const island of ['Verdant Valley', 'Ember Highlands', 'Crystal Tides', 'Thunder Peaks', 'Frozen Kingdom', 'Whispering Woods', 'Celestial Heights', 'Shadow Realm', 'Astral Sanctuary', 'Arcane Nexus']) {
      expect(lore, island).toContain(island);
    }
    const howto = read('how-to.html');
    expect(howto).toContain('id="breed"');
    expect(howto).toContain('id="sound"');
    expect(howto).toContain('id="controls"');
  });

  it('download page offers the browser, the installer and install help', () => {
    const html = read('download.html');
    expect(html).toContain('/src/site.css');
    expect(html).toMatch(/<h1[ >]/);
    expect(html).toContain('Play in Browser');
    expect(html).toContain('href="https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe" download');
    expect(html).toContain('How to install');
    expect(html).toContain('More info');
    expect(html).toContain('Run anyway');
    expect(html).toContain('isn\'t commonly downloaded');
    for (const href of ['index.html', 'lore.html', 'play.html', 'how-to.html']) expect(html).toContain(`href="${href}"`);
  });

  it('site pages contain no emoji', () => {
    for (const name of ['index.html', 'lore.html', 'how-to.html', 'download.html']) {
      expect(read(name), name).not.toMatch(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    }
  });

  it('mobile layout clears the real Netlify badge size and the phone bottom bar', () => {
    const game = read('src/styles.css');
    expect(game).toContain('--safe-b: env(safe-area-inset-bottom, 0px)');
    expect(game).toContain('--badge-h: 66px');
    expect(game).toContain('html:has(#nl-badge-frame) { --nav-lift: var(--badge-h); }');
    expect(game).toContain('(max-height: 560px) and (orientation: landscape)');
    expect(game).toContain('padding-bottom: calc(var(--nav-h) + 20px + var(--nav-lift) + var(--safe-b))');
    expect(game).toContain('(max-height: 560px) and (orientation: landscape) and (min-width: 761px)');
    expect(game).toContain('.toast-root { top: 82px; width: min(420px, calc(100vw - 16px)); }');
    const site = read('src/site.css');
    expect(site).toContain('padding-bottom: calc(76px + var(--safe-b))');
    const main = read('src/main.ts');
    expect(main).toContain('initBadgeLift()');
  });
});
