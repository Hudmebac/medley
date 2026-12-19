// Builds the website (dist/) and the Windows installer (release/), then uploads
// the installer to a GitHub Release when a GitHub token is set. The live site
// links to https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe.
//
// Signing is automatic: set CSC_LINK + CSC_KEY_PASSWORD (a .pfx/.p12 file) or
// HELIOS_CERT_SUBJECT (an EV certificate in the Windows store), in the
// environment or in electron-builder.env (not committed).
// Upload is automatic: set GITHUB_TOKEN (or GH_TOKEN, Contents: Read and write)
// in the environment or in electron-builder.env. See README.md.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from './env.mjs';
import { GITHUB_REPO, INSTALLER_ASSET, installerDownloadUrl, publishInstaller, releaseTag } from './publish-installer.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

function resolveCertLinks() {
  for (const key of ['CSC_LINK', 'WIN_CSC_LINK']) {
    const value = process.env[key];
    if (!value) continue;
    const looksLikeUrl = /^https?:\/\//i.test(value);
    const looksLikeBase64 = value.length > 400 || (/^[A-Za-z0-9+/=]+$/.test(value) && !/[\\/.]/.test(value));
    if (looksLikeUrl || looksLikeBase64) continue;
    const full = path.resolve(root, value);
    if (fs.existsSync(full)) process.env[key] = full;
  }
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', cwd: root });
  if (result.status !== 0) {
    console.error(`Command failed: ${command} ${args.join(' ')}`);
    process.exit(result.status ?? 1);
  }
}

function formatMb(bytes) {
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

async function main() {
  if (process.platform !== 'win32') {
    console.error('The Windows installer must be built on Windows (NSIS signs and packs there). Nothing was changed.');
    process.exit(1);
  }

  const loadedKeys = loadEnvFile(root);
  if (loadedKeys.length) console.log(`Loaded ${loadedKeys.length} value(s) from electron-builder.env: ${loadedKeys.join(', ')}`);
  resolveCertLinks();

  const { buildConfig, readSigning } = require(path.join(root, 'desktop', 'build-config.cjs'));
  const signing = readSigning(process.env);

  console.log('==> 1/5 Building the website (typecheck + vite build)');
  run(process.execPath, [path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit']);
  run(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build']);

  console.log('==> 2/5 Drawing the app icon');
  const { makeIcon } = await import('./make-icon.mjs');
  makeIcon();

  console.log('==> 3/5 Building the Windows installer (electron-builder)');
  if (signing.enabled) {
    const how = signing.certSubject ? `Windows certificate store subject "${signing.certSubject}"` : 'certificate from CSC_LINK';
    console.log(`    Code signing: ON (${how}). Setup.exe will be signed. A signing failure stops the build.`);
  } else {
    console.log('    Code signing: off (no certificate set). Setup.exe will be unsigned until you add one (README: Code signing the installer).');
  }

  const { build, Platform, Arch } = require('electron-builder');
  const config = buildConfig(process.env);
  const artifactName = `Helios-Medley-Setup-${pkg.version}.exe`;
  await build({
    targets: Platform.WINDOWS.createTarget(['nsis'], Arch.x64),
    config,
    publish: 'never',
  });

  console.log('==> 4/5 Preparing the GitHub release asset');
  const built = path.join(root, 'release', artifactName);
  if (!fs.existsSync(built)) {
    console.error(`Installer not found at ${path.relative(root, built)}.`);
    process.exit(1);
  }
  const stable = path.join(root, 'release', INSTALLER_ASSET);
  fs.copyFileSync(built, stable);
  const size = fs.statSync(built).size;
  console.log(`    release/${artifactName} (${formatMb(size)})`);
  console.log(`    Stable copy: release/${INSTALLER_ASSET}`);
  console.log(`    Site download link: ${installerDownloadUrl(GITHUB_REPO, INSTALLER_ASSET)}`);

  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
  if (token) {
    console.log(`==> 5/5 Uploading ${INSTALLER_ASSET} to GitHub release ${releaseTag(pkg.version)} (${GITHUB_REPO})`);
    try {
      const result = await publishInstaller({
        file: built,
        version: pkg.version,
        token,
        log: (m) => console.log(`    ${m}`),
      });
      console.log(`    Done. Download link: ${result.downloadUrl}`);
      if (result.htmlUrl) console.log(`    Release page: ${result.htmlUrl}`);
    } catch (err) {
      console.error(`    Upload failed: ${err.message || err}`);
      process.exit(1);
    }
  } else {
    console.log('==> 5/5 Skipping the GitHub upload (no GITHUB_TOKEN or GH_TOKEN set).');
    console.log('    Add GITHUB_TOKEN=... (Contents: Read and write) to electron-builder.env or the environment,');
    console.log('    then run "npm run release" to upload this build without rebuilding, or run "npm run dist" again.');
    console.log('    The live site link will not find the new installer until it is uploaded to the latest GitHub release.');
  }

  if (signing.enabled) {
    console.log('Signing was requested. Check it with PowerShell:');
    console.log(`  Get-AuthenticodeSignature ".\\release\\${artifactName}" | Format-List Status, SignerCertificate`);
  } else {
    console.log('No certificate set: this Setup.exe is unsigned and Windows SmartScreen may warn. See README.md.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
