import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          create: path.resolve(__dirname, 'create.html'),
          share: path.resolve(__dirname, 'share.html'),
          card: path.resolve(__dirname, 'card.html'),
        },
        external: [/^https:\/\/www\.gstatic\.com\/firebasejs\//],
      },
    },
    plugins: [
      {
        name: 'copy-static-github-pages-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          // Keep src/assets copy rule intact
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distSrcAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distSrcAssets, { recursive: true, force: true });
          }

          // Copy GitHub Pages root assets & firebase-config.js into dist
          const publicAssets = path.resolve(__dirname, 'assets');
          if (fs.existsSync(publicAssets)) {
            fs.cpSync(publicAssets, path.resolve(distDir, 'assets'), {
              recursive: true,
              force: true,
            });
          }

          const vendorDir = path.resolve(__dirname, 'js/vendor');
          if (fs.existsSync(vendorDir)) {
            fs.cpSync(vendorDir, path.resolve(distDir, 'js/vendor'), {
              recursive: true,
              force: true,
            });
          }

          for (const file of ['firebase-config.js', 'firebase-applet-config.json']) {
            const fullPath = path.resolve(__dirname, file);
            if (fs.existsSync(fullPath)) {
              fs.cpSync(fullPath, path.resolve(distDir, file));
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
