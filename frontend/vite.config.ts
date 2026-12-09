import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  if (command === 'build' && !env.VITE_API_BASE_URL?.trim()) {
    throw new Error('VITE_API_BASE_URL tanımlı değil. Vercel ortam değişkenlerini ayarlayıp yeniden deploy edin.')
  }
  return {
    plugins: [react()],
    // CSS küçültücüsünün büyük öğrenci numarasını yuvarlayıp tema rengini değiştirmesini önle.
    build: {
      cssMinify: false,
    },
  }
})
