// The village's files come only when a village is going to be shown (src/shared/guest.ts). Each test file has a process of its own, so the first visits here
// begin with none of them: the order of these tests matters. Nothing at the top may import a village file, or make a village.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { visit, begin, key, knowing, putDown } from '../tools/visit.mjs';
import { shelf } from '../tools/fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { encode } from '../src/shared/link.ts';
import { dream, LATEST } from '../src/shared/town.ts';
import { about } from '../src/editions/village/about.ts';
import { invite } from '../src/shared/guest.ts';

const VILLAGE = about.rules;
const FILES = readdirSync('src/editions/village').filter((f) => f.startsWith('village')),
  CARD = { to: 'Lan', from: 'Mai', msg: 'Hello!' };
const asked = new Set();
let down = false; // no connection
registerHooks({
  resolve(name, context, next) {
    const file = /\/(village\w*\.ts)$/.exec(name)?.[1];
    if (file) asked.add(file);
    if (down && name.includes('editions/village/index')) throw new Error(`no connection: ${name}`);
    return next(name, context);
  },
});
const trying = () => {
  document.documentElement.dataset.testing = '';
  shelf.set('atbc.village', 'on');
};
test.beforeEach(() => {
  shelf.clear();
  asked.clear();
  down = false;
  knowing('camera', 'build', 'postcard', 'build.village', 'postcard.village');
});

test('nothing the page loads at once belongs to the village', () => {
  // what the tests load before they listen would be missed by the visits below
  const seen = new Set(['src/editions/christmas/main.ts']);
  for (const f of seen)
    for (const [, type, name] of readFileSync(f, 'utf8').matchAll(
      /^(?:import|export)\b( type\b)?[^;]*?'(\.[^']+\.ts)';/gm,
    ))
      if (!type) seen.add(join(dirname(f), name));
  assert.ok(seen.size > 30 && seen.has('src/shared/guest.ts') && seen.has('src/editions/christmas/districts.ts'));
  assert.deepEqual(
    [...seen].filter((f) => f.startsWith('src/editions/village/')),
    [],
  );
});

test('whoever plays Christmas never asks for a file of the village', async (t) => {
  let v = await visit(t); // the page as it is published
  await begin(v);
  for (let i = 0; i < 6; i++) key('KeyR');
  assert.ok(v.game.town.taps.length);
  (await v.part('hold')).pick('binder');
  assert.ok(v.$('sections').hidden);
  await putDown(v);

  v = await visit(t); // and back to the town that was begun
  assert.ok(v.game.town.taps.length);

  v = await visit(t, { hash: encode(dream(7, LATEST), CARD) });
  assert.equal(v.game.gift.edition, LATEST);
  await v.wait(2000);
  await putDown(v);
  await begin(v);
  assert.equal(v.game.town.edition, LATEST);

  v = await visit(t, { before: () => (document.documentElement.dataset.testing = '') }); // a Vercel preview, with the switch off
  assert.equal(v.game.town.edition, LATEST);
  assert.deepEqual([...asked], []);
});

test('the switch in another tab does not bring a village to a page that has none', async (t) => {
  const v = await visit(t, { before: () => (document.documentElement.dataset.testing = '') });
  shelf.set('atbc.village', 'on');
  await begin(v);
  assert.equal(v.game.town.edition, LATEST);
  assert.deepEqual([...asked], []);
});

test('when the village does not get here the page says so, and offers to try again, in every language', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const [lang, said, button] of [
    ['en', /^The village did not get here/, 'Try again'],
    ['zh', /^小村没能送到/, '再试一次'],
    ['vn', /^Ngôi làng chưa tới được/, 'Thử lại'],
  ]) {
    await assert.rejects(visit(t, { lang, before: () => (trying(), (down = true)) }), /no connection/);
    const [lede, begin] = ['lede', 'begin'].map((id) => document.getElementById(id));
    assert.match(lede.textContent, said);
    assert.equal(begin.textContent, button);
    assert.ok(!begin.hidden);
    begin.click();
    assert.equal(location.reloads, 1);
  }
});

test('on a slow line the page says what it waits for, offers to try again after a while, and opens all the same', async (t) => {
  const v = await visit(t),
    { attend } = await v.part('screen'),
    was = [v.$('lede').textContent, v.$('begin').textContent];
  let come;
  const all = attend(new Promise((done) => (come = done)));
  assert.equal(v.$('lede').textContent, 'The village is on its way.');
  assert.ok(v.$('begin').hidden, 'no button that does nothing');
  await v.wait(10000);
  assert.equal(v.$('begin').textContent, 'Try again');
  assert.ok(!v.$('begin').hidden);
  come();
  await all;
  assert.deepEqual([v.$('lede').textContent, v.$('begin').textContent], was);
  assert.equal(v.$('begin').className, 'quiet');
  assert.ok(!v.$('begin').hidden && !v.$('how').hidden);
});

test('with the switch on all of them come, for a village, for one that was sent, and for both halves of the binder', async (t) => {
  // stamps of both editions, collected before
  shelf.set('atbc.album', JSON.stringify({ igloo: 'data:ice' }));
  shelf.set('atbc.album.village', JSON.stringify({ vmidnight: 'data:tet' }));
  let v = await visit(t, { before: trying });
  assert.deepEqual([...asked].sort(), FILES);
  assert.equal(v.game.town.edition, VILLAGE);
  assert.match(v.$('lede').textContent, /^Somebody finished this village/);
  await begin(v);
  key('KeyR');
  assert.equal(v.game.town.taps.length, 1);

  await invite();
  v = await visit(t, { hash: encode(dream(7, VILLAGE), CARD), before: trying });
  assert.equal(v.game.gift.edition, VILLAGE);
  assert.equal(v.game.town.name, dream(7, VILLAGE).name);

  v = await visit(t, { hash: encode(dream(7, LATEST), CARD), before: trying });
  assert.equal(v.game.town.edition, LATEST);
  await v.wait(2000);
  await putDown(v);
  await begin(v);
  (await v.part('hold')).pick('binder');
  const { album } = await v.part('collection');
  assert.equal(album.igloo, 'data:ice');
  assert.ok(album.vmidnight, 'the stamps of the village are still known');
  assert.match(
    v
      .$('sections')
      .children.map((b) => b.textContent)
      .join(),
    /^Christmas \d+\/\d+,Tết [1-9]\d*\/55$/,
  );
});
