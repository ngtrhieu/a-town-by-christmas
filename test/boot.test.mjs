// A page plays one edition, and fetches the files of no other: boot.ts picks it before anything else is there, and going over to another one opens the page again.
// Each test file has a process of its own, so nothing at the top may import a file of the village, or make a village: these visits are the first to ask for one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { visit, begin, key, knowing, putDown } from '../tools/visit.mjs';
import { fire, page, shelf } from '../tools/fake-page.mjs';
import { encode } from '../src/shared/link.ts';
import { dream, LATEST } from '../src/shared/town.ts';
import { about } from '../src/editions/village/about.ts';

const VILLAGE = about.latest,
  CARD = { to: 'Lan', from: 'Mai', msg: 'Hello!' },
  SENT = encode(dream(7, LATEST), CARD);
const asked = { christmas: new Set(), village: new Set() };
let down = false; // no connection
registerHooks({
  resolve(name, context, next) {
    const found = next(name, context),
      [, id, file] = /\/src\/editions\/(\w+)\/(\w+\.ts)/.exec(found.url) ?? [];
    if (id && context.parentURL?.includes('/src/') && file !== 'about.ts') asked[id].add(file);
    if (down && name.includes('editions/village/main')) throw new Error(`no connection: ${name}`);
    return found;
  },
});
const preview = () => void (document.documentElement.dataset.testing = ''),
  trying = () => {
    preview();
    shelf.set('atbc.village', 'on');
  };
const forgetAsked = () => Object.values(asked).forEach((files) => files.clear());
const press = (v) => (v.$('begin').click(), history.url);
const goTo = (hash) => {
  location.hash = hash;
  location.reloads = 0;
  fire(page, 'hashchange');
  return location.reloads;
};
test.beforeEach(() => {
  shelf.clear();
  forgetAsked();
  down = false;
  knowing('camera', 'build', 'postcard', 'build.village', 'postcard.village');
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

  v = await visit(t, { hash: SENT });
  assert.equal(v.game.gift.edition, LATEST);
  await v.wait(2000);
  await putDown(v);
  await begin(v);
  assert.equal(v.game.town.edition, LATEST);
  assert.equal(location.reloads, 0);

  v = await visit(t, { before: preview }); // a Vercel preview, with the switch off
  assert.equal(v.game.town.edition, LATEST);
  assert.deepEqual([...asked.village], []);
});

test('with the switch on, a town of Christmas comes without the village, and both halves of the binder are there', async (t) => {
  shelf.set('atbc.album', JSON.stringify({ igloo: 'data:ice' }));
  shelf.set('atbc.album.village', JSON.stringify({ vmidnight: 'data:tet', nobody: 'data:?' }));
  const v = await visit(t, { hash: SENT, before: trying });
  assert.equal(v.game.town.edition, LATEST);
  await v.wait(2000);
  await putDown(v);

  const own = await visit(t, { hash: '#christmas', before: trying });
  await begin(own);
  const { album, binder } = await own.part('collection');
  (await own.part('hold')).pick('binder');
  assert.ok(album.igloo && album.vmidnight);
  assert.ok(!album.nobody);
  const [ours, theirs] = own.$('sections').children;
  assert.match(ours.textContent, /^Christmas \d+\/54$/);
  assert.equal(theirs.textContent, 'Tết 1/63');
  assert.ok(binder.list.every((w) => w.name && w.hint));
  theirs.click();
  assert.equal(binder.title, 'Stamps');
  assert.equal(binder.list.length, 63);
  assert.deepEqual(
    binder.list.filter((w) => w.pic).map((w) => [w.name, w.pic, w.hint]),
    [['Midnight', 'data:tet', '']],
  );
  assert.deepEqual([...asked.village], []);
});

test('the switch in another tab does not bring a village to a page that has none', async (t) => {
  const v = await visit(t, { before: preview });
  shelf.set('atbc.village', 'on');
  await begin(v);
  assert.equal(v.game.town.edition, LATEST);
  assert.deepEqual([...asked.village], []);
});

test('when an edition does not get here the page says so, and offers to try again, in every language', async (t) => {
  for (const [lang, said, button, back] of [
    ['en', /^This one did not get here\. It needs a connection/, 'Try again', 'Back to your town'],
    ['zh', /^没能送到。第一次打开需要联网/, '再试一次', '回到自己的小镇'],
    ['vn', /^Món quà này chưa tới được\. Lần đầu mở cần có mạng/, 'Thử lại', 'Về thị trấn của bạn'],
  ]) {
    shelf.delete('atbc.town');
    const open = () => visit(t, { lang, before: () => (trying(), (down = true)) });
    await assert.rejects(open(), /no connection/);
    const late = () => document.getElementById('late').children;
    assert.match(late()[0].textContent, said);
    assert.ok(document.getElementById('title').classList.contains('late'));
    let [again, other] = late()[1].children;
    assert.equal(again.textContent, button);
    assert.equal(other, undefined);
    again.click();
    assert.equal(location.reloads, 1);

    shelf.set('atbc.town', '{}'); // a town of Christmas, which may well be here
    await assert.rejects(open(), /no connection/);
    [again, other] = late()[1].children;
    assert.equal(other.textContent, back);
    other.click();
    assert.equal(location.reloads, 1);
    assert.equal(history.url, `/town/?lang=${lang}#christmas`);
  }
});

