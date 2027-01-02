// A Village by Midnight: its rules, its names, its links and its hours.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { Town, dream } from '../src/shared/town.ts';
import {
  TOGETHER,
  patches,
  roads,
  stroll,
  walks,
  MIXES,
  WHY,
  VWONDERS,
  doings,
  fieldsOf,
  hourOf,
  call,
  nameOf,
  why,
  arrivals,
} from '../src/editions/village/village.ts';
import { VHINTS, VILLAGE_VOICE } from '../src/editions/village/villagewords.ts';
import { encode, decode, openLink, newer } from '../src/shared/link.ts';
import { VREACT, VINDOORS, villageLife } from '../src/editions/village/villagelife.ts';
import { ways, ideas } from '../src/shared/words.ts';
import * as song from '../src/shared/song.ts';
import { MODELS } from '../src/shared/models.ts';
import { meeting } from '../src/editions/village/villagebeside.ts';
import { lanes, ledge } from '../src/editions/village/villagemodels.ts';
import { ways as drawWays } from '../src/editions/village/villageroads.ts';
import { Builder, MAT, rgb } from '../src/shared/mesh.ts';
import { rng } from '../src/shared/grid.ts';
import { sideMid } from '../src/shared/land.ts';
import { about } from '../src/editions/village/about.ts';
import { WONDERS } from '../src/editions/christmas/rules.ts';
import { CAROL_TUNE } from '../src/editions/christmas/carol.ts';
import { SPRING_TUNE } from '../src/editions/village/villagesong.ts';

const { VILLAGE: VILLAGE_EDITION } = await import('../src/editions/village/index.ts');

const VILLAGE = about.latest;

const [HOUSE, TREE, PADDY, LANTERN, ROAD] = [0, 1, 2, 3, 4],
  village = (seed, taps = []) => new Town(seed, taps, VILLAGE, 0),
  find = (town, land, test = () => true) => town.grid.findIndex((_, i) => town.land.kind[i] === land && test(i));
const HILLY = [...Array(200).keys()].find((s) => {
  const k = village(s).land.kind;
  return k.includes('peak') && k.includes('river');
});

test('every pair of things has an answer: something new, or a reason why not', () => {
  for (const [land, rows] of Object.entries(MIXES))
    for (const [now, row] of Object.entries(rows)) {
      assert.equal(row.length, 5, `${land} ${now}`);
      for (const next of row)
        if (typeof next === 'number') assert.ok(WHY[next], `${land} ${now}: ${next}`);
        else assert.ok(next in rows, `${land}: ${now} turns into ${next}, and nothing says what comes after that`);
    }
  for (const why of Object.values(WHY)) assert.ok(VILLAGE_VOICE.lines[why], why);
});

test('every look has a model, a voice and something to do when it is touched', () => {
  const looks = new Set([
    'vempty',
    'vedge',
    'vstreet',
    'vcrag',
    'vstream',
    'vroad',
    'vstation',
    ...Object.values(TOGETHER).flat(),
  ]);
  for (const rows of Object.values(MIXES))
    for (const k in rows) if (k && !['rail', 'station', 'trestle'].includes(k)) looks.add(k);
  for (const look of looks) {
    assert.ok(MODELS[look], `no model for ${look}`);
    assert.ok(VREACT[look], `nothing happens at ${look}`);
  }
  for (const does of Object.keys(VINDOORS)) assert.ok(VILLAGE_VOICE.quips.en[does], `nobody speaks at ${does}`);
});

test('no Christmas in the village, and everything said in all three languages', () => {
  for (const [key, said] of Object.entries(VILLAGE_VOICE.lines)) {
    assert.equal(said.length, 3, key);
    said.forEach((s) => assert.ok(s.trim(), key));
    assert.doesNotMatch(said.join(' '), /Christmas|Noel|Giáng [Ss]inh|圣诞|snow|tuyết|雪/, key);
    const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const s of said) assert.equal(holes(s), holes(said[0]), key);
  }
  const { quips } = VILLAGE_VOICE;
  for (const l of ['zh', 'vi']) assert.deepEqual(Object.keys(quips[l]), Object.keys(quips.en));
  for (const l of ['en', 'zh', 'vi']) {
    for (const [does, list] of Object.entries(quips[l])) {
      assert.ok(list.length > 2, `${l} ${does}`);
      for (const q of list) assert.ok(q.length <= 28, `${l} ${does}: ${q}`);
    }
    const town = dream(3, VILLAGE);
    for (const s of ideas(town, l)) assert.ok(s.length <= 280, s);
    for (const s of ways(town, l)) assert.ok(s.length <= 60, s);
  }
  for (const w of VWONDERS) for (const s of [w.name, w.hint]) assert.ok(VILLAGE_VOICE.lines[s], s);
  for (const at in VHINTS) {
    const say = VHINTS[at];
    for (const s of typeof say === 'string'
      ? [say]
      : [[], [1]].flatMap((peaks) => [null, 1].map((river) => say({ peaks, river }))))
      assert.ok(
        s === 'Pinch or scroll to lean in. You can hear them.' ||
          /^(Tap your material|The binder on)/.test(s) ||
          VILLAGE_VOICE.lines[s],
        s,
      );
  }
});

