import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Emits sw.js at build time with the full list of hashed assets injected,
 * so the app is genuinely offline after the first visit.
 */
function serviceWorkerPlugin() {
  return {
    name: 'replog-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const template = readFileSync(fileURLToPath(new URL('./src/sw-template.js', import.meta.url)), 'utf8');
      const files = Object.keys(bundle).map((f) => './' + f);
      const precache = ['./', './index.html', './manifest.json', './logo.png', './icon-192.png', './icon-512.png', ...files];
      const version = Date.now().toString(36);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__PRECACHE__', JSON.stringify(precache))
          .replace('__VERSION__', version)
      });
    }
  };
}

export default defineConfig({
  // Relative base so the app works under GitHub Pages sub-paths (/RepLog/)
  base: './',
  plugins: [svelte(), serviceWorkerPlugin()],
  server: { port: 3000, open: false },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2020' }
});
