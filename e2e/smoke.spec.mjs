// One whole trip through the game, as a player makes it: open the page, build a town to Christmas Eve,
// make the link, and open that link somewhere else to find the same town.
import { test, expect } from '@playwright/test';
import { encode } from '../src/link.ts';
import { DROPPED } from './dropped.mjs';
import { Town, dream, LATEST } from '../src/town.ts';

const SEED = 4242;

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

const ready = (page) => page.waitForFunction(() => globalThis.dbg?.town, null, { timeout: 30_000 });
const snapshot = (page) =>
  page.evaluate(() => {
    const t = dbg.town;
    return { seed: t.seed, edition: t.edition, name: t.name, taps: t.taps.map(([c, k]) => [c, k]), done: t.done };
  });

test('build a town, make the link, and the link opens the same town', async ({ browser }) => {
  const sender = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await sender.newPage(),
    errors = watch(page);
  await page.goto('/?lang=en');
  await ready(page);
  expect(
    await page.evaluate(() => !!document.querySelector('canvas')?.getContext('webgl2')),
    'WebGL2 is available',
  ).toBe(true);

  // A fresh globe, then "R" (anything, anywhere it will go) until Christmas Eve.
  await page.evaluate((seed) => dbg.start(seed), SEED);
  await page.waitForTimeout(1500); // the globe is shaken clean before building starts
  for (let i = 0; i < 400 && !(await page.evaluate(() => dbg.town.done)); i++) {
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(60);
  }
  const built = await snapshot(page);
  expect(built.done, `the town reached Christmas Eve (${built.taps.length} things built)`).toBe(true);

  // The bells, the turn under the fireworks, then the last screen with "Share it".
  // The turn counts frames, so in software it is slow: allow it minutes, not seconds.
  await expect(page.locator('#tocard')).toBeVisible({ timeout: 240_000 });
  await page.locator('#again').click();
  await expect(page.locator('#coach p')).toHaveText('Who is it for? Write it here!', { timeout: 60_000 }); // the first time, the card comes up to be written on
  await page.locator('#from').fill('Mai');
  await page.keyboard.press('Enter'); // on to the stamp
  await page.locator('#postage').press('Enter');
  await page.waitForFunction(() => dbg.posted, null, { timeout: 15_000 });
  const copied = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  const url = copied.includes('#') ? copied : page.url(); // without a clipboard the link goes into the address bar
  expect(url, 'the link carries the town').toMatch(/#y=[\w-]+.*&m=[\w-]+/);
  expect(errors, 'no errors while building').toEqual([]);
  await sender.close(); // its fireworks go on for as long as it is open, and in software they leave next to nothing to draw the next page with

  // Somebody else opens it.
  const receiver = await browser.newContext();
  const other = await receiver.newPage(),
    theirErrors = watch(other);
  await other.goto(url.replace(/^https?:\/\/[^/]+/, ''));
  await ready(other);
  await expect(other.locator('body')).toHaveClass(/\bgift\b/);
  const opened = await snapshot(other);
  expect(opened, 'the same town arrives').toEqual(built);
  await expect(other.locator('#lede')).toContainText('Mai built this town');
  await other.waitForTimeout(2000); // let it draw a few frames before judging
  expect(theirErrors, 'no errors while opening the link').toEqual([]);

  await receiver.close();
});

test('a link that cannot be read, or holds an unfinished town, says so', async ({ browser }) => {
  const whole = encode(dream(7, LATEST), { to: 'Mum', from: 'Sam', msg: 'Hello' }),
    half = encode(new Town(7, dream(7, LATEST).taps.slice(0, 20), LATEST), { to: 'Mum' });
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
  for (const [lang, hash, words, build] of [
    ['en', whole.slice(0, 40), 'did not come through', 'Build your own town'],
    ['zh', half, '没能寄到', '建一座自己的小镇'],
    ['vn', '#y=abc', 'không tới nơi', 'Xây thị trấn của riêng bạn'],
    // the three oldest formats, which are no longer opened
    ...DROPPED.map((hash) => ['vn', hash, 'không tới nơi', 'Xây thị trấn của riêng bạn']),
  ]) {
    const page = await context.newPage(),
      errors = watch(page);
    await page.goto(`/?lang=${lang}${hash}`);
    await ready(page);
    await expect(page.locator('#lede')).toContainText(words);
    await expect(page.locator('#begin')).toHaveText(build);
    await expect(page.locator('#resend')).toBeVisible();
    await expect(page.locator('#how')).toBeHidden();
    expect((await snapshot(page)).taps, 'no other town in its place').toEqual([]);
    if (lang === 'en') {
      await page.locator('#resend').click();
      await expect(page.locator('#snack')).toContainText('Message copied');
      expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Could you send me the link again?');
      await page.locator('#begin').click();
      await expect(page.locator('body')).toHaveAttribute('data-state', 'play', { timeout: 15_000 });
      expect(page.url(), 'the broken link is gone from the address').not.toContain('#');

      // Another broken one, opened over the town being built, says so and leaves the town alone.
      const { seed } = await snapshot(page);
      await page.evaluate(() => {
        location.hash = 'y=abc';
      });
      await expect(page.locator('#snack')).toContainText('did not come through');
      expect((await snapshot(page)).seed).toBe(seed);
      expect(page.url()).not.toContain('#');
    }
    expect(errors, `no errors in ${lang}, ${hash.slice(0, 3)}`).toEqual([]);
    await page.close();
  }
  await context.close();
});
