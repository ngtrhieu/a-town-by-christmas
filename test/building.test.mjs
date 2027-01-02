// Building, starting over, and the end of it: src/shared/building.ts, src/shared/towns.ts, src/shared/show.ts and src/shared/loop.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open, play, fire, page, shelf } from '../tools/fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { dream, LATEST, Town } from '../src/shared/town.ts';
import { HINTS } from '../src/editions/christmas/hints.ts';
import * as song from '../src/shared/song.ts';

const { $ } = open(),
  { game, world, view, gfx } = await play();
const { build, choose, aim, anything, tip, cursor, TWICE, setUpBuilding } = await import('../src/shared/building.ts'),
  { start, resume, keep, begin, setUpTowns } = await import('../src/shared/towns.ts'),
  { finish, conduct, marvel, setUpShow } = await import('../src/shared/show.ts'),
  { step, mark, note, coarser, resize, setUpLoop } = await import('../src/shared/loop.ts'),
  { read, recall, forget } = await import('../src/shared/keep.ts'),
  { finished } = await import('../src/shared/learned.ts'),
  building = await import('../src/shared/building.ts');
setUpLoop();
setUpBuilding();
setUpTowns();
setUpShow();
for (const t of ['camera', 'build', 'postcard']) finished(t); // no lessons here

const whole = dream(4242, LATEST).taps,
  stand = (n) => {
    Object.assign(game, { town: new Town(4242, whole.slice(0, n), LATEST), state: 'play', gift: null, sent: null });
    Object.assign(game, { held: null, told: '', cheered: {}, show: null, moment: null, film: [] });
    world.show(game.town, { pop: false });
    step(0.01); // the first lines float up from where a plot is on the screen
  };
test.beforeEach((t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  forget();
  stand(0);
  game.mat = 0;
});

test('a build goes into the town, onto the screen, and into what is kept', () => {
  const plot = game.town.land.kind.indexOf('flat');
  build(plot, 0);
  assert.deepEqual(game.town.taps, [[plot, 0]]);
  assert.equal($('togo').textContent, '47 builds left');
  assert.equal($('cheer').children.length, 1);
  assert.deepEqual(read(shelf.get('atbc.town')).town.taps, [[plot, 0]]);
  $('undo').click();
  assert.equal(game.town.taps.length, 0);
  assert.equal($('togo').textContent, '48 builds left');
});

test('what will not go there is explained, and costs nothing', () => {
  // an edition with a mountain in it: no digging
  for (let seed = 0; !game.town.land.kind.includes('peak'); seed++) game.town = new Town(seed, [], LATEST);
  world.show(game.town, { pop: false });
  build(game.town.land.kind.indexOf('peak'), 4);
  assert.equal(game.town.taps.length, 0);
  assert.match($('hint').textContent, /^No digging/);
});

test('nothing is built outside the days there are', () => {
  for (const state of ['title', 'shaken', 'moment', 'finale', 'replay']) {
    game.state = state;
    build(game.town.land.kind.indexOf('flat'), 0);
  }
  assert.equal(game.town.taps.length, 0);
});

test('the same material twice empties the hand', () => {
  choose(3);
  assert.equal(game.mat, 3);
  const [, , , light] = document.querySelectorAll('#tray [data-m]');
  assert.equal(light.getAttribute('aria-checked'), 'true');
  light.click();
  assert.equal(game.mat, -1);
  assert.equal(light.getAttribute('aria-checked'), 'false');
  assert.equal($('hint').textContent, 'Nothing in your hand. Touch anything.');
});

test('the plot under the finger is the one that is pointed at', () => {
  assert.equal(cursor, -1);
  aim(7);
  assert.equal(building.cursor, 7);
  assert.equal(world.hover, 7);
  aim(-1);
});

test('the first build says that a day has two, and its own hint waits for the second', () => {
  assert.equal(tip(), HINTS[0]);
  stand(1);
  assert.equal(tip(), TWICE);
  stand(2);
  game.told = 'hint';
  assert.equal(tip(), HINTS[1]);
  game.told = 'coach';
  assert.equal(tip(), '');
});

test('anything at all builds a whole town, and then the bells ring', () => {
  $('told').textContent = '';
  for (let n = 47; n >= 0; n--) {
    anything();
    assert.equal($('togo').textContent, n > 1 ? `${n} builds left` : n ? 'Last build' : '');
    assert.equal($('togo').classList.contains('last'), n === 1);
    assert.equal($('cheer').children.length, 1);
    if (n === 1) assert.equal($('cheer').textContent, 'Last build, make it count.');
    assert.equal($('told').textContent, n > 1 ? '' : 'Last build, make it count.'); // read out to whoever cannot see it
  }
  assert.equal($('cheer').textContent, 'Merry Christmas!');
  assert.ok(game.town.done);
  assert.equal(game.state, 'moment');
  anything();
  assert.equal(game.town.taps.length, 48);
});

