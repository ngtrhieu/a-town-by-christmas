// The smoke test plays the real game in a real browser: see e2e/smoke.spec.mjs.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4224',
    // The game draws with WebGL2; a machine with no graphics card gets it from SwiftShader.
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
    reducedMotion: 'reduce', // the finale's turn under the fireworks takes 4 seconds instead of 10
    trace: 'retain-on-failure',
  },
  // localhost, because the game only exposes its test handle (dbg) there.
  // It serves _site/, what players get, rather than the working folder.
  webServer: { command: 'npm run build && node tools/serve.mjs _site', url: 'http://localhost:4224', reuseExistingServer: !process.env.CI },
});
