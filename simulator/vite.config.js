
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/MARO-Smart-Sign-Glove/simulator/',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'build-assets'
  }
})
