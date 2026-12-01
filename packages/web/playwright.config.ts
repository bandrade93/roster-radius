import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests of the local page and the offline HTML report (task 1.5.4.11),
 * against the production build, with its Content Security Policy.
 *
 * E2E_CHROME may point to an installed Chrome, for machines where Playwright
 * cannot download its own browser.
 */
const chrome = process.env.E2E_CHROME;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    acceptDownloads: true,
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
    ...(chrome ? { launchOptions: { executablePath: chrome } } : {}),
  },
  webServer: {
    command: 'npx vite build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
