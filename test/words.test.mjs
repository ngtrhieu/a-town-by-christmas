// Links, names, and everything the game and its people say.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { Town, dream } from '../src/shared/town.ts';
import { WONDERS } from '../src/editions/christmas/rules.ts';
import { encode, decode, openLink } from '../src/shared/link.ts';
import { ways } from '../src/shared/words.ts';
import { CHRISTMAS_VOICE, DEFAULT_WAY } from '../src/editions/christmas/words.ts';
import { VILLAGE_VOICE } from '../src/editions/village/villagewords.ts'; // its words alone: the village itself is not on the page
import { DROPPED } from '../tools/dropped.mjs';

test('a town, its name and its message survive the link', () => {
  const town = dream(4242),
    card = { to: 'Mẹ', from: 'Hiếu 🎄', msg: 'Giáng sinh vui vẻ!\nSee you soon.', pic: 5 };
  const old = town.name;
  assert.notEqual(town.rename(0.77), old);
  const hash = encode(town, card),
    back = decode(hash),
    again = new Town(back.seed, back.taps, back.edition, back.called);
  assert.deepEqual(back.card, card);
  assert.deepEqual(again.cells, town.cells);
  assert.equal(again.name, town.name);
  assert.ok(hash.length < 700, `${hash.length} characters`);
});

test('links from the first three editions are broken links now', () => {
  assert.deepEqual(
    DROPPED.map((h) => h.slice(0, 3)),
    ['#t=', '#w=', '#v='],
  );
  for (const h of DROPPED) {
    assert.equal(decode(h), null, h.slice(0, 3));
    assert.deepEqual(openLink(h), { gift: null, lost: true }, h.slice(0, 3));
  }
});

test('broken links are refused, not trusted', () => {
  for (const h of [
    '',
    '#',
    '#y=',
    '#y=!!!!',
    '#m=abc',
    ...['x', 'y'].flatMap((l) => [`#${l}=abc`, `#${l}=${'_'.repeat(86)}`, `#${l}=${'A'.repeat(500)}`]),
  ])
    assert.equal(decode(h), null, h.slice(0, 20));
});

// Each town gets a world of its own, as it does when somebody opens the page. (Houses with no street outside once made that wait for ever.)
test('a town that did not come through is told apart from no town at all, and every whole one still opens', () => {
  for (const none of ['', '#']) assert.deepEqual(openLink(none), { gift: null, lost: false });
  const whole = [4, 5].map((e) => encode(dream(7, e), { to: 'Mum', from: 'Sam', msg: 'Hello' }));
  for (const link of whole) {
    assert.deepEqual(openLink(link), { gift: decode(link), lost: false }, link.slice(0, 3));
    assert.ok(openLink(link).gift);
    const end = link.indexOf('&m=');
    for (let n = 2; n < end; n++)
      assert.deepEqual(openLink(link.slice(0, n)), { gift: null, lost: true }, `${link.slice(0, 3)} cut after ${n}`);
    assert.ok(openLink(link.slice(0, end)).gift, 'only the message is missing');
  }
  for (const e of [4, 5]) {
    const { seed, taps } = dream(7, e),
      half = encode({ edition: e, seed, called: 0, own: '', taps: taps.map((_, i) => taps[i % 5]) }, {});
    assert.ok(decode(half));
    assert.deepEqual(openLink(half), { gift: null, lost: true }, `edition ${e}, unfinished`);
  }
  for (const h of ['#hello', '#m=WyIiLCIiLCIiXQ', '#y=!!!!', '#y%3Dabc']) assert.ok(openLink(h).lost, h);
});

test('the address on the card is yours to write, and the usual one costs the link nothing', () => {
  const town = dream(7, 4),
    card = { to: 'Mum', from: 'Sam', msg: 'Hello', pic: 0 },
    plain = encode(town, card);
  assert.equal(encode(town, { ...card, way: DEFAULT_WAY }), plain);
  assert.equal(decode(plain).card.way, undefined);
  for (const way of [...ways(town).slice(1), 'x'.repeat(90)]) {
    const back = decode(encode(town, { ...card, way })).card;
    assert.equal(back.way, way.slice(0, 60));
    assert.equal(back.pic, 0);
    assert.equal(back.to, 'Mum');
    assert.ok(ways(town).every((w) => w.length <= 60));
  }
});