test('on a slow line the page says that it waits, offers to try again after a while, and opens all the same', async (t) => {
  const v = await visit(t),
    { wait } = await v.part('late'),
    entry = document.createElement('script');
  wait(entry);
  const late = v.$('late');
  assert.equal(late.children[0].textContent, 'One moment, it is on its way.');
  assert.equal(late.children[1].children.length, 0, 'no button that does nothing');
  await v.wait(10000);
  assert.equal(late.children[1].children[0].textContent, 'Try again');
  fire(entry, 'load');
  assert.equal(document.querySelector('#late'), null);
  assert.ok(!v.$('title').classList.contains('late'));
  entry.dataset.here = '';
  wait(entry);
  assert.equal(document.querySelector('#late'), null, 'it was here already');

  // the bad news may come first
  const { missing } = await v.part('late');
  missing();
  wait(document.createElement('script'));
  assert.match(v.$('late').children[0].textContent, /^This one did not get here/);
});

test('a village opens without Christmas, and says what a village says from the beginning', async (t) => {
  const v = await visit(t, { before: trying });
  assert.ok(asked.village.has('index.ts') && asked.village.has('villagewords.ts'));
  assert.deepEqual([...asked.christmas], []);
  assert.equal(document.querySelector('#late'), null);
  assert.equal(v.game.town.edition, VILLAGE);
  assert.match(v.$('lede').textContent, /^Somebody finished this village/);
  await begin(v);
  key('KeyR');
  assert.equal(v.game.town.taps.length, 1);
});

test('a link of another edition opens the page again, and so does the way back to your own town', async (t) => {
  const TET = encode(dream(7, VILLAGE), CARD); // the village is here by now
  let v = await visit(t, { hash: SENT, before: trying });
  assert.equal(goTo(TET), 1);
  assert.equal(goTo('#village'), 1);
  assert.equal(goTo(''), 1);
  v = await visit(t, { hash: TET, before: trying });
  assert.equal(v.game.gift.edition, VILLAGE);
  assert.equal(goTo(SENT), 1);

  // nothing of your own yet: a new one is a village
  v = await visit(t, { hash: SENT, before: trying });
  assert.equal(v.$('begin').textContent, 'Build another town');
  assert.equal(press(v), '/town/?lang=en');
  assert.equal(location.reloads, 1);
  assert.equal(v.game.town.edition, LATEST, 'nothing is swapped in place');

  // a town of Christmas that was begun before
  v = await visit(t, { hash: '#christmas', before: trying });
  assert.ok(!v.game.lost && !v.game.gift);
  await begin(v);
  key('KeyR');
  const mine = shelf.get('atbc.town');
  assert.equal(history.url, '/town/?lang=en#christmas', 'it is still there after a reload');
  assert.equal(goTo('#b=broken'), 0, 'not worth a town somebody is building');
  assert.equal(history.url, '/town/?lang=en#christmas');
  assert.equal(goTo(TET), 1);

  v = await visit(t, { hash: TET, before: trying });
  assert.equal(v.$('begin').textContent, 'Back to your village');
  assert.equal(press(v), '/town/?lang=en#christmas');
  assert.equal(location.reloads, 1);
  v = await visit(t, { hash: '#christmas', before: trying });
  assert.equal(v.game.town.taps.length, 1);
  assert.equal(shelf.get('atbc.town'), mine);

  // starting over stays with Christmas, and a village begun beside it is not touched
  shelf.set('atbc.town.village', JSON.stringify({ link: TET, builds: 48, written: false }));
  (await v.part('towns')).start();
  await v.wait(850);
  assert.equal(v.game.town.edition, LATEST);
  assert.ok(shelf.has('atbc.town.village'));

  // with a town of each, the newest edition is the one to go back to
  shelf.set('atbc.town', mine);
  v = await visit(t, { hash: TET, before: trying });
  await v.wait(2000);
  await putDown(v);
  v.$('begin').click();
  assert.equal(location.reloads, 0, 'it is on this page');
  assert.equal(v.game.gift, null);
  assert.equal(v.game.town.edition, VILLAGE);
});

test('without the switch the name of an edition after the address opens nothing new', async (t) => {
  let v = await visit(t, { hash: '#village' });
  assert.equal(v.game.town.edition, LATEST);
  assert.ok(v.game.lost);
  v = await visit(t, { hash: '#christmas' });
  assert.equal(v.game.town.edition, LATEST);
  assert.ok(!v.game.lost);
  await begin(v);
  assert.equal(history.url, '/town/?lang=en');
});
