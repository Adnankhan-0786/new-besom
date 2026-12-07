import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Imports can start with "@/", which means the src folder: import X from '@/config/app.js'
const src = { find: /^@\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) }

// The code is React. Production builds swap the React runtime (about 65 KB) for
// Preact's compatible one (about 8 KB), so the page loads on slow networks.
// To ship real React instead, set this to false. Nothing else changes.
const SMALL_RUNTIME = true

const preact = [
  { find: 'react-dom/server', replacement: 'preact/compat/server' },
  { find: 'react-dom/client', replacement: 'preact/compat/client' },
  { find: /^react-dom$/, replacement: 'preact/compat' },
  { find: 'react/jsx-runtime', replacement: 'preact/jsx-runtime' },
  { find: /^react$/, replacement: 'preact/compat' },
]

// The FastAPI backend. `npm run dev` and `npm run preview` forward every /api request to it.
const API = process.env.MDM_API || 'http://127.0.0.1:8000'
const proxy = { '/api': { target: API, changeOrigin: true } }

export default defineConfig(({ command }) => ({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  resolve: { alias: command === 'build' && SMALL_RUNTIME ? [src, ...preact] : [src] },
  ssr: { noExternal: SMALL_RUNTIME ? true : undefined },
}))
