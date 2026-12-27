// Your own town is still there after a reload, until you start a new one yourself.
import { test, expect } from '@playwright/test';
import { encode } from '../src/link.ts';
import { DROPPED } from './dropped.mjs';
import { dream, LATEST } from '../src/town.ts';

// Opening a finished town photographs a stamp of every wonder, one a frame, before the page has time for anything else: on a busy CI machine that takes over a minute.
const SLOW = { timeout: 180_000 },
  THEIRS = encode(dream(7, LATEST), { to: 'Mum', from: 'Sam', msg: 'Hello' });
let errors;
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      (m.location().url || 'http://localhost:4224').startsWith('http://localhost:4224') &&
      errors.push(`console.error: ${m.text()}`),
  );
});
test.afterEach(() => expect(errors, 'no errors on the page').toEqual([]));

const ready = (page) => page.waitForFunction(() => globalThis.dbg?.town, null, SLOW),
  open = async (page, hash = '', lang = 'en') => {
    await page.goto(`/?lang=${lang}${hash}`);
    await ready(page);
  },
  reload = async (page) => {
    await page.reload();
    await ready(page);
  },
  playing = (page) => expect(page.locator('body')).toHaveAttribute('data-state', 'play', SLOW),
  town = (page) =>
    page.evaluate(() => {
      const { seed, edition, name, taps } = dbg.town;
      return { seed, edition, name, taps };
    }),
  build = (page, n) =>
    page.evaluate((n) => {
      for (let i = 0; i < n; i++)
        for (const how of ['keydown', 'keyup'])
          document.body.dispatchEvent(new KeyboardEvent(how, { code: 'KeyR', key: 'r', bubbles: true }));
    }, n),
  begin = async (page, n) => {
    await page.evaluate(() => dbg.start(4242));
    await playing(page);
    await build(page, n);
    const built = await town(page);
    expect(built.taps).toHaveLength(n);
    return built;
  };
// What the browser holds after a visit in which somebody finished a town and wrote its card.
const finished = (page, card, lang) => {
  const kept = JSON.stringify({ link: encode(dream(4242, LATEST), card), builds: 48, written: true });
  return page.addInitScript(
    ([kept, lang]) => {
      if (sessionStorage.getItem('put')) return;
      sessionStorage.setItem('put', '1');
      localStorage.setItem('atbc.town', kept);
      localStorage.setItem('atbc.lang', JSON.stringify(lang));
    },
    [kept, lang],
  );
};

test('a reload keeps every build, Undo and the name, and starting fresh asks once', async ({ page }) => {
  await open(page);
  let was = await begin(page, 7);
  await reload(page);
  await playing(page);
  await expect(page.locator('#snack')).toHaveText(`Welcome back! ${was.name} is just as you left it.`, SLOW);
  expect(await town(page)).toEqual(was);
  await expect(page.locator('#togo')).toHaveText('41 builds left');
  await expect(page.locator('#date')).toHaveText('December 4, evening');

  await page.evaluate(() => {
    document.getElementById('undo').click();
    document.getElementById('rename').click();
  });
  await page.locator('#called').fill('Phố của Mẹ');
  await page.locator('#engrave').click();
  was = { ...was, name: 'Phố của Mẹ', taps: was.taps.slice(0, -1) };
  await reload(page);
  await playing(page);
  expect(await town(page)).toEqual(was);

  // Asked once: to keep it changes nothing.
  await page.locator('#anew').click();
  await expect(page.locator('#restart')).toContainText('Start a new town? This one will be gone.');
  await page.keyboard.press('KeyR'); // nothing is built behind the question
  await page.locator('#stay').click();
  await expect(page.locator('#restart')).toBeHidden();
  expect(await town(page)).toEqual(was);

  await page.locator('#anew').click();
  await page.locator('#leave').click();
  await expect(page.locator('#togo')).toHaveText('48 builds left', SLOW);
  await playing(page);
  expect((await town(page)).taps).toEqual([]);
  await reload(page);
  await expect(page.locator('body')).toHaveAttribute('data-state', 'title');
  await expect(page.locator('#begin')).toBeVisible();
});

