import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const mocks = loadEnv(mode, process.cwd(), 'VITE_').VITE_USE_MOCKS === 'true'
  return {
    plugins: [react()],
    resolve: {
      alias: mocks ? [] : [{ find: './mocks/browser', replacement: './mocks/disabled' }],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/') && /\/(msw|@mswjs)\//.test(id)) return 'msw'
          },
        },
      },
    },
  }
})
