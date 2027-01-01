// A Village by Midnight: its rules, its names, its links and its hours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Town, dream, WONDERS } from '../src/town.ts';
import {
  VILLAGE,
  patches,
  roads,
  stroll,
  walks,
  MIXES,
  WHY,
  VWONDERS,
  doings,
  hourOf,
  call,
  nameOf,
} from '../src/village.ts';
import { VHINTS, VILLAGE_VOICE } from '../src/villagewords.ts';
import { encode, decode, openLink, newer } from '../src/link.ts';
import { VREACT, VINDOORS } from '../src/villagelife.ts';
import { ways, ideas } from '../src/words.ts';
import * as song from '../src/song.ts';
import { MODELS } from '../src/models.ts';
import '../src/villagemodels.ts';
import { Builder, MAT } from '../src/mesh.ts';
import { rng } from '../src/grid.ts';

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
        else if (next !== '+')
          assert.ok(next in rows, `${land}: ${now} turns into ${next}, and nothing says what comes after that`);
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
    'vdrums',
    'vflowers',
    'vswing',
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
  const done = dream(3, VILLAGE);
  for (const id of ['vhome', 'vmidnight']) {
    assert.ok(done.found.has(id), id);
    left.delete(id);
  }
  assert.deepEqual([...left], []);
  const ids = VWONDERS.map((w) => w.id);
  assert.equal(new Set(ids).size, 55);
  for (const w of WONDERS) assert.ok(!ids.includes(w.id), `${w.id} is a stamp of Christmas already`);
});

test('most things can become something else, and one thing seldom comes from many places', () => {
  const made = {};
  for (const rows of Object.values(MIXES))
    for (const [now, row] of Object.entries(rows)) {
      const out = row.filter((x) => typeof x === 'string' && x !== '+');
      for (const x of out) made[x] = (made[x] ?? 0) + 1;
      // whatever stands alone takes at least three of the five
      if (now && (MIXES.flat[''].includes(now) || ['vhillhouse', 'vhillwood', 'vterrace'].includes(now)))
        assert.ok(row.filter((x) => typeof x === 'string').length >= 3, now);
    }
  assert.ok(Object.values(made).filter((n) => n > 5).length < 5, JSON.stringify(made));
  assert.ok(Object.keys(made).length > 70);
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
  assert.ok(openLink(link).gift);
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

test('the clock runs from one in the morning to midnight', () => {
  const town = village(5);
  assert.equal(hourOf(town), 1);
  let was = 1;
  for (const [cell, mat] of dream(5, VILLAGE).taps) {
    town.place(cell, mat);
    assert.ok(hourOf(town) >= was);
    was = hourOf(town);
  }
  assert.equal(was, 24);
});

test('what goes on, at its hour, and only where there is something for it', () => {
  const all = ['vbanhchung', 'vmarket', 'vhouse', 'vred', 'vdinh', 'vpagoda', 'vlantern'],
    at = (hour, kinds = all) => [...doings(hour, kinds).keys()].sort();
  assert.deepEqual(at(2), ['fire']);
  assert.deepEqual(at(5), ['setup']);
  assert.deepEqual(at(8), ['busy', 'couplets']);
  assert.deepEqual(at(11), ['busy', 'hang', 'sweep']);
  assert.deepEqual(at(14), ['meal']);
  assert.deepEqual(at(17), ['lion']);
  assert.deepEqual(at(20), ['families']);
  assert.deepEqual(at(24), ['crackers', 'incense']);
  for (let h = 1; h <= 24; h++) assert.deepEqual(at(h, [null, 'vbamboo']), []);
});

test('the village plays Xuân Đã Về: a bar for every hour, two beats each, and the carol is as it was afterwards', () => {
  const carol = { bars: song.BARS, cuts: song.CUTS, bar: song.BAR };
  song.tune('village');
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
    song.tune('christmas');
  }
  assert.deepEqual({ bars: song.BARS, cuts: song.CUTS, bar: song.BAR }, carol);
});

test('the road is a dirt road: carts on it, and nothing about a train in any language', () => {
  const said = JSON.stringify([VILLAGE_VOICE.lines, VILLAGE_VOICE.quips]).replaceAll('"train":', '');
  assert.doesNotMatch(said, /\btrains?\b|railway|\btàu\b|火车|列车|choo choo/i);
  const town = dream(3, VILLAGE);
  for (const l of ['en', 'zh', 'vi'])
    for (const s of ideas(town, l)) assert.doesNotMatch(s, /\btrains?\b|\btàu\b|火车|列车/i, s);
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
