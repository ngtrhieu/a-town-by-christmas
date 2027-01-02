// What src/shared/edition.ts promises: the game plays whatever edition it is given. Here it is given one that it has never heard of.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { open, play, shelf } from '../tools/fake-page.mjs';

const { $ } = open(),
  { game, world } = await play();
const { CHRISTMAS } = await import('../src/editions/christmas/index.ts'),
  { editionOf, EDITIONS, register, wonder } = await import('../src/shared/edition.ts'),
  { choose, here } = await import('../src/shared/about.ts'),
  { decode, encode, openLink } = await import('../src/shared/link.ts'),
  { recall, save } = await import('../src/shared/keep.ts'),
  { build, tip } = await import('../src/shared/building.ts'),
  { eye } = await import('../src/shared/camera.ts'),
  { tell } = await import('../src/shared/screen.ts'),
  { dream, Town } = await import('../src/shared/town.ts'),
  song = await import('../src/shared/song.ts'),
  words = await import('../src/shared/words.ts');

const RULES = 99,
  CARD = { to: 'Lan', from: 'Mai', msg: 'Hello' };
const HARVEST = {
  ...CHRISTMAS,
  id: 'harvest',
  title: ['Harvest', '中秋', 'Trung thu'],
  stamps: [['moon', 'The Moon', '月亮', 'Mặt trăng']],
  letters: { q: RULES },
  latest: RULES,
  slot: '.harvest',
  finale: 'moon',
  rules: {
    ...CHRISTMAS.rules,
    wonders: [{ id: 'moon', name: 'The Moon', hint: 'Finish.' }],
    after: (_, cell, mat) => (mat === 4 ? null : { kind: 'house', n: 1 }),
    why: (_, cell, mat) => (mat === 4 ? 'No trains here.' : null),
    survey: (town) => ({
      ...CHRISTMAS.rules.survey(town),
      wonders: new Map(town.done ? [['moon', 0]] : []),
    }),
    population: () => 7,
    names: 2,
    call: (x) => Math.floor(x * 2),
    syllables: (n) => [['Full', 'New'][n], 'Moon'],
    nameOf: (n) => `${['Full', 'New'][n]} Moon`,
    plan: () => ({ start: 0, every: 1 }),
  },
  hints: { 0: 'A hint of its own.' },
  clock: {
    ...CHRISTMAS.clock,
    date: (town) => ['Night {n}', { n: town.taps.length }],
    left: (n) => ['{n} nights', { n }],
    lamps: () => 3,
  },
  tune: { ...CHRISTMAS.tune, id: 'moonlight', metre: 4, beat: 1 },
};

test('until an edition is on the list nobody has its rules, and its letter is a broken link', () => {
  assert.throws(() => new Town(1, [], RULES), /nobody has the rules of edition 99/);
  const link = encode(dream(3, CHRISTMAS.latest), CARD).replace('#y=', '#q=');
  assert.equal(decode(link), null);
  assert.deepEqual(openLink(link), { gift: null, lost: true });
});

test('an edition that the shared code has never heard of is built, kept, sent and opened', () => {
  register(HARVEST);
  assert.deepEqual(
    EDITIONS.map((e) => e.id),
    ['christmas', 'harvest'],
  );
  const whole = dream(3, RULES);
  assert.equal(editionOf(whole), HARVEST);
  assert.ok(whole.done && whole.found.has('moon'));
  assert.equal(wonder('moon').name, 'The Moon');

  // on the stand
  game.town = new Town(3, [], RULES, 1);
  world.show(game.town, { pop: false });
  game.cam = eye();
  tell();
  assert.equal(game.town.name, 'New Moon');
  assert.equal($('date').textContent, 'Night 0');
  assert.equal($('togo').textContent, '48 nights');
  assert.equal(tip(), 'A hint of its own.');
  assert.equal(document.body.dataset.edition, 'harvest');
  assert.equal(song.BAR, 4);
  assert.equal(game.town.why(0, 4), 'No trains here.');
  game.mat = 0;
  build(whole.taps[0][0]);
  assert.equal(game.town.taps.length, 1);
  assert.equal($('date').textContent, 'Night 1');
  world.update(0.1, 0.5);

  // kept under a name of its own
  shelf.clear();
  save(game.town, { ...CARD, pic: 0 }, false);
  assert.deepEqual([...shelf.keys()], ['atbc.town.harvest']);
  assert.equal(recall(HARVEST).town.edition, RULES);

  // and sent
  choose([CHRISTMAS, HARVEST], '#harvest'); // on a page of its own
  assert.equal(here(), HARVEST);
  const link = encode(whole, CARD);
  assert.match(link, /^#q=/);
  const { gift } = openLink(link);
  assert.equal(gift.edition, RULES);
  assert.equal(new Town(gift.seed, gift.taps, gift.edition, gift.called).name, whole.name);

  // and Christmas is as it was, on a page of its own again
  choose([CHRISTMAS, HARVEST], '#christmas');
  assert.deepEqual(openLink(link), { gift: null, lost: true });
  game.town = dream(3, CHRISTMAS.latest);
  assert.equal(document.body.dataset.edition, 'christmas');
  assert.equal(song.BAR, CHRISTMAS.tune.metre * CHRISTMAS.tune.beat);
  assert.match(encode(game.town, CARD), /^#y=/);
  assert.equal(words.usualWay(), CHRISTMAS.way);
});

test('shared code never asks which edition it is playing', () => {
  const asks = /\.village\b(?!')|\bVILLAGE\b|\bCHRISTMAS\b|\bid === '(christmas|village)|\.edition === (?!rules)/;
  for (const f of readdirSync('src/shared'))
    readFileSync(`src/shared/${f}`, 'utf8')
      .split('\n')
      .forEach((line, i) => assert.ok(!asks.test(line.replace(/\/\/ .*/, '')), `${f}:${i + 1} ${line.trim()}`));
});
