// What every edition draws with: what a model is told about its plot, a few colours, and the pieces more than one of them uses.
// Each edition adds what it builds to MODELS. Every model draws around its own origin, standing on y = 0.
import { line } from './land.ts';
import { MAT, mix, trs, mul } from './mesh.ts';
import type { V2, Rand } from './grid.ts';
import type { Mat4x3, V3, Colour, Builder } from './mesh.ts';

// What lies across one side of a plot: what is built there, and whether it is a home, a street, or water that joins ours. `wall`: how high the house next door is.
export interface Side {
  kind: string | null;
  home: boolean;
  wall: number;
  water: boolean;
  road: boolean;
  // only in a village: what is next door ('' is open ground and '~' the river), on what, whether this plot draws what they share, and which of several it is
  beside?: string | null;
  ground?: string;
  mine?: boolean;
  turn?: number;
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
  v: number; // how many of the same were built before this one
  sides: Side[];
  poly: V2[];
  front: number;
  first: boolean;
  spring: boolean;
  back: boolean;
  down: number;
  aim: { ry: number };
  place: V3; // where the plot is in the world, and how high, by the same measure as the model
  ground: (x: number, z: number) => number;
  patch: (x: number, z: number) => number; // how far inside a patch of rice on the hill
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
export const TAU = Math.PI * 2;
export const TRIM = '#fff0da',
  WOOD = '#6b432c',
  DARK = '#33261f',
  GOLD = '#e9b44c',
  RED = '#c23a2e',
  GREEN = '#2f6b4f',
  SNOW = '#f7fbff',
  STONE = '#9a9690';
export const pick = <T>(r: Rand, list: T[]) => list[Math.floor(r() * list.length)];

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
export const edge = (poly: number[][], i: number) => {
  const a = poly[i],
    b = poly[(i + 1) % 4],
    len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m: V2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    l = Math.hypot(...m) || 1;
  let n: V2 = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
  if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]];
  return { a, b, m, n, len, ry: Math.atan2(n[0], n[1]), l };
};
export const V = (p: number[], y: number): V3 => [p[0], y, p[1]];
export const mid = (a: number[], b: number[], t = 0.5): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export interface WindowOptions {
  glow?: number;
  tint?: string;
  arch?: boolean;
  cross?: boolean;
  shut?: string | null;
  box?: string | null;
}
export function windowAt(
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
export function bench(m: Builder, x: number, z: number, ry: number) {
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
export const facing = (ctx: Ctx) => edge(ctx.poly, ctx.front).ry;

// Turn (and size) everything a model does, its lights, smoke and moving parts included.
export function spun(m: Builder, ctx: Ctx, a: number, fn: (b: Builder) => void, k = 1) {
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

// ---------- what a tap makes ----------
// By the name of what is there: each edition puts its own in, from its index.ts.
export const MODELS: Record<string, Model> = {};

// ---------- beside a track ----------

// A place on a track or a stream: where it is, which way it runs there, and the way round to face along it.
export interface Spot {
  x: number;
  z: number;
  d: V2;
  ry: number;
  t: number;
  pts: V2[];
}

export const along = (pts: V2[], t: number): Spot => {
  const L = line(pts),
    p = L.at(L.L * t),
    d = L.dir(Math.min(L.L - 0.05, Math.max(0.05, L.L * t)), 0.05);
  return { x: p[0], z: p[1], d, ry: Math.atan2(d[0], d[1]), t, pts };
};

// Room beside a track or a stream: the roomier side, facing it.
// How far a spot is from every line through the plot but the first.
export const spare = (ctx: Ctx, x: number, z: number, skip = 0) =>
  Math.min(9, ...ctx.track.filter((_, k) => k !== skip).flatMap((t) => t.map((p) => Math.hypot(p[0] - x, p[1] - z))));

// Beside the track where lines meet: across from the line that joins, or in a corner of a crossing.
export function siding(ctx: Ctx, off: number) {
  if (ctx.track.length < 2) return { ...aside(ctx, ctx.track[0], off), k: 1 };
  if (ctx.track.length > 2) {
    const c = along(ctx.track[0], 0.5),
      [a, b] = [1, -1].map((s) => ({ x: c.x + c.d[1] * off * s, z: c.z - c.d[0] * off * s })),
      q = spare(ctx, a.x, a.z) > spare(ctx, b.x, b.z) ? a : b;
    return { ...q, ry: Math.atan2(c.x - q.x, c.z - q.z), c, k: 0.9 };
  }
  let best = null as { x: number; z: number; v: number } | null;
  const [A] = ctx.track;
  for (const p of ctx.poly)
    for (const f of [0.5, 0.56, 0.62]) {
      const x = p[0] * f,
        z = p[1] * f,
        da = spare(ctx, x, z, 1),
        db = spare(ctx, x, z, 0),
        rim = Math.min(
          ...[0, 1, 2, 3].map((i) => {
            const e = edge(ctx.poly, i);
            return e.n[0] * (e.m[0] - x) + e.n[1] * (e.m[1] - z);
          }),
        ),
        v = Math.min(da, db, rim + 0.3);
      if (!best || v > best.v) best = { x, z, v };
    }
  const near = A.reduce((m, p) =>
    Math.hypot(p[0] - best!.x, p[1] - best!.z) < Math.hypot(m[0] - best!.x, m[1] - best!.z) ? p : m,
  );
  return {
    x: best!.x,
    z: best!.z,
    ry: Math.atan2(near[0] - best!.x, near[1] - best!.z),
    c: { x: near[0], z: near[1] },
    k: 0.55,
  };
}

export function aside(ctx: Ctx, pts: V2[], off: number, t = 0.5) {
  const c = along(pts, t),
    room = (x: number, z: number) =>
      Math.min(
        ...[0, 1, 2, 3].map((i) => {
          const e = edge(ctx.poly, i);
          return e.n[0] * (e.m[0] - x) + e.n[1] * (e.m[1] - z);
        }),
      );
  const [a, b] = [1, -1].map((s) => ({ x: c.x + c.d[1] * off * s, z: c.z - c.d[0] * off * s, s })),
    best = room(a.x, a.z) > room(b.x, b.z) ? a : b;
  return { x: best.x, z: best.z, ry: Math.atan2(c.x - best.x, c.z - best.z), c };
}
