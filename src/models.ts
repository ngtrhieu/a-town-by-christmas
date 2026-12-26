// Everything the town can contain. Each model draws around its own origin, standing on y = 0.
import { MAT, mix, trs, mul } from './mesh.ts';
import type { Rand, V2 } from './grid.ts';
import type { Builder, Colour, Mat4x3, V3 } from './mesh.ts';

// What lies across one side of a plot: what is built there, and whether it is a home, a street, or water that joins ours. `wall`: how high the house next door is.
export interface Side {
  kind: string | null;
  home: boolean;
  wall: number;
  water: boolean;
  road: boolean;
}
export type Pose = (Mat4x3 & { in?: undefined }) | { in: Mat4x3; m: Mat4x3 };
export interface PartOptions {
  glass?: boolean;
}
export interface Halt {
  y: number;
  ry: number;
  spots: V2[][];
} // a platform: for each passenger, where to wait and where to step aboard
// What a model is told about its plot, and how it asks for anything that is not a plain mesh. Everything is in the model's own measure.
export interface Ctx {
  r: Rand;
  q: Rand; // chance: q is for what must not change when the plot does
  n: number;
  sides: Side[];
  poly: V2[];
  front: number;
  first: boolean;
  spring: boolean;
  back: boolean;
  down: number;
  aim: { ry: number };
  ground: (x: number, z: number) => number;
  free: (x: number, z: number, r?: number) => boolean;
  lift: (k: number, f: number) => number;
  track: V2[][];
  flow: V2[] | null;
  now: () => Date;
  top: number;
  halt?: Halt;
  ice?: string;
  light: (x: number, z: number, col: Colour, rad: number, k: number, fire?: boolean) => void;
  smoke: (x: number, y: number, z: number, kind: string) => void;
  part: (fn: (b: Builder) => void, move: (t: number) => Pose, o?: PartOptions) => void;
}
export type Model = (m: Builder, ctx: Ctx, more?: any) => void; // `more` is for the few that are parts of others: a colour, or a height

const TAU = Math.PI * 2;
const TRIM = '#fff0da',
  WOOD = '#6b432c',
  DARK = '#33261f',
  GOLD = '#e9b44c',
  RED = '#c23a2e',
  GREEN = '#2f6b4f',
  SNOW = '#f7fbff',
  STONE = '#9a9690';
const WALLS = ['#b93a2f', '#e2a13f', '#f1dcb8', '#2f7f7b', '#dc8a80', '#8ca678', '#5f8bb0', '#c96a3b', '#efe6d6'];
const ROOFS = ['#5a3b36', '#46505c', '#7b3a33', '#3d4b48'];
const BULBS = ['#ff4b38', '#ffc24a', '#49d08a', '#58a8ff', '#ff8ad0'];
const COATS = ['#c23a2e', '#2f7f7b', '#e2a13f', '#5f6fb0', '#8a4d7a', '#4f7d4a', '#d8745a'];
const SKIN = ['#f3cfae', '#d9a378', '#a86f48', '#6f4630'];
const pick = <T>(r: Rand, list: T[]) => list[Math.floor(r() * list.length)];

// ---------- helpers ----------
// Move each edge of a convex plot inwards by its own amount.
export function inset(poly: number[][], by: number | number[]): V2[] {
  const cx = poly.reduce((s, p) => s + p[0], 0) / 4,
    cz = poly.reduce((s, p) => s + p[1], 0) / 4;
  const lines = poly.map((a, i) => {
    const b = poly[(i + 1) % 4],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    if (n[0] * (a[0] - cx) + n[1] * (a[1] - cz) < 0) n = [-n[0], -n[1]];
    const d = typeof by === 'number' ? by : by[i];
    return { n, c: n[0] * a[0] + n[1] * a[1] - d };
  });
  return poly.map((_, i) => {
    const p = lines[(i + 3) % 4],
      q = lines[i],
      det = p.n[0] * q.n[1] - p.n[1] * q.n[0];
    return [(p.c * q.n[1] - p.n[1] * q.c) / det, (p.n[0] * q.c - p.c * q.n[0]) / det];
  });
}
const edge = (poly: number[][], i: number) => {
  const a = poly[i],
    b = poly[(i + 1) % 4],
    len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m: V2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    l = Math.hypot(...m) || 1;
  let n: V2 = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
  if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]];
  return { a, b, m, n, len, ry: Math.atan2(n[0], n[1]), l };
};
const V = (p: number[], y: number): V3 => [p[0], y, p[1]];
const mid = (a: number[], b: number[], t = 0.5): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

