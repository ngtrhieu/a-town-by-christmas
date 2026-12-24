import test from 'node:test';
import assert from 'node:assert/strict';
import { Town, WONDERS, DAYS, dream } from '../js/town.js';
import { encode, decode } from '../js/link.js';
import { BARS } from '../js/song.js';

const [H, P, I, L] = [0, 1, 2, 3];
const area = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * y, 0)) / 2;

test('every ground plan is convex, connected both ways, and fits in a link', () => {
  for (let seed = 0; seed < 300; seed++) {
    const grid = new Town(seed).grid;
    assert.ok(grid.length >= DAYS && grid.length <= 64, `${grid.length} plots`);
    grid.forEach((cell, i) => {
      assert.ok(area(cell.poly) > 1.1, `seed ${seed} plot ${i} is a sliver: ${area(cell.poly)}`);
      const turns = cell.poly.map(([x, y], k) => {
        const [a, b] = cell.poly[(k + 1) % 4], [c, d] = cell.poly[(k + 2) % 4];
        return Math.sign((a - x) * (d - b) - (b - y) * (c - a));
      });
      assert.equal(new Set(turns).size, 1, `seed ${seed} plot ${i} is not convex`);
      cell.near.forEach((j) => j < 0 || assert.ok(grid[j].near.includes(i)));
    });
  }
});

test('all 24 wonders can be built', () => {
  const seen = new Set(), keep = (town) => town.found.forEach((_, id) => seen.add(id));
  const plan = new Town(1).grid, near = (i) => plan[i].near.filter((j) => j >= 0), mid = plan.findIndex((c) => c.near.every((j) => j >= 0)), [a, b, c] = near(mid);
  const put = (...taps) => keep(new Town(1, taps));
  for (const x of [H, P, I, L]) for (const y of [H, P, I, L]) put([mid, x], [mid, y]);
  put(...Array(4).fill([mid, H])); put(...Array(3).fill([mid, P]));
  for (const m of [P, I, L]) put([mid, m], [a, m], [b, m]);
  put([mid, H], [mid, L], [a, I]); put([mid, H], [mid, I], [a, I]);
  put([a, H], [b, H], [c, H]); put(...[0, 1, 2, 3, 4, 5].map((i) => [i, H]));
  keep(dream(1));
  assert.deepEqual(WONDERS.map((w) => w.id).filter((id) => !seen.has(id)), []);
  assert.equal(WONDERS.length, DAYS);
});

test('materials combine by order', () => {
  const make = (...mats) => { const t = new Town(3); mats.forEach((m) => t.place(5, m)); return t.cells[5].kind; };
  assert.equal(make(L, H), 'balloon');
  assert.equal(make(H, L), 'chapel');
  assert.equal(make(H, H, H, H), 'clocktower');
  assert.equal(make(P, I), 'snowman');
  assert.equal(make(P, I, H), 'snowman', 'a finished wonder takes nothing more');
});

test('undo is exact', () => {
  const town = dream(9), last = town.taps.at(-1), before = JSON.stringify(town.cells);
  town.undo();
  assert.equal(town.day, DAYS - 1);
  town.place(...last);
  assert.equal(JSON.stringify(town.cells), before);
});

test('a town and its message survive the link', () => {
  const town = dream(4242), card = { to: 'Mẹ', from: 'Hiếu 🎄', msg: 'Giáng sinh vui vẻ!\nSee you soon.' };
  const back = decode(encode(town, card));
  assert.deepEqual(back.card, card);
  const again = new Town(back.seed, back.taps);
  assert.deepEqual(again.cells, town.cells);
  assert.equal(again.name, town.name);
});

test('broken links are refused, not trusted', () => {
  for (const h of ['', '#', '#t=', '#t=abc', '#t=!!!!', '#m=abc', '#t=' + 'A'.repeat(500)]) assert.equal(decode(h), null);
});

test('Silent Night has a bar for every day', () => {
  assert.equal(BARS.length, DAYS);
  BARS.forEach(({ notes }) => assert.equal(notes.reduce((s, [, , d]) => s + d, 0), 3));
});
