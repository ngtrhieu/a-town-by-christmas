import test from 'node:test';
import assert from 'node:assert/strict';
import { cheer, READ, LINGER } from '../src/cheer.ts';
import { CHEERS } from '../src/words.ts';

const dice = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const game = (builds, pool, rand) => {
  const memo = {};
  return Array.from({ length: builds }, (_, i) => ({
    left: builds - 1 - i,
    ...cheer(builds - 1 - i, memo, pool, rand),
  }));
};

for (const [edition, builds] of [
  [1, 24],
  [2, 48],
])
  test(`edition ${edition}: every build says how many are left, or something merrier, and the last two what they should`, () => {
    const gaps = new Set();
    for (let seed = 1; seed < 200; seed++)
      for (const pool of Object.values(CHEERS)) {
        const lines = game(builds, pool, dice(seed)),
          merry = lines.map((l, i) => (l.flair ? i + 1 : 0)).filter(Boolean);
        merry.forEach((at, i) => gaps.add(at - (merry[i - 1] ?? 0)));
        assert.ok(
          builds - 2 - merry.at(-1) < 5 || merry.length === pool.length,
          'they go on to the end, or until all have been',
        );
        assert.equal(
          new Set(merry.map((at) => lines[at - 1].flair)).size,
          merry.length,
          'the same line twice in one town',
        );
        for (const { left, say, flair, hold } of lines) {
          assert.equal(!!say, !flair);
          if (flair) assert.ok(left > 1 && pool.includes(flair), `${flair} with ${left} left`);
          else
            assert.equal(say, left === 0 ? 'Merry Christmas!' : left === 1 ? 'Last build, make it count.' : '{n} left');
          assert.equal(hold, left < 2 ? LINGER : READ);
        }
      }
    assert.deepEqual([...gaps].sort(), [3, 4, 5]);
    assert.ok(READ >= 2000 && LINGER >= 4000);
  });

test('when every line has been, the plain count goes on', () => {
  const lines = game(48, ['One.', 'Two.'], dice(1));
  assert.deepEqual(
    lines
      .filter((l) => l.flair)
      .map((l) => l.flair)
      .sort(),
    ['One.', 'Two.'],
  );
  assert.ok(lines.slice(10, -2).every((l) => l.say === '{n} left'));
});

test('dice at either end of their range still give a line', () => {
  for (const rand of [() => 0, () => 1 - 2 ** -53]) assert.ok(game(48, CHEERS.en, rand).every((l) => l.say || l.flair));
});
