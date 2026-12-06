import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// AI Studio runs the app in a cloud box and shows it through port 3000, so it must
// listen on every network card there. On your own computer it stays on 127.0.0.1.
// AI Studio sets DISABLE_HMR; HOST=0.0.0.0 forces it anywhere else.
const inAiStudio = process.env.DISABLE_HMR !== undefined;
const host = process.env.HOST ?? (inAiStudio ? '0.0.0.0' : '127.0.0.1');

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // A new version waits until the user taps "อัปเดต", so an open form is never wiped.
      registerType: 'prompt',
      includeAssets: ['icon-180.png', 'icon-64.png'],
      manifest: {
        name: 'จดตังค์',
        short_name: 'จดตังค์',
        description: 'จดรายรับรายจ่าย ใช้ได้ทั้งมือถือและคอม',
        lang: 'th',
        start_url: '/',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#071b4d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        // Keep the fonts on the device so the app looks the same offline.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host,
    port: 3000,
    strictPort: true,
    // AI Studio edits files while the app runs; reloading on every edit makes the preview flicker.
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  preview: {
    host,
    port: Number(process.env.PORT ?? 3000),
  },
  build: {
    // Firestore + Auth alone are ~800 kB (~200 kB gzipped). Expected, and cached after the first visit.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Firebase changes less often than the app, so browsers keep it cached across updates.
        // The AI part stays out of it so it can load later, only when asked for.
        manualChunks: (id) => {
          if (/node_modules\/(@firebase\/ai|firebase\/ai)\//.test(id)) return undefined;
          if (/node_modules\/(@firebase|firebase)\//.test(id)) return 'firebase';
          if (/node_modules\/(recharts|d3-|victory-vendor|@reduxjs|immer|reselect|decimal\.js)/.test(id)) return 'charts';
          return undefined;
        },
      },
    },
  },
});
