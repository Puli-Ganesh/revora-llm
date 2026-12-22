import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, '..'), '')
  const serverPort = env.PORT ?? process.env.PORT ?? 3001
  const demo = env.VITE_DEMO_MODE === 'true'
  const apiOrigin = demo ? '' : (env.VITE_API_BASE_URL ?? '').trim()
  if (!demo && !apiOrigin && process.env.VERCEL) {
    console.warn('[revora] VITE_API_BASE_URL is unset. The dashboard will build, but API requests require a persistent gateway. See DEPLOYMENT.md.')
  }
  if (apiOrigin) {
    let url: URL
    try {
      url = new URL(apiOrigin)
    } catch {
      throw new Error('VITE_API_BASE_URL must be a complete HTTP(S) backend origin.')
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash) {
      throw new Error('VITE_API_BASE_URL must contain only the HTTP(S) backend origin, without /api, /v1, credentials, query or fragment.')
    }
    if (process.env.VERCEL && url.protocol !== 'https:') {
      throw new Error('VITE_API_BASE_URL must use HTTPS for a Vercel dashboard.')
    }
  }


  return {
    plugins: [react(), tailwindcss()],
    base: process.env.VITE_BASE ?? '/',
    envDir: path.resolve(__dirname, '..'),
    define: {
      __SERVER_PORT__: JSON.stringify(String(serverPort)),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      proxy: {
        // Force IPv4 — on Windows + Node 17+, `localhost` resolves to ::1 first,
        // which can collide with wslrelay / Docker Desktop listeners on the same port.
        '/api': `http://127.0.0.1:${serverPort}`,
        '/v1': `http://127.0.0.1:${serverPort}`,
      },
    },
  }
})
