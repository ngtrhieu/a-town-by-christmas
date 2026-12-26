// How many builds are left: on the tray at any moment, and floating up from every build.
import { test, expect } from '@playwright/test';
import { CHEERS } from '../js/words.js';

const LINES = Object.values(CHEERS).flat(), TWICE = 'Every day you get two builds, morning and evening. Christmas Eve is the last.';
const fresh = async (page, lang = 'en') => {
  await page.goto(`/?lang=${lang}`); await page.waitForFunction(() => globalThis.dbg?.town, null, { timeout: 30_000 });
  await page.evaluate(() => { // everything that floats up, and everything that is read out, in order
    globalThis.floated = []; globalThis.told = [];
    for (const [id, all] of [['cheer', floated], ['told', told]]) new MutationObserver((list) => { for (const n of list.flatMap((m) => [...m.addedNodes])) all.push(n.textContent); }).observe(document.getElementById(id), { childList: true });
    dbg.start(4242);
  });
  await expect(page.locator('body')).toHaveAttribute('data-state', 'play', { timeout: 30_000 });
};
const floated = (page) => page.evaluate(() => globalThis.floated);

test('the builds that are left are counted down, and the last one cannot be missed', async ({ page }) => {
  await page.goto('/?lang=en'); await expect(page.locator('#togo')).toBeHidden();
  await fresh(page); const togo = page.locator('#togo'), line = page.locator('#cheer p');
  await expect(togo).toHaveText('48 builds left'); await expect(togo).toBeVisible();

  // The first tap, with a mouse: the count rises from where it landed.
  await page.waitForTimeout(1500); await page.locator('#coach button').click(); await page.keyboard.press('2');
  const [x, y] = await page.evaluate(() => { const { land } = dbg.town; for (let y = 290; y < 380; y += 10) for (let x = 220; x < 420; x += 10) { const c = dbg.plotAt({ clientX: x, clientY: y }); if (c >= 0 && land.kind[c] === 'flat') return [x, y]; } });
  await page.mouse.click(x, y);
  await expect(line).toHaveText('47 left'); await expect(line).toBeVisible(); await expect(togo).toHaveText('47 builds left');
  const box = await line.boundingBox(); expect(Math.abs(box.x + box.width / 2 - x)).toBeLessThan(3); expect(box.y + box.height).toBeLessThan(y); expect(y - box.y).toBeLessThan(90);
  await expect(page.locator('#hint')).toHaveText(TWICE); // no lesson is running, so the hint says it

  await page.locator('#undo').click(); await expect(togo).toHaveText('48 builds left'); expect(await floated(page)).toEqual(['47 left']);

  // A tap that builds nothing counts nothing.
  await page.evaluate(() => { const { town } = dbg, all = town.grid.map((_, c) => c), c = all.find((c) => town.why(c, 4)); if (c >= 0) dbg.build(c, 4); });
  expect(await floated(page)).toHaveLength(1); await expect(togo).toHaveText('48 builds left');

  // R, down and up at once: held for longer, as on a slow machine, it goes on building by itself.
  const anything = () => page.evaluate(() => { for (const how of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(how, { code: 'KeyR', key: 'r', bubbles: true })); return [document.getElementById('togo').textContent, document.querySelectorAll('#cheer p').length, document.getElementById('hint').textContent]; });
  expect((await anything())[2], 'said once in every town').not.toBe(TWICE); expect((await anything())[2]).toContain('Five things to build with');
  for (let n = 45; n > 0; n--) expect((await anything()).slice(0, 2)).toEqual([n > 1 ? `${n} builds left` : 'Last build', 1]);
  await expect(line).toHaveText('Last build, make it count.'); await expect(togo).toHaveClass('last');
  expect((await line.boundingBox()).y, 'not behind the new stamps').toBeGreaterThan((await page.locator('#toast').boundingBox()).y + 230);
  await anything(); await expect(line).toHaveText('Merry Christmas!'); await expect(togo).toBeHidden(); await expect(page.locator('body')).toHaveAttribute('data-state', 'moment');

  const all = await floated(page), merry = all.filter((s) => !/^\d+ left$/.test(s)).slice(0, -2); expect(all).toHaveLength(49);
  expect(merry.length).toBeGreaterThan(7); for (const s of merry) expect(LINES).toContain(s.replace(/\d+/, '{n}'));
  expect(await page.evaluate(() => told), 'read out once').toEqual(['Last build, make it count.']);
});

test('the first lessons say that a day has two builds', async ({ page }) => {
  await fresh(page); const says = page.locator('#coach p');
  await page.evaluate(() => { const { coach } = dbg; while (coach.steps[coach.i].name !== 'pick') coach.next(); });
  await page.keyboard.press('2'); await expect(says).toContainText('Now tap the snow', { timeout: 15_000 });
  await page.evaluate(() => dbg.build(dbg.town.land.kind.indexOf('flat')));
  await expect(says).toHaveText(TWICE, { timeout: 15_000 }); await expect(says).toHaveText('The rest is yours to find out. Have fun!', { timeout: 15_000 });
  await expect(page.locator('#coach')).toBeHidden({ timeout: 15_000 }); await expect(page.locator('#hint')).toContainText('Five things to build with');
});

for (const [lang, pool] of Object.entries(CHEERS)) test(`every line fits across a small phone (${lang})`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await fresh(page, { en: 'en', zh: 'zh', vi: 'vn' }[lang]);
  await page.evaluate(() => document.fonts.ready);
  const wrong = await page.evaluate((pool) => pool.map((s) => s.replace('{n}', '48')).filter((s) => {
    dbg.float(s, [350, 400], 1000); const p = document.querySelector('#cheer p'), r = p.getBoundingClientRect(), { lineHeight, fontSize } = getComputedStyle(p);
    return r.left < 0 || r.right > 360 || r.height > parseFloat(lineHeight) * 1.5 || parseFloat(fontSize) < 18;
  }), pool);
  expect(wrong).toEqual([]);
});
