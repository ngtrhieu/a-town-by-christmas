// Links already sent must always open the same town. These are whole links, as players send them, with what each
// one opened when it was saved. The other tests make a link and read it back, so they cannot see a rule change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Town, WONDERS } from '../src/town.ts';
import { isUp } from '../src/rail.ts';
import { encode, decode } from '../src/link.ts';
import { asked } from '../src/words.ts';

const digest = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16);
const round = (v, k) => (Array.isArray(v) ? v.map((x) => round(x, k)) : Math.round(v * k) + 0);
const revive = (g) => new Town(g.seed, g.taps, g.edition, g.called, g.own); // as src/main.ts opens a gift

// Everything a link opens, small enough to read when it differs.
function opens(link) {
  const { search, hash } = new URL(link),
    gift = decode(hash),
    town = revive(gift),
    { looks, wonders, track, lines } = town.look,
    { grid, land } = town;
  return {
    lang: asked(search),
    edition: gift.edition,
    seed: gift.seed,
    name: town.name,
    own: gift.own,
    card: gift.card,
    done: town.done,
    population: town.population,
    found: [...town.found.keys()].sort().join(' '),
    covered: [...town.found.keys()]
      .filter((id) => !wonders.has(id))
      .sort()
      .join(' '), // covered: found, then built over, so there is no stamp of it
    plots: town.cells
      .flatMap((c, i) =>
        c
          ? [`${i} ${looks[i]}${c.n > 1 ? ` x${c.n}` : ''}${c.rail ? ` track ${c.rail}` : ''}`]
          : ['street', 'market'].includes(looks[i])
            ? [`${i} ${looks[i]}`]
            : [],
      )
      .join(', '),
    trains: lines.map((l) => `${l.loop ? 'round' : 'across'} ${l.cells.join(' ')}`).join(', '),
    rails: digest([
      [...track].map(([i, t]) => [
        i,
        isUp(town, town.cells[i]),
        t.sides,
        t.exit,
        t.over ?? -1,
        round(t.high ?? 0, 100),
      ]),
      lines.map((l) => [l.express, l.loop ? [] : round([l.pts[0], l.pts.at(-1)], 10)]),
    ]), // which plots are on arches, how they join, how high, which line goes over, and where the railway leaves
    cells: digest(town.cells.map((c) => c && [c.kind, c.n, c.rail ?? 0, c.day])), // every plot, and the day it was built
    ground: digest([town.scale, grid.map((g, i) => [land.kind[i], g.near, round([...g.c, land.at(...g.c)], 100)])]), // the plots, the mountain and the river, and how high they lie
  };
}

