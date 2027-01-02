// Where track goes, and the train on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { Town, dream, LATEST } from '../src/shared/town.ts';
import { encode, decode } from '../src/shared/link.ts';
import { H, L, T, plots, lay } from '../tools/towns.mjs';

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
          ).after(p, T),
          null,
        );
    if (!land.fall) continue;
    const [spring] = land.river.cells,
      { exit } = new Town(seed, [[spring, T]]).look.track.get(spring);
    assert.notEqual(exit, land.river.sides.get(spring)[0], 'not into the waterfall');
  }
  assert.ok(ran > 40);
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
        assert.ok(p.every(Number.isFinite) && Math.hypot(...p) < 10, `seed ${seed}: ${p}`);
      }
    const used = town.look.lines.flatMap((l) => l.cells),
      crossings = new Set([...town.look.track].filter(([, t]) => t.sides.length === 4).map(([i]) => i));
    used.forEach(
      (c, i) => crossings.has(c) || assert.equal(used.indexOf(c), i, 'two trains never share a plain stretch'),
    );
  }
});

test('a loop that crosses itself goes over and then under, and no slope has a step in it', async () => {
  const { RISE, rise } = await import('../src/shared/rail.ts');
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
      if (wild.after(cell, i % 7 ? T : H)) wild.place(cell, i % 7 ? T : H);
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
  {
    const town = new Town(5, [], 4),
      at = plots(town, 'flat')[2];
    town.place(at, T);
    town.place(at, T);
    assert.equal(town.after(at, T), null);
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
  assert.equal(town.after(at, T), null);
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
  const { Life } = await import('../src/shared/life.ts');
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
