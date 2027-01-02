// Two things are tried in a real browser: the smoke test plays the real game, e2e/smoke.spec.mjs, and browser/same.spec.mjs
// makes sure that a link opens the same town there as in Node.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  projects: [
    { name: 'journey', testDir: 'e2e' },
    { name: 'same', testDir: 'browser' },
  ],
  timeout: 600_000, // a CI machine draws with SwiftShader, a few frames a second, so the finale takes minutes
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4224',
    // The game draws with WebGL2; a machine with no graphics card gets it from SwiftShader.
    // CHROME_PATH plays it in a Chrome already installed, for a machine that can't download Playwright's own.
    launchOptions: {
      executablePath: process.env.CHROME_PATH || undefined,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
    viewport: { width: 640, height: 480 }, // fewer pixels to draw in software
    reducedMotion: 'reduce', // the finale's turn under the fireworks takes 4 seconds instead of 10
    trace: 'retain-on-failure',
  },
  // localhost, because the game only exposes its test handle (dbg) there.
  // It serves _site/, what players get, rather than the working folder.
  webServer: {
    command: 'npm run build && node tools/serve.mjs _site',
    url: 'http://localhost:4224',
    reuseExistingServer: !process.env.CI,
  },
});
