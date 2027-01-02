// A village needs nothing that Christmas is built of, nor anybody who lives there. Each test file has a process of its own: nothing here may load Christmas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { open, play } from '../tools/fake-page.mjs';

const christmas = new Set();
registerHooks({
  resolve(name, context, next) {
    const found = next(name, context);
    if (found.url.includes('/editions/christmas/')) christmas.add(found.url);
    return found;
  },
});
open();
const { game, world } = await play(4242, 0, 'village'),
  { ANSWER, REACT } = await import('../src/shared/life.ts'),
  { MODELS } = await import('../src/shared/models.ts'),
  { step } = await import('../src/shared/loop.ts'),
  { dream, Town } = await import('../src/shared/town.ts'),
  { hint, tell } = await import('../src/shared/screen.ts'),
  words = await import('../src/shared/words.ts');

test('a village is built, lived in and touched without Christmas', () => {
  const { edition } = game.town,
    kinds = new Set();
  for (const seed of [7, 977, 4242]) {
    const { taps } = dream(seed, edition);
    for (const n of [0, 20, taps.length]) {
      const town = (game.town = new Town(seed, taps.slice(0, n), edition));
      world.show(town, { pop: false });
      for (let i = 0; i < 20; i++) step(0.05);
      for (const look of town.look.looks) {
        assert.ok(MODELS[look], `no model for ${look}`);
        assert.ok(REACT[look], `nothing happens at ${look}`);
      }
      town.grid.forEach((_, i) => world.poke(i));
      for (const a of [...world.everyone()]) {
        kinds.add(a.kind);
        if (a.last) world.life.touch(a);
      }
      for (let i = 0; i < 20; i++) step(0.05);
    }
  }
  assert.ok(kinds.has('dog') && ANSWER.dog, 'its dog barks');
  assert.ok(kinds.size > 10, [...kinds].join());
  assert.deepEqual([...christmas], []);
});

test('a village has its own words for everything, in every language', () => {
  const { edition, holiday } = game.town,
    { taps } = dream(7, edition);
  for (const l of ['zh', 'vi', 'en']) {
    words.speak(l);
    for (let n = 0; n <= taps.length; n++) {
      game.town = new Town(7, taps.slice(0, n), edition);
      tell();
      const line = holiday.hints[n];
      if (line) hint(typeof line === 'string' ? line : line(game.town.land));
    }
    for (const w of holiday.rules.wonders) for (const s of [w.name, w.hint]) words.t(s);
    words.t(holiday.title);
    for (const s of [words.opening(), words.usualMsg(), words.usualWay(), ...words.cheers(), words.quip('walk')])
      assert.ok(s && !/Christmas|sleigh|Giáng [Ss]inh|圣诞/.test(s), s);
  }
  assert.deepEqual([...words.missed], []);
  assert.deepEqual([...christmas], []);
});
