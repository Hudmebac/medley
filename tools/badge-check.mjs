// Helios: Medley - mobile Netlify badge layout check.
// Uses a simulated 197x64 #nl-badge-frame (the real Netlify size and corner position)
// so the check works locally and on the live Netlify site.
// Usage: npm run preview, then:
//   node tools/badge-check.mjs [url] [screenshotDir]
// Default url: http://127.0.0.1:4173/play.html
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const START = process.argv[2] || 'http://127.0.0.1:4173/play.html';
const BASE = START.replace(/\/[^/]*\.html.*$/, '/');
const SHOTS = process.argv[3] || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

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

const VIEWPORTS = [
  { name: 'portrait-390x844', width: 390, height: 844, coarse: true, lift: true },
  { name: 'portrait-360x640', width: 360, height: 640, coarse: true, lift: true },
  { name: 'landscape-667x375', width: 667, height: 375, coarse: true, lift: true },
  { name: 'landscape-844x390', width: 844, height: 390, coarse: true, lift: true },
  { name: 'tablet-768x1024', width: 768, height: 1024, coarse: true, lift: true },
  { name: 'desktop-1440x900', width: 1440, height: 900, coarse: false, lift: false },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

async function ensureBadge(page) {
  const natural = await page.evaluate(() => !!document.getElementById('nl-badge-frame'));
  if (natural) return false;
  await page.evaluate(() => {
    const f = document.createElement('iframe');
    f.id = 'nl-badge-frame';
    f.title = 'Powered by Netlify';
    f.style.cssText = 'position:fixed;right:0;bottom:0;border:0;margin:0;padding:0;background:#0f1a2a;z-index:2147483645;width:197px;height:64px;border-radius:14px;clip-path:path("M 3 3 H 184 V 51 H 3 Z");';
    f.setAttribute('srcdoc', '<html><body style="margin:0;background:#0f1a2a;color:#fff;font:700 16px sans-serif;display:grid;place-items:center;height:100vh;border-radius:14px">Powered by Netlify</body></html>');
    document.body.appendChild(f);
  });
  return true;
}

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: [
    '--no-sandbox', '--ignore-gpu-blocklist', '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio',
  ],
  protocolTimeout: 180000,
});

