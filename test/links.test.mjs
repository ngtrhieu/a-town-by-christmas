// Links already sent must always open the same town. These are whole links, as players send them, with what each
// one opened when it was saved: they are in tools/sent.mjs, and browser/same.spec.mjs opens them in Chromium too.
// The other tests make a link and read it back, so they cannot see a rule change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { Town } from '../src/shared/town.ts';
import { isUp } from '../src/shared/rail.ts';
import { WONDERS } from '../src/editions/christmas/rules.ts';
import { encode, decode } from '../src/shared/link.ts';
import { asked } from '../src/shared/words.ts';
import { SENT, opens } from '../tools/sent.mjs';

const digest = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
const revive = (g) => new Town(g.seed, g.taps, g.edition, g.called, g.own); // as src/shared/page.ts opens a gift

const BORN = 'Glowbury'; // what the town with a name of its own was called before
const EVERY =
  'clocktower fir xmastree chapel glasshouse igloo treehouse snowman hut ship castle aurora balloon bonfire spring carousel lighthouse penguins skaters reindeer market railway fireworks sleigh lodge hotel observatory yeti skilift cablecar toboggan skijump ark watermill coveredbridge ponte houseboat canal lanterns swanboat station lightarch icearch tunnel trestle crossing roundtrip viaduct arcade highstation treetops icefall flyover express'.split(
    ' ',
  );
const HEADS =
  'Ginger Chimney Thimble Button Cobble Mitten Pine Holly Spruce Juniper Bramble Fern Frost Silver Winter Icicle Swan Hush Lantern Ember Candle Star Glow Amber Whistle Signal Steam Copper Junction Piston'.split(
    ' ',
  );
const TAILS =
  'wick ton bury ham wood holt grove dale mere pool brook ford light gate hearth hill halt cross way bridge'.split(' ');

for (const { link, shows } of SENT)
  test(`a link already sent still opens ${shows.name}`, () => {
    const { hash } = new URL(link),
      gift = decode(hash),
      { short, long } = opens({ decode, asked, isUp }, link, revive(gift));
    for (const k in long) short[k] = digest(long[k]);
    assert.deepEqual(short, shows);
    assert.equal(encode(revive(gift), gift.card), hash, 'and makes the same link again');
  });

test('the saved links hold every wonder, track in the air and in gold, and a railway of each kind', () => {
  const of = (e) => SENT.map((s) => s.shows).filter((s) => s.edition === e),
    found = new Set(of(5).flatMap((s) => s.found.split(' '))),
    before = new Set(of(4).flatMap((s) => s.found.split(' ')));
  const aloft = ['viaduct', 'arcade', 'highstation', 'treetops', 'icefall', 'flyover']; // only since y=
  for (const id of EVERY) {
    assert.ok(found.has(id), `y= ${id}`);
    assert.equal(before.has(id), !aloft.includes(id), `x= ${id}`);
  }
  assert.ok(of(5).some((s) => /track 2/.test(s.plots) && /track 3/.test(s.plots)));
  assert.ok(of(4).some((s) => /rail track 2/.test(s.plots) && /station track 2/.test(s.plots))); // where the second layer was the gold one, and stayed down
  for (const e of [4, 5])
    for (const way of ['round', 'across'])
      assert.ok(
        of(e).some((s) => s.trains.startsWith(way)),
        `edition ${e}: a railway ${way}`,
      );
});

test('a town keeps the name it was born with when the name written for it is missing or spoiled', () => {
  const { link, shows } = SENT.find((s) => s.shows.own),
    { hash } = new URL(link),
    plain = hash.replace(/&n=[\w-]+/, '');
  assert.notEqual(plain, hash);
  for (const h of [plain, plain + '&n=!!', plain + '&n=_w']) {
    const gift = decode(h);
    assert.equal(gift.own, '');
    assert.equal(revive(gift).name, BORN);
    assert.deepEqual(gift.card, shows.card);
  }
});

test('every number a link can hold for a name still gives the same name', () => {
  const town = new Town(1, [], 5);
  for (let i = 0; i < 600; i++) {
    town.called = i;
    assert.equal(town.name, HEADS[i % 30] + TAILS[Math.floor(i / 30)]);
  }
});

test('no stamp is ever renamed or dropped: collections are kept by these ids', () => {
  const ids = WONDERS.map((w) => w.id);
  for (const id of EVERY) assert.ok(ids.includes(id), id);
});