// Each riddle, followed to the letter. `near` is for what has to stand next door.
const RIDDLES = {
  vdinh: [[HOUSE, HOUSE, HOUSE]],
  vwater: [[HOUSE, HOUSE, HOUSE, TREE], [PADDY]],
  vmarket: [[HOUSE, PADDY]],
  vpagoda: [[LANTERN, HOUSE]],
  vred: [[HOUSE, LANTERN]],
  vbuffalo: [[TREE, PADDY]],
  vbuds: [[TREE, TREE, LANTERN]],
  vkumquat: [[TREE, TREE, TREE]],
  vneu: [[TREE, LANTERN]],
  vbanhchung: [[LANTERN, PADDY]],
  vfeast: [[LANTERN, PADDY], [HOUSE], [HOUSE]],
  vgoat: [[LANTERN, LANTERN, LANTERN]],
  vlotus: [[PADDY, TREE]],
  vpuppets: [[PADDY, LANTERN]],
  vwish: [[PADDY, PADDY, LANTERN]],
  vgate: [[ROAD, ROAD]],
  vstage: [[HOUSE, HOUSE, HOUSE, LANTERN]],
  vwrestle: [[HOUSE, HOUSE, HOUSE, PADDY]],
  vchess: [[HOUSE, HOUSE, HOUSE, ROAD]],
  vscholar: [[HOUSE, LANTERN, TREE]],
  vprints: [[HOUSE, LANTERN, HOUSE]],
  vsilk: [[HOUSE, TREE, TREE]],
  vflowermarket: [[HOUSE, PADDY, TREE]],
  vnightmarket: [[HOUSE, PADDY, LANTERN]],
  vricepaper: [[HOUSE, PADDY, PADDY]],
  vbaichoi: [[TREE, HOUSE, LANTERN]],
  vincense: [[TREE, LANTERN, TREE]],
  vplough: [[TREE, PADDY, PADDY]],
  vkiln: [[PADDY, PADDY, HOUSE]],
  vonepillar: [[PADDY, TREE, HOUSE]],
  vstorks: [[PADDY, TREE, TREE]],
  vtower: [[LANTERN, HOUSE, HOUSE]],
  vbell: [[LANTERN, HOUSE, LANTERN]],
  vlion: [[LANTERN, LANTERN, LANTERN, HOUSE]],
  vdragon: [[LANTERN, LANTERN, LANTERN, LANTERN]],
  vpho: [[ROAD, HOUSE, PADDY]],
  vbus: [[ROAD, HOUSE, ROAD]],
  vwedding: [[HOUSE, LANTERN, LANTERN]],
  vcatchgoat: [[LANTERN, LANTERN, LANTERN, TREE]],
  vflowerbikes: [[ROAD, TREE, TREE]],
  vcross: [[ROAD], [ROAD], [ROAD], [ROAD], [ROAD]],
};
test('every riddle leads to its wonder', () => {
  const left = new Set(VWONDERS.map((w) => w.id));
  for (const [id, [own, ...near]] of Object.entries(RIDDLES)) {
    const town = village(5),
      flat = (j) => j >= 0 && town.land.kind[j] === 'flat',
      at = find(town, 'flat', (i) => town.grid[i].near.every(flat));
    for (const mat of own) assert.ok(town.place(at, mat), id);
    near.forEach((mats, k) => mats.forEach((mat) => town.place(town.grid[at].near[k], mat)));
    assert.ok(town.found.has(id), id);
    left.delete(id);
  }
  for (const [id, land, mats] of [
    ['vgolden', 'peak', [PADDY, PADDY]],
    ['vhilltemple', 'peak', [HOUSE, LANTERN]],
    ['vtiledbridge', 'river', [TREE, HOUSE]],
    ['vfloating', 'river', [HOUSE, PADDY]],
    ['vcloud', 'peak', [HOUSE, HOUSE]],
    ['vrong', 'peak', [TREE, HOUSE]],
    ['vnemcon', 'peak', [PADDY, LANTERN]],
    ['vwaterwheel', 'river', [TREE, PADDY]],
    ['vmonkeybridge', 'river', [TREE, TREE]],
    ['vbaskets', 'river', [PADDY, TREE]],
    ['vcarp', 'river', [LANTERN, PADDY]],
    ['vrace', 'river', [LANTERN, LANTERN, LANTERN]],
    ['vplum', 'peak', [TREE, TREE]],
    ['vhillmarket', 'peak', [PADDY, HOUSE]],
    ['vgongs', 'peak', [TREE, LANTERN]],
    ['vflowerboat', 'river', [LANTERN, TREE]],
    ['vquanho', 'river', [LANTERN, HOUSE]],
  ]) {
    const town = village(HILLY),
      at = find(town, land);
    for (const mat of mats) assert.ok(town.place(at, mat), id);
    assert.ok(town.found.has(id), id);
    left.delete(id);
  }
  for (const [id, mat, edge] of [
    ['vhedge', TREE, true],
    ['vrice', PADDY, false],
  ]) {
    const town = village(5),
      fits = (i) => i >= 0 && town.land.kind[i] === 'flat' && (!edge || town.grid[i].near.includes(-1)),
      group = [find(town, 'flat', (i) => fits(i) && town.grid[i].near.some(fits))];
    for (let k = 0; group.length < 3; k++)
      for (const j of town.grid[group[k]].near) if (fits(j) && !group.includes(j)) group.push(j);
    for (const i of group.slice(0, 3)) town.place(i, mat);
    assert.ok(town.found.has(id), id);
    left.delete(id);
  }
  {
    // a bridge, and a house wherever the road comes off it
    const town = village(5),
      at = find(
        town,
        'river',
        (i) => town.grid[i].near.filter((j) => j >= 0 && town.land.kind[j] === 'flat').length > 1,
      );
    town.place(at, ROAD);
    for (const j of town.grid[at].near) if (j >= 0 && town.land.kind[j] === 'flat') town.place(j, HOUSE);
    assert.ok(town.found.has('vbanks'));
    left.delete('vbanks');
  }
  {
    // a tea stall by the road is where they get down, and only next door to somebody's house
    const town = village(5),
      at = find(town, 'flat', (i) => town.grid[i].near.every((j) => j >= 0 && town.land.kind[j] === 'flat'));
    town.place(at, ROAD);
    town.place(at, HOUSE);
    assert.ok(!town.found.has('vhome'));
    town.place(town.grid[at].near[0], HOUSE);
    assert.ok(town.found.has('vhome'));
    left.delete('vhome');
  }
  assert.ok(dream(3, VILLAGE).found.has('vmidnight'));
  left.delete('vmidnight');
  assert.deepEqual([...left], []);
  const ids = VWONDERS.map((w) => w.id);
  assert.equal(new Set(ids).size, 63);
  for (const w of WONDERS) assert.ok(!ids.includes(w.id), `${w.id} is a stamp of Christmas already`);
});

