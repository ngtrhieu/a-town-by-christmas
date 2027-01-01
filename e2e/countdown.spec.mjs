// How many builds are left: on the tray at any moment, and floating up from every build.
import { test, expect } from '@playwright/test';
import { CHEERS } from '../src/words.ts';

const TWICE = 'Every day you get two builds, morning and evening. Christmas Eve is the last.';
const SLOW = { timeout: 60_000 }; // a CI machine may take seconds over a frame, and longer over a stamp
const fresh = async (page, lang = 'en') => {
  await page.goto(`/?lang=${lang}`);
  await page.waitForFunction(() => globalThis.dbg?.town, null, SLOW);
  await expect(page.locator('#togo')).toBeHidden();
  await page.evaluate(() => {
    dbg.gfx.draw = () => {}; // nothing here looks at the globe, and in software it takes nearly all the time there is
    // everything that floats up and everything that is read out, noted the moment it is there: a line may be gone again before a slow machine is asked about it
    globalThis.floated = [];
    globalThis.told = [];
    new MutationObserver((list) => {
      for (const m of list) {
        for (const n of m.removedNodes)
          floated.find((f) => f.n === n).stayed = performance.now() - floated.find((f) => f.n === n).at;
        for (const n of m.addedNodes) {
          const { left, top, width, height } = n.getBoundingClientRect();
          floated.push({
            n,
            at: performance.now(),
            text: n.textContent,
            x: left + width / 2,
            top,
            bottom: top + height,
            seen: n.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
          });
        }
      }
    }).observe(document.getElementById('cheer'), { childList: true });
    new MutationObserver((list) => {
      for (const n of list.flatMap((m) => [...m.addedNodes])) told.push(n.textContent);
    }).observe(document.getElementById('told'), { childList: true });
    dbg.start(4242);
  });
  await expect(page.locator('body')).toHaveAttribute('data-state', 'play', SLOW);
};
const floated = (page) => page.evaluate(() => globalThis.floated.map(({ n, ...rest }) => rest)),
  texts = async (page) => (await floated(page)).map((f) => f.text);

test('the builds that are left are counted down, and the last one cannot be missed', async ({ page }) => {
  await fresh(page);
  const togo = page.locator('#togo');
  await expect(togo).toHaveText('48 builds left', SLOW);
  await expect(togo).toBeVisible(SLOW);

  // The first tap, with a mouse: the count rises from where it landed.
  await page.waitForTimeout(1500);
  await page.locator('#coach button').click();
  await page.keyboard.press('2');
  const [x, y] = await page.evaluate(() => {
    const { land } = dbg.town;
    for (let y = 290; y < 380; y += 10)
      for (let x = 220; x < 420; x += 10) {
        const c = dbg.plotAt({ clientX: x, clientY: y });
        if (c >= 0 && land.kind[c] === 'flat') return [x, y];
      }
  });
  await page.mouse.click(x, y);
  await expect(togo).toHaveText('47 builds left', SLOW);
  const [first] = await floated(page);
  expect(first).toMatchObject({ text: '47 left', seen: true });
  expect(Math.abs(first.x - x)).toBeLessThan(3);
  expect(first.bottom).toBeLessThan(y);
  expect(y - first.top).toBeLessThan(90);
  await expect(page.locator('#hint')).toHaveText(TWICE); // no lesson is running, so the hint says it

  await page.locator('#undo').click();
  await expect(togo).toHaveText('48 builds left', SLOW);
  expect(await texts(page)).toEqual(['47 left']);

  // R, down and up at once: held for longer, as on a slow machine, it goes on building by itself.
  // Many in one go, without a frame drawn between them, which a slow machine takes minutes over.
  const build = (times) =>
      page.evaluate(async (times) => {
        const $ = (id) => document.getElementById(id),
          all = [];
        for (let i = 0; i < times; i++) {
          for (const how of ['keydown', 'keyup'])
            document.body.dispatchEvent(new KeyboardEvent(how, { code: 'KeyR', key: 'r', bubbles: true }));
          all.push({
            togo: $('togo').textContent,
            red: $('togo').classList.contains('last'),
            lines: $('cheer').children.length,
            hint: $('hint').textContent,
            state: document.body.dataset.state,
          });
          await new Promise((r) => queueMicrotask(r)); // the notes are taken here
        }
        return all;
      }, times),
    anything = async () => (await build(1))[0];
  expect((await anything()).hint, 'said once in every town').not.toBe(TWICE);
  expect((await anything()).hint).toContain('Five things to build with');
  (await build(45)).forEach((now, i) => {
    const n = 45 - i;
    expect(now).toMatchObject({
      togo: n > 1 ? `${n} builds left` : 'Last build',
      red: n === 1,
      lines: 1,
      state: 'play',
    });
  });
  const last = (await floated(page)).at(-1);
  expect(last).toMatchObject({ text: 'Last build, make it count.', seen: true });
  expect(last.top, 'not behind the new stamps').toBeGreaterThan(
    await page.evaluate(() => document.getElementById('toast').getBoundingClientRect().top + 230),
  );
  expect(await anything()).toMatchObject({ togo: '', red: false, lines: 1, state: 'moment' });
  await expect(togo).toBeHidden(SLOW);

  const all = await texts(page); // which lines, and that none comes twice: test/cheer.test.mjs
  expect(all).toHaveLength(49);
  expect(all.at(-1)).toBe('Merry Christmas!');
  expect(await page.evaluate(() => told), 'read out once').toEqual(['Last build, make it count.']);
  await expect(page.locator('#cheer p')).toHaveCount(0, SLOW);
  expect((await floated(page)).at(-1).stayed, 'long enough to read').toBeGreaterThan(4000);
});

for (const [lang, pool] of Object.entries(CHEERS))
  test(`every line fits across a small phone (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await fresh(page, { en: 'en', zh: 'zh', vi: 'vn' }[lang]);
    await page.evaluate(() => document.fonts.ready);
    const wrong = await page.evaluate(
      (pool) =>
        pool
          .map((s) => s.replace('{n}', '48'))
          .filter((s) => {
            dbg.float(s, [350, 400], 1000);
            const p = document.querySelector('#cheer p'),
              r = p.getBoundingClientRect(),
              { lineHeight, fontSize } = getComputedStyle(p);
            return r.left < 0 || r.right > 360 || r.height > parseFloat(lineHeight) * 1.5 || parseFloat(fontSize) < 18;
          }),
      pool,
    );
    expect(wrong).toEqual([]);
  });
