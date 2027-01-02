// What a browser really downloads: the page that opens one edition asks for no file of another, and a link of another edition opens the page again with that one.
// In Node, where it is only known what the modules ask for: test/boot.test.mjs.
import { test, expect } from '@playwright/test';
import { encode } from '../src/shared/link.ts';
import { dream } from '../src/shared/town.ts';
import '../src/editions/christmas/index.ts';
import '../src/editions/village/index.ts';

const CARD = { to: 'Lan', from: 'Mai', msg: 'Hello!' },
  CHRISTMAS = encode(dream(7, 5), CARD),
  OLDER = encode(dream(7, 4), CARD),
  VILLAGE = encode(dream(7, 6), CARD);

// The files that were asked for in an edition's folder. Every page has the about.js of each.
function watch(page) {
  const asked = [];
  page.on('request', (r) => {
    const [, id, file] = /\/js\/editions\/(\w+)\/(.+)$/.exec(r.url()) ?? [];
    if (id && file !== 'about.js') asked.push(id);
  });
  return () => [...new Set(asked.splice(0))];
}
const stands = (page, id) =>
  page.waitForFunction((id) => globalThis.dbg?.town && document.body.dataset.edition === id, id, { timeout: 60_000 });
// As on a Vercel preview with the village being tried: shared/trying.ts.
async function trying(page) {
  await page.route(
    (url) => url.pathname === '/',
    async (route) => {
      const r = await route.fetch();
      await route.fulfill({ response: r, body: (await r.text()).replace('<html ', '<html data-testing ') });
    },
  );
  await page.addInitScript(() => localStorage.setItem('atbc.village', 'on'));
}

test('whoever plays Christmas downloads nothing of the village', async ({ page }) => {
  const asked = watch(page);
  for (const hash of ['', CHRISTMAS, OLDER, VILLAGE]) {
    await page.goto('about:blank');
    await page.goto(`/?lang=en${hash}`);
    await stands(page, 'christmas');
    await page.evaluate(() => dbg.pick('binder'));
    await page.waitForTimeout(500);
    expect(asked(), hash.slice(0, 3)).toEqual(['christmas']);
  }
});

test('a village is opened without Christmas, and the link of a town opens the page again', async ({ page }) => {
  const asked = watch(page);
  await trying(page);
  await page.goto(`/?lang=en${VILLAGE}`);
  await stands(page, 'village');
  expect(asked()).toEqual(['village']);
  await page.evaluate((hash) => void (location.hash = hash), CHRISTMAS);
  await stands(page, 'christmas');
  expect(asked()).toEqual(['christmas']);
  await page.evaluate((hash) => void (location.hash = hash), VILLAGE);
  await stands(page, 'village');
  expect(asked()).toEqual(['village']);
});
