import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts so tests skip nitro/tanstack plugins (they keep vitest from exiting).
export default defineConfig({ test: { include: ['src/**/*.test.ts'] } })
