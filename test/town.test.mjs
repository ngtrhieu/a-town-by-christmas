import { DEFAULT_WAY, ways } from '../src/words.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Town, WONDERS, TOGETHER, DAYS, SAMPLES, dream, LATEST } from '../src/town.ts';
import { encode, decode, openLink } from '../src/link.ts';
import { BARS, CUTS, cutAfter, plan } from '../src/song.ts';

const [H, P, I, L, T] = [0, 1, 2, 3, 4],
  ALL = [H, P, I, L];
const area = (p) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * y, 0)) / 2;
const plots = (town, kind) => town.grid.map((_, i) => i).filter((i) => town.land.kind[i] === kind);
const lay = (town, cells) => {
  cells.forEach((c) => assert.ok(town.place(c, T), `track on plot ${c}`));
  return town.look.lines;
};

for (const [edition, least, most] of [
  [1, DAYS, 64],
  [2, 70, 90],
])
  test(`edition ${edition}: every ground plan is convex and connected both ways`, () => {
    for (let seed = 0; seed < 200; seed++) {
      const { grid } = new Town(seed, [], edition);
      assert.ok(grid.length >= least && grid.length <= most, `${grid.length} plots`);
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

test('every globe has a mountain, and a river that reaches the edge of the world', () => {
  for (let seed = 0; seed < 150; seed++) {
    const { grid, land } = new Town(seed),
      { cells } = land.river;
    assert.equal(land.peaks.length, 10);
    assert.ok(cells.length >= 4, `seed ${seed}: ${cells.length} plots of river`);
    cells.forEach((c, i) => {
      assert.equal(land.kind[c], 'river');
      if (i) assert.ok(grid[c].near.includes(cells[i - 1]));
    });
    assert.ok(grid[cells[0]].near.some((j) => land.kind[j] === 'peak'));
    assert.ok(grid[cells.at(-1)].near.includes(-1));
    assert.ok(land.valley(land.peaks[0]), 'somewhere to ski to');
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
  put([up, T], [wet, T], [mid, T], [mid, T]);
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
    const t = new Town(3),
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

test('one train, and only on a loop or from one way out to another', () => {
  for (let seed = 0; seed < 40; seed++) {
    const { grid, land } = new Town(seed),
      flat = plots(new Town(seed), 'flat'),
      inside = flat.filter((i) => !grid[i].near.includes(-1)),
      hill = (i) => grid[i].near.some((j) => land.kind[j] === 'peak'),
      clear = inside.filter((i) => !hill(i)),
      rim = flat.find((i) => grid[i].near.includes(-1) && !hill(i) && grid[i].near.some((j) => clear.includes(j)));
    assert.equal(lay(new Town(seed), [clear[0]]).length, 0, 'a scrap of track in the middle of nowhere');
    assert.equal(
      lay(new Town(seed), [rim, grid[rim].near.find((j) => clear.includes(j))]).length,
      0,
      'in from the edge, and no way out',
    );
    const across = dream(seed).look.lines;
    assert.ok(across.length <= 1);
    if (across[0] && !across[0].loop)
      for (const end of [0, across[0].L])
        assert.ok(
          Math.hypot(...across[0].at(end)) > 8.5 || land.at(...across[0].at(end)) > 0,
          `seed ${seed}: a line that ends in the middle of town`,
        );
    let ring = null;
    for (const a of inside)
      for (const b of grid[a].near)
        for (const c of grid[b]?.near ?? [])
          for (const d of grid[c]?.near ?? [])
            if (
              !ring &&
              new Set([a, b, c, d]).size === 4 &&
              [b, c, d].every((i) => inside.includes(i)) &&
              grid[d].near.includes(a)
            )
              ring = [a, b, c, d];
    if (ring) {
      const [loop] = lay(new Town(seed), ring);
      assert.equal(loop.loop, true);
      assert.equal(loop.cells.length, 4);
      assert.equal(
        new Set([...ring, rim]).size > 4 ? lay(new Town(seed), [...ring, rim]).length : 1,
        1,
        'never a second train',
      );
    }
    assert.ok(land);
  }
});

test('the train comes out of the mountain, and nobody digs under it', () => {
  let ran = 0;
  for (let seed = 0; seed < 60; seed++) {
    const { grid, land } = new Town(seed),
      hill = (j) => land.kind[j] === 'peak',
      feet = plots(new Town(seed), 'flat').filter((i) => grid[i].near.some(hill) && !grid[i].near.includes(-1));
    for (const a of feet)
      for (const b of feet)
        if (a < b && grid[a].near.includes(b)) {
          // two plots side by side at the foot: in at one, out at the other
          const [line] = lay(new Town(seed), [a, b]);
          assert.ok(line && !line.loop);
          ran++;
          for (const s of [0, line.L])
            assert.ok(
              land.peaks.some((p) => Math.hypot(grid[p].c[0] - line.at(s)[0], grid[p].c[1] - line.at(s)[1]) < 1.7),
              `seed ${seed}: a train out of thin air`,
            );
          assert.ok(new Town(seed, [[a, T]]).found.has('tunnel'));
        }
    for (const p of land.peaks)
      for (const before of [[], [H], [L]])
        assert.equal(
          new Town(
            seed,
            before.map((m) => [p, m]),
          ).offer(p, T),
          null,
        );
    const [spring] = land.river.cells,
      { exit } = new Town(seed, [[spring, T]]).look.track.get(spring);
    assert.notEqual(exit, land.river.sides.get(spring)[0], 'not into the waterfall');
  }
  assert.ok(ran > 40);
});

test('no two things in one place', () => {
  const t = (land, ...mats) => {
    const town = new Town(3),
      at = plots(town, land)[2];
    mats.forEach((m) => town.place(at, m));
    return (m) => [!!town.offer(at, m), !!town.why(at, m)];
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

test('towns from before these rules keep what they had', () => {
  const { grid, land } = new Town(5),
    p = land.peaks.find((i) => grid[i].near.filter((j) => land.kind[j] === 'flat').length),
    f = grid[p].near.find((j) => land.kind[j] === 'flat'),
    wet = land.river.cells[2];
  const old = new Town(5, [
    [p, T],
    [f, T],
    [wet, I],
    [wet, T],
    [p, H],
  ]);
  assert.equal(old.taps.length, 5);
  assert.deepEqual(
    [old.cells[p].kind, old.cells[p].rail, old.cells[wet].kind, old.cells[wet].rail],
    ['lodge', 1, 'canal', 1],
  );
  assert.ok(old.found.has('tunnel'));
});

test('trains stay on the ground plan, whatever is laid', () => {
  for (let seed = 0; seed < 25; seed++) {
    const town = new Town(seed),
      n = town.grid.length;
    for (let i = 0; i < 40; i++) town.place((seed * 7 + i * 31) % n, T);
    assert.ok(town.look.lines.length <= 1);
    for (const line of town.look.lines)
      for (let s = 0; s <= line.L; s += 0.5) {
        const p = line.at(s);
        assert.ok(p.every(Number.isFinite) && Math.hypot(...p) < 12.6, `seed ${seed}: ${p}`);
      }
    const used = town.look.lines.flatMap((l) => l.cells),
      crossings = new Set([...town.look.track].filter(([, t]) => t.sides.length === 4).map(([i]) => i));
    used.forEach(
      (c, i) => crossings.has(c) || assert.equal(used.indexOf(c), i, 'two trains never share a plain stretch'),
    );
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

test('links sent before the globe grew still open the same town', () => {
  const g = decode('#t=CIN4eoWEHxxBQ0QOSHBxLkssTk0ABA8IdXY&m=WyIiLCIiLCIiXQ'),
    town = new Town(g.seed, g.taps, g.edition);
  assert.equal(town.name, 'Gingerwood');
  assert.equal(town.found.size, 14);
  assert.equal(town.population, 29);
  assert.ok(town.done);
  assert.equal(encode(town, g.card), '#t=CIN4eoWEHxxBQ0QOSHBxLkssTk0ABA8IdXY&m=WyIiLCIiLCIiXQ');
});

test('broken links are refused, not trusted', () => {
  for (const h of [
    '',
    '#',
    '#t=',
    '#t=abc',
    '#t=!!!!',
    '#m=abc',
    '#t=' + 'A'.repeat(500),
    '#w=abc',
    '#w=' + '_'.repeat(86),
    '#w=' + 'A'.repeat(500),
  ])
    assert.equal(decode(h), null, h.slice(0, 20));
});

// Each town gets a world of its own, as it does when somebody opens the page. (Houses with no street outside once made that wait for ever.)
test('a town that did not come through is told apart from no town at all, and every whole one still opens', () => {
  for (const none of ['', '#']) assert.deepEqual(openLink(none), { gift: null, lost: false });
  const whole = [
    '#t=CIN4eoWEHxxBQ0QOSHBxLkssTk0ABA8IdXY&m=WyIiLCIiLCIiXQ',
    ...[2, 3, 4, 5].map((e) => encode(dream(7, e), { to: 'Mum', from: 'Sam', msg: 'Hello' })),
  ];
  for (const link of whole) {
    assert.deepEqual(openLink(link), { gift: decode(link), lost: false }, link.slice(0, 3));
    assert.ok(openLink(link).gift);
    const end = link.indexOf('&m=');
    for (let n = 2; n < end; n++)
      assert.deepEqual(openLink(link.slice(0, n)), { gift: null, lost: true }, `${link.slice(0, 3)} cut after ${n}`);
    assert.ok(openLink(link.slice(0, end)).gift, 'only the message is missing');
  }
  for (const e of [1, 2, 3, 4, 5]) {
    const { seed, taps } = e === 1 ? decode(whole[0]) : dream(7, e),
      half = encode({ edition: e, seed, called: 0, own: '', taps: taps.map((_, i) => taps[i % 5]) }, {});
    assert.ok(decode(half));
    assert.deepEqual(openLink(half), { gift: null, lost: true }, `edition ${e}, unfinished`);
  }
  for (const h of ['#hello', '#m=WyIiLCIiLCIiXQ', '#t=!!!!', '#y%3Dabc']) assert.ok(openLink(h).lost, h);
});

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
  const { World } = await import('../src/world.ts');
  for (const seed of [...SAMPLES, 41528, 42377]) {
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

test('a second of the same kind becomes something that goes with the first', async () => {
  const { MODELS } = await import('../src/models.ts');
  await import('../src/outdoors.ts');
  await import('../src/districts.ts');
  const { REACT } = await import('../src/life.ts');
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

test('the third edition: a mountain or none, a river or none, and every one of them can be built on and sent', () => {
  const forms = {};
  const t0 = performance.now();
  for (let seed = 0; seed < 400; seed++) {
    const town = new Town(seed, [], 3),
      { grid, land } = town,
      { peaks, river } = land,
      form = `${+!!peaks.length}${+!!river}`;
    forms[form] = (forms[form] || 0) + 1;
    assert.ok(plots(town, 'flat').length >= 48, `seed ${seed}: room for a town`);
    assert.ok(peaks.length <= 13);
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
    const full = dream(seed, 3),
      back = decode(encode(full, { to: '', from: '', msg: '' })),
      again = new Town(back.seed, back.taps, back.edition, back.called);
    assert.ok(full.done);
    assert.equal(back.edition, 3);
    assert.equal(again.name, full.name);
    assert.deepEqual(again.cells, full.cells);
    assert.deepEqual([...again.found], [...full.found]);
  }
  assert.deepEqual(Object.keys(forms).sort(), ['00', '01', '10', '11']);
  assert.ok(Math.min(...Object.values(forms)) > 20, JSON.stringify(forms));
});

test('the fourth edition: the third, spread out as far as the glass, and older links are left as they were', () => {
  for (let seed = 0; seed < 60; seed++) {
    const old = new Town(seed, [], 3),
      town = new Town(seed, [], 4);
    assert.deepEqual(town.grid, old.grid);
    assert.deepEqual(town.land.kind, old.land.kind);
    assert.equal(old.scale, 0.71);
    const reach = Math.max(...town.grid.flatMap((g) => g.poly.map((p) => Math.hypot(...p)))) * town.scale;
    assert.ok(reach > 8.5 && reach < 8.95, `seed ${seed}: ${reach}`);
    for (const t of [old, town])
      if (t.land.river) assert.ok(Math.abs(Math.hypot(...t.land.river.at(t.land.river.L)) * t.scale - 8.804) < 0.02);
    if (seed % 6) continue;
    for (const e of [3, 4])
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
  assert.match(encode(dream(3, 3), { to: '', from: '', msg: '' }), /^#v=/);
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
  const { wrap, brush } = await import('../src/card.ts'),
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
  const { WORDS, LANGS, OPENING, LOGO, TALLY } = await import('../src/words.ts'),
    { readFileSync, readdirSync } = await import('node:fs');
  const code = [
      ...readdirSync('src')
        .filter((f) => f !== 'words.ts')
        .map((f) => `src/${f}`),
      'index.html',
    ]
      .map((f) => readFileSync(f, 'utf8'))
      .join('\n')
      .replace(/\\'/g, "'"),
    holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  assert.deepEqual(Object.keys(WORDS.zh).sort(), Object.keys(WORDS.vi).sort());
  for (const w of WONDERS) for (const s of [w.name, w.hint]) assert.ok(s in WORDS.zh, s);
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
    assert.ok(OPENING[l].length <= 280 && LOGO[l].length === 3 && TALLY[l].made(1, 2, 3, 4, 5).length > 20);
  }
});

test('the dice speak each language, and what they throw fits on the card and in the link', async () => {
  const { ideas, canned, LANGS } = await import('../src/words.ts');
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
  const { asked, CODES } = await import('../src/words.ts');
  for (const [l, code] of Object.entries(CODES)) assert.equal(asked(`?lang=${code}`), l);
  assert.equal(asked('?lang=vi'), 'vi');
  assert.equal(asked('?a=1&lang=ZH-hans'), 'zh');
  for (const none of ['', '?lang=', '?lang=fr', '?lang=constructor']) assert.equal(asked(none), undefined);
});

test('a town can go by a name of your own, in the link and on the card', async () => {
  const { tidyName } = await import('../src/link.ts');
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
  assert.equal(new Town(1, [], 1, null, 'Mine').own, '');
});

test('everybody has something short to say, in every language', async () => {
  const { QUIPS, quip } = await import('../src/words.ts'),
    { readFileSync } = await import('node:fs'),
    life = readFileSync('src/life.ts', 'utf8'),
    does = Object.keys(QUIPS.en).sort();
  for (const l in QUIPS) {
    assert.deepEqual(Object.keys(QUIPS[l]).sort(), does);
    for (const [k, all] of Object.entries(QUIPS[l])) {
      assert.ok(all.length > 2, k);
      assert.equal(new Set(all).size, all.length);
      for (const s of all) assert.ok(s.trim() && s.length <= 28, s);
    }
  }
  for (const m of life.matchAll(/add\(\s*[`']([a-z]+)[^,]*,\s*\(\) =>\s*(?:this\.)?(\w+)/g))
    if (!['fox', 'owl', 'squirrel', 'rabbit', 'robin', 'float', 'swan', 'floes', 'fish'].includes(m[1]))
      assert.ok(quip(m[1], 'en'), m[1]);
});

test('presents go from one front door to another, along open plots', async () => {
  const { errand } = await import('../src/fun.ts');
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
  const { grounds } = await import('../src/fun.ts');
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

test('a loop that crosses itself goes over and then under, and no slope has a step in it', async () => {
  const { RISE, rise } = await import('../src/rail.ts');
  let eights = 0;
  for (let seed = 0; seed < 40; seed++) {
    const land = new Town(seed, [], LATEST),
      { grid } = land,
      flat = new Set(plots(land, 'flat')),
      meet = (a, b, x) => grid[a].near.find((j) => j !== x && flat.has(j) && grid[b].near.includes(j));
    for (const x of flat) {
      const [n, e, s, w] = grid[x].near;
      if (![n, e, s, w].every((j) => flat.has(j))) continue;
      const ne = meet(n, e, x),
        sw = meet(s, w, x);
      if (ne === undefined || sw === undefined) continue;
      const town = new Town(
          seed,
          [x, n, ne, e, s, sw, w, x].map((c) => [c, T]),
          LATEST,
        ),
        [line] = town.look.lines;
      if (!line?.loop || line.span.length !== 8) continue;
      eights++;
      assert.ok(town.found.has('flyover'));
      assert.ok(town.found.has('viaduct'));
      const over = line.span.filter((v) => v.cell === x).map((v) => +line.y((v.from + v.to) / 2).toFixed(6));
      assert.deepEqual(over.sort(), [0, RISE], 'once over, once under');
      for (let q = 0; q < line.L; q += 0.1)
        assert.ok(Math.abs(line.y(q + 0.1) - line.y(q)) < 0.075, `seed ${seed}: a step at ${q}`);
      break;
    }
    const wild = new Town(seed, [], LATEST);
    for (let i = 0; i < 46; i++) {
      const cell = (seed * 7 + i * i * 13) % grid.length;
      if (wild.offer(cell, i % 7 ? T : H)) wild.place(cell, i % 7 ? T : H);
    }
    const { track } = wild.look,
      at = (i, side) => {
        const t = track.get(i),
          k = t.pairs.findIndex((p) => p.includes(side));
        return rise(t.high[k], t.pairs[k][0] === side ? 0 : 1);
      };
    for (const [i, t] of track)
      for (const side of t.sides) {
        const j = grid[i].near[side];
        if (side !== t.exit && j >= 0)
          assert.ok(
            track.get(j).sides.includes(grid[j].near.indexOf(i)) &&
              Math.abs(at(i, side) - at(j, grid[j].near.indexOf(i))) < 1e-9,
            `seed ${seed}: plots ${i} and ${j} do not meet`,
          );
      }
  }
  assert.ok(eights > 15, `${eights} loops`);
});

test('track on track: up, then gold, and links from before are left on the ground', () => {
  for (const edition of [2, 3, 4]) {
    const town = new Town(5, [], edition),
      at = plots(town, 'flat')[2];
    town.place(at, T);
    town.place(at, T);
    assert.equal(town.offer(at, T), null);
    assert.ok(town.found.has('express'));
    assert.ok(!town.found.has('viaduct'));
    assert.equal(town.look.looks[at], 'rail');
    assert.equal(town.after(at, H).kind, 'station');
    assert.equal(town.look.track.get(at).high, undefined);
  }
  const town = new Town(5, [], LATEST),
    at = plots(town, 'flat')[2];
  town.place(at, T);
  town.place(at, T);
  assert.ok(town.found.has('viaduct') && !town.found.has('express'));
  assert.equal(town.after(at, H).kind, 'arcade');
  town.place(at, T);
  assert.ok(town.found.has('express'));
  assert.equal(town.offer(at, T), null);
  let high = 0;
  for (let seed = 0; seed < 20; seed++) {
    const full = dream(seed, LATEST),
      back = decode(encode(full, { to: '', from: '', msg: '' })),
      again = new Town(back.seed, back.taps, back.edition, back.called);
    assert.equal(back.edition, LATEST);
    assert.deepEqual(again.cells, full.cells);
    if (full.found.has('viaduct')) high++;
  }
  assert.ok(high > 15, `${high} raised`);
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
  const { World } = await import('../src/world.ts');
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

test('a climb takes two plots, stations keep level, and a raised line beside one on the ground is a line of its own', () => {
  let ramps = 0,
    pairs = 0;
  for (let seed = 0; seed < 40 && (ramps < 14 || pairs < 14); seed++) {
    const bare = new Town(seed, [], LATEST),
      { grid } = bare,
      flat = new Set(plots(bare, 'flat')),
      on = (i, s) => {
        const out = [i];
        while (out.length < 7) {
          const j = grid[out.at(-1)].near[s];
          if (!flat.has(j)) break;
          s = (grid[j].near.indexOf(out.at(-1)) + 2) % 4;
          out.push(j);
        }
        return out;
      };
    for (const i of flat)
      for (const s of [0, 1]) {
        const run = on(i, s);
        if (
          ramps < 14 &&
          run.length >= 5 &&
          run.every((c, a) => run.every((d, b) => Math.abs(a - b) < 2 || !grid[c].near.includes(d)))
        ) {
          const t = new Town(
              seed,
              [...run, run[0]].map((c) => [c, T]),
              LATEST,
            ),
            h = run.map((c) => t.look.track.get(c).high[0]);
          ramps++;
          assert.deepEqual([h[0][0], h[0][2]], [1, 1]);
          assert.ok(h.every(([a, , b]) => Math.abs(a - b) <= 0.5 + 1e-9));
          assert.ok(Math.min(h[1][0], h[1][2]) > 0.45, 'half way down after one plot');
          const halt = new Town(seed, [...run.map((c) => [c, T]), [run[0], T], [run[1], H]], LATEST).look.track.get(
            run[1],
          ).high[0];
          assert.equal(halt[0], halt[2]);
        }
        const a = run.slice(0, 4),
          b = [];
        if (pairs < 14 && a.length === 4)
          for (const c of grid[a[0]].near) {
            if (b.length === 4 || !flat.has(c) || a.includes(c)) continue;
            b.length = 0;
            b.push(c);
            for (const d of a.slice(1)) {
              const j = grid[d].near.find((q) => flat.has(q) && !a.includes(q) && grid[b.at(-1)].near.includes(q));
              if (j !== undefined) b.push(j);
              else break;
            }
          }
        if (b.length === 4 && new Set(b).size === 4) {
          const { track } = new Town(
            seed,
            [...a, ...b, ...a].map((c) => [c, T]),
            LATEST,
          ).look;
          pairs++;
          for (const k of [1, 2])
            assert.ok(!track.get(a[k]).sides.some((q) => grid[a[k]].near[q] === b[k]), 'joined to its neighbour');
        }
      }
  }
  assert.ok(ramps > 10 && pairs > 10, `${ramps} ramps, ${pairs} pairs`);
});

test('the train keeps to the rails, also when they are raised while it is running', async () => {
  const { Life } = await import('../src/life.ts');
  let ran = 0;
  for (let seed = 0; seed < 24; seed++) {
    const whole = dream(seed, LATEST),
      town = new Town(whole.seed, [], LATEST),
      world = { town, time: 0, stock: () => ({}) },
      life = new Life(world);
    for (const [cell, mat] of whole.taps) {
      town.place(cell, mat);
      if (mat !== T) continue;
      life.railway(town, town.look.lines);
      const [train] = life.trains,
        [line] = town.look.lines;
      if (!line) continue;
      assert.equal(
        train.route.span.map((v) => JSON.stringify(v.high)).join(),
        line.span.map((v) => JSON.stringify(v.high)).join(),
        'an old route',
      );
      ran++;
      for (let s = 1; s < line.L - 1; s += 0.15) {
        train.s = s;
        const m = life.car(train, 0);
        if (!m) continue;
        for (const o of [-0.4, 0, 0.4]) {
          const wheel = m[10] - 0.06 + (m[7] / Math.hypot(m[6], m[7], m[8])) * o,
            gap = wheel - line.y(s + o);
          assert.ok(gap > -0.03 && gap < 0.2, `seed ${seed} at ${s}: ${gap}`);
        }
      }
    }
  }
  assert.ok(ran > 20, `${ran}`);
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
  const { World } = await import('../src/world.ts');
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

test('what floats up after a build is short, in every language', async () => {
  const { CHEERS, LANGS, WORDS } = await import('../src/words.ts'),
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
      ...['{n} left', 'Last build, make it count.', 'Merry Christmas!'].map((k) => WORDS[l][k] ?? k),
    ]) {
      assert.ok(s.split('{n}').length < 3 && !/[{}]/.test(s.replace('{n}', '')), s);
      const [most, count] = long[l],
        n = count(s.replace('{n}', ''));
      assert.ok(n > 0 && n <= most, `${s}: ${n}`);
    }
  }
});
