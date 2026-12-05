import { resolve } from 'path'
import { defineConfig } from 'vitest/config'

// Kept separate from electron.vite.config.ts, which defines three builds
// (main/preload/renderer) that vitest can't consume directly.
export default defineConfig({
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src')
    }
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node'
  }
})
