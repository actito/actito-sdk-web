import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

// The keys of the test applications
const ENV_FILE = join(import.meta.dirname, '.env');
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

if (!existsSync(join(import.meta.dirname, '../packages/actito/dist/cdn/latest/actito-core.js'))) {
  throw new Error("Missing the local build of the SDK. Run 'yarn build' first.");
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        // Playwright turns off Firefox's push service by default
        launchOptions: {
          firefoxUserPrefs: {
            'dom.push.connection.enabled': true,
            'dom.push.serverURL': 'wss://push.services.mozilla.com/',
          },
        },
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'node server.js',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
