// Builds the site, publishes dist/ to the gh-pages branch, and waits for the
// live GitHub Pages site to serve the new asset names.
// Usage: npm run publish:pages            (build + commit + push + live check)
//        npm run publish:pages -- --dry-run   (build + show what would change, no commit/push)
//        npm run publish:pages -- --skip-build
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const PAGES_URL = 'https://hudmebac.github.io/medley/';
export const PAGES_BRANCH = 'gh-pages';

/** Built asset paths referenced by a page, sorted and unique. */
export function referencedAssets(html) {
  return [...new Set(String(html).match(/assets\/[A-Za-z0-9_.-]+/g) || [])].sort();
}

/** Replace a worktree's files with dist/ while keeping its .git entry. */
export function copyDistContents(distDir, targetDir) {
  if (!fs.existsSync(path.join(distDir, 'play.html'))) {
    throw new Error(`No built site found at ${distDir}. Run npm run build first.`);
  }
  for (const entry of fs.readdirSync(targetDir)) {
    if (entry === '.git') continue;
    fs.rmSync(path.join(targetDir, entry), { recursive: true, force: true });
  }
  fs.cpSync(distDir, targetDir, { recursive: true });
}

function git(args, cwd, inherit = true) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  });
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(`git ${args.join(' ')} failed${detail ? `: ${detail}` : ` (exit ${result.status})`}`);
  }
  return (result.stdout || '').trim();
}

/** Wait until live play.html and index.html reference the built asset names. */
export async function waitForLiveAssets(expectedPlay, expectedHome, options = {}) {
  const {
    url = PAGES_URL,
    fetchImpl = fetch,
    timeoutMs = 180000,
    intervalMs = 4000,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log = () => {},
  } = options;
  const deadline = Date.now() + timeoutMs;
  let last = 'no response yet';
  while (true) {
    try {
      const bust = `?t=${Date.now()}`;
      const [playRes, homeRes] = await Promise.all([
        fetchImpl(`${url}play.html${bust}`, { cache: 'no-store' }),
        fetchImpl(`${url}index.html${bust}`, { cache: 'no-store' }),
      ]);
      if (playRes.ok && homeRes.ok) {
        const [playHtml, homeHtml] = await Promise.all([playRes.text(), homeRes.text()]);
        const play = referencedAssets(playHtml);
        const home = referencedAssets(homeHtml);
        last = `play: ${play.join(', ') || 'none'} | home: ${home.join(', ') || 'none'}`;
        if (expectedPlay.every((a) => play.includes(a)) && expectedHome.every((a) => home.includes(a))) {
          return { play, home };
        }
      } else {
        last = `HTTP play=${playRes.status} home=${homeRes.status}`;
      }
    } catch (err) {
      last = err && err.message ? err.message : String(err);
    }
    if (Date.now() + intervalMs > deadline) break;
    log(`Waiting for GitHub Pages to serve the new build (${last})...`);
    await sleep(intervalMs);
  }
  throw new Error(`GitHub Pages did not serve the new build in time. Last seen: ${last}`);
}

function runStep(label, args, cwd) {
  console.log(`==> ${label}`);
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${label} failed (exit ${result.status})`);
}

async function main() {
  const flags = new Set(process.argv.slice(2).filter((a) => a.startsWith('--')));
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dist = path.join(root, 'dist');

  if (!flags.has('--skip-build')) {
    runStep('Building the site (typecheck + vite build)', [path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit'], root);
    runStep('Building the site (typecheck + vite build)', [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], root);
  }

  const expectedPlay = referencedAssets(fs.readFileSync(path.join(dist, 'play.html'), 'utf8'));
  const expectedHome = referencedAssets(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'));
  if (!expectedPlay.some((a) => a.endsWith('.js')) || !expectedPlay.some((a) => a.endsWith('.css')) || !expectedHome.some((a) => a.endsWith('.css'))) {
    throw new Error('dist/ is missing built assets. Run npm run build first.');
  }

  git(['fetch', 'origin', PAGES_BRANCH], root);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'helios-pages-'));
  let added = false;
  try {
    git(['worktree', 'add', '--detach', tmp, `origin/${PAGES_BRANCH}`], root);
    added = true;
    copyDistContents(dist, tmp);
    git(['add', '-A'], tmp);
    const changed = git(['status', '--porcelain'], tmp, false);
    if (!changed) {
      console.log(`${PAGES_BRANCH} already has this build. Nothing to publish.`);
      return;
    }
    console.log(`Files to publish on ${PAGES_BRANCH}:\n${changed}`);
    if (flags.has('--dry-run')) {
      console.log('Dry run: no commit or push.');
      return;
    }
    const source = git(['rev-parse', '--short', 'HEAD'], root, false);
    const message = [
      `Publish built site from ${source}`,
      '',
      'Mobile badge clearance: measured badge lift, phone bottom bar spacing, landscape layout and short landscape toast.',
      '',
      '🤖 Generated with Freebuff',
      'Co-Authored-By: Freebuff <noreply@freebuff.com>',
    ].join('\n');
    git(['commit', '-m', message], tmp);
    const commit = git(['rev-parse', '--short', 'HEAD'], tmp, false);
    console.log(`Committed ${commit} on ${PAGES_BRANCH}. Pushing to origin...`);
    git(['push', 'origin', `HEAD:${PAGES_BRANCH}`], tmp);
    console.log('Waiting for GitHub Pages to serve the new files...');
    const live = await waitForLiveAssets(expectedPlay, expectedHome, { log: (m) => console.log(`  ${m}`) });
    console.log(`Live on GitHub Pages: play ${live.play.join(', ')}; home ${live.home.join(', ')}`);
  } finally {
    if (added) {
      try { git(['worktree', 'remove', '--force', tmp], root, false); } catch { /* fall through to rm */ }
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  });
}
