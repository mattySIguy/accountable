import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

// Each test run gets its own throwaway database, never the real one.
const testDb = path.join(os.tmpdir(), `accountable-test-${process.pid}.db`);
const env = {
  ACCOUNTABLE_TEST: '1',
  ACCOUNTABLE_DB: testDb,
  API_PORT: '8010',
  WEB_PORT: '5183',
};
process.env.ACCOUNTABLE_TEST = env.ACCOUNTABLE_TEST;
process.env.ACCOUNTABLE_DB = env.ACCOUNTABLE_DB;

export default defineConfig({
  testDir: 'e2e',
  // On CI, also write the HTML report so a failed run can upload it.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://127.0.0.1:5183', channel: 'chrome' },
  webServer: [
    {
      command: 'node scripts/run.mjs api',
      url: 'http://127.0.0.1:8010/api/health',
      env,
      reuseExistingServer: false,
    },
    {
      command: 'npm --workspace frontend run dev',
      url: 'http://127.0.0.1:5183',
      env,
      reuseExistingServer: false,
    },
  ],
});