for (const vp of VIEWPORTS) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 1, isMobile: vp.coarse, hasTouch: vp.coarse });
    await page.goto(START, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => !!window.__helios && !!document.querySelector('.title-menu .btn'), { timeout: 40000 });
    await sleep(400);

    const natural = await page.evaluate(() => !!document.getElementById('nl-badge-frame'));
    if (!natural) {
      const base = await page.evaluate(() => ({
        lift: getComputedStyle(document.documentElement).getPropertyValue('--nav-lift').trim(),
        inline: document.documentElement.style.getPropertyValue('--badge-h'),
      }));
      check(`${vp.name}: no badge -> no lift`, base.lift === '0px' && !base.inline, JSON.stringify(base));
      await ensureBadge(page);
      await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--badge-h') !== '', { timeout: 5000 }).catch(() => {});
      await sleep(250);
    }

    const measured = await page.evaluate(() => {
      const b = document.querySelector('#nl-badge-frame');
      const r = b ? b.getBoundingClientRect() : null;
      return {
        badge: r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null,
        lift: getComputedStyle(document.documentElement).getPropertyValue('--nav-lift').trim(),
        badgeVar: document.documentElement.style.getPropertyValue('--badge-h'),
      };
    });
    check(`${vp.name}: badge detected and lift matches its measured height`, !!measured.badge && measured.badge.height === 64 && measured.badgeVar === '64px' && measured.lift === (vp.lift ? '64px' : '0px'), JSON.stringify(measured));

    if (vp.name === 'portrait-390x844' && !natural) {
      await page.evaluate(() => document.getElementById('nl-badge-frame').style.height = '80px');
      await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--badge-h') === '80px', { timeout: 3000 }).catch(() => {});
      const grown = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--nav-lift').trim());
      check(`${vp.name}: lift follows a resized 80px badge`, grown === '80px', grown);
      await page.evaluate(() => document.getElementById('nl-badge-frame').style.height = '64px');
      await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--badge-h') === '64px', { timeout: 3000 }).catch(() => {});
    }

    const title = await page.evaluate(() => {
      const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
      const overlap = (a, b) => !(a.bottom <= b.top || a.right <= b.left || a.left >= b.right || a.top >= b.bottom);
      const badge = document.querySelector('#nl-badge-frame');
      const br = badge ? rect(badge) : null;
      const buttons = [...document.querySelectorAll('.title-menu .btn')].map((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { text: el.textContent.trim().slice(0, 26), rect: rect(el), inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, hit: !!hit && (hit === el || el.contains(hit)), overlapBadge: br ? overlap(rect(el), br) : false };
      });
      const menu = document.querySelector('.title-menu');
      const foot = document.querySelector('.title-foot');
      return {
        viewport: [innerWidth, innerHeight],
        lift: getComputedStyle(document.documentElement).getPropertyValue('--nav-lift').trim(),
        buttons,
        menuOverlapBadge: br && menu ? overlap(rect(menu), br) : false,
        footBottom: foot ? rect(foot).bottom : 0,
        footOverlapBadge: br && foot ? overlap(rect(foot), br) : false,
      };
    });
    const titleOk = title.buttons.length >= 1 && title.buttons.every((b) => b.inView && b.hit && !b.overlapBadge) && !title.menuOverlapBadge && !title.footOverlapBadge;
    check(`${vp.name}: title buttons and footer fit and clear the badge`, titleOk, JSON.stringify(title));
    if (SHOTS && (vp.name === 'landscape-844x390' || vp.name === 'portrait-390x844')) await page.screenshot({ path: path.join(SHOTS, `${vp.name}-title.png`) });

    await page.evaluate(() => document.querySelector('[data-act="title-new"]')?.click());
    await sleep(350);
    if (await page.$('[data-act="confirm-yes"]')) await page.evaluate(() => document.querySelector('[data-act="confirm-yes"]')?.click());
    await page.waitForFunction(() => window.__helios?.game?.started === true, { timeout: 40000 });
    await sleep(1700);

    const hud = await page.evaluate(() => {
      const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
      const overlap = (a, b) => !!a && !!b && !(a.bottom <= b.top || a.right <= b.left || a.left >= b.right || a.top >= b.bottom);
      const badge = document.querySelector('#nl-badge-frame');
      const br = badge ? rect(badge) : null;
      const dock = document.querySelector('.nav-dock');
      const dr = dock ? rect(dock) : null;
      const buttons = [...document.querySelectorAll('.nav-dock .nav-btn')].map((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { label: el.getAttribute('aria-label'), hit: !!hit && (hit === el || el.contains(hit)), overlapBadge: br ? overlap(rect(el), br) : false };
      });
      const tut = document.querySelector('.tutorial-box');
      const tr = tut ? rect(tut) : null;
      return {
        lift: getComputedStyle(document.documentElement).getPropertyValue('--nav-lift').trim(),
        badge: br,
        dock: dr,
        dockOverlapBadge: overlap(dr, br),
        buttons,
        tut: tr ? { ...tr, overlapBadge: overlap(tr, br), overlapDock: overlap(tr, dr) } : null,
      };
    });
    const hudOk = hud.buttons.length === 7 && hud.buttons.every((b) => b.hit && !b.overlapBadge) && !hud.dockOverlapBadge && (!hud.tut || (!hud.tut.overlapBadge && !hud.tut.overlapDock));
    check(`${vp.name}: nav dock, 7 buttons and tutorial fit and clear the badge`, hudOk, JSON.stringify(hud));
    if (SHOTS && (vp.name === 'landscape-844x390' || vp.name === 'portrait-390x844' || vp.name === 'landscape-667x375')) await page.screenshot({ path: path.join(SHOTS, `${vp.name}-hud.png`) });

    const sheet = await page.evaluate(async () => {
      const ui = window.__helios.ui; const g = window.__helios.game;
      g.select({ type: 'building', id: 'b_hab_start' }); ui.renderAll();
      await new Promise((r) => setTimeout(r, 650));
      const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
      const overlap = (a, b) => !!a && !!b && !(a.bottom <= b.top || a.right <= b.left || a.left >= b.right || a.top >= b.bottom);
      const el = document.querySelector('.sheet'); const badge = document.querySelector('#nl-badge-frame'); const dock = document.querySelector('.nav-dock');
      const out = { exists: !!el };
      if (el) {
        const sr = rect(el); const br = badge ? rect(badge) : null; const dr = dock ? rect(dock) : null;
        out.overlapBadge = overlap(sr, br); out.overlapDock = overlap(sr, dr); out.rect = sr;
      }
      el?.querySelector('[data-act="deselect"]')?.click();
      if (g.selection) { g.select(null); ui.renderAll(); }
      await new Promise((r) => setTimeout(r, 250));
      return out;
    });
    check(`${vp.name}: selection sheet clears the badge and dock`, sheet.exists && !sheet.overlapBadge && !sheet.overlapDock, JSON.stringify(sheet));

    const panel = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('.nav-dock [data-act="open-panel"][data-id="more"]')?.click();
      await wait(550);
      const body = document.querySelector('.panel-body');
      const panelEl = document.querySelector('.panel');
      const out = { exists: !!panelEl && !!body };
      if (body) {
        body.scrollTop = body.scrollHeight;
        await wait(200);
        out.paddingBottom = parseFloat(getComputedStyle(body).paddingBottom);
        const candidates = [...body.querySelectorAll('button:not([disabled]), [data-act]')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
        });
        const last = candidates[candidates.length - 1];
        if (last) {
          const r = last.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          out.lastText = (last.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
          out.lastBottom = r.bottom;
          out.lastHit = !!hit && (hit === last || last.contains(hit));
        }
      }
      return out;
    });
    check(`${vp.name}: panel content scrolls clear of the badge`, panel.exists && panel.paddingBottom >= 64 && panel.lastHit !== false, JSON.stringify(panel));
    await page.evaluate(() => document.querySelector('.panel-head [data-act="close-panel"]')?.click());
    await sleep(300);

    const overlays = await page.evaluate(async () => {
      const ui = window.__helios.ui; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
      const overlap = (a, b) => !!a && !!b && !(a.bottom <= b.top || a.right <= b.left || a.left >= b.right || a.top >= b.bottom);
      const badge = document.querySelector('#nl-badge-frame');
      const br = badge ? rect(badge) : null;
      const hitButton = (sel) => {
        const el = document.querySelector(sel); if (!el) return { exists: false };
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const r = el.getBoundingClientRect();
        const inView = r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
        const hit = document.elementFromPoint(r.left + r.width / 2, Math.max(0, Math.min(innerHeight - 1, r.top + r.height / 2)));
        return { exists: true, inView, hit: !!hit && (hit === el || el.contains(hit)), rect: rect(el), overlapBadge: overlap(rect(el), br) };
      };
      const out = {};
      ui.onDiscovery('pipmoss', 'c_pipmoss_start'); await wait(450);
      let card = document.querySelector('.discovery');
      let cr = card ? rect(card) : null;
      out.discovery = { card: !!card, overlapBadge: overlap(cr, br), within: cr ? cr.top >= 0 && cr.bottom <= innerHeight : false, button: hitButton('[data-act="discovery-close"]') };
      document.querySelector('[data-act="discovery-close"]')?.click(); await wait(350);

      ui.s.offline = { seconds: 7200, coinsWaiting: 120, eggsReady: 1, foodReady: 2 }; ui.renderOverlay(); await wait(300);
      card = document.querySelector('.welcome-back'); cr = card ? rect(card) : null;
      out.offline = { card: !!card, overlapBadge: overlap(cr, br), within: cr ? cr.top >= 0 && cr.bottom <= innerHeight : false, button: hitButton('[data-act="offline-collect"]') };
      ui.s.offline = null; ui.renderOverlay(); await wait(200);

      ui.s.confirm = { title: 'Badge check', text: 'This test dialog checks the bottom buttons.', yes: 'Confirm' }; ui.renderOverlay(); await wait(300);
      card = document.querySelector('.modal'); cr = card ? rect(card) : null;
      out.confirm = { card: !!card, overlapBadge: overlap(cr, br), within: cr ? cr.top >= 0 && cr.bottom <= innerHeight : false, button: hitButton('[data-act="confirm-yes"]') };
      ui.s.confirm = null; ui.renderOverlay(); await wait(200);

      ui.showToast('Test toast: long message about coins and food', 'good'); await wait(250);
      const toast = document.querySelector('.toast'); const now = document.querySelector('.now-playing');
      if (toast) toast.style.animation = 'none';
      await wait(60);
      const tr2 = toast ? rect(toast) : null;
      const hudParts = ['.hud-left', '.hud-right', '.hud-center'].map((sel) => document.querySelector(sel)).filter(Boolean);
      const tutEl = document.querySelector('.tutorial-box');
      const tutRect = tutEl && tutEl.getBoundingClientRect().width > 0 ? rect(tutEl) : null;
      out.toast = {
        exists: !!toast,
        rect: tr2,
        overlapBadge: overlap(tr2, br),
        overlapNow: overlap(tr2, now ? rect(now) : null),
        overlapHud: hudParts.some((el) => overlap(tr2, rect(el))),
        overlapTutorial: overlap(tr2, tutRect),
      };
      return out;
    });
    const overlayOk = ['discovery', 'offline', 'confirm'].every((k) => {
      const o = overlays[k]; return o.card && !o.overlapBadge && o.within && o.button.exists && o.button.inView && o.button.hit && !o.button.overlapBadge;
    });
    check(`${vp.name}: discovery, welcome-back and confirm overlays clear the badge`, overlayOk, JSON.stringify(overlays));
    // Phone and short-landscape layouts keep the toast below the top HUD and now-playing bar; desktop and portrait tablet keep the older top toast.
    const compactTop = vp.width <= 760 || (vp.height <= 560 && vp.width > vp.height);
    const toastOk = overlays.toast.exists && !overlays.toast.overlapBadge && (!compactTop || (!overlays.toast.overlapHud && !overlays.toast.overlapNow && !overlays.toast.overlapTutorial));
    check(`${vp.name}: toast clears the badge${compactTop ? ', top HUD, now-playing bar and tutorial' : ''}`, toastOk, JSON.stringify(overlays.toast));
    if (SHOTS && (vp.name === 'portrait-390x844' || vp.name === 'landscape-844x390' || vp.name === 'landscape-667x375')) await page.screenshot({ path: path.join(SHOTS, `${vp.name}-toast.png`) });

    const home = await context.newPage();
    await home.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: 1, isMobile: vp.coarse, hasTouch: vp.coarse });
    await home.goto(`${BASE}index.html`, { waitUntil: 'load', timeout: 30000 });
    await home.waitForSelector('.site-foot', { timeout: 15000 });
    await home.waitForFunction(() => {
      const f = document.querySelector('.site-foot');
      return !!f && parseFloat(getComputedStyle(f).paddingBottom) > 0;
    }, { timeout: 10000 });
    await ensureBadge(home);
    await sleep(250);
    const foot = await home.evaluate(() => {
      const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
      const overlap = (a, b) => !!a && !!b && !(a.bottom <= b.top || a.right <= b.left || a.left >= b.right || a.top >= b.bottom);
      window.scrollTo(0, document.documentElement.scrollHeight);
      const badge = document.querySelector('#nl-badge-frame');
      const br = badge ? rect(badge) : null;
      const ps = [...document.querySelectorAll('.site-foot p')];
      return {
        paddingBottom: getComputedStyle(document.querySelector('.site-foot')).paddingBottom,
        badge: br,
        overlap: ps.some((p) => overlap(rect(p), br)),
        lastBottom: ps.length ? rect(ps[ps.length - 1]).bottom : 0,
      };
    });
    const expectedPad = vp.lift ? '76px' : '30px';
    check(`${vp.name}: home footer clears the badge`, foot.paddingBottom === expectedPad && !foot.overlap, JSON.stringify({ ...foot, expectedPad }));
    if (SHOTS && vp.name === 'landscape-844x390') await home.screenshot({ path: path.join(SHOTS, `${vp.name}-home.png`) });
    await home.close();

    if (!natural) {
      await page.evaluate(() => document.getElementById('nl-badge-frame')?.remove());
      await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--badge-h') === '', { timeout: 5000 }).catch(() => {});
      const gone = await page.evaluate(() => ({
        lift: getComputedStyle(document.documentElement).getPropertyValue('--nav-lift').trim(),
        inline: document.documentElement.style.getPropertyValue('--badge-h'),
      }));
      check(`${vp.name}: removing the badge clears the lift`, gone.lift === '0px' && !gone.inline, JSON.stringify(gone));
    }
    if (errors.length) check(`${vp.name}: no page errors`, false, errors.join(' | ').slice(0, 240));
  } catch (err) {
    check(`${vp.name}: check completed`, false, (err && err.message ? err.message : String(err)).slice(0, 240));
  } finally {
    await context.close();
  }
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\nChecks: ${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) { console.log('Failed checks:'); for (const f of failed) console.log(' - ' + f.name); }
process.exit(failed.length ? 1 : 0);
