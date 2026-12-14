import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/** Rebuilds the content index when files in public/content change during development. */
function watchContent(): Plugin {
  return {
    name: 'watch-content',
    apply: 'serve',
    configureServer(server) {
      const dir = path.resolve(import.meta.dirname, 'public/content');
      let timer: ReturnType<typeof setTimeout> | undefined;
      server.watcher.on('all', (_event, file) => {
        if (!file.startsWith(dir) || /(preview|thumb)\.webp$/.test(file)) return;
        clearTimeout(timer);
        timer = setTimeout(async () => {
          try {
            const {buildContent} = await import('./scripts/content.mjs' as string);
            await buildContent();
          } catch (error) {
            server.config.logger.error((error as Error).message);
          }
        }, 250);
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), watchContent()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      // The 3D engine is one lazily loaded chunk of about 710 kB (190 kB gzipped).
      chunkSizeWarningLimit: 750,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
