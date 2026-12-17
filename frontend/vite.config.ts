import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: process.env.VITE_API_PROXY ?? 'http://localhost', changeOrigin: true },
      // WebSockets Reverb (/app/{key}) en dev local : php artisan reverb:start
      '/app': { target: process.env.VITE_REVERB_PROXY ?? 'ws://localhost', ws: true, changeOrigin: true },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'offline.html'],
      manifest: {
        name: 'Relais Diaspora',
        short_name: 'Relais',
        description: 'Commandez, suivez et payez à distance des courses et des services au pays.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#1a365d',
        theme_color: '#1a365d',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/call-*.js'],
        runtimeCaching: [
          {
            // Missions, étapes, reçus : consultables sans réseau (F14)
            urlPattern: ({ url, request }: { url: URL; request: Request }) =>
              request.method === 'GET' &&
              /\/api\/v1\/(missions|requests|payments)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'api-missions', networkTimeoutSeconds: 4, expiration: { maxEntries: 80, maxAgeSeconds: 7 * 86400 } },
          },
        ],
      },
    }),
  ],
});
