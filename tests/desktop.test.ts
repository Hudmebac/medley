import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8');
const require = createRequire(import.meta.url);
const publishUrl = pathToFileURL(path.join(root, 'tools/publish-installer.mjs')).href;
const envUrl = pathToFileURL(path.join(root, 'tools/env.mjs')).href;

type Call = { url: string; method: string; headers: Record<string, string>; body: unknown };
type FakeResponse = { status: number; ok: boolean; json: () => Promise<unknown>; text?: () => Promise<string> };

function fakeResponse(status: number, body: unknown = {}): FakeResponse {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

describe('Windows desktop app and installer', () => {
  it('desktop main loads the built game in a secure offline window', () => {
    const main = read('desktop/main.cjs');
    expect(main).toContain('loadURL(START_URL)');
    expect(main).toContain('${APP_SCHEME}://${APP_HOST}/play.html');
    expect(main).toContain("APP_SCHEME = 'app'");
    expect(main).toContain('registerSchemesAsPrivileged');
    expect(main).toContain('contextIsolation: true');
    expect(main).toContain('nodeIntegration: false');
    expect(main).toContain('sandbox: true');
    expect(main).toContain('requestSingleInstanceLock');
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.main).toBe('desktop/main.cjs');
    expect(pkg.scripts.dist).toBe('node tools/dist.mjs');
    expect(pkg.scripts.release).toBe('node tools/publish-installer.mjs');
    expect(pkg.scripts.desktop).toBeTruthy();
  });

  it('installer is an assisted per-user NSIS setup with folder choice, shortcuts and run-after-finish', () => {
    const { buildConfig } = require(path.join(root, 'desktop/build-config.cjs'));
    const config = buildConfig({});
    expect(config.appId).toBe('com.heliosmedley.game');
    expect(config.productName).toBe('Helios Medley');
    expect(config.win.target).toEqual([{ target: 'nsis', arch: ['x64'] }]);
    expect(config.win.icon).toBe('build/icon.ico');
    expect(config.win.artifactName).toBe('Helios-Medley-Setup-${version}.exe');
    expect(config.nsis.oneClick).toBe(false);
    expect(config.nsis.perMachine).toBe(false);
    expect(config.nsis.allowToChangeInstallationDirectory).toBe(true);
    expect(config.nsis.createDesktopShortcut).toBe(true);
    expect(config.nsis.createStartMenuShortcut).toBe(true);
    expect(config.nsis.runAfterFinish).toBe(true);
    expect(config.nsis.shortcutName).toBe('Helios Medley');
    expect(config.forceCodeSigning).toBe(false);
    expect(config.win.signtoolOptions).toBeUndefined();
    expect(config.files).toContain('!node_modules/**/*');
  });

  it('signing turns on automatically when a certificate is set', () => {
    const { buildConfig, readSigning } = require(path.join(root, 'desktop/build-config.cjs'));
    const pfx = buildConfig({ CSC_LINK: 'C:/keys/helios.pfx', CSC_KEY_PASSWORD: 'secret' });
    expect(pfx.forceCodeSigning).toBe(true);
    expect(pfx.win.signtoolOptions).toBeUndefined();
    expect(readSigning({ CSC_LINK: 'x' })).toMatchObject({ enabled: true, certPassword: '' });
    const win = buildConfig({ WIN_CSC_LINK: 'C:/keys/a.p12', WIN_CSC_KEY_PASSWORD: 'p' });
    expect(win.forceCodeSigning).toBe(true);
    const ev = buildConfig({ HELIOS_CERT_SUBJECT: 'Helios Medley Ltd' });
    expect(ev.forceCodeSigning).toBe(true);
    expect(ev.win.signtoolOptions).toEqual({ certificateSubjectName: 'Helios Medley Ltd' });
    expect(buildConfig({ HELIOS_CERT_SUBJECT: '  ' }).forceCodeSigning).toBe(false);
  });

  it('the download link points at the latest GitHub release asset and the build uploads to it', async () => {
    const pub: any = await import(publishUrl);
    expect(pub.GITHUB_REPO).toBe('Hudmebac/medley');
    expect(pub.INSTALLER_ASSET).toBe('Helios-Medley-Setup.exe');
    expect(pub.releaseTag('0.9.0')).toBe('v0.9.0');
    expect(pub.installerDownloadUrl()).toBe(
      'https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe',
    );

    const dl = read('download.html');
    expect(dl).toContain(`href="${pub.installerDownloadUrl()}" download`);
    expect(dl).not.toContain('href="download/');
    const main = dl.slice(dl.indexOf('<main'), dl.indexOf('</main>'));
    expect(main).toContain(`href="${pub.installerDownloadUrl()}"`);
    expect(main).toContain('Choose a folder and install');
    expect(dl).not.toMatch(/class="[^"]*(fab|bottom-right|fixed-download)/);
    expect(read('src/site.css')).not.toContain('.download-fab');

    const dist = read('tools/dist.mjs');
    expect(dist).toContain('publishInstaller');
    expect(dist).toContain('loadEnvFile(root)');
    expect(dist).toContain('installerDownloadUrl(GITHUB_REPO, INSTALLER_ASSET)');
    expect(dist).toContain('GITHUB_TOKEN');
    expect(dist).not.toContain("'public', 'download'");
    expect(dist).not.toContain("'dist', 'download'");
    expect(read('.gitignore')).toContain('release/');
  });

  it('publishing creates a missing release, replaces the old asset and uploads the stable name', async () => {
    const pub: any = await import(publishUrl);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'helios-publish-'));
    try {
      const file = path.join(tmp, 'Helios-Medley-Setup-0.9.0.exe');
      fs.writeFileSync(file, Buffer.from('fake installer bytes'));
      const calls: Call[] = [];
      const responses: FakeResponse[] = [
        fakeResponse(404, 'Not Found'),
        fakeResponse(201, { id: 77, html_url: 'https://github.com/Hudmebac/medley/releases/tag/v0.9.0' }),
        fakeResponse(200, [
          { id: 5, name: 'Helios-Medley-Setup.exe' },
          { id: 6, name: 'notes.txt' },
        ]),
        fakeResponse(204),
        fakeResponse(201, { browser_download_url: 'https://github.com/Hudmebac/medley/releases/download/v0.9.0/Helios-Medley-Setup.exe' }),
      ];
      const fakeFetch = async (url: string, init: Call) => {
        calls.push({ url, method: init.method || 'GET', headers: init.headers, body: init.body });
        return responses.shift() as FakeResponse;
      };
      const result = await pub.publishInstaller({ file, version: '0.9.0', token: 'test-token', fetchImpl: fakeFetch });

      expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
        'GET https://api.github.com/repos/Hudmebac/medley/releases/tags/v0.9.0',
        'POST https://api.github.com/repos/Hudmebac/medley/releases',
        'GET https://api.github.com/repos/Hudmebac/medley/releases/77/assets?per_page=100',
        'DELETE https://api.github.com/repos/Hudmebac/medley/releases/assets/5',
        'POST https://uploads.github.com/repos/Hudmebac/medley/releases/77/assets?name=Helios-Medley-Setup.exe',
      ]);
      const createBody = JSON.parse(String(calls[1].body));
      expect(createBody).toMatchObject({
        tag_name: 'v0.9.0',
        name: 'Helios: Medley 0.9.0',
        draft: false,
        prerelease: false,
        make_latest: 'true',
      });
      expect(String(createBody.body)).toContain('Helios-Medley-Setup.exe');
      expect(calls[4].headers['Content-Type']).toBe('application/octet-stream');
      expect(calls[4].headers.Authorization).toBe('Bearer test-token');
      expect(String(calls[4].body)).toBe('fake installer bytes');
      expect(result).toMatchObject({
        releaseId: 77,
        tag: 'v0.9.0',
        assetName: 'Helios-Medley-Setup.exe',
        downloadUrl: 'https://github.com/Hudmebac/medley/releases/latest/download/Helios-Medley-Setup.exe',
        size: 20,
      });
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('publishing reuses an existing release and refuses to run without a token', async () => {
    const pub: any = await import(publishUrl);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'helios-publish-'));
    try {
      const file = path.join(tmp, 'setup.exe');
      fs.writeFileSync(file, Buffer.from('bytes'));
      await expect(
        pub.publishInstaller({
          file,
          version: '0.9.0',
          token: '',
          fetchImpl: async () => {
            throw new Error('should not call');
          },
        }),
      ).rejects.toThrow(/GitHub token/);
      const calls: string[] = [];
      const responses: FakeResponse[] = [
        fakeResponse(200, { id: 9, html_url: 'https://github.com/Hudmebac/medley/releases/tag/v0.9.0' }),
        fakeResponse(200, []),
        fakeResponse(201, { browser_download_url: 'https://example.test/setup.exe' }),
      ];
      const fakeFetch = async (url: string, init: Call) => {
        calls.push(`${init.method || 'GET'} ${url}`);
        return responses.shift() as FakeResponse;
      };
      await pub.publishInstaller({ file, version: '0.9.0', token: 't', fetchImpl: fakeFetch });
      expect(calls).toEqual([
        'GET https://api.github.com/repos/Hudmebac/medley/releases/tags/v0.9.0',
        'GET https://api.github.com/repos/Hudmebac/medley/releases/9/assets?per_page=100',
        'POST https://uploads.github.com/repos/Hudmebac/medley/releases/9/assets?name=Helios-Medley-Setup.exe',
      ]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('electron-builder.env values load without overriding real environment variables', async () => {
    const envMod: any = await import(envUrl);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'helios-env-'));
    try {
      fs.writeFileSync(
        path.join(tmp, 'electron-builder.env'),
        '# signing and upload secrets\nCSC_LINK="C:/keys/cert.pfx"\nGITHUB_TOKEN=abc123\nCSC_KEY_PASSWORD=p@ss=word\n',
      );
      const env: Record<string, string | undefined> = { GITHUB_TOKEN: 'from-real-env' };
      const loaded = envMod.loadEnvFile(tmp, env);
      expect(env.CSC_LINK).toBe('C:/keys/cert.pfx');
      expect(env.CSC_KEY_PASSWORD).toBe('p@ss=word');
      expect(env.GITHUB_TOKEN).toBe('from-real-env');
      expect(loaded).toEqual(['CSC_LINK', 'CSC_KEY_PASSWORD']);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('the app icon is an original generated ICO with a 256 px image', () => {
    const ico = fs.readFileSync(path.join(root, 'build/icon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBeGreaterThanOrEqual(2);
    let has256 = false;
    for (let i = 0; i < count; i++) {
      const e = 6 + i * 16;
      if (ico.readUInt8(e) === 0 && ico.readUInt8(e + 1) === 0) has256 = true;
      const off = ico.readUInt32LE(e + 12);
      expect(ico.subarray(off, off + 8).toString('hex')).toBe('89504e470d0a1a0a');
    }
    expect(has256).toBe(true);
    expect(read('tools/make-icon.mjs')).toContain('function makeIcon');
  });
});
