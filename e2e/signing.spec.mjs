// "Share it" brings up the card and its lessons the first time, and simply shares after that; and the name in what the phone shares.
import { test, expect } from '@playwright/test';
import { decode } from '../src/link.ts';

const SLOW = { timeout: 60_000 };
test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 780 } }); // a phone, which has a share sheet

// A finished town on the last screen, and a share sheet that only notes what it is given.
const finished = async (page, lang) => {
  await page.addInitScript(() => {
    globalThis.shared = [];
    navigator.share = async (what) => {
      shared.push({ ...what, active: navigator.userActivation.isActive });
    };
  });
  await page.goto(`/?lang=${lang}`);
  await page.waitForFunction(() => globalThis.dbg?.town, null, SLOW);
  await page.evaluate(() => {
    dbg.gfx.draw = () => {}; // nothing here looks at the globe, and in software a finished town takes all there is to draw, from the other tests too
    dbg.start(4242);
  });
  await expect(page.locator('body')).toHaveAttribute('data-state', 'play', SLOW);
  await page.evaluate(async () => {
    const { dream, LATEST } = await import('/js/town.js');
    dbg.town = dream(4242, LATEST);
    dbg.finish();
  });
  await expect(page.locator('body')).toHaveAttribute('data-state', 'finale', SLOW);
};
const shared = (page) => page.evaluate(() => globalThis.shared);
const stamped = (page) => page.waitForFunction(() => dbg.posted, null, SLOW);
const lesson = (page) => expect(page.locator('#card #coach p')).toBeVisible(SLOW);
const putDown = async (page) => {
  await page.evaluate(() => dbg.down());
  await page.waitForFunction(() => !dbg.held, null, SLOW);
};

for (const [lang, name, says] of [
  ['en', 'Mai', (town) => `Mai built you a town: ${town}`],
  ['zh', '小梅', (town) => `小梅 为你建了一座小镇：${town}`],
  ['vn', 'Hiền', (town) => `Hiền đã xây tặng bạn thị trấn ${town}`],
])
  test(`the first "Share it" brings up the card, and a signed one names its sender (${lang})`, async ({ page }) => {
    await finished(page, lang);
    await page.locator('#again').click();
    await expect(page.locator('#card')).toBeVisible();
    await lesson(page);
    expect(await shared(page), 'nothing is sent yet').toEqual([]);

    await page.locator('#from').fill(name);
    await putDown(page);
    await page.locator('#again').click();
    await stamped(page);
    await expect(page.locator('#card')).toBeHidden();
    const town = await page.evaluate(() => dbg.town.name),
      [sent] = await shared(page);
    expect(sent.text).toBe(says(town));
    expect(sent.active, 'in the same moment as the tap').toBe(true);
    expect(sent.url).toMatch(/#y=/);
    expect(decode(new URL(sent.url).hash).card.from).toBe(name);
  });

test('a card put down before its lessons comes up again, and after them it goes without a name', async ({ page }) => {
  await finished(page, 'en');
  expect(
    await page.evaluate(() => {
      // up and down again in one go: a slow machine takes longer over two than the lessons take to begin
      document.getElementById('again').click();
      const { held } = dbg;
      dbg.down();
      return held;
    }),
  ).toBe('card');
  await page.waitForFunction(() => !dbg.held, null, SLOW);
  await page.locator('#again').click();
  await expect(page.locator('#card')).toBeVisible();
  await lesson(page);
  await putDown(page);
  expect(await shared(page)).toEqual([]);

  await page.locator('#again').click();
  await stamped(page);
  await expect(page.locator('#card')).toBeHidden();
  const town = await page.evaluate(() => dbg.town.name),
    [sent] = await shared(page);
  expect(sent.text).toBe(`Somebody built you a town: ${town}`);
  expect(decode(new URL(sent.url).hash).card.from).toBe('');
});

test('after a reload, "Share it" brings up an unsigned card once and then shares', async ({ page }) => {
  await finished(page, 'en');
  await page.reload();
  await page.waitForFunction(() => globalThis.dbg?.town, null, SLOW);
  await page.evaluate(() => {
    dbg.gfx.draw = () => {};
  });
  await expect(page.locator('body')).toHaveAttribute('data-state', 'finale', SLOW);
  await page.locator('#again').click();
  await expect(page.locator('#card')).toBeVisible();
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1800))); // as long as the lessons would take to begin
  await putDown(page);
  expect(await shared(page)).toEqual([]);
  await page.locator('#again').click();
  await expect.poll(async () => (await shared(page)).length, SLOW).toBe(1);
  await expect(page.locator('#card')).toBeHidden();
});
