import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  build: { outDir: 'dist/client', emptyOutDir: true },
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      injectRegister: false,
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,json}'],
      },
      manifest: {
        name: 'Misbaha — Compagnon de zikr',
        short_name: 'Misbaha',
        description: 'Tasbih, horaires de prière et suivi de cures — privé et hors ligne.',
        lang: 'fr',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'portrait-primary',
        background_color: '#0c171c',
        theme_color: '#13272c',
        categories: ['lifestyle', 'utilities'],
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ],
        shortcuts: [
          { name: 'Compter maintenant', short_name: 'Tasbih', url: '/?action=tasbih', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Programme du jour', short_name: 'Aujourd’hui', url: '/', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] }
        ]
      },
      devOptions: { enabled: true, type: 'module' }
    })
  ]
})
