/* ==========================================================================
   Playwright Configuration - Wedding Invitation E2E Tests
   ========================================================================== */

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4173/wedding-invitation/',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 5'], channel: 'chromium' },
    },
    {
      name: 'chromium-reduced-motion',
      use: {
        ...devices['Desktop Chrome'],
        reducedMotion: 'reduce',
        channel: 'chromium',
      },
    },
    {
      name: 'chromium-no-js',
      use: {
        ...devices['Desktop Chrome'],
        javaScriptEnabled: false,
        channel: 'chromium',
      },
    },
  ],
  webServer: {
    command: 'npm run preview -- --host',
    url: 'http://localhost:4173/wedding-invitation/',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
});