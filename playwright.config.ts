import { defineConfig, devices } from '@playwright/test';

const PORT = 4390;
const ci = !!process.env.CI;

/** Проверяем собранный сайт: сначала `npm run build`. На своём компьютере берём установленный Chrome. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  retries: ci ? 1 : 0,
  timeout: 30_000,
  reporter: ci ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure', ...(ci ? {} : { channel: 'chrome' }) },
  webServer: { command: `npm run preview -- --port ${PORT}`, url: `http://localhost:${PORT}/`, reuseExistingServer: !ci },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, ...(ci ? {} : { channel: 'chrome' }) } },
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 }, ...(ci ? {} : { channel: 'chrome' }) }, grep: /@phone/ },
  ],
});
