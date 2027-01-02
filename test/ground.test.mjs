// The ground and the land, and what can be built on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { makeGrid } from '../src/shared/grid.ts';
import { Town, DAYS, dream, LATEST } from '../src/shared/town.ts';
import { TOGETHER, WONDERS } from '../src/editions/christmas/rules.ts';
import { encode, decode } from '../src/shared/link.ts';
import { H, P, I, L, T, ALL, area, plots } from '../tools/towns.mjs';

test('every ground plan is convex and connected both ways', () => {
  for (let seed = 0; seed < 200; seed++) {
    const { grid } = new Town(seed);
    assert.ok(grid.length >= 70 && grid.length <= 90, `${grid.length} plots`);
    grid.forEach((cell, i) => {
      assert.ok(area(cell.poly) > 1.1, `seed ${seed} plot ${i} is a sliver: ${area(cell.poly)}`);
      const turns = cell.poly.map(([x, y], k) => {
        const [a, b] = cell.poly[(k + 1) % 4],
          [c, d] = cell.poly[(k + 2) % 4];
        return Math.sign((a - x) * (d - b) - (b - y) * (c - a));
      });
      assert.equal(new Set(turns).size, 1, `seed ${seed} plot ${i} is not convex`);
      cell.near.forEach((j) => j < 0 || assert.ok(grid[j].near.includes(i)));
    });
  }
});

test('a ground plan is the same every time it is asked for, and nobody can spoil the one that is kept', () => {
  for (let seed = 0; seed < 100; seed++) {
    const first = makeGrid(seed),
      whole = structuredClone(first);
    assert.deepEqual(makeGrid(seed), whole, `seed ${seed}`);
    for (const plot of first) {
      for (const p of plot.poly) p[0] += 1;
      plot.poly.reverse();
      plot.near.fill(-1);
      plot.c[1] = 99;
    }
    first.pop();
    assert.deepEqual(makeGrid(seed), whole, `seed ${seed}, after its first copy was spoiled`);
  }
});

test('every wonder can be built', () => {
  const seen = new Set(),
    keep = (town) => town.found.forEach((_, id) => seen.add(id)),
    put = (...taps) => keep(new Town(1, taps));
  const { grid, land } = new Town(1),
    flat = plots(new Town(1), 'flat'),
    near = (i) => grid[i].near.filter((j) => flat.includes(j)),
    mid = flat.find((i) => near(i).length === 4),
    [a, b, c] = near(mid),
    up = land.peaks[4],
    wet = land.river.cells[1];
  for (const x of ALL) for (const y of [H, P, I, L, T]) for (const at of [mid, up, wet]) put([at, x], [at, y]);
  put(...Array(4).fill([mid, H]));
  put(...Array(3).fill([mid, P]));
  put(...Array(3).fill([up, H]));
  for (const m of ALL) put([mid, T], [mid, m]);
  for (const m of [P, I, L]) put([mid, m], [a, m], [b, m]);
  put([mid, H], [mid, L], [a, I]);
  put([mid, H], [mid, I], [a, I]);
  put([a, H], [b, H], [c, H]);
  put([wet, T]);
  put([mid, T], [mid, T], [mid, T]);
  put([flat.find((i) => grid[i].near.some((j) => land.kind[j] === 'peak') && !grid[i].near.includes(-1)), T]);
  put(...[mid, ...grid[mid].near].map((i) => [i, T]));
  for (let s = 0; s < 6; s++) keep(dream(s));
  for (const e of near(mid))
    for (const f of near(mid)) {
      const g = e !== f && grid[e].near.find((i) => i !== mid && grid[f].near.includes(i) && flat.includes(i));
      if (g) put([mid, T], [e, T], [g, T], [f, T]);
    }
  const rim = flat.filter((i) => grid[i].near.includes(-1)),
    one = rim[0],
    two = rim.find((i) => i !== one && !grid[i].near.includes(one));
  put([one, T], [two, T]);
  for (const m of [H, P, I])
    keep(
      new Town(
        1,
        [
          [mid, T],
          [mid, T],
          [mid, m],
        ],
        LATEST,
      ),
    );
  {
    const t = new Town(1, [], LATEST),
      all = plots(t, 'flat'),
      x = all.find((i) => t.grid[i].near.every((j) => all.includes(j)));
    keep(
      new Town(
        1,
        [
          [x, T],
          [x, H],
          [x, T],
        ],
        LATEST,
      ),
    );
    keep(
      new Town(
        1,
        [x, ...t.grid[x].near, x, x].map((i) => [i, T]),
        LATEST,
      ),
    );
  }
  assert.deepEqual(
    WONDERS.map((w) => w.id).filter((id) => !seen.has(id)),
    [],
  );
  assert.equal(new Set(WONDERS.map((w) => w.id)).size, WONDERS.length);
});

