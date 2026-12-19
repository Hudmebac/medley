// Helios: Medley - Electron desktop shell (Windows).
// Loads the built game from dist/ in one secure window. No network is needed.
const { app, BrowserWindow, Menu, dialog, protocol, screen, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_NAME = 'Helios Medley';
const APP_SCHEME = 'app';
const APP_HOST = 'helios';
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const ICON_PATH = path.join(__dirname, '..', 'build', 'icon.ico');
const START_URL = `${APP_SCHEME}://${APP_HOST}/play.html`;
const SMOKE = process.env.HELIOS_DESKTOP_SMOKE === '1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.map': 'application/json; charset=utf-8',
};

app.setName(APP_NAME);
if (process.platform === 'win32') app.setAppUserModelId('com.heliosmedley.game');

// The game is served from app://helios/ so ES modules, WebGL and localStorage
// work the same way as on a web server, fully offline.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true },
  },
]);

let mainWindow = null;

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    try {
      const url = new URL(request.url);
      if (url.host !== APP_HOST) return new Response('Not found', { status: 404 });
      let rel = decodeURIComponent(url.pathname);
      if (rel === '' || rel === '/') rel = '/play.html';
      const filePath = path.resolve(DIST_DIR, '.' + rel);
      if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
        return new Response('Not found', { status: 404 });
      }
      const data = await fs.promises.readFile(filePath);
      const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      return new Response(data, { headers: { 'content-type': type, 'cache-control': 'no-cache' } });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

function buildMenu() {
  const template = [
    {
      label: 'Game',
      submenu: [
        {
          label: 'Full Screen',
          click: () => {
            if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
          },
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About Helios: Medley',
          click: () => {
            void dialog.showMessageBox({
              type: 'info',
              title: `About ${APP_NAME}`,
              message: `Helios: Medley ${app.getVersion()}`,
              detail:
                'An original creature collection, breeding and music game.\n\n' +
                'All creatures, art, music and sound are original and drawn or played in code.',
              buttons: ['OK'],
            });
          },
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function runSmokeCheck() {
  const deadline = Date.now() + 60000;
  const poll = async () => {
    try {
      const state = await mainWindow.webContents.executeJavaScript(`(() => {
        const h = window.__helios;
        const canvas = document.getElementById('scene');
        let gl = null;
        try {
          const c = canvas && (canvas.getContext('webgl2') || canvas.getContext('webgl'));
          gl = c ? c.getParameter(c.VERSION) : null;
        } catch {}
        let storage = false;
        try { localStorage.setItem('__smoke', '1'); localStorage.removeItem('__smoke'); storage = true; } catch {}
        return {
          title: document.title,
          origin: location.origin,
          hasGame: !!h,
          started: !!(h && h.game && h.game.started),
          titleButtons: document.querySelectorAll('.title-menu .btn').length,
          bootHidden: document.getElementById('boot')?.classList.contains('hidden') ?? false,
          canvas: canvas ? [canvas.width, canvas.height] : null,
          gl,
          storage,
        };
      })()`);
      if (state.bootHidden && state.titleButtons > 0) {
        console.log('HELIOS_DESKTOP_SMOKE ' + JSON.stringify(state));
        app.exit(0);
        return;
      }
      if (Date.now() > deadline) {
        console.error('HELIOS_DESKTOP_SMOKE_TIMEOUT ' + JSON.stringify(state));
        app.exit(1);
        return;
      }
    } catch (err) {
      if (Date.now() > deadline) {
        console.error('HELIOS_DESKTOP_SMOKE_ERROR ' + String(err));
        app.exit(1);
        return;
      }
    }
    setTimeout(poll, 500);
  };
  mainWindow.webContents.once('did-finish-load', () => setTimeout(poll, 500));
}

function createWindow() {
  const { workAreaSize } = screen.getPrimaryDisplay();
  const width = Math.max(960, Math.min(1440, workAreaSize.width));
  const height = Math.max(600, Math.min(900, workAreaSize.height));

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 960,
    minHeight: 600,
    center: true,
    title: APP_NAME,
    backgroundColor: '#15123a',
    icon: fs.existsSync(ICON_PATH) ? ICON_PATH : undefined,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (SMOKE) return;
    mainWindow.show();
    mainWindow.focus();
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // F11 or Alt+Enter toggles full screen. Escape leaves it.
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    } else if (input.key === 'Escape' && mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
      event.preventDefault();
    }
  });

  // Keep the game in its window. Any web link opens in the default browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${APP_SCHEME}://${APP_HOST}/`)) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    }
  });

  if (SMOKE) runSmokeCheck();
  void mainWindow.loadURL(START_URL);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    if (!fs.existsSync(path.join(DIST_DIR, 'play.html'))) {
      dialog.showErrorBox(
        APP_NAME,
        'The game files were not found.\n\n' +
          'If you run from the source folder, run "npm run build" first.\n' +
          'If you installed the game, please run the installer again.',
      );
      app.quit();
      return;
    }
    registerAppProtocol();
    buildMenu();
    createWindow();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
