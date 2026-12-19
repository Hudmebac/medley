import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

/** Multi-page site: Home, the game shell and the two static pages. */
const page = (name: string) => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5173, strictPort: false },
  preview: { host: '127.0.0.1', port: 4173 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1800,
    sourcemap: false,
    rollupOptions: {
      input: {
        home: page('index.html'),
        play: page('play.html'),
        lore: page('lore.html'),
        download: page('download.html'),
        howto: page('how-to.html'),
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