test('most things can become something else, and one thing seldom comes from many places', () => {
  const made = {};
  for (const rows of Object.values(MIXES))
    for (const [now, row] of Object.entries(rows)) {
      const out = row.filter((x) => typeof x === 'string');
      for (const x of out) made[x] = (made[x] ?? 0) + 1;
      // whatever stands alone takes at least three of the five
      if (now && (MIXES.flat[''].includes(now) || ['vhillhouse', 'vhillwood', 'vterrace'].includes(now)))
        assert.ok(row.filter((x) => typeof x === 'string').length >= 3, now);
    }
  for (const [x, n] of Object.entries(made)) assert.ok(n <= 5, `${n} things turn into ${x}`);
  assert.ok(Object.keys(made).length > 85);
});

// The shortest way to build each thing there is, on each kind of ground.
const WAYS_TO = Object.entries(MIXES).flatMap(([land, rows]) => {
  const ways = new Map([['', []]]);
  for (const [now, mats] of ways)
    rows[now].forEach((next, mat) => typeof next === 'string' && !ways.has(next) && ways.set(next, [...mats, mat]));
  return [...ways].map(([now, mats]) => ({ land, now, mats }));
});

test('every combination can be built, and every refusal says why in all three languages', () => {
  assert.equal(WAYS_TO.length, Object.values(MIXES).flatMap(Object.keys).length, 'something can never be built');
  const plots = Object.fromEntries(Object.keys(MIXES).map((land) => [land, find(village(HILLY), land)]));
  let built = 0,
    refused = 0;
  for (const { land, now, mats } of WAYS_TO)
    MIXES[land][now].forEach((next, mat) => {
      const town = village(HILLY),
        at = plots[land],
        said = `${land}: ${mats}, then ${mat}`;
      for (const m of mats) assert.ok(town.place(at, m), said);
      const was = structuredClone(town.cells[at]);
      assert.equal(was?.kind ?? '', now, said);
      if (typeof next === 'string') {
        assert.equal(why(town, at, mat), null, said);
        assert.ok(town.place(at, mat), said);
        assert.equal(town.cells[at].kind, next, said);
        built++;
      } else {
        const line = why(town, at, mat);
        assert.equal(VILLAGE_VOICE.lines[line]?.filter(Boolean).length, 3, said);
        assert.ok(!town.place(at, mat), said);
        assert.deepEqual(town.cells[at], was, said);
        refused++;
      }
    });
  assert.ok(built > 200 && refused > 200, `${built} and ${refused}`);
});

test('all five can be put down wherever there is room, but for a road up the hill', () => {
  for (const [land, rows] of Object.entries(MIXES))
    for (const mat of [HOUSE, TREE, PADDY, LANTERN, ROAD])
      assert.equal(typeof rows[''][mat], land === 'peak' && mat === ROAD ? 'number' : 'string', `${land} ${mat}`);
});

test('the second thing built on a plot nearly always makes something new, and the third mostly does', () => {
  const made = (builds) => {
    const to = WAYS_TO.filter((w) => w.mats.length === builds).flatMap(({ land, now }) =>
      // the hill and the river take no road on top of anything
      MIXES[land][now].filter((_, mat) => land === 'flat' || mat !== ROAD),
    );
    return to.filter((x) => typeof x === 'string').length / to.length;
  };
  assert.ok(made(1) > 0.9, `second: ${made(1)}`);
  assert.ok(made(2) > 0.5, `third: ${made(2)}`);
});

test('what the hints promise is so', () => {
  const town = village(5),
    inner = (i) => town.grid[i].near.every((j) => j >= 0 && town.land.kind[j] === 'flat'),
    at = find(town, 'flat', inner),
    beside = (mat, times = 1) => {
      const t = village(5);
      for (const i of [at, t.grid[at].near[0]]) for (let k = 0; k < times; k++) t.place(i, mat);
      return [at, t.grid[at].near[0]].map((i) => t.look.looks[i]);
    };
  assert.match(VHINTS[14], /two lanterns.*Peach trees and Tết poles do the same/);
  for (const looks of [beside(LANTERN), beside(TREE, 2)]) assert.notEqual(looks[0], looks[1]);
  const poles = village(5);
  for (const i of [at, poles.grid[at].near[0]]) for (const mat of [TREE, LANTERN]) poles.place(i, mat);
  assert.equal(poles.look.looks[at], 'vneu');
  assert.notEqual(poles.look.looks[poles.grid[at].near[0]], 'vneu');
  // "Things turn out differently there": nothing but the road's own bridge starts out as it would on level ground
  for (const land of ['peak', 'river'])
    for (const mat of [HOUSE, TREE, PADDY, LANTERN]) assert.notEqual(MIXES[land][''][mat], MIXES.flat[''][mat]);
  // the lion waits for a communal house
  assert.ok(!doings(16, ['vhouse', 'vmarket']).has('lion'));
  assert.ok(doings(16, ['vdinh']).has('lion'));
});

