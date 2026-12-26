import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'logo192.png', 'logo512.png'],
      manifest: {
        name: 'Mind Mosaic',
        short_name: 'Mind Mosaic',
        description:
          'A dual-mode focus tracker combining a Pomodoro timer with an open-ended stopwatch.',
        theme_color: '#4f46e5',
        background_color: '#12122e',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'logo192.png', sizes: '192x192', type: 'image/png' },
          { src: 'logo512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'logo512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Only link-preview crawlers need this image, so visitors shouldn't download it.
        globIgnores: ['**/node_modules/**/*', 'og.png'],
        // Firestore and Google APIs must always hit the network — never cache them.
        navigateFallbackDenylist: [/^\/__/],
      },
    }),
  ],
  server: { port: 3000, open: true },
  build: {
    // Vite's default. Kept as 'build' during the CRA migration, but every host that auto-detects
    // Vite (Vercel, Netlify, Cloudflare Pages) looks for 'dist' — matching it means zero build
    // overrides in their dashboards.
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        // Split the heavy third-party code out of the app chunk. These change far less often than
        // application code, so they stay cached across deploys instead of being re-downloaded.
        manualChunks: {
          react: ['react', 'react-dom'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
    coverage: {
      reporter: ['text', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/*.test.{js,jsx}', 'src/test/**', 'src/main.jsx'],
    },
  },
});