interface WindowOptions {
  glow?: number;
  tint?: string;
  arch?: boolean;
  cross?: boolean;
  shut?: string | null;
  box?: string | null;
}
function windowAt(
  m: Builder,
  r: Rand,
  w: number,
  h: number,
  { glow = r(), tint = '#ffc46b', arch = false, cross = true, shut = null, box = null }: WindowOptions = {},
) {
  if (shut)
    for (const s of [-1, 1]) {
      m.box(s * (w / 2 + 0.075), -h / 2, 0.01, 0.075, h, 0.03, shut, MAT.bare);
      for (const y of [-0.25, 0.1])
        m.box(s * (w / 2 + 0.075), h * y, 0.024, 0.05, h * 0.16, 0.008, mix(shut, '#1a1512', 0.3), MAT.bare);
    }
  if (box) {
    m.box(0, -h / 2 - 0.1, 0.08, w + 0.1, 0.07, 0.09, WOOD, MAT.bare);
    for (let i = 0; i < 4; i++) m.gem((i - 1.5) * w * 0.28, -h / 2 - 0.01, 0.08, 0.04, i % 2 ? box : GREEN, MAT.bare);
  }
  m.box(0, -h / 2 - 0.03, 0, w + 0.09, h + 0.07, 0.05, TRIM, MAT.bare);
  const z = 0.032,
    c = mix(tint, '#ff9a4a', r() * 0.45);
  m.quad(
    [-w / 2, -h / 2, z],
    [w / 2, -h / 2, z],
    [w / 2, h / 2, z],
    [-w / 2, h / 2, z],
    c,
    MAT.window,
    0.02 + glow * 0.9,
  );
  if (arch)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI,
        b = ((i + 1) / 6) * Math.PI,
        q = w / 2;
      m.tri(
        [0, h / 2, z],
        [Math.cos(a) * q, h / 2 + Math.sin(a) * q, z],
        [Math.cos(b) * q, h / 2 + Math.sin(b) * q, z],
        c,
        MAT.window,
        0.02 + glow * 0.9,
      );
    }
  if (cross) {
    m.box(0, -h / 2, 0.034, 0.022, h, 0.014, TRIM, MAT.bare);
    m.box(0, 0.02, 0.034, w, 0.022, 0.014, TRIM, MAT.bare);
  }
  m.box(0, -h / 2 - 0.07, 0.03, w + 0.14, 0.045, 0.1, TRIM);
}
function doorAt(
  m: Builder,
  r: Rand,
  col: Colour,
  { porch = null, lit = 0 }: { porch?: string | null; lit?: number } = {},
) {
  if (porch) {
    for (const s of [-1, 1]) {
      m.bar([s * 0.29, 0, 0.3], [s * 0.29, 0.84, 0.3], 0.035, TRIM, MAT.bare);
      m.quad([s * 0.36, 0.8, 0.36], [s * 0.36, 0.8, 0], [0, 1.03, 0], [0, 1.03, 0.36], porch, MAT.bare);
      m.snow([s * 0.35, 0.82, 0.35], [s * 0.35, 0.82, 0.02], [0, 1.04, 0.02], [0, 1.04, 0.35], 0.06, { g: 3 });
    }
  }
  if (lit) {
    m.box(lit * 0.34, 0.5, 0.05, 0.05, 0.03, 0.08, DARK, MAT.metal);
    m.gem(lit * 0.34, 0.46, 0.09, 0.05, '#ffd48a', MAT.bulb);
  }
  m.box(0, 0, 0.0, 0.5, 0.78, 0.07, TRIM, MAT.bare);
  m.box(0, 0, 0.02, 0.38, 0.7, 0.07, col, MAT.bare);
  m.ball(0.12, 0.33, 0.065, 0.022, GOLD, MAT.metal, 0, 6);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    m.gem(Math.cos(a) * 0.09, 0.5 + Math.sin(a) * 0.09, 0.07, 0.04, i % 3 ? GREEN : RED, MAT.bare);
  }
  m.box(0, 0, 0.14, 0.6, 0.07, 0.26, STONE);
}
function eaveBulbs(m: Builder, r: Rand, a: number[], b: number[], y: number, gap = 0.21, set = BULBS) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(2, Math.round(len / gap));
  for (let i = 0; i <= n; i++) {
    const p = mid(a, b, i / n);
    m.gem(
      p[0],
      y - Math.sin((i / n) * Math.PI * 3) ** 2 * 0.035,
      p[1],
      0.034,
      set[i % set.length],
      MAT.bulb,
      0.1 + r() * 0.9,
    );
  }
}
export function garland(m: Builder, r: Rand, a: V3, b: V3, sag = 0.4, gap = 0.2) {
  const len = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
    n = Math.max(4, Math.round(len / gap));
  const at = (t: number): V3 => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
    a[2] + (b[2] - a[2]) * t,
  ];
  for (let i = 0; i < n; i++) {
    m.bar(at(i / n), at((i + 1) / n), 0.012, DARK, MAT.bare);
    const p = at((i + 0.5) / n);
    m.gem(p[0], p[1] - 0.04, p[2], 0.036, i % 2 ? '#ffdf9a' : BULBS[i % 5], MAT.bulb, 0.1 + r() * 0.9);
  }
}
function gable(
  m: Builder,
  r: Rand,
  poly: number[][],
  y: number,
  {
    col,
    wall,
    pitch = 0.62,
    along = 0,
    over = 0.12,
    snow = 0.17,
  }: { col: string; wall: string; pitch?: number; along?: number; over?: number; snow?: number },
) {
  const P = [0, 1, 2, 3].map((i) => poly[(i + along) % 4]);
  const E = inset(P, -over);
  const span = Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]);
  const h = span * pitch,
    drop = (over / (span / 2)) * h;
  const g0 = mid(P[0], P[1]),
    g1 = mid(P[2], P[3]),
    G0 = mid(E[0], E[1]),
    G1 = mid(E[2], E[3]);
  m.tri(V(P[0], y), V(P[1], y), V(g0, y + h), wall, MAT.bare);
  m.tri(V(P[2], y), V(P[3], y), V(g1, y + h), wall, MAT.bare);
  const t = 0.07;
  for (const [a, b] of [
    [E[1], E[2]],
    [E[0], E[3]],
  ]) {
    const q: [V3, V3, V3, V3] = [V(a, y - drop + t), V(b, y - drop + t), V(G1, y + h + t), V(G0, y + h + t)];
    m.quad(...q, col, MAT.bare);
    const low = q.map((v) => [v[0], v[1] - t, v[2]]) as typeof q;
    m.quad(...low, col, MAT.bare);
    q.forEach((v, i) => m.quad(v, q[(i + 1) % 4], low[(i + 1) % 4], low[i], TRIM, MAT.bare));
    m.snow(q[0], q[1], q[2], q[3], snow);
  }
  return { top: y + h + t, g0: V(g0, y + h), g1: V(g1, y + h), E, eave: y - drop, h };
}
function hip(m: Builder, poly: number[][], y: number, h: number, col: Colour, over = 0.1, snow = 0.12) {
  const E = inset(poly, -over),
    c = [E.reduce((s, p) => s + p[0], 0) / 4, E.reduce((s, p) => s + p[1], 0) / 4];
  E.forEach((a, i) => {
    const b = E[(i + 1) % 4];
    m.tri(V(a, y), V(b, y), V(c, y + h), col, MAT.metal);
    m.snow(
      V(a, y + 0.01),
      V(b, y + 0.01),
      V(mid(b, c, 0.72), y + h * 0.72 + 0.01),
      V(mid(a, c, 0.72), y + h * 0.72 + 0.01),
      snow,
      { g: 4 },
    );
  });
  m.poly(E, y, col, MAT.bare);
  return V(c, y + h);
}
function chimney(m: Builder, ctx: Ctx, x: number, y: number, z: number, h = 0.55) {
  m.box(x, y, z, 0.24, h, 0.24, '#8a4a3b', MAT.bare);
  m.box(x, y + h, z, 0.3, 0.06, 0.3, '#74392e', MAT.bare);
  m.snow(
    [x - 0.15, y + h + 0.06, z - 0.15],
    [x + 0.15, y + h + 0.06, z - 0.15],
    [x + 0.15, y + h + 0.06, z + 0.15],
    [x - 0.15, y + h + 0.06, z + 0.15],
    0.09,
    { g: 3 },
  );
  ctx.smoke(x, y + h + 0.1, z, 'smoke');
}
export function conifer(
  m: Builder,
  r: Rand,
  x: number,
  z: number,
  h: number,
  { lights = false, snow = 1, y = 0, tint = 0, w: wide = 0.33, bulbs = BULBS } = {},
) {
  const tiers = h > 2.4 ? 6 : h > 1.1 ? 5 : 4,
    w = h * wide,
    seg = h > 1.6 ? 16 : 12,
    spin = r() * TAU;
  const green = mix(mix('#1f5a43', '#3f7d4d', r() * 0.7), '#2b6a6b', tint);
  m.cyl(x, y, z, h * 0.045, h * 0.035, h * 0.25, 6, WOOD, MAT.bare);
  m.at(x, y, z, () => {
    for (let k = 0; k < tiers; k++) {
      const f = k / tiers,
        y0 = h * (0.13 + f * 0.8),
        R = w * (1 - f) ** 0.85 + h * 0.02,
        th = h * (0.36 - f * 0.1);
      const top = Math.min(h, y0 + th);
      for (let i = 0; i < seg; i++) {
        const a = spin + k + (i / seg) * TAU,
          b = spin + k + ((i + 1) / seg) * TAU;
        const ra = i % 2 ? R : R * 0.8,
          rb = i % 2 ? R * 0.8 : R;
        const pa: V3 = [Math.cos(a) * ra, y0 - (i % 2 ? h * 0.025 : 0), Math.sin(a) * ra],
          pb: V3 = [Math.cos(b) * rb, y0 - (i % 2 ? 0 : h * 0.025), Math.sin(b) * rb];
        const na: V3 = [Math.cos(a), 0.55, Math.sin(a)],
          nb: V3 = [Math.cos(b), 0.55, Math.sin(b)];
        m.tri(pa, pb, [0, top, 0], green, MAT.bare, 0, [na, nb, [(na[0] + nb[0]) / 2, 0.8, (na[2] + nb[2]) / 2]]);
        m.tri(pa, pb, [0, y0 + h * 0.03, 0], mix(green, '#0c2a24', 0.6), MAT.bare);
        if (snow) {
          // a scarf of snow on every tier
          const s = 0.4,
            o = 0.8,
            qa: V3 = [pa[0] * s, y0 + (top - y0) * (1 - s) + 0.002, pa[2] * s],
            qb: V3 = [pb[0] * s, y0 + (top - y0) * (1 - s) + 0.002, pb[2] * s];
          const lie = (p: V3, j: number): V3 => {
              const f = o - (j % 2) * 0.13;
              return [p[0] * f, y0 + (top - y0) * (1 - f) + 0.004, p[2] * f];
            },
            ea = lie(pa, i),
            eb = lie(pb, i + 1),
            q = h * 0.03;
          m.quad(ea, eb, qb, qa, SNOW, MAT.cap, [q * 0.5, q * 0.5, q, q], [na, nb, nb, na]);
          if (k === tiers - 1) m.tri(qa, qb, [0, top, 0], SNOW, MAT.cap, [q, q, q], [na, nb, [0, 1, 0]]);
        }
        if (lights && i % 2 === 0) {
          const c = bulbs[(i / 2 + k) % bulbs.length];
          m.gem(
            Math.cos(a) * R * 0.86,
            y0 + h * 0.02,
            Math.sin(a) * R * 0.86,
            0.03 + h * 0.012,
            c,
            MAT.bulb,
            0.1 + r() * 0.9,
          );
        }
      }
    }
  });
}
export function person(m: Builder, r: Rand, { coat = pick(r, COATS), arms = 0 } = {}) {
  const skin = pick(r, SKIN),
    hat = pick(r, COATS);
  m.lathe(
    [
      [0.13, 0],
      [0.115, 0.1],
      [0.075, 0.27],
      [0.05, 0.31],
    ],
    9,
    coat,
    MAT.bare,
  );
  m.lathe(
    [
      [0.085, 0.25],
      [0.09, 0.29],
      [0.06, 0.32],
    ],
    9,
    hat,
    MAT.bare,
  );
  m.ball(0, 0.385, 0, 0.082, skin, MAT.bare, 0, 9);
  m.at(0, 0.4, 0, () =>
    m.lathe(
      [
        [0.09, 0],
        [0.09, 0.03],
        [0.075, 0.07],
        [0, 0.12],
      ],
      9,
      hat,
      MAT.bare,
    ),
  );
  m.gem(0, 0.54, 0, 0.032, TRIM, MAT.bare);
  for (const s of [-1, 1]) {
    m.bar([s * 0.08, 0.25, 0], [s * (0.13 + arms * 0.08), 0.15 + arms * 0.12, 0.05], 0.045, coat, MAT.bare);
    m.gem(s * 0.028, 0.395, 0.078, 0.012, DARK, MAT.bare);
  }
}
function lampPost(
  m: Builder,
  ctx: Ctx,
  x: number,
  z: number,
  h = 1.25,
  { style = 0, col = '#263a3a', bow = RED } = {},
) {
  if (style) {
    // two lanterns on arms, or one hung from a crook
    m.cyl(x, 0, z, 0.08, 0.05, 0.14, 8, col, MAT.metal);
    m.cyl(x, 0.1, z, 0.028, 0.024, h, 6, col, MAT.metal);
    for (const s of style === 1 ? [-1, 1] : [1]) {
      let p: V3 = [x, h + 0.02, z];
      for (let k = 1; k <= 4; k++) {
        const a = (k / 4) * Math.PI * 0.8,
          n: V3 = [x + s * (1 - Math.cos(a)) * 0.13, h + 0.02 + Math.sin(a) * 0.12, z];
        m.bar(p, n, 0.026, col, MAT.metal);
        p = n;
      }
      m.cyl(p[0], p[1] - 0.2, z, 0.05, 0.075, 0.15, 6, '#ffd48a', MAT.bulb, 0);
      m.cyl(p[0], p[1] - 0.05, z, 0.1, 0, 0.09, 6, col, MAT.metal);
    }
    if (style === 1) m.ball(x, h + 0.13, z, 0.04, GOLD, MAT.metal, 0, 7);
    m.gem(x, h - 0.2, z + 0.04, 0.05, bow, MAT.bare);
    ctx.light(x, z, '#ffb45e', 2.3, 1.15);
    return;
  }
  m.cyl(x, 0, z, 0.07, 0.05, 0.14, 8, col, MAT.metal);
  m.cyl(x, 0.1, z, 0.026, 0.022, h - 0.2, 6, col, MAT.metal);
  m.cyl(x, h - 0.1, z, 0.06, 0.095, 0.2, 6, '#ffd48a', MAT.bulb, 0);
  m.cyl(x, h + 0.1, z, 0.13, 0, 0.12, 6, col, MAT.metal);
  m.gem(x, h - 0.2, z + 0.04, 0.05, bow, MAT.bare);
  ctx.light(x, z, '#ffb45e', 2.3, 1.15);
}
function bench(m: Builder, x: number, z: number, ry: number) {
  m.at(
    x,
    0,
    z,
    () => {
      m.box(0, 0.17, 0, 0.55, 0.04, 0.18, WOOD);
      m.box(0, 0.24, -0.09, 0.55, 0.14, 0.03, WOOD);
      for (const s of [-0.22, 0.22]) m.box(s, 0, 0, 0.04, 0.18, 0.16, DARK, MAT.bare);
    },
    { ry },
  );
}
function present(m: Builder, r: Rand, x: number, z: number, s: number) {
  const c = pick(r, [RED, GREEN, '#e2a13f', '#5f8bb0', '#dc8a80']),
    k = pick(r, [TRIM, GOLD]);
  m.at(
    x,
    0,
    z,
    () => {
      m.box(0, 0, 0, s, s * 0.8, s, c, MAT.bare);
      m.box(0, 0, 0, s * 0.18, s * 0.82, s * 1.02, k, MAT.bare);
      m.box(0, 0, 0, s * 1.02, s * 0.82, s * 0.18, k, MAT.bare);
      m.gem(-s * 0.13, s * 0.9, 0, s * 0.15, k, MAT.bare);
      m.gem(s * 0.13, s * 0.9, 0, s * 0.15, k, MAT.bare);
    },
    { ry: r() * 3 },
  );
}
const free = (ctx: Ctx) => ctx.sides.map((s) => (s.wall ? 0.035 : 0.17));
const facing = (ctx: Ctx) => edge(ctx.poly, ctx.front).ry;
// Turn (and size) everything a model does, its lights, smoke and moving parts included.
function spun(m: Builder, ctx: Ctx, a: number, fn: (b: Builder) => void, k = 1) {
  const { light, smoke, part } = ctx,
    T = trs(0, 0, 0, a, 0, 0, k),
    c = Math.cos(a) * k,
    s = Math.sin(a) * k;
  ctx.light = (x: number, z: number, ...o) => light(x * c + z * s, z * c - x * s, ...o);
  ctx.smoke = (x: number, y: number, z: number, kind) => smoke(x * c + z * s, y * k, z * c - x * s, kind);
  ctx.part = (f, move, o) =>
    part(
      f,
      (t: number) => {
        const p = move(t);
        return p.in ? { in: mul(T, p.in), m: p.m } : { in: T, m: p };
      },
      o,
    );
  m.at(0, 0, 0, fn, { ry: a, s: k });
  Object.assign(ctx, { light, smoke, part });
}
// Ground that runs on into the next plot of the same kind.
const PAVED: Record<string, string> = { lamp: '#b8aa9c', carousel: '#a8917c' };
function floor(m: Builder, ctx: Ctx, kind: string) {
  const on = ctx.sides.map((s) => s.kind === kind),
    P = inset(
      ctx.poly,
      on.map((v) => (v ? -0.005 : 0.13)),
    );
  m.poly(P, 0.03, PAVED[kind], MAT.bare);
  P.forEach((a, i) => {
    if (!on[i]) m.bar(V(a, 0.02), V(P[(i + 1) % 4], 0.02), 0.07, STONE, MAT.bare);
  });
  for (let i = 0; i < 16; i++) {
    const u = ctx.r(),
      v = ctx.r(),
      p = mid(mid(P[0], P[1], u), mid(P[3], P[2], u), v);
    m.box(p[0], 0.028, p[1], 0.12, 0.01, 0.1, mix(PAVED[kind], '#6f6660', ctx.r() * 0.5), MAT.bare, 0, ctx.r() * 3);
  }
}
function gates(m: Builder, ctx: Ctx, kind: string) {
  const on = ctx.sides.map((s) => s.kind === kind),
    P = inset(
      ctx.poly,
      on.map((v) => (v ? -0.005 : 0.15)),
    );
  if (kind === 'lamp')
    on.forEach((v, i) => {
      // an arch of lights over the path; the two plots agree on who puts it up
      const e = edge(ctx.poly, i);
      if (!v || !(e.n[0] > 0.001 || (Math.abs(e.n[0]) <= 0.001 && e.n[1] > 0))) return;
      const a = mid(e.a, e.b, 0.27),
        b = mid(e.a, e.b, 0.73);
      let p = V(a, 0);
      for (let k = 1; k <= 14; k++) {
        const t = k / 14,
          q = mid(a, b, t < 0.2 ? 0 : t > 0.8 ? 1 : 0.5 - Math.cos(((t - 0.2) / 0.6) * Math.PI) * 0.5),
          n = V(q, t < 0.2 ? t * 4.4 : t > 0.8 ? (1 - t) * 4.4 : 0.88 + Math.sin(((t - 0.2) / 0.6) * Math.PI) * 0.34);
        m.bar(p, n, 0.05, GREEN, MAT.bare);
        m.gem(n[0], n[1], n[2], 0.036, k % 3 ? '#ffe2a0' : '#ff6a50', MAT.bulb, 0.1 + ctx.r() * 0.9);
        p = n;
      }
    });
  else if (on.some(Boolean))
    P.forEach((a, i) => {
      const b = P[(i + 1) % 4];
      if (on[i]) return;
      for (const p of [a, b]) {
        m.bar(V(p, 0), V(p, 1.0), 0.045, TRIM, MAT.bare);
        m.ball(p[0], 1.03, p[1], 0.045, GOLD, MAT.metal, 0, 7);
      }
      garland(m, ctx.r, V(a, 0.98), V(b, 0.98), 0.16, 0.13);
    });
}
function snowfolk(b: Builder, r: Rand, { hat = 'top', col = RED, pose = 0, smile = 1 } = {}) {
  b.ball(0, 0.4, 0, 0.5, SNOW, MAT.cap, 0, 18, 0.92);
  b.ball(0, 1.02, 0, 0.36, SNOW, MAT.cap, 0, 16);
  b.ball(0, 1.52, 0, 0.26, SNOW, MAT.cap, 0, 14);
  const up = [
    [1.42, 1.42],
    [1.72, 1.2],
    [1.24, 1.66],
    [1.66, 1.66],
  ][pose % 4];
  [-1, 1].forEach((s, i) => {
    const h = up[i],
      e: V3 = [s * 0.72, h, 0.08];
    b.gem(s * 0.09, 1.59, 0.235, 0.03, DARK, MAT.bare);
    b.bar([s * 0.3, 1.1, 0], e, 0.04, WOOD, MAT.bare);
    const f: V3 = [s * 0.6, 1.1 + (h - 1.1) * 0.72, 0.06];
    b.bar(f, [s * 0.66, f[1] + 0.21, 0.12], 0.028, WOOD, MAT.bare);
    b.bar(f, [s * 0.8, f[1] - 0.02, 0.12], 0.028, WOOD, MAT.bare);
  });
  for (let i = 0; i < 5; i++) {
    const a = -0.8 + i * 0.4;
    b.gem(Math.sin(a) * 0.12, 1.41 + smile * (0.06 - Math.cos(a) * 0.06), 0.24, 0.016, DARK, MAT.bare);
  }
  for (const y of [0.92, 1.08, 1.2]) b.gem(0, y, 0.35 - (y - 1) ** 2, 0.033, pose % 2 ? col : DARK, MAT.bare);
  b.at(0, 1.51, 0.24, () => b.cyl(0, 0, 0, 0.045, 0.004, 0.3, 7, '#f07f2c', MAT.bare), { rx: Math.PI / 2 });
  b.at(0, 1.27, 0, () =>
    b.lathe(
      [
        [0.27, 0],
        [0.3, 0.05],
        [0.24, 0.12],
      ],
      14,
      col,
      MAT.bare,
    ),
  );
  b.box(pose % 2 ? -0.16 : 0.16, 0.92, 0.3, 0.12, 0.38, 0.05, col, MAT.bare);
  if (pose === 2) {
    b.bar([0.62, 0.35, 0.16], [0.7, 1.75, 0.08], 0.035, WOOD, MAT.bare);
    b.at(0.7, 1.72, 0.08, () => b.cyl(0, 0, 0, 0.05, 0.15, 0.24, 9, '#c9a24e', MAT.bare));
  }
  b.at(
    0,
    1.72,
    0,
    () => {
      if (hat === 'top') {
        b.lathe(
          [
            [0.32, 0],
            [0.32, 0.035],
            [0.2, 0.035],
            [0.19, 0.36],
            [0, 0.36],
          ],
          14,
          '#2b2a33',
          MAT.bare,
        );
        b.lathe(
          [
            [0.206, 0.05],
            [0.202, 0.12],
          ],
          14,
          col,
          MAT.bare,
        );
      } else if (hat === 'bobble') {
        b.lathe(
          [
            [0.235, -0.09],
            [0.235, 0.0],
            [0.2, 0.0],
          ],
          14,
          TRIM,
          MAT.bare,
        );
        b.lathe(
          [
            [0.22, 0],
            [0.17, 0.16],
            [0, 0.23],
          ],
          14,
          col,
          MAT.bare,
        );
        b.ball(0, 0.26, 0, 0.075, TRIM, MAT.bare, 0, 8);
      } else if (hat === 'santa') {
        b.lathe(
          [
            [0.25, -0.08],
            [0.25, 0.01],
            [0.2, 0.01],
          ],
          14,
          TRIM,
          MAT.bare,
        );
        b.cyl(0, 0, 0, 0.21, 0.09, 0.22, 12, RED, MAT.bare);
        b.bar([0, 0.2, 0], [0.22, 0.24, 0.02], 0.13, RED, MAT.bare);
        b.ball(0.27, 0.19, 0.02, 0.065, TRIM, MAT.bare, 0, 8);
      } else if (hat === 'bucket') {
        b.cyl(0, -0.04, 0, 0.22, 0.165, 0.32, 14, '#8fa3ad', MAT.metal);
        b.lathe(
          [
            [0.232, -0.04],
            [0.232, 0.0],
          ],
          14,
          '#d8dde6',
          MAT.metal,
        );
      } else {
        b.lathe(
          [
            [0.34, -0.06],
            [0.24, 0.0],
            [0.2, 0.12],
            [0, 0.2],
          ],
          14,
          col,
          MAT.bare,
        );
        b.lathe(
          [
            [0.245, 0.0],
            [0.235, 0.06],
          ],
          14,
          TRIM,
          MAT.bare,
        );
        b.gem(0.2, 0.05, 0.14, 0.05, '#ffd166', MAT.bare);
      }
    },
    { rz: hat === 'bonnet' ? 0 : pose % 2 ? -0.12 : 0.12 },
  );
}
const HATS = ['top', 'top', 'bobble', 'santa', 'bucket', 'bonnet'];
// What the lights on a tree or under a roof look like: every family has its own idea.
const LIGHTS = [
  BULBS,
  BULBS,
  ['#ffe2a0'],
  ['#bfeaff', '#ffffff'],
  ['#ff4b38', '#ffe2a0'],
  ['#49d08a', '#ffe2a0', '#ff4b38'],
];

