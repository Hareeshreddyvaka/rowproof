import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), {
    // Keep the upload/measurement workspace local. Vite's dev server separately
    // needs inline refresh scripts and a WebSocket during development.
    name: 'rowproof-privacy',
    apply: 'build',
    transformIndexHtml() {
      return [{
        tag: 'meta', injectTo: 'head-prepend',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
        },
      }]
    },
  }],
  server: {
    watch: {ignored: ['**/.local/**', '**/output/**', '**/build/**']},
    fs: {deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**', '**/.secrets/**', '**/.aws/**']},
  },
  build: {
    outDir: 'build',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/')) return 'renderer'
        },
      },
    },
  },
})
