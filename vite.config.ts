import { defineConfig } from 'vite';

// Phaser alone is ~1.2 MB minified (~330 KB gzipped); one bundle is fine for a game this size.
const PHASER_BUNDLE_KILOBYTES = 1600;

export default defineConfig({
  base: './',
  server: { port: 8080 },
  build: { chunkSizeWarningLimit: PHASER_BUNDLE_KILOBYTES },
});
