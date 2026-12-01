import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`        → build classique (dist/)
// `npm run build:single` → un seul fichier HTML autonome (dist-single/)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: mode === 'single' ? { outDir: 'dist-single', chunkSizeWarningLimit: 3000 } : { chunkSizeWarningLimit: 1500 },
}))
