import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Konla · 人造语言词典工坊',
        short_name: 'Konla',
        description: '专为 Conlanger 打造的离线优先人造语言词典制作工具',
        lang: 'zh-CN',
        start_url: '/',
        display: 'standalone',
        background_color: '#F8F7F2',
        theme_color: '#38719C',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,woff2,woff,ttf,json}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.cn\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'konla-google-fonts-css',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.cn\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'konla-google-fonts-files',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router')) {
            return 'react-vendor';
          }
          if (id.includes('/@radix-ui/') || id.includes('/lucide-react/')) {
            return 'ui-vendor';
          }
          if (
            id.includes('/dexie/') ||
            id.includes('/zod/') ||
            id.includes('/zustand/') ||
            id.includes('/fflate/')
          ) {
            return 'data-vendor';
          }
        },
      },
    },
  },
});
