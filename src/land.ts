// The lie of the land. In the second edition always a mountain at the back and a river running from its foot to the glass;
// since the third either of them may be missing, and what there is comes in more shapes. The fourth is the third, spread out as far as the glass.
import { rng } from './grid.ts';
import type { Grid, V2 } from './grid.ts';
import type { V3 } from './mesh.ts';

export interface Line {
  pts: V2[];
  cum: number[];
  L: number;
  loop: boolean;
  at: (s: number) => V2;
  dir: (s: number, e?: number) => V2;
}
export type Ground = 'flat' | 'peak' | 'river';
export interface River extends Line {
  cells: number[];
  span: Map<number, V2>;
  sides: Map<number, V2>;
} // for each plot, where along the river it lies, and the sides it comes in and goes out by
export interface Land {
  kind: Ground[];
  h: number[];
  river: River | null;
  peaks: number[];
  built: number[]; // plots on the mountain with something on them
  at: (x: number, z: number) => number; // how high the ground is
  valley: (i: number, want?: number) => V2; // where a ski run from there ends
  source?: number;
  avoid?: V3[]; // [x, z, how much room to leave], for a ski run to keep clear of
  fall?: { at: V2; in: V2; h: number } | null;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const WATERLINE = -0.2,
  SUMMIT = 2.8;

export const sideMid = (poly: V2[], i: number): V2 => [
  (poly[i][0] + poly[(i + 1) % 4][0]) / 2,
  (poly[i][1] + poly[(i + 1) % 4][1]) / 2,
];
export const centre = (poly: V2[]) => [0, 1].map((k) => poly.reduce((s, p) => s + p[k], 0) / 4) as V2;
export function sideIn(poly: V2[], i: number): V2 {
  // straight into the plot from one of its sides
  const a = poly[i],
    b = poly[(i + 1) % 4],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n: V2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
    c = centre(poly),
    m = sideMid(poly, i);
  return n[0] * (c[0] - m[0]) + n[1] * (c[1] - m[1]) < 0 ? [-n[0], -n[1]] : n;
}
// A smooth way through a plot from side to side, or to a stop in the middle. Water and rails both use it.
export function curve(poly: V2[], a: number, b: number | null = null, n = 10): V2[] {
  const P = sideMid(poly, a),
    u = sideIn(poly, a),
    c = centre(poly);
  const Q = b === null ? [c[0] + (c[0] - P[0]) * 0.3, c[1] + (c[1] - P[1]) * 0.3] : sideMid(poly, b),
    L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
  const w = b === null ? [(P[0] - Q[0]) / L, (P[1] - Q[1]) / L] : sideIn(poly, b),
    k = L * 0.42;
  return [...Array(n + 1)].map((_, i) => {
    const t = i / n,
      s = 1 - t,
      [e, f, g, h] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    return [0, 1].map((j) => e * P[j] + f * (P[j] + u[j] * k) + g * (Q[j] + w[j] * k) + h * Q[j]) as V2;
  });
}
// A path you can ask for the point `s` along it.
export function line(pts: V2[], loop = false): Line {
  const p = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1e-5),
    cum = [0];
  if (loop && Math.hypot(p[0][0] - p.at(-1)![0], p[0][1] - p.at(-1)![1]) > 1e-5) p.push(p[0]);
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = cum.at(-1)!;
  const at = (s: number): V2 => {
    if (loop) s = ((s % L) + L) % L;
    let i = 1;
    while (i < p.length - 1 && cum[i] < s) i++;
    const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]);
    return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f];
  };
  const dir = (s: number, e = 0.3): V2 => {
    const a = at(s - e),
      b = at(s + e),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  return { pts: p, cum, L, loop, at, dir };
}

// The cheapest way from plot to plot.
export function way(grid: Grid, from: number, to: number, cost: (j: number) => number): number[] | null {
  const best = new Map([[from, 0]]),
    prev = new Map<number, number>(),
    open = new Set([from]);
  while (open.size) {
    let i = -1;
    for (const j of open) if (i < 0 || best.get(j)! < best.get(i)!) i = j;
    if (i === to) {
      const path = [i];
      while (prev.has(path[0])) path.unshift(prev.get(path[0])!);
      return path;
    }
    open.delete(i);
    for (const j of grid[i].near)
      if (j >= 0) {
        const c = best.get(i)! + cost(j);
        if (c < (best.get(j) ?? Infinity)) {
          best.set(j, c);
          prev.set(j, i);
          open.add(j);
        }
      }
  }
  return null;
}

export const flat = (grid: Grid): Land => ({
  kind: grid.map(() => 'flat'),
  h: grid.map(() => 0),
  river: null,
  peaks: [],
  built: [],
  at: () => 0,
  valley: () => [0, 0],
});

