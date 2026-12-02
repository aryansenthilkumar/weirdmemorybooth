import { defineConfig, devices } from '@playwright/test';

/**
 * E2E tests run against the PRODUCTION build (vite preview), which is what
 * GitHub Pages serves. Camera tests use Chromium's simulated camera
 * (--use-fake-device-for-media-stream) — they are NOT physical webcam tests.
 *
 * Set PW_CHROMIUM_PATH to use a specific Chromium binary (optional).
 */
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
const args = [
  '--use-fake-device-for-media-stream',
  '--use-fake-ui-for-media-stream',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--ignore-gpu-blocklist',
];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173/',
    launchOptions: { executablePath, args },
    trace: 'off',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, permissions: ['camera'] },
      testIgnore: /pages-subpath|mobile/,
    },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, permissions: ['camera'] },
      testMatch: /mobile/,
    },
    {
      name: 'pages-subpath',
      use: { baseURL: 'http://localhost:4174/weirdmemorybooth/', viewport: { width: 1280, height: 800 } },
      testMatch: /pages-subpath/,
    },
  ],
  webServer: [
    {
      command: 'npx vite preview --port 4173 --strictPort',
      url: 'http://localhost:4173/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      // Simulates GitHub Pages serving the site from /<repo>/.
      command: 'npx vite preview --port 4174 --strictPort --base /weirdmemorybooth/ --bypass-lock',
      url: 'http://localhost:4174/weirdmemorybooth/',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