test('a card written in Chinese survives its link, and breaks its lines where Chinese does', async () => {
  const { wrap, brush } = await import('../src/shared/card.ts'),
    town = dream(391, 4),
    card = {
      to: '亲爱的妈妈',
      from: '小明𠮷',
      msg: '聖誕快樂！\n我蓋了一座小鎮送給你。'.repeat(5),
      pic: 0,
      way: '外婆家\n坐雪橇去',
    };
  assert.deepEqual(decode(encode(town, card)).card, card);
  assert.equal(decode(encode(town, { to: 'Mẹ Nguyễn'.normalize('NFD') })).card.to, 'Mẹ Nguyễn'.normalize('NFC')); // some keyboards send the letters and their accents apart
  const c = { measureText: (t) => ({ width: [...t].reduce((n, ch) => n + (ch > '\u2e80' ? 2 : 1), 0) }) },
    text = '亲爱的妈妈，圣诞快乐！我给你盖了一座小镇（真的很小），叫 Junctiondale。有空来玩，记得带围巾。';
  for (let w = 8; w < 40; w++) {
    const lines = wrap(c, text, w);
    assert.equal(lines.join('').replace(/ /g, ''), text.replace(/ /g, ''));
    for (const l of lines) {
      assert.ok(c.measureText(l).width <= w);
      if (w > 13) assert.doesNotMatch(l, /^[，。！）]|（$/);
    }
  }
  assert.deepEqual(wrap(c, '圣诞快乐 to you all', 12), ['圣诞快乐 to', 'you all']);
  assert.deepEqual(wrap(c, 'I built you a town.\n\nCome!', 11), ['I built you', 'a town.', '', 'Come!']);
  assert.equal(brush({ to: 'Zoë', msg: 'Joyeux Noël, “maman” — 24!' }), null);
});

test('everything is said in three languages, and nothing is translated that is no longer said', async () => {
  const { WORDS: SHARED, LANGS, LOGO } = await import('../src/shared/words.ts'),
    { lines, opening, tally } = CHRISTMAS_VOICE,
    { readFileSync, readdirSync } = await import('node:fs');
  const files = [
      ...readdirSync('src', { recursive: true })
        .filter((f) => f.endsWith('.ts') && !f.endsWith('words.ts'))
        .map((f) => `src/${f}`),
      'index.html',
    ],
    read = (list) =>
      list
        .map((f) => readFileSync(f, 'utf8'))
        .join('\n')
        .replace(/\\'/g, "'"),
    code = read(files.filter((f) => !f.includes('/village/'))),
    engine = read(files.filter((f) => !f.includes('/editions/'))),
    WORDS = {
      zh: { ...SHARED.zh, ...Object.fromEntries(Object.entries(lines).map(([k, v]) => [k, v[1]])) },
      vi: { ...SHARED.vi, ...Object.fromEntries(Object.entries(lines).map(([k, v]) => [k, v[2]])) },
    },
    holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  assert.deepEqual(Object.keys(SHARED.zh).sort(), Object.keys(SHARED.vi).sort());
  for (const [k, said] of Object.entries(lines)) {
    assert.ok(!(k in SHARED.zh), `both Christmas and every edition say "${k}"`);
    assert.ok(said.length === 3 && said.every(Boolean), k);
    if (engine.includes(`'${k}'`)) assert.ok(k in VILLAGE_VOICE.lines, `a village has nothing to say for "${k}"`);
  }
  for (const w of WONDERS) for (const s of [w.name, w.hint]) assert.ok(s in lines, s);
  const built = ['The mountain and the river turn', 'The mountain turns', 'The river turns', 'A loop of track']; // put together from pieces
  for (const l of ['zh', 'vi'])
    for (const [k, v] of Object.entries(WORDS[l])) {
      assert.equal(holes(k), holes(v), k);
      assert.ok(v.trim(), k);
      assert.ok(code.includes(k) || built.some((b) => k.startsWith(b)), `nobody says "${k}"`);
    }
  for (const m of code.matchAll(/(?:say|text): '([^']+)'|(?:\bt|\bsay|put\([^,']+,)\s*\(?'([A-Z][^']+)'/g)) {
    const s = m[1] ?? m[2];
    assert.ok(s in WORDS.zh, `not translated: "${s}"`);
  }
  for (const l in LANGS) {
    assert.ok(opening[l].length <= 280 && LOGO[l].length === 3 && tally[l].made(1, 2, 3, 4, 5).length > 20);
  }
});

test('the dice speak each language, and what they throw fits on the card and in the link', async () => {
  const { ideas, canned, LANGS } = await import('../src/shared/words.ts');
  for (let seed = 0; seed < 40; seed++) {
    const town = dream(seed, 4),
      sets = Object.keys(LANGS).map((l) => [ideas(town, l), ways(town, l)]);
    for (const [say, go] of sets) {
      assert.ok(say.length >= 30 && go.length >= 28);
      assert.equal(new Set([...say, ...go]).size, say.length + go.length);
      for (const msg of say) {
        assert.ok([...msg].length <= 280 && canned(town, msg));
        assert.equal(decode(encode(town, { msg })).card.msg, msg);
      }
      for (const way of go) {
        assert.ok([...way].length <= 60 && way.split('\n').length === 2, way);
        assert.equal(decode(encode(town, { way })).card.way ?? DEFAULT_WAY, way);
      }
    }
    assert.ok(!canned(town, 'My own words'));
  }
});

