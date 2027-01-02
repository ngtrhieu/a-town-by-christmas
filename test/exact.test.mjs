// What a link builds depends on the link and on nothing else. Here in Node: that the arithmetic in src/shared/exact.ts is right, and that
// it moved nothing. That Chromium gets the same, to the last bit, is for browser/same.spec.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { atan2, cos, hypot, pow, sin } from '../src/shared/exact.ts';
import { makeGrid, rng } from '../src/shared/grid.ts';
import { makeLand } from '../src/shared/land.ts';
import { SEEDS, TIED } from '../tools/sent.mjs';

test('the exact arithmetic gives what Math gives, but for the last digit or two', () => {
  const r = rng(52),
    any = (k) => (r() - 0.5) * 2 * k,
    close = (got, right, what) => assert.ok(Math.abs(got - right) <= 1e-15 * Math.max(1, Math.abs(right)), what);
  const angles = [...Array(20000)].map(() => any(13));
  for (let i = -48; i <= 48; i++) angles.push((i * Math.PI) / 12);
  for (const a of angles) {
    close(sin(a), Math.sin(a), `sin ${a}`);
    close(cos(a), Math.cos(a), `cos ${a}`);
  }
  for (let i = 0; i < 20000; i++) {
    const [x, y, p] = [any(10), any(10), r()];
    close(hypot(x, y), Math.hypot(x, y), `hypot ${x} ${y}`);
    close(atan2(y, x), Math.atan2(y, x), `atan2 ${y} ${x}`);
    close(pow(p, 1.08), p ** 1.08, `${p} ** 1.08`);
  }
  for (const y of [0, -0, 1, -1]) for (const x of [0, -0, 1, -1]) assert.equal(atan2(y, x), Math.atan2(y, x));
  assert.equal(pow(0, 1.08), 0);
  assert.equal(pow(1, 1.08), 1);
});

test('towns without a tie have the plots, the mountain and the river they always had', () => {
  const now = SEEDS.filter((seed) => !TIED.includes(seed)).map((seed) => {
    const grid = makeGrid(seed),
      { kind, h, river } = makeLand(seed, grid),
      round = (v) => Math.round(v * 1e6) + 0;
    return [
      grid.map(({ near, poly }) => [near, poly.flat().map(round)]),
      kind,
      h.map(round),
      river && [river.cells, [...river.sides]],
    ];
  });
  // taken from the game as it was when Math.sin and its like still decided, and never edited
  assert.equal(createHash('sha256').update(JSON.stringify(now)).digest('hex').slice(0, 16), '783ca836241cc708');
});

test('of two plots equally far from the centre, the river starts from the lower number', () => {
  for (const seed of TIED) {
    const grid = makeGrid(seed),
      { kind, river } = makeLand(seed, grid),
      far = (i) => hypot(...grid[i].c),
      foot = grid
        .map((_, i) => i)
        .filter(
          (i) => kind[i] !== 'peak' && !grid[i].near.includes(-1) && grid[i].near.some((j) => kind[j] === 'peak'),
        ),
      least = Math.min(...foot.map(far)),
      tied = foot.filter((i) => far(i) - least < 1e-9);
    assert.ok(tied.length > 1, `seed ${seed} has a tie`);
    assert.equal(river.cells[0], tied[0], `seed ${seed}`);
  }
});