test('a village comes out of its link as it went in, and no Christmas town does as one', () => {
  for (let seed = 1; seed < 30; seed++) {
    const town = dream(seed * 977, VILLAGE),
      link = encode(town, { to: 'Mẹ', from: 'Hiếu', msg: 'Chúc mừng năm mới!', way: 'nhà mình' }),
      gift = decode(link),
      back = new Town(gift.seed, gift.taps, gift.edition, gift.called, gift.own);
    assert.match(link, /^#z=/);
    assert.equal(back.name, town.name);
    assert.deepEqual(back.look.looks, town.look.looks);
    assert.deepEqual([...back.found.keys()], [...town.found.keys()]);
    assert.equal(gift.card.msg, 'Chúc mừng năm mới!');
  }
  assert.match(encode(dream(3, 5), { to: '', from: '', msg: '' }), /^#y=/);
});

test('a link of an edition still to come is told from a broken one', () => {
  const link = encode(dream(3, VILLAGE), { to: '', from: '', msg: '' });
  assert.ok(
    !openLink(link).gift,
    'the village is not finished, and opens only where it is being tried: test/trying.test.mjs',
  );
  assert.ok(!newer(link));
  assert.ok(newer(link.replace('#z=', '#a=')));
  for (const old of ['t', 'w', 'v']) assert.ok(!newer(link.replace('#z=', `#${old}=`)), old);
  assert.ok(!newer('#nonsense'));
});

test('a name is kept in the language that it was written in', () => {
  const all = [0, 1, 2].map((tongue) => new Set([...Array(4000).keys()].map((k) => nameOf(call(k / 4000, tongue)))));
  assert.deepEqual(
    all.map((s) => s.size),
    [100, 100, 80],
  );
  for (const s of all) for (const name of s) assert.ok(name.length <= 20, name);
  assert.match([...all[1]].join(''), /^[\u4e00-\u9fff]+$/);
  assert.ok(call(0.9999, 2) < 65536);
});

test('a game is the whole of New Year’s Eve: from 00:00 to midnight, half an hour and one line of the countdown to a build', () => {
  const { clock } = VILLAGE_EDITION,
    town = village(5),
    fill = ([key, vars]) => key.replace(/\{(\w+)\}/g, (_, k) => vars[k]),
    at = (n) => `${String(n >> 1).padStart(2, '0')}:${n % 2 ? '30' : '00'}`,
    { taps } = dream(5, VILLAGE);
  assert.equal(taps.length, 48);
  const told = new Set();
  for (let n = 0; n <= 48; n++) {
    if (n) assert.ok(town.place(...taps[n - 1]));
    assert.equal(hourOf(town), n / 2);
    assert.equal(clock.lamps(town), Math.floor(n / 2), 'a lantern for every hour that is over');
    assert.equal(clock.light(town), n / 48);
    assert.equal(fill(clock.date(town, true)), n < 48 ? `${at(n)}, New Year's Eve` : "00:00, New Year's Day");
    for (const line of [clock.date(town, true), clock.left(48 - n)])
      if (line[0]) assert.ok(VILLAGE_VOICE.lines[line[0]], `in every language: ${line[0]}`);
    told.add(fill(clock.left(48 - n)));
    assert.deepEqual(clock.brief(48 - n), clock.left(48 - n));
  }
  assert.equal(told.size, 49, 'never the same twice');
  assert.deepEqual(
    [48, 47, 4, 3, 2, 1, 0].map((n) => fill(clock.left(n))),
    [
      '24 hours to midnight',
      '23½ hours to midnight',
      '2 hours to midnight',
      '1½ hours to midnight',
      'One hour to midnight',
      'Half an hour to midnight',
      '',
    ],
  );
});

test('the night has no moon and is never pitch dark, and the sun is up in the day', () => {
  const { scene } = VILLAGE_EDITION,
    at = (h) => scene.light(h / 24),
    bright = ({ sunCol, ambS }) => [...sunCol, ...ambS].reduce((a, b) => a + b);
  assert.equal(scene.moon, false);
  for (const h of [0, 1, 3, 20, 22, 24]) assert.ok(at(h).night > 0.6 && scene.starry(at(h)), `stars at ${h}`);
  for (const h of [7, 9, 12, 15, 17]) assert.ok(at(h).night < 0.35 && !scene.starry(at(h)), `daylight at ${h}`);
  for (let h = 0; h < 6; h += 0.5) assert.ok(bright(at(h)) >= bright(at(24)), `enough to build by at ${h}`);
});

test('lanterns hang round the edge before anything is built, and after dark one kite is up with a light on its string', () => {
  const about = (town) => {
    const acts = new Map(),
      w = { plots: town.grid.map(() => ({ facing: 0 })), stock: (name) => name };
    villageLife({ w }, town, (key, make) => acts.set(key, make));
    return acts;
  };
  for (const seed of [2, 5, HILLY]) {
    const town = village(seed),
      acts = about(town),
      { cast, lights } = acts.get(`edge${seed}`)(),
      lit = [];
    lights(0, (x, z) => lit.push([x, z]));
    assert.deepEqual([...acts.keys()], [`edge${seed}`], 'and nobody is about yet');
    assert.ok(cast.length > 7 && lit.length === cast.length, `${cast.length} lanterns, ${lit.length} lights`);
    for (const { move } of cast) {
      const [x, y, z] = move(3).slice(9);
      assert.ok(
        y > town.land.at(x, z) + 1 && Math.hypot(x, z) * town.scale < 9,
        'over the ground, and inside the glass',
      );
    }
  }
  let nights = 0;
  for (let seed = 1; seed < 30; seed++) {
    const { taps } = dream(seed, VILLAGE);
    for (const n of [26, 44]) {
      const town = village(seed, taps.slice(0, n)),
        kites = [...about(town).keys()].filter((key) => key.startsWith('kite')),
        lit = kites.filter((key) => key.endsWith(':lit'));
      if (fieldsOf(town).length < 2) assert.deepEqual(kites, [], 'no kite without the fields');
      else if (n === 26) assert.equal(lit.length, 0);
      else if (kites.length) assert.deepEqual([kites.length, lit.length], [1, 1], `${++nights}`);
    }
  }
  assert.ok(nights > 0);
});

test('what goes on, at its hour, and only where there is something for it', () => {
  const all = ['vbanhchung', 'vmarket', 'vhouse', 'vred', 'vdinh', 'vpagoda', 'vlantern'],
    at = (hour, kinds = all) => [...doings(hour, kinds).keys()].sort(),
    bands = [
      ['fire'],
      ['setup'],
      ['busy', 'couplets'],
      ['busy', 'hang', 'sweep'],
      ['meal'],
      ['lion'],
      ['families'],
      ['crackers', 'incense'],
    ];
  // every build of the day, from 00:00 on
  for (let h = 0; h < 24; h += 0.5) {
    assert.deepEqual(at(h), bands[Math.floor(h / 3)], `at ${h}`);
    assert.deepEqual(at(h, [null, 'vbamboo']), []);
  }
  assert.deepEqual(at(24), bands[7], 'and on into the new year');
  assert.deepEqual(at(16, ['vhouse', 'vmarket']), [], 'no lion before there is a communal house');
});

test('a hint that tells the time is right about it', () => {
  const hour = (words) => +Object.keys(VHINTS).find((n) => VHINTS[n] === words) / 2,
    on = (h) => [...doings(h, ['vdinh', 'vhouse']).keys()];
  assert.equal(24 - hour('Six hours to go, and the lanterns are lit.'), 6);
  assert.equal(24 - hour('Two hours to go. The incense is lit.'), 2);
  assert.ok(on(hour('Two hours to go. The incense is lit.')).includes('incense'));
  assert.ok(hour('The lion dance goes out at three, if there is a communal house to start from.') < 15);
  assert.ok(on(15).includes('lion') && !on(14.5).includes('lion'));
});

test('the village plays Xuân Đã Về: a bar for every hour, two beats each, and the carol is as it was afterwards', () => {
  song.tune(CAROL_TUNE);
  const carol = { bars: song.BARS, cuts: song.CUTS, bar: song.BAR };
  song.tune(SPRING_TUNE);
  try {
    assert.equal(song.BARS.length, 24);
    assert.equal(song.BAR, song.BEAT * 2);
    for (const { notes } of song.BARS) {
      let at = 0;
      for (const [n, from, beats] of notes) {
        assert.equal(from, at, 'no gap, and no note over another');
        at += beats;
        assert.ok([0, 2, 4, 5, 7, 9, 11].includes(n % 12), `${n} is not in the song`);
      }
      assert.equal(at, 2);
    }
    // "(Xuân đã) về, xuân đã về, kìa bao ánh xuân về tràn lan mênh mang", and the last bar leads round into it
    const notes = song.BARS.flatMap((b) => b.notes.map(([n]) => n));
    assert.deepEqual(
      [...notes.slice(-2), ...notes.slice(0, 13)],
      [64, 67, 60, 64, 67, 60, 64, 67, 72, 67, 64, 67, 72, 72, 72],
    );
    // whoever joins in stops at the end of a line, and never on the two notes that lead into the next
    for (let pos = 0; pos < 60; pos += 0.25) {
      const [from, to] = song.plan(pos);
      assert.ok(from >= pos && to - from >= 1 && to - pos <= 13, `${pos}: ${from} to ${to}`);
      assert.ok(song.CUTS.includes(to % 24), `${pos} stops at ${to}`);
    }
  } finally {
    song.tune(CAROL_TUNE);
  }
  assert.deepEqual({ bars: song.BARS, cuts: song.CUTS, bar: song.BAR }, carol);
});

test('the road is a dirt road: carts on it, and nothing about a train in any language', () => {
  const said = JSON.stringify([VILLAGE_VOICE.lines, VILLAGE_VOICE.quips]).replaceAll('"train":', '');
  assert.doesNotMatch(said, /\btrains?\b|railway|(?<!\p{L})(tàu|ga)(?!\p{L})|火车|列车|choo choo/iu);
  const town = dream(3, VILLAGE);
  for (const l of ['en', 'zh', 'vi'])
    for (const s of ideas(town, l)) assert.doesNotMatch(s, /\btrains?\b|(?<!\p{L})(tàu|ga)(?!\p{L})|火车|列车/iu, s);
});

test('rice on the hill is cut into it: level fields that never stand out from the slope, with the hill still there around them', () => {
  const SIZE = 1.17,
    STEP = 0.15;
  let most = 0;
  for (const seed of [3, 7, 11, 19]) {
    const town = village(seed),
      { peaks, source } = town.land;
    for (const i of peaks) town.place(i, PADDY);
    const patch = patches(town);
    for (const i of peaks) {
      const g = town.grid[i],
        base = town.land.h[i],
        b = new Builder(),
        ground = (x, z) => (town.land.at(g.c[0] + x * SIZE, g.c[1] + z * SIZE) - base) / SIZE;
      MODELS.vterrace(b, {
        r: rng(i),
        q: rng(i),
        poly: g.poly.map((p) => [(p[0] - g.c[0]) / SIZE, (p[1] - g.c[1]) / SIZE]),
        first: i === peaks[0],
        spring: i === source,
        aim: { ry: 0 },
        place: [g.c[0] / SIZE, g.c[1] / SIZE, base / SIZE],
        ground,
        patch: (x, z) => patch(g.c[0] + x * SIZE, g.c[1] + z * SIZE) / SIZE,
      });
      const levels = new Set();
      let hill = 0,
        rice = 0;
      for (let k = 0; k < b.d.length; k += 11 * 3) {
        const p = [0, 1, 2].map((v) => b.d.slice(k + v * 11, k + v * 11 + 3)),
          area = Math.abs((p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) - (p[1][2] - p[0][2]) * (p[2][0] - p[0][0])) / 2;
        assert.ok(p.flat().every(Number.isFinite));
        if (b.d[k + 9] === MAT.ground) hill += area;
        if (b.d[k + 9] !== MAT.water) continue;
        rice += area;
        const y = p.map((v) => v[1]);
        for (const [x, h, z] of p) assert.ok(h < ground(x, z) + 0.16, `seed ${seed}: a field stands out from the hill`);
        if (Math.max(...y) - Math.min(...y) < 1e-6) levels.add(Math.round(((y[0] + base / SIZE) / STEP) * 1000) / 1000);
      }
      assert.ok(hill > rice, `seed ${seed}: there is no hill left on plot ${i}`);
      for (const l of levels) assert.ok(Math.abs(l - Math.round(l)) < 0.01, `seed ${seed}: a field at ${l}`);
      most = Math.max(most, levels.size);
    }
  }
  assert.ok(most > 1, 'no flooded fields at all');
});

test('one plot of road is a road already, and it turns towards what is next door', () => {
  for (let seed = 1; seed < 40; seed++) {
    const town = village(seed),
      i = find(town, 'flat', (k) => town.grid[k].near.every((j) => j >= 0 && town.land.kind[j] === 'flat'));
    town.place(i, ROAD);
    assert.equal(roads(town).get(i).sides.length, 2);
    for (const s of [0, 1, 2, 3]) {
      const next = village(seed, town.taps);
      next.place(next.grid[i].near[s], HOUSE);
      assert.ok(roads(next).get(i).sides.includes(s), `seed ${seed}: the road goes past the house at ${s}`);
    }
    const [walk] = walks(town),
      { at, length } = stroll(walk.pts);
    let [x, z] = at(0);
    for (let s = 0; s <= length; s += 0.05) {
      const [u, v] = at(s);
      assert.ok(Math.hypot(u - x, v - z) < 0.12, `seed ${seed}: a jump at ${s}`);
      [x, z] = [u, v];
    }
  }
});

test('a road on the edge stays in the village', () => {
  const MIDDLE = rgb('#c4a065');
  let edges = 0;
  for (let seed = 1; seed < 40; seed++) {
    const land = village(seed).land.kind,
      plots = village(seed).grid.flatMap((g, i) => (land[i] === 'flat' && g.near.includes(-1) ? [i] : []));
    // each of them alone, and then with road all along the edge
    for (const taps of [...plots.map((i) => [i]), plots]) {
      const town = village(seed);
      for (const i of taps) town.place(i, ROAD);
      for (const [i, { sides, pairs }] of town.look.track) {
        for (const s of [...sides, ...pairs.flat()])
          assert.ok(s === null || town.grid[i].near[s] >= 0, `seed ${seed}: the road leaves the village at plot ${i}`);
        edges++;
      }
      // and the strip between the two ruts is not drawn across the edge either
      const b = new Builder(),
        strip = [];
      lanes(b, town);
      for (let k = 0; k < b.d.length; k += 11)
        if (MIDDLE.every((c, n) => Math.abs(b.d[k + 6 + n] - c) < 1e-4)) strip.push([b.d[k], b.d[k + 2]]);
      assert.ok(strip.length);
      for (const i of taps)
        town.grid[i].near.forEach((j, s) => {
          if (j >= 0) return;
          const [x, z] = sideMid(town.grid[i].poly, s),
            far = Math.min(...strip.map((p) => Math.hypot(p[0] - x, p[1] - z)));
          assert.ok(far > 0.25, `seed ${seed}: the road goes over the edge of plot ${i}, ${far}`);
        });
    }
  }
  assert.ok(edges > 500);
});

test('a road at the foot of the hill turns up it, and the steps end at the door of whatever is there', () => {
  let bare = 0,
    built = 0,
    far = 0,
    passing = 0;
  const up = ({ grid, land, look }, i) =>
    look.track
      .get(i)
      .sides.map((s) => grid[i].near[s])
      .filter((j) => land.kind[j] === 'peak');
  const doorstep = (town, j, said) => {
    const [c] = arrivals(town).climbs.filter((c) => c.goal === j);
    assert.ok(c, `${said}: no way up to ${j}`);
    town.land.built = town.land.peaks.filter((p) => town.cells[p]);
    const b = new Builder(),
      at = town.grid[j].c,
      to = town.holiday.scene.aim(town, j),
      l = Math.hypot(to[0] - at[0], to[1] - at[1]);
    drawWays(b, town);
    // the last step is in front of the door, and about as high: a little above it where the path comes round from further up
    const step = [0, 1].map((k) => at[k] + ((to[k] - at[k]) / l) * 0.92);
    let gap = 9;
    for (let k = 0; k < b.d.length; k += 11)
      if (Math.abs(b.d[k + 1] - town.land.h[j]) < 0.25)
        gap = Math.min(gap, Math.hypot(b.d[k] - step[0], b.d[k + 2] - step[1]));
    assert.ok(gap < 0.4, `${said}: the steps end ${gap} from the door of ${j}`);
  };
  for (let seed = 1; seed < 40; seed++) {
    const { grid, land } = village(seed);
    grid.forEach(({ near }, i) => {
      const hills = near.filter((j) => land.kind[j] === 'peak' && j !== land.source);
      if (land.kind[i] !== 'flat' || !hills.length) return;
      const town = village(seed);
      town.place(i, ROAD);
      assert.equal(up(town, i).length, 1, `seed ${seed}: the road at ${i} goes past the hill`);
      assert.ok(arrivals(town).climbs[0].top, 'nothing at the top of the path');
      bare++;
      for (const j of hills) {
        const next = village(seed);
        next.place(i, ROAD);
        next.place(j, HOUSE);
        assert.deepEqual(up(next, i), [j], `seed ${seed}: the road at ${i} goes past the house at ${j}`);
        doorstep(next, j, `seed ${seed}, ${i}`);
        built++;
      }
      for (const j of grid[hills[0]].near.filter((j) => land.kind[j] === 'peak' && !near.includes(j))) {
        if (j === land.source || hills.length > 1 || hills[0] === land.peaks[0]) continue;
        const next = village(seed);
        next.place(i, ROAD);
        next.place(j, HOUSE);
        doorstep(next, j, `seed ${seed}, ${i}, further up`);
        far++;
      }
      // a road that only passes by gets a turning
      const through = [0, 1].find((s) => [s, s + 2].every((t) => near[t] >= 0 && land.kind[near[t]] === 'flat'));
      if (through === undefined) return;
      const long = village(seed),
        row = [i, near[through], near[through + 2]];
      for (const j of row) long.place(j, ROAD);
      long.place(hills[0], HOUSE);
      assert.equal(row.filter((k) => up(long, k).includes(hills[0])).length, 1, `seed ${seed}: ways up to ${hills[0]}`);
      passing++;
    });
  }
  assert.ok(bare > 100 && built > 100 && far > 20 && passing > 20, `${bare}, ${built}, ${far}, ${passing}`);
});

test('every road is there for something: each end of it arrives at a door, up the hill, or at a small place of its own', () => {
  const places = new Set();
  let doors = 0;
  for (let seed = 1; seed < 90; seed++) {
    // whole villages with roads all over them, and not only where the dice would put them
    const town = village(seed),
      r = rng(seed * 31);
    for (let k = 0; k < 44; k++)
      town.place(Math.floor(r() * town.grid.length), r() < 0.35 ? ROAD : Math.floor(r() * 4));
    const { grid, cells, land } = town,
      { track } = town.look,
      to = arrivals(town);
    for (const [i, { sides }] of track)
      for (const s of sides) {
        const j = grid[i].near[s],
          said = `seed ${seed}: the road at ${i} goes nowhere at side ${s}, towards ${cells[j]?.kind}`;
        if (track.get(j)?.sides.includes(grid[j].near.indexOf(i))) continue;
        const here = (e) => e.road === i && e.side === s;
        const all = [
          to.doors.get(j)?.road === i,
          ...to.climbs.filter(here).map((c) => c.goal >= 0 || c.top),
          ...to.ends.filter(here).map((e) => e.place),
        ].filter(Boolean);
        if (!all.length && land.kind[i] === 'river') continue; // a bridge up against what was there already
        assert.equal(all.length, 1, said);
      }
    for (const { place } of to.ends) places.add(place);
    for (const { top, goal, way } of to.climbs) {
      if (top) places.add(top);
      for (const p of way) assert.ok(!cells[p], 'a path through what stands there');
      if (goal >= 0) assert.ok(cells[goal] && !['vterrace', 'vgolden', 'vhillwood'].includes(cells[goal].kind));
    }
    const goals = to.climbs.map((c) => c.goal).filter((g) => g >= 0);
    assert.equal(new Set(goals).size, goals.length, 'two flights of steps to one door');
    // a door beside a road looks out on it, and on nothing else
    for (const [j, { road, side }] of to.doors) {
      assert.equal(grid[j].near[side], road);
      assert.deepEqual(
        [0, 1, 2, 3].filter((s) => town.holiday.scene.side(town, j, s).road),
        [side],
      );
      doors++;
    }
    const b = new Builder();
    town.land.built = land.peaks.filter((p) => cells[p]);
    drawWays(b, town);
    assert.ok(b.d.every(Number.isFinite), `seed ${seed}`);
  }
  assert.ok(doors > 200, `${doors}`);
  assert.equal(places.size, 11, [...places].join());
});

test('the rock under a house on the hill reaches the ground all the way round, however steep it is', () => {
  for (const steep of [0, 0.5, 1, 2, 3])
    for (const ry of [0, 0.8, 2.5]) {
      const b = new Builder(),
        ground = (x, z) => Math.max(-6, -steep * Math.max(0, Math.hypot(x + 0.4, z) - 0.7));
      b.at(0, 0, 0, () => ledge(b, { aim: { ry }, ground }, 1.7, 1.45), { ry });
      const low = new Map();
      for (let k = 0; k < b.d.length; k += 11) {
        const [x, y, z] = b.d.slice(k, k + 3),
          at = Math.round(Math.atan2(z, x) * 20);
        if (Math.hypot(x, z) > 0.9 && y < (low.get(at)?.[1] ?? 9)) low.set(at, [x, y, z]);
      }
      const feet = [...low.values()].filter(([, y]) => y < -0.3);
      assert.ok(feet.length >= 7, `${feet.length} corners`);
      for (const [x, y, z] of feet) assert.ok(y < ground(x, z), `steep ${steep}: it hangs ${y - ground(x, z)} clear`);
    }
});

test('a sign or a milestone stands by the road only now and then', () => {
  const plain = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => paint('vroad', v));
  assert.equal(new Set(plain.map((p) => JSON.stringify([...p]))).size, 3);
});

test('roads side by side join, whatever their number, and everybody can walk them', () => {
  for (let seed = 1; seed < 40; seed++) {
    const town = dream(seed, VILLAGE),
      track = town.look.track;
    for (const [i, t] of track) {
      assert.ok(t.sides.length >= 2 && new Set(t.sides).size === t.sides.length, `seed ${seed}, plot ${i}: ${t.sides}`);
      for (const s of t.sides) assert.ok(t.pairs.some((p) => p.includes(s)));
    }
    const all = walks(town);
    assert.ok(all.length > 0);
    for (const { pts } of all) assert.ok(pts.flat().every(Number.isFinite));
    assert.deepEqual(town.look.lines, []);
  }
});

// What a model is made of: how much of each colour there is to see, out of 1.
function paint(look, v = 0) {
  const b = new Builder(),
    add = () => {};
  MODELS[look](b, {
    r: rng(4),
    q: rng(5),
    n: 1,
    v,
    poly: [
      [-0.85, -0.85],
      [0.85, -0.85],
      [0.85, 0.85],
      [-0.85, 0.85],
    ],
    sides: [0, 1, 2, 3].map(() => ({ kind: null, home: false, wall: 0, water: false, road: false })),
    front: 2,
    aim: { ry: 0 },
    place: [0, 0, 0],
    ground: () => 0,
    patch: () => 0.5,
    free: () => true,
    track: [
      [
        [-0.85, 0],
        [0, 0],
        [0.85, 0],
      ],
    ],
    flow: [
      [0, -0.85],
      [0, 0],
      [0, 0.85],
    ],
    light: add,
    smoke: add,
    part: (fn) => fn(b),
  });
  const out = new Map();
  let all = 0;
  for (let k = 0; k < b.d.length; k += 33) {
    const [p, q, o] = [0, 11, 22].map((i) => b.d.slice(k + i, k + i + 3)),
      [u, w] = [q, o].map((c) => c.map((x, i) => x - p[i])),
      area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]),
      col = b.d.slice(k + 6, k + 9).map((x) => Math.round(x * 12));
    assert.ok(Number.isFinite(area), `${look}: ${p}`);
    out.set(`${col}`, (out.get(`${col}`) ?? 0) + area);
    all += area;
  }
  return new Map([...out].map(([c, a]) => [c, a / all]));
}
const alike = (a, b) => [...a].reduce((s, [c, x]) => s + Math.min(x, b.get(c) ?? 0), 0);

