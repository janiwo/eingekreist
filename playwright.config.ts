import { defineConfig, devices } from '@playwright/test'

// E2E_PORT: a second checkout (git worktree) can test while another one runs its own server.
const PORT = Number(process.env.E2E_PORT ?? 5199)

/** Chromium flags so WebGL (MapLibre) works headless via software rendering. */
export const webglArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

/**
 * Drawing the globe in software takes most of a test's time. Half a device pixel per CSS pixel leaves
 * the layout as it is and gives the renderer a quarter of the pixels (on a Pixel 7: 1/27).
 */
const deviceScaleFactor = 0.5

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  outputDir: 'test-results',
  fullyParallel: true,
  // One retry absorbs timeouts under load; a test that needs it is reported as flaky.
  retries: 1,
  // The globe renders in software (SwiftShader): longer flows need more than the default 30 s
  // while the suite runs in parallel.
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    screenshot: 'only-on-failure',
    // Recording every run costs time; the retry has the trace.
    trace: 'on-first-retry',
    launchOptions: { args: webglArgs },
    // The tests click German labels; English has its own test (e2e/language.e2e.ts).
    locale: 'de-DE',
  },
  projects: [
    // Every test runs on desktop. Those where touch or the narrow layout matters also run on mobile
    // (`@mobile`), a few only there (`@mobile-only`).
    { name: 'desktop', use: { ...devices['Desktop Chrome'], deviceScaleFactor }, grepInvert: /@mobile-only/ },
    { name: 'mobile', use: { ...devices['Pixel 7'], deviceScaleFactor }, grep: /@mobile/ },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
