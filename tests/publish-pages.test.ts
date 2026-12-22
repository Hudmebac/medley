import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const pagesUrl = pathToFileURL(path.join(root, 'tools/publish-pages.mjs')).href;

type FakeResponse = { ok: boolean; status: number; text: () => Promise<string> };
const html = (assets: string[], title: string) => `<!doctype html><html><head><title>${title}</title>${assets.map((a) => `<link rel="stylesheet" href="./${a}">`).join('')}</head><body><script type="module" src="./${assets.find((a) => a.endsWith('.js')) || ''}"></script></body></html>`;
const response = (body: string, status = 200): FakeResponse => ({ ok: status >= 200 && status < 300, status, text: async () => body });

describe('GitHub Pages publish tool', () => {
  it('is wired as npm run publish:pages', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    expect(pkg.scripts['publish:pages']).toBe('node tools/publish-pages.mjs');
    const src = fs.readFileSync(path.join(root, 'tools/publish-pages.mjs'), 'utf8');
    expect(src).toContain('gh-pages');
    expect(src).toContain("'worktree', 'add'");
    expect(src).toContain('waitForLiveAssets');
  });

  it('finds the built asset names referenced by a page', async () => {
    const mod: any = await import(pagesUrl);
    const list = mod.referencedAssets('<script src="./assets/play-A1.js"></script><link href="./assets/play-B2.css"><link href="./assets/play-A1.js">');
    expect(list).toEqual(['assets/play-A1.js', 'assets/play-B2.css']);
    expect(mod.referencedAssets('<p>nothing</p>')).toEqual([]);
    expect(mod.PAGES_BRANCH).toBe('gh-pages');
    expect(mod.PAGES_URL).toBe('https://hudmebac.github.io/medley/');
  });

  it('replaces old worktree files with dist but keeps .git', async () => {
    const mod: any = await import(pagesUrl);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'helios-pages-test-'));
    try {
      const dist = path.join(tmp, 'dist');
      const target = path.join(tmp, 'target');
      fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
      fs.mkdirSync(path.join(target, 'assets'), { recursive: true });
      fs.writeFileSync(path.join(dist, 'play.html'), 'new play');
      fs.writeFileSync(path.join(dist, 'assets/play-new.js'), 'new js');
      fs.writeFileSync(path.join(target, 'play.html'), 'old play');
      fs.writeFileSync(path.join(target, 'assets/play-old.js'), 'old js');
      fs.writeFileSync(path.join(target, '.git'), 'gitdir: somewhere');
      mod.copyDistContents(dist, target);
      expect(fs.readFileSync(path.join(target, 'play.html'), 'utf8')).toBe('new play');
      expect(fs.readFileSync(path.join(target, 'assets/play-new.js'), 'utf8')).toBe('new js');
      expect(fs.existsSync(path.join(target, 'assets/play-old.js'))).toBe(false);
      expect(fs.readFileSync(path.join(target, '.git'), 'utf8')).toBe('gitdir: somewhere');
      expect(() => mod.copyDistContents(path.join(tmp, 'missing'), target)).toThrow(/No built site/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('waits for GitHub Pages to show the new asset names, then succeeds', async () => {
    const mod: any = await import(pagesUrl);
    const playNew = ['assets/play-new.js', 'assets/play-new.css'];
    const homeNew = ['assets/site-new.css'];
    let calls = 0;
    const fetchImpl = async (url: string) => {
      const round = Math.floor(calls / 2);
      calls++;
      const fresh = round >= 1;
      if (url.includes('play.html')) return response(html(fresh ? playNew : ['assets/play-old.js', 'assets/play-old.css'], 'Play'), 200);
      return response(html(fresh ? homeNew : ['assets/site-old.css'], 'Home'), 200);
    };
    const live = await mod.waitForLiveAssets(playNew, homeNew, {
      fetchImpl,
      timeoutMs: 1000,
      intervalMs: 1,
      sleep: async () => {},
    });
    expect(live).toEqual({ play: [...playNew].sort(), home: homeNew });
    expect(calls).toBe(4);
  });

  it('fails when GitHub Pages never serves the new files', async () => {
    const mod: any = await import(pagesUrl);
    const fetchImpl = async (url: string) => response(html(url.includes('play.html') ? ['assets/play-old.js'] : ['assets/site-old.css'], 'Old'));
    await expect(
      mod.waitForLiveAssets(['assets/play-new.js'], ['assets/site-new.css'], {
        fetchImpl,
        timeoutMs: 5,
        intervalMs: 1,
        sleep: async () => {},
      }),
    ).rejects.toThrow(/did not serve the new build/);
  });
});
