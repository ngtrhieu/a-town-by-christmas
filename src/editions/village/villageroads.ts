// What the roads of A Village by Midnight are for: the path from a door to the road, the steps up the hill, and the small places where a road ends.
// Which of them goes where is decided by `arrivals`, in village.ts. All of it is drawn in the village's own measure, with its front towards +z.
import { MAT } from '../../shared/mesh.ts';
import { line, sideIn, sideMid } from '../../shared/land.ts';
import { rng } from '../../shared/grid.ts';
import { GOLD, STONE, WOOD } from '../../shared/models.ts';
import { arrivals } from './village.ts';
import { clump, flowers, jar, lamp, pot, roof, tree, BAMBOO, CANE, RED } from './villagemodels.ts';
import { thatch } from './villagevaried.ts';
import type { Builder } from '../../shared/mesh.ts';
import type { Rand, V2 } from '../../shared/grid.ts';
import type { Town } from '../../shared/town.ts';
import type { Arrivals, Place } from './village.ts';

const DIRT = '#c89f66',
  WET = '#3f7f9a';

// ---------- small places ----------
const incense = (m: Builder, x: number, y: number, z: number) => {
  m.cyl(x, y, z, 0.035, 0.045, 0.06, 8, GOLD, MAT.metal);
  for (let i = -1; i < 2; i++) m.bar([x + i * 0.014, y + 0.05, z], [x + i * 0.03, y + 0.17, z], 0.008, RED, MAT.bare);
};
const seat = (m: Builder, x: number, z: number, ry: number) =>
  m.at(
    x,
    0,
    z,
    () => {
      m.box(0, 0.13, 0, 0.44, 0.035, 0.15, '#a9793f', MAT.bare);
      for (const s of [-1, 1]) m.box(s * 0.16, 0, 0, 0.04, 0.13, 0.12, WOOD, MAT.bare);
    },
    { ry },
  );
