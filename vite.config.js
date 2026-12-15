import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// الوضع single ينتج ملف HTML واحدًا يعمل بالنقر المزدوج بلا إنترنت (نسخة احتياطية للعرض)
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    plugins: [react(), ...(single ? [viteSingleFile()] : [])],
    build: { outDir: single ? 'dist-single' : 'dist', chunkSizeWarningLimit: 900 },
  }
})
