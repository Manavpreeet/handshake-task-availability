import { defineConfig } from '@playwright/test'

const LOCAL_URL = 'http://localhost:5173'
const baseURL = process.env.BASE_URL ?? LOCAL_URL

export default defineConfig({
  testDir: 'tests/e2e',
  // The live API limits requests per IP address, so run one test at a time.
  workers: 1,
  use: { baseURL, locale: 'en-US', timezoneId: 'America/Los_Angeles' },
  webServer:
    baseURL === LOCAL_URL
      ? { command: 'npm run dev -- --port 5173 --strictPort', url: LOCAL_URL, reuseExistingServer: true }
      : undefined,
})
