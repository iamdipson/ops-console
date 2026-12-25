import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    },
  },
  webServer: [
    { command: 'node mock/server.mjs', port: 4101, env: { MOCK_PORT: '4101', SEED_ROWS: '10000', MOCK_TEST_MODE: '1' }, reuseExistingServer: false },
    { command: 'npm run dev -- --port 4173 --strictPort', url: 'http://127.0.0.1:4173', env: { LEDGER_API_URL: 'http://127.0.0.1:4101' }, reuseExistingServer: false },
  ],
});