test('the turn under the fireworks ends at the last screen, with a card that the dice have written', (t) => {
  stand(47);
  build(whole[47][0], whole[47][1]);
  assert.equal(game.state, 'moment');
  t.mock.timers.tick(1500);
  assert.ok(game.moment && game.show);
  marvel(3);
  assert.equal(game.state, 'moment');
  marvel(3);
  assert.equal(game.moment, null);
  assert.equal(game.state, 'finale');
  assert.equal($('bye').textContent, `Merry Christmas from ${game.town.name}`);
  assert.equal($('tocard').hidden, false);
  assert.ok(game.message.msg && game.message.way);
});

test('a new town leaves nothing behind of the one before', (t) => {
  stand(48);
  finish();
  game.posted = 'Posted! The link is copied.';
  start(99);
  assert.equal(game.state, 'shaken');
  assert.deepEqual([game.town.seed, game.town.taps.length, game.posted, game.dealt], [99, 0, '', null]);
  assert.deepEqual(game.message, { to: '', from: '', msg: '', pic: 0 });
  assert.equal($('tocard').hidden, true);
  t.mock.timers.tick(850);
  assert.equal(game.state, 'play');
  assert.equal($('hint').textContent, 'Tap the snow to build.');
});

test('your own town comes back with its card', () => {
  stand(10);
  game.message = { to: 'Mai', from: 'Hieu', msg: 'Hello!', way: 'the kitchen', pic: 2 };
  game.dealt = { name: game.town.name, msg: '', way: '' };
  keep();
  const { taps } = game.town;
  start(5);
  game.town = new Town(4242, taps, LATEST);
  game.message = { to: 'Mai', from: 'Hieu', msg: 'Hello!', way: 'the kitchen', pic: 2 };
  game.dealt = { name: game.town.name, msg: '', way: '' };
  keep();
  stand(0);
  begin();
  assert.deepEqual(game.town.taps, taps);
  assert.equal(game.state, 'play');
  assert.deepEqual([game.message.to, game.message.msg, game.message.pic], ['Mai', 'Hello!', 2]);
  assert.equal($('snack').textContent, `Welcome back! ${game.town.name} is just as you left it.`);
});

test('a town left on Christmas Eve is finished when it comes back', () => {
  resume({ town: new Town(4242, whole, LATEST), card: { to: '', from: '', msg: '', pic: 0 }, written: false });
  assert.equal(game.state, 'finale');
});

test('starting over asks once, and only when there is something to lose', () => {
  $('anew').click();
  assert.equal($('restart').open, false);
  assert.equal(game.state, 'shaken');
  stand(3);
  keep();
  $('anew').click();
  assert.ok($('restart').open);
  $('stay').click();
  assert.equal($('restart').open, false);
  assert.equal(game.town.taps.length, 3);
  $('anew').click();
  $('leave').click();
  assert.equal(game.town.taps.length, 0);
});

test('a town that came by post goes up with the music, and may be skipped to the end', (t) => {
  const sent = new Town(4242, whole, LATEST);
  game.sent = game.town = sent;
  game.gift = { seed: 4242, taps: whole, edition: LATEST, called: sent.called, own: '', card: {} };
  $('watch').click();
  assert.equal(game.state, 'replay');
  assert.equal(game.town.taps.length, 0);
  t.mock.timers.tick(850);
  game.show.at = song.clock() - song.BAR * 1.2; // a day and a bit ago: two builds, and the morning after
  conduct();
  assert.deepEqual(game.town.taps, whole.slice(0, 3));
  $('skip').click();
  assert.deepEqual(game.town.taps, whole);
  assert.equal(game.state, 'finale');
  assert.equal($('again').textContent, 'Watch it go up again');
});

test('the globe turns by itself on the last screen, and settles where it is told to', () => {
  game.state = 'finale';
  Object.assign(view, { spin: 1, zoom: 1, want: 2 });
  const { yaw } = view;
  for (let i = 0; i < 100; i++) step(1 / 30);
  assert.ok(view.yaw > yaw && view.spin < 0.01);
  assert.ok(Math.abs(view.zoom - 2) < 0.01);
  assert.ok(game.cam);
  view.want = 1;
});

test('a page that is taken away leaves a mark, and one that is left does not', () => {
  const marks = new Map();
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (k) => marks.get(k) ?? null,
      setItem: (k, v) => marks.set(k, v),
      removeItem: (k) => marks.delete(k),
    },
  });
  stand(2);
  keep();
  game.message.to = 'Mai';
  game.dealt = { name: game.town.name, msg: '', way: '' };
  note();
  assert.equal(mark(), true);
  assert.equal(recall().card.to, 'Mai');
  fire(page, 'pagehide');
  assert.equal(mark(), false);
});

test('a slow machine draws fewer pixels, and a new size is drawn at once', () => {
  resize();
  const { width } = $('globe');
  coarser(0.5);
  assert.equal($('globe').width, width / 2);
  coarser(2);
  const { drawn } = gfx;
  innerWidth = 500;
  fire(page, 'resize');
  assert.equal($('globe').width, 500);
  assert.equal(gfx.drawn, drawn + 1);
});