test('materials combine by order, and the land has its say', () => {
  const make = (land, ...mats) => {
    const t = new Town(1),
      at = plots(t, land)[2];
    mats.forEach((m) => t.place(at, m));
    return t.cells[at].kind;
  };
  assert.equal(make('flat', L, H), 'balloon');
  assert.equal(make('flat', H, L), 'chapel');
  assert.equal(make('flat', H, H, H, H), 'clocktower');
  assert.equal(make('flat', P, L), 'xmastree');
  assert.equal(make('flat', P, I, H), 'snowman', 'a finished wonder takes nothing more');
  assert.deepEqual(
    ALL.map((m) => make('peak', m)),
    ['lodge', 'alpine', 'toboggan', 'skilift'],
  );
  assert.deepEqual(
    ALL.map((m) => make('river', m)),
    ['watermill', 'bridge', 'canal', 'lanterns'],
  );
  assert.equal(make('peak', L, L), 'cablecar');
  assert.equal(make('peak', H, H, H), 'hotel');
  assert.equal(make('river', P, P), 'coveredbridge');
  assert.equal(make('flat', T, H), 'station');
  assert.equal(make('flat', H, T), 'station');
});

test('no two things in one place', () => {
  const t = (land, ...mats) => {
    const town = new Town(1),
      at = plots(town, land)[2];
    mats.forEach((m) => town.place(at, m));
    return (m) => [!!town.after(at, m), !!town.why(at, m)];
  };
  for (const m of ALL) {
    assert.deepEqual(t('river', T)(m), [false, true]);
    assert.deepEqual(t('river', m)(T), [false, true]);
  }
  assert.deepEqual(t('river')(T), [true, false]);
  assert.deepEqual(t('river', T)(T), [true, false]);
  assert.deepEqual(t('flat', I)(T), [false, true]);
  assert.deepEqual(t('flat', T)(I), [true, false]);
  for (let seed = 0; seed < 12; seed++) {
    const town = dream(seed),
      { land } = town;
    town.cells.forEach((c, i) => {
      if (c?.rail)
        assert.ok(
          land.kind[i] === 'river' ? c.kind === 'trestle' : land.kind[i] === 'flat' && c.kind !== 'pond',
          `seed ${seed}: ${c.kind} and track`,
        );
    });
  }
});

test('undo is exact', () => {
  const town = dream(9),
    last = town.taps.at(-1),
    before = JSON.stringify(town.cells);
  town.undo();
  assert.equal(town.day, DAYS - 0.5);
  town.place(...last);
  assert.equal(JSON.stringify(town.cells), before);
});

test('a second of the same kind becomes something that goes with the first', async () => {
  const { MODELS } = await import('../src/shared/models.ts');
  await import('../src/shared/outdoors.ts');
  const { REACT } = await import('../src/shared/life.ts');
  for (const [kind, others] of Object.entries(TOGETHER))
    for (const look of [kind, ...others]) {
      assert.ok(MODELS[look], `${look} can be drawn`);
      assert.ok(REACT[look], `${look} answers a tap`);
      if (look !== kind) assert.ok(!WONDERS.some((w) => w.id === look), `${look} is not a stamp`);
    }
  const t = new Town(3),
    flat = (i) => i >= 0 && t.land.kind[i] === 'flat',
    a = t.grid.findIndex((g, i) => flat(i) && g.near.filter(flat).length > 2),
    [b, c] = t.grid[a].near.filter(flat);
  for (const cell of [b, a, c]) t.place(cell, 3);
  assert.deepEqual(
    [b, a, c].map((i) => t.look.looks[i]),
    ['lamp', 'fountain', 'bandstand'],
    'the oldest stays a lamp',
  );
  assert.ok(t.found.has('fireworks'));
  for (const cell of [a, b]) t.place(cell, 3);
  assert.deepEqual(
    [a, b, c].map((i) => t.look.looks[i]),
    ['carousel', 'ferris', 'lamp'],
    'whoever became a carousel first is the carousel',
  );
  assert.equal(t.found.get('carousel'), a);
  t.undo();
  assert.deepEqual(
    [a, b].map((i) => t.look.looks[i]),
    ['carousel', 'lamp'],
  );
});

