// The camera, build and postcard tutorials: each is taught until it is finished, and then not again.
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { test, expect } from '@playwright/test';
import { encode } from '../src/link.ts';
import { dream, LATEST } from '../src/town.ts';

const SLOW = { timeout: 60_000 },
  TURN = 'Drag to turn the globe.',
  LEAN = 'Scroll up to lean in.',
  PICK = 'Pick something to build. Anything!',
  FUN = 'The rest is yours to find out. Have fun!',
  WRITE = 'Tap your postcard to write it!',
  THEIRS = encode(dream(7, LATEST), { to: 'Mum', from: 'Sam', msg: 'Hello' });

const open = async (page, hash = '') => {
    await page.goto(`/?lang=en${hash}`);
    await page.waitForFunction(() => globalThis.dbg?.town, null, SLOW);
    await page.evaluate(() => {
      dbg.gfx.draw = () => {}; // nothing here looks at the globe, and in software it takes nearly all the time there is
    });
  },
  playing = (page) => expect(page.locator('body')).toHaveAttribute('data-state', 'play', SLOW),
  says = (page, text) => expect(page.locator('#coach p')).toHaveText(text, SLOW),
  silent = async (page) => {
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => dbg.coach.on)).toBe(false);
  },
  start = async (page) => {
    await page.evaluate(() => {
      dbg.start(4242); // shaken at once, so that this never sees the town before it
    });
    await playing(page);
  },
  // What the hands do, without the hands.
  turnAndLean = async (page) => {
    await says(page, TURN);
    await page.evaluate(() => dbg.coach.did('turn', 1));
    await says(page, LEAN);
  },
  camera = async (page) => {
    await turnAndLean(page);
    await page.evaluate(() => {
      dbg.view.want = 2;
    });
    await says(page, 'Hold the middle button, or Shift, and drag to look around.');
    await page.evaluate(() => dbg.coach.did('move', 100));
    await says(page, 'Scroll down to step back again.');
    await page.evaluate(() => {
      dbg.view.want = 1;
    });
  },
  place = async (page) => {
    await says(page, PICK);
    await page.keyboard.press('2');
    await says(page, 'Now tap the snow. Anywhere you like!');
    await page.evaluate(() => dbg.build(dbg.town.land.kind.indexOf('flat')));
    await says(page, 'Every day you get two builds, morning and evening. Christmas Eve is the last.');
  },
  finale = async (page) => {
    await start(page);
    await page.evaluate(async () => {
      const { dream, LATEST } = await import('/js/town.js');
      dbg.town = dream(4242, LATEST);
      dbg.finish();
    });
    await expect(page.locator('body')).toHaveAttribute('data-state', 'finale', SLOW);
  },
  learned = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('atbc.learned')));

test('a finished tutorial is not taught again, and one left half-way starts from its first lesson', async ({
  page,
}) => {
  await open(page);
  await start(page);
  await turnAndLean(page);
  await start(page); // the camera, left half-way
  await camera(page);
  await says(page, PICK);
  await page.keyboard.press('2');
  await says(page, 'Now tap the snow. Anywhere you like!');

  // Building, left half-way; the camera is finished.
  await open(page);
  await start(page);
  await place(page);

  // Both are finished: straight to building, with something in the hand.
  await start(page);
  await silent(page);
  await expect(page.locator('#hint')).toHaveText('Tap the snow to build.');
  await expect(page.locator('#tray [aria-checked="true"]')).toHaveCount(1);
  await page.keyboard.press('2'); // put down again, and still there is something in it for the next town
  await expect(page.locator('#tray [aria-checked="true"]')).toHaveCount(0);
  await start(page);
  await expect(page.locator('#tray [aria-checked="true"]')).toHaveCount(1);

  // A new version of one of them replays that one alone.
  await page.evaluate(() => {
    const was = JSON.parse(localStorage.getItem('atbc.learned'));
    localStorage.setItem('atbc.learned', JSON.stringify({ ...was, camera: 0 }));
  });
  await open(page);
  await start(page);
  await camera(page);
  await says(page, FUN);

  // Away for a month: all of it again.
  await page.evaluate(() => {
    const was = JSON.parse(localStorage.getItem('atbc.learned'));
    localStorage.setItem('atbc.learned', JSON.stringify({ ...was, at: was.at - 30 * 24 * 60 * 60 * 1000 }));
  });
  await open(page);
  await start(page);
  await camera(page);
  await says(page, PICK);
});

test('"Skip" counts every tutorial it ends as finished', async ({ page }) => {
  await open(page);
  await start(page);
  await says(page, TURN);
  await page.locator('#coach button').click();
  expect(Object.keys(await learned(page)).sort()).toEqual(['at', 'build', 'camera']);
  await start(page);
  await silent(page);

  await finale(page);
  await says(page, WRITE);
  await page.evaluate(() => dbg.pick('card'));
  await says(page, 'Who is it for? Write it here!');
  expect(await learned(page)).not.toHaveProperty('postcard');
  await page.locator('#coach button').click();
  expect(await learned(page)).toHaveProperty('postcard', 1);
});

