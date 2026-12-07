import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // En local, l'API tourne dans `wrangler dev` (le même Worker qu'en production).
    proxy: { '/api': 'http://localhost:8787' },
  },
})
