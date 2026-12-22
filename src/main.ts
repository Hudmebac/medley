import { createMusicEngine } from './audio/engine';
import { createRenderer } from './render/renderer';
import { Game } from './game/game';
import { Ui } from './ui/ui';
import { initBadgeLift } from './ui/badgeLift';
import type { MusicEngineLike, WorldRendererLike } from './core/services';

declare global {
  interface Window {
    __helios?: { game: Game; ui: Ui; renderer: WorldRendererLike; audio: MusicEngineLike };
  }
}

async function boot(): Promise<void> {
  initBadgeLift();
  const bootEl = document.getElementById('boot');
  const bootText = document.getElementById('boot-text');
  const canvas = document.getElementById('scene') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing #scene canvas');

  let renderer: WorldRendererLike;
  try {
    renderer = createRenderer();
    renderer.mount(canvas);
  } catch (err) {
    console.error('[Helios] WebGL initialisation failed', err);
    if (bootText) {
      bootText.textContent = 'Helios: Medley needs WebGL to draw its 3D islands. Turn on hardware acceleration or try another modern browser.';
    }
    return;
  }

  const audio = createMusicEngine();
  const game = new Game(audio, renderer);
  const ui = new Ui(game);
  ui.mount();
  window.__helios = { game, ui, renderer, audio };

  // Audio can only start after a user gesture. Unlock on the first tap/key press.
  const unlock = () => {
    if (game.started && !audio.isUnlocked) void game.unlockAudio();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);

  window.addEventListener('beforeunload', () => {
    try { game.saveNow(); } catch { /* ignore */ }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.started) game.saveNow();
  });
  window.addEventListener('resize', () => {
    try { renderer.resize(); } catch { /* ignore */ }
  });

  bootEl?.classList.add('hidden');
  if (bootText) bootText.textContent = '';
}

boot().catch((err) => {
  console.error('[Helios] Boot failed', err);
  const t = document.getElementById('boot-text');
  if (t) t.textContent = 'Something went wrong while loading. Reload the page to try again.';
});