test('"Skip" on a town that was sent leaves building to be taught', async ({ page }) => {
  await open(page, THEIRS);
  await expect(page.locator('#card')).toBeVisible(SLOW);
  await page.evaluate(() => dbg.down());
  await says(page, TURN);
  await page.locator('#coach button').click();
  expect(Object.keys(await learned(page)).sort()).toEqual(['at', 'camera']);
});

test('the panel for testing is not in the game, and clears the tutorials where it is', async ({ page }) => {
  await open(page);
  await expect(page.locator('#preview')).toHaveCount(0);
  expect((await page.request.get('/js/preview.js')).status()).toBe(404);

  // As a Vercel preview has it.
  const code = stripTypeScriptTypes(await readFile('src/preview.ts', 'utf8')).replace(/(from '.*)\.ts'/g, "$1.js'");
  await page.route('**/js/preview.js', (r) => r.fulfill({ contentType: 'text/javascript', body: code }));
  const panel = async () => {
      await page.addScriptTag({ type: 'module', url: '/js/preview.js' });
      await page.locator('#preview summary').click();
    },
    press = async (name) => {
      await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name, exact: true }).click()]);
      await page.waitForFunction(() => globalThis.dbg?.town, null, SLOW);
    };
  await start(page);
  await says(page, TURN);
  await page.locator('#coach button').click();
  await page.evaluate(() => dbg.build(dbg.town.land.kind.indexOf('flat'), 0));
  await panel();
  await expect(page.locator('#preview p')).toHaveText('✓ camera ✓ build ✗ postcard');
  await press('Clear tutorials');
  expect(Object.keys(await learned(page))).toEqual(['at']);
  await playing(page); // the town is still there
  await panel();
  await press('Clear tutorials and my town');
  await expect(page.locator('body')).toHaveAttribute('data-state', 'title');
  expect(await page.evaluate(() => localStorage.getItem('atbc.town'))).toBe(null);
  await start(page);
  await says(page, TURN);
});

test('a town that was sent teaches the camera only, and building is still to come', async ({ page }) => {
  await open(page, THEIRS);
  await expect(page.locator('#card')).toBeVisible(SLOW); // it comes up by itself
  await page.evaluate(() => dbg.down());
  await camera(page);
  await says(page, 'Tap anybody, or anything, and it answers!');
  expect(await learned(page)).toMatchObject({ camera: 1 });
  expect(Object.keys(await learned(page)).sort()).toEqual(['at', 'camera']);
  await page.evaluate(() => document.getElementById('begin').click());
  await playing(page);
  await says(page, PICK);
});

test('with storage blocked, nothing is taught twice until the page is loaded again', async ({ page }) => {
  await page.addInitScript(() => {
    for (const k of ['localStorage', 'sessionStorage'])
      Object.defineProperty(globalThis, k, {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
  });
  await open(page);
  await start(page);
  await camera(page);
  await place(page);
  await start(page);
  await silent(page);
  await open(page);
  await start(page);
  await says(page, TURN);
});

test('the postcard is taught until one is written, signed and stamped', async ({ page }) => {
  await open(page);
  await finale(page);
  await says(page, WRITE);
  await page.evaluate(() => dbg.pick('card'));
  await says(page, 'Who is it for? Write it here!');

  // Left half-way: after a reload it starts with the arrow to the card again.
  await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-state', 'finale', SLOW);
  await says(page, WRITE);
  await page.evaluate(() => dbg.pick('card'));
  await says(page, 'Who is it for? Write it here!');
  await page.locator('#to').fill('Mum');
  await page.locator('#from').fill('Mai');
  expect(await learned(page)).not.toHaveProperty('postcard');
  await page.evaluate(() => document.getElementById('postage').click());
  await page.waitForFunction(() => dbg.posted, null, SLOW);
  expect(await learned(page)).toHaveProperty('postcard', 1);
  await page.evaluate(() => dbg.down());
  await page.waitForFunction(() => !dbg.held, null, SLOW);

  // The next town: no arrow, and no lessons on the card.
  await finale(page);
  await page.waitForTimeout(2500);
  await silent(page);
  await page.evaluate(() => dbg.pick('card'));
  await page.waitForTimeout(2500);
  await silent(page);
});

for (const [lang, words] of [
  ['en', 'needs WebGL2'],
  ['zh', '需要 WebGL2'],
  ['vn', 'không hỗ trợ WebGL2'],
])
  test(`without WebGL2 the page says so, and teaches nothing (${lang})`, async ({ page }) => {
    await page.addInitScript(() => {
      const { getContext } = HTMLCanvasElement.prototype;
      HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
        return kind === 'webgl2' ? null : getContext.call(this, kind, ...more);
      };
    });
    await page.goto(`/?lang=${lang}`);
    await expect(page.locator('#lede')).toContainText(words);
    for (const id of ['#how', '#begin', '#coach']) await expect(page.locator(id)).toBeHidden();
  });
