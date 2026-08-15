import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  /**
   * Per defecte: Django local (`runserver`). Les API keys del perfil web local
   * coincideixen amb `db.sqlite3`. Si vols provar contra Render sense backend local,
   * defineix `VITE_API_PROXY_TARGET=https://asw-projecte-c1zk.onrender.com` al `.env.development`.
   */
  const proxyTarget =
    env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000'

  const isHttps = proxyTarget.startsWith('https')

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: isHttps,
        },
        '/media': {
          target: proxyTarget,
          changeOrigin: true,
          secure: isHttps,
        },
      },
    },
  }
})
