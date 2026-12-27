import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isCapacitorBuild = process.env.CAPACITOR_BUILD === '1';

/**
 * Capacitor 构建专用优化插件：
 * 1. 剔除冗余的 .woff 字体（Android WebView 全量支持 .woff2 / .ttf），减小 APK 体积。
 * 2. 将外部 Google Fonts CSS 改为非阻塞加载，避免无网络冷启动白屏等待。
 */
function capacitorAssetSlimPlugin(): Plugin {
  return {
    name: 'konla-capacitor-slim',
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (fileName.toLowerCase().endsWith('.woff')) {
          delete bundle[fileName];
        }
      }
    },
    transformIndexHtml(html) {
      return html.replace(
        /<link\s+rel="stylesheet"\s+href="https:\/\/fonts\.googleapis\.cn\/css2[^"]*"\s*\/>/i,
        (match) =>
          match.replace(
            'rel="stylesheet"',
            'rel="stylesheet" media="print" onload="this.media=\'all\'"'
          )
      );
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    ...(isCapacitorBuild
      ? [capacitorAssetSlimPlugin()]
      : [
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
              globPatterns: ['**/*.{js,css,html,svg,woff2,woff,ttf,json,wasm}'],
              maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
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
        ]),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      ...(isCapacitorBuild
        ? {
            'virtual:pwa-register': path.resolve(__dirname, './src/lib/pwa-register-noop.ts'),
          }
        : {}),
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
