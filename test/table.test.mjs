// What lies on the table, and the lessons about it: src/shared/hold.ts, src/shared/collection.ts, src/shared/pictures.ts, src/shared/lessons.ts and src/shared/ears.ts.
// And src/shared/game.ts, which all of them start from.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { promisify } from 'node:util';
import { open, play, fire, page, shelf } from '../tools/fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { LATEST, Town, dream } from '../src/shared/town.ts';

shelf.set('atbc.album', JSON.stringify({ igloo: 'data:old', nothing: 'data:unknown' }));
const { $ } = open(),
  { game, world, gfx, view } = await play();
const { pick, down, opened, setUpHold } = await import('../src/shared/hold.ts'),
  { album, dates, binder, found, receive, unpack, openBinder } = await import('../src/shared/collection.ts'),
  { portrait, print, develop, atNight, front } = await import('../src/shared/pictures.ts'),
  { coach, lessons, offerCard, cardLessons, setUpLessons } = await import('../src/shared/lessons.ts'),
  { volume, chatter, ears, setUpEars } = await import('../src/shared/ears.ts'),
  { whose, left, store } = await import('../src/shared/game.ts'),
  learned = await import('../src/shared/learned.ts'),
  { eye } = await import('../src/shared/camera.ts');
setUpHold();
setUpLessons();
setUpEars();

const whole = dream(4242, LATEST).taps;
test.beforeEach((t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  learned.forget();
  Object.assign(game, { town: new Town(4242, whole, LATEST), state: 'finale', gift: null, sent: null, held: null });
  Object.assign(game, { message: { to: '', from: '', msg: '', pic: 0 }, dealt: null, posted: '', taught: {}, mat: 0 });
  world.show(game.town, { pop: false });
  game.cam = eye();
  for (const k of ['card', 'binder']) world.table.props[k].held = false;
});
test.afterEach(() => coach.stop(false));

test('every part of the game can be loaded first', async () => {
  // they import each other in circles, which is fine for as long as none of them needs another one while it is being read
  const run = promisify(execFile),
    parts = readdirSync('src', { recursive: true }).filter(
      (f) => f.endsWith('.ts') && !/(^boot|\/main|^shared\/page|^shared\/preview)\.ts$/.test(f),
    );
  assert.ok(parts.length > 50);
  await Promise.all(
    parts.map((f) =>
      run(process.execPath, [
        '--input-type=module',
        '-e',
        `import { open } from './tools/fake-page.mjs'; open(); await import('./src/${f}');`,
      ]),
    ),
  );
});

test('whose town it is, and how many builds are left of it', () => {
  assert.equal(whose(), game.town);
  assert.equal(left(), 0);
  game.sent = new Town(1, [], LATEST);
  game.gift = {};
  assert.equal(whose(), game.sent);
});

test('what cannot be stored is not the end of it', () => {
  assert.equal(store.get('nothing', 7), 7);
  shelf.set('atbc.broken', '{');
  assert.equal(store.get('broken', 7), 7);
  const { setItem } = localStorage;
  localStorage.setItem = () => {
    throw new Error('full');
  };
  assert.equal(store.set('x', 1), false);
  localStorage.setItem = setItem;
  assert.equal(store.set('x', 1), true);
});

test('an old collection is read, without the stamps nobody knows', () => {
  assert.equal(album.igloo, 'data:old');
  assert.equal('nothing' in album, false);
});

test('a new stamp goes into the collection, once, with where it was built', (t) => {
  const id = [...game.town.look.wonders.keys()].find((k) => k !== 'igloo');
  found([id]);
  const first = { ...dates[id] };
  assert.equal(first.town, game.town.name);
  assert.ok(first.at);
  assert.ok(JSON.parse(shelf.get('atbc.album'))[id]);
  t.mock.timers.tick(0);
  assert.match($('toast').lastChild.textContent, /New in your binder/);
  found([id]);
  assert.deepEqual(dates[id], first);
  t.mock.timers.tick(0);
  assert.match($('toast').lastChild.textContent, /You have built this before/);
});

test('stamps that came by post say who sent them, when nothing is in the way', () => {
  delete album.sleigh;
  delete dates.sleigh;
  game.gift = {};
  game.sent = game.town;
  game.message.from = 'Mai';
  game.stamps = [{ id: 'sleigh', pic: document.createElement('canvas') }];
  receive();
  assert.deepEqual([dates.sleigh.by, dates.sleigh.post], ['Mai', 1]);
  const before = $('toast').children.length;
  game.held = 'card';
  unpack();
  assert.equal($('toast').children.length, before);
  game.held = null;
  unpack();
  assert.match($('toast').lastChild.textContent, /New stamps: 1/);
});

test('your own binder has a place for every wonder, and one that was sent only what came', () => {
  let list;
  const { open: show } = binder;
  binder.open = (all) => (list = all);
  game.pics = {};
  openBinder();
  assert.equal(list.length, 54);
  assert.ok(list.every((w) => w.hint && w.name));
  const mine = [...game.town.look.wonders.keys()];
  assert.ok(mine.every((id) => list.find((w) => w.id === id).pic));
  game.gift = {};
  game.sent = game.town;
  game.pics = { [mine[0]]: document.createElement('canvas') };
  openBinder();
  assert.deepEqual(
    list.map((w) => w.id),
    [mine[0]],
  );
  binder.open = show;
});

