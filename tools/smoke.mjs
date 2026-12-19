// Helios: Medley - headless smoke test.
// Usage: node tools/smoke.mjs [url] [screenshotDir]
// Requires a running server (npm run preview) and a local Chrome or Edge.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = process.argv[2] || 'http://127.0.0.1:4173/';
// The smoke test starts on the Home page (index.html) and clicks through to the game (play.html).
const BASE = URL.replace(/\/[^/]*\.html$/, '/');
const PAGE_URL = (name) => BASE + name;
const OUT = process.argv[3] || path.join(os.tmpdir(), 'helios-smoke');
fs.mkdirSync(OUT, { recursive: true });

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) { console.error('No Chrome/Edge executable found. Set CHROME_PATH.'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = { checks: [], errors: [], screenshots: [], info: {} };
function check(name, ok, detail = '') {
  results.checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: [
    '--no-sandbox', '--disable-setuid-sandbox', '--window-size=1440,900', '--ignore-gpu-blocklist',
    '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-dev-shm-usage',
  ],
  defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
  protocolTimeout: 180000,
});

const page = await browser.newPage();
const consoleErrors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') {
    const t = msg.text();
    if (/AudioContext was not allowed to start|autoplay/i.test(t)) return;
    consoleErrors.push(t);
  }
});
page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));

async function shot(name) {
  const file = path.join(OUT, name);
  try { await page.screenshot({ path: file }); results.screenshots.push(file); } catch (e) { console.log('screenshot failed', name, e.message); }
}
async function click(selector, timeout = 5000) {
  try {
    // Poll on a timer, not on animation frames: software WebGL frames can stall for seconds
    // while a blurred overlay is open, and animation-frame polling then misses the timeout.
    await page.waitForFunction((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }, { timeout, polling: 100 }, selector);
  } catch {
    // The page can freeze for several seconds in software WebGL while a blurred overlay is open.
    // page.evaluate waits for the main thread without a short timeout, so try a direct DOM click there.
    const clicked = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      if (!el.disabled) el.click();
      return true;
    }, selector);
    if (clicked) return;
    let diag = '';
    try {
      diag = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        const r = el ? el.getBoundingClientRect() : null;
        const ov = document.querySelector('.overlay');
        return JSON.stringify({ exists: !!el, rect: r ? [Math.round(r.width), Math.round(r.height)] : null, overlay: ov ? ov.textContent.slice(0, 60) : null, confirm: window.__helios?.ui?.s?.confirm?.title || null, panel: window.__helios?.ui?.s?.panel || null, vis: document.visibilityState });
      }, selector);
    } catch (e) { diag = 'diag failed: ' + e.message.slice(0, 80); }
    throw new Error(`Click target did not appear: ${selector} ${diag}`);
  }
  // DOM click: panels can re-render between frames, which detaches Puppeteer's node handle.
  await page.evaluate((sel) => { const el = document.querySelector(sel); if (el && !el.disabled) el.click(); }, selector);
}
async function state(fn, arg) { return page.evaluate(fn, arg); }
async function openPanel(id) {
  const inNav = await state((pid) => !!document.querySelector('.nav-dock [data-id="' + pid + '"]'), id);
  if (inNav) return click('.nav-dock [data-act="open-panel"][data-id="' + id + '"]');
  // Market, Events, Circle and Settings live in the "More" hub.
  await click('.nav-dock [data-act="open-panel"][data-id="more"]');
  await sleep(320);
  await click('.panel [data-act="open-panel"][data-id="' + id + '"]');
  await sleep(120);
}
async function clickAtText(selector, text) {
  await page.waitForFunction((sel, txt) => [...document.querySelectorAll(sel)].some((el) => el.getBoundingClientRect().width > 0 && (el.textContent || '').includes(txt)), { timeout: 5000 }, selector, text);
  await page.evaluate((sel, txt) => { const el = [...document.querySelectorAll(sel)].find((x) => (x.textContent || '').includes(txt)); if (el && !el.disabled) el.click(); }, selector, text);
}
async function step(name, fn) {
  try { await fn(); } catch (e) { check(name, false, e.message.slice(0, 200)); }
}