// These expected results are never edited to make a test pass. If one fails, the change broke links already sent.
const SENT = [
  {
    // x=: a plain card with the usual address, and a railway in a loop
    link: 'https://ngtrhieu.github.io/a-town-by-christmas/?lang=en#x=UBYA4Duwxpc82-A2xTC0rYOeAPOIGAAXdKiHmyC4sRhaAnyERuQy6SwAHFlKDScUXVzoRARuCuoUWkSgZASLjA&m=WyJNdW0iLCJTYW0iLCJNZXJyeSBDaHJpc3RtYXMhIFRoZSBsaWdodHMgYXJlIGZvciB5b3UuIl0',
    shows: {
      lang: 'en',
      edition: 4,
      seed: 20502,
      name: 'Winterdale',
      own: '',
      done: true,
      population: 25,
      card: { to: 'Mum', from: 'Sam', msg: 'Merry Christmas! The lights are for you.', pic: 0 },
      found:
        'ark aurora bonfire canal castle chapel clocktower crossing express fir fireworks igloo lanterns lighthouse market penguins railway reindeer roundtrip ship skaters skilift sleigh toboggan trestle tunnel xmastree',
      covered: 'chapel toboggan',
      plots:
        '0 ship, 1 xmastree, 7 skilift, 8 rail track 1, 10 lanterns, 11 stream track 2, 14 rail track 1, 15 rail track 1, 16 pond, 20 house, 21 market, 22 house, 23 market, 24 fountain, 25 bandstand, 27 lamp, 29 bonfire, 30 aurora, 34 pine, 35 pine, 39 castle, 40 pond, 41 pond, 44 rail track 1, 46 rail track 1, 47 rail track 1, 52 fir x3, 53 rail track 1, 54 rail track 1, 55 clocktower x4, 56 lighthouse, 59 street, 61 igloo, 65 pond, 68 canal, 69 stream track 1, 70 pond, 72 rail track 1',
      trains: 'round 14 15 53 54',
      rails: '82d746cde90dc53f',
      cells: '3ed8afbbb0bfb56d',
      ground: '79a60da0f37a26c9',
    },
  },
  {
    // x=: a name from the die on the nameplate, and a card in Vietnamese
    link: 'https://ngtrhieu.github.io/a-town-by-christmas/?lang=vn#x=SPkASTjumEo8I2GJxIgjkrQSPMmAtcVKXKmCZShzAIQlMgNpgSIcZKWIi3T0iZILUcRAlwZVQggzG2EQzJaGFA&m=WyJCw6Agbmdv4bqhaSIsIkLDqSBOYSIsIkNvbiBjaMO6YyBiw6AgR2nDoW5nIHNpbmggYW4gbMOgbmghXG5Db24gbmjhu5sgYsOgIG5oaeG7gXUuIiwzLCJuaMOgIGPDsyBnacOgbiBob2EgZ2nhuqV5XG5jdeG7kWkgY29uIGjhurttIG5o4buPIl0',
    shows: {
      lang: 'vi',
      edition: 4,
      seed: 18681,
      name: 'Silverbury',
      own: '',
      done: true,
      population: 47,
      card: {
        to: 'Bà ngoại',
        from: 'Bé Na',
        msg: 'Con chúc bà Giáng sinh an lành!\nCon nhớ bà nhiều.',
        pic: 3,
        way: 'nhà có giàn hoa giấy\ncuối con hẻm nhỏ',
      },
      found:
        'balloon cablecar carousel chapel coveredbridge crossing glasshouse hotel houseboat hut icearch lanterns lightarch lodge observatory ponte skilift sleigh snowman spring station swanboat toboggan treehouse tunnel watermill yeti',
      covered: 'lanterns skilift',
      plots:
        '2 watermill, 8 toboggan, 9 lodge, 10 pond, 11 spring, 13 coveredbridge, 14 balloon, 20 yeti, 21 snowman, 23 glasshouse, 24 icearch track 1, 25 ponte, 30 treehouse, 32 chapel, 36 lightarch track 1, 37 carousel, 40 rail track 1, 42 rail track 1, 43 rail track 1, 44 station track 1, 48 rail track 1, 54 cablecar, 58 hut, 62 rail track 1, 68 swanboat, 69 houseboat, 71 observatory, 75 hotel x3',
      trains: '',
      rails: '600f8ff367c7aad1',
      cells: '1c538414c9200d32',
      ground: '01a579b7e8794444',
    },
  },
  {
    // x=: a railway into the mountain with a second layer, which is gold and stays on the ground, and a card with nothing on it but a picture
    link: 'https://ngtrhieu.github.io/a-town-by-christmas/?lang=en#x=A_UA70BoEQRsSyDBkhbZkYTLLjxBhRVpUqVHAxzr8aAdVpRhlRRoU6qWGhyxYbWblGjAEdRuaIiCR3h4kMYSSQ&m=WyIiLCIiLCIiLDFd',
    shows: {
      lang: 'en',
      edition: 4,
      seed: 1013,
      name: 'Pistondale',
      own: '',
      done: true,
      population: 46,
      card: { to: '', from: '', msg: '', pic: 1 },
      found:
        'balloon canal carousel chapel clocktower express glasshouse houseboat igloo lanterns lighthouse lodge market railway reindeer ship skijump skilift sleigh snowman spring station toboggan tunnel watermill xmastree',
      covered: 'canal chapel lanterns lodge skilift toboggan watermill',
      plots:
        '6 rail track 1, 7 rail track 1, 8 glasshouse, 9 balloon, 11 skijump, 12 market, 13 house x2, 14 house x3, 15 house x2, 20 pond, 22 street, 23 lighthouse, 36 rail track 2, 37 rail track 2, 39 rail track 1, 40 pine, 41 pine, 42 igloo, 43 clocktower x4, 50 rail track 1, 52 station track 2, 53 ship, 54 houseboat, 55 carousel, 59 snowman, 60 pine, 61 xmastree, 74 spring',
      trains: 'across 37 36 39 52 6 7 50',
      rails: '2fa4fa6c7bb22520',
      cells: '13b9ffccab3882bf',
      ground: 'c8d3d523deec2c44',
    },
  },
  {
    // y=: track on the ground, raised and in gold, one line over another, and a loop
    link: 'https://ngtrhieu.github.io/a-town-by-christmas/?lang=en#y=48oA9oigsNkiOG00GD-rUCCJHnKokBxUkvCHFWNDiIUTBwzwMxVHODE0Im84qTFicgpRkBxrUPADTHDR0cZgig&m=WyJHcmFuZHBhIiwiTGlseSAmIFRvbSDwn46EIiwiV2UgYnVpbHQgeW91IGEgcmFpbHdheS5cblRoZSB0b3AgbGF5ZXIgaXMgcmVhbCBnb2xkISIsMl0',
    shows: {
      lang: 'en',
      edition: 5,
      seed: 58314,
      name: 'Pinemere',
      own: '',
      done: true,
      population: 25,
      card: {
        to: 'Grandpa',
        from: 'Lily & Tom 🎄',
        msg: 'We built you a railway.\nThe top layer is real gold!',
        pic: 2,
      },
      found:
        'carousel castle chapel clocktower crossing express fir fireworks flyover icearch igloo lightarch lighthouse lodge market penguins railway reindeer roundtrip skaters skilift sleigh viaduct',
      covered: '',
      plots:
        '1 rail track 1, 2 viaduct track 2, 3 rail track 1, 5 igloo, 8 skilift, 9 street, 10 house, 11 market, 13 pond, 14 pond, 15 pond, 17 lighthouse, 18 castle, 21 bandstand, 24 house, 25 street, 31 viaduct track 3, 33 icearch track 1, 35 lightarch track 1, 39 clocktower x4, 42 chapel, 43 lodge, 44 pond, 48 fountain, 49 rail track 1, 51 lamp, 53 rail track 1, 54 rail track 1, 55 rail track 1, 56 pine, 57 fir x3, 58 pine, 63 rail track 1, 65 rail track 1, 68 carousel, 69 pine',
      trains: 'round 53 54 65 63',
      rails: '158c67b17fa4d873',
      cells: '80a2d9f6cd6515d5',
      ground: 'ff7f3a445e619641',
    },
  },
  {
    // y=: a name the player wrote
    link: 'https://ngtrhieu.github.io/a-town-by-christmas/?lang=vn#y=skkAUkpOQpQYQAkwHywAIYARfETyME6IRCaJg5CIhKPOGKtkpE4sMW050JY8ihgRDzDBqAhlUlK2SmQQIYCAeA&n=UGjhu5EgY-G7p2EgTeG6uQ&m=WyJN4bq5IiwiSGnhu4FuIiwiVGjhu4sgdHLhuqVuIG7DoHkgbWFuZyB0w6puIG3hurkuIl0',
    shows: {
      lang: 'vi',
      edition: 5,
      seed: 45641,
      name: 'Phố của Mẹ',
      own: 'Phố của Mẹ',
      done: true,
      population: 48,
      card: { to: 'Mẹ', from: 'Hiền', msg: 'Thị trấn này mang tên mẹ.', pic: 0 },
      found:
        'ark aurora balloon bonfire cablecar canal glasshouse highstation hotel houseboat hut icefall lanterns lodge observatory ponte ship skijump skilift sleigh snowman station swanboat toboggan treehouse treetops trestle tunnel viaduct watermill',
      covered: 'lodge skilift',
      plots:
        '0 canal, 1 hotel x3, 7 highstation track 2, 12 aurora, 17 hut, 18 lanterns, 21 swanboat, 22 houseboat, 28 bonfire, 29 skijump, 32 observatory, 34 treehouse, 35 glasshouse, 38 ponte, 40 station track 1, 50 treetops track 2, 60 pond, 62 balloon, 68 snowman, 70 watermill, 71 stream track 1, 72 icefall track 2, 73 ship, 74 toboggan, 75 cablecar',
      trains: '',
      rails: '085802a919412ef9',
      cells: 'cfe3dec61776908a',
      ground: 'a4a12d049c7159c1',
    },
  },
  {
    // y=: a full card in Chinese, with another address and another picture
    link: 'https://ngtrhieu.github.io/a-town-by-christmas/?lang=zh#y=vR8ABBFFlAt3C3GHXZC7CKnQVOFoIsBgE240QR5KAriPhihugxQCewUhGhLS4ZTBUAtOlgwk0OSwmzDIrSbGfg&m=WyLkurLniLHnmoTlpJblqYYiLCLlsI_mmI7woK63Iiwi5Zyj6K-e5b-r5LmQ77yBXG7miJHnm5bkuobkuIDluqflsI_plYfpgIHnu5nmgqjvvIxcbueBr-mDveS6ruedgO-8jOetieaCqOadpeOAgiIsNSwi5aSW5amG5a62XG7lnZDpm6rmqYfljrsiXQ',
    shows: {
      lang: 'zh',
      edition: 5,
      seed: 48415,
      name: 'Cobblewick',
      own: '',
      done: true,
      population: 30,
      card: {
        to: '亲爱的外婆',
        from: '小明𠮷',
        msg: '圣诞快乐！\n我盖了一座小镇送给您，\n灯都亮着，等您来。',
        pic: 5,
        way: '外婆家\n坐雪橇去',
      },
      found: 'arcade coveredbridge fireworks lanterns sleigh spring viaduct xmastree yeti',
      covered: 'lanterns',
      plots:
        '0 pond, 1 house, 2 lamp, 3 pine, 7 pine, 8 pine, 9 house, 12 pond, 15 pine, 18 house, 19 pond, 23 xmastree, 24 pond, 25 pine, 26 house, 27 lamp, 28 pine, 31 lamp, 33 spring, 34 coveredbridge, 35 lamp, 38 street, 39 house, 40 lamp, 41 house, 42 lamp, 47 fountain, 48 lamp, 50 lamp, 52 pond, 53 lamp, 55 lamp, 56 street, 57 house, 58 pond, 59 arcade track 2, 63 lamp, 64 house, 65 bandstand, 66 fountain, 67 pond, 69 house, 72 yeti, 73 pond',
      trains: '',
      rails: 'd7aa218c8fa59c55',
      cells: '3d1c69da5dbde410',
      ground: '643e2cc492f6e5b2',
    },
  },
  {
    // y=: a raised railway from one side of the globe to the other
    link: 'https://ngtrhieu.github.io/a-town-by-christmas/?lang=en#y=B_EBIXhsIyEwOWLDZpJ8CkPJjgQgyQBcJMHGkjycxUYZXgROxAtetMSDgF4sBcmZkJQBotIgaMGVzoRwoZUaXA&m=WyJBbGV4IiwiIiwiTGlzdGVuIGZvciB0aGUgdHJhaW4uIiw0XQ',
    shows: {
      lang: 'en',
      edition: 5,
      seed: 2033,
      name: 'Emberpool',
      own: '',
      done: true,
      population: 31,
      card: { to: 'Alex', from: '', msg: 'Listen for the train.', pic: 4 },
      found:
        'ark aurora balloon canal chapel clocktower glasshouse hut icefall igloo lanterns lodge railway ship skilift sleigh snowman station toboggan treehouse trestle tunnel viaduct watermill xmastree',
      covered: 'canal lanterns toboggan watermill',
      plots:
        '0 stream track 1, 1 station track 1, 15 lodge, 16 chapel, 17 street, 18 rail track 1, 22 rail track 1, 23 rail track 1, 24 hut, 27 balloon, 29 alpine, 30 ship, 34 skilift, 36 rail track 1, 37 icefall track 2, 45 house x2, 46 clocktower x4, 47 igloo x2, 50 viaduct track 2, 51 viaduct track 2, 53 pine, 54 glasshouse, 64 rail track 1, 66 aurora, 71 xmastree, 72 snowman, 73 treehouse, 77 rail track 1, 79 rail track 1',
      trains: 'across 22 23 64 50 51 37 36 1 0 18 79 77',
      rails: '4c57f805dc66be3e',
      cells: '8a22debe11561767',
      ground: '71280279a2c1871e',
    },
  },
];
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
    assert.deepEqual(opens(link), shows);
    const { hash } = new URL(link),
      gift = decode(hash);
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