test('no two kinds of home look alike, and neither do two of the same kind in a row', () => {
  const homes = ['vhouse', 'vcourt', 'vred', 'vgarden', 'vteahouse', 'vprints', 'vstation', 'vhillhouse', 'vstilts'];
  for (const a of homes)
    for (const b of homes)
      if (a < b) assert.ok(alike(paint(a), paint(b)) < 0.55, `${a} and ${b}: ${alike(paint(a), paint(b))}`);
  for (const [look, n] of Object.entries({
    vhouse: 4,
    vcourt: 2,
    vgarden: 2,
    vteahouse: 2,
    vstation: 2,
    vhillhouse: 2,
    vstilts: 2,
    vhillwood: 2,
    vbamboo: 3,
    vpeach: 3,
    vpaddy: 3,
    vlantern: 4,
  }))
    for (let v = 1; v < n; v++) assert.ok(alike(paint(look, v - 1), paint(look, v)) < 0.9, `${look} ${v - 1} and ${v}`);
});

test('whatever takes one or two builds never looks like the last one built', () => {
  const look = { rail: 'vroad', station: 'vstation' },
    same = [];
  for (const { now, mats } of WAYS_TO)
    if ((mats.length === 1 || mats.length === 2) && !['rail', 'trestle'].includes(now))
      for (let v = 1; v < 4; v++) {
        const [a, b] = [v - 1, v].map((n) => paint(look[now] ?? now, n));
        if (alike(a, b) >= 0.9) same.push(`${now} ${v - 1} and ${v}: ${alike(a, b).toFixed(2)}`);
      }
  assert.deepEqual(same, []);
  // what is at the ends of one road is not at the ends of the next
  const pair = village(5),
    apart = pair.grid.flatMap(({ near }, i) =>
      [i, ...near].every((j) => j >= 0 && pair.land.kind[j] === 'flat') ? [i] : [],
    );
  for (const i of [apart[0], apart.at(-1)]) pair.place(i, ROAD);
  assert.equal(new Set(arrivals(pair).ends.map((e) => e.place)).size, 4);
  // a bridge is drawn with the road, and the second of them is red
  const town = village(HILLY),
    red = (t) => {
      const b = new Builder();
      lanes(b, t);
      let n = 0;
      for (let k = 0; k < b.d.length; k += 11) if (b.d[k + 6] > 3 * b.d[k + 7] && b.d[k + 6] > 0.3) n++;
      return n;
    },
    [one, two] = town.grid.flatMap((_, i) => (town.land.kind[i] === 'river' ? [i] : []));
  town.place(one, ROAD);
  assert.equal(red(town), 0);
  town.place(two, ROAD);
  assert.ok(red(town) > 100);
});

