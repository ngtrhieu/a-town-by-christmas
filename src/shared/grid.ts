// The ground plan: an irregular patchwork of four-sided plots, different for every seed.
// A square of triangles has random pairs merged, everything is cut into quads, and the
// result is relaxed until each plot is as square as its neighbours allow.

import { cos, hypot, sin } from './exact.ts';

export type V2 = [number, number];
export type Rand = () => number;
// One plot: its four corners, the plot across each of its sides (-1 is the glass), and its middle.
export interface Plot {
  poly: V2[];
  near: number[];
  c: V2;
}
export type Grid = Plot[];

export function rng(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SECTORS = 4,
  RINGS = 3,
  TOWN_RADIUS = 10;

// Relaxing a plan is slow, so each seed's is kept the first time, and everybody gets a copy to do with as they like.
const kept = new Map<number, Grid>();
export function makeGrid(seed: number): Grid {
  let plan = kept.get(seed);
  if (!plan) kept.set(seed, (plan = deal(seed)));
  return copy(plan);
}
// Neighbours share their corners, and so do their copies.
function copy(plan: Grid): Grid {
  const corners = new Map<V2, V2>();
  const corner = (p: V2) => {
    let q = corners.get(p);
    if (!q) corners.set(p, (q = [p[0], p[1]]));
    return q;
  };
  return plan.map(({ poly, near, c }) => ({ poly: poly.map(corner), near: [...near], c: [c[0], c[1]] }));
}
// Some patchworks leave a plot with a corner so flat that nothing could be built on it. Deal again.
function deal(seed: number): Grid {
  const rand = rng(seed * 7919 + 17);
  for (let grid: Grid; ;) if ((grid = patchwork(rand)).every((g) => sharpest(g.poly) > 0.15)) return grid;
}
const sharpest = (poly: V2[]) =>
  Math.min(
    ...poly.map((a, i) => {
      const b = poly[(i + 1) % 4],
        d = poly[(i + 3) % 4],
        u: V2 = [b[0] - a[0], b[1] - a[1]],
        v: V2 = [d[0] - a[0], d[1] - a[1]];
      return (u[0] * v[1] - u[1] * v[0]) / hypot(...u) / hypot(...v);
    }),
  );

function patchwork(rand: Rand): Grid {
  const pts: V2[] = [[0, 0]];
  const start = [0];
  for (let k = 1; k <= RINGS; k++) {
    start[k] = pts.length;
    for (let i = 0; i < SECTORS * k; i++) {
      const a = (i / (SECTORS * k)) * Math.PI * 2;
      pts.push([cos(a) * k, sin(a) * k]);
    }
  }
  const at = (k: number, i: number) => (k === 0 ? 0 : start[k] + (i % (SECTORS * k)));
  const tris: number[][] = [];
  for (let s = 0; s < SECTORS; s++)
    for (let k = 1; k <= RINGS; k++) {
      for (let i = 0; i < k; i++) tris.push([at(k, s * k + i), at(k, s * k + i + 1), at(k - 1, s * (k - 1) + i)]);
      for (let i = 0; i < k - 1; i++)
        tris.push([at(k - 1, s * (k - 1) + i), at(k, s * k + i + 1), at(k - 1, s * (k - 1) + i + 1)]);
    }

  // Merge random neighbouring triangles into quads.
  const edges = new Map<string, number[]>();
  tris.forEach((t, i) =>
    t.forEach((a, j) => {
      const b = t[(j + 1) % 3],
        key = a < b ? `${a}-${b}` : `${b}-${a}`;
      edges.set(key, [...(edges.get(key) || []), i]);
    }),
  );
  const pairs = [...edges.values()].filter((e) => e.length === 2);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  const used = new Set<number>(),
    faces: number[][] = [];
  for (const [a, b] of pairs) {
    if (used.has(a) || used.has(b)) continue;
    used.add(a).add(b);
    const lone = tris[b].find((v) => !tris[a].includes(v))!;
    const quad: number[] = [];
    tris[a].forEach((v, j) => {
      quad.push(v);
      const w = tris[a][(j + 1) % 3];
      if (tris[b].includes(v) && tris[b].includes(w)) quad.push(lone);
    });
    faces.push(quad);
  }
  tris.forEach((t, i) => used.has(i) || faces.push(t));

  // Cut every face into quads through its middle.
  const mids = new Map<string, number>(),
    quads: number[][] = [];
  const mid = (a: number, b: number) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!mids.has(key)) mids.set(key, pts.push([(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]) - 1);
    return mids.get(key)!;
  };
  for (const f of faces) {
    const n = f.length;
    const c = pts.push([0, 1].map((k) => f.reduce((s, v) => s + pts[v][k], 0) / n) as V2) - 1;
    for (let i = 0; i < n; i++) quads.push([f[i], mid(f[i], f[(i + 1) % n]), c, mid(f[(i + n - 1) % n], f[i])]);
  }

  // Who shares which edge.
  const share = new Map<string, number[]>();
  quads.forEach((q, i) =>
    q.forEach((a, j) => {
      const b = q[(j + 1) % 4],
        key = a < b ? `${a}-${b}` : `${b}-${a}`;
      share.set(key, [...(share.get(key) || []), i]);
    }),
  );
  const rim = new Set<number>();
  const near = quads.map((q, i) =>
    q.map((a, j) => {
      const b = q[(j + 1) % 4],
        s = share.get(a < b ? `${a}-${b}` : `${b}-${a}`)!;
      if (s.length === 1) {
        rim.add(a);
        rim.add(b);
        return -1;
      }
      return s[0] === i ? s[1] : s[0];
    }),
  );

  // Relax.
  const side = Math.sqrt((Math.PI * (TOWN_RADIUS * TOWN_RADIUS)) / quads.length),
    half = side * Math.SQRT1_2;
  for (const p of pts) {
    p[0] *= TOWN_RADIUS / RINGS;
    p[1] *= TOWN_RADIUS / RINGS;
  }
  for (let pass = 0; pass < 140; pass++) {
    const push = pts.map(() => [0, 0, 0]);
    for (const q of quads) {
      const cx = q.reduce((s, v) => s + pts[v][0], 0) / 4,
        cy = q.reduce((s, v) => s + pts[v][1], 0) / 4;
      let ax = 0,
        ay = 0;
      q.forEach((v, i) => {
        const x = pts[v][0] - cx,
          y = pts[v][1] - cy;
        [
          [x, y],
          [y, -x],
          [-x, -y],
          [-y, x],
        ][i].forEach((n, k) => (k ? (ay += n) : (ax += n)));
      });
      const len = hypot(ax, ay) || 1;
      ax *= half / len;
      ay *= half / len;
      q.forEach((v, i) => {
        const [tx, ty] = [
          [ax, ay],
          [-ay, ax],
          [-ax, -ay],
          [ay, -ax],
        ][i];
        push[v][0] += cx + tx - pts[v][0];
        push[v][1] += cy + ty - pts[v][1];
        push[v][2]++;
      });
    }
    pts.forEach((p, i) => {
      p[0] += (push[i][0] / push[i][2]) * 0.35;
      p[1] += (push[i][1] / push[i][2]) * 0.35;
      if (rim.has(i)) {
        const r = hypot(p[0], p[1]);
        p[0] *= TOWN_RADIUS / r;
        p[1] *= TOWN_RADIUS / r;
      }
    });
  }
  return quads.map((q, i) => {
    const poly = q.map((v) => pts[v]);
    return { poly, near: near[i], c: [0, 1].map((k) => poly.reduce((s, p) => s + p[k], 0) / 4) as V2 };
  });
}
