// One visit after another, as src/main.ts opens them: a link that arrives, one that did not come through, your own town that comes back,
// and what happens where something is blocked or missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { visit, knowing, key, begin, finished, putDown } from '../tools/visit.mjs';
import { fire, page, shelf } from '../tools/fake-page.mjs';
import { DROPPED } from '../tools/dropped.mjs';
import { encode } from '../src/link.ts';
import { dream, LATEST, Town } from '../src/town.ts';

const CARD = { to: 'Mum', from: 'Sam', msg: 'Hello' },
  THEIRS = encode(dream(7, LATEST), CARD),
  HALF = encode(new Town(7, dream(7, LATEST).taps.slice(0, 20), LATEST), CARD);
const shown = ({ seed, edition, name, taps }) => ({ seed, edition, name, taps });

test.beforeEach(() => {
  shelf.clear();
  knowing('camera', 'build', 'postcard');
});

test('a first visit opens on somebody else’s town, and building starts on bare snow', async (t) => {
  const v = await visit(t);
  assert.equal(v.game.state, 'title');
  assert.ok(v.game.town.done);
  await begin(v);
  assert.equal(v.game.town.taps.length, 0);
  assert.equal(v.$('togo').textContent, '48 builds left');
});

test('a link opens the town that was sent, its card comes up by itself, and building begins from there', async (t) => {
  let v = await visit(t, { hash: THEIRS });
  assert.ok(document.body.classList.contains('gift'));
  assert.deepEqual(shown(v.game.town), shown(dream(7, LATEST)));
  assert.equal(v.$('lede').textContent, 'Sam built this town for Mum.');
  assert.equal(v.$('begin').textContent, 'Build another town');
  await v.wait(300);
  assert.equal(v.game.held, 'card');
  await putDown(v);
  await begin(v);
  assert.equal(v.game.town.taps.length, 0);
  assert.equal(document.body.classList.contains('gift'), false);
  assert.doesNotMatch(history.url, /#/);

  v = await visit(t, { hash: encode(dream(7, LATEST), { ...CARD, to: '' }) });
  assert.match(v.$('lede').textContent, /^Sam built this town, and sent it to you/);
});

test('a link that cannot be read, or holds half a town, says so in every language, and offers only a new one', async (t) => {
  for (const [lang, hash, words, build] of [
    ['en', THEIRS.slice(0, 40), 'did not come through', 'Build your own town'],
    ['zh', HALF, '没能寄到', '建一座自己的小镇'],
    ['vn', DROPPED[1], 'không tới nơi', 'Xây thị trấn của riêng bạn'],
  ]) {
    const v = await visit(t, { hash, lang });
    assert.ok(document.body.classList.contains('lost'), lang);
    assert.match(v.$('lede').textContent, new RegExp(words));
    assert.equal(v.$('begin').textContent, build);
    assert.ok(v.$('watch').hidden && v.$('motion').hidden);
    assert.equal(v.game.town.taps.length, 0, 'no other town in its place');
    await begin(v);
    assert.doesNotMatch(history.url, /#/);
  }
});

test('a link opened over the town on the stand', async (t) => {
  const v = await visit(t),
    over = (hash) => {
      location.hash = hash;
      fire(page, 'hashchange');
      return location.reloads;
    };
  await begin(v);
  key('KeyR');
  const { town } = v.game;
  assert.equal(over('#y=abc'), 0); // a broken one is not worth a town somebody is building
  assert.equal(v.$('snack').textContent, 'That town did not come through.');
  assert.equal(v.game.town, town);
  assert.doesNotMatch(history.url, /#/);
  assert.equal(over(THEIRS), 1);

  await visit(t, { hash: THEIRS });
  assert.equal(over(''), 1); // back again, with the browser's own button
  await visit(t, { hash: THEIRS });
  assert.equal(over('#y=abc'), 1);
});

test('a reload keeps every build, Undo and the name, and a new town leaves nothing of it', async (t) => {
  let v = await visit(t);
  await begin(v);
  for (let i = 0; i < 7; i++) key('KeyR');
  let was = shown(v.game.town);
  assert.equal(was.taps.length, 7);

  v = await visit(t);
  assert.equal(v.game.state, 'play');
  assert.deepEqual(shown(v.game.town), was);
  assert.equal(v.$('snack').textContent, `Welcome back! ${was.name} is just as you left it.`);
  assert.equal(v.$('togo').textContent, '41 builds left');
  assert.equal(v.$('date').textContent, 'December 4, evening');

  v.$('undo').click();
  v.$('rename').click();
  v.$('called').value = 'Phố của Mẹ';
  v.$('called').oninput();
  fire(v.$('naming').firstElementChild, 'submit');
  was = { ...was, name: 'Phố của Mẹ', taps: was.taps.slice(0, -1) };
  v = await visit(t);
  assert.deepEqual(shown(v.game.town), was);

  v.$('anew').click();
  key('KeyR'); // nothing is built behind the question
  assert.deepEqual(shown(v.game.town), was);
  await begin(v, 'leave');
  assert.equal(v.game.town.taps.length, 0);
  v = await visit(t);
  assert.equal(v.game.state, 'title');
});

test('a town that somebody sent leaves your own as it was', async (t) => {
  let v = await visit(t);
  await begin(v);
  for (let i = 0; i < 5; i++) key('KeyR');
  const mine = shown(v.game.town);
  for (const hash of [THEIRS, '#y=abc']) {
    v = await visit(t, { hash });
    assert.notDeepEqual(shown(v.game.town), mine);
    assert.equal(v.$('begin').textContent, 'Back to your town');
    await v.wait(2000); // the next time it would be saved
    await begin(v);
    assert.deepEqual(shown(v.game.town), mine);
    assert.equal(v.$('togo').textContent, '43 builds left');
  }
  key('KeyR');
  v = await visit(t);
  assert.equal(v.game.town.taps.length, 6);
});

test('a finished town comes back with its card, and what is written next is kept too', async (t) => {
  const card = { to: 'Mẹ', from: 'Hiền', msg: 'Giáng sinh an lành!', pic: 1, way: 'nhà mình' };
  finished(card);
  let v = await visit(t);
  assert.equal(v.game.state, 'finale');
  assert.deepEqual(v.game.town.taps, dream(4242, LATEST).taps);
  assert.deepEqual(v.game.message, card);
  (await v.part('hold')).pick('card');
  assert.equal(v.$('msg').value, card.msg);
  v.$('msg').value = ''; // rubbed out: the dice must not fill it in again
  fire(v.$('msg'), 'input');
  await v.wait(2000);
  v = await visit(t);
  assert.deepEqual(v.game.message, { ...card, msg: '' });
});

test('the card is printed before the first frame, and the globe keeps its shape', async (t) => {
  finished(CARD);
  const v = await visit(t, { width: 360, height: 740 });
  assert.equal(v.game.state, 'finale');
  const { width, height } = v.$('globe');
  assert.ok(Math.abs(width / height - 360 / 740) < 0.01, `${width} x ${height}`);
  assert.ok(Object.keys(v.game.fronts).length);
});

test('a saved town that is damaged or too old is cleared, and nobody is told', async (t) => {
  for (const kept of ['{"link":"#y=abc"', JSON.stringify({ link: DROPPED[1], builds: 48, written: true })]) {
    shelf.set('atbc.town', kept);
    const v = await visit(t);
    assert.equal(v.game.state, 'title');
    assert.equal(document.body.classList.contains('lost'), false);
    assert.equal(shelf.has('atbc.town'), false);
  }
});

test('with storage blocked the game plays as it always did', async (t) => {
  const before = () => {
    for (const k of ['localStorage', 'sessionStorage'])
      Object.defineProperty(globalThis, k, {
        configurable: true,
        get() {
          throw new Error('blocked');
        },
      });
  };
  t.after(() => delete globalThis.sessionStorage);
  let v = await visit(t, { before });
  await begin(v);
  const build = async () => (await v.part('building')).anything();
  for (let i = 0; i < 3; i++) await build();
  assert.equal(v.$('togo').textContent, '45 builds left');
  v.$('anew').click();
  await begin(v, 'leave');
  await build();
  assert.equal(v.$('togo').textContent, '47 builds left');
  await v.wait(2000);
  v = await visit(t, { before });
  assert.equal(v.game.state, 'title');
});

test('without WebGL2 the page says so in every language, and offers nothing', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const [lang, words] of [
    ['en', /needs WebGL2/],
    ['zh', /需要 WebGL2/],
    ['vn', /không hỗ trợ WebGL2/],
  ]) {
    await assert.rejects(
      visit(t, { lang, before: () => (document.getElementById('globe').getContext = () => null) }),
      /no WebGL2/,
    );
    assert.match(document.getElementById('lede').textContent, words);
    for (const id of ['how', 'begin', 'coach']) assert.ok(document.getElementById(id).hidden, id);
  }
});

test('the panel for testing clears the tutorials, and your town only when asked to', async (t) => {
  knowing('camera', 'build');
  const v = await visit(t);
  await begin(v);
  key('KeyR');
  await v.part('preview');
  const [tutorials, both] = v.$('preview').querySelectorAll('button');
  v.$('preview').ontoggle();
  assert.equal(v.$('preview').querySelector('p').textContent, '✓ camera  ✓ build  ✗ postcard');
  tutorials.click();
  assert.equal(shelf.has('atbc.learned'), false);
  assert.ok(shelf.has('atbc.town'));
  both.click();
  assert.equal(shelf.has('atbc.town'), false);
  assert.equal(location.reloads, 2);
});
