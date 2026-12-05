import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(command === 'build'
        ? [
            VitePWA({
              registerType: 'autoUpdate',
              injectRegister: 'auto',
              manifestFilename: 'manifest.json',
              includeAssets: [
                'favicon.ico',
                'apple-touch-icon.png',
                'pwa-192x192.png',
                'pwa-512x512.png',
                'pwa-maskable-512x512.png',
                'manifest-windows.json',
                'manifest-mobile.json',
                '.well-known/assetlinks.json',
                'assets/aistudio/pic_2_93a8f2dc.png',
              ],
              manifest: {
                id: '/',
                name: 'TATHASTU NUMEROLOGY',
                short_name: 'TATHASTU',
                description:
                  'TATHASTU NUMEROLOGY (TATHASTU THE DIVINE LIGHT) — One place . EVERY SOLUTION. Vedic, Chaldean, Islamic-Vedic & Pranic Energy Alignment Portal.',
                theme_color: '#020617',
                background_color: '#020617',
                display: 'standalone',
                orientation: 'any',
                start_url: '/',
                scope: '/',
                icons: [
                  {
                    src: '/pwa-192x192.png?v=3',
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: '/pwa-512x512.png?v=3',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: '/pwa-maskable-512x512.png?v=3',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                ],
              },
              workbox: {
                skipWaiting: true,
                clientsClaim: false,
                cleanupOutdatedCaches: true,
                globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,woff,woff2}'],
                maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
                navigateFallbackDenylist: [/^\/api\//],
              },
              devOptions: {
                enabled: false,
              },
            }),
          ]
        : []),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // Allow AI Studio preview and Run.app hosts
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: false,
      ws: false,
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
