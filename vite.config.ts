import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['filzi.svg'],
      manifest: {
        name: 'FILZI — הדרייב שלך + העברת קבצים',
        short_name: 'FILZI',
        description: 'דרייב אישי + שליחת קבצים גדולים בקליק',
        lang: 'he',
        dir: 'rtl',
        display: 'standalone',
        theme_color: '#6366f1',
        background_color: '#0f172a',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/auth/],
      },
    }),
  ],
  server: {
    port: 5173,
  },
})