try {
  // ---- Home page and static pages
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('body.home', { timeout: 15000 });
  await sleep(500);
  await shot('00-home.png');
  const home = await state(() => ({
    title: document.title,
    links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')),
    text: (document.body.textContent || '').replace(/\s+/g, ' '),
  }));
  check('Home page links to Lore, Play Game and How Tos', ['lore.html', 'play.html', 'how-to.html'].every((h) => home.links.includes(h)) && /Lore/.test(home.text) && /Play Game/.test(home.text) && /How Tos/.test(home.text), JSON.stringify({ title: home.title, links: [...new Set(home.links)] }));
  const sub = await browser.newPage();
  await sub.setViewport({ width: 1440, height: 900 });
  await sub.goto(PAGE_URL('lore.html'), { waitUntil: 'domcontentloaded', timeout: 30000 });
  const lore = await sub.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('h1')?.textContent?.trim() ?? '',
    islands: document.querySelectorAll('.lore-island').length,
    nav: [...document.querySelectorAll('.site-nav a')].map((a) => a.getAttribute('href')),
  }));
  await sub.screenshot({ path: path.join(OUT, '00b-lore.png') });
  check('Lore page loads with the ten islands and site links', /Lore/.test(lore.h1) && lore.islands === 10 && lore.nav.includes('play.html') && lore.nav.includes('index.html') && lore.nav.includes('how-to.html'), JSON.stringify({ title: lore.title, h1: lore.h1, islands: lore.islands }));
  await sub.goto(PAGE_URL('how-to.html'), { waitUntil: 'domcontentloaded', timeout: 30000 });
  const howto = await sub.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('h1')?.textContent?.trim() ?? '',
    sections: document.querySelectorAll('main section').length,
    textLen: (document.querySelector('main')?.textContent || '').length,
  }));
  await sub.screenshot({ path: path.join(OUT, '00c-howto.png') });
  check('How Tos page loads with its guides', /How Tos/.test(howto.h1) && howto.sections >= 10 && howto.textLen > 2000, JSON.stringify({ title: howto.title, h1: howto.h1, sections: howto.sections, textLen: howto.textLen }));
  await sub.close();
  // The Play Game link opens the game.
  await click('a[href="play.html"]');
  await page.waitForFunction(() => !!window.__helios, { timeout: 30000 });
  await page.waitForSelector('.title-screen', { timeout: 15000 });
  await sleep(800);
  await shot('01-title.png');
  check('Play Game link opens the game title screen', await state(() => document.querySelectorAll('.title-menu .btn').length >= 1));

  // Clear any previous save for a deterministic run.
  await state(() => { try { localStorage.clear(); } catch {} });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__helios, { timeout: 30000 });
  await click('[data-act="title-new"]');
  await page.waitForFunction(() => window.__helios.game.started === true, { timeout: 40000 });
  await sleep(2600);
  await sleep(300);
  await state(() => window.__helios.game.select(null));
  await sleep(300);
  await shot('02-island-start.png');
  const boot = await state(() => ({ creatures: Object.keys(window.__helios.game.state.creatures).length, buildings: window.__helios.game.island().buildings.length, channels: window.__helios.game.channelMix.length, canvas: [document.querySelector('#scene').width, document.querySelector('#scene').height] }));
  results.info.boot = boot;
  check('New game starts on Verdant Valley', boot.creatures === 2 && boot.buildings === 2 && boot.channels >= 3, JSON.stringify(boot));

  // ---- Quest claim
  await step('Open quests & claim welcome', async () => {
    await openPanel('quests');
    await sleep(400);
    await shot('03-quests.png');
    const before = await state(() => ({
      tabs: [...document.querySelectorAll('[data-act="quests-tab"]')].map((e) => e.textContent.trim()),
      first: document.querySelector('.quest-row .q-title')?.textContent.trim() ?? '',
      firstHasClaim: !!document.querySelector('.quest-row [data-act="claim-quest"]'),
      welcomeTitle: window.__helios.game.listActiveQuests().find((q) => q.def.id === 'q_welcome')?.def.title ?? '',
    }));
    check('Quests panel has a Claimed tab', before.tabs.some((t) => t.startsWith('Claimed')), JSON.stringify(before.tabs));
    check('Claimable quest is first in the Story list', before.first === before.welcomeTitle && before.firstHasClaim, JSON.stringify(before));
    await click('[data-act="claim-quest"][data-id="q_welcome"]');
    await sleep(500);
    const ok = await state(() => !!window.__helios.game.state.quests.claimed['q_welcome']);
    check('Welcome quest claimed', ok);
    const after = await state(() => ({
      storyHasWelcome: [...document.querySelectorAll('.quest-row .q-title')].some((e) => e.textContent.includes('Welcome')),
      claimedTab: [...document.querySelectorAll('[data-act="quests-tab"]')].find((e) => e.textContent.trim().startsWith('Claimed'))?.textContent.trim() ?? '',
    }));
    check('Claimed quest leaves the Story list and the Claimed tab counts it', !after.storyHasWelcome && after.claimedTab === 'Claimed (1)', JSON.stringify(after));
    await click('[data-act="quests-tab"][data-id="claimed"]');
    await sleep(350);
    const claimedView = await state(() => ({
      rows: [...document.querySelectorAll('.quest-row')].map((e) => ({ title: e.querySelector('.q-title')?.textContent.trim() ?? '', chip: e.querySelector('.chip')?.textContent.trim() ?? '', claimBtn: !!e.querySelector('[data-act="claim-quest"]') })),
      welcomeTitle: window.__helios.game.listActiveQuests().find((q) => q.def.id === 'q_welcome')?.def.title ?? '',
    }));
    check('Claimed tab shows the claimed quest with no Claim button', claimedView.rows.length === 1 && claimedView.rows[0].title === claimedView.welcomeTitle && claimedView.rows[0].chip === 'Claimed' && !claimedView.rows[0].claimBtn, JSON.stringify(claimedView));
    await click('[data-act="quests-tab"][data-id="daily"]');
    await sleep(350);
    const daily = await state(() => {
      const g = window.__helios.game;
      const q = g.listActiveQuests().find((x) => x.kind === 'daily');
      g.state.daily.progress[q.def.id] = q.def.target;
      g.emitState();
      return { id: q.def.id, title: q.def.title };
    });
    await sleep(450);
    const dailyTop = await state(() => ({
      first: document.querySelector('.quest-row .q-title')?.textContent.trim() ?? '',
      claimBtn: document.querySelector('.quest-row [data-act="claim-quest"]')?.getAttribute('data-id') ?? '',
    }));
    check('Finished daily quest moves to the top of the list', dailyTop.claimBtn === daily.id && dailyTop.first.includes(daily.title), JSON.stringify({ daily, dailyTop }));
    await state(() => { const g = window.__helios.game; g.state.daily.progress = {}; g.emitState(); });
    await sleep(350);
    await click('.panel-head [data-act="close-panel"]');
    await sleep(300);
  });

  // ---- Feed
  await step('Feed Pipmoss via tutorial button', async () => {
    await click('[data-act="tut-feed"]');
    await sleep(500);
    await shot('04-creature-feed.png');
    const f0 = await state(() => ({
      basket: document.querySelector('.hud-right .food-pill')?.textContent?.trim() || '',
      ico: !!document.querySelector('.hud-right .food-pill .ico svg.hx'),
      head: document.querySelector('.picker .picker-head')?.textContent || '',
      rows: [...document.querySelectorAll('.picker .food-row')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
      total: Object.values(window.__helios.game.state.foods).reduce((a, b) => a + b, 0),
    }));
    await click('[data-act="feed"][data-arg="sunberry"]');
    await sleep(600);
    const f1 = await state(() => ({
      basket: document.querySelector('.hud-right .food-pill')?.textContent?.trim() || '',
      ico: !!document.querySelector('.hud-right .food-pill .ico svg.hx'),
      rows: [...document.querySelectorAll('.picker .food-row')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
      total: Object.values(window.__helios.game.state.foods).reduce((a, b) => a + b, 0),
      sun: window.__helios.game.state.foods.sunberry ?? 0,
    }));
    check('Food counts show in the basket pill and feed list, and go down by 1 per feed', f0.total === 8 && f1.total === 7 && f1.sun === 5 && f0.ico && f1.ico && f0.basket === '8' && f1.basket === '7' && /In your basket/.test(f0.head) && f0.rows.some((r) => /Sunberry 6 left/.test(r)) && f1.rows.some((r) => /Sunberry 5 left/.test(r)), JSON.stringify({ f0, f1 }));
    const r = await state(() => ({ feeds: window.__helios.game.state.stats.totalFeeds, level: window.__helios.game.state.playerLevel, pip: window.__helios.game.state.creatures['c_pipmoss_start'].xp, coins: window.__helios.game.state.resources.coins, toastStep: window.__helios.game.state.tutorial.step }));
    results.info.afterFeed = r;
    check('Feeding works and levels up', r.feeds === 1 && r.pip > 0, JSON.stringify(r));
    check('Conductor reached level 2', r.level >= 2, `level ${r.level}`);
    await click('.panel-head [data-act="close-panel"]');
    await sleep(300);
  });

  // ---- Build nest
  await step('Build a breeding nest', async () => {
    await click('[data-act="tut-build"]');
    await sleep(450);
    await shot('05-build-panel.png');
    await click('[data-act="begin-place"][data-id="breed_nest"]');
    await sleep(700);
    await shot('06-placing.png');
    const pl = await state(() => window.__helios.game.placement && { valid: window.__helios.game.placement.valid, x: window.__helios.game.placement.gridX, y: window.__helios.game.placement.gridY });
    results.info.placement = pl;
    await click('[data-act="placement-confirm"]');
    await sleep(800);
    await shot('07-placed.png');
    const has = await state(() => window.__helios.game.island().buildings.some((b) => b.defId === 'breed_nest'));
    check('Breeding nest placed', has, JSON.stringify(pl));
  });

  // ---- Breed
  await step('Breed Pipmoss x Thumpot', async () => {
    await state(() => window.__helios.game.select(null));
    await sleep(250);
    // Tutorial button may be hidden behind sheet? use sheet close then tutorial
    const tutVisible = await state(() => !!document.querySelector('.tutorial-box [data-act="tut-breed"]'));
    if (tutVisible) await click('[data-act="tut-breed"]'); else await openPanel('breed');
    await sleep(500);
    await click('[data-act="breed-pick"][data-id="c_pipmoss_start"]');
    await sleep(250);
    await click('[data-act="breed-pick"][data-id="c_thumpot_start"]');
    await sleep(350);
    // Rows show the lead child first. Hidden species keep their name hidden but show rarity, role, coin rate and elements.
    const readOdds = () => state(() => [...document.querySelectorAll('.picker .row.between')]
      .filter((r) => r.querySelector('.right b'))
      .map((r) => ({ text: (r.innerText ?? '').replace(/\s+/g, ' ').trim(), pct: r.querySelector('.right b')?.textContent ?? '', lead: r.dataset.lead === '1' })));
    const oddsAB = await readOdds();
    // Swap the parents: Thumpot as A, Pipmoss as B.
    await click('[data-act="breed-clear"]');
    await sleep(250);
    await click('[data-act="breed-pick"][data-id="c_thumpot_start"]');
    await sleep(250);
    await click('[data-act="breed-pick"][data-id="c_pipmoss_start"]');
    await sleep(350);
    const oddsBA = await readOdds();
    const leadChanged = oddsAB.length >= 2 && oddsAB.length === oddsBA.length && !!oddsAB[0].lead && !!oddsBA[0].lead && oddsAB[0].text !== oddsBA[0].text;
    check('Swapping parents A and B changes the lead child in the preview', leadChanged, JSON.stringify({ ab: oddsAB, ba: oddsBA }));
    // Put the pair back in the original order (Pipmoss as A) and breed.
    await click('[data-act="breed-clear"]');
    await sleep(250);
    await click('[data-act="breed-pick"][data-id="c_pipmoss_start"]');
    await sleep(250);
    await click('[data-act="breed-pick"][data-id="c_thumpot_start"]');
    await sleep(350);
    await shot('08-breed-ready.png');
    await click('[data-act="breed-start"]');
    await sleep(600);
    await shot('09-breeding.png');
    const job = await state(() => { const b = window.__helios.game.structuresOnIsland()[0]; return b && b.breed ? { endsAt: b.breed.endsAt, hatchAt: b.breed.hatchAt, outcome: b.breed.outcome } : null; });
    results.info.breedJob = job;
    check('Breeding job started', !!job, JSON.stringify(job));
    // Same pair on the way: blocked in either slot order, no coins taken, child named only if known.
    const block = await state(() => {
      const g = window.__helios.game;
      const nest = g.structuresOnIsland()[0];
      const child = nest.breed?.outcome ?? '';
      const coinsBefore = g.state.resources.coins;
      const r = g.startBreed(nest.uid, 'c_thumpot_start', 'c_pipmoss_start');
      return {
        pending: g.pendingPair('pipmoss', 'thumpot')?.childId ?? null,
        swapped: g.pendingPair('thumpot', 'pipmoss')?.childId ?? null,
        other: g.pendingPair('pipmoss', 'lilylo'),
        child, ok: r.ok, message: r.message,
        coinsSame: g.state.resources.coins === coinsBefore,
        known: !!g.state.discovered[child],
      };
    });
    check('Same pair is blocked while its egg is on the way', block.pending === block.child && block.swapped === block.child && block.other === null && !block.ok && block.coinsSame && /already paired (Pipmoss and Thumpot|Thumpot and Pipmoss)/.test(block.message) && /Hatch/.test(block.message), JSON.stringify(block));
    check('Block message names the offspring only when it is known', block.known ? /Their egg on the way is \w/.test(block.message) : !/on the way is/.test(block.message), JSON.stringify({ known: block.known, message: block.message }));
    // Wait for egg to be laid
    await page.waitForFunction(() => window.__helios.game.state.stats.totalBreeds >= 1, { timeout: 25000 });
    await sleep(500);
    await shot('10-egg-incubating.png');
    // Wait for hatch button
    await page.waitForFunction(() => !!document.querySelector('[data-act="hatch-structure"], [data-act="hatch-nursery"]'), { timeout: 25000 });
    await sleep(400);
    await shot('11-egg-ready.png');
    await click('[data-act="hatch-structure"], [data-act="hatch-nursery"]');
    await sleep(1100);
    await shot('12-discovery.png');
    const d = await state(() => ({ overlay: !!document.querySelector('.discovery'), hatches: window.__helios.game.state.stats.totalHatches, discovered: Object.keys(window.__helios.game.state.discovered), creatures: Object.keys(window.__helios.game.state.creatures).length }));
    results.info.discovery = d;
    check('Egg hatched with discovery overlay', d.overlay && d.hatches === 1 && d.creatures === 3, JSON.stringify(d));
    if (await state(() => !!document.querySelector('[data-act="discovery-close"]'))) {
      await click('[data-act="discovery-close"]');
      await sleep(800);
    }
    await shot('13-after-hatch.png');
    const released = await state(() => window.__helios.game.pendingPair('pipmoss', 'thumpot'));
    check('Pair is allowed again after the offspring is released', released === null, JSON.stringify(released));
  });

  // ---- Assign new creature
  await step('Assign new creature to habitat', async () => {
    await state(() => window.__helios.game.select(null));
    await sleep(300);
    await openPanel('creatures');
    await sleep(400);
    await shot('14-creatures.png');
    const assigned = await state(() => {
      const g = window.__helios.game;
      const c = Object.values(g.state.creatures).find((x) => !['c_pipmoss_start', 'c_thumpot_start'].includes(x.uid));
      return c ? g.autoAssign(c.uid) : false;
    });
    await sleep(500);
    const n = await state(() => Object.keys(window.__helios.game.island().assignments).length);
    check('Third creature found a home', assigned === true && n === 2, `assigned=${assigned}, on stage=${n} (Pipmoss + hatchling; Thumpot stays in collection)`);
    await state(() => window.__helios.game.ui?.refreshPanel?.());
    await sleep(200);
    await shot('15-creatures-refreshed.png');
    await click('.panel-head [data-act="close-panel"]');
    await sleep(300);
  });

  // ---- Music mixer
  await step('Music mixer: save song, solo, style switch', async () => {
    await openPanel('music');
    await sleep(500);
    await shot('16-music-mixer.png');
    await page.type('#song-name-input', 'Valley First Mix');
    await click('[data-act="save-song"]');
    await sleep(500);
    const nSongs = await state(() => window.__helios.game.state.songs.length);
    check('Song saved to songbook', nSongs === 1, `songs=${nSongs}`);
    const soloBefore = await state(() => window.__helios.game.soloChannel);
    await click('.chan-row [data-act="toggle-solo"]');
    await sleep(250);
    const soloAfter = await state(() => window.__helios.game.soloChannel);
    await click('.chan-row [data-act="toggle-solo"]');
    await sleep(250);
    check('Solo toggles', soloBefore === null && soloAfter !== null, `solo=${soloAfter}`);
    await click('.chan-row [data-act="toggle-mute"]');
    await sleep(250);
    await click('.chan-row [data-act="toggle-mute"]');
    await sleep(250);
    await click('[data-act="set-style"][data-id="drumcircle"]');
    await sleep(500);
    const styleId = await state(() => window.__helios.game.island().styleId);
    check('Island style switched', styleId === 'drumcircle', styleId);
    await shot('17-music-after.png');
    const share = await state(() => { const g = window.__helios.game; const code = g.shareSongCode(g.state.songs[0].id); return code ? code.slice(0, 40) : null; });
    results.info.shareCodePreview = share;
    check('Song share code generated', !!share);
    await click('.panel-head [data-act="close-panel"]');
    await sleep(300);
  });

  // ---- Sound-first: presets, chorus bonus and one-tap voice tiles
  await step('Sounds: presets, chorus bonus text and voice tiles', async () => {
    await openPanel('music');
    await sleep(450);
    const txt0 = await state(() => document.querySelector('#panel-body')?.textContent || '');
    check('Sounds panel shows the Chorus Bonus and voice tiles', /Chorus Bonus: \+\d+% coins/.test(txt0) && /On — tap to mute|Off — tap to sing/.test(txt0) && /Voices only/.test(txt0), '');
    const navInfo = await state(() => ({ labels: [...document.querySelectorAll('.nav-dock .nav-btn')].map((b) => b.getAttribute('aria-label')), sound: !!document.querySelector('.nav-dock .nav-btn.sound') }));
    check('Nav bar has 7 tabs with Sounds highlighted', navInfo.labels.length === 7 && navInfo.sound && navInfo.labels.includes('Sounds') && navInfo.labels.includes('More'), JSON.stringify(navInfo));
    await state(() => { const b = document.querySelector('.panel-body'); if (b) b.scrollTop = 0; });
    await sleep(150);
    await shot('17b-sounds-panel.png');
    const changes0 = await state(() => Number(window.__helios.game.state.flags['mix_changes'] ?? 0));
    await click('[data-act="mix-preset"][data-id="band"]');
    await sleep(450);
    const band = await state(() => { const g = window.__helios.game; return { voicesMuted: g.channelMix.filter((c) => c.kind === 'creature').every((c) => c.mute), backingOn: g.channelMix.filter((c) => c.kind !== 'creature').every((c) => !c.mute) }; });
    check('Preset "Band only" mutes every creature voice', band.voicesMuted && band.backingOn, JSON.stringify(band));
    await shot('17c-preset-band-only.png');
    await click('[data-act="mix-preset"][data-id="all"]');
    await sleep(450);
    const all = await state(() => { const g = window.__helios.game; return { anyMuted: g.channelMix.some((c) => c.mute), solo: g.soloChannel, changes: Number(g.state.flags['mix_changes'] ?? 0) }; });
    check('Preset "All on" turns every channel back on and counts as mix changes', !all.anyMuted && all.solo === null && all.changes >= changes0 + 2, JSON.stringify({ changes0, all }));
    // Mixing progress feeds the new sound goals.
    const q = await state(() => { const g = window.__helios.game; const qs = g.listActiveQuests(); return { firstmix: g.state.quests.progress['q_firstmix'] ?? 0, claimed: !!g.state.quests.claimed['q_firstmix'] }; });
    check('"Find Your Sound" quest tracks mix changes', q.firstmix >= 1 || q.claimed, JSON.stringify(q));
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Own sound for each character
  await step('Character sounds: each character gets its own voice style', async () => {
    await openPanel('music');
    await sleep(450);
    await click('[data-act="voice-picker"][data-id="c_pipmoss_start"]');
    await sleep(350);
    const info = await state(() => ({
      choices: document.querySelectorAll('.voice-picker [data-act="set-creature-voice"]').length,
      groups: [...document.querySelectorAll('.voice-picker .voice-group-label')].map((e) => e.textContent),
      orig: document.querySelector('.voice-picker [data-act="set-creature-voice"]')?.dataset.arg || null,
      btn: document.querySelector('[data-act="voice-picker"][data-id="c_pipmoss_start"]')?.textContent || '',
    }));
    results.info.voicePicker = info;
    await shot('17e-voice-picker.png');
    await click('[data-act="set-creature-voice"][data-id="c_pipmoss_start"][data-arg="wind-flute"]');
    await sleep(450);
    const one = await state(() => {
      const g = window.__helios.game;
      const sp = g.buildChannels().find((c) => c.id === 'cr_c_pipmoss_start');
      return { override: g.state.creatures['c_pipmoss_start'].voiceOverride ?? null, spec: sp?.music?.voice, pickerClosed: !document.querySelector('.voice-picker'), label: document.querySelector('[data-act="voice-picker"][data-id="c_pipmoss_start"]')?.textContent || '' };
    });
    check('A character can take its own voice style (sound)', info.choices > 5 && info.groups.length >= 2 && one.override === 'wind-flute' && one.spec === 'wind-flute' && one.pickerClosed && /Flute/.test(one.label), JSON.stringify({ info, one }));
    // A second character keeps the species voice, then takes a different sound: two different sounds on one island.
    await state(() => { const b = document.querySelectorAll('[data-act="voice-picker"]')[1]; if (b) b.click(); });
    await sleep(350);
    const second = await state(() => {
      const pick = [...document.querySelectorAll('.voice-picker')][0];
      const chip = pick?.querySelector('[data-act="set-creature-voice"][data-arg="special-chime"]');
      const uid = chip?.dataset.id || null;
      if (chip) chip.click();
      return uid;
    });
    await sleep(450);
    const two = await state((uid) => {
      const g = window.__helios.game;
      const a = g.buildChannels().find((c) => c.id === 'cr_c_pipmoss_start');
      const b = uid ? g.buildChannels().find((c) => c.id === 'cr_' + uid) : null;
      return { uid, a: a?.music?.voice, b: b?.music?.voice, bOverride: uid ? g.state.creatures[uid].voiceOverride ?? null : null };
    }, second);
    check('Two characters on one island can sing with different sounds', !!second && two.a === 'wind-flute' && two.b === 'special-chime' && two.bOverride === 'special-chime', JSON.stringify(two));
    // Restore the original voice.
    await click('[data-act="voice-picker"][data-id="c_pipmoss_start"]');
    await sleep(300);
    await click('[data-act="set-creature-voice"][data-id="c_pipmoss_start"][data-arg="default"]');
    await sleep(400);
    const back = await state(() => {
      const g = window.__helios.game;
      const sp = g.buildChannels().find((c) => c.id === 'cr_c_pipmoss_start');
      return { override: g.state.creatures['c_pipmoss_start'].voiceOverride ?? null, spec: sp?.music?.voice };
    });
    check('Original voice can be restored after trying a new sound', back.override === null && back.spec === info.orig && back.spec !== 'wind-flute', JSON.stringify({ orig: info.orig, back }));
    // Alternative voice: each species has its own second sound.
    await click('[data-act="set-creature-voice"][data-id="c_pipmoss_start"][data-arg="wind-flute"]');
    await sleep(450);
    const altOn = await state(() => {
      const g = window.__helios.game;
      const sp = g.buildChannels().find((c) => c.id === 'cr_c_pipmoss_start');
      const btn = document.querySelector('.voice-line [data-act="set-creature-voice"][data-id="c_pipmoss_start"]');
      return { override: g.state.creatures['c_pipmoss_start'].voiceOverride ?? null, spec: sp?.music?.voice, pressed: btn?.getAttribute('aria-pressed') };
    });
    check('Alternative voice button switches to the species alternative sound', altOn.override === 'wind-flute' && altOn.spec === 'wind-flute' && altOn.pressed === 'true', JSON.stringify(altOn));
    await click('[data-act="voice-picker"][data-id="c_pipmoss_start"]');
    await sleep(300);
    await click('[data-act="set-creature-voice"][data-id="c_pipmoss_start"][data-arg="default"]');
    await sleep(400);
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- More hub
  await step('More hub lists Market, Events, Circle and Settings', async () => {
    await click('.nav-dock [data-act="open-panel"][data-id="more"]');
    await sleep(450);
    const ids = await state(() => [...document.querySelectorAll('.panel [data-act="open-panel"]')].map((b) => b.dataset.id));
    check('More hub shows the four secondary panels', ['market', 'events', 'circle', 'settings'].every((x) => ids.includes(x)), JSON.stringify(ids));
    await shot('17d-more-hub.png');
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Panels tour
  await step('Panels: islands, journal, market, events, circle, settings', async () => {
    for (const [p, file] of [['islands', '18-islands.png'], ['market', '19-market.png'], ['events', '20-events.png'], ['circle', '21-circle.png'], ['settings', '22-settings.png'], ['breed', '23-breed.png'], ['build', '24-build.png']]) {
      await openPanel(p);
      await sleep(450);
      await shot(file);
      const ok = await state(() => !!document.querySelector('.panel'));
      check(`Panel ${p} renders`, ok);
      await click('.panel-head [data-act="close-panel"]');
      await sleep(250);
    }
    await openPanel('creatures');
    await sleep(350);
    await click('[data-act="creatures-tab"][data-id="journal"]');
    await sleep(350);
    await shot('25-journal.png');
    const cards = await state(() => document.querySelectorAll('.journal-locked').length);
    check('Journal lists undiscovered species', cards > 20, `locked cards=${cards}`);
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Creature detail + audition + evolve check
  await step('Creature detail opens', async () => {
    await openPanel('creatures');
    await sleep(350);
    await click('[data-act="open-creature"][data-id="c_pipmoss_start"]');
    await sleep(450);
    await shot('26-creature-detail.png');
    check('Creature detail shows evolution path', await state(() => document.body.innerText.includes('Evolution')));
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Persistence across reload
  await step('Save & reload persistence', async () => {
    const before = await state(() => { const g = window.__helios.game; g.saveNow(); const s = g.state; return { songs: s.songs.length, hatches: s.stats.totalHatches, discovers: Object.keys(s.discovered).length, coins: s.resources.coins, buildings: g.island().buildings.length, style: g.island().styleId, level: s.playerLevel }; });
    results.info.beforeReload = before;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__helios, { timeout: 30000 });
    await page.waitForSelector('[data-act="title-continue"]', { timeout: 10000 });
    await sleep(500);
    await shot('27-title-continue.png');
    await click('[data-act="title-continue"]');
    await page.waitForFunction(() => window.__helios.game.started === true, { timeout: 40000 });
    await sleep(1500);
    const after = await state(() => { const g = window.__helios.game; const s = g.state; return { songs: s.songs.length, hatches: s.stats.totalHatches, discovers: Object.keys(s.discovered).length, coins: s.resources.coins, buildings: g.island().buildings.length, style: g.island().styleId, level: s.playerLevel }; });
    results.info.afterReload = after;
    check('Save survives reload', after.songs === before.songs && after.hatches === before.hatches && after.discovers === before.discovers && after.buildings === before.buildings && after.style === before.style && after.level === before.level, JSON.stringify(after));
    await shot('28-continued.png');
  });

  // ================================================================ phase 2: more systems
  const grant = async (coins = 0, xp = 0) => {
    await page.evaluate(({ c, x }) => {
      const g = window.__helios.game;
      g.state.resources.coins += c;
      if (x) g.gainPlayerXp(x);
      g.saveNow();
      window.__helios.ui.renderAll();
    }, { c: coins, x: xp });
    await sleep(350);
  };
  const closeSlide = async () => {
    if (await state(() => !!document.querySelector('.sheet [data-act="deselect"]'))) { await click('.sheet [data-act="deselect"]'); await sleep(250); }
  };
  const clickCanvasAt = async (candidates, wantId) => {
    let sel = null;
    for (const p of candidates) {
      await page.mouse.click(p.x, p.y);
      await sleep(420);
      sel = await state(() => window.__helios.game.selection);
      if (sel && sel.type === 'building' && sel.id === wantId) break;
    }
    return sel;
  };

  // ---- 3D canvas picking with the real mouse
  await step('Real mouse click picks a 3D building', async () => {
    await state(() => { window.__helios.game.select(null); window.__helios.ui.renderAll(); });
    await sleep(450);
    const pts = await state(() => {
      const r = window.__helios.renderer;
      const out = [];
      for (const [gx, gy] of [[7, 6], [6, 5], [7, 5], [6, 6]]) for (const h of [1.2, 2.0, 2.8]) {
        const p = r.gridToScreen ? r.gridToScreen(gx, gy, h) : null;
        if (p) out.push(p);
      }
      return out;
    });
    const sel = await clickCanvasAt(pts, 'b_hab_start');
    const sheetTitle = await state(() => document.querySelector('.sheet .sheet-title')?.textContent?.trim() || '');
    results.info.canvasPick = sel;
    check('Canvas click selects the Verdant Grove and opens its sheet', !!sel && sel.type === 'building' && sel.id === 'b_hab_start' && /Verdant Grove/.test(sheetTitle), JSON.stringify({ sel, sheetTitle }));
    await shot('31-canvas-picked-grove.png');
    const gp = await state(() => window.__helios.renderer.gridToScreen ? window.__helios.renderer.gridToScreen(10, 10, 0.1) : null);
    if (gp) {
      await page.mouse.click(gp.x, gp.y);
      await sleep(450);
      const sel2 = await state(() => window.__helios.game.selection);
      check('Canvas click on empty ground deselects the building', !sel2 || sel2.id !== 'b_hab_start', JSON.stringify(sel2));
    }
    await closeSlide();
  });

  // ---- Market
  await step('Market: buy food', async () => {
    await state(() => { window.__helios.game.select(null); window.__helios.ui.renderAll(); });
    await sleep(250);
    const before = await state(() => ({ sun: window.__helios.game.state.foods.sunberry ?? 0, coins: window.__helios.game.state.resources.coins }));
    await openPanel('market');
    await sleep(400);
    await clickAtText('[data-act="market-tab"]', 'Food');
    await sleep(350);
    await click('[data-act="buy-food"][data-id="sunberry"]');
    await sleep(500);
    const after = await state(() => ({ sun: window.__helios.game.state.foods.sunberry ?? 0, coins: window.__helios.game.state.resources.coins }));
    results.info.marketBuy = { before, after };
    check('Buying Sunberry in the market adds food and spends coins', after.sun === before.sun + 1 && after.coins < before.coins, JSON.stringify({ before, after }));
    await shot('32-market-food.png');
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Farm
  await step('Farm: pick the farm on the canvas, plant and harvest', async () => {
    const pts = await state(() => {
      const r = window.__helios.renderer;
      const out = [];
      for (const [gx, gy] of [[4, 7], [3, 6], [4, 6], [3, 7]]) for (const h of [0.9, 1.6, 2.3]) {
        const p = r.gridToScreen ? r.gridToScreen(gx, gy, h) : null;
        if (p) out.push(p);
      }
      return out;
    });
    const sel = await clickCanvasAt(pts, 'b_farm_start');
    check('Canvas click selects the Meadow Farm', !!sel && sel.type === 'building' && sel.id === 'b_farm_start', JSON.stringify(sel));
    const before = await state(() => window.__helios.game.state.foods.sunberry ?? 0);
    await click('[data-act="plant-all"][data-id="b_farm_start"][data-arg="sunberry"]');
    await sleep(500);
    const planted = await state(() => { const b = window.__helios.game.island().buildings.find((x) => x.uid === 'b_farm_start'); return b.farm.plots.filter(Boolean).length; });
    check('Plant all fills the farm plots', planted >= 1, `plots planted=${planted}`);
    const growTimer = await page.$eval('.farm-status.growing .farm-timer', (el) => (el.textContent || '').trim()).catch(() => '');
    check('Farm card shows a small food countdown timer', /^\d+:\d{2}$/.test(growTimer), growTimer);
    // Fast-forward the crops, then harvest through the sheet button.
    await state(() => {
      const g = window.__helios.game;
      const b = g.island().buildings.find((x) => x.uid === 'b_farm_start');
      for (const p of b.farm.plots) if (p) p.readyAt = Date.now() - 1000;
      g.select({ type: 'building', id: 'b_farm_start' });
      window.__helios.ui.renderAll();
    });
    await sleep(400);
    const readyUi = await page.evaluate(() => ({
      status: (document.querySelector('.farm-status.ready')?.textContent || '').trim(),
      readyPlots: document.querySelectorAll('.plot-card.ready').length,
    }));
    check('Farm card shows bright ready plot icons', readyUi.readyPlots >= 1 && /ready/i.test(readyUi.status), JSON.stringify(readyUi));
    await click('[data-act="harvest-building"][data-id="b_farm_start"]');
    await sleep(500);
    const afterF = await state(() => { const g = window.__helios.game; const b = g.island().buildings.find((x) => x.uid === 'b_farm_start'); return { sun: g.state.foods.sunberry ?? 0, plots: b.farm.plots.filter(Boolean).length }; });
    check('Harvest gives Sunberry and clears the plots', afterF.sun > before && afterF.plots === 0, JSON.stringify({ before, afterF }));
    await closeSlide();
  });

  // ---- Placement rotate with keyboard
  await step('Placement: R key rotates, cancel exits', async () => {
    await grant(2000);
    await openPanel('build');
    await sleep(400);
    await clickAtText('[data-act="build-tab"]', 'Food');
    await sleep(350);
    await click('[data-act="begin-place"][data-id="farm_meadow"]');
    await sleep(600);
    const r0 = await state(() => window.__helios.game.placement && window.__helios.game.placement.rotation);
    await page.keyboard.press('r');
    await sleep(350);
    const r1 = await state(() => window.__helios.game.placement && window.__helios.game.placement.rotation);
    await shot('33-placement-rotated.png');
    check('R key rotates the placement preview', r0 === 0 && r1 === 1, `rotation ${r0} -> ${r1}`);
    await click('[data-act="placement-cancel"]');
    await sleep(350);
    check('Cancel leaves placement mode', await state(() => window.__helios.game.placement === null));
  });

  // ---- Move a built item: choose any spot on the island with real clicks
  await step('Move: choose a new spot on the island with real clicks', async () => {
    const before = await state(() => {
      const g = window.__helios.game;
      g.select({ type: 'building', id: 'b_farm_start' });
      window.__helios.ui.renderAll();
      const b = g.island().buildings.find((x) => x.uid === 'b_farm_start');
      return { x: b.gridX, y: b.gridY };
    });
    await sleep(400);
    await click('[data-act="move-building"][data-id="b_farm_start"]');
    await sleep(450);
    const pl0 = await state(() => window.__helios.game.placement && { x: window.__helios.game.placement.gridX, y: window.__helios.game.placement.gridY, moving: window.__helios.game.placement.movingUid });
    check('Move starts in placement mode at the item position', !!pl0 && pl0.moving === 'b_farm_start' && pl0.x === before.x && pl0.y === before.y, JSON.stringify({ before, pl0 }));
    const candidates = [[9, 2], [2, 9], [9, 9], [2, 2], [6, 9], [9, 6], [3, 8], [8, 3], [1, 6], [10, 6], [6, 1], [10, 10]];
    let previewMoved = false;
    let placed = false;
    let detail = null;
    for (const [cx, cy] of candidates) {
      const pt = await state(([x, y]) => {
        const r = window.__helios.renderer.gridToScreen(x, y, 0);
        if (!r) return null;
        const el = document.elementFromPoint(r.x, r.y);
        return el && el.id === 'scene' ? r : null;
      }, [cx, cy]);
      if (!pt) continue;
      await page.mouse.click(pt.x, pt.y);
      await sleep(320);
      const st = await state(() => {
        const g = window.__helios.game;
        if (!g.placement) { const b = g.island().buildings.find((x) => x.uid === 'b_farm_start'); return { done: true, x: b.gridX, y: b.gridY }; }
        return { done: false, valid: g.placement.valid, x: g.placement.gridX, y: g.placement.gridY };
      });
      if (st.done) {
        // The ghost followed the mouse to this cell and the click confirmed it.
        previewMoved = st.x !== before.x || st.y !== before.y;
        placed = previewMoved;
        detail = { cx, cy, st, note: 'one click (hover moved the ghost, click confirmed)' };
        break;
      }
      if (st.valid) {
        previewMoved = st.x !== before.x || st.y !== before.y;
        await page.mouse.click(pt.x, pt.y);
        await sleep(450);
        const after = await state(() => { const g = window.__helios.game; const b = g.island().buildings.find((x) => x.uid === 'b_farm_start'); return { placement: !!g.placement, x: b.gridX, y: b.gridY, sel: g.selection && g.selection.id }; });
        placed = !after.placement && previewMoved && after.sel === 'b_farm_start';
        detail = { cx, cy, st, after };
        break;
      }
      detail = { cx, cy, st };
    }
    check('Move: a real click on the island slides the item preview to the chosen cell', previewMoved, JSON.stringify(detail));
    check('Move: the item lands on the chosen spot and is selected again', placed && !!detail && (detail.after ? detail.after.x !== before.x || detail.after.y !== before.y : detail.st ? detail.st.x !== before.x || detail.st.y !== before.y : false), JSON.stringify({ before, detail }));
    await shot('33b-moved-farm.png');
  });

  // ---- Camera: pad buttons, keyboard and Find on island
  await step('Camera: pad buttons, keys and Find on island', async () => {
    await state(() => window.__helios.game.select(null));
    await sleep(250);
    const pad = await state(() => document.querySelectorAll('.cam-pad .cam-btn').length);
    const pt = (x, y) => state(([gx, gy]) => window.__helios.renderer.gridToScreen(gx, gy, 0), [x, y]);
    const p0 = await pt(6, 6);
    await click('[data-act="cam-right"]');
    await sleep(650);
    const p1 = await pt(6, 6);
    check('Camera pad moves the view', pad === 7 && !!p0 && !!p1 && p1.x < p0.x - 8, JSON.stringify({ pad, p0, p1 }));
    // Zoom in with the pad: two cells look further apart on screen.
    const a0 = await pt(4, 6); const b0 = await pt(8, 6);
    await click('[data-act="cam-zoom-in"]');
    await sleep(650);
    const a1 = await pt(4, 6); const b1 = await pt(8, 6);
    check('Camera pad zoom in makes the island bigger', !!a0 && !!b0 && !!a1 && !!b1 && Math.abs(b1.x - a1.x) > Math.abs(b0.x - a0.x) + 5, JSON.stringify({ d0: b0.x - a0.x, d1: b1.x - a1.x }));
    // Keyboard: an arrow key pans, Home resets the view.
    const pk = await pt(6, 6);
    await page.keyboard.press('ArrowLeft');
    await sleep(650);
    const p2 = await pt(6, 6);
    await page.keyboard.press('Home');
    await sleep(1900);
    const p3 = await pt(6, 6);
    check('Arrow keys pan and Home resets the view', !!pk && !!p2 && !!p3 && p2.x > pk.x + 4 && Math.abs(p3.x - p0.x) < 8 && Math.abs(p3.y - p0.y) < 8, JSON.stringify({ p0, pk, p2, p3 }));
    // Find on island: from the Creatures panel, jump the camera to a creature.
    await openPanel('creatures');
    await sleep(400);
    await click('[data-act="open-creature"][data-id="c_pipmoss_start"]');
    await sleep(450);
    const hasFind = await state(() => !!document.querySelector('[data-act="find-creature"][data-id="c_pipmoss_start"]'));
    await click('[data-act="find-creature"][data-id="c_pipmoss_start"]');
    await sleep(1000);
    const found = await state(() => { const g = window.__helios.game; return { panel: !!document.querySelector('.panel'), sel: g.selection && g.selection.id, sheet: !!document.querySelector('.sheet'), sheetTitle: document.querySelector('.sheet-title')?.textContent || '' }; });
    check('Find on island closes the panel, selects the creature and opens its card', hasFind && !found.panel && found.sel === 'c_pipmoss_start' && found.sheet, JSON.stringify(found));
    await shot('33c-camera-pad.png');
    await state(() => window.__helios.game.select(null));
    await sleep(250);
  });

  // ---- Habitat coin badge (real mouse play test)
  await step('Habitat coin badge: shows amount above the habitat, tap collects with sound', async () => {
    await state(() => {
      const g = window.__helios.game;
      g.select(null);
      // Make a clear amount of coins ready in the starter habitat.
      for (const c of Object.values(g.state.creatures)) c.lastCollect = Date.now() - 120000;
      g.refreshScene();
      g.emitState();
      window.__helios.ui.renderAll();
      const a = window.__helios.audio;
      if (!a.__sfxOrig) { a.__sfxOrig = a.playSfx.bind(a); a.__sfxLog = []; a.playSfx = (n, o) => { a.__sfxLog.push(n); return a.__sfxOrig(n, o); }; }
      a.__sfxLog.length = 0;
    });
    await sleep(650);
    const badge = await state(() => {
      const r = window.__helios.renderer;
      const g = window.__helios.game;
      const v = r.buildings.get('b_hab_start');
      const sp = v && v.tokenBadge;
      let screen = null;
      if (sp && sp.visible) {
        const p = sp.position.clone();
        sp.parent.localToWorld(p);
        p.project(r.camera);
        const rect = document.querySelector('#scene').getBoundingClientRect();
        screen = { x: rect.left + (p.x * 0.5 + 0.5) * rect.width, y: rect.top + (-p.y * 0.5 + 0.5) * rect.height };
      }
      return {
        visible: !!(sp && sp.visible), amount: v ? v.collectable : 0, expected: g.pendingIslandCoins(), screen,
        ctxState: window.__helios.audio.ctx ? window.__helios.audio.ctx.state : 'none',
      };
    });
    results.info.tokenBadge = { visible: badge.visible, amount: badge.amount, expected: badge.expected, ctxState: badge.ctxState };
    check('Habitat shows a floating coin badge with the collectable amount', badge.visible && badge.amount > 0 && badge.expected >= badge.amount && !!badge.screen, JSON.stringify({ visible: badge.visible, amount: badge.amount, expected: badge.expected }));
    const hudNum = await state(() => { const el = document.querySelector('[data-act="collect-all"]'); if (!el) return 0; const m = (el.textContent || '').replace(/,/g, '').match(/\d+/); return m ? parseInt(m[0], 10) : 0; });
    check('HUD collect button shows the same waiting coins', hudNum >= badge.amount && hudNum <= badge.amount + 30, `hud=${hudNum}, badge=${badge.amount}`);
    await shot('33d-habitat-token-badge.png');
    if (badge.screen) {
      const before = await state(() => ({ coins: window.__helios.game.state.resources.coins, stats: window.__helios.game.state.stats.totalCoinsCollected }));
      await page.mouse.click(badge.screen.x, badge.screen.y);
      await sleep(700);
      const after = await state(() => {
        const g = window.__helios.game;
        const v = window.__helios.renderer.buildings.get('b_hab_start');
        return {
          coins: g.state.resources.coins, stats: g.state.stats.totalCoinsCollected, sfx: window.__helios.audio.__sfxLog.slice(),
          visible: !!(v && v.tokenBadge && v.tokenBadge.visible), amount: v ? v.collectable : 0, sel: g.selection,
        };
      });
      const gained = after.coins - before.coins;
      results.info.tokenCollect = { gained, badge: badge.amount, sfx: after.sfx, ctxState: badge.ctxState };
      check('Tapping the coin badge collects the coins', gained >= badge.amount && gained <= badge.amount + 50 && after.stats > before.stats, `gained=${gained}, badge=${badge.amount}`);
      check('Collecting plays the coin sound on a running audio context', after.sfx.includes('coin') && badge.ctxState === 'running', JSON.stringify({ sfx: after.sfx, ctxState: badge.ctxState }));
      check('Badge hides or resets after collecting', !after.visible || after.amount < badge.amount, JSON.stringify({ visible: after.visible, amount: after.amount }));
    } else {
      check('Tapping the coin badge collects the coins', false, 'no badge on screen');
    }
    // The habitat card Collect button also pays coins and plays the coin sound.
    await state(() => {
      const g = window.__helios.game;
      g.state.creatures['c_pipmoss_start'].lastCollect = Date.now() - 180000;
      g.refreshScene();
      g.emitState();
      window.__helios.audio.__sfxLog.length = 0;
      g.select({ type: 'building', id: 'b_hab_start' });
      window.__helios.ui.renderAll();
    });
    await sleep(400);
    const sheetCoins0 = await state(() => window.__helios.game.pendingIslandCoins());
    const btnText = await state(() => document.querySelector('[data-act="collect-habitat"]')?.textContent?.replace(/\s+/g, ' ').trim() || '');
    await click('[data-act="collect-habitat"]');
    await sleep(600);
    const sheetAfter = await state(() => ({ sfx: window.__helios.audio.__sfxLog.slice(), vis: !!(window.__helios.renderer.buildings.get('b_hab_start')?.tokenBadge?.visible) }));
    check('Habitat card Collect button also pays coins and plays the coin sound', sheetCoins0 > 0 && sheetAfter.sfx.includes('coin') && !sheetAfter.vis, JSON.stringify({ btnText, sheetCoins0, sheetAfter }));
    await closeSlide();
    await state(() => { window.__helios.audio.playSfx = window.__helios.audio.__sfxOrig; });
  });

  // ---- Creature hover tooltip
  await step('Hover a creature shows its name and level', async () => {
    await state(() => { const g = window.__helios.game; g.select(null); window.__helios.ui.renderAll(); });
    await sleep(400);
    const info = await state(() => {
      const g = window.__helios.game;
      const c = g.state.creatures['c_pipmoss_start'];
      const p = window.__helios.renderer.creatureToScreen('c_pipmoss_start');
      return { p, level: c?.level ?? 0 };
    });
    if (!info.p) { check('Hovering a creature shows its name and level', false, 'no screen point for Pipmoss'); return; }
    await page.mouse.move(info.p.x, info.p.y);
    await sleep(400);
    const tip = await state(() => {
      const el = document.getElementById('hover-tip');
      const r = el ? el.getBoundingClientRect() : null;
      return { hidden: !el || el.hidden, text: (el?.textContent || '').replace(/\s+/g, ' ').trim(), rect: r ? [Math.round(r.left), Math.round(r.top)] : null };
    });
    await shot('33b-hover-creature.png');
    check('Hovering a creature shows its name and level', !tip.hidden && /Pipmoss/.test(tip.text) && tip.text.includes(`Lv ${info.level}`), JSON.stringify({ info, tip }));
    await page.mouse.move(12, 12);
    await sleep(400);
    const hidden = await state(() => { const el = document.getElementById('hover-tip'); return !el || el.hidden; });
    check('Hover tooltip hides when the mouse leaves the creature', hidden);
  });

  // ---- Upgrade, land expansion, unlock and travel
  await step('Upgrade, expand land, unlock and travel to Ember Highlands', async () => {
    await grant(3000);
    await state(() => { const g = window.__helios.game; g.select({ type: 'building', id: 'b_hab_start' }); window.__helios.ui.renderAll(); });
    await sleep(400);
    const lvl0 = await state(() => window.__helios.game.island().buildings.find((b) => b.uid === 'b_hab_start').level);
    const upPreview = await state(() => (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim());
    check('Building sheet says what the next upgrade gives', /Upgrade to level 2 gives:/.test(upPreview) && /Coins from each resident \+0% → \+15%/.test(upPreview) && /Resident slots stay at 3/.test(upPreview) && /Upgrade to Lv 2/.test(upPreview), upPreview.slice(0, 280));
    await click('[data-act="upgrade-building"][data-id="b_hab_start"]');
    await sleep(600);
    const lvl1 = await state(() => window.__helios.game.island().buildings.find((b) => b.uid === 'b_hab_start').level);
    check('Upgrade raises the Verdant Grove to level 2', lvl0 === 1 && lvl1 === 2, `level ${lvl0} -> ${lvl1}`);
    const upAfter = await state(() => ({ text: (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim(), toasts: [...document.querySelectorAll('.toast')].map((t) => t.textContent || '').join(' ') }));
    check('Upgrade toast and next preview show the new benefit', /Coins from each resident: \+0% → \+15%/.test(upAfter.toasts) && /Upgrade to level 3 gives:/.test(upAfter.text) && /Resident slots 3 → 4/.test(upAfter.text), JSON.stringify({ toast: upAfter.toasts.slice(0, 150) }));
    await closeSlide();
    // Farm upgrade: preview shows the yield gain, and the upgrade applies it.
    await state(() => { const g = window.__helios.game; g.select({ type: 'building', id: 'b_farm_start' }); window.__helios.ui.renderAll(); });
    await sleep(400);
    const farmPreview = await state(() => (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim());
    check('Farm upgrade preview shows the yield gain', /Upgrade to level 2 gives:/.test(farmPreview) && /Yield per plot ×2 → ×3/.test(farmPreview), farmPreview.slice(0, 260));
    await click('[data-act="upgrade-building"][data-id="b_farm_start"]');
    await sleep(550);
    const farmAfter = await state(() => { const g = window.__helios.game; const b = g.island().buildings.find((x) => x.uid === 'b_farm_start'); return { level: b.level, text: (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim() }; });
    check('Farm upgrade raises the level and the shown yield', farmAfter.level === 2 && /Yield per plot: ×3/.test(farmAfter.text), JSON.stringify({ level: farmAfter.level }));
    await closeSlide();
    // Breeding nest upgrade preview: faster breeding.
    await state(() => { const g = window.__helios.game; const nest = g.island().buildings.find((x) => x.defId === 'breed_nest'); g.select({ type: 'building', id: nest.uid }); window.__helios.ui.renderAll(); });
    await sleep(400);
    const nestPreview = await state(() => (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim());
    check('Breeding nest upgrade preview shows faster breeding', /Upgrade to level 2 gives:/.test(nestPreview) && /Breeding time Normal → -10%/.test(nestPreview), nestPreview.slice(0, 260));
    await closeSlide();

    // Land expansion play test: gold tiles glow with no tap, click a tile, read the sheet, expand, then build on the new land.
    await state(() => { window.__helios.game.select(null); });
    await sleep(500);
    const exp0 = await state(() => {
      const g = window.__helios.game;
      const r = window.__helios.renderer;
      const cells = g.expansionCells();
      const w = window.innerWidth, h = window.innerHeight;
      const spots = cells.map((c) => ({ c, p: r.gridToScreen(c.x, c.y, 0.2) }))
        .filter((x) => x.p && x.p.x > 140 && x.p.x < w - 140 && x.p.y > 110 && x.p.y < h - 260)
        .sort((a, b) => Math.hypot(a.p.x - w / 2, a.p.y - h / 2) - Math.hypot(b.p.x - w / 2, b.p.y - h / 2));
      return {
        expansions: g.island().expansions, gold: cells.length,
        visible: r.plotTiles ? r.plotTiles.filter((t) => t.mesh.visible).length : -1,
        patches: r.world && r.world.lockedDecor ? r.world.lockedDecor.filter((d) => d.obj.isMesh && d.obj.visible).length : -1,
        coins: g.state.resources.coins, spot: spots[0] || null, spots: spots.slice(0, 12), first: cells[0] || null,
      };
    });
    results.info.expandStart = { expansions: exp0.expansions, gold: exp0.gold, visible: exp0.visible, patches: exp0.patches };
    check('Next-expansion gold tiles glow without tapping, and locked land is marked wild', exp0.gold === 33 && exp0.visible === 33 && exp0.patches === 132, JSON.stringify({ gold: exp0.gold, visible: exp0.visible, wildPatches: exp0.patches }));
    check('A gold expansion tile is on screen for the mouse', !!exp0.spot, JSON.stringify(exp0.spot && exp0.spot.p));
    if (exp0.spot) {
      // A tall building can stand in front of a gold tile. Try the nearest gold tiles until a real mouse click opens the expansion sheet.
      let picked = null;
      for (const cand of exp0.spots || [exp0.spot]) {
        await page.mouse.click(cand.p.x, cand.p.y);
        await sleep(500);
        const trial = await state(() => ({
          sel: window.__helios.game.selection,
          open: !!document.querySelector('.sheet'),
          text: (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim(),
        }));
        if (trial.sel && trial.sel.type === 'expansion') { picked = { spot: cand, sheet: trial }; break; }
        if (trial.open) { await closeSlide(); await sleep(200); }
      }
      if (picked) results.info.expandClick = { cell: picked.spot.c, at: picked.spot.p };
      const spot = picked ? picked.spot : exp0.spot;
      const sheet = picked ? picked.sheet : await state(() => ({
        sel: window.__helios.game.selection,
        open: !!document.querySelector('.sheet'),
        text: (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim(),
      }));
      check('Clicking a gold tile opens the expansion sheet with tiles and coin bonus', sheet.open && !!sheet.sel && sheet.sel.type === 'expansion' && /\+33 tiles/.test(sheet.text) && /\+5% island coins/.test(sheet.text) && /Land bonus after\s*\+5% coins/.test(sheet.text), sheet.text.slice(0, 240));
      await shot('34-expand-sheet.png');
      const cell = spot.c;
      await click('[data-act="expand-land"]');
      await page.waitForFunction((n) => window.__helios.game.island().expansions === n, { timeout: 8000 }, exp0.expansions + 1);
      await page.waitForFunction(() => !document.querySelector('.sheet') && window.__helios.game.selection === null, { timeout: 15000 });
      await sleep(1500);
      const exp1 = await state(() => {
        const g = window.__helios.game;
        const r = window.__helios.renderer;
        const cells = g.expansionCells();
        return {
          expansions: g.island().expansions, coins: g.state.resources.coins, nextGold: cells.length, first: cells[0] || null,
          visible: r.plotTiles ? r.plotTiles.filter((t) => t.mesh.visible).length : -1,
          patches: r.world && r.world.lockedDecor ? r.world.lockedDecor.filter((d) => d.obj.isMesh && d.obj.visible).length : -1,
        };
      });
      const paid = exp0.coins - exp1.coins;
      results.info.expandAfter = { ...exp1, paid, cell };
      check('Expand land buys the next expansion for its cost', exp1.expansions === exp0.expansions + 1 && paid === 600, JSON.stringify({ coinsBefore: exp0.coins, coinsAfter: exp1.coins, paid, expansions: exp1.expansions }));
      check('Expansion clears the wild land that opened and moves the gold tiles to the next plot', exp1.patches === exp0.patches - 33 && exp1.nextGold === 33 && exp1.visible === 33 && !!exp1.first && !!exp0.first && (exp1.first.x !== exp0.first.x || exp1.first.y !== exp0.first.y), JSON.stringify({ wildPatches: exp1.patches, gold: exp1.nextGold, visible: exp1.visible, first: exp1.first, oldFirst: exp0.first }));
      // Build a flowerbed on the freshly unlocked cell.
      const built = await state((c) => {
        const g = window.__helios.game;
        if (!g.beginPlacement('deco_flowerbed')) return { ok: false, step: 'begin' };
        g.updatePlacement(c.x, c.y);
        const pl = g.placement ? { valid: g.placement.valid, x: g.placement.gridX, y: g.placement.gridY, reason: g.placement.reason || '' } : null;
        const placed = g.confirmPlacement();
        const b = g.island().buildings.find((x) => x.defId === 'deco_flowerbed');
        return { ok: placed, pl, b: b ? { x: b.gridX, y: b.gridY } : null, after: g.placement === null };
      }, cell);
      results.info.buildOnNewLand = built;
      check('New land is buildable: a flowerbed can be placed on the freshly unlocked cell', built.ok === true && !!built.pl && built.pl.valid === true && !!built.b && built.b.x === cell.x && built.b.y === cell.y, JSON.stringify({ cell, built }));
      await sleep(500);
      await shot('34b-built-on-new-land.png');
      await closeSlide();
      await openPanel('islands');
      await sleep(450);
      const panelText = await state(() => (document.querySelector('.panel')?.textContent || '').replace(/\s+/g, ' ').trim());
      check('Islands panel shows the tile count, +5% land bonus and the next expansion', /Tiles open: 97 \/ 196/.test(panelText) && /Land bonus: \+5% coins/.test(panelText) && /Next expansion: \+33 tiles and \+5% coins/.test(panelText), panelText.slice(0, 260));
      await shot('34-islands-expanded.png');
    } else {
      check('Expand land adds an expansion', false, 'no gold tile on screen');
    }
    await grant(50000, 20000);
    await click('[data-act="unlock-island"][data-id="ember"]');
    await sleep(700);
    const unlocked = await state(() => !!window.__helios.game.state.islands.ember.discovered);
    check('Second island unlocks when requirements are met', unlocked);
    await click('[data-act="travel"][data-id="ember"]');
    // travelTo sets the active island first and then loads the 3D island; wait for the panel to close.
    await page.waitForFunction(() => window.__helios.game.state.activeIsland === 'ember' && window.__helios.ui.s.panel === null, { timeout: 20000 });
    await sleep(900);
    const active = await state(() => ({ island: window.__helios.game.state.activeIsland, panel: window.__helios.ui.s.panel }));
    check('Travel loads Ember Highlands and closes the panel', active.island === 'ember' && active.panel === null, JSON.stringify(active));
    await shot('35-ember-highlands.png');
    await openPanel('islands');
    await sleep(400);
    await click('[data-act="travel"][data-id="verdant"]');
    await page.waitForFunction(() => window.__helios.game.state.activeIsland === 'verdant' && window.__helios.ui.s.panel === null, { timeout: 20000 });
    await sleep(700);
    check('Travel back to Verdant Valley', (await state(() => window.__helios.game.state.activeIsland)) === 'verdant');
  });

  // ---- Same pair on the way: breed preview note and release
  await step('Same pair preview: block and name the offspring in the breed panel', async () => {
    // Build a nursery so a laid egg moves out of the nest while it incubates.
    await grant(2000);
    await openPanel('build');
    await sleep(400);
    await click('[data-act="build-tab"][data-id="all"]');
    await sleep(350);
    await click('[data-act="begin-place"][data-id="nursery_bassinet"]');
    await sleep(650);
    await click('[data-act="placement-confirm"]');
    await sleep(800);
    const built = await state(() => window.__helios.game.island().buildings.some((b) => b.defId === 'nursery_bassinet'));
    check('Hatchling Nursery placed for the pair test', built);
    // Breed the same pair again: allowed now that the first child was released.
    await openPanel('breed');
    await sleep(450);
    await click('[data-act="breed-pick"][data-id="c_pipmoss_start"]');
    await sleep(250);
    await click('[data-act="breed-pick"][data-id="c_thumpot_start"]');
    await sleep(350);
    const startBtn = await state(() => {
      const b = document.querySelector('.picker [data-act="breed-start"]');
      return !!b && !b.disabled;
    });
    check('Breeding the pair again is allowed after the first child was released', startBtn);
    await click('[data-act="breed-start"]');
    await sleep(500);
    // Move the job forward in time (test only) so the egg is laid and moves into the nursery.
    await state(() => {
      const g = window.__helios.game;
      const nest = g.structuresOnIsland().find((b) => !!b.breed);
      if (nest?.breed) nest.breed.endsAt = Date.now() - 10;
    });
    await page.waitForFunction(() => {
      const isl = window.__helios.game.island();
      return isl.buildings.some((b) => !!b.hatch) && !isl.buildings.some((b) => !!b.breed);
    }, { timeout: 15000 });
    await sleep(500);
    await state(() => window.__helios.ui.renderAll());
    await sleep(350);
    // Picks were cleared when breeding started: pick the same pair again in the now idle nest.
    await click('[data-act="breed-pick"][data-id="c_pipmoss_start"]');
    await sleep(250);
    await click('[data-act="breed-pick"][data-id="c_thumpot_start"]');
    await sleep(350);
    const pendingView = await state(() => {
      const g = window.__helios.game;
      const egg = g.island().buildings.find((b) => !!b.hatch)?.hatch ?? null;
      const child = egg?.creatureId ?? '';
      const nest = g.structuresOnIsland().find((b) => !b.breed);
      const r = nest ? g.startBreed(nest.uid, 'c_thumpot_start', 'c_pipmoss_start') : { ok: false, message: 'no idle nest' };
      return {
        child, known: !!g.state.discovered[child],
        // The blocked preview is a warm note in the composer card (there is no .picker list).
        note: [...document.querySelectorAll('.note-box.warm')].map((e) => (e.textContent || '').replace(/\s+/g, ' ').trim()).join(' | '),
        hasStart: !!document.querySelector('[data-act="breed-start"]'),
        startBreed: { ok: r.ok, message: r.message },
      };
    });
    await shot('36-breed-pair-pending.png');
    check('Breed preview blocks the same pair and names a known offspring', /already paired Pipmoss and Thumpot/.test(pendingView.note) && (pendingView.known ? /Their egg on the way is \w/.test(pendingView.note) : !/on the way is/.test(pendingView.note)), JSON.stringify(pendingView));
    check('Blocked pair preview has no Start button and startBreed refuses it', !pendingView.hasStart && !pendingView.startBreed.ok && /already paired/.test(pendingView.startBreed.message), JSON.stringify(pendingView.startBreed));
  });

  // ---- Stage: a band performs on the Moonlit Stage, and creatures stay outside buildings
  await step('Stage: build the Moonlit Stage and add a band', async () => {
    await grant(5000, 20000);
    await openPanel('build');
    await sleep(400);
    await clickAtText('[data-act="build-tab"]', 'Extras');
    await sleep(350);
    await click('[data-act="begin-place"][data-id="deco_stage"]');
    await sleep(650);
    const pl = await state(() => window.__helios.game.placement && { valid: window.__helios.game.placement.valid, x: window.__helios.game.placement.gridX, y: window.__helios.game.placement.gridY });
    await click('[data-act="placement-confirm"]');
    await sleep(900);
    const stage = await state(() => { const b = window.__helios.game.island().buildings.find((x) => x.defId === 'deco_stage'); return b ? { uid: b.uid, x: b.gridX, y: b.gridY } : null; });
    check('Moonlit Stage placed', !!stage && !!pl && pl.valid, JSON.stringify({ pl, stage }));
    if (!stage) return;
    await shot('36b-stage-placed.png');
    await state((uid) => { const g = window.__helios.game; g.select({ type: 'building', id: uid }); window.__helios.ui.renderAll(); }, stage.uid);
    await sleep(450);
    await click(`[data-act="assign-picker"][data-id="${stage.uid}"]`);
    await sleep(400);
    const cands = await state(() => document.querySelectorAll('.picker [data-act="band-add"]').length);
    check('Stage picker lists free creatures', cands >= 1, `candidates=${cands}`);
    const want = Math.min(3, cands);
    for (let i = 0; i < want; i++) {
      await click('.picker [data-act="band-add"]');
      await sleep(400);
      if (i + 1 < want) {
        await click(`[data-act="assign-picker"][data-id="${stage.uid}"]`);
        await sleep(350);
      }
    }
    const bandState = await state((uid) => {
      const g = window.__helios.game;
      const b = g.island().buildings.find((x) => x.uid === uid);
      return { band: b?.band ?? [], sheet: (document.querySelector('.sheet')?.textContent || '').replace(/\s+/g, ' ').trim() };
    }, stage.uid);
    check('Creatures join the stage band', bandState.band.length === want && new RegExp(`Band ${want}/3`).test(bandState.sheet), JSON.stringify({ want, band: bandState.band, sheet: bandState.sheet.slice(0, 140) }));
    const startLayout = await state(() => (window.__helios.renderer.layoutSnapshot ? window.__helios.renderer.layoutSnapshot() : null));
    const bandSet = new Set(bandState.band);
    const walkingAtStart = startLayout ? startLayout.creatures.filter((c) => bandSet.has(c.uid) && c.walking && !c.onStage).length : 0;
    check('Band members walk to the stage before they perform', walkingAtStart >= 1 && walkingAtStart <= want, JSON.stringify({ walkingAtStart, want, band: bandState.band }));
    await shot('36c-stage-band.png');
    const walkWait = await state(async ([ids, timeout]) => {
      const t0 = performance.now();
      while (performance.now() - t0 < timeout) {
        const ls = window.__helios.renderer.layoutSnapshot?.();
        if (ls && ids.every((u) => ls.creatures.some((c) => c.uid === u && c.onStage && !c.walking))) {
          return { ok: true, ms: Math.round(performance.now() - t0), layout: ls };
        }
        await new Promise((r) => setTimeout(r, 200));
      }
      return { ok: false, layout: window.__helios.renderer.layoutSnapshot?.() ?? null };
    }, [bandState.band, 180000]);
    const layout = walkWait.layout;
    if (layout) {
      const fp = layout.footprints.find((f) => f.uid === stage.uid);
      const inBand = new Set(bandState.band);
      const onStage = layout.creatures.filter((c) => inBand.has(c.uid));
      const others = layout.creatures.filter((c) => !inBand.has(c.uid));
      const inside = (c) => layout.footprints.some((f) => c.x > f.minX + 0.05 && c.x < f.maxX - 0.05 && c.z > f.minZ + 0.05 && c.z < f.maxZ - 0.05);
      const clipping = others.filter(inside);
      const bandOk = walkWait.ok && onStage.length === want && onStage.every((c) => c.onStage && !c.walking && fp && c.x > fp.minX && c.x < fp.maxX && c.z > fp.minZ && c.z < fp.maxZ);
      check('Band members stand on the stage and no creature stands inside a building', bandOk && clipping.length === 0, JSON.stringify({ waitMs: walkWait.ms, onStage: onStage.map((c) => ({ uid: c.uid, x: +c.x.toFixed(2), z: +c.z.toFixed(2), onStage: c.onStage })), clipping: clipping.map((c) => c.uid), creatures: layout.creatures.length, footprints: layout.footprints.length }));
    } else {
      check('No creature stands inside a building footprint', false, 'renderer layoutSnapshot missing');
    }
    await shot('36d-stage-layout.png');
    await state(() => { const g = window.__helios.game; g.select(null); window.__helios.ui.renderAll(); });
    await sleep(300);
  });

  // ---- Settings switches
  await step('Settings switches apply, show on <html>, and turn off', async () => {
    await openPanel('settings');
    await sleep(400);
    for (const [key, cls] of [['largeText', 'large-text'], ['highContrast', 'high-contrast'], ['reducedMotion', 'reduced-motion']]) {
      await click('[data-toggle="' + key + '"]');
      await sleep(400);
      const on = await state(([k, c]) => ({ cls: document.documentElement.classList.contains(c), val: window.__helios.game.state.settings[k], pressed: document.querySelector('[data-toggle="' + k + '"]')?.getAttribute('aria-checked') }), [key, cls]);
      check(`Setting ${key} turns on`, on.cls && on.val === true && on.pressed === 'true', JSON.stringify(on));
      await shot('36-setting-' + cls + '.png');
      await click('[data-toggle="' + key + '"]');
      await sleep(400);
      const off = await state(([k, c]) => ({ cls: document.documentElement.classList.contains(c), val: window.__helios.game.state.settings[k] }), [key, cls]);
      check(`Setting ${key} turns off again`, !off.cls && off.val === false, JSON.stringify(off));
    }
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Save code export / import through the UI
  await step('Save: export a code, change state, import restores it', async () => {
    await openPanel('settings');
    await sleep(400);
    await click('[data-act="export-save"]');
    await sleep(500);
    const code = await state(() => document.querySelector('#export-save-box')?.value || '');
    results.info.saveCodeLength = code.length;
    check('Export produces a save code', code.length > 500, `length=${code.length}`);
    await state(() => { const g = window.__helios.game; g.state.resources.coins = 1; g.state.playerLevel = 99; g.saveNow(); });
    // Paste the code and press Import in one step, so a panel refresh cannot clear the box in between.
    await page.evaluate((c) => {
      const el = document.querySelector('#import-save-input');
      if (el) { el.value = c; el.dispatchEvent(new Event('input', { bubbles: true })); }
      const btn = document.querySelector('[data-act="import-save"]');
      if (btn) btn.click();
    }, code);
    await sleep(450);
    const importDialog = await state(() => ({
      confirmTitle: window.__helios.ui.s.confirm?.title || null,
      exportedLen: (window.__helios.ui.s.exportedCode || '').length,
      yes: !!document.querySelector('[data-act="confirm-yes"]'),
      toasts: [...document.querySelectorAll('.toast')].map((t) => t.textContent).join(' | '),
    }));
    check('Import asks for confirmation before replacing the save', importDialog.confirmTitle === 'Import this save?' && importDialog.yes && importDialog.exportedLen > 500, JSON.stringify({ ...importDialog, toasts: undefined }));
    await click('[data-act="confirm-yes"]');
    // importSave reloads the island before the UI handler closes the panel.
    await page.waitForFunction(() => window.__helios.ui.s.panel === null, { timeout: 20000 });
    await sleep(600);
    const after = await state(() => { const g = window.__helios.game; const r = window.__helios.renderer; return { coins: g.state.resources.coins, level: g.state.playerLevel, panel: window.__helios.ui.s.panel, expansions: g.island().expansions, gold: r.plotTiles ? r.plotTiles.filter((t) => t.mesh.visible).length : -1 }; });
    check('Import restores the exported save and closes the panel', after.coins > 1000 && after.level !== 99 && after.panel === null && after.expansions >= 1 && after.gold === 33, JSON.stringify(after));
  });

  // ---- Offline welcome-back modal
  await step('Offline: welcome-back modal after 2 hours away', async () => {
    await state(() => {
      const g = window.__helios.game;
      g.saveNow();
      // Stop the page-unload autosave from overwriting the simulated 2-hour-old save.
      g.saveNow = () => true;
      const raw = JSON.parse(localStorage.getItem('helios-medley-save-v1'));
      const now = Date.now();
      raw.lastSeenAt = now - 2 * 3600 * 1000;
      for (const c of Object.values(raw.creatures)) { if (c.lastCollect) c.lastCollect -= 2 * 3600 * 1000; }
      localStorage.setItem('helios-medley-save-v1', JSON.stringify(raw));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__helios, { timeout: 30000 });
    await page.waitForSelector('[data-act="title-continue"]', { timeout: 10000 });
    await click('[data-act="title-continue"]');
    await page.waitForFunction(() => window.__helios.game.started === true, { timeout: 40000 });
    await page.waitForSelector('[data-act="offline-collect"]', { timeout: 8000 });
    await sleep(500);
    await shot('37-welcome-back.png');
    const waiting = await state(() => window.__helios.ui.s.offline?.coinsWaiting ?? 0);
    check('Welcome-back modal shows offline coins', waiting > 0, `coinsWaiting=${waiting}`);
    const c0 = await state(() => window.__helios.game.state.resources.coins);
    await click('[data-act="offline-collect"]');
    await sleep(800);
    const c1 = await state(() => window.__helios.game.state.resources.coins);
    const stillOpen = await state(() => !!document.querySelector('.welcome-back'));
    check('Collect credits offline coins and closes the modal', c1 > c0 && !stillOpen, `coins ${c0} -> ${c1}`);
  });

  // ---- Build menu: search, counts and "Can build now" filter
  await step('Build menu: search and filter', async () => {
    await grant(5000);
    await openPanel('build');
    await sleep(450);
    await clickAtText('[data-act="build-tab"]', 'All');
    await sleep(350);
    const tabTxt = await state(() => [...document.querySelectorAll('[data-act="build-tab"]')].map((b) => b.textContent.trim()));
    check('Build tabs show item counts', tabTxt.length === 5 && tabTxt.every((t) => /\d+$/.test(t)), JSON.stringify(tabTxt));
    const allCount = await state(() => document.querySelectorAll('.grid-2 .card').length);
    await state(() => {
      const inp = document.getElementById('build-search');
      inp.value = 'nest';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sleep(400);
    const found = await state(() => ({
      n: document.querySelectorAll('.grid-2 .card').length,
      text: document.body.innerText,
      focused: document.activeElement && document.activeElement.id,
      val: document.getElementById('build-search')?.value,
    }));
    check('Build search filters the list and keeps the text', found.n >= 1 && found.n < allCount && /Cozy Breeding Nest/.test(found.text) && found.val === 'nest' && found.focused === 'build-search', JSON.stringify({ allCount, n: found.n, focused: found.focused, val: found.val }));
    await state(() => {
      const inp = document.getElementById('build-search');
      inp.value = 'zzzz';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sleep(350);
    const none = await state(() => document.querySelectorAll('.grid-2 .card').length === 0 && /No buildings to show/.test(document.body.innerText));
    check('Build search shows a friendly empty state', none);
    await state(() => {
      const inp = document.getElementById('build-search');
      inp.value = '';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await sleep(350);
    await click('[data-act="build-afford"]');
    await sleep(400);
    const afford = await state(() => ({
      pressed: document.querySelector('[data-act="build-afford"]')?.getAttribute('aria-pressed'),
      disabled: [...document.querySelectorAll('[data-act="begin-place"]')].filter((b) => b.disabled).length,
      n: document.querySelectorAll('[data-act="begin-place"]').length,
    }));
    check('"Can build now" hides buildings you cannot afford', afford.pressed === 'true' && afford.disabled === 0 && afford.n >= 1, JSON.stringify(afford));
    await shot('36-build-search.png');
    await click('[data-act="build-afford"]');
    await sleep(250);
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Sound lab: tempo, beats, pitch and harmony
  await step('Sound lab: tempo, beats, pitch and harmony', async () => {
    await openPanel('music');
    await sleep(500);
    const base = await state(() => ({ bpm: window.__helios.game.islandBpm(), root: window.__helios.game.islandRoot() }));
    const slide = async (sel, v) => {
      await page.evaluate((s, val) => {
        const el = document.querySelector(s);
        el.value = String(val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, sel, v);
      await sleep(400);
    };
    await slide('[data-slider="tempo"]', 12);
    const tempo = await state(() => ({ bpm: window.__helios.game.islandBpm(), off: window.__helios.game.island().tempoOffset, snap: window.__helios.audio.getSnapshot().bpm, label: document.getElementById('tempo-val')?.textContent }));
    check('Tempo slider changes island BPM and the engine follows', tempo.bpm === base.bpm + 12 && tempo.off === 12 && tempo.snap === tempo.bpm && tempo.label === `${tempo.bpm} BPM`, JSON.stringify({ base, tempo }));
    await slide('[data-slider="pitch"]', 3);
    const pitch = await state(() => ({ root: window.__helios.game.islandRoot(), shift: window.__helios.game.island().pitchShift, label: document.getElementById('pitch-val')?.textContent }));
    check('Pitch slider shifts the island key', pitch.root === base.root + 3 && pitch.shift === 3 && /^[A-G][#♯♭b]?\d /.test(pitch.label || ''), JSON.stringify({ base, pitch }));
    await slide('[data-slider="swing"]', 100);
    const swing = await state(() => ({ sw: window.__helios.game.island().swing, label: document.getElementById('swing-val')?.textContent }));
    check('Beats slider sets the swing', Math.abs((swing.sw ?? -1) - 0.35) < 1e-6 && /Heavy swing/.test(swing.label || ''), JSON.stringify(swing));
    const ownH = await state(() => {
      const g = window.__helios.game;
      const sel = document.querySelector('select[data-select="harmony"]');
      const uid = sel?.dataset.id || null;
      const sp = uid ? g.buildChannels().find((c) => c.id === `cr_${uid}`) : null;
      return { uid, spec: sp?.harmony ?? null, val: sel?.value ?? null, ownLabel: sel?.options?.[0]?.textContent || '', options: sel ? sel.options.length : 0 };
    });
    check('Every creature sings its own harmony by default', !!ownH.uid && !!ownH.spec && ownH.val === '' && /^Own: /.test(ownH.ownLabel) && ownH.options >= 9, JSON.stringify(ownH));
    const harmUid = await state(() => {
      const sel = document.querySelector('select[data-select="harmony"]');
      if (!sel) return null;
      const uid = sel.dataset.id;
      sel.value = 'third';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return uid;
    });
    await sleep(400);
    const h1 = await state((uid) => ({
      c: uid ? window.__helios.game.state.creatures[uid]?.harmony : null,
      spec: uid ? window.__helios.game.buildChannels().find((c) => c.id === `cr_${uid}`)?.harmony : null,
      selVal: uid ? document.querySelector(`select[data-select="harmony"][data-id="${uid}"]`)?.value : null,
    }), harmUid);
    check('Harmony picker adds a harmony note to the voice', !!harmUid && h1.c === 'third' && h1.spec === 'third' && h1.selVal === 'third', JSON.stringify({ harmUid, h1 }));
    await shot('37-sound-lab.png');
    await click('[data-act="reset-sound-lab"]');
    await sleep(400);
    const reset = await state(() => ({ bpm: window.__helios.game.islandBpm(), root: window.__helios.game.islandRoot(), sw: window.__helios.game.island().swing }));
    check('Reset sound lab returns tempo, beats and pitch to island defaults', reset.bpm === base.bpm && reset.root === base.root && reset.sw === undefined, JSON.stringify({ base, reset }));
    await click('.panel-head [data-act="close-panel"]');
    await sleep(250);
  });

  // ---- Mobile layout screenshot
  await step('Mobile layout', async () => {
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await sleep(1000);
    await page.waitForFunction(() => !!window.__helios, { timeout: 30000 }).catch(() => {});
    await sleep(600);
    // Switching to mobile emulation reloads the page; continue the save again.
    const hasCont = await state(() => { const el = document.querySelector('[data-act="title-continue"]'); return !!(el && el.getBoundingClientRect().width > 0); });
    if (hasCont) {
      await shot('29a-mobile-title.png');
      await page.click('[data-act="title-continue"]');
      await page.waitForFunction(() => window.__helios.game.started === true, { timeout: 40000 });
      await sleep(2400);
    }
    await shot('29-mobile-hud.png');
    await openPanel('music');
    await sleep(450);
    await shot('30-mobile-panel.png');
    await click('.panel-head [data-act="close-panel"]');
  });

  results.errors = consoleErrors;
  const failed = results.checks.filter((c) => !c.ok);
  check('No console errors', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(results, null, 2));
  console.log(`\nScreenshots: ${OUT}`);
  console.log(`Checks: ${results.checks.filter((c) => c.ok).length} passed, ${failed.length} failed, console errors: ${consoleErrors.length}`);
  await browser.close();
  process.exit(failed.length > 0 || consoleErrors.length > 0 ? 1 : 0);
} catch (err) {
  console.error('SMOKE RUN ABORTED:', err);
  results.errors.push(String(err));
  try { await shot('99-abort.png'); } catch {}
  try { fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(results, null, 2)); } catch {}
  await browser.close().catch(() => {});
  process.exit(3);
}
