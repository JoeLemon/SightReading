import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // 部分统计类测试（1 万题采样）在并发下会超过 5s 默认超时
    testTimeout: 30_000,
  },
})
