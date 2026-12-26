// "Share it" on a card with no name on it: a chance to sign it first, and the name in what the phone shares.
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
const ask = async (page) => {
  await page.locator('#again').click();
  await expect(page.locator('#signing')).toBeVisible();
  await page.waitForTimeout(600); // a tap sooner than that would be the other half of a double tap
};
const stamped = (page) => page.waitForFunction(() => dbg.posted, null, SLOW);

for (const [lang, name, says] of [
  ['en', 'Mai', (town) => `Mai built you a town: ${town}`],
  ['zh', '小梅', (town) => `小梅 为你建了一座小镇：${town}`],
  ['vn', 'Hiền', (town) => `Hiền đã xây tặng bạn thị trấn ${town}`],
])
  test(`an unsigned card can be signed on its way out (${lang})`, async ({ page }) => {
    await finished(page, lang);
    await ask(page);
    expect(await shared(page), 'nothing is sent before the answer').toEqual([]);

    // An empty name is not a signature.
    await page.locator('#signature').fill('  ');
    await page.locator('#signed').click();
    await expect(page.locator('#signing')).toBeVisible();
    expect(await shared(page)).toEqual([]);

    await page.locator('#signature').fill(` ${name} `);
    await page.locator('#signed').click();
    await expect(page.locator('#signing')).toBeHidden();
    await stamped(page);
    const town = await page.evaluate(() => dbg.town.name),
      [sent] = await shared(page);
    expect(sent.text).toBe(says(town));
    expect(sent.active, 'in the same moment as the tap').toBe(true);
    expect(sent.url).toMatch(/#y=/);
    expect(decode(new URL(sent.url).hash).card.from).toBe(name);

    // Signed now, so it is not asked again, and the name is on the card.
    await page.locator('#again').click();
    await expect.poll(async () => (await shared(page)).length, SLOW).toBe(2);
    await expect(page.locator('#signing')).toBeHidden();
    await page.evaluate(() => dbg.pick('card'));
    await expect(page.locator('#from')).toHaveValue(name);
  });

test('a card can still go without a name, or not go at all', async ({ page }) => {
  await finished(page, 'en');
  await ask(page);
  await page.locator('#signature').fill('Mai');
  await page.keyboard.press('Escape');
  await expect(page.locator('#signing')).toBeHidden();
  expect(await shared(page), 'put away, and nothing sent').toEqual([]);

  await ask(page);
  await expect(page.locator('#signature')).toHaveValue('');
  await page.locator('#unsigned').click();
  await stamped(page);
  const town = await page.evaluate(() => dbg.town.name),
    [sent] = await shared(page);
  expect(sent.text).toBe(`Somebody built you a town: ${town}`);
  expect(decode(new URL(sent.url).hash).card.from).toBe('');
});
