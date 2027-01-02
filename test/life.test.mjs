// A town with the lights on: its people, its dogs and its song.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/shared/words.ts'; // before any test puts up a `document`: it would take that for a real page, and look for its address
import { Town, DAYS, dream, LATEST } from '../src/shared/town.ts';
import '../src/editions/christmas/index.ts'; // what its towns are built of
import { CAROL_TUNE } from '../src/editions/christmas/carol.ts';
import { BARS, CUTS, cutAfter, plan, tune } from '../src/shared/song.ts';

tune(CAROL_TUNE);
import { H, T, ALL, plots } from '../tools/towns.mjs';

test('a page can open on any town, run it, shake it and touch everything', async () => {
  const ink = new Proxy(
    {},
    {
      get: (_, k) =>
        k === 'createLinearGradient'
          ? () => ({ addColorStop() {} })
          : k === 'getImageData'
            ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : () => {},
      set: () => true,
    },
  );
  globalThis.document = { createElement: () => ({ getContext: () => ink, width: 1, height: 1 }) };
  globalThis.Path2D = class {};
  const { World } = await import('../src/shared/world.ts');
  for (const seed of [1, 17, 23, 29, 40, 41528, 42377]) {
    const gfx = {
      mesh: (d) => {
        assert.ok(d.every(Number.isFinite), `seed ${seed}: a broken shape`);
        return { n: d.length / 11 };
      },
      free() {},
      setPlaque() {},
      paint: () => ({}),
      lamps: { data: new Float32Array(4800), n: 0, max: 600 },
      points: { data: new Float32Array(72000), n: 0, max: 9000 },
    };
    const world = new World(gfx),
      town = dream(seed);
    world.show(town, { pop: false });
    for (let i = 0; i < 240; i++) {
      world.update(1 / 30, 1);
      if (i === 60) world.stir(1.2);
      if (i > 100 && i < 100 + town.grid.length) world.poke(i - 101);
      if (i % 6 === 0) world.scene({ yaw: i * 0.01 });
    }
    for (const a of world.everyone())
      assert.ok(!a.last || a.last.every(Number.isFinite), `seed ${seed}: a lost ${a.kind}`);
  }
});

test('Silent Night has a bar for every day', () => {
  assert.equal(BARS.length, DAYS);
  BARS.forEach(({ notes }) =>
    assert.equal(
      notes.reduce((s, [, , d]) => s + d, 0),
      3,
    ),
  );
});

test('whoever joins the song stops at the end of a phrase', () => {
  const ends = new Set([...CUTS, BARS.length].map((c) => c % BARS.length));
  for (let pos = 0; pos < 60; pos += 1 / 6) {
    let until = 0;
    for (let tap = 0; tap < 6; tap++) {
      // however impatiently you tap
      const part = plan(pos, until);
      if (!part) {
        assert.ok(tap > 0);
        break;
      }
      const [from, to] = part;
      assert.ok(from >= pos && to - from >= 1 - 1e-6 && to - pos <= 13, `${pos}: ${from} to ${to}`);
      assert.ok(ends.has(to % BARS.length), `${pos} stops at ${to}`);
      until = to;
    }
  }
  assert.equal(cutAfter(23.9), 24);
  assert.equal(cutAfter(24), 26);
  for (const c of ends)
    assert.equal(
      BARS[(c + BARS.length - 1) % BARS.length].chord[0],
      48,
      `the line before bar ${c + 1} comes home to C`,
    );
});

test('presents go from one front door to another, along open plots', async () => {
  const { errand } = await import('../src/editions/christmas/fun.ts');
  let found = 0;
  for (let seed = 1; seed < 40; seed++) {
    const town = dream(seed * 13, LATEST),
      { grid, look } = town,
      roads = grid.map((_, i) => ['street', 'market', 'edge'].includes(look.looks[i])),
      way = errand(grid, roads, look.homes);
    if (!way) continue;
    found++;
    assert.notEqual(way.a.h, way.b.h);
    assert.equal(way.cells[0], way.a.j);
    assert.equal(way.cells.at(-1), way.b.j);
    assert.equal(grid[way.b.j].near[way.b.side], way.b.h);
    way.cells.forEach((c, k) => {
      assert.ok(roads[c]);
      if (k) assert.ok(grid[way.cells[k - 1]].near.includes(c));
    });
  }
  assert.ok(found > 20, `${found}`);
});

test('playgrounds and dogs keep to empty level ground, and stay where they are while the town grows', async () => {
  const { grounds } = await import('../src/editions/christmas/fun.ts');
  let moved = 0,
    kept = 0,
    some = 0;
  for (let seed = 1; seed < 25; seed++) {
    const whole = dream(seed * 13, LATEST),
      town = new Town(whole.seed, [], LATEST);
    let was = null;
    for (const [cell, mat] of whole.taps) {
      town.place(cell, mat);
      const now = grounds(town, was),
        used = [...now.play.map((p) => p[0]), ...now.fetch.flat()];
      assert.equal(new Set(used).size, used.length);
      for (const i of used) {
        assert.ok(!town.cells[i]);
        assert.equal(town.land.kind[i], 'flat');
        assert.ok(!town.grid[i].near.some((j) => town.cells[j]?.rail));
      }
      for (const [i, j] of now.fetch) assert.ok(town.grid[i].near.includes(j));
      for (const [i] of was?.play ?? [])
        if (now.play.some((p) => p[0] === i)) kept++;
        else moved++;
      was = now;
    }
    if (was.play.length && was.fetch.length) some++;
  }
  assert.ok(some > 18, `${some} towns have both`);
  assert.ok(moved < kept / 8, `${moved} moved, ${kept} kept`);
});