test('the next house gets the next look, and keeps it whatever is built afterwards', () => {
  const town = village(5),
    flat = town.grid.flatMap((_, i) => (town.land.kind[i] === 'flat' ? [i] : [])).slice(0, 6);
  for (const i of flat) town.place(i, HOUSE);
  assert.deepEqual(
    flat.map((i) => town.cells[i].v),
    [0, 1, 2, 3, 4, 5],
  );
  town.place(flat[1], TREE);
  town.place(flat[0], HOUSE);
  assert.deepEqual(
    flat.slice(2).map((i) => town.cells[i].v),
    [2, 3, 4, 5],
  );
  const again = village(5, town.taps);
  assert.deepEqual(again.cells, town.cells);
  town.undo();
  assert.deepEqual(town.cells[flat[0]], { kind: 'vhouse', n: 1, day: 1, v: 0 });
});

test('the second of a kind beside the first is never more of the same', () => {
  for (const [kind, others] of Object.entries(TOGETHER)) {
    const looks = [kind, ...others].map((l) => paint(l));
    looks.forEach((a, i) =>
      looks.slice(i + 1).forEach((b) => assert.ok(alike(a, b) < 0.8, `${kind}: ${others}, ${alike(a, b)}`)),
    );
  }
  const town = village(5),
    at = find(town, 'flat', (i) => town.grid[i].near.every((j) => j >= 0 && town.land.kind[j] === 'flat'));
  for (const i of [at, ...town.grid[at].near.slice(0, 2)]) town.place(i, LANTERN);
  assert.deepEqual(
    [at, ...town.grid[at].near.slice(0, 2)].map((i) => town.look.looks[i]),
    ['vlantern', 'vdrums', 'vkeoquan'],
  );
});

test('two plots next door to each other share one thing, and it is drawn once', () => {
  const kinds = [
    'vhouse',
    'vcourt',
    'vpaddy',
    'vbamboo',
    'vlantern',
    'vpond',
    'vpeach',
    'vmarket',
    'vbanhchung',
    'vdinh',
  ];
  let pairs = 0;
  for (const a of kinds)
    for (const b of kinds) {
      const drawn = [meeting(a, b, true, 0), meeting(b, a, false, 0)].filter(Boolean).length;
      assert.ok(drawn < 2, `${a} and ${b} both draw it`);
      if (a <= b && (drawn || meeting(b, a, true, 0))) pairs++;
    }
  assert.ok(pairs > 30, `only ${pairs} pairs of things have anything to say to each other`);
  for (const k of kinds) assert.equal(meeting(k, null, true, 0), null);
  // nobody hangs out the washing at a pagoda
  for (const turn of [0, 1])
    assert.notEqual(meeting('vhouse', 'vpagoda', true, turn), meeting('vhouse', 'vhouse', true, turn));
  // open ground gets something from one of its neighbours, not from all of them
  assert.ok(meeting('', 'vpaddy', true, 0));
  assert.equal(meeting('', 'vpaddy', false, 0), null);
});
