import { defineConfig } from '@playwright/test';

const allBrowsers = !!process.env.CI || !!process.env.ALL_BROWSERS;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 15_000,
  expect: { timeout: 2_000 },
  globalSetup: './e2e/setup.ts',
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'node scripts/serve.mjs demo', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'chrome', use: { channel: 'chrome' } },
    ...(allBrowsers
      ? [{ name: 'firefox', timeout: 60_000, use: { browserName: 'firefox' as const } }, { name: 'webkit', timeout: 60_000, use: { browserName: 'webkit' as const } }]
      : []),
  ],
});