test('people walk through under the arches, never along them, and every kind of raised track can be drawn', async () => {
  const ink = new Proxy(
    {},
    {
      get: (_, k) =>
        k === 'createLinearGradient'
          ? () => ({ addColorStop() {} })
          : k === 'getImageData'
            ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : () => {},
      set: () => true,
    },
  );
  globalThis.document = { createElement: () => ({ getContext: () => ink, width: 1, height: 1 }) };
  globalThis.Path2D = class {};
  const { World } = await import('../src/shared/world.ts');
  const gfx = {
    mesh: (d) => {
      assert.ok(d.every(Number.isFinite), 'a broken shape');
      return { n: d.length / 11 };
    },
    free() {},
    setPlaque() {},
    paint: () => ({}),
    lamps: { data: new Float32Array(4800), n: 0, max: 600 },
    points: { data: new Float32Array(72000), n: 0, max: 9000 },
  };
  let through = 0,
    ways = 0;
  for (let seed = 0; seed < 9; seed++) {
    const bare = new Town(seed, [], LATEST),
      { grid } = bare,
      flat = new Set(plots(bare, 'flat')),
      x = [...flat].find((i) => grid[i].near.every((j) => flat.has(j) && !grid[j].near.includes(-1)));
    if (x === undefined) continue;
    const [n, e, s, w] = grid[x].near,
      line = [n, x, s],
      doors = [e, w].flatMap((j) => grid[j].near.filter((k) => k !== x && flat.has(k) && !line.includes(k))),
      world = new World(gfx),
      town = new Town(
        seed,
        [...line, ...line].map((c) => [c, T]).concat([...new Set(doors)].map((c) => [c, H])),
        LATEST,
      );
    world.show(town, { pop: false });
    if (!world.under.has(x)) continue;
    ways++;
    const seen = new Set();
    for (let i = 0; i < 1300; i++) {
      world.update(0.05, 1);
      for (const a of world.actors)
        if (a.kind === 'walker') {
          if (a.at === x && a.to !== x) {
            assert.ok([e, w].includes(a.to), 'along the arches');
            seen.add(a);
          }
        }
    }
    through += seen.size;
    for (const m of ALL) {
      const other = new Town(seed, [...town.taps, [x, m], [n, m], [n, T]], LATEST);
      world.show(other, { pop: false });
      world.update(0.05, 1);
      world.scene({ yaw: 1 });
    }
  }
  assert.ok(ways > 4 && through > ways, `${through} people, ${ways} ways through`);
});

test('passengers wait on their own platform and never across the track, however the line is changed around them', async () => {
  const ink = new Proxy(
    {},
    {
      get: (_, k) =>
        k === 'createLinearGradient'
          ? () => ({ addColorStop() {} })
          : k === 'getImageData'
            ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : () => {},
      set: () => true,
    },
  );
  globalThis.document = { createElement: () => ({ getContext: () => ink, width: 1, height: 1 }) };
  globalThis.Path2D = class {};
  const { World } = await import('../src/shared/world.ts');
  const gfx = {
    mesh: (d) => ({ n: d.length / 11 }),
    free() {},
    setPlaque() {},
    paint: () => ({}),
    lamps: { data: new Float32Array(4800), n: 0, max: 600 },
    points: { data: new Float32Array(72000), n: 0, max: 9000 },
  };
  let z = 7,
    halts = 0,
    raised = 0;
  const some = (n) => {
      z = (z * 1103515245 + 12345) & 0x7fffffff;
      return (z >> 8) % n;
    },
    turn = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  for (let run = 0; run < 60 && halts < 60; run++) {
    const town = new Town(run % 25, [], LATEST),
      { grid } = town,
      flat = plots(town, 'flat'),
      ok = (i) => flat.includes(i),
      path = [flat[some(flat.length)]];
    while (path.length < 8) {
      const next = grid[path.at(-1)].near.filter((j) => ok(j) && !path.includes(j));
      if (!next.length) break;
      path.push(next[some(next.length)]);
    }
    if (path.length < 6) continue;
    const [a, b, c] = path.slice(2, 5),
      world = new World(gfx);
    for (const i of path.slice(1, 6)) town.place(i, T);
    for (const [cell, mat] of [
      [a, H],
      [b, H],
      [a, T],
      [b, T],
      [c, T],
      [path[0], T],
      ...path.slice(6).map((i) => [i, T]),
      ...grid[a].near.filter((j) => ok(j) && !path.includes(j)).map((j) => [j, T]),
    ]) {
      town.place(cell, mat);
      world.show(town, { pop: false });
      for (const [key, act] of world.life.acts) {
        if (!key.startsWith('wait')) continue;
        const i = parseInt(key.slice(4)),
          { spots } = world.plots[i].halt,
          mid = [0, 1].map((k) => spots.reduce((s, p) => s + p[0][k] / 4, 0));
        halts++;
        if (town.cells[i].rail > 1) raised++;
        const lines = town.look.track.get(i).pairs.map((p) => town.curveOf(i, ...p)),
          across = (p) =>
            lines.some((l) =>
              l.some(
                (q, k) =>
                  k &&
                  turn(mid, p, l[k - 1]) * turn(mid, p, q) < 0 &&
                  turn(l[k - 1], q, mid) * turn(l[k - 1], q, p) < 0,
              ),
            );
        for (const who of act.cast) {
          assert.ok(Math.hypot(who.base[0] - mid[0], who.base[1] - mid[1]) < 1, 'left behind by the platform');
          assert.ok(!across(who.base) && !across(who.door), 'on the far side of the track');
        }
      }
    }
  }
  assert.ok(halts > 40 && raised > 25, `${halts} halts, ${raised} raised`);
});
