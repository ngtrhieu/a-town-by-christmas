// Your own town, kept on the device from one visit to the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { save, recall, forget, keeping, read } from '../src/shared/keep.ts';
import { encode } from '../src/shared/link.ts';
import { Town, dream, LATEST } from '../src/shared/town.ts';
import { DROPPED } from '../tools/dropped.mjs';
import { DEFAULT_WAY } from '../src/editions/christmas/words.ts';

const shelf = new Map();
const works = {
    getItem: (k) => shelf.get(k) ?? null,
    setItem: (k, v) => shelf.set(k, v),
    removeItem: (k) => shelf.delete(k),
  },
  use = (storage) => Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...storage });
test.beforeEach(() => {
  use({ value: works });
  forget();
  shelf.clear();
});

const CARD = { to: 'Mẹ', from: '小明', msg: 'Merry Christmas!\n🎄', pic: 3, way: 'the kitchen\nby snowball' },
  BLANK = { to: '', from: '', msg: '', pic: 0 },
  what = (t) => ({
    seed: t.seed,
    edition: t.edition,
    taps: t.taps,
    called: t.called,
    own: t.own,
    name: t.name,
    day: t.day,
    cells: t.cells,
    found: [...t.found],
  });
const whole = { 4: dream(4242, 4).taps, 5: dream(4242, 5).taps },
  part = (n, edition = LATEST, own = '') => new Town(4242, whole[edition].slice(0, n), edition, 77, own);

test('a town comes back as it was, however many builds there are of it', () => {
  for (const edition of [4, 5])
    for (const n of [0, 1, 2, 7, 23, 24, 47, 48]) {
      const town = part(n, edition, n % 2 ? 'Phố của Mẹ' : '');
      save(town, CARD, true);
      const was = recall();
      assert.deepEqual(what(was.town), what(town), `edition ${edition}, ${n} builds`);
      assert.deepEqual(was.card, CARD);
      assert.equal(was.written, true);
    }
});

test('a house on the very first plot is not taken for an empty place in the link', () => {
  const seed = [...Array(200).keys()].find((s) => new Town(s, [], LATEST).land.kind[0] === 'flat');
  for (const n of [0, 1, 2, 3]) {
    const town = new Town(seed, Array(n).fill([0, 0]), LATEST);
    assert.equal(town.taps.length, n);
    save(town, BLANK, false);
    assert.deepEqual(what(recall().town), what(town));
  }
});

test('a card nobody has written yet stays blank, and one with the usual address keeps it', () => {
  save(part(10), BLANK, false);
  assert.deepEqual(recall().card, BLANK);
  assert.equal(recall().written, false);
  save(part(48), { ...CARD, msg: '', way: DEFAULT_WAY }, true);
  assert.deepEqual(recall().card, { ...CARD, msg: '', way: DEFAULT_WAY });
});

test('what cannot be read, or is from an edition that is gone, is nothing, and is cleared away', () => {
  const good = { link: encode(part(20), CARD), builds: 20, written: true };
  assert.ok(read(JSON.stringify(good)));
  const bad = [
    ...DROPPED.flatMap((link) => [0, 20, 24, 48].map((builds) => ({ link, builds, written: true }))),
    { ...good, link: good.link.slice(0, 30) },
    { ...good, link: good.link.replace('#y=', '#q=') },
    { ...good, link: undefined },
    { ...good, builds: 19 },
    { ...good, builds: 49 },
    { ...good, builds: -1 },
    { ...good, builds: '20' },
    { ...good, builds: undefined },
    // builds that could never have been made: a fifth storey on one house
    { link: encode({ ...part(0), taps: Array(9).fill([0, 0]) }, CARD), builds: 9, written: true },
    null,
    7,
    [],
  ].map((v) => JSON.stringify(v));
  for (const text of [...bad, '', '{', 'null', JSON.stringify(good).slice(0, -5)]) {
    shelf.set('atbc.town', text);
    assert.equal(recall(), null, text);
    assert.equal(shelf.has('atbc.town'), false, `cleared: ${text}`);
  }
});

test('starting fresh leaves nothing behind, and touches nothing else', () => {
  shelf.set('atbc.album', '{"chapel":"x"}');
  shelf.set('atbc.dates', '{}');
  save(part(5), BLANK, false);
  assert.ok(keeping());
  forget();
  assert.ok(!keeping());
  assert.equal(recall(), null);
  assert.deepEqual([...shelf.keys()], ['atbc.album', 'atbc.dates']);
});

test('a tab where nothing has changed does not save over what another tab saved', () => {
  save(part(5), BLANK, false);
  shelf.set('atbc.town', 'from another tab');
  save(part(5), BLANK, false);
  assert.equal(shelf.get('atbc.town'), 'from another tab');
  save(part(6), BLANK, false);
  assert.notEqual(shelf.get('atbc.town'), 'from another tab');
});

test('storage that throws, whether it is full or not there at all, breaks nothing', () => {
  const no = () => {
    throw new Error('no');
  };
  for (const storage of [{ value: { getItem: no, setItem: no, removeItem: no } }, { get: no }]) {
    use(storage);
    save(part(5), CARD, true);
    assert.equal(recall(), null);
    forget();
  }
});