const PLACES: Record<Place, (m: Builder, r: Rand) => void> = {
  altar(m, r) {
    // for the spirits of the road: red, on a plinth, and never without flowers
    m.box(0, 0, 0, 0.56, 0.08, 0.46, STONE, MAT.bare);
    m.box(0, 0.08, -0.03, 0.42, 0.14, 0.32, '#b3aea4', MAT.bare);
    m.box(0, 0.22, -0.06, 0.36, 0.26, 0.2, '#d8342a', MAT.bare);
    m.box(0, 0.24, 0.045, 0.2, 0.19, 0.012, '#ffd68a', MAT.window, 0.4);
    roof(m, 0.58, 0.44, 0.48, 0.2, { curl: 0.07, n: 8 });
    incense(m, 0, 0.22, 0.09);
    for (const s of [-1, 1]) {
      pot(m, r, s * 0.34, 0.16, s > 0 ? '#ffd02e' : '#f6a82a', 0.8);
      lamp(m, s * 0.24, 0.4, 0.14, 0.55);
    }
  },
  well(m) {
    m.cyl(0, 0, 0, 0.27, 0.24, 0.24, 12, '#a5826a', MAT.bare);
    m.cyl(0, 0.235, 0, 0.19, 0.19, 0.012, 12, WET, MAT.bare);
    for (const s of [-1, 1]) m.bar([s * 0.27, 0, 0], [s * 0.27, 0.66, 0], 0.04, WOOD, MAT.bare);
    m.bar([-0.33, 0.64, 0], [0.33, 0.64, 0], 0.04, WOOD, MAT.bare);
    m.bar([0.06, 0.64, 0], [0.06, 0.38, 0], 0.012, CANE, MAT.bare);
    m.cyl(0.06, 0.28, 0, 0.05, 0.07, 0.11, 8, '#8a5a34', MAT.bare);
    jar(m, -0.36, 0.22, 0.6);
    m.cyl(0.36, 0, 0.2, 0.06, 0.08, 0.12, 8, '#8a5a34', MAT.bare);
  },
  rest(m) {
    // a roof, something to sit on, and cool water for whoever has walked far
    for (const x of [-0.3, 0.3]) for (const z of [-0.16, 0.16]) m.bar([x, 0, z], [x, 0.6, z], 0.035, BAMBOO, MAT.bare);
    thatch(m, 0.9, 0.62, 0.58, 0.24);
    seat(m, -0.05, -0.05, 0);
    jar(m, 0.34, 0.24, 0.55);
    lamp(m, 0, 0.44, 0.2, 0.6);
  },
  banyan(m, r) {
    tree(m, r, 0, -0.06, 0.72, { leaf: '#4c8a3c' });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      m.bar(
        [Math.cos(a) * 0.06, 0.2, Math.sin(a) * 0.06 - 0.06],
        [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2 - 0.06],
        0.04,
        WOOD,
        MAT.bare,
      );
    }
    incense(m, 0.08, 0, 0.2);
    lamp(m, 0.24, 0.5, 0.1, 0.6);
    seat(m, -0.3, 0.2, 0.5);
  },
  landing(m) {
    // planks out to the water
    for (let i = 0; i < 7; i++)
      m.box(0, 0.04, 0.16 - i * 0.12, 0.5, 0.035, 0.1, i % 2 ? '#a9793f' : '#8f6434', MAT.bare);
    for (const s of [-1, 1])
      for (const z of [0.1, -0.5]) m.bar([s * 0.25, -0.5, z], [s * 0.25, 0.3, z], 0.045, CANE, MAT.bare);
    m.cyl(-0.38, 0, 0.16, 0.09, 0.12, 0.12, 9, '#c9a05a', MAT.bare);
    jar(m, 0.4, 0.18, 0.55);
    lamp(m, 0.25, 0.42, -0.5, 0.7);
  },
  washing(m) {
    for (let i = 0; i < 3; i++) m.box(0, 0.06 - i * 0.03, 0.06 - i * 0.14, 0.52, 0.05, 0.15, STONE, MAT.bare);
    jar(m, -0.36, 0.14, 0.62);
    m.cyl(0.32, 0, 0.14, 0.11, 0.14, 0.07, 10, '#c9a05a', MAT.bare);
    m.ball(0.32, 0.08, 0.14, 0.09, '#6a4fb0', MAT.bare, 0, 7, 0.6);
  },
  hut(m) {
    // where they wait for the rain to pass
    for (const x of [-0.26, 0.26]) for (const z of [-0.18, 0.14]) m.bar([x, 0, z], [x, 0.5, z], 0.035, CANE, MAT.bare);
    m.box(0, 0.14, -0.02, 0.56, 0.03, 0.36, '#b98d48', MAT.bare);
    thatch(m, 0.84, 0.66, 0.48, 0.28);
    for (let i = 0; i < 3; i++) {
      m.cyl(0.4, 0, -0.1 + i * 0.15, 0.075, 0.03, 0.14, 7, '#d9a63a', MAT.bare);
      m.cyl(0.4, 0.14, -0.1 + i * 0.15, 0.03, 0.1, 0.13, 7, '#f3c94c', MAT.bare);
    }
  },
  drying(m) {
    m.box(0, 0.01, 0, 0.7, 0.02, 0.46, '#c9ad68', MAT.bare);
    m.box(0, 0.025, 0, 0.6, 0.02, 0.37, '#f0bd3c', MAT.bare);
    m.bar([-0.16, 0.06, 0.14], [0.26, 0.06, -0.2], 0.022, WOOD, MAT.bare);
    for (const s of [-1, 1]) {
      m.cyl(s * 0.42, 0, -0.14, 0.09, 0.13, 0.11, 9, '#c9a05a', MAT.bare);
      m.ball(s * 0.42, 0.11, -0.14, 0.11, '#f0bd3c', MAT.bare, 0, 8, 0.45);
    }
  },
  shrine(m, r) {
    // for the mountain: cut stone, two lamps, and somebody has been up this morning already
    m.box(0, 0, -0.06, 0.5, 0.1, 0.36, '#8f8b80', MAT.bare);
    for (const s of [-1, 1]) m.box(s * 0.16, 0.1, -0.08, 0.09, 0.3, 0.24, '#a5a094', MAT.bare);
    m.box(0, 0.1, -0.16, 0.26, 0.3, 0.06, '#8f1f1c', MAT.bare);
    roof(m, 0.6, 0.46, 0.4, 0.2, { curl: 0.08, n: 8 });
    incense(m, 0, 0.1, 0.02);
    for (const s of [-1, 1]) {
      lamp(m, s * 0.27, 0.34, 0.1, 0.6);
      pot(m, r, s * 0.34, 0.1, '#ffd02e', 0.7);
    }
  },
  lookout(m, r) {
    tree(m, r, -0.26, -0.16, 0.62, { leaf: '#3f7f45' });
    seat(m, 0.12, -0.04, 0);
    m.bar([0.4, 0, -0.1], [0.4, 0.62, -0.1], 0.035, CANE, MAT.bare);
    lamp(m, 0.4, 0.46, 0, 0.75);
  },
  spring(m, r) {
    // a bamboo pipe out of the rock, and a basin that is always full
    m.ball(0, 0.1, -0.2, 0.26, '#8d8a80', MAT.bare, 0, 7, 0.9);
    m.bar([0, 0.3, -0.16], [0, 0.24, 0.1], 0.045, BAMBOO, MAT.bare);
    m.bar([0, 0.23, 0.1], [0, 0.12, 0.12], 0.018, '#bfe6f0', MAT.ice);
    m.cyl(0, 0, 0.1, 0.2, 0.16, 0.13, 9, '#a5a094', MAT.bare);
    m.cyl(0, 0.125, 0.1, 0.14, 0.14, 0.012, 9, WET, MAT.bare);
    clump(m, r, 0.3, -0.18, 0, 0.3, 3);
    flowers(m, r, -0.3, 0, 4, 0.1, ['#fbf7f2', '#ffd02e']);
  },
};

