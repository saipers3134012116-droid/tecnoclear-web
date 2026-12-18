import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// En este computador se usa el Chrome instalado; en Netlify, el Chromium que descarga Playwright.
const localChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath = !process.env.NETLIFY && existsSync(localChrome) ? localChrome : undefined;

const PORT = 4322;

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'line' : 'list',
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    launchOptions: { executablePath },
  },
  projects: [
    {
      name: 'escritorio',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'movil',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      },
    },
  ],
  // Las pruebas corren sobre el sitio ya construido (npm run test construye primero).
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
