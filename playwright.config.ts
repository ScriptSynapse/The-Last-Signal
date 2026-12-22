import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

// Uses Playwright's own browser unless CHROMIUM_PATH points somewhere else.
const custom = process.env.CHROMIUM_PATH
export default defineConfig({
  testDir: 'tests/e2e', timeout: 150_000, retries: 0, workers: 2, reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173', viewport: { width: 1440, height: 900 }, trace: 'retain-on-failure',
    launchOptions: { executablePath: custom && existsSync(custom) ? custom : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: true },
})
