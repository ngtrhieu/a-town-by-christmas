// A link opens the same town in Chromium as in Node. Browsers round some arithmetic in their own way, and a town that depended on
// it would open in one and not in another: see src/shared/exact.ts. test/links.test.mjs and test/exact.test.mjs ask the same in Node.
import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { makeGrid } from '../src/shared/grid.ts';
import { makeLand } from '../src/shared/land.ts';
import { SEEDS, SENT, ground } from '../tools/sent.mjs';

const digest = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
// The game is asked from inside the page, by the same file that asks it in Node.
const ask = (page) =>
  page.route('**/sent.mjs', (route) => route.fulfill({ path: 'tools/sent.mjs', contentType: 'text/javascript' }));

for (const { link, shows } of SENT)
  test(`a link already sent opens ${shows.name}`, async ({ page }) => {
    await ask(page);
    const { search, hash } = new URL(link);
    await page.goto(`/${search}${hash}`);
    await page.waitForFunction(() => globalThis.dbg?.town, null, { timeout: 60_000 });
    const { short, long } = await page.evaluate(async (link) => {
      const [{ opens }, { decode }, { asked }, { isUp }] = await Promise.all(
        ['/sent.mjs', '/js/shared/link.js', '/js/shared/words.js', '/js/shared/rail.js'].map((f) => import(f)),
      );
      return opens({ decode, asked, isUp }, link, dbg.town); // the town that is on the stand
    }, link);
    for (const k in long) short[k] = digest(long[k]);
    expect(short).toEqual(shows);
  });

test('the plots and the land are the same to the last bit', async ({ page }) => {
  await ask(page);
  await page.goto('/style.css'); // any file of the site will do: nothing has to be drawn
  const there = await page.evaluate(async (seeds) => {
    const [{ ground }, grid, land] = await Promise.all(
      ['/sent.mjs', '/js/shared/grid.js', '/js/shared/land.js'].map((f) => import(f)),
    );
    return seeds.map((seed) => ground({ ...grid, ...land }, seed));
  }, SEEDS);
  const here = SEEDS.map((seed) => ground({ makeGrid, makeLand }, seed));
  expect(
    SEEDS.filter((_, i) => here[i] !== there[i]),
    'seeds that differ',
  ).toEqual([]);
  expect(digest(there.join('\n'))).toBe(digest(here.join('\n')));
});
