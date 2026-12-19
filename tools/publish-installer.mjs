// Uploads the Windows installer to a GitHub Release so the live site can serve it.
// The site links to releases/latest/download/Helios-Medley-Setup.exe, so the
// release must be published (not a draft or prerelease) and the asset name must
// stay exactly "Helios-Medley-Setup.exe".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from './env.mjs';

export const GITHUB_REPO = 'Hudmebac/medley';
export const INSTALLER_ASSET = 'Helios-Medley-Setup.exe';
const API_VERSION = '2022-11-28';

export function releaseTag(version) {
  return `v${version}`;
}

export function installerDownloadUrl(repo = GITHUB_REPO, asset = INSTALLER_ASSET) {
  return `https://github.com/${repo}/releases/latest/download/${asset}`;
}

export function installerReleaseNotes(version) {
  return [
    `Windows desktop app installer for **Helios: Medley ${version} "First Light"**.`,
    '',
    '**Download:** `Helios-Medley-Setup.exe` (Windows 10 or 11, 64-bit, about 110 MB).',
    '',
    '- Assisted installer: choose the folder, install for your user account (no administrator rights needed).',
    '- Adds **Helios Medley** to the Desktop and Start Menu. The game starts when install finishes.',
    '- Runs the full game offline in its own window and uses your graphics card.',
    '- Save data stays in `%APPDATA%\\Helios Medley`, separate from browser saves. Move progress with save codes (More -> Settings -> Save & data).',
    '',
    'This installer is unsigned unless a code-signing certificate is configured. If Windows shows "Windows protected your PC", press **More info**, then **Run anyway**. If your browser says the file "isn\'t commonly downloaded", choose **Keep** in the Downloads list. Only run the file if you downloaded it from the official site.',
  ].join('\n');
}

function apiHeaders(token, json = false) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': API_VERSION,
    'User-Agent': 'helios-medley-installer-publisher',
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  };
}

async function errorText(res) {
  try {
    const text = await res.text();
    return text.slice(0, 300);
  } catch {
    return '';
  }
}

/**
 * Create (or reuse) the GitHub release for this version and replace its
 * Helios-Medley-Setup.exe asset with the local installer file.
 */
export async function publishInstaller(options) {
  const {
    file,
    version,
    repo = GITHUB_REPO,
    tag = releaseTag(version),
    token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '',
    fetchImpl = fetch,
    log = () => {},
  } = options || {};

  if (!token) {
    throw new Error(
      'A GitHub token is needed to publish the installer. Set GITHUB_TOKEN (Contents: Read and write) in the environment or in electron-builder.env.',
    );
  }
  if (!version) throw new Error('A version is needed to publish the installer.');
  if (!file || !fs.existsSync(file)) throw new Error(`Installer not found: ${file}`);
  const data = await fs.promises.readFile(file);
  const api = `https://api.github.com/repos/${repo}`;

  let release = null;
  const found = await fetchImpl(`${api}/releases/tags/${encodeURIComponent(tag)}`, { headers: apiHeaders(token) });
  if (found.ok) {
    release = await found.json();
    log(`Release ${tag} already exists (#${release.id}); updating its installer asset.`);
  } else if (found.status === 404) {
    const created = await fetchImpl(`${api}/releases`, {
      method: 'POST',
      headers: apiHeaders(token, true),
      body: JSON.stringify({
        tag_name: tag,
        name: `Helios: Medley ${version}`,
        body: installerReleaseNotes(version),
        draft: false,
        prerelease: false,
        make_latest: 'true',
      }),
    });
    if (!created.ok) throw new Error(`Could not create GitHub release ${tag}: ${created.status} ${await errorText(created)}`);
    release = await created.json();
    log(`Created GitHub release ${tag} (#${release.id}).`);
  } else {
    throw new Error(`Could not read GitHub release ${tag}: ${found.status} ${await errorText(found)}`);
  }

  const list = await fetchImpl(`${api}/releases/${release.id}/assets?per_page=100`, { headers: apiHeaders(token) });
  if (!list.ok) throw new Error(`Could not list release assets: ${list.status} ${await errorText(list)}`);
  const assets = await list.json();
  for (const asset of assets) {
    if (asset.name === INSTALLER_ASSET) {
      const del = await fetchImpl(`${api}/releases/assets/${asset.id}`, { method: 'DELETE', headers: apiHeaders(token) });
      if (!del.ok && del.status !== 404) {
        throw new Error(`Could not remove the old ${INSTALLER_ASSET}: ${del.status} ${await errorText(del)}`);
      }
      log(`Removed the old release asset ${INSTALLER_ASSET} (#${asset.id}).`);
    }
  }

  const uploadUrl = `https://uploads.github.com/repos/${repo}/releases/${release.id}/assets?name=${encodeURIComponent(INSTALLER_ASSET)}`;
  const upload = await fetchImpl(uploadUrl, {
    method: 'POST',
    headers: { ...apiHeaders(token), 'Content-Type': 'application/octet-stream' },
    body: data,
  });
  if (!upload.ok) throw new Error(`Could not upload ${INSTALLER_ASSET}: ${upload.status} ${await errorText(upload)}`);
  const uploaded = await upload.json();
  log(`Uploaded ${INSTALLER_ASSET} (${(data.length / 1048576).toFixed(1)} MB) to GitHub release ${tag}.`);

  return {
    releaseId: release.id,
    tag,
    htmlUrl: release.html_url,
    assetName: INSTALLER_ASSET,
    browserDownloadUrl: uploaded.browser_download_url,
    downloadUrl: installerDownloadUrl(repo, INSTALLER_ASSET),
    size: data.length,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  loadEnvFile(root);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const args = process.argv.slice(2);
  const arg = (name) => {
    const hit = args.find((a) => a.startsWith(`--${name}=`));
    return hit ? hit.slice(name.length + 3) : '';
  };
  const file = path.resolve(root, arg('file') || path.join('release', `Helios-Medley-Setup-${pkg.version}.exe`));
  const tag = arg('tag') || releaseTag(pkg.version);
  const repo = arg('repo') || GITHUB_REPO;
  try {
    const result = await publishInstaller({ file, version: pkg.version, repo, tag, log: (m) => console.log(m) });
    console.log(`Download link: ${result.downloadUrl}`);
    if (result.htmlUrl) console.log(`Release page: ${result.htmlUrl}`);
  } catch (err) {
    console.error(err.message || String(err));
    process.exit(1);
  }
}
