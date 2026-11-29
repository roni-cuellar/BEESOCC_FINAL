import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// Configura los recursos y complementos de Vite
export default defineConfig(({ mode }) => {
  const entorno = loadEnv(mode, process.cwd(), '')
  const destino = entorno.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000'
  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/sanctum': { target: destino, changeOrigin: true },
        '/api': { target: destino, changeOrigin: true },
        '/storage': { target: destino, changeOrigin: true },
      },
    },
  }
})