test('a link says which language to open in', async () => {
  const { asked, CODES } = await import('../src/shared/words.ts');
  for (const [l, code] of Object.entries(CODES)) assert.equal(asked(`?lang=${code}`), l);
  assert.equal(asked('?lang=vi'), 'vi');
  assert.equal(asked('?a=1&lang=ZH-hans'), 'zh');
  for (const none of ['', '?lang=', '?lang=fr', '?lang=constructor']) assert.equal(asked(none), undefined);
});

test('a town can go by a name of your own, in the link and on the card', async () => {
  const { tidyName } = await import('../src/shared/link.ts');
  const town = dream(391, 4),
    born = town.name,
    before = encode(town, {});
  assert.ok(!before.includes('&n='), 'nothing extra in the link of a town that kept its name');
  for (const name of ['Lan', "Mum's Town", 'Phố của Mẹ', '圣诞小镇', 'Ngôi làng của Đức', '🎄 Town 2026']) {
    town.own = name;
    assert.equal(town.name, name);
    const back = decode(encode(town, { msg: 'Hi' }));
    assert.equal(back.own, name.normalize('NFC'));
    assert.equal(back.card.msg, 'Hi');
    assert.equal(new Town(back.seed, back.taps, back.edition, back.called, back.own).name, name);
    assert.ok(town.syllables.length <= 2 && town.syllables.join(' ') === name);
    for (const l of ['en', 'zh', 'vi'])
      for (const way of ways({ ...town, name: 'W'.repeat(20) }, l)) assert.ok([...way].length <= 60, way);
  }
  town.rename(0.4);
  assert.equal(town.own, '');
  assert.notEqual(town.name, 'Lan');
  assert.equal(decode(before).own, '');
  assert.equal(new Town(391, [], 4, decode(before).called).name, born);
  assert.equal(tidyName('  a \n\t b\u202e  '), 'a b');
  assert.equal([...tidyName('x'.repeat(50))].length, 20);
  assert.equal(tidyName(null), '');
  assert.equal(decode(before + '&n=!!').own, '');
  assert.equal(decode(before + '&n=_w').own, ''); // spoiled names do not spoil the town
});

test('everybody has something short to say, in every language', async () => {
  const { quip } = await import('../src/shared/words.ts'),
    { quips: QUIPS } = CHRISTMAS_VOICE,
    { readFileSync } = await import('node:fs'),
    life = ['shared', 'editions/christmas'].map((d) => readFileSync(`src/${d}/life.ts`, 'utf8')).join('\n'),
    does = Object.keys(QUIPS.en).sort();
  for (const l in QUIPS) {
    assert.deepEqual(Object.keys(QUIPS[l]).sort(), does);
    for (const [k, all] of Object.entries(QUIPS[l])) {
      assert.ok(all.length > 2, k);
      assert.equal(new Set(all).size, all.length);
      for (const s of all) assert.ok(s.trim() && s.length <= 28, s);
    }
  }
  const all = [...life.matchAll(/add\(\s*[`']([a-z]+)[^,]*,\s*\(\) =>\s*(?:(?:this|life)\.)?(\w+)/g)];
  assert.ok(all.length > 15, `only ${all.length} found`);
  for (const m of all)
    if (!['fox', 'owl', 'squirrel', 'rabbit', 'robin', 'float', 'swan', 'floes', 'fish'].includes(m[1]))
      assert.ok(quip(m[1], 'en'), m[1]);
});

test('what floats up after a build is short, in every language', async () => {
  const { LANGS, WORDS } = await import('../src/shared/words.ts'),
    { cheers: CHEERS, lines } = CHRISTMAS_VOICE,
    words = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const long = {
    // the number itself is not counted, nor is punctuation
    en: [6, words],
    zh: [10, (s) => s.match(/\p{L}/gu)?.length ?? 0],
    vi: [9, (s) => words(s.replace(/Noel/g, 'No el').replace(/Jingle/g, 'Jin gle'))],
  };
  assert.deepEqual(Object.keys(CHEERS), Object.keys(LANGS));
  for (const [l, pool] of Object.entries(CHEERS)) {
    assert.ok(pool.length >= 10, l);
    assert.equal(new Set(pool).size, pool.length, l);
    for (const s of [
      ...pool,
      ...['{n} left', 'Last build, make it count.', 'Merry Christmas!'].map(
        (k) => lines[k]?.[Object.keys(LANGS).indexOf(l)] ?? WORDS[l][k] ?? k,
      ),
    ]) {
      assert.ok(s.split('{n}').length < 3 && !/[{}]/.test(s.replace('{n}', '')), s);
      const [most, count] = long[l],
        n = count(s.replace('{n}', ''));
      assert.ok(n > 0 && n <= most, `${s}: ${n}`);
    }
  }
});
