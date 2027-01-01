// A Village by Midnight, from an empty globe to the link, and the same link opened from a page that begins with Christmas.
import net from 'node:net';
import { test, expect } from '@playwright/test';
import { encode } from '../src/link.ts';
import { dream } from '../src/town.ts';

const ready = (page) => page.waitForFunction(() => globalThis.dbg?.town, null, { timeout: 30_000 });
const watch = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/fonts\.|ERR_/.test(m.text()) && errors.push(m.text()));
  return errors;
};

test('build a village, send it, and it opens from the Christmas page', async ({ browser }) => {
  const sender = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] }),
    page = await sender.newPage(),
    errors = watch(page);
  await page.goto('/?lang=en&edition=village');
  await ready(page);
  await expect(page.locator('body')).toHaveAttribute('data-edition', 'village');
  await page.evaluate(() => dbg.start(4242));
  await page.waitForTimeout(1500);
  await expect(page.locator('#date')).toHaveText("01:00, New Year's Eve");
  await expect(page.locator('#togo')).toHaveText('23 hours to midnight');
  for (let i = 0; i < 400 && !(await page.evaluate(() => dbg.town.done)); i++) {
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(40);
  }
  const built = await page.evaluate(() => ({ name: dbg.town.name, done: dbg.town.done, taps: dbg.town.taps.length }));
  expect(built.done, `${built.taps} built`).toBe(true);
  await expect(page.locator('#tocard')).toBeVisible({ timeout: 240_000 });
  await expect(page.locator('#date')).toHaveText("00:00, New Year's Day");
  await page.locator('#again').click();
  await expect(page.locator('#coach p')).toHaveText('Who is it for? Write it here!', { timeout: 60_000 });
  await page.locator('#from').fill('Mai');
  await page.keyboard.press('Enter');
  await page.locator('#postage').press('Enter');
  await page.waitForFunction(() => dbg.posted, null, { timeout: 15_000 });
  const copied = await page.evaluate(() => navigator.clipboard.readText().catch(() => '')),
    url = copied.includes('#') ? copied : page.url();
  expect(url).toMatch(/#z=[\w-]+/);
  const stamps = await page.evaluate(() => [
    localStorage.getItem('atbc.album'),
    localStorage.getItem('atbc.album.village'),
  ]);
  expect(JSON.parse(stamps[1])).toHaveProperty('vmidnight');
  expect(stamps[0] ?? '{}').not.toMatch(/"v[a-z]+"/);
  expect(errors).toEqual([]);
  await sender.close();

  const other = await (await browser.newContext()).newPage(),
    theirs = watch(other);
  await other.goto('/' + url.slice(url.indexOf('#')));
  await ready(other);
  await expect(other.locator('body')).toHaveAttribute('data-edition', 'village');
  expect(await other.evaluate(() => dbg.town.name)).toBe(built.name);
  await expect(other.locator('#card')).toBeVisible({ timeout: 60_000 });
  expect(theirs).toEqual([]);
});

test('once it has been opened, the game and its links open with no connection', async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: 'allow' }),
    page = await context.newPage();
  await page.goto('/');
  await ready(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30_000 });
  await context.setOffline(true);
  const card = { to: 'Lan', from: 'Mai', msg: 'Chúc mừng năm mới!' },
    link = encode(dream(7, 6), card);
  await page.goto('/?lang=vi' + link);
  await ready(page);
  await expect(page.locator('body')).toHaveAttribute('data-edition', 'village');
  await expect(page.locator('#card')).toBeVisible({ timeout: 60_000 });
  // and a letter that this copy of the game has never heard of is not called broken
  await page.goto('/?lang=en' + link.replace('#z=', '#a='));
  await page.reload();
  await ready(page);
  await expect(page.locator('#lede')).toHaveText(
    'This one comes from a newer edition. It needs a connection the first time.',
  );
  // With a connection this copy turns out to be the newest there is, so it is a broken link after all.
  await context.setOffline(false);
  await page.reload();
  await ready(page);
  await expect(page.locator('#lede')).toContainText('did not come through');
  await context.close();
});

test('a kept copy opens on a line so bad that the fonts never answer', async ({
  playwright,
  launchOptions,
  baseURL,
}) => {
  let hang = false; // the font server fails at once on the first visit, and after it takes every call and says nothing
  const fonts = net.createServer((s) => {
    s.on('error', () => {});
    if (!hang) s.destroy();
  });
  await new Promise((r) => fonts.listen(0, '127.0.0.1', r));
  const to = `127.0.0.1:${fonts.address().port}`,
    browser = await playwright.chromium.launch({
      ...launchOptions,
      args: [
        ...launchOptions.args,
        '--no-proxy-server',
        `--host-resolver-rules=MAP fonts.googleapis.com:443 ${to}, MAP fonts.gstatic.com:443 ${to}`,
      ],
    });
  try {
    const page = await (await browser.newContext({ serviceWorkers: 'allow', baseURL })).newPage();
    await page.goto('/');
    await ready(page);
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30_000 });
    hang = true;
    await page.goto('/?lang=en', { waitUntil: 'commit' });
    await ready(page);
  } finally {
    await browser.close();
    fonts.close();
  }
});
