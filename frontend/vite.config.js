import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // <--- 2. Ajoute cette ligne
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Relais Diaspora',
        short_name: 'Relais',
        description: 'Services à distance pour la diaspora',
        theme_color: '#1D4ED8',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          { src: 'favicon.svg', sizes: '192x192', type: 'image/svg+xml' }
        ]
      }
    })
  ],
})