// ---------- what a tap makes ----------
export const MODELS: Record<string, Model> = {
  house(m, ctx) {
    const { r, n, sides } = ctx,
      P = inset(ctx.poly, free(ctx)),
      sh = 0.98,
      H = n * sh + 0.08;
    const wall = pick(r, WALLS),
      roof = pick(r, ROOFS),
      doorCol = pick(r, [RED, GREEN, '#2d5a80', '#7a4a2a']);
    const q = ctx.q,
      shut =
        q() < 0.5
          ? pick(
              q,
              [GREEN, '#2d5a80', TRIM, '#7a4a2a', RED].filter((c) => c !== wall),
            )
          : null,
      box = q() < 0.45 ? pick(q, ['#ff5d6e', '#ffd166', '#ffb7d5']) : null,
      arch = q() < 0.2,
      beams = q() < 0.28,
      porch = q() < 0.45 ? roof : null,
      lit = pick(q, [-1, 0, 1]),
      at = q(),
      bulbs = pick(q, LIGHTS),
      extra = q(),
      side = q() < 0.5 ? 0 : 1,
      dormer = q() < 0.42;
    const order = [0, 1, 2, 3].sort(
      (a, b) =>
        sides[a].wall - sides[b].wall || (sides[b].road as unknown as number) - (sides[a].road as unknown as number),
    );
    const front = order[0];
    for (let i = 0; i < 4; i++) {
      const e = edge(P, i);
      m.quad(V(e.a, -0.15), V(e.b, -0.15), V(e.b, H), V(e.a, H), wall, MAT.bare);
      m.at(
        e.m[0],
        0,
        e.m[1],
        () => {
          m.box(0, -0.1, 0, e.len + 0.04, 0.24, 0.07, STONE);
          for (let s = 1; s <= n; s++) m.box(0, s * sh - 0.02, 0, e.len + 0.05, 0.07, 0.07, TRIM);
          for (const s of [-1, 1]) m.box(s * (e.len / 2 - 0.03), 0, 0, 0.08, H, 0.045, TRIM, MAT.bare);
          for (let s = 0; s < n; s++) {
            if (sides[i].wall > s) continue;
            const isFront = s === 0 && i === front,
              count = Math.max(1, Math.round((e.len - 0.2) / 0.52));
            for (let k = 0; k < count; k++) {
              const x = ((k + 0.5) / count - 0.5) * (e.len - 0.2);
              if (isFront && k === Math.floor(at * count))
                m.at(x, 0, 0.02, () => doorAt(m, r, doorCol, { porch, lit }));
              else
                m.at(x, s * sh + 0.56, 0.02, () =>
                  windowAt(m, r, 0.25, arch && s ? 0.32 : 0.4, {
                    shut,
                    box: s || i !== front ? box : null,
                    arch: arch && s > 0,
                  }),
                );
            }
          }
        },
        { ry: e.ry },
      );
      if (beams && !sides[i].wall)
        m.at(
          e.m[0],
          0,
          e.m[1],
          () => {
            for (let s = 1; s < n; s++) {
              for (const z of [-1, 1])
                m.bar(
                  [z * (e.len / 2 - 0.06), s * sh + 0.05, 0.012],
                  [z * (e.len / 2 - 0.2), (s + 1) * sh - 0.06, 0.012],
                  0.05,
                  WOOD,
                  MAT.bare,
                );
              m.box(0, s * sh + 0.05, 0.005, e.len - 0.1, 0.045, 0.03, WOOD, MAT.bare);
            }
          },
          { ry: e.ry },
        );
      if (!sides[i].wall) ctx.light(e.m[0] + e.n[0] * 0.3, e.m[1] + e.n[1] * 0.3, '#ff9d48', 1.25, 0.55);
    }
    const len = [0, 1].map((i) => edge(P, i).len + edge(P, i + 2).len);
    let along = len[0] < len[1] ? 0 : 1;
    if (Math.abs(len[0] - len[1]) < 0.35) along = front % 2;
    const g = gable(m, r, P, H, { col: roof, wall, along, pitch: 0.58 + r() * 0.16 });
    const E = g.E;
    eaveBulbs(m, r, E[1], E[2], g.eave - 0.02, 0.21, bulbs);
    eaveBulbs(m, r, E[0], E[3], g.eave - 0.02, 0.21, bulbs);
    if (dormer) {
      // a window in the roof
      const [u, v] = side ? [E[1], E[2]] : [E[0], E[3]],
        low = mid(u, v),
        top = mid(
          g.g0.filter((_, k) => k !== 1),
          g.g1.filter((_, k) => k !== 1),
        ),
        p = mid(low, top, 0.42),
        dx = low[0] - top[0],
        dz = low[1] - top[1],
        y = g.eave + (g.top - g.eave) * 0.42;
      m.at(
        p[0],
        y - 0.12,
        p[1],
        () => {
          m.box(0, 0, -0.06, 0.36, 0.36, 0.34, wall, MAT.bare);
          m.at(0, 0.2, 0.115, () => windowAt(m, r, 0.17, 0.2, { glow: 0.1 }));
          gable(
            m,
            r,
            [
              [-0.18, 0.11],
              [0.18, 0.11],
              [0.18, -0.23],
              [-0.18, -0.23],
            ],
            0.36,
            { col: roof, wall, pitch: 0.6, over: 0.05, snow: 0.08 },
          );
        },
        { ry: Math.atan2(dx, dz) },
      );
    }
    const wide = edge(P, order.find((k) => k !== front && !sides[k].wall) ?? front),
      hx = wide.m[0] + wide.n[0] * 0.24,
      hz = wide.m[1] + wide.n[1] * 0.24;
    if (extra < 0.16 && order.some((k) => k !== front && !sides[k].wall))
      m.at(
        wide.m[0],
        0,
        wide.m[1],
        () => {
          // still putting the lights up
          const h = H - 0.12;
          for (const s of [-0.09, 0.09]) m.bar([s, 0, 0.42], [s, h, 0.06], 0.03, WOOD, MAT.bare);
          for (let k = 1; k < 7 * n; k++) {
            const t = k / (7 * n);
            m.bar([-0.09, h * t, 0.42 - 0.36 * t], [0.09, h * t, 0.42 - 0.36 * t], 0.022, WOOD, MAT.bare);
          }
          m.at(0, h * 0.62, 0.26, () => person(m, r, { arms: 1.8 }), { ry: Math.PI, s: 0.85 });
        },
        { ry: wide.ry },
      );
    else if (extra < 0.3) {
      m.box(hx, 0, hz, 0.22, 0.2, 0.22, '#8a5a38', MAT.bare, 0, wide.ry);
      conifer(m, r, hx, hz, 0.6, { y: 0.18, lights: true, bulbs });
    } else if (extra < 0.42)
      m.at(
        (g.g0[0] + g.g1[0]) / 2,
        g.top,
        (g.g0[2] + g.g1[2]) / 2,
        () => {
          m.bar([0, -0.05, 0], [0, 0.3, 0], 0.02, DARK, MAT.metal);
          m.bar([-0.14, 0.2, 0], [0.14, 0.2, 0], 0.02, DARK, MAT.metal);
          m.tri([0.14, 0.26, 0], [0.14, 0.14, 0], [0.24, 0.2, 0], GOLD, MAT.metal);
          m.ball(-0.06, 0.32, 0, 0.05, GOLD, MAT.metal, 0, 7);
        },
        { ry: at * TAU },
      );
    for (const [p, q] of [
      [g.g0, E[0]],
      [g.g1, E[2]],
    ]) {
      // a round attic window in each gable
      const o = Math.atan2(p[0], p[2]!);
      m.at(
        p[0],
        p[1] - g.h * 0.5,
        p[2]!,
        () => {
          m.cyl(0, 0, 0.0, 0.13, 0.13, 0.03, 12, TRIM, MAT.bare);
          m.cyl(0, 0.02, 0, 0.095, 0.095, 0.03, 12, '#ffc46b', MAT.window, r() * 0.8);
        },
        { ry: o, rx: Math.PI / 2 },
      );
    }
    const c = mid(
      mid(P[along], P[(along + 1) % 4], 0.76),
      mid(P[(along + 3) % 4], P[(along + 2) % 4], 0.76),
      0.3 + r() * 0.4,
    );
    chimney(m, ctx, c[0], H + g.h * 0.3, c[1], g.h * 0.55 + 0.2);
    ctx.top = g.top;
  },

  clocktower(m, ctx) {
    const { r, q } = ctx,
      P = inset(ctx.poly, 0.32),
      H = 4.3,
      [wall, roof, post] = pick(q, [
        ['#d9c7a6', '#3f8274', '#c0a988'],
        ['#c98a62', '#46505c', '#a86b48'],
        ['#cfd3cf', '#7b3a33', '#aeb3b2'],
        ['#d9b9a0', '#3f63a8', '#bb977d'],
      ]),
      rim = pick(q, [GOLD, TRIM, '#d8dde6']);
    MODELS.plinth(m, ctx, '#b9a88a');
    const faces = [0, 1, 2, 3].map((i) => edge(P, i));
    const R = Math.min(...faces.map((e) => e.len)) * 0.36;
    faces.forEach((e, i) => {
      m.quad(V(e.a, 0), V(e.b, 0), V(e.b, H), V(e.a, H), wall, MAT.bare);
      m.at(
        e.m[0],
        0,
        e.m[1],
        () => {
          for (const y of [0.05, 1.0, 2.0, 2.95]) m.box(0, y, 0, e.len + 0.08, 0.08, 0.1, TRIM);
          for (const s of [-1, 1]) m.box(s * (e.len / 2 - 0.05), 0, 0, 0.14, H, 0.08, post, MAT.bare);
          if (i === 0) m.at(0, 0.1, 0.03, () => doorAt(m, r, pick(q, ['#2d5a80', RED, GREEN]), { lit: 1 }));
          for (const y of [1.5, 2.45]) m.at(0, y, 0.02, () => windowAt(m, r, 0.2, 0.42, { arch: true, cross: false }));
          m.at(0, 3.62, 0.03, () => {
            m.at(
              0,
              0,
              0,
              () => {
                m.cyl(0, 0, 0, R * 1.18, R * 1.18, 0.05, 24, rim, MAT.metal);
                m.cyl(0, 0.03, 0, R, R, 0.04, 24, '#fff2cf', MAT.bulb, -1);
              },
              { rx: Math.PI / 2 },
            );
            for (let k = 0; k < 12; k++) {
              const a = (k / 12) * TAU;
              m.box(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82 - 0.015, 0.075, 0.03, 0.03, 0.01, DARK, MAT.bare);
            }
          });
        },
        { ry: e.ry },
      );
      const place = (len: number, w: number, angle: () => number) =>
        ctx.part(
          (b) => b.box(0, -0.03, 0.085, w, len, 0.012, DARK, MAT.bare),
          () => trs(e.m[0], 3.62, e.m[1], e.ry, 0, angle()),
        );
      place(R * 0.55, 0.05, () => {
        const d = ctx.now();
        return -((d.getHours() % 12) + d.getMinutes() / 60) * (TAU / 12);
      });
      place(R * 0.8, 0.032, () => {
        const d = ctx.now();
        return -(d.getMinutes() + d.getSeconds() / 60) * (TAU / 60);
      });
      ctx.light(e.m[0] + e.n[0] * 0.5, e.m[1] + e.n[1] * 0.5, '#ffb45e', 1.6, 0.6);
    });
    const E = inset(P, -0.16);
    m.poly(E, H, TRIM);
    E.forEach((a, i) => {
      const b = E[(i + 1) % 4];
      m.quad(V(a, H - 0.12), V(b, H - 0.12), V(b, H), V(a, H), TRIM, MAT.bare);
    });
    const tip = hip(m, P, H + 0.02, 1.35 + q() * 0.5, roof, 0.12);
    m.ball(tip[0], tip[1], tip[2], 0.09, GOLD, MAT.metal);
    m.star(tip[0], tip[1] + 0.26, tip[2], 0.17, '#ffd36b', MAT.bulb, 0);
    ctx.top = 6.3;
  },

  plinth(m, ctx, col = STONE) {
    const P = inset(ctx.poly, 0.16);
    m.poly(P, 0.08, col);
    P.forEach((a, i) => {
      const b = P[(i + 1) % 4];
      m.quad(V(a, -0.1), V(b, -0.1), V(b, 0.08), V(a, 0.08), col, MAT.bare);
    });
  },

  chapel(m, ctx) {
    const { r, n } = ctx,
      H = 0.75 + n * 0.45,
      q = ctx.q,
      [wall, roof] = pick(q, [
        ['#f3ead9', '#46505c'],
        ['#f3ead9', '#7b3a33'],
        ['#d8cbbd', '#3d4b48'],
        ['#efe6d6', '#3f63a8'],
      ]),
      spire = 1 + q() * 0.6,
      face = edge(ctx.poly, ctx.front);
    MODELS.plinth(m, ctx);
    m.at(
      0,
      0.08,
      0,
      () => {
        const P = [
          [-0.42, 0.42],
          [0.42, 0.42],
          [0.42, -0.7],
          [-0.42, -0.7],
        ];
        P.forEach((a, i) => {
          const b = P[(i + 1) % 4];
          m.quad(V(a, 0), V(b, 0), V(b, H), V(a, H), wall, MAT.bare);
        });
        gable(m, r, P, H, { col: roof, wall, pitch: 0.85, over: 0.1 });
        for (const s of [-1, 1])
          for (const z of [0.12, -0.4])
            m.at(
              s * 0.43,
              H * 0.52,
              z,
              () =>
                windowAt(m, r, 0.17, 0.42, {
                  arch: true,
                  cross: false,
                  glow: 0,
                  tint: pick(r, ['#ff9d6b', '#7fd0ff', '#ffd66b', '#c79bff']),
                }),
              { ry: (s * Math.PI) / 2 },
            );
        const T = H + 0.95;
        m.box(0, 0, 0.55, 0.5, T, 0.5, wall, MAT.bare);
        m.at(0, 0, 0.8, () => doorAt(m, r, pick(q, ['#7a4a2a', RED, '#2d5a80', GREEN])));
        m.at(0, H * 0.5 + 0.55, 0.8, () => windowAt(m, r, 0.15, 0.2, { arch: true, cross: false, glow: 0 }));
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) m.box(sx * 0.2, T, 0.55 + sz * 0.2, 0.08, 0.4, 0.08, wall, MAT.bare);
        m.box(0, T, 0.55, 0.58, 0.05, 0.58, TRIM);
        m.box(0, T + 0.4, 0.55, 0.58, 0.05, 0.58, TRIM);
        const tip = hip(
          m,
          [
            [-0.27, 0.28],
            [0.27, 0.28],
            [0.27, 0.82],
            [-0.27, 0.82],
          ],
          T + 0.45,
          spire,
          roof,
          0.05,
          0.09,
        );
        m.star(tip[0], tip[1] + 0.13, tip[2], 0.17, '#ffd36b', MAT.bulb, 0);
        ctx.top = T + 2.1;
      },
      { ry: face.ry, s: 0.98 },
    );
    const turn = trs(0, 0.08, 0, face.ry, 0, 0, 0.98),
      T = H + 0.95;
    ctx.part(
      (b) => {
        b.lathe(
          [
            [0.13, -0.27],
            [0.1, -0.2],
            [0.07, -0.06],
            [0, -0.02],
          ],
          10,
          GOLD,
          MAT.metal,
        );
        b.ball(0, -0.27, 0, 0.03, DARK, MAT.bare, 0, 6);
      },
      (t) => ({ in: turn, m: trs(0, T + 0.38, 0.55, 0, 0, Math.sin(t * 3.2) * 0.4) }),
    );
    ctx.light(face.n[0] * 0.95, face.n[1] * 0.95, '#ffb45e', 1.8, 0.9);
    ctx.light(0, 0, '#ffd08a', 2, 0.4);
  },

  lighthouse(m, ctx) {
    const { r, n, q } = ctx,
      H = 2.5 + n * 0.55,
      hue = pick(q, [RED, RED, '#2d5a80', '#2f6b4f', '#33261f']);
    for (let i = 0; i < 11; i++) {
      const a = r() * TAU,
        d = 0.55 + r() * 0.2;
      m.ball(Math.cos(a) * d, 0.02, Math.sin(a) * d, 0.14 + r() * 0.13, mix(STONE, '#5d6068', r()), 0, 0, 7, 0.7);
    }
    const bands = pick(q, [3, 5, 5, 7]),
      rad = (y: number) => 0.5 - (y / H) * 0.2;
    for (let k = 0; k < bands; k++)
      m.lathe(
        [
          [rad((k / bands) * H), (k / bands) * H],
          [rad(((k + 1) / bands) * H), ((k + 1) / bands) * H],
        ],
        18,
        k % 2 ? '#fdf3e4' : hue,
        MAT.bare,
      );
    const face = edge(ctx.poly, ctx.front);
    m.at(
      0,
      0,
      0,
      () => {
        m.at(0, 0.02, 0.47, () => doorAt(m, r, '#2d5a80'));
        for (const k of [0.45, 0.72]) m.at(0, H * k, rad(H * k) - 0.01, () => windowAt(m, r, 0.15, 0.24, { glow: 0 }));
      },
      { ry: face.ry },
    );
    m.at(0, H, 0, () => {
      m.lathe(
        [
          [0.3, -0.12],
          [0.46, 0],
          [0.46, 0.06],
          [0, 0.06],
        ],
        18,
        DARK,
        MAT.bare,
      );
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        m.bar(
          [Math.cos(a) * 0.43, 0.06, Math.sin(a) * 0.43],
          [Math.cos(a) * 0.43, 0.24, Math.sin(a) * 0.43],
          0.018,
          TRIM,
          MAT.bare,
        );
      }
      m.lathe(
        [
          [0.44, 0.23],
          [0.44, 0.26],
          [0.41, 0.26],
        ],
        18,
        TRIM,
        MAT.bare,
      );
      m.cyl(0, 0.06, 0, 0.2, 0.2, 0.42, 12, '#fff0b8', MAT.bulb, 0);
      m.at(0, 0.48, 0, () =>
        m.lathe(
          [
            [0.32, 0],
            [0.24, 0.16],
            [0, 0.4],
          ],
          16,
          hue,
          MAT.bare,
        ),
      );
      m.ball(0, 0.92, 0, 0.055, GOLD, MAT.metal, 0, 7);
    });
    ctx.part(
      (b) => {
        for (const s of [1, -1])
          for (const [w, a] of [
            [0.9, 0.3],
            [0.45, 0.5],
          ])
            for (let k = 0; k < 10; k++) {
              const p = (k / 10) * TAU,
                q = ((k + 1) / 10) * TAU,
                L = 5.2 * s;
              b.quad(
                [0, Math.cos(p) * 0.08, Math.sin(p) * 0.08],
                [0, Math.cos(q) * 0.08, Math.sin(q) * 0.08],
                [L, Math.cos(q) * w * 0.7, Math.sin(q) * w * 0.7],
                [L, Math.cos(p) * w * 0.7, Math.sin(p) * w * 0.7],
                '#ffe9ad',
                MAT.beam,
                [a, a, 0, 0],
              );
            }
      },
      (t) => trs(0, H + 0.27, 0, t * 0.7),
      { glass: true },
    );
    ctx.light(0, 0, '#ffe0a0', 3, 0.8);
    ctx.top = H + 1;
  },

  glasshouse(m, ctx) {
    const { r, n, q } = ctx,
      P = inset(ctx.poly, 0.2),
      H = 0.62 + n * 0.42,
      frame = pick(q, ['#f6fbf5', '#f6fbf5', '#2f5a4a', '#8fb7ad']),
      plant = q(),
      fruit = pick(q, [
        ['#ff8a3c', '#ff5d6e', '#ffd166'],
        ['#ffb7d5', '#ffffff', '#ff5d6e'],
        ['#ffd166', '#fff0a8', '#ff8a3c'],
      ]);
    MODELS.plinth(m, ctx);
    m.poly(inset(P, 0.05), 0.12, '#4a3527', MAT.bare);
    if (plant < 0.45) conifer(m, r, 0, 0, H + 0.62, { snow: 0, y: 0.1 });
    else if (plant < 0.75) {
      m.bar([0, 0.1, 0], [0.05, H + 0.1, 0.03], 0.09, '#8a6a4c', MAT.bare);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        let p: V3 = [0.05, H + 0.1, 0.03];
        for (let k = 1; k <= 3; k++) {
          const t = k / 3,
            w: V3 = [
              0.05 + Math.cos(a) * 0.4 * t,
              H + 0.1 + Math.sin(t * 2.4) * 0.16 - t * t * 0.14,
              0.03 + Math.sin(a) * 0.4 * t,
            ];
          m.bar(p, w, 0.07 - t * 0.03, i % 2 ? '#4f8f55' : '#6fae5a', MAT.bare);
          p = w;
        }
      }
    } // a palm
    else {
      m.bar([0, 0.1, 0], [0, H * 0.7, 0], 0.08, WOOD, MAT.bare);
      m.ball(0, H * 0.85, 0, 0.36, '#3f8f4f', MAT.bare, 0, 10, 0.85);
      for (let i = 0; i < 14; i++) {
        const a = r() * TAU,
          y = r() * 0.5 - 0.2;
        m.gem(Math.cos(a) * 0.34, H * 0.85 + y, Math.sin(a) * 0.34, 0.045, fruit[i % 3], MAT.bare);
      }
    }
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        d = 0.3 + r() * 0.24;
      m.ball(
        Math.cos(a) * d,
        0.2 + r() * 0.28,
        Math.sin(a) * d,
        0.07 + r() * 0.06,
        mix('#3f8f4f', '#9cc65a', r()),
        MAT.bare,
        0,
        6,
      );
      if (i % 3 === 0) m.gem(Math.cos(a) * d * 1.1, 0.46, Math.sin(a) * d * 1.1, 0.05, pick(r, fruit), MAT.bare);
    }
    const t = 0.045,
      roofH = 0.62;
    const c = [P.reduce((s, p) => s + p[0], 0) / 4, P.reduce((s, p) => s + p[1], 0) / 4],
      ridge = V(c, H + roofH);
    ctx.part(
      (g) =>
        P.forEach((a, i) => {
          const b = P[(i + 1) % 4];
          g.quad(V(a, 0.1), V(b, 0.1), V(b, H), V(a, H), '#ffd9a0', MAT.glass, 0.1);
          g.tri(V(a, H), V(b, H), ridge, '#ffe3b5', MAT.glass, 0.16);
        }),
      () => trs(0, 0, 0),
      { glass: true },
    );
    P.forEach((a, i) => {
      const b = P[(i + 1) % 4];
      m.bar(V(a, 0), V(a, H), t * 1.3, frame, MAT.bare);
      m.bar(V(a, H), V(b, H), t * 1.3, frame);
      m.bar(V(a, 0.1), V(b, 0.1), t * 1.6, frame);
      m.bar(V(a, H), ridge, t * 1.2, frame);
      m.bar(V(a, 0.1 + H * 0.5), V(b, 0.1 + H * 0.5), t * 0.6, frame, MAT.bare);
      for (const k of [0.25, 0.5, 0.75]) {
        const p = mid(a, b, k);
        m.bar(V(p, 0.1), V(p, H), t * 0.7, frame, MAT.bare);
        m.bar(
          V(p, H),
          [
            p[0] + (c[0] - p[0]) * (k === 0.5 ? 1 : 0.5),
            H + roofH * (k === 0.5 ? 1 : 0.5),
            p[1] + (c[1] - p[1]) * (k === 0.5 ? 1 : 0.5),
          ],
          t * 0.7,
          frame,
          MAT.bare,
        );
      }
      eaveBulbs(m, r, a, b, H - 0.05);
    });
    m.ball(ridge[0], ridge[1] + 0.05, ridge[2], 0.07, GOLD, MAT.metal, 0, 8);
    ctx.light(0, 0, '#ffd27a', 2.4, 1.35);
    ctx.top = H + roofH + 0.1;
  },

  igloo(m, ctx) {
    const { r, q } = ctx,
      R = 0.68,
      rows = 6,
      face = edge(ctx.poly, ctx.front),
      hand = q() < 0.5 ? 1 : -1,
      extra = q(),
      scarf = pick(q, [RED, '#2f7f7b', '#e2a13f', '#5f6fb0']);
    m.at(
      0,
      0,
      0,
      () => {
        for (let j = 0; j < rows; j++) {
          const a0 = ((j / rows) * Math.PI) / 2,
            a1 = (((j + 0.92) / rows) * Math.PI) / 2,
            seg = Math.max(5, Math.round(15 * Math.cos(a0)));
          for (let i = 0; i < seg; i++) {
            const o = (j % 2) * 0.5,
              b0 = ((i + o + 0.04) / seg) * TAU,
              b1 = ((i + o + 0.96) / seg) * TAU,
              w = 1 + r() * 0.035;
            const v = (a: number, b: number, k = w): V3 => [
              Math.cos(a) * Math.cos(b) * R * k,
              Math.sin(a) * R * k * 1.08,
              Math.cos(a) * Math.sin(b) * R * k,
            ];
            m.quad(v(a0, b0), v(a0, b1), v(a1, b1), v(a1, b0), mix('#dff1ff', '#b8dcf5', r()), MAT.ice, 0.35);
          }
        }
        m.ball(0, 0, 0, R * 0.985, '#ffca7d', MAT.window, 0.05, 20, 1.08);
        m.at(0, 0, R * 0.8, () => {
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI,
              b = ((i + 0.92) / 8) * Math.PI,
              q = 0.31,
              v = (t: number, z: number, k = 1): V3 => [Math.cos(t) * q * k, Math.sin(t) * q * 1.15 * k, z];
            m.quad(v(a, 0), v(b, 0), v(b, 0.42), v(a, 0.42), '#d3eafb', MAT.ice, 0.35);
            m.quad(v(a, 0.42), v(b, 0.42), v(b, 0.42, 0.76), v(a, 0.42, 0.76), '#eef8ff', MAT.ice, 0.3);
          }
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI,
              b = ((i + 1) / 8) * Math.PI;
            m.tri(
              [0, 0, 0.3],
              [Math.cos(a) * 0.25, Math.sin(a) * 0.29, 0.3],
              [Math.cos(b) * 0.25, Math.sin(b) * 0.29, 0.3],
              '#ffb256',
              MAT.window,
              0.01,
            );
          }
        });
      },
      { ry: face.ry },
    );
    ctx.light(face.n[0] * 1.05, face.n[1] * 1.05, '#ffa44d', 1.5, 1.1);
    m.at(
      0,
      0,
      0,
      () => {
        if (extra < 0.35) {
          m.bar([0, 0.7, 0], [0, 1.15, 0], 0.024, WOOD, MAT.bare);
          m.tri([0, 1.14, 0], [0, 0.96, 0], [0.28, 1.05, 0], scarf, MAT.bare);
        } else if (extra < 0.6)
          m.at(-hand * 0.62, 0, 0.5, () => {
            m.box(0, 0, 0, 0.2, 0.18, 0.2, '#cfeaff', MAT.ice, 0.4);
            m.gem(0, 0.26, 0, 0.08, '#ffd48a', MAT.bulb);
          });
        else if (extra < 0.8)
          m.at(-hand * 0.66, 0, 0.42, () => {
            for (const s of [-0.06, 0.06]) m.bar([s, 0, 0], [s * 0.6, 0.6, -0.16], 0.035, scarf, MAT.bare);
          });
        else
          for (let i = 0; i < 4; i++)
            m.box(-hand * (0.5 + (i % 2) * 0.17), i > 1 ? 0.13 : 0, 0.56, 0.16, 0.13, 0.16, '#cfeaff', MAT.ice, 0.4);
      },
      { ry: face.ry },
    );
    ctx.part(
      (b) => penguin(b, scarf),
      (t) => {
        const h = Math.abs(Math.sin(t * 4)) * (Math.sin(t * 0.7) > 0.5 ? 0.12 : 0);
        return trs(
          face.n[0] * 0.75 + hand * face.n[1] * 0.62,
          h,
          face.n[1] * 0.75 - hand * face.n[0] * 0.62,
          face.ry + Math.sin(t * 0.9) * 0.6,
          0,
          Math.sin(t * 5) * 0.06,
        );
      },
    );
    ctx.top = 0.9;
  },

  pine(m, ctx) {
    const { r, n } = ctx,
      big = 1.35 + n * 0.55;
    conifer(m, r, 0.05, 0, big + r() * 0.25);
    const k = 4 + n,
      spin = r() * TAU;
    for (let i = 0; i < k; i++) {
      const a = spin + (i / k) * TAU + r() * 0.5,
        d = 0.52 + r() * 0.12;
      conifer(m, r, Math.cos(a) * d, Math.sin(a) * d, 0.7 + r() * 0.55 + n * 0.22);
    }
    const q = ctx.q,
      a = spin + ((Math.floor(q() * k) + 0.5) / k) * TAU,
      x = Math.cos(a) * 0.74,
      z = Math.sin(a) * 0.74,
      e = q(); // and something to find among them
    if (e < 0.2) {
      m.bar([x, 0, z], [x, 0.62, z], 0.035, WOOD, MAT.bare);
      m.at(
        x,
        0.6,
        z,
        () => {
          m.box(0, 0, 0, 0.17, 0.17, 0.15, pick(q, [RED, '#5f8bb0', '#e2a13f']), MAT.bare);
          m.at(0, 0.09, 0.078, () => m.cyl(0, 0, 0, 0.032, 0.032, 0.006, 8, DARK, MAT.bare), { rx: Math.PI / 2 });
          gable(
            m,
            r,
            [
              [-0.085, 0.075],
              [0.085, 0.075],
              [0.085, -0.075],
              [-0.085, -0.075],
            ],
            0.17,
            { col: '#5a3b36', wall: TRIM, pitch: 0.6, over: 0.04, snow: 0.05 },
          );
        },
        { ry: Math.PI / 2 - a },
      );
    } else if (e < 0.36) {
      m.bar([x, 0, z], [x, 0.5, z], 0.03, WOOD, MAT.bare);
      m.gem(x, 0.54, z, 0.07, '#ffd48a', MAT.bulb);
      ctx.light(x, z, '#ffac55', 1, 0.6);
    } else if (e < 0.52)
      for (let i = 0; i < 4; i++) {
        const u = x + (q() - 0.5) * 0.25,
          v = z + (q() - 0.5) * 0.25;
        m.cyl(u, 0, v, 0.022, 0.018, 0.09, 5, TRIM, MAT.bare);
        m.at(u, 0.08, v, () =>
          m.lathe(
            [
              [0.06, 0],
              [0.035, 0.04],
              [0, 0.05],
            ],
            8,
            RED,
            MAT.bare,
          ),
        );
      }
    else if (e < 0.66) {
      m.cyl(x, 0, z, 0.13, 0.11, 0.2, 9, WOOD, MAT.bare);
      m.cyl(x, 0.195, z, 0.1, 0.1, 0.012, 9, '#d9b07a', MAT.bare);
      m.bar([x, 0.2, z], [x + 0.12, 0.44, z + 0.05], 0.028, '#a9744a', MAT.bare);
      m.box(x, 0.19, z, 0.05, 0.08, 0.13, '#8fa3ad', MAT.metal);
    }
    ctx.top = big + 0.2;
  },
  fir(m, ctx) {
    const { r, q } = ctx,
      grove = ctx.sides.some((s) => s.kind === 'fir'),
      tall = 4.3 + q() * 0.8;
    conifer(m, r, 0, 0, tall, { w: grove ? 0.24 : 0.3 + q() * 0.04, tint: q() * 0.3 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + r(),
        d = 0.72;
      m.bar([0, 0.25, 0], [Math.cos(a) * d * 0.45, 0, Math.sin(a) * d * 0.45], 0.12, WOOD, MAT.bare);
      if (i % 2) conifer(m, r, Math.cos(a) * d, Math.sin(a) * d, 0.7 + r() * 0.3);
    }
    const look = q() * TAU,
      reach = grove ? 0.58 : 0.73;
    m.at(
      Math.sin(look) * reach,
      1.18,
      Math.cos(look) * reach,
      () => {
        m.ball(0, 0.1, 0, 0.1, '#8a6a4c', MAT.bare, 0, 8, 1.25);
        m.ball(0, 0.25, 0.01, 0.085, '#a58560', MAT.bare, 0, 8);
        for (const s of [-1, 1]) {
          m.ball(s * 0.035, 0.265, 0.075, 0.028, '#ffe9a8', MAT.bulb, 0, 6);
          m.gem(s * 0.05, 0.34, 0, 0.03, '#8a6a4c', MAT.bare);
        }
      },
      { ry: look },
    );
    ctx.top = tall;
  },
  xmastree(m, ctx) {
    const { r, n, q } = ctx,
      h = 2.2 + n * 0.75,
      bulbs = pick(q, LIGHTS),
      top = q(),
      band = q() < 0.5 ? pick(q, [RED, GOLD, '#d8dde6']) : null,
      w = 0.33;
    m.cyl(0, 0, 0, 0.8, 0.76, 0.09, 24, pick(q, [STONE, RED, '#2d5a80', STONE]));
    m.lathe(
      [
        [0.79, 0.06],
        [0.785, 0.095],
      ],
      24,
      GOLD,
      MAT.metal,
    );
    conifer(m, r, 0, 0, h, { lights: true, snow: 0.5, y: 0.06, bulbs });
    if (band) {
      let p: V3 | null = null;
      for (let i = 0; i <= 60; i++) {
        const t = i / 60,
          a = t * TAU * 3.5,
          R = (h * w * (1 - t) ** 0.85 + h * 0.02) * 0.8,
          v: V3 = [Math.cos(a) * R, 0.06 + h * (0.17 + t * 0.76), Math.sin(a) * R];
        if (p) m.bar(p, v, 0.06, band, MAT.bare);
        p = v;
      }
    }
    if (top < 0.65) m.star(0, h + 0.16, 0, 0.24, '#ffd35c', MAT.bulb, 0, q() * TAU);
    else
      m.at(
        0,
        h - 0.02,
        0,
        () => {
          m.lathe(
            [
              [0.13, 0],
              [0.05, 0.2],
              [0.04, 0.25],
            ],
            10,
            '#fff6e6',
            MAT.bulb,
            0,
          );
          m.ball(0, 0.31, 0, 0.06, '#f3cfae', MAT.bare, 0, 8);
          m.lathe(
            [
              [0.075, 0.4],
              [0.075, 0.42],
              [0.05, 0.42],
            ],
            12,
            GOLD,
            MAT.bulb,
            0,
          );
          for (const s of [-1, 1])
            m.tri([0, 0.23, -0.03], [s * 0.2, 0.36, -0.06], [s * 0.15, 0.1, -0.06], '#ffe9ad', MAT.bulb, 0);
        },
        { ry: q() * TAU },
      );
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        d = 0.38 + r() * 0.3;
      m.at(0, 0.09, 0, () => present(m, r, Math.cos(a) * d, Math.sin(a) * d, 0.13 + r() * 0.1));
    }
    ctx.light(0, 0, '#ffb96b', 2.8, 1.5);
    ctx.light(0.5, 0.4, '#ff6a50', 1.4, 0.5);
    ctx.light(-0.5, -0.4, '#5fd09a', 1.4, 0.45);
    ctx.top = h + 0.4;
  },
  treehouse(m, ctx) {
    const { r, q } = ctx,
      y = 1.25,
      [wall, roof] = pick(q, [
        ['#c96a3b', '#5a3b36'],
        ['#5f8bb0', '#46505c'],
        ['#8ca678', '#7b3a33'],
        ['#e2a13f', '#3d4b48'],
      ]),
      swing = q() < 0.5,
      hue = pick(q, [GREEN, RED, '#2d5a80']);
    MODELS.ropes(m, ctx, y);
    spun(m, ctx, q() * TAU, () => {
      m.cyl(0, 0, 0, 0.24, 0.17, 2.2, 9, WOOD, MAT.bare);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        m.bar([0, 0.35, 0], [Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42], 0.13, WOOD, MAT.bare);
        m.bar([0, y - 0.45, 0], [Math.cos(a) * 0.55, y, Math.sin(a) * 0.55], 0.06, WOOD, MAT.bare);
      }
      m.cyl(0, y, 0, 0.74, 0.74, 0.07, 14, '#8a5a38');
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU,
          b = ((i + 1) / 14) * TAU,
          p = (t: number, h: number): V3 => [Math.cos(t) * 0.7, y + h, Math.sin(t) * 0.7];
        m.bar(p(a, 0), p(a, 0.26), 0.03, TRIM, MAT.bare);
        if (i !== 3) m.bar(p(a, 0.26), p(b, 0.26), 0.03, TRIM);
      }
      const P = [
        [-0.36, 0.3],
        [0.36, 0.3],
        [0.36, -0.3],
        [-0.36, -0.3],
      ];
      P.forEach((a, i) => {
        const b = P[(i + 1) % 4];
        m.quad(V(a, y), V(b, y), V(b, y + 0.68), V(a, y + 0.68), wall, MAT.bare);
      });
      gable(m, r, P, y + 0.68, { col: roof, wall, along: 1, pitch: 0.75, snow: 0.12 });
      for (const [x, z, ry] of [
        [0.18, 0.3, 0],
        [0.36, 0, Math.PI / 2],
        [-0.36, 0, -Math.PI / 2],
        [0, -0.3, Math.PI],
      ])
        m.at(x, y + 0.38, z, () => windowAt(m, r, 0.18, 0.24, { glow: 0 }), { ry });
      m.box(-0.16, y + 0.05, 0.3, 0.2, 0.44, 0.04, hue, MAT.bare);
      m.at(0, y + 1.0, 0, () => conifer(m, r, 0, 0, 1.9));
      const L = [Math.cos((3.5 / 14) * TAU) * 0.72, Math.sin((3.5 / 14) * TAU) * 0.72];
      for (const s of [-0.09, 0.09]) m.bar([L[0] + s, 0, L[1] + 0.3], [L[0] + s, y + 0.05, L[1]], 0.03, WOOD, MAT.bare);
      for (let i = 1; i < 8; i++)
        m.bar(
          [L[0] - 0.09, (y * i) / 8, L[1] + 0.3 * (1 - i / 8)],
          [L[0] + 0.09, (y * i) / 8, L[1] + 0.3 * (1 - i / 8)],
          0.022,
          WOOD,
          MAT.bare,
        );
      m.gem(0.62, y - 0.18, 0.3, 0.07, '#ffd48a', MAT.bulb);
      m.bar([0.62, y, 0.3], [0.62, y - 0.12, 0.3], 0.015, DARK, MAT.bare);
      if (swing) {
        const [x, z] = [-0.66, 0.24];
        for (const d of [-0.1, 0.1]) m.bar([x, y, z + d], [x, 0.3, z + d], 0.014, '#c9a877', MAT.bare);
        m.box(x, 0.28, z, 0.11, 0.03, 0.26, '#a9744a', MAT.bare);
        m.at(x, 0.3, z, () => person(m, r, { arms: 1.2 }), { ry: -Math.PI / 2, s: 0.8 });
      } else {
        m.bar([-0.6, y + 0.2, -0.3], [-0.6, y - 0.34, -0.3], 0.012, '#c9a877', MAT.bare);
        m.at(-0.6, y - 0.5, -0.3, () => {
          m.lathe(
            [
              [0.07, 0],
              [0.09, 0.15],
            ],
            9,
            '#8fa3ad',
            MAT.metal,
          );
          m.gem(0, 0.16, 0, 0.05, '#ff8a3c', MAT.bare);
        });
      }
      ctx.light(0.5, 0.4, '#ffac55', 1.8, 0.95);
    });
    ctx.top = y + 2.9;
  },
  snowman(m, ctx) {
    const { r, q } = ctx,
      face = edge(ctx.poly, ctx.front),
      look = {
        hat: pick(q, HATS),
        col: pick(q, [RED, RED, '#2f7f7b', '#e2a13f', '#5f6fb0', '#8a4d7a']),
        pose: Math.floor(q() * 4),
      },
      turn = face.ry + (q() - 0.5) * 0.7,
      size = 0.92 + q() * 0.16;
    ctx.part(
      (b) => snowfolk(b, r, look),
      (t) => trs(0, 0, 0, turn + Math.sin(t * 0.5) * 0.12, 0, Math.sin(t * 1.4) * 0.035, size),
    );
    const lot = 3 + Math.floor(q() * 3);
    for (let i = 0; i < lot; i++) {
      const a = face.ry + 1.4 + (i / (lot - 0.99)) * 3;
      conifer(m, r, Math.sin(a) * 0.72, Math.cos(a) * 0.72, 0.45 + r() * 0.45);
    }
    const k = q(),
      a = face.ry + (q() < 0.5 ? 0.75 : -0.75),
      x = Math.sin(a) * 0.7,
      z = Math.cos(a) * 0.7;
    if (k < 0.3) sled(m, x, z, a + 1, r);
    else if (k < 0.55)
      for (let i = 0; i < 6; i++)
        m.ball(
          x + ((i % 3) - 1) * 0.11,
          0.05 + ((i > 2) as unknown as number) * 0.09,
          z + (i > 2 ? 0.05 : 0),
          0.065,
          SNOW,
          MAT.cap,
          0,
          7,
        );
    else if (k < 0.8) m.at(x, 0, z, () => person(m, r, { arms: 1.5 }), { ry: a + Math.PI, s: 0.85 });
    ctx.top = 2.1;
  },

  pond(m, ctx) {
    const { r, q } = ctx,
      kind = Math.floor(q() * 4),
      spin = q() * TAU;
    shore(m, ctx, 0.02);
    spun(m, ctx, spin, () => {
      // marks of skates, and what somebody left on the ice
      const loop = pick(q, [0, 1, 2]);
      let p = null;
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * TAU,
          v =
            loop === 0
              ? [Math.sin(a) * 0.4, Math.sin(a * 2) * 0.2]
              : loop === 1
                ? [
                    Math.sin(a) ** 3 * 0.32,
                    -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.021,
                  ]
                : [Math.cos(a) * (0.28 + 0.08 * Math.cos(a * 3)), Math.sin(a) * (0.28 + 0.08 * Math.cos(a * 3))];
        if (p) m.bar(V(p, 0.024), V(v, 0.024), 0.014, '#eaf7ff', MAT.bare);
        p = v;
      }
      if (kind === 1)
        for (const s of [-1, 1])
          m.at(s * 0.52, 0.02, 0, () => {
            for (const z of [-0.14, 0.14]) m.bar([0, 0, z], [0, 0.2, z], 0.022, RED, MAT.bare);
            m.bar([0, 0.2, -0.14], [0, 0.2, 0.14], 0.022, RED, MAT.bare);
            for (let k = -2; k <= 2; k++) m.bar([0, 0.2, k * 0.06], [s * 0.1, 0, k * 0.06], 0.007, TRIM, MAT.bare);
          });
      if (kind === 2) {
        m.bar([0.5, 0, 0.42], [0.5, 0.42, 0.42], 0.028, WOOD, MAT.bare);
        m.at(
          0.5,
          0.3,
          0.43,
          () => {
            m.box(0, 0, 0, 0.3, 0.17, 0.025, TRIM, MAT.bare);
            m.bar([-0.07, 0.11, 0.018], [0.05, 0.11, 0.018], 0.014, DARK, MAT.bare);
            m.bar([-0.07, 0.06, 0.018], [0.08, 0.06, 0.018], 0.014, DARK, MAT.bare);
          },
          { ry: 0.6 },
        );
      }
    });
    if (!ctx.sides.some((s) => s.water))
      spun(m, ctx, spin * 1.7, () => {
        for (let i = 0; i < 9; i++) {
          const a = 0.6 + r() * 0.8,
            x = Math.cos(a) * 0.6,
            z = Math.sin(a) * 0.6;
          m.bar([x, 0, z], [x + r() * 0.05, 0.3 + r() * 0.25, z], 0.018, '#a98b52', MAT.bare);
          m.ball(x + 0.02, 0.45, z, 0.028, '#6b4a2c', MAT.bare, 0, 5, 2);
        }
        if (kind !== 1) m.box(-0.45, 0.03, -0.25, 0.3, 0.05, 0.62, WOOD, 0, 0, 0.5);
        else bench(m, -0.62, -0.3, 1.1);
      });
    ctx.top = 0.12;
  },
  hut(m, ctx) {
    const { r, q } = ctx,
      [paint, door, roof] = pick(q, [
        ['#5f8bb0', RED, '#46505c'],
        ['#b93a2f', TRIM, '#3d4b48'],
        ['#e2a13f', '#2d5a80', '#5a3b36'],
        ['#2f7f7b', '#ffd48a', '#46505c'],
        ['#dc8a80', GREEN, '#7b3a33'],
      ]);
    shore(m, ctx, 0.02);
    spun(m, ctx, q() * TAU, () => {
      m.at(
        -0.12,
        0.05,
        -0.12,
        () => {
          for (const s of [-0.28, 0.28]) m.box(s, 0, 0, 0.06, 0.07, 0.85, DARK, MAT.bare);
          for (let i = 0; i < 6; i++)
            for (const s of [-1, 1])
              m.box(-0.3 + i * 0.12, 0.07, s * 0.33, 0.12, 0.72, 0.03, i % 2 ? TRIM : paint, MAT.bare);
          for (let i = 0; i < 6; i++)
            for (const s of [-1, 1])
              m.box(s * 0.36, 0.07, -0.275 + i * 0.11, 0.03, 0.72, 0.11, i % 2 ? TRIM : paint, MAT.bare);
          const P = [
            [-0.37, 0.34],
            [0.37, 0.34],
            [0.37, -0.34],
            [-0.37, -0.34],
          ];
          gable(m, r, P, 0.79, { col: roof, wall: paint, pitch: 0.55, snow: 0.13 });
          m.at(0.0, 0.07, 0.34, () => m.box(0, 0, 0, 0.26, 0.55, 0.04, door, MAT.bare));
          m.at(0.38, 0.5, 0, () => windowAt(m, r, 0.2, 0.22, { glow: 0 }), { ry: Math.PI / 2 });
          m.cyl(-0.2, 0.95, -0.1, 0.045, 0.045, 0.42, 7, DARK, MAT.metal);
          ctx.smoke(-0.32, 1.45, -0.22, 'smoke');
        },
        { ry: 0.5 },
      );
      m.cyl(0.42, 0.028, 0.45, 0.16, 0.16, 0.012, 14, '#0f3a56', MAT.water);
      m.at(0.6, 0.03, 0.16, () => {
        m.cyl(0, 0, 0, 0.11, 0.11, 0.14, 8, WOOD, MAT.bare);
        m.at(0, 0.1, 0, () => person(m, r), { ry: -0.5 });
        m.bar([-0.05, 0.3, 0.1], [-0.18, 0.62, 0.28], 0.016, WOOD, MAT.bare);
        m.bar([-0.18, 0.62, 0.28], [-0.18, 0, 0.29], 0.006, DARK, MAT.bare);
      });
      ctx.light(0.3, 0.2, '#ffac55', 1.5, 0.8);
    });
    ctx.top = 1.4;
  },
  ship(m, ctx) {
    const { r, q } = ctx,
      [low, high, rail] = pick(q, [
        ['#7a3f2a', '#a35a34', GOLD],
        ['#2b4a5e', '#3f7189', TRIM],
        ['#6e2a26', '#a8362c', GOLD],
        ['#2f4f42', '#4a7a5e', GOLD],
      ]),
      flag = pick(q, [RED, '#2d5a80', GOLD]),
      cabin = pick(q, ['#c96a3b', '#f1dcb8', '#5f8bb0']),
      tilt = (q() < 0.5 ? 1 : -1) * (0.06 + q() * 0.06),
      turn = (q() - 0.5) * 1.6 + (q() < 0.5 ? Math.PI : 0);
    shore(m, ctx, 0.02);
    const hull = (b: Builder) => {
      const L = 0.82,
        st = 10,
        prof = (t: number) => {
          const w = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) ** 0.6 * 0.33,
            y = 0.42 + (2 * t - 1) ** 2 * 0.24;
          return [w, y, (t * 2 - 1) * L];
        };
      for (let i = 0; i < st; i++)
        for (const s of [-1, 1]) {
          const [w0, y0, z0] = prof(i / st),
            [w1, y1, z1] = prof((i + 1) / st);
          b.quad(
            [0, -0.05, z0 * 0.9],
            [0, -0.05, z1 * 0.9],
            [s * w1 * 0.85, y1 * 0.55, z1],
            [s * w0 * 0.85, y0 * 0.55, z0],
            low,
            MAT.bare,
          );
          b.quad(
            [s * w0 * 0.85, y0 * 0.55, z0],
            [s * w1 * 0.85, y1 * 0.55, z1],
            [s * w1, y1, z1],
            [s * w0, y0, z0],
            high,
            MAT.bare,
          );
          b.bar([s * w0, y0, z0], [s * w1, y1, z1], 0.045, rail, MAT.bare);
          b.tri([0, y0 - 0.1, z0], [s * w0, y0 - 0.1, z0], [s * w1, y1 - 0.1, z1], '#c79a63');
          b.tri([0, y0 - 0.1, z0], [0, y1 - 0.1, z1], [s * w1, y1 - 0.1, z1], '#c79a63');
          if (i > 1 && i < 8 && i % 2) b.gem(s * (w0 + 0.0), y0 * 0.72, z0, 0.045, '#ffc46b', MAT.window, 0.1);
        }
      b.box(0, 0.45, -0.52, 0.44, 0.3, 0.36, cabin);
      for (const s of [-0.11, 0.11])
        b.at(s, 0.62, -0.7, () => windowAt(b, r, 0.12, 0.12, { glow: 0, cross: false }), { ry: Math.PI });
      b.bar([0, 0.6, 0.75], [0, 0.95, 1.2], 0.05, WOOD, MAT.bare);
      for (const [z, h] of [
        [-0.3, 1.9],
        [0.26, 2.25],
      ]) {
        b.bar([0, 0.2, z], [0, h, z], 0.06, WOOD, MAT.bare);
        for (const [y, w] of [
          [h * 0.52, 0.95],
          [h * 0.8, 0.7],
        ]) {
          b.bar([-w / 2, y, z + 0.04], [w / 2, y, z + 0.04], 0.04, WOOD);
          for (let k = 0; k < 5; k++)
            b.ball((k / 4 - 0.5) * w * 0.8, y - 0.04, z + 0.05, 0.065, '#fdf3e4', 0, 0, 6, 0.8);
        }
        b.tri([0, h + 0.02, z], [0, h - 0.12, z], [0.0, h - 0.05, z - 0.28], flag, MAT.bare);
      }
      garland(b, r, [0, 0.95, 1.2], [0, 2.2, 0.26], 0.12, 0.17);
      garland(b, r, [0, 2.2, 0.26], [0, 1.85, -0.3], 0.1, 0.15);
      garland(b, r, [0, 1.85, -0.3], [0, 0.7, -0.8], 0.12, 0.17);
    };
    m.at(0, 0.02, 0, () => hull(m), { ry: edge(ctx.poly, ctx.front).ry + turn, rz: tilt, rx: -0.04 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      m.at(
        Math.cos(a) * 0.5,
        -0.02,
        Math.sin(a) * 0.62,
        () => m.cyl(0, 0, 0, 0.11, 0.02, 0.17, 4, '#cfeaff', MAT.ice, 0.2),
        { rz: r() - 0.5, ry: r() * 3 },
      );
    }
    ctx.light(0.4, 0.3, '#ffb45e', 1.8, 0.8);
    ctx.light(-0.4, -0.3, '#ffb45e', 1.6, 0.6);
    ctx.top = 2.4;
  },
  castle(m, ctx) {
    const { r, q } = ctx,
      [cone, wall] = pick(q, [
        ['#8ec9f2', ['#a9daf7', '#bfe6fb', '#d5f0ff']],
        ['#b3a6ee', ['#c3bdf5', '#d6d2fb', '#e6e4ff']],
        ['#8fdccb', ['#a8e6da', '#c3f0e7', '#dcf8f2']],
      ]),
      keep = 1.55 + q() * 0.5,
      twist = pick(q, [0, 0.4, 0.785]);
    shore(m, ctx, 0.02);
    MODELS.icewalls(m, ctx);
    const tower = (x: number, z: number, w: number, h: number, roof: number) => {
      m.at(x, 0, z, () => {
        m.lathe(
          [
            [w * 1.15, 0],
            [w, 0.12],
            [w * 0.94, h],
            [w * 1.2, h + 0.08],
            [w * 1.2, h + 0.18],
            [0, h + 0.18],
          ],
          8,
          [...wall, wall[2], '#eaf8ff'],
          MAT.ice,
          0.55,
          { smooth: false },
        );
        m.at(0, h + 0.18, 0, () =>
          m.lathe(
            [
              [w * 1.12, 0],
              [0, roof],
            ],
            8,
            cone,
            MAT.ice,
            0.6,
            { smooth: false },
          ),
        );
        m.gem(0, h + roof + 0.2, 0, 0.055, '#e6f7ff', MAT.bulb, 0);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.39;
          m.at(
            Math.cos(a) * w * 0.93,
            h * 0.72,
            Math.sin(a) * w * 0.93,
            () => {
              m.box(0, -0.09, 0, 0.09, 0.2, 0.03, '#9be1ff', MAT.window, 0.02);
            },
            { ry: Math.PI / 2 - a },
          );
        }
      });
    };
    spun(m, ctx, twist, () => {
      tower(0, 0, 0.25, keep, 0.8 + q() * 0.35);
      const k = [
        [0.46, 0.46],
        [0.46, -0.46],
        [-0.46, -0.46],
        [-0.46, 0.46],
      ];
      k.forEach(([x, z], i) => {
        tower(x, z, 0.155, 0.8 + r() * 0.6, 0.45 + r() * 0.2);
        const [a, b] = k[(i + 1) % 4];
        m.bar([x, 0.3, z], [a, 0.3, b], 0.12, '#c4e8fb', MAT.ice, 0.5);
        m.bar([x, 0.1, z], [a, 0.1, b], 0.3, '#b3e0f8', MAT.ice, 0.5);
        for (let j = 1; j < 4; j++)
          m.box(x + ((a - x) * j) / 4, 0.34, z + ((b - z) * j) / 4, 0.09, 0.12, 0.09, '#dcf3ff', MAT.ice, 0.4);
      });
    });
    ctx.light(0, 0, '#7cc9ff', 2.5, 1.5);
    ctx.top = 3;
  },
  aurora(m, ctx) {
    const { r, q } = ctx,
      n = 5 + Math.floor(q() * 4),
      turn = q() * TAU,
      fallen = q() < 0.4 ? Math.floor(q() * n) : -1;
    shore(m, ctx, 0.02, '#4fe0b0', 0.9);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + turn,
        h = 0.45 + r() * 0.4;
      m.at(
        Math.cos(a) * 0.62,
        0,
        Math.sin(a) * 0.62,
        () => {
          m.box(0, 0, 0, 0.17, h, 0.13, mix(STONE, '#5b6470', r()));
          m.box(0, h * 0.35, 0.066, 0.04, h * 0.35, 0.01, '#6dffcf', MAT.bulb, 0);
        },
        { ry: -a - Math.PI / 2, rz: i === fallen ? 1.4 : (r() - 0.5) * 0.15 },
      );
    }
    ctx.light(0, 0, '#45f0b0', 2.4, 1.3);
    ctx.top = 0.9;
  },

  lamp(m, ctx) {
    const { r, q } = ctx,
      e = edge(ctx.poly, ctx.front),
      park = ctx.sides.some((s) => s.kind === 'lamp'),
      style = {
        style: Math.floor(q() * 3),
        col: pick(q, ['#263a3a', '#263a3a', '#3b2f45', '#2f4f42', '#6b432c']),
        bow: pick(q, [RED, GOLD, GREEN]),
      },
      who = q(),
      plan = Math.floor(q() * 3);
    if (park) {
      floor(m, ctx, 'lamp');
      gates(m, ctx, 'lamp');
      m.lathe(
        [
          [0.26, 0],
          [0.24, 0.14],
          [0, 0.14],
        ],
        12,
        STONE,
      );
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        m.gem(Math.cos(a) * 0.17, 0.17, Math.sin(a) * 0.17, 0.05, i % 3 ? GREEN : style.bow, MAT.bare);
      }
    } else m.poly(inset(ctx.poly, 0.3), 0.018, '#8d8a88', MAT.bare);
    lampPost(m, ctx, 0, 0, 1.6 + q() * 0.25, style);
    m.at(
      0,
      0,
      0,
      () => {
        if (plan < 2) bench(m, 0.5, 0, (Math.PI / 2) * 3);
        if (plan !== 1) bench(m, -0.5, 0, Math.PI / 2);
        if (plan === 1) {
          bench(m, 0, -0.5, 0);
          m.cyl(-0.5, 0, 0.1, 0.13, 0.1, 0.17, 8, style.bow, MAT.bare);
          conifer(m, r, -0.5, 0.1, 0.62, { y: 0.14 });
        }
        if (plan === 2)
          m.at(0.5, 0, 0.1, () => {
            m.cyl(0, 0, 0, 0.12, 0.12, 0.62, 12, RED, MAT.bare);
            m.lathe(
              [
                [0.13, 0.56],
                [0.13, 0.62],
                [0, 0.7],
              ],
              12,
              RED,
              MAT.bare,
            );
            m.box(-0.11, 0.42, 0, 0.03, 0.03, 0.12, DARK, MAT.bare);
          }); // somewhere to post it
        if (who < 0.6)
          m.at(plan === 2 ? -0.45 : plan ? 0.05 : 0.45, 0.2, plan === 1 ? -0.45 : 0.05, () => person(m, r), {
            ry: plan === 2 ? Math.PI / 2 : plan ? 0 : -Math.PI / 2,
          });
        else if (who < 0.85) m.at(0.18, 0, 0.46, () => person(m, r, { arms: 0.5 }), { ry: q() * 3 });
      },
      { ry: e.ry + (q() < 0.5 ? 0 : Math.PI / 2) },
    );
    ctx.top = 1.9;
  },

  balloon(m, ctx) {
    const { r, q } = ctx,
      col = pick(r, [
        [RED, TRIM],
        ['#2f7f7b', '#ffd48a'],
        ['#e2a13f', TRIM],
        ['#5f6fb0', '#f3b8a8'],
      ]),
      gores = pick(q, [
        [0, 0, 1, 1],
        [0, 1],
        [0, 0, 0, 1],
        [0, 0, 1, 0, 0],
      ]),
      [home, tiles] = pick(q, [
        ['#dc8a80', '#5a3b36'],
        ['#5f8bb0', '#46505c'],
        ['#f1dcb8', '#7b3a33'],
        ['#8ca678', '#3d4b48'],
      ]);
    m.cyl(0, 0, 0, 0.66, 0.62, 0.08, 18, WOOD);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      m.cyl(Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5, 0.06, 0.05, 0.14, 7, '#a98b52', MAT.bare);
    }
    m.cyl(0, 0.08, 0, 0.07, 0.05, 0.2, 7, DARK, MAT.metal);
    const sway = (t: number) =>
      trs(
        Math.sin(t * 0.5) * 0.14,
        2.05 + Math.sin(t * 0.8) * 0.18,
        Math.cos(t * 0.43) * 0.12,
        Math.sin(t * 0.2) * 0.5,
        0,
        Math.sin(t * 0.7) * 0.03,
      );
    ctx.part((b) => {
      const P = [
          [-0.36, 0.3],
          [0.36, 0.3],
          [0.36, -0.3],
          [-0.36, -0.3],
        ],
        w = home;
      P.forEach((a, i) => {
        const c = P[(i + 1) % 4];
        b.quad(V(a, 0), V(c, 0), V(c, 0.62), V(a, 0.62), w, MAT.bare);
      });
      b.poly(P, 0, WOOD, MAT.bare);
      b.box(0, -0.06, 0, 0.8, 0.07, 0.68, WOOD);
      gable(b, r, P, 0.62, { col: tiles, wall: w, along: 1, pitch: 0.7, snow: 0.11 });
      b.at(-0.15, 0, 0.3, () => b.box(0, 0, 0, 0.18, 0.42, 0.04, GREEN, MAT.bare));
      for (const [x, z, ry] of [
        [0.15, 0.3, 0],
        [0.36, 0, Math.PI / 2],
        [-0.36, 0, -Math.PI / 2],
        [0, -0.3, Math.PI],
      ])
        b.at(x, 0.33, z, () => windowAt(b, r, 0.16, 0.22, { glow: 0 }), { ry });
      for (const [x, z] of [
        [0.36, 0.3],
        [0.36, -0.3],
        [-0.36, -0.3],
        [-0.36, 0.3],
      ])
        b.bar([x, 0.6, z], [x * 0.75, 1.72, z * 0.85], 0.016, DARK, MAT.bare);
      b.gem(0, 1.42, 0, 0.1, '#ffb347', MAT.fire, 0.4);
      b.at(0, 1.65, 0, () =>
        b.lathe(
          [
            [0.26, 0],
            [0.48, 0.3],
            [0.8, 0.8],
            [0.92, 1.25],
            [0.82, 1.7],
            [0.5, 2.02],
            [0, 2.14],
          ],
          20,
          col[0],
          MAT.cloth,
          0,
          { stripes: gores.map((k) => col[k]) },
        ),
      );
      b.at(0, 2.86, 0, () =>
        b.lathe(
          [
            [0.93, 0],
            [0.935, 0.12],
          ],
          20,
          GOLD,
          MAT.metal,
        ),
      );
    }, sway);
    ctx.part(
      (b) => {
        for (let i = 0; i < 8; i++)
          b.bar(
            [Math.sin(i * 0.5) * 0.03, i * 0.25, 0],
            [Math.sin((i + 1) * 0.5) * 0.03, (i + 1) * 0.25, 0],
            0.02,
            '#c9a877',
            MAT.bare,
          );
      },
      (t) => {
        const s = sway(t);
        return trs(0, 0.1, 0, 0, Math.atan2(s[11], 2), -Math.atan2(s[9], 2), [1, (s[10] - 0.12) / 2, 1]);
      },
    );
    ctx.light(0, 0, '#ffac55', 2.4, 0.9);
    ctx.top = 5.6;
  },
  bonfire(m, ctx) {
    const { r, q } = ctx,
      folk = 3 + Math.floor(q() * 3),
      turn = q() * TAU,
      logs = q() < 0.5;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      m.ball(Math.cos(a) * 0.36, 0.03, Math.sin(a) * 0.36, 0.09, mix(STONE, '#55585e', r()), 0, 0, 6, 0.8);
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      m.bar(
        [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3],
        [Math.cos(a + 0.4) * 0.05, 0.55, Math.sin(a + 0.4) * 0.05],
        0.085,
        WOOD,
        MAT.bare,
      );
    }
    for (const [x, z, R, h, c] of [
      [0, 0, 0.24, 1.0, '#ff6a1f'],
      [0.08, 0.05, 0.17, 0.72, '#ffa02e'],
      [-0.07, 0.04, 0.12, 0.5, '#ffe07a'],
    ] as [number, number, number, number, string][])
      m.at(x, 0.12, z, () =>
        m.lathe(
          [
            [R * 0.6, 0],
            [R, h * 0.22],
            [R * 0.6, h * 0.55],
            [0, h],
          ],
          9,
          c,
          MAT.fire,
          1,
        ),
      );
    for (let i = 0; i < folk; i++) {
      const a = turn + (i / folk) * TAU;
      m.at(
        Math.cos(a) * 0.72,
        0,
        Math.sin(a) * 0.72,
        () => {
          if (logs) m.at(-0.2, 0.07, 0, () => m.cyl(0, 0, 0, 0.07, 0.07, 0.4, 8, WOOD, MAT.bare), { rz: -Math.PI / 2 });
          else m.cyl(0, 0.0, 0, 0.1, 0.1, 0.13, 7, WOOD, MAT.bare);
          m.at(0, 0.09, 0, () => {
            person(m, r, { arms: 1 });
            if (i % 2) {
              m.bar([0.18, 0.26, 0.06], [0.1, 0.36, 0.42], 0.014, WOOD, MAT.bare);
              m.gem(0.1, 0.37, 0.44, 0.03, '#fff4ea', MAT.bare);
            }
          });
        },
        { ry: -a - Math.PI / 2 },
      );
    }
    ctx.smoke(0, 0.95, 0, 'spark');
    ctx.light(0, 0, '#ff7a26', 3, 2.6, true);
    ctx.top = 1.1;
  },
  spring(m, ctx) {
    const { r, q } = ctx,
      lot = 2 + Math.floor(q() * 2),
      snack = pick(q, [0, 1, 2]);
    spun(m, ctx, q() * TAU, () => {
      m.at(0, 0, 0, () => {
        const ring = [...Array(20)].map((_, i) => {
          const a = (i / 20) * TAU,
            q = 0.6 + Math.sin(a * 3 + r() * 0.2) * 0.05;
          return [Math.cos(a) * q, Math.sin(a) * q];
        });
        m.poly(ring, 0.1, '#3fb8b4', MAT.water, 1);
        ring.forEach(([x, z], i) =>
          m.ball(x * 1.08, 0.06, z * 1.08, 0.12 + r() * 0.08, mix(STONE, '#54585f', r()), 0, 0, 7, 0.85),
        );
      });
      [
        [0.18, 0.12, 0.4, 1],
        [-0.24, -0.1, 2.2, 0.85],
        [0.1, -0.32, 3.7, 0.7],
      ]
        .slice(0, lot)
        .forEach(([x, z, ry, s], i) =>
          ctx.part(
            (b) => capybara(b, i !== snack),
            (t) => trs(x, 0.05 + Math.sin(t * 1.1 + i * 2) * 0.015, z, ry + Math.sin(t * 0.3 + i) * 0.1, 0, 0, s),
          ),
        );
      m.at(-0.62, 0, 0.42, () => lampStone(m, ctx));
      conifer(m, r, 0.62, -0.5, 0.95);
      ctx.smoke(0.1, 0.15, 0.1, 'steam');
      ctx.smoke(-0.2, 0.15, -0.15, 'steam');
      ctx.light(0, 0, '#63d8d0', 1.6, 0.5);
      ctx.light(-0.6, 0.4, '#ffb45e', 1.6, 0.9);
    });
    ctx.top = 0.9;
  },
  carousel(m, ctx) {
    const { r, q } = ctx,
      way = q() < 0.5 ? 1 : -1,
      spin = (t: number) => t * 0.55 * way,
      [A, B, C] = pick(q, [
        [RED, TRIM, GOLD],
        ['#2f7f7b', TRIM, GOLD],
        ['#5f6fb0', '#f3d9e0', GOLD],
        ['#e2a13f', TRIM, RED],
        ['#8a4d7a', '#ffe9c8', GOLD],
      ]),
      fair = ctx.sides.some((s) => s.kind === 'carousel'),
      coats =
        q() < 0.7
          ? ['#fdf3e4', '#8a5a38', '#dc8a80', '#fdf3e4', '#46505c', '#e2a13f']
          : ['#8a5a38', '#a9744a', '#8a5a38', '#6b432c', '#a9744a', '#8a5a38'];
    if (fair) {
      floor(m, ctx, 'carousel');
      gates(m, ctx, 'carousel');
    }
    spun(
      m,
      ctx,
      0,
      () => {
        m.cyl(0, 0, 0, 0.84, 0.8, 0.13, 28, A, MAT.bare);
        m.lathe(
          [
            [0.845, 0.05],
            [0.845, 0.09],
          ],
          28,
          GOLD,
          MAT.metal,
        );
        ctx.part(
          (b) => {
            b.cyl(0, 0.12, 0, 0.17, 0.15, 1.3, 12, TRIM, MAT.bare, 0, { stripes: [B, C, A] });
            b.at(0, 1.35, 0, () => {
              b.lathe(
                [
                  [0.86, 0],
                  [0.88, 0.16],
                ],
                24,
                null,
                MAT.bare,
                0,
                { stripes: [A, B] },
              );
              b.lathe(
                [
                  [0.9, 0.15],
                  [0.5, 0.42],
                  [0.16, 0.72],
                  [0, 0.78],
                ],
                24,
                null,
                0,
                0,
                { stripes: [B, B, A, A] },
              );
              b.star(0, 0.94, 0, 0.17, '#ffd35c', MAT.bulb, 0);
              b.poly(
                [...Array(16)].map((_, i) => [Math.cos((i / 16) * TAU) * 0.86, Math.sin((i / 16) * TAU) * 0.86]),
                0,
                '#ffdf9a',
                MAT.window,
                0,
              );
            });
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * TAU;
              b.gem(
                Math.cos(a) * 0.9,
                1.34,
                Math.sin(a) * 0.9,
                0.034,
                i % 2 ? '#ffe2a0' : BULBS[i % 5],
                MAT.bulb,
                0.15 + (i % 4) * 0.2,
              );
            }
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU;
              b.bar(
                [Math.cos(a) * 0.58, 0.13, Math.sin(a) * 0.58],
                [Math.cos(a) * 0.58, 1.36, Math.sin(a) * 0.58],
                0.024,
                GOLD,
                MAT.metal,
              );
            }
          },
          (t) => trs(0, 0, 0, spin(t)),
        );
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          ctx.part(
            (b) => horse(b, coats[i], [A, GREEN, C][i % 3]),
            (t) => {
              const q = a - spin(t);
              return trs(
                Math.cos(q) * 0.58,
                0.42 + Math.sin(t * 2.2 + i * 1.7) * 0.11,
                Math.sin(q) * 0.58,
                -q + (way > 0 ? Math.PI : 0),
                0,
                0,
                0.85,
              );
            },
          );
        }
        ctx.light(0, 0, '#ffc46b', 2.8, 1.7);
      },
      fair ? 0.84 : 1,
    );
    ctx.top = 2.5;
  },

  // ---------- what the empty plots become ----------
  street(m, ctx) {
    const { r } = ctx;
    cobbles(m, ctx);
    strings(m, ctx);
    const slot = ctx.poly.map((p) => [p[0] * 0.6, p[1] * 0.6]);
    slot.forEach(([x, z], i) => {
      const k = Math.floor(r() * 7),
        ry = Math.atan2(-x, -z);
      if (k === 0) lampPost(m, ctx, x, z);
      else if (k === 1) bench(m, x, z, ry);
      else if (k === 2) {
        m.cyl(x, 0, z, 0.13, 0.1, 0.17, 8, RED, MAT.bare);
        m.at(0, 0.14, 0, () => conifer(m, r, x, z, 0.75, { lights: true }));
      } else if (k === 3) {
        for (const [a, b] of [
          [0, 0],
          [0.24, 0.05],
        ])
          m.at(x + a, 0, z + b, () =>
            m.lathe(
              [
                [0.1, 0],
                [0.13, 0.14],
                [0.1, 0.29],
                [0, 0.29],
              ],
              9,
              '#8a5a38',
            ),
          );
      } else if (k === 4) sled(m, x, z, ry, r);
    });
    ctx.top = 0.05;
  },
  market(m, ctx) {
    const { r } = ctx;
    cobbles(m, ctx);
    m.cyl(0, 0, 0, 0.05, 0.035, 2.0, 8, WOOD, MAT.bare);
    m.star(0, 2.15, 0, 0.2, '#ffd35c', MAT.bulb, 0);
    ctx.poly.forEach((p, i) => {
      const q = [p[0] * 0.92, p[1] * 0.92];
      garland(m, r, [0, 1.98, 0], [q[0], 1.35, q[1]], 0.28, 0.17);
      if (ctx.sides[i].home || i === 0) {
        const e = edge(ctx.poly, i),
          col = [RED, GREEN, '#e2a13f', '#2d5a80'][i];
        m.at(
          e.m[0] * 0.56,
          0,
          e.m[1] * 0.56,
          () => {
            m.box(0, 0, 0, 0.62, 0.3, 0.26, '#8a5a38', MAT.bare);
            m.box(0, 0.3, 0, 0.68, 0.03, 0.32, TRIM, MAT.bare);
            for (let k = 0; k < 9; k++)
              m.gem(
                -0.27 + k * 0.066,
                0.36,
                (r() - 0.5) * 0.18,
                0.04,
                pick(r, ['#ff8a3c', RED, GOLD, '#9cc65a', '#c98a5a']),
                MAT.bare,
              );
            for (const s of [-0.31, 0.31]) m.bar([s, 0, 0.12], [s, 0.95, 0.12], 0.03, WOOD, MAT.bare);
            for (let k = 0; k < 6; k++) {
              const x0 = -0.36 + k * 0.12;
              m.quad(
                [x0, 0.82, -0.26],
                [x0 + 0.12, 0.82, -0.26],
                [x0 + 0.12, 1.02, 0.16],
                [x0, 1.02, 0.16],
                k % 2 ? TRIM : col,
                MAT.bare,
              );
              m.tri(
                [x0, 0.82, -0.26],
                [x0 + 0.12, 0.82, -0.26],
                [x0 + 0.06, 0.74, -0.26],
                k % 2 ? TRIM : col,
                MAT.bare,
              );
            }
            m.snow([-0.34, 0.86, -0.18], [0.34, 0.86, -0.18], [0.34, 1.02, 0.15], [-0.34, 1.02, 0.15], 0.07, { g: 4 });
            m.gem(0, 0.76, 0, 0.05, '#ffd48a', MAT.bulb);
            m.at(0, 0, 0.24, () => person(m, r), { ry: Math.PI });
          },
          { ry: e.ry },
        );
      }
    });
    ctx.light(0, 0, '#ffb45e', 2.6, 1.7);
    ctx.top = 0.05;
  },
  edge(m, ctx) {
    // the odds and ends that gather beside whatever you built
    const { r } = ctx;
    ctx.sides.forEach((s, i) => {
      if (!s.kind) return;
      const e = edge(ctx.poly, i),
        at = (k: number, d: number) => [e.m[0] * d + (e.b[0] - e.a[0]) * k, e.m[1] * d + (e.b[1] - e.a[1]) * k];
      if (['pine', 'fir', 'treehouse', 'snowman'].includes(s.kind)) {
        for (const k of [-0.3, 0.05, 0.32])
          if (r() < 0.75) {
            const p = at(k, 0.72 + r() * 0.12);
            conifer(m, r, p[0], p[1], 0.3 + r() * 0.5);
          }
      } else if (s.home) {
        const p = at(-0.22, 0.7),
          k = r();
        if (k < 0.3) sled(m, p[0], p[1], e.ry + 0.6, r);
        else if (k < 0.55) {
          for (let j = 0; j < 9; j++) {
            const row = j < 4 ? 0 : j < 7 ? 1 : 2,
              x = j < 4 ? j : j < 7 ? j - 3.5 : j - 6;
            m.at(
              p[0],
              0.055 + row * 0.095,
              p[1],
              () =>
                m.at(
                  (x - 1.5) * 0.11,
                  0,
                  0,
                  () => m.cyl(0, -0.17, 0, 0.052, 0.052, 0.34, 7, j % 2 ? '#a9744a' : WOOD),
                  { rx: Math.PI / 2 },
                ),
              { ry: e.ry },
            );
          }
        } else if (k < 0.75) lampPost(m, ctx, p[0], p[1], 1.05);
        else conifer(m, r, p[0], p[1], 0.6 + r() * 0.3, { lights: true });
        const f = [at(-0.42, 0.95), at(0.42, 0.95)];
        if (r() < 0.6) fence(m, mid(at(0.1, 0.6), at(0.1, 0.6)), f[1]);
      } else if (r() < 0.6) {
        const p = at(r() - 0.5, 0.75);
        m.ball(p[0], -0.02, p[1], 0.12 + r() * 0.12, STONE, 0, 0, 7, 0.7);
      }
    });
    ctx.top = 0.05;
  },
  yard(m, ctx) {
    const { r } = ctx;
    for (let i = 0; i < 2; i++)
      m.ball((r() - 0.5) * 1.1, -0.07, (r() - 0.5) * 1.1, 0.25 + r() * 0.2, SNOW, MAT.cap, 0, 12, 0.3);
    ctx.top = 0.05;
  }, // kept clear for whoever is playing there
  empty(m, ctx) {
    const { r } = ctx;
    for (let i = 0; i < 3; i++)
      m.ball((r() - 0.5) * 1.1, -0.05, (r() - 0.5) * 1.1, 0.25 + r() * 0.3, SNOW, MAT.cap, 0, 12, 0.3 + r() * 0.15); // drifts
    const wood = r() < 0.5 ? 1 + Math.floor(r() * 3) : 0;
    for (let i = 0; i < wood; i++) conifer(m, r, (r() - 0.5) * 1.1, (r() - 0.5) * 1.1, 0.35 + r() * 0.5);
    if (r() < 0.3) m.ball((r() - 0.5) * 0.9, -0.03, (r() - 0.5) * 0.9, 0.12 + r() * 0.12, STONE, 0, 0, 7, 0.7);
    ctx.top = 0.05;
  },
};

