// A local, cross-engine phone check. No platform-specific screenshots.
// Build first so each run serves this checkout, even with a preview open.
import { defineConfig } from '@playwright/test';

const port = process.env.JUNO_TEST_PORT || '8261';
const baseURL = 'http://localhost:' + port;

export default defineConfig({
  testDir: './test/visual',
  testMatch: [
    '**/letterbox.spec.mjs',
    '**/themes/{accessibility,ecosystem,feed,gallery,installed,landscape,mobile-frame,mobile-input,photos,scaffold,starter,status-inset,visual-viewport}.spec.mjs',
  ],
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'node scripts/serve.mjs',
    env: { PORT: port, HOST: 'localhost' },
    url: baseURL + '/themes/showcase/',
    reuseExistingServer: false,
  },
});