test('a mountain or none, a river or none, and every one of them can be built on and sent', () => {
  const forms = {};
  for (let seed = 0; seed < 400; seed++) {
    const town = new Town(seed),
      { grid, land } = town,
      { peaks, river } = land,
      form = `${+!!peaks.length}${+!!river}`;
    forms[form] = (forms[form] || 0) + 1;
    assert.ok(plots(town, 'flat').length >= 48, `seed ${seed}: room for a town`);
    assert.ok(peaks.length <= 13);
    if (peaks.length) assert.ok(land.valley(peaks[0]), 'somewhere to ski to');
    assert.equal(!!land.fall, form === '11');
    if (river) {
      assert.ok(river.cells.length >= 3, `seed ${seed}: a river worth the name`);
      river.cells.slice(1).forEach((c, k) => assert.ok(grid[c].near.includes(river.cells[k])));
      assert.ok(grid[river.cells.at(-1)].near.includes(-1));
      assert.ok(
        peaks.length
          ? grid[river.cells[0]].near.some((j) => peaks.includes(j))
          : grid[river.cells[0]].near.includes(-1),
      );
      assert.ok(river.pts.flat().every(Number.isFinite));
    }
    for (const g of grid) assert.ok(Number.isFinite(land.at(...g.c)));
    if (seed % 10) continue;
    const full = dream(seed),
      back = decode(encode(full, { to: '', from: '', msg: '' })),
      again = new Town(back.seed, back.taps, back.edition, back.called);
    assert.ok(full.done);
    assert.equal(back.edition, LATEST);
    assert.equal(again.name, full.name);
    assert.deepEqual(again.cells, full.cells);
    assert.deepEqual([...again.found], [...full.found]);
  }
  assert.deepEqual(Object.keys(forms).sort(), ['00', '01', '10', '11']);
  assert.ok(Math.min(...Object.values(forms)) > 20, JSON.stringify(forms));
});

test('the fourth edition: the land reaches as far as the glass, the line is in one piece, and the link brings it all back', () => {
  for (let seed = 0; seed < 60; seed++) {
    const town = new Town(seed, [], 4);
    const reach = Math.max(...town.grid.flatMap((g) => g.poly.map((p) => Math.hypot(...p)))) * town.scale;
    assert.ok(reach > 8.5 && reach < 8.95, `seed ${seed}: ${reach}`);
    const { river } = town.land;
    if (river) assert.ok(Math.abs(Math.hypot(...river.at(river.L)) * town.scale - 8.804) < 0.02);
    if (seed % 6) continue;
    for (const e of [4, 5])
      for (const run of dream(seed, e).look.lines) {
        assert.ok(run.pts.flat().every(Number.isFinite));
        run.span.forEach((v, i) =>
          assert.ok(
            v.to > v.from && (!i || Math.abs(v.from - run.span[i - 1].to) < 0.01),
            `seed ${seed}: the line is in one piece`,
          ),
        );
        assert.ok(run.span.at(-1).to <= run.L + 0.01);
      }
    const full = dream(seed, 4),
      back = decode(encode(full, { to: '', from: '', msg: '' })),
      again = new Town(back.seed, back.taps, back.edition, back.called);
    assert.equal(back.edition, 4);
    assert.deepEqual(again.cells, full.cells);
    assert.equal(again.scale, 0.87);
  }
});
