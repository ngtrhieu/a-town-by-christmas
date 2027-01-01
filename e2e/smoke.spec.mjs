// The one journey the game is for, as a player makes it: build a town, come back to it, finish it, sign its card and send it;
// and whoever opens the link finds the same town, and starts one of their own.
// It proves that the whole game holds together in a real browser, and nothing else: what a single feature does belongs in test/.
import { test, expect } from '@playwright/test';

const SLOW = { timeout: 60_000 }; // in software a frame may take seconds

// Any uncaught error, failed console.error or missing file of our own fails the test.
// Other sites (Google Fonts) are left out: CI should not fail because a font server is slow.
function watch(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console.error: ${m.text()}`));
  page.on(
    'response',
    (r) => r.url().startsWith('http://localhost:4224') && r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`),
  );
  return errors;
}

const ready = (page) => page.waitForFunction(() => globalThis.dbg?.town, null, SLOW),
  playing = (page) => expect(page.locator('body')).toHaveAttribute('data-state', 'play', SLOW),
  snapshot = (page) =>
    page.evaluate(() => {
      const { seed, edition, name, taps, done } = dbg.town;
      return { seed, edition, name, taps, done };
    }),
  // "R" builds anything, anywhere it will go. Held down it goes on building, and on a slow machine a short press is long enough for that: so at least this many.
  build = async (page, least) => {
    for (let i = 0; i < 400 && (await page.evaluate(() => dbg.town.taps.length)) < least; i++) {
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(60);
    }
    const town = await snapshot(page);
    expect(town.taps.length).toBeGreaterThanOrEqual(least);
    return town;
  };

test('build a town, come back to it, finish it and send it, and the link opens the same town', async ({ browser }) => {
  const sender = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await sender.newPage(),
    errors = watch(page);
  await page.goto('/?lang=en');
  await ready(page);
  await page.locator('#begin').click();
  await playing(page);
  await page.locator('#coach button').click(SLOW); // "Skip"
  const half = await build(page, 20);

  // Another day.
  await page.reload();
  await ready(page);
  await playing(page);
  expect(await snapshot(page), 'the town is as it was left').toEqual(half);
  const built = await build(page, 48);
  expect(built.done).toBe(true);

  // The bells, the turn under the fireworks, then the last screen with "Share it", which brings up the card to be signed.
  // The turn counts frames, so in software it is slow: allow it minutes, not seconds.
  await expect(page.locator('#tocard')).toBeVisible({ timeout: 240_000 });
  await page.locator('#again').click();
  await expect(page.locator('#write:not([inert])')).toBeVisible(SLOW); // it turns over by itself
  await page.locator('#from').fill('Mai');
  await page.keyboard.press('Enter'); // on to the stamp
  await page.locator('#postage').press('Enter');
  await page.waitForFunction(() => dbg.posted, null, SLOW);
  const copied = await page.evaluate(() => navigator.clipboard.readText().catch(() => '')),
    url = copied.includes('#') ? copied : page.url(); // without a clipboard the link goes into the address bar
  expect(url, 'the link carries the town').toMatch(/#y=[\w-]+.*&m=[\w-]+/);
  expect(errors, 'no errors while building').toEqual([]);
  await sender.close(); // its fireworks go on for as long as it is open, and in software they leave next to nothing to draw the next page with

  // Somebody else opens it, reads the card, and builds a town of their own.
  const receiver = await browser.newContext(),
    other = await receiver.newPage(),
    theirErrors = watch(other);
  await other.goto(url.replace(/^https?:\/\/[^/]+/, ''));
  await ready(other);
  expect(await snapshot(other), 'the same town arrives').toEqual(built);
  await expect(other.locator('#lede')).toContainText('Mai built this town');
  await expect(other.locator('#card')).toBeVisible(SLOW); // it comes up by itself
  await other.keyboard.press('Escape');
  await expect(other.locator('#card')).toBeHidden(SLOW);
  await other.locator('#begin').click();
  await playing(other);
  expect((await snapshot(other)).taps).toEqual([]);
  expect(theirErrors, 'no errors while opening the link').toEqual([]);
  await receiver.close();
});