MODELS.woods = (m, ctx) => {
  const { r } = ctx,
    n = 3 + Math.floor(r() * 4),
    spin = r() * TAU;
  for (let i = 0; i < n; i++) {
    const a = spin + (i / n) * TAU + r() * 0.6,
      d = 0.2 + r() * 0.5;
    conifer(m, r, Math.cos(a) * d, Math.sin(a) * d, 0.55 + r() * r() * 1.1, { tint: 0.25 });
  }
  for (let i = 0; i < 2; i++)
    m.ball((r() - 0.5) * 1.2, -0.05, (r() - 0.5) * 1.2, 0.25 + r() * 0.25, SNOW, MAT.cap, 0, 12, 0.35);
  ctx.top = 0.05;
};

MODELS.ropes = (m, ctx, y) =>
  ctx.sides.forEach((s, i) => {
    // half a rope bridge; the neighbour builds the other half
    if (s.kind !== 'treehouse') return;
    const e = edge(ctx.poly, i),
      l = Math.hypot(...e.m),
      d = e.m.map((v) => v / l),
      at = (t: number, o: number, h: number): V3 => {
        const k = 0.66 + (l - 0.66) * t;
        return [d[0] * k - d[1] * o, y - t * 0.1 + h, d[1] * k + d[0] * o];
      },
      n = Math.max(2, Math.round((l - 0.66) / 0.09));
    for (let k = 0; k <= n; k++) {
      const p = at(k / n, 0, 0.05);
      m.box(p[0], p[1], p[2], 0.34, 0.025, 0.065, '#a9744a', MAT.bare, 0, Math.atan2(d[0], d[1]));
    }
    for (const o of [-0.17, 0.17]) {
      m.bar(at(0, o, 0.3), at(1, o, 0.26), 0.02, '#c9a877', MAT.bare);
      m.bar(at(0, o, 0.05), at(1, o, 0.05), 0.02, '#c9a877', MAT.bare);
      for (const t of [0.3, 0.75]) m.bar(at(t, o, 0.05), at(t, o, 0.28), 0.012, '#c9a877', MAT.bare);
      m.gem(...at(0.6, o, 0.2), 0.03, '#ffe2a0', MAT.bulb, 0.3);
    }
  });