// ---------- where everything is ----------
// The corners of a path rounded off, and its two ends where they were.
const smooth = (pts: V2[], times = 2): V2[] =>
  times
    ? smooth(
        [
          pts[0],
          ...pts.slice(1).flatMap((q, i): V2[] => {
            const p = pts[i],
              on = (f: number): V2 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
            return [...(i ? [on(0.25)] : []), ...(i < pts.length - 2 ? [on(0.75)] : [])];
          }),
          pts.at(-1)!,
        ],
        times - 1,
      )
    : pts;
type Climb = Arrivals['climbs'][number];
// The last thing that a path comes past before it gets where it is going.
const last = ({ grid }: Town, { road, side, way, goal }: Climb): V2 =>
  goal >= 0 && way.length ? grid[way.at(-1)!].c : sideMid(grid[road].poly, side);
function climb(town: Town, c: Climb): V2[] {
  const { grid, land } = town,
    { poly } = grid[c.road],
    m = sideMid(poly, c.side),
    n = sideIn(poly, c.side),
    end = grid[c.goal >= 0 ? c.goal : c.way[0]].c,
    from = last(town, c),
    far = Math.hypot(end[0] - from[0], end[1] - from[1]),
    // to the doorstep, or far enough up to see something
    short = c.goal >= 0 ? Math.min(0.92, far - 0.05) : far * (c.way[0] === land.peaks[0] ? 0.6 : 0.3),
    // straight up to somebody's door it is steep, and begins further back
    foot = c.goal >= 0 && !c.way.length ? 0.75 : 0.5,
    start: V2[] = land.kind[c.road] === 'river' ? [] : [[m[0] + n[0] * foot, m[1] + n[1] * foot]];
  return smooth([
    ...start,
    m,
    ...(c.goal >= 0 ? c.way.map((p) => grid[p].c) : []),
    [end[0] + ((from[0] - end[0]) * short) / far, end[1] + ((from[1] - end[1]) * short) / far],
  ]);
}
// Whoever lives at the top of the stairs looks down them.
export function lookout(town: Town, plot: number): V2 | null {
  if (town.land.kind[plot] !== 'peak') return null;
  const c = arrivals(town).climbs.find((c) => c.goal === plot);
  return c ? last(town, c) : null;
}
// What has to stay clear of bushes.
export const paths = (town: Town): V2[][] =>
  arrivals(town).climbs.map((c) => {
    const L = line(climb(town, c)),
      n = Math.ceil(L.L / 0.2);
    return [...Array(n + 1)].map((_, k) => L.at((k * L.L) / n));
  });