test('a town that somebody sent leaves your own as it was', async ({ page }) => {
  await open(page);
  const mine = await begin(page, 5);

  // Opened over the town being built, and back again with the browser's own button.
  await page.evaluate((hash) => {
    location.hash = hash;
  }, THEIRS);
  await expect(page.locator('body')).toHaveClass(/\bgift\b/, SLOW);
  await ready(page);
  expect((await town(page)).seed).toBe(7);
  await page.goBack();
  await expect(page.locator('body')).not.toHaveClass(/\bgift\b/, SLOW);
  await playing(page);
  expect(await town(page)).toEqual(mine);

  // Opened on its own, and on to building from there.
  for (const hash of [THEIRS, '#y=abc']) {
    await page.goto('about:blank');
    await open(page, hash);
    await expect(page.locator('#begin')).toHaveText('Back to your town');
    await page.evaluate(() => document.getElementById('begin').click());
    await playing(page);
    expect(await town(page)).toEqual(mine);
    expect(page.url()).not.toContain('#');
    await expect(page.locator('#togo')).toHaveText('43 builds left');
  }
  await build(page, 1);
  await reload(page);
  await playing(page);
  expect((await town(page)).taps).toHaveLength(6);
});

test('with no town of your own, one that was sent leads to a new one', async ({ page }) => {
  await open(page, THEIRS);
  await expect(page.locator('#begin')).toHaveText('Build another town');
  await page.evaluate(() => document.getElementById('begin').click());
  await playing(page);
  expect((await town(page)).taps).toEqual([]);
});

test('a finished town comes back with its card, and what is written next is kept too', async ({ page }) => {
  test.setTimeout(600_000); // it opens a finished town twice
  const card = { to: 'Mẹ', from: 'Hiền', msg: 'Giáng sinh an lành!', pic: 1, way: 'nhà mình' };
  await finished(page, card, 'vi');
  await page.goto('/');
  await ready(page);
  await expect(page.locator('body')).toHaveAttribute('data-state', 'finale', SLOW);
  await expect(page.locator('#snack')).toContainText('Mừng bạn trở lại!');
  expect((await town(page)).taps).toEqual(dream(4242, LATEST).taps);
  expect(await page.evaluate(() => dbg.message)).toEqual(card);

  await page.evaluate(() => dbg.pick('card'));
  await expect(page.locator('#msg')).toHaveValue(card.msg, SLOW);
  await page.evaluate(() => {
    const msg = document.getElementById('msg');
    msg.value = ''; // rubbed out: the dice must not fill it in again
    msg.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await reload(page);
  await expect(page.locator('body')).toHaveAttribute('data-state', 'finale', SLOW);
  expect(await page.evaluate(() => dbg.message)).toEqual({ ...card, msg: '' });

  await page.evaluate(() => document.getElementById('fresh').click());
  await expect(page.locator('#restart')).toBeVisible();
  await page.evaluate(() => document.getElementById('leave').click());
  await playing(page);
  expect((await town(page)).taps).toEqual([]);
});

test('the card is printed at once for a finished town, and the globe is the right shape after it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await finished(page, { to: 'Mum', from: 'Sam', msg: 'Hello' }, 'en'); // in English there are no letters to wait for
  await page.goto('/');
  await ready(page);
  await expect(page.locator('body')).toHaveAttribute('data-state', 'finale', SLOW);
  await page.waitForTimeout(2000);
  const [w, h] = await page.evaluate(() => {
    const c = document.getElementById('globe');
    return [c.width, c.height];
  });
  expect(w / h).toBeCloseTo(360 / 740, 1);
});

test('a saved town that is damaged or too old is cleared, and the game starts as if new', async ({ page }) => {
  await open(page);
  for (const kept of [
    '{"link":"#y=abc"',
    ...DROPPED.map((link) => JSON.stringify({ link, builds: link.startsWith('#t=') ? 24 : 48, written: true })),
  ]) {
    await page.evaluate((kept) => localStorage.setItem('atbc.town', kept), kept);
    await reload(page);
    await expect(page.locator('body')).toHaveAttribute('data-state', 'title');
    await expect(page.locator('body')).not.toHaveClass(/\blost\b/); // nobody sent it, so there is nothing to say about it
    expect(await page.evaluate(() => localStorage.getItem('atbc.town'))).toBe(null);
  }
});

test('with storage blocked the game plays as it always did', async ({ page }) => {
  await page.addInitScript(() => {
    for (const k of ['localStorage', 'sessionStorage'])
      Object.defineProperty(globalThis, k, {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
  });
  await open(page);
  await begin(page, 3);
  await page.locator('#anew').click();
  await page.locator('#leave').click();
  await playing(page);
  await expect(page.locator('#togo')).toHaveText('48 builds left', SLOW);
  await build(page, 1);
  await reload(page);
  await expect(page.locator('body')).toHaveAttribute('data-state', 'title');
});
