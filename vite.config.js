import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon-32.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'SparkBook',
        short_name: 'SparkBook',
        description: 'Vang je ideeën binnen vijf seconden, orden ze later.',
        lang: 'nl',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#e7e2d5',
        theme_color: '#e7e2d5',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Snel vangen', short_name: 'Vangen', url: '/?vangen=1' },
          { name: 'Alle ideeën', short_name: 'Ideeën', url: '/ideeen' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        navigateFallback: '/index.html',
        // /__/ is van Firebase zelf; daar loopt onder meer de inloglink langs.
        navigateFallbackDenylist: [/^\/api/, /^\/__\//],
        // Firestore regelt zijn eigen offline-opslag en synchronisatie; de
        // service worker moet daar met zijn handen vanaf blijven.
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.hostname.endsWith('.googleapis.com') || url.hostname.endsWith('.firebaseio.com'),
            handler: 'NetworkOnly',
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
})