export function ways(b: Builder, town: Town) {
  const { grid, cells, land } = town,
    { doors, climbs, ends } = arrivals(town),
    { track } = town.look;
  // ---------- from a door to the road ----------
  for (const [j, { road, side }] of doors) {
    const m = sideMid(grid[j].poly, side),
      n = sideIn(grid[j].poly, side),
      pts: V2[] = [[m[0] + n[0] * 0.5, m[1] + n[1] * 0.5], m];
    if (land.kind[road] !== 'river') {
      const all = track.get(road)!.pairs.flatMap(([p, q]) => town.curveOf(road, p, q)),
        off = (p: V2) => Math.hypot(p[0] - m[0] + n[0] * 0.3, p[1] - m[1] + n[1] * 0.3);
      pts.push(all.reduce((a, p) => (off(p) < off(a) ? p : a)));
    }
    const L = line(smooth(pts)),
      steps = Math.max(3, Math.round(L.L / 0.17));
    for (let k = 0; k < steps; k++) {
      const s = ((k + 0.5) * L.L) / steps,
        p = L.at(s),
        d = L.dir(Math.max(0.03, Math.min(L.L - 0.03, s)), 0.03),
        ry = Math.atan2(d[0], d[1]);
      b.box(p[0], 0.008, p[1], 0.5, 0.024, L.L / steps + 0.06, DIRT, MAT.bare, 0, ry);
      for (const o of [-0.1, 0.1])
        b.box(
          p[0] + d[1] * o,
          0.02,
          p[1] - d[0] * o,
          0.17,
          0.034,
          L.L / steps - 0.035,
          (k + (o > 0 ? 1 : 0)) % 2 ? '#b9a48c' : '#a8937c',
          MAT.bare,
          0,
          ry,
        );
    }
  }
  // ---------- up the hill ----------
  for (const c of climbs) {
    const L = line(climb(town, c)),
      steps = Math.max(5, Math.round(L.L / 0.11)),
      top = c.goal >= 0 ? land.h[c.goal] : 0,
      steep = Math.max(1, top / (L.L * 0.85));
    for (let k = 0; k < steps; k++) {
      const s = ((k + 0.5) * L.L) / steps,
        p = L.at(s),
        d = L.dir(Math.max(0.04, Math.min(L.L - 0.04, s)), 0.04),
        wide = 0.52 + (k % 3) * 0.03,
        // level from side to side, so as high as the higher side of it
        ground = [-0.22, 0, 0.22].map((o) => land.at(p[0] + d[1] * o, p[1] - d[0] * o)),
        y = Math.max(...ground, 0) + 0.045,
        up = c.goal >= 0 ? Math.max(y, top + 0.04 - L.L * (1 - (k + 1) / steps) * steep) : y,
        foot = Math.min(...ground) - 0.12;
      b.box(
        p[0],
        foot,
        p[1],
        wide,
        up - foot,
        L.L / steps + 0.03,
        k % 2 ? '#aaa59a' : '#99948a',
        MAT.bare,
        0,
        Math.atan2(d[0], d[1]),
      );
      // something to hold on to, and a light to come down by
      if (c.goal >= 0 && k % 7 === 5 && s < L.L - 0.3) {
        const o = (k % 2 ? 1 : -1) * 0.34,
          [x, z] = [p[0] + d[1] * o, p[1] - d[0] * o];
        b.bar([x, foot, z], [x, up + 0.42, z], 0.035, CANE, MAT.bare);
        lamp(b, x, up + 0.3, z, 0.6);
      }
    }
    if (c.top) {
      const p = L.at(L.L),
        d = L.dir(L.L - 0.04, 0.04),
        at: V2 = [p[0] + d[0] * 0.34, p[1] + d[1] * 0.34],
        y = Math.max(land.at(...p), land.at(...at)) + 0.05;
      // level ground to stand on, built up out of the slope
      b.cyl(at[0], y - 0.9, at[1], 0.4, 0.52, 0.9, 9, '#8b857a', MAT.bare);
      b.cyl(at[0], y - 0.02, at[1], 0.49, 0.5, 0.03, 9, '#b39a72', MAT.bare);
      b.at(at[0], y, at[1], () => PLACES[c.top!](b, rng(c.road * 31 + 7)), { ry: Math.atan2(-d[0], -d[1]) });
    }
  }
  // ---------- where a road ends ----------
  for (const { road, side, place } of ends) {
    const m = sideMid(grid[road].poly, side),
      n = sideIn(grid[road].poly, side),
      // a bridge has no room for anything, so there it is on the bank
      k = land.kind[road] === 'river' ? -0.5 : 0.26,
      at: V2 = [m[0] + n[0] * k, m[1] + n[1] * k];
    b.cyl(at[0] + n[0] * 0.08, -0.02, at[1] + n[1] * 0.08, 0.62, 0.52, 0.068, 15, DIRT, MAT.bare);
    b.at(
      at[0] - n[0] * 0.1,
      0.045,
      at[1] - n[1] * 0.1,
      () => PLACES[place](b, rng(road * 31 + side * 7 + (cells[road]!.v ?? 0))),
      {
        ry: Math.atan2(n[0], n[1]),
      },
    );
  }
}