MODELS.icewalls = (m, ctx) =>
  ctx.sides.forEach((s, i) => {
    // a causeway of ice from one part of the palace to the next
    if (s.kind !== 'castle') return;
    const e = edge(ctx.poly, i),
      l = Math.hypot(...e.m),
      d = e.m.map((v) => v / l),
      at = (k: number, o: number, h: number): V3 => [d[0] * k - d[1] * o, h, d[1] * k + d[0] * o],
      ry = Math.atan2(d[0], d[1]);
    m.quad(at(0.3, -0.17, 0.06), at(l, -0.17, 0.06), at(l, 0.17, 0.06), at(0.3, 0.17, 0.06), '#e6f7ff', MAT.ice, 0.7);
    for (const o of [-0.2, 0.2]) {
      m.bar(at(0.42, o, 0.13), at(l, o, 0.13), 0.09, '#c4e8fb', MAT.ice, 0.5);
      for (let k = 0; k < 3; k++) {
        const p = at(0.5 + ((l - 0.5) * (k + 0.5)) / 3, o, 0.17);
        m.box(p[0], p[1], p[2], 0.09, 0.09, 0.09, '#dcf3ff', MAT.ice, 0.4, ry);
      }
    }
  });
function shore(m: Builder, ctx: Ctx, y: number, tint = '#8fc4de', glow = 0) {
  const P = inset(
    ctx.poly,
    ctx.sides.map((s) => (s.water ? -0.005 : 0.13)),
  );
  const pts: number[][] = [];
  P.forEach((p, i) => {
    // round the corners that are not joined to more ice
    const a = P[(i + 3) % 4],
      b = P[(i + 1) % 4];
    if (ctx.sides[i].water || ctx.sides[(i + 3) % 4].water) {
      pts.push(p);
      return;
    }
    for (let k = 0; k <= 5; k++) {
      const t = k / 5,
        u = mid(a, p, 0.68),
        v = mid(b, p, 0.68);
      pts.push(mid(mid(u, p, t), mid(p, v, t), t));
    }
  });
  m.poly(pts, y, tint, MAT.ice, glow);
  P.forEach((_, i) => {
    if (ctx.sides[i].water) return;
    const e = edge(P, i),
      n = 9;
    for (let k = 0; k < n; k++) {
      const t = 0.1 + (0.8 * k) / (n - 1),
        p = mid(e.a, e.b, t);
      m.ball(p[0] + e.n[0] * 0.05, -0.02, p[1] + e.n[1] * 0.05, 0.1 + ctx.r() * 0.05, SNOW, MAT.cap, 0, 7, 0.75);
    }
  });
  return P;
}
function cobbles(m: Builder, ctx: Ctx) {
  const P = inset(ctx.poly, 0.03);
  m.poly(P, 0.012, '#8b8587', MAT.bare);
  const g = 7;
  for (let i = 0; i < g; i++)
    for (let j = 0; j < g; j++) {
      const u = (i + 0.5 + (ctx.r() - 0.5) * 0.3) / g,
        v = (j + 0.5 + (ctx.r() - 0.5) * 0.3) / g,
        p = mid(mid(P[0], P[1], u), mid(P[3], P[2], u), v);
      m.box(
        p[0],
        0,
        p[1],
        0.17,
        0.035 + ctx.r() * 0.012,
        0.17,
        mix('#a39b98', '#77727a', ctx.r()),
        MAT.bare,
        0,
        ctx.r(),
      );
    }
}
function strings(m: Builder, ctx: Ctx) {
  for (const i of [0, 1])
    if (ctx.sides[i].home && ctx.sides[i + 2].home) {
      const a = edge(ctx.poly, i).m,
        b = edge(ctx.poly, i + 2).m;
      garland(m, ctx.r, [a[0] * 1.08, 1.0, a[1] * 1.08], [b[0] * 1.08, 1.0, b[1] * 1.08], 0.2, 0.17);
      ctx.light(0, 0, '#ffb45e', 1.6, 0.6);
      return;
    }
}
function fence(m: Builder, a: number[], b: number[]) {
  const n = Math.max(2, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.16));
  for (let i = 0; i <= n; i++) {
    const p = mid(a, b, i / n);
    m.box(p[0], 0, p[1], 0.04, 0.27, 0.04, TRIM);
  }
  for (const y of [0.1, 0.2]) m.bar(V(a, y), V(b, y), 0.025, TRIM);
}
function sled(m: Builder, x: number, z: number, ry: number, r: Rand) {
  m.at(
    x,
    0,
    z,
    () => {
      for (const s of [-0.1, 0.1]) {
        m.bar([s, 0.03, -0.25], [s, 0.03, 0.2], 0.03, RED, MAT.bare);
        m.bar([s, 0.03, 0.2], [s, 0.16, 0.3], 0.03, RED, MAT.bare);
        m.bar([s, 0.03, 0], [s, 0.12, 0], 0.03, RED, MAT.bare);
      }
      for (let i = 0; i < 3; i++) m.box(-0.08 + i * 0.08, 0.12, -0.02, 0.06, 0.025, 0.46, '#c79a63');
      m.at(0, 0.14, 0, () => present(m, r, 0, -0.08, 0.16));
    },
    { ry },
  );
}
function lampStone(m: Builder, ctx: Ctx) {
  m.box(0, 0, 0, 0.2, 0.1, 0.2, STONE);
  m.box(0, 0.1, 0, 0.09, 0.3, 0.09, STONE, MAT.bare);
  m.box(0, 0.4, 0, 0.18, 0.15, 0.18, '#ffcf80', MAT.bulb, 0);
  m.cyl(0, 0.55, 0, 0.2, 0.02, 0.14, 4, STONE);
}
export function penguin(b: Builder, scarf = RED) {
  b.ball(0, 0.17, 0, 0.125, '#2b303c', MAT.bare, 0, 10, 1.35);
  b.ball(0, 0.155, 0.032, 0.105, '#fdf8ee', MAT.bare, 0, 10, 1.3);
  b.ball(0, 0.36, 0.005, 0.085, '#2b303c', MAT.bare, 0, 9);
  for (const s of [-1, 1]) {
    b.gem(s * 0.035, 0.375, 0.075, 0.013, '#fdf8ee', MAT.bare);
    b.bar([s * 0.11, 0.24, 0], [s * 0.17, 0.1, 0.01], 0.035, '#2b303c', MAT.bare);
    b.box(s * 0.05, 0, 0.05, 0.07, 0.025, 0.1, '#f0932b', MAT.bare);
  }
  b.at(0, 0.35, 0.08, () => b.cyl(0, 0, 0, 0.025, 0.003, 0.07, 5, '#f0932b', MAT.bare), { rx: Math.PI / 2 });
  b.at(0, 0.27, 0, () =>
    b.lathe(
      [
        [0.09, 0],
        [0.1, 0.025],
        [0.075, 0.05],
      ],
      10,
      scarf,
      MAT.bare,
    ),
  );
}
function capybara(b: Builder, fruit: unknown) {
  b.ball(0, 0.07, -0.04, 0.17, '#9a6a45', MAT.bare, 0, 10, 0.8);
  b.ball(0, 0.19, 0.13, 0.095, '#a67650', MAT.bare, 0, 9, 0.95);
  b.box(0, 0.12, 0.2, 0.12, 0.1, 0.1, '#8a5d3c', MAT.bare);
  for (const s of [-1, 1]) {
    b.gem(s * 0.055, 0.285, 0.09, 0.024, '#7a5034', MAT.bare);
    b.gem(s * 0.072, 0.215, 0.2, 0.012, DARK, MAT.bare);
  }
  if (fruit) {
    b.ball(0, 0.315, 0.12, 0.045, '#ff9a2e', MAT.bare, 0, 8);
    b.gem(0, 0.362, 0.12, 0.014, GREEN, MAT.bare);
  }
}
function horse(b: Builder, col: Colour, saddle: Colour) {
  b.ball(0, 0, 0, 0.1, col, MAT.bare, 0, 8, 0.9);
  b.ball(0, 0.0, 0.1, 0.09, col, MAT.bare, 0, 8);
  b.ball(0, 0.01, -0.09, 0.09, col, MAT.bare, 0, 8);
  b.bar([0, 0.04, 0.13], [0, 0.22, 0.2], 0.08, col, MAT.bare);
  b.bar([0, 0.23, 0.17], [0, 0.17, 0.32], 0.07, col, MAT.bare);
  b.box(0, 0.065, 0, 0.19, 0.045, 0.12, saddle, MAT.bare);
  for (const [z, d] of [
    [0.12, 0.08],
    [-0.12, -0.07],
  ])
    for (const s of [-1, 1])
      b.bar([s * 0.05, -0.04, z], [s * 0.05, -0.24, z + d * s * 0.6 + d * 0.4], 0.034, col, MAT.bare);
  b.bar([0, 0.05, -0.16], [0, -0.1, -0.26], 0.04, saddle, MAT.bare);
  b.bar([0, 0.26, 0.14], [0, 0.08, 0.08], 0.035, saddle, MAT.bare);
}
export function deer(b: Builder, r: Rand, { glow = false } = {}) {
  const c = mix('#8a5a38', '#a9744a', r()),
    k = '#f1dcb8';
  b.ball(0, 0.42, 0, 0.15, c, MAT.bare, 0, 9, 0.9);
  b.ball(0, 0.43, 0.14, 0.135, c, MAT.bare, 0, 9);
  b.ball(0, 0.44, -0.14, 0.14, c, MAT.bare, 0, 9);
  b.gem(0, 0.5, -0.28, 0.05, k, MAT.bare);
  for (const z of [0.17, -0.18])
    for (const s of [-1, 1]) b.bar([s * 0.07, 0.38, z], [s * 0.07, 0, z + 0.02], 0.045, c, MAT.bare);
  b.bar([0, 0.48, 0.2], [0, 0.74, 0.3], 0.1, c, MAT.bare);
  b.ball(0, 0.79, 0.36, 0.085, c, MAT.bare, 0, 8);
  b.bar([0, 0.78, 0.38], [0, 0.73, 0.52], 0.075, c, MAT.bare);
  b.gem(0, 0.75, 0.55, 0.035, glow ? '#ff3a28' : DARK, glow ? MAT.bulb : MAT.bare);
  b.at(
    0,
    0.56,
    0.24,
    () =>
      b.lathe(
        [
          [0.09, 0],
          [0.09, 0.05],
        ],
        8,
        RED,
        MAT.bare,
      ),
    { rx: 0.35 },
  );
  for (const s of [-1, 1]) {
    b.gem(s * 0.075, 0.82, 0.41, 0.015, DARK, MAT.bare);
    b.gem(s * 0.11, 0.84, 0.31, 0.035, c, MAT.bare);
    const a: V3 = [s * 0.04, 0.86, 0.33],
      e: V3 = [s * 0.17, 1.05, 0.28],
      f: V3 = [s * 0.2, 1.22, 0.36];
    b.bar(a, e, 0.026, k, MAT.bare);
    b.bar(e, f, 0.024, k, MAT.bare);
    b.bar(e, [s * 0.28, 1.12, 0.22], 0.02, k, MAT.bare);
    b.bar([s * 0.1, 0.95, 0.3], [s * 0.1, 1.06, 0.4], 0.02, k, MAT.bare);
  }
}