test('a picture leaves the globe as it was', () => {
  const { dusk, light, wind, sleighBorn, sparks } = world,
    plots = world.plots.map(({ born, hop, poke }) => [born, hop, poke]);
  for (const id of game.town.look.wonders.keys()) atNight(() => portrait(id, 26, 32));
  assert.deepEqual([world.dusk, world.light, world.wind, world.sleighBorn], [dusk, light, wind, sleighBorn]);
  assert.equal(world.sparks, sparks);
  assert.deepEqual(
    world.plots.map(({ born, hop, poke }) => [born, hop, poke]),
    plots,
  );
  assert.ok(gfx.drawn > 0);
});

test('a finished town is photographed one wonder at a time, and then says so', () => {
  let done = 0;
  print(() => done++);
  const all = game.film.length + game.stamps.length;
  assert.equal(game.stamps.length, 1);
  assert.equal(done, 0);
  develop();
  assert.equal(game.stamps.length, 2);
  develop(true);
  assert.deepEqual([game.stamps.length, game.film.length, done], [all, 0, 1]);
  assert.equal(front(0), front(0)); // drawn once
});

test('one thing at a time is picked up, and it goes back where it was', (t) => {
  print();
  pick('card');
  assert.equal(game.held, 'card');
  assert.ok($('card').open);
  assert.equal($('lang').parentNode, $('card')); // a dialog covers everything outside it
  pick('binder');
  assert.equal(game.held, 'card');
  down();
  t.mock.timers.tick(0);
  assert.equal(game.held, null);
  assert.equal($('card').open, false);
  assert.equal($('lang').parentNode, document.body);
});

test('the tap that picked something up does not land on it as well', () => {
  let landed = 0;
  $('tocard').addEventListener('click', () => landed++);
  fire($('tocard'), 'pointerdown');
  opened();
  fire($('tocard'), 'click');
  assert.equal(landed, 0);
  fire($('tocard'), 'pointerdown');
  fire($('tocard'), 'click');
  assert.equal(landed, 1);
});

test('a new player is taught to look and to build, and somebody who knows is not', () => {
  game.town = new Town(4242, [], LATEST);
  game.state = 'play';
  lessons();
  assert.ok(coach.on);
  assert.equal(coach.steps[0].move, 'drag');
  assert.equal(game.mat, -1); // nothing in the hand yet
  const both = coach.steps.length;
  coach.stop(false);

  learned.finished('camera');
  game.taught = {};
  lessons();
  assert.ok(coach.steps.length < both);
  assert.equal(coach.steps[0].name, 'pick');
  $('coach').querySelector('button').onclick(); // Skip
  assert.ok(learned.knows('build'));

  game.taught = {};
  lessons();
  assert.equal(coach.on, false);
  assert.equal(game.mat, 0);
});

test('"Skip" on a town that was sent leaves building to be taught', () => {
  game.sent = game.town;
  game.gift = {};
  game.state = 'title';
  lessons();
  assert.equal(coach.steps[0].move, 'drag');
  $('coach').querySelector('button').onclick(); // Skip
  assert.ok(learned.knows('camera'));
  assert.equal(learned.knows('build'), false);
});

test('the arrow to the postcard comes only when there is one to write', () => {
  game.state = 'play';
  offerCard();
  assert.equal(coach.on, false);
  game.state = 'finale';
  offerCard();
  assert.ok(coach.on);
  coach.stop(false);
  learned.finished('postcard');
  offerCard();
  assert.equal(coach.on, false);
});

test('the lessons on the card leave out what is written already', () => {
  game.held = 'card';
  $('to').value = 'Mai';
  $('from').value = '';
  cardLessons();
  assert.deepEqual([coach.steps.length, game.taught.write], [3, true]);
  game.face = 'back';
  assert.equal(coach.steps.at(-1).say(), 'Stamp it here and share it!');
  assert.equal(coach.steps.at(-1).done(), false);
  game.posted = 'Posted!';
  assert.equal(coach.steps.at(-1).done(), true);
  game.posted = '';
});

test('the lever goes round: high, low, off, and is remembered', () => {
  volume(2);
  for (const [level, said] of [
    [1, 'low'],
    [0, 'off'],
    [2, 'high'],
  ]) {
    volume();
    assert.equal(world.table.level, level);
    assert.equal($('sound').textContent, `Sound: ${said}`);
    assert.equal(shelf.get('atbc.volume'), `${level}`);
  }
});

test('people speak below the words at the top of the screen', () => {
  game.state = 'play';
  $('place').box = { left: 0, top: 10, width: 100, height: 40 };
  $('hint').textContent = '';
  $('hint').box = { left: 0, top: 60, width: 100, height: 40 };
  assert.equal(chatter.roof(), 50);
  $('hint').textContent = 'One week left.';
  assert.equal(chatter.roof(), 100);
  assert.doesNotThrow(() => ears(1));
  assert.ok(view);
  fire(page, 'keydown', { target: document.body });
});