// What the third edition may be: mountain and river 45%, mountain 25%, river 20%, open snow 10%.
export function lie(seed: number, edition: number) {
  if (edition < 3) return { hill: true, stream: true, many: 10, swing: 1.5, bend: 1.3, stray: 1.8 };
  const z = rng(seed * 977 + 5),
    u = z();
  return {
    hill: u < 0.7,
    stream: u < 0.45 || (u >= 0.7 && u < 0.9),
    many: 5 + Math.floor(z() * 9),
    swing: 2.6,
    bend: 2.4,
    stray: 1 + z() * 4,
  };
}
export function makeLand(seed: number, grid: Grid, edition = 2): Land {
  const form = lie(seed, edition),
    RIM = edition < 4 ? 12.4 : 10.12; // where the glass is
  const r = rng(seed * 613 + 29),
    kind = grid.map((): Ground => 'flat'),
    h = grid.map(() => 0);
  const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))),
    angle = (i: number) => Math.atan2(grid[i].c[1], grid[i].c[0]);
  // The mountain stands on the far side of the globe as it is first held.
  const a = -Math.PI / 2 + (r() - 0.5) * form.swing,
    top = [Math.cos(a) * 6.4, Math.sin(a) * 6.4],
    far = (i: number) => Math.hypot(grid[i].c[0] - top[0], grid[i].c[1] - top[1]);
  const near = grid
      .map((_, i) => i)
      .sort((p, q) => far(p) - far(q))
      .slice(0, form.many),
    peaks = form.hill ? [near[0]] : [];
  for (const i of peaks) for (const j of grid[i].near) if (near.includes(j) && !peaks.includes(j)) peaks.push(j);
  peaks.sort((p, q) => far(p) - far(q));
  peaks.forEach((i) => {
    kind[i] = 'peak';
  });

  // The river: out of the mountain's foot, across the town, away under the glass at the front. With no mountain it comes in under the glass as well.
  const rim = (to: number) =>
    grid
      .map((_, i) => i)
      .filter((i) => kind[i] === 'flat' && grid[i].near.includes(-1))
      .sort((p, q) => turn(angle(p), to) - turn(angle(q), to))[0];
  const foot = !form.hill
    ? [rim(a)]
    : grid
        .map((_, i) => i)
        .filter((i) => kind[i] === 'flat' && !grid[i].near.includes(-1) && grid[i].near.some((j) => kind[j] === 'peak'))
        .sort((p, q) => Math.hypot(...grid[p].c) - Math.hypot(...grid[q].c));
  const out = Math.PI / 2 + (r() - 0.5) * form.bend,
    mouth = rim(out);
  const luck = grid.map(() => r()),
    cells: number[] = !form.stream
      ? []
      : way(grid, foot[0], mouth, (j) =>
          kind[j] === 'peak'
            ? 99
            : 1 +
              luck[j] * form.stray +
              (j !== mouth && grid[j].near.includes(-1) ? 3 : 0) +
              (grid[j].near.some((k) => kind[k] === 'peak') ? 2 : 0),
        )!;
  cells.forEach((i) => {
    kind[i] = 'river';
  });
  const spring = form.stream ? grid[cells[0]].near.findIndex((j) => (form.hill ? kind[j] === 'peak' : j < 0)) : -1,
    pts: V2[] = [],
    span = new Map<number, V2>(),
    sides = new Map<number, V2>();
  if (form.stream && !form.hill) {
    const m = sideMid(grid[cells[0]].poly, spring),
      l = Math.hypot(...m);
    pts.push([(m[0] / l) * RIM, (m[1] / l) * RIM], m);
  } else if (form.stream) {
    const m = sideMid(grid[cells[0]].poly, spring),
      n = sideIn(grid[cells[0]].poly, spring);
    pts.push([m[0] - n[0] * 0.3, m[1] - n[1] * 0.3]);
  }
  let from = spring;
  cells.forEach((i, k) => {
    const to = k < cells.length - 1 ? grid[i].near.indexOf(cells[k + 1]) : grid[i].near.indexOf(-1),
      at = line([...pts, sideMid(grid[i].poly, from)]).L;
    pts.push(...curve(grid[i].poly, from, to));
    span.set(i, [at, line(pts).L]);
    sides.set(i, [from, to]);
    from = k < cells.length - 1 ? grid[cells[k + 1]].near.indexOf(i) : -1;
  });
  if (form.stream) {
    const p = pts.at(-1)!,
      l = Math.hypot(...p);
    pts.push([(p[0] / l) * RIM, (p[1] / l) * RIM]);
  }
  const river = form.stream ? { cells, span, sides, ...line(pts) } : null,
    course = river ? [...Array(91)].map((_, i) => river.at((river.L * i) / 90)) : [];

  // One long slope from the summit to wherever the mountain ends, gentle enough to ski down. Whatever is
  // built on it gets a level place to stand, and the river leaves over a ledge.
  const T = form.hill ? grid[peaks[0]].c : [0, 0],
    size = Math.max(...peaks.flatMap((i) => grid[i].poly.map((p) => Math.hypot(p[0] - T[0], p[1] - T[1]))));
  const gap = (x: number, z: number, p: V2, q: V2) => {
    const dx = q[0] - p[0],
      dz = q[1] - p[1],
      t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz));
    return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t);
  };
  const inside = (poly: V2[], x: number, z: number) => {
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const p = poly[i],
        q = poly[(i + 1) % 4],
        c = Math.sign((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]));
      if (s && c && c !== s) return false;
      s = c || s;
    }
    return true;
  };
  const hem = peaks.flatMap((i) =>
    grid[i].near.flatMap((j, e) =>
      j >= 0 && kind[j] === 'peak' ? [] : [[grid[i].poly[e], grid[i].poly[(e + 1) % 4]]],
    ),
  );
  const cone = (x: number, z: number) => {
    let e = 9;
    for (const [p, q] of hem) e = Math.min(e, gap(x, z, p, q));
    const d = Math.hypot(x - T[0], z - T[1]);
    return SUMMIT * (e / (e + d)) ** 1.08;
  };
  const falls = form.hill && form.stream,
    source = falls ? grid[cells[0]].near[spring] : -1,
    S: V2[] = grid[source]?.poly,
    lipSide = falls ? grid[source].near.indexOf(cells[0]) : -1,
    lipAt = (falls && sideMid(S, lipSide)) as V2,
    lipIn = (falls && sideIn(S, lipSide)) as V2,
    ledge = falls ? Math.max(1.25, cone(...grid[source].c)) : 0;
  const shelf = (x: number, z: number) => {
    let o = 9;
    for (let i = 0; i < 4; i++) if (i !== lipSide) o = Math.min(o, gap(x, z, S[i], S[(i + 1) % 4]));
    return ledge * smooth(0, 0.6, o) * smooth(0.1, 0.4, (x - lipAt[0]) * lipIn[0] + (z - lipAt[1]) * lipIn[1]);
  };
  peaks.forEach((i) => {
    h[i] = i === source ? ledge : cone(...grid[i].c);
  });
  const pads = new Map(
    peaks.map((i) => [
      i,
      grid[i].poly.map((p) => [0, 1].map((k) => grid[i].c[k] + (p[k] - grid[i].c[k]) * 0.68) as V2),
    ]),
  );
  const land: Omit<Land, 'at' | 'valley'> & Partial<Land> = {
    kind,
    h,
    river,
    peaks,
    source,
    built: [],
    avoid: [],
    fall: falls ? { at: lipAt, in: lipIn, h: ledge } : null,
  };
  const hill = (x: number, z: number) => {
    if (Math.hypot(x - T[0], z - T[1]) > size) return 0;
    const i = peaks.find((j) => inside(grid[j].poly, x, z));
    if (i === undefined) return 0;
    let up = cone(x, z);
    if (i === source) up = Math.max(up, shelf(x, z));
    if (!land.built.includes(i)) return up;
    const pad = pads.get(i)!,
      d = inside(pad, x, z) ? 0 : Math.min(...pad.map((p, k) => gap(x, z, p, pad[(k + 1) % 4])));
    return up + (h[i] - up) * (1 - smooth(0, 0.34, d));
  };
  land.at = (x, z) => {
    let d = 9;
    for (const p of course) d = Math.min(d, Math.hypot(x - p[0], z - p[1]));
    const up = hill(x, z);
    return up - 0.55 * (1 - smooth(0.34, 0.86, d)) * (1 - clamp(up * 2.5));
  };

  // Corners where only level plots meet: somewhere for a ski run to end.
  const corners = new Map<string, { p: V2; ok: boolean }>();
  grid.forEach((g, i) =>
    g.poly.forEach((p) => {
      const k = p.map((v) => v.toFixed(3)).join();
      const e = corners.get(k) || { p, ok: true };
      e.ok &&= kind[i] === 'flat';
      corners.set(k, e);
    }),
  );
  const landings = [...corners.values()].filter((e) => e.ok && Math.hypot(...e.p) < 9).map((e) => e.p);
  const wet = (p: V2) => course.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.75),
    known = new Map<string, V2>();
  let stale = '';
  land.valley = (i, want = 3.4) => {
    // about so far away, and not through the river, or a house, or a train
    const c = grid[i].c,
      key = `${i}:${want}`,
      now = JSON.stringify(land.avoid);
    if (now !== stale) {
      stale = now;
      known.clear();
    }
    if (known.has(key)) return known.get(key)!;
    let best: [number, V2] | null = null;
    for (const p of landings) {
      let s = Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - want) + Math.hypot(...p) * 0.12;
      for (let k = 1; k <= 10; k++)
        if (wet([c[0] + ((p[0] - c[0]) * k) / 10, c[1] + ((p[1] - c[1]) * k) / 10])) s += 0.8;
      for (const [x, z, o] of land.avoid!) {
        const D = gap(x, z, c, p);
        if (D < o) s += 0.7;
      }
      if (!best || s < best[0]) best = [s, p];
    }
    known.set(key, best![1]);
    return best![1];
  };
  return land as Land;
}