// ---------- the railway and the sleigh ----------
export const RAIL = 8.05;
export function rails(m: Builder) {
  for (let i = 0; i < 110; i++) {
    const a = (i / 110) * TAU;
    m.box(Math.cos(a) * RAIL, 0.0, Math.sin(a) * RAIL, 0.62, 0.05, 0.14, '#6b4a36', 0, 0, -a);
  }
  for (const d of [-0.18, 0.18])
    for (let i = 0; i < 120; i++) {
      const p = (k: number): V3 => {
        const a = (k / 120) * TAU;
        return [Math.cos(a) * (RAIL + d), 0.08, Math.sin(a) * (RAIL + d)];
      };
      m.bar(p(i), p(i + 1), 0.045, '#8f959d', MAT.metal);
    }
}
export function wagon(b: Builder, r: Rand, i: number) {
  const wheels = (n: number, L: number) => {
    for (let k = 0; k < n; k++)
      for (const s of [-1, 1])
        b.at(
          s * 0.2,
          0.17,
          (k / (n - 1) - 0.5) * L,
          () => b.cyl(0, 0, 0, 0.09, 0.09, 0.05, 10, i ? DARK : GOLD, MAT.metal),
          { rz: (-s * Math.PI) / 2 },
        );
  };
  if (i === 0) {
    b.box(0, 0.18, 0, 0.42, 0.08, 1.1, DARK, MAT.bare);
    wheels(4, 0.8);
    b.at(0, 0.44, -0.12, () => b.cyl(0, 0, 0, 0.19, 0.19, 0.66, 14, RED, MAT.metal), { rx: Math.PI / 2 });
    for (const z of [0, 0.25, 0.46])
      b.at(
        0,
        0.44,
        z,
        () =>
          b.lathe(
            [
              [0.198, 0],
              [0.198, 0.03],
            ],
            14,
            GOLD,
            MAT.metal,
          ),
        { rx: Math.PI / 2 },
      );
    b.at(0, 0.6, 0.38, () =>
      b.lathe(
        [
          [0.05, 0],
          [0.06, 0.16],
          [0.11, 0.27],
          [0, 0.27],
        ],
        10,
        DARK,
        MAT.metal,
      ),
    );
    b.ball(0, 0.63, 0.12, 0.07, GOLD, MAT.metal, 0, 8);
    b.box(0, 0.26, -0.34, 0.42, 0.46, 0.38, '#a02f27', MAT.bare);
    b.box(0, 0.72, -0.34, 0.52, 0.05, 0.5, '#46505c');
    for (const s of [-1, 1])
      b.at(s * 0.215, 0.55, -0.34, () => windowAt(b, r, 0.2, 0.18, { glow: 0, cross: false }), {
        ry: (s * Math.PI) / 2,
      });
    b.gem(0, 0.46, 0.58, 0.075, '#fff0b8', MAT.bulb);
    b.at(0, 0.12, 0.56, () => {
      for (let k = -2; k <= 2; k++) b.bar([k * 0.08, 0, 0.1], [k * 0.03, 0.14, 0], 0.03, GOLD, MAT.metal);
    });
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU;
      b.gem(Math.cos(a) * 0.12, 0.44 + Math.sin(a) * 0.12, 0.56, 0.045, k % 3 ? GREEN : RED, MAT.bare);
    }
  } else if (i === 3) {
    b.box(0, 0.18, 0, 0.42, 0.06, 0.8, DARK, MAT.bare);
    wheels(2, 0.5);
    b.box(0, 0.24, 0, 0.44, 0.13, 0.82, GREEN, MAT.bare);
    b.at(0, 0.33, 0, () => {
      for (let k = 0; k < 9; k++) present(b, r, (r() - 0.5) * 0.24, (r() - 0.5) * 0.58, 0.15 + r() * 0.07);
      b.at(0, 0.1, 0, () => present(b, r, 0, 0.05, 0.18));
    });
  } else {
    const c = i === 1 ? '#2f6b4f' : '#e2a13f';
    b.box(0, 0.18, 0, 0.42, 0.06, 0.86, DARK, MAT.bare);
    wheels(2, 0.55);
    b.box(0, 0.24, 0, 0.42, 0.44, 0.84, c, MAT.bare);
    b.box(0, 0.68, 0, 0.5, 0.05, 0.92, TRIM);
    b.snow([-0.25, 0.73, -0.46], [0.25, 0.73, -0.46], [0.25, 0.73, 0.46], [-0.25, 0.73, 0.46], 0.08, { g: 4 });
    for (const s of [-1, 1])
      for (const z of [-0.26, 0, 0.26])
        b.at(s * 0.212, 0.5, z, () => windowAt(b, r, 0.16, 0.18, { glow: 0, cross: false }), { ry: (s * Math.PI) / 2 });
  }
}
export function sleigh(b: Builder, r: Rand) {
  for (const s of [-1, 1]) {
    b.bar([s * 0.2, 0.0, -0.45], [s * 0.2, 0.0, 0.4], 0.04, GOLD, MAT.metal);
    b.bar([s * 0.2, 0, 0.4], [s * 0.2, 0.25, 0.58], 0.04, GOLD, MAT.metal);
    for (const z of [-0.25, 0.2]) b.bar([s * 0.2, 0, z], [s * 0.18, 0.18, z], 0.03, GOLD, MAT.metal);
    b.quad(
      [s * 0.24, 0.16, -0.45],
      [s * 0.24, 0.16, 0.42],
      [s * 0.26, 0.42, 0.5],
      [s * 0.26, 0.66, -0.5],
      RED,
      MAT.bare,
    );
  }
  b.quad([-0.26, 0.66, -0.5], [0.26, 0.66, -0.5], [0.24, 0.16, -0.45], [-0.24, 0.16, -0.45], RED, MAT.bare);
  b.quad([-0.26, 0.42, 0.5], [0.26, 0.42, 0.5], [0.24, 0.16, 0.42], [-0.24, 0.16, 0.42], RED, MAT.bare);
  b.box(0, 0.14, 0, 0.48, 0.04, 0.88, WOOD, MAT.bare);
  b.ball(0, 0.5, -0.32, 0.26, '#8a5a38', MAT.bare, 0, 9);
  for (let i = 0; i < 4; i++) b.at(0, 0.62, -0.32, () => present(b, r, (r() - 0.5) * 0.3, (r() - 0.5) * 0.2, 0.15));
  b.at(0, 0.2, 0.12, () => {
    b.ball(0, 0.25, 0, 0.19, RED, MAT.bare, 0, 10, 1.1);
    b.at(0, 0.2, 0, () =>
      b.lathe(
        [
          [0.195, 0],
          [0.195, 0.05],
        ],
        10,
        DARK,
        MAT.bare,
      ),
    );
    b.ball(0, 0.53, 0.01, 0.1, SKIN[0], MAT.bare, 0, 9);
    b.ball(0, 0.46, 0.06, 0.1, SNOW, MAT.bare, 0, 9);
    b.at(0, 0.58, 0, () => {
      b.lathe(
        [
          [0.115, 0],
          [0.115, 0.05],
        ],
        10,
        SNOW,
        MAT.bare,
      );
      b.lathe(
        [
          [0.1, 0.04],
          [0.06, 0.16],
          [0, 0.26],
        ],
        10,
        RED,
        MAT.bare,
      );
      b.ball(0.0, 0.27, 0, 0.04, SNOW, MAT.bare, 0, 6);
    });
    for (const s of [-1, 1]) b.bar([s * 0.15, 0.35, 0], [s * 0.1, 0.3, 0.24], 0.08, RED, MAT.bare);
  });
}

export {
  horse,
  floor,
  gates,
  spun,
  facing,
  snowfolk,
  LIGHTS,
  edge,
  V,
  mid,
  pick,
  windowAt,
  doorAt,
  eaveBulbs,
  gable,
  hip,
  chimney,
  lampPost,
  lampStone,
  bench,
  present,
  shore,
  fence,
  TAU,
  TRIM,
  WOOD,
  DARK,
  GOLD,
  RED,
  GREEN,
  SNOW,
  STONE,
  WALLS,
  ROOFS,
  BULBS,
};
