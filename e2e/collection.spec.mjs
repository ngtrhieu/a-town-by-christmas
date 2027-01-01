// A stamp collection lives only in its owner's browser, so a stamp the game no longer reads is lost for good.
// This one was saved earlier: it must open with every stamp and its date.
import { test, expect } from '@playwright/test';
import { undrawn } from './undrawn.mjs';

const PIC = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; // then # and a word, to tell one stamp from another

// Exactly as the browser holds it, under atbc.album and atbc.dates.
// Like the links in test/links.test.mjs, neither this nor what it must show is ever edited to make a test pass.
const ALBUM = `{"clocktower":"${PIC}#one","xmastree":"${PIC}#two","aurora":"${PIC}#three","railway":"${PIC}#four","lodge":"${PIC}#five","express":"${PIC}#six"}`;
const DATES =
  '{"clocktower":{"at":1766577900000,"town":"Pinemere","clear":1},"xmastree":{"at":1766621100000,"town":"Phố của Mẹ","by":"Hiền","post":1,"clear":1},"aurora":{"at":0,"clear":1},"railway":{"at":1767225540000,"town":"圣诞小镇","by":"","post":1,"clear":1},"express":{"at":1798088400000,"town":"Emberpool"}}';
const UNDATED = ['', 'Collected before the binder kept dates']; // at: 0, or collected before dates were kept at all
const SHOWS = {
  'The Clock Tower': ['one', '24 Dec 2025, 19:05', 'Collected 24 Dec 2025, 19:05', 'Built in Pinemere'],
  'The Christmas Tree': ['two', '25 Dec 2025, 07:05', 'Collected 25 Dec 2025, 07:05', 'Sent by Hiền, from Phố của Mẹ'],
  'The Northern Lights': ['three', ...UNDATED],
  'The Railway': ['four', '1 Jan 2026, 06:59', 'Collected 1 Jan 2026, 06:59', 'Came by post from 圣诞小镇'],
  'The Ski Lodge': ['five', ...UNDATED],
  'The Christmas Express': ['six', '24 Dec 2026, 12:00', 'Collected 24 Dec 2026, 12:00', 'Built in Emberpool'],
};

test.use({ locale: 'en-GB', timezoneId: 'Asia/Ho_Chi_Minh' }); // dates are written the way the reader's own browser writes them

test('a saved collection opens with every stamp and its date', async ({ page }) => {
  await undrawn(page);
  await page.addInitScript(
    ([album, dates]) => {
      localStorage.setItem('atbc.album', album);
      localStorage.setItem('atbc.dates', dates);
    },
    [ALBUM, DATES],
  );
  await page.goto('/?lang=en');
  await page.waitForFunction(() => globalThis.dbg?.town, null, { timeout: 30_000 });

  // An empty globe, so that every stamp in the binder comes from the saved collection.
  await page.evaluate(() => dbg.start(4242));
  await page.waitForFunction(() => document.body.dataset.state === 'play', null, { timeout: 30_000 });
  await page.evaluate(() => dbg.pick('binder'));
  await expect(page.locator('#binder')).toBeVisible();

  // Leaf through it, and take out every stamp there is.
  const shown = await page.evaluate(() => {
    const { binder } = dbg,
      all = {};
    for (;;) {
      for (const li of document.querySelectorAll('#binder :is(#left, #right) li.got')) {
        binder.hold(+li.dataset.k);
        const [name, , ...notes] = [...document.querySelectorAll('#binder .about > *')].map((e) => e.textContent);
        all[name] = [li.querySelector('img').src.split('#')[1], li.querySelector('time')?.textContent ?? '', ...notes];
        binder.drop(true);
      }
      if (!binder.can(1)) return all;
      binder.go(1);
    }
  });
  expect(shown).toEqual(SHOWS);

  // The next stamp is saved together with all of these.
  await page.evaluate(() => {
    dbg.down();
  });
  await page.waitForFunction(() => !dbg.held);
  await page.evaluate(() => {
    const plot = dbg.town.land.kind.indexOf('flat');
    dbg.build(plot, 0);
    dbg.build(plot, 3);
  });
  const saved = await page.evaluate(() => ['album', 'dates'].map((k) => JSON.parse(localStorage.getItem(`atbc.${k}`))));
  expect(Object.keys(saved[0])).toContain('chapel');
  expect(saved[0]).toMatchObject(JSON.parse(ALBUM));
  expect(saved[1]).toMatchObject(JSON.parse(DATES));
});
