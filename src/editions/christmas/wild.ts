// Who is about in a town of Christmas besides its people: skaters on the ponds, reindeer, penguins, and the sleigh.
import { person, deer, penguin, sleigh } from './models.ts';
import { rng } from '../../shared/grid.ts';
import { trs, mul } from '../../shared/mesh.ts';
import { WATER } from '../../shared/town.ts';
import type { Actor } from '../../shared/life.ts';
import type { V3 } from '../../shared/mesh.ts';
import type { Town } from '../../shared/town.ts';
import type { World } from '../../shared/world.ts';

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function others(world: World, town: Town): Actor[] {
  const { rinks, forests, wonders } = town.look,
    grid = town.grid,
    list: Actor[] = [],
    r = rng(town.seed + 77),
    gy = (x: number, z: number) => town.land.at(x, z);
  rinks.forEach((g, gi) => {
    const pts = g.map((i) => grid[i].c),
      c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]),
      path =
        g.length > 2
          ? [...pts].sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]))
          : pts;
    for (let k = 0; k < g.length + 1; k++)
      list.push({
        kind: 'skater',
        does: 'skate',
        folk: true,
        mesh: world.stock('p' + ((k * 2 + gi) % 9), (b) => person(b, rng(((k * 2 + gi) % 9) * 31 + 5))),
        move: (t) => {
          const q = (u: number) => {
            const n = path.length,
              x = ((u % n) + n) % n,
              i = Math.floor(x),
              f = x - i,
              [a, b, d, e] = [-1, 0, 1, 2].map((o) => path[(i + o + n) % n]);
            return [0, 1].map(
              (j) =>
                0.5 *
                (2 * b[j] +
                  (d[j] - a[j]) * f +
                  (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * f * f +
                  (3 * b[j] - a[j] - 3 * d[j] + e[j]) * f ** 3),
            );
          };
          const u = t * 0.32 + (k / (g.length + 1)) * path.length,
            a = q(u),
            b = q(u + 0.02),
            w = Math.sin(t * 2.4 + k) * 0.16,
            ry = Math.atan2(b[0] - a[0], b[1] - a[1]) + (k === 1 ? t * 5 : Math.cos(t * 2.4 + k) * 0.35);
          return trs(
            c[0] + (a[0] - c[0]) * 0.9 + w * 0.6,
            0.03,
            c[1] + (a[1] - c[1]) * 0.9 + w * 0.4,
            ry,
            0.13,
            Math.cos(t * 2.4 + k) * 0.12,
          );
        },
      });
  });
  forests.forEach((g) => {
    let n = 0;
    g.forEach((i) =>
      grid[i].near.forEach((j, e) => {
        if (n > 3 || j < i || !g.includes(j)) return;
        const a = grid[i].poly[e],
          b = grid[i].poly[(e + 1) % 4],
          ry = r() * TAU,
          k = n++;
        list.push({
          kind: 'deer',
          mesh: world.stock('d' + (k % 3), (q) => deer(q, rng(k + 3))),
          move: (t) =>
            trs(
              (a[0] + b[0]) / 2,
              gy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
              (a[1] + b[1]) / 2,
              ry + Math.sin(t * 0.23 + k) * 0.5,
              Math.max(0, Math.sin(t * 0.4 + k * 2)) * 0.09,
              0,
              1.1,
            ),
        });
      }),
    );
  });
  if (wonders.has('penguins')) {
    const at = wonders.get('penguins')!,
      j = grid[at].near.find((q) => q >= 0 && WATER.has(town.cells[q]?.kind!))!,
      [x, z] = grid[j].c,
      [hx, hz] = grid[at].c;
    for (let k = 0; k < 5; k++)
      list.push({
        kind: 'penguin',
        mesh: world.stock('pen', penguin),
        move: (t) => {
          const f = 0.35 + 0.3 * Math.sin(t * 0.35 + k * 1.3),
            s = (k - 2) * 0.17,
            dx = x - hx,
            dz = z - hz,
            l = Math.hypot(dx, dz),
            slide = k === 2;
          return trs(
            hx + dx * (0.45 + f * 0.55) - (dz / l) * s * 1.8,
            slide ? 0.13 : Math.abs(Math.sin(t * 5 + k)) * 0.03,
            hz + dz * (0.45 + f * 0.55) + (dx / l) * s * 1.8,
            Math.atan2(dx, dz) + (Math.cos(t * 0.35 + k * 1.3) < 0 ? Math.PI : 0),
            slide ? 1.45 : 0,
            slide ? 0 : Math.sin(t * 5 + k) * 0.13,
            0.92,
          );
        },
      });
  }
  if (wonders.has('sleigh')) {
    world.sleighBorn ??= world.time;
    const fly = rounds(world, town);
    list.push({ kind: 'sleigh', mesh: world.stock('sleigh', (b) => sleigh(b, rng(4))), move: (t) => fly(t, 0) });
    for (let k = 0; k < 3; k++)
      for (const s of k === 2 ? [0] : [-0.17, 0.17])
        list.push({
          kind: 'team',
          mesh: world.stock(k === 2 ? 'rudolph' : 'd1', (b) => deer(b, rng(4), { glow: k === 2 })),
          move: (t) =>
            mul(
              fly(t, -0.2 - k * 0.125),
              trs(s, Math.sin(t * 7 + k * 2 + s * 9) * 0.05, 0, 0, Math.sin(t * 7 + k * 2 + s * 9) * 0.12, 0, 0.62),
            ),
        });
  } else world.sleighBorn = undefined;
  return list;
}
// On Christmas Eve the sleigh calls at the chimneys.
function rounds(world: World, town: Town) {
  const homes = town.look.homes
      .map((i) => ({ i, a: Math.atan2(town.grid[i].c[1], town.grid[i].c[0]) }))
      .sort((p, q) => q.a - p.a),
    n = homes.length,
    calls = n <= 5 ? homes : [0, 1, 2, 3, 4].map((k) => homes[Math.floor((k * n) / 5)]),
    pts: V3[] = [];
  for (let k = 0; k < Math.max(3, calls.length); k++) {
    const h = calls[k],
      a = h?.a ?? (-k * TAU) / 3,
      b = calls[(k + 1) % calls.length]?.a ?? a - 1,
      gap = (((a - b) % TAU) + TAU) % TAU || TAU,
      m = a - gap / 2;
    if (h) {
      const c = town.grid[h.i].c;
      pts.push([c[0], world.plots[h.i].top + 1.5, c[1]]);
    }
    pts.push([Math.cos(m) * 7.4 * world.tuck, 12.6 * world.tuck, Math.sin(m) * 7.4 * world.tuck]);
  }
  const N = pts.length,
    out: number[][] = [],
    cum = [0];
  for (let k = 0; k < N; k++)
    for (let j = 0; j < 16; j++) {
      const f = j / 16,
        [a, b, c, d] = [-1, 0, 1, 2].map((o) => pts[(k + o + N) % N]);
      out.push(
        [0, 1, 2].map(
          (q) =>
            0.5 *
            (2 * b[q] +
              (c[q] - a[q]) * f +
              (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f +
              (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3),
        ),
      );
    }
  out.push(out[0]);
  for (let i = 1; i < out.length; i++)
    cum.push(cum[i - 1] + Math.hypot(...[0, 1, 2].map((q) => out[i][q] - out[i - 1][q])));
  const L = cum.at(-1)!,
    at = (s: number) => {
      s = ((s % L) + L) % L;
      let i = 1;
      while (cum[i] < s) i++;
      const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]);
      return out[i].map((v, q) => out[i - 1][q] + (v - out[i - 1][q]) * f);
    };
  const high = pts.findIndex((p) => p[1] > 12 * world.tuck) * 16,
    start = cum[Math.max(0, high)];
  return (t: number, lag: number) => {
    const s = start + (t - world.sleighBorn!) * 3.1 - lag * 7.4,
      p = at(s),
      a = at(s - 0.35),
      b = at(s + 0.35),
      l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    return trs(
      p[0],
      p[1],
      p[2],
      Math.atan2(b[0] - a[0], b[2] - a[2]),
      -Math.atan2(b[1] - a[1], l),
      0,
      1.25 * clamp((world.time - world.sleighBorn!) * 0.8),
    );
  };
}

// What it leaves behind it in the air.
export function trail(world: World) {
  const sl = world.actors.find((a) => a.kind === 'sleigh');
  if (sl)
    for (let i = 0; i < 3; i++) {
      const m = sl.move(world.time)!,
        l = 1 + Math.random();
      world.sparks.push({
        x: m[9] + (Math.random() - 0.5) * 0.3,
        y: m[10] + (Math.random() - 0.5) * 0.2,
        z: m[11] + (Math.random() - 0.5) * 0.3,
        vx: 0,
        vy: -0.2,
        vz: 0,
        g: -0.35,
        life: l,
        max: l,
        size: 0.075,
        col: [3.2, 2, 0.7],
        a: 0,
        drag: 0.5,
      });
    }
}
