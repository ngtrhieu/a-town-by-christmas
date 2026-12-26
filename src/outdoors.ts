// What grows on the mountain, on the river and beside the track; and the track itself.
import { MAT, mix, trs } from './mesh.ts';
import {
  MODELS,
  conifer,
  person,
  garland,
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
} from './models.ts';
import { line, sideMid, sideIn, WATERLINE } from './land.ts';
import { portalAt, rise, isUp } from './rail.ts';
import { rng } from './grid.ts';
import { HOMES } from './town.ts';
import type { Rand, V2 } from './grid.ts';
import type { Builder, Colour, V3 } from './mesh.ts';
import type { Ctx } from './models.ts';
import type { Town } from './town.ts';

// A place on a track or a stream: where it is, which way it runs there, and the way round to face along it.
interface Spot {
  x: number;
  z: number;
  d: V2;
  ry: number;
  t: number;
  pts: V2[];
}
// Who lives next door to a plot of track, for the arches to dress up for.
interface Neighbours {
  home?: number;
  tree?: number;
  ice?: number;
  light?: number;
}
interface Arches {
  solid?: boolean;
  ends?: number[];
  by?: Neighbours;
  thin?: boolean;
  gold?: boolean;
  others?: V2[][];
}

const ROCK = '#6f6a72';
const along = (pts: V2[], t: number): Spot => {
  const L = line(pts),
    p = L.at(L.L * t),
    d = L.dir(Math.min(L.L - 0.05, Math.max(0.05, L.L * t)), 0.05);
  return { x: p[0], z: p[1], d, ry: Math.atan2(d[0], d[1]), t, pts };
};
// Room beside a track or a stream: the roomier side, facing it.
// How far a spot is from every line through the plot but the first.
const spare = (ctx: Ctx, x: number, z: number, skip = 0) =>
  Math.min(9, ...ctx.track.filter((_, k) => k !== skip).flatMap((t) => t.map((p) => Math.hypot(p[0] - x, p[1] - z))));
// Beside the track where lines meet: across from the line that joins, or in a corner of a crossing.
function siding(ctx: Ctx, off: number) {
  if (ctx.track.length < 2) return { ...aside(ctx, ctx.track[0], off), k: 1 };
  if (ctx.track.length > 2) {
    const c = along(ctx.track[0], 0.5),
      [a, b] = [1, -1].map((s) => ({ x: c.x + c.d[1] * off * s, z: c.z - c.d[0] * off * s })),
      q = spare(ctx, a.x, a.z) > spare(ctx, b.x, b.z) ? a : b;
    return { ...q, ry: Math.atan2(c.x - q.x, c.z - q.z), c, k: 0.9 };
  }
  let best = null as { x: number; z: number; v: number } | null;
  const [A, B] = ctx.track;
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
// Where arches can stand over the track with neither foot on another line.
function spans(ctx: Ctx, ts: number[], foot: number) {
  if (ctx.track.length < 2) return ts.map((t: number) => along(ctx.track[0], t));
  const out: Spot[] = [];
  ctx.track.forEach((pts: V2[], k: number) => {
    for (const t of ts) {
      const c = along(pts, t),
        ok = [-1, 1].every((s) => spare(ctx, c.x + c.d[1] * foot * s, c.z - c.d[0] * foot * s, k) > 0.34);
      if (ok && out.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > 0.24)) out.push(c);
    }
  });
  return out;
}
function aside(ctx: Ctx, pts: V2[], off: number, t = 0.5) {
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
function rock(m: Builder, r: Rand, x: number, z: number, R: number, h: number, y = 0) {
  const n = 7,
    spin = r() * TAU,
    ring = (k: number, H: number) =>
      [...Array(n)].map((_, i): V3 => {
        const a = spin + (i / n) * TAU,
          q = R * k * (0.78 + r() * 0.4);
        return [x + Math.cos(a) * q, y + H * (0.9 + r() * 0.2), z + Math.sin(a) * q];
      });
  const a = ring(1, -0.12),
    b = ring(0.62, h * 0.48),
    c = ring(0.3, h * 0.8),
    tip: V3 = [x + (r() - 0.5) * R * 0.2, y + h, z + (r() - 0.5) * R * 0.2];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      col = mix(ROCK, '#8d8790', r());
    m.quad(a[i], a[j], b[j], b[i], col);
    m.quad(b[i], b[j], c[j], c[i], r() < 0.55 ? SNOW : col, r() < 0.55 ? MAT.cap : 0, 0.02);
    m.tri(c[i], c[j], tip, SNOW, MAT.cap, 0.03);
  }
}
function box(
  m: Builder,
  r: Rand,
  w: number,
  d: number,
  y: number,
  h: number,
  wall: Colour,
  { win = 1, glow }: { win?: number; glow?: number } = {},
) {
  // four plain walls with windows
  const P = [
    [-w / 2, d / 2],
    [w / 2, d / 2],
    [w / 2, -d / 2],
    [-w / 2, -d / 2],
  ];
  P.forEach((a, i) => {
    const b = P[(i + 1) % 4],
      len = i % 2 ? d : w,
      n = Math.max(1, Math.round(len / 0.36));
    m.quad(V(a, y), V(b, y), V(b, y + h), V(a, y + h), wall, MAT.bare);
    if (win)
      for (let k = 0; k < n; k++) {
        const p = mid(a, b, (k + 0.5) / n);
        m.at(p[0], y + h * 0.55, p[1], () => windowAt(m, r, 0.15, Math.min(0.26, h * 0.42), { glow, cross: false }), {
          ry: [0, Math.PI / 2, Math.PI, -Math.PI / 2][i],
        });
      }
  });
  return P;
}
function flag(m: Builder, x: number, y: number, z: number, h: number, col: Colour) {
  m.bar([x, y, z], [x, y + h, z], 0.022, TRIM, MAT.bare);
  m.tri([x, y + h, z], [x, y + h - 0.15, z], [x + 0.26, y + h - 0.075, z], col, MAT.bare);
}
function skis(m: Builder, x: number, z: number, ry: number, col: Colour) {
  m.at(
    x,
    0,
    z,
    () => {
      for (const s of [-0.05, 0.05]) m.bar([s, 0, 0], [s * 0.6, 0.62, -0.12], 0.035, col, MAT.bare);
    },
    { ry },
  );
}

function chalet(m: Builder, ctx: Ctx, w: number, d: number, floors: number, wall: string) {
  const { r } = ctx,
    g = 0.42,
    f = 0.5,
    H = g + floors * f;
  box(m, r, w, d, -0.2, g + 0.2, STONE, { win: 0 });
  m.at(w * 0.18, 0, d / 2, () => doorAt(m, r, GREEN));
  m.at(-w * 0.24, 0.25, d / 2, () => windowAt(m, r, 0.22, 0.2, { glow: 0 }));
  for (let k = 0; k < floors; k++) {
    const y = g + k * f;
    box(m, r, w * (1 + 0.03 * k), d * (1 + 0.03 * k), y, f, k % 2 ? mix(wall, '#33261f', 0.18) : wall);
    m.box(0, y - 0.03, d / 2 + 0.13, w * 1.08, 0.04, 0.26, WOOD);
    for (let i = 0; i <= 8; i++) m.box((i / 8 - 0.5) * w * 1.06, y, d / 2 + 0.25, 0.025, 0.15, 0.025, TRIM, MAT.bare);
    m.box(0, y + 0.15, d / 2 + 0.25, w * 1.08, 0.025, 0.035, TRIM);
  }
  const q = 1 + 0.03 * floors,
    P = [
      [(-w * q) / 2, (d * q) / 2],
      [(w * q) / 2, (d * q) / 2],
      [(w * q) / 2, (-d * q) / 2],
      [(-w * q) / 2, (-d * q) / 2],
    ];
  const e = gable(m, r, P, H, { col: ROOFS[0], wall, pitch: 0.36, over: 0.24, snow: 0.24 });
  eaveBulbs(m, r, e.E[0], e.E[1], H - 0.04, 0.17);
  return { H, top: e.top };
}

const OUT = {
  // ---------- the mountain ----------
  crag(m: Builder, ctx: Ctx) {
    // rock at the summit and round the back; open snow down the front, and nothing at all on a ski run
    const { r } = ctx,
      on = (x: number, z: number, fn: (y: number) => void, room: number) =>
        ctx.free(x, z, room) && fn(ctx.ground(x, z));
    ctx.top = 0.2;
    if (ctx.first) {
      rock(m, r, 0, 0, 1.12, 1.95, -0.8);
      rock(m, r, 0.52, 0.28, 0.5, 1.0, ctx.ground(0.52, 0.28) - 0.25);
      rock(m, r, -0.48, -0.25, 0.55, 1.2, ctx.ground(-0.48, -0.25) - 0.25);
      ctx.top = 1.2;
      return;
    }
    if (ctx.spring) return;
    const spin = r() * TAU,
      n = ctx.back ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const a = spin + (i / n) * TAU,
        d = 0.45 + r() * 0.3,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        big = r(),
        tint = r();
      if (i < (ctx.back ? 2 : 1))
        on(
          x,
          z,
          (y: number) =>
            rock(m, r, x, z, (ctx.back ? 0.36 : 0.2) + big * 0.14, (ctx.back ? 0.6 : 0.25) + big * 0.35, y - 0.05),
          0.75,
        );
      else on(x, z, (y: number) => conifer(m, r, x, z, 0.55 + tint * 0.7, { tint: 0.3, y: y - 0.04 }), 0.6);
    }
  },
  lodge(m: Builder, ctx: Ctx) {
    const { r, n, q } = ctx;
    let k;
    m.at(
      0,
      0,
      0,
      () => {
        k = chalet(m, ctx, 1.1, 0.85, n, pick(r, ['#9a5a34', '#a8683c', '#8a4f30']));
        const lean = pick(q, [-0.4, -0.52, 0.02]),
          hues = [RED, '#5f8bb0', '#e2a13f', '#2f7f7b', '#8a4d7a'],
          from = Math.floor(q() * 5);
        for (let i = 0; i < 2 + Math.floor(q() * 3); i++) skis(m, lean + i * 0.15, 0.72, 0, hues[(from + i) % 5]);
        m.at(0.62, 0, 0.6, () => person(m, r), { ry: 0.5 });
        if (q() < 0.5) {
          m.at(-0.66, 0, 0.5, () => {
            m.bar([0, 0, 0], [0, 0.55, 0], 0.03, WOOD, MAT.bare);
            for (const [y, c, s] of [
              [0.42, '#5f8bb0', 1],
              [0.3, RED, -1],
            ] as [number, string, number][]) {
              m.box(s * 0.06, y, 0.02, 0.22, 0.08, 0.02, c, MAT.bare);
              m.tri([s * 0.17, y, 0.03], [s * 0.17, y + 0.08, 0.03], [s * 0.23, y + 0.04, 0.03], c, MAT.bare);
            }
          });
        } else flag(m, 0.5, k.top - 0.25, 0.3, 0.4, pick(q, hues));
        conifer(m, r, -0.72, -0.35, 1.1);
        conifer(m, r, 0.76, -0.2, 0.9);
      },
      { ry: ctx.down },
    );
    const s = Math.sin(ctx.down),
      c = Math.cos(ctx.down);
    chimney(m, ctx, 0.3 * c, k!.H + 0.12, -0.3 * s, 0.5);
    ctx.light(s * 0.6, c * 0.6, '#ffac55', 2, 1.1);
    ctx.top = k!.top;
  },
  hotel(m: Builder, ctx: Ctx) {
    const { r, q } = ctx,
      [wall, cone] = pick(q, [
        ['#efe0c0', '#3f8274'],
        ['#e8c9b8', '#7b3a33'],
        ['#dfe3dc', '#3f63a8'],
      ]);
    let k;
    m.at(
      0,
      0,
      -0.05,
      () => {
        k = chalet(m, ctx, 1.25, 0.82, 4, wall);
        for (const s of [-1, 1])
          m.at(s * 0.74, 0, 0.12, () => {
            m.cyl(0, -0.2, 0, 0.27, 0.25, 2.95, 12, wall, MAT.bare);
            for (let i = 0; i < 5; i++)
              for (const a of [0, s * 1.2])
                m.at(
                  Math.sin(a) * 0.255,
                  0.4 + i * 0.5,
                  Math.cos(a) * 0.255,
                  () => windowAt(m, r, 0.12, 0.24, { cross: false }),
                  { ry: a },
                );
            m.cyl(0, 2.75, 0, 0.36, 0, 0.85, 12, cone, MAT.metal);
            flag(m, 0, 3.5, 0, 0.4, s > 0 ? RED : GOLD);
          });
        garland(m, r, [-0.74, 2.6, 0.42], [0.74, 2.6, 0.42], 0.35, 0.13);
        for (const x of [-0.35, 0.35]) lampStoneAt(m, ctx, x, 0.78);
      },
      { ry: ctx.down },
    );
    const s = Math.sin(ctx.down),
      c = Math.cos(ctx.down);
    ctx.light(s * 0.7, c * 0.7, '#ffb45e', 2.6, 1.7);
    ctx.light(0, 0, '#ffb45e', 2.2, 0.8);
    ctx.smoke(0.2, k!.top, 0, 'smoke');
    ctx.top = 3.7;
  },
  observatory(m: Builder, ctx: Ctx) {
    const { r, q } = ctx,
      dome = pick(q, ['#8fb7ad', '#d9a25f', '#7f93c4']);
    m.cyl(0, -0.2, 0, 0.8, 0.78, 0.3, 20, STONE);
    m.cyl(0, 0.1, 0, 0.56, 0.54, 0.95, 20, '#efe6d6', MAT.bare);
    m.cyl(0, 1.0, 0, 0.62, 0.62, 0.09, 20, GOLD, MAT.metal);
    m.at(
      0,
      0.1,
      0,
      () => {
        m.at(0, 0, 0.54, () => doorAt(m, r, '#2d5a80'));
        for (const a of [1.1, 2.1, 3.1, 4.1, 5.1])
          m.at(
            Math.sin(a) * 0.55,
            0.5,
            Math.cos(a) * 0.55,
            () => windowAt(m, r, 0.15, 0.3, { arch: true, cross: false, glow: 0 }),
            { ry: a },
          );
      },
      { ry: ctx.down },
    );
    ctx.part(
      (b: Builder) => {
        // a dome with a slot in it, and the telescope looking out
        const k = 0.3,
          R = 0.58,
          arc = [...Array(8)].map((_, i) => {
            const a = ((i / 7) * Math.PI) / 2;
            return [Math.cos(a) * R, Math.sin(a) * R];
          });
        b.lathe(arc, 26, dome, MAT.metal, 0, { from: Math.PI / 2 + k, to: Math.PI / 2 + TAU - k });
        b.ball(0, 0, 0, R * 0.93, '#ffc46b', MAT.window, 0.1, 16);
        b.at(
          0,
          0.18,
          0,
          () => {
            b.cyl(0, 0, 0, 0.13, 0.13, 0.72, 12, '#f3ead9', MAT.metal);
            b.cyl(0, 0.72, 0, 0.16, 0.16, 0.12, 12, GOLD, MAT.metal);
            b.cyl(0, 0.845, 0, 0.12, 0.12, 0.01, 12, '#9be1ff', MAT.bulb);
          },
          { rx: 0.85 },
        );
      },
      (t: number) => trs(0, 1.08, 0, ctx.down + Math.sin(t * 0.13) * 1.6),
    );
    conifer(m, r, -0.75, 0.3, 0.8);
    ctx.light(0, 0, '#ffd08a', 2.4, 1);
    ctx.top = 1.9;
  },
  alpine(m: Builder, ctx: Ctx) {
    const { r, n } = ctx,
      k = 3 + n * 2,
      spin = r() * TAU;
    for (let i = 0; i < k; i++) {
      const a = spin + (i / k) * TAU,
        d = i ? 0.35 + r() * 0.4 : 0.05;
      conifer(m, r, Math.cos(a) * d, Math.sin(a) * d, (i ? 1.0 : 1.7) + r() * 0.5 + n * 0.3, {
        tint: 0.4,
        y: ctx.ground(Math.cos(a) * d, Math.sin(a) * d) - 0.03,
      });
    }
    rock(m, r, 0.6, -0.5, 0.25, 0.4, ctx.ground(0.6, -0.5));
    ctx.top = 2 + n * 0.3;
  },
  yeti(m: Builder, ctx: Ctx) {
    const { r, q } = ctx,
      scarf = pick(q, [GREEN, RED, '#e2a13f', '#5f6fb0']),
      fur = '#e4f0fa',
      skin = '#7fa3c4',
      tuft = (b: Builder, x: number, y: number, z: number, R: number, n: number) => {
        for (let i = 0; i < n; i++) {
          const u = r() * 2 - 1,
            a = r() * TAU,
            q = Math.sqrt(1 - u * u),
            d = [q * Math.cos(a), u, q * Math.sin(a)];
          b.tri(
            [x + d[0] * R * 0.96 + 0.06, y + d[1] * R * 0.96, z + d[2] * R * 0.96],
            [x + d[0] * R * 0.96 - 0.06, y + d[1] * R * 0.96, z + d[2] * R * 0.96],
            [x + d[0] * R * 1.16, y + d[1] * R * 1.1 - 0.13, z + d[2] * R * 1.16],
            fur,
            MAT.bare,
          );
        }
      };
    ctx.part(
      (b: Builder) => {
        b.ball(0, 0.75, 0, 0.5, fur, MAT.bare, 0, 14, 1.15);
        tuft(b, 0, 0.75, 0, 0.53, 70);
        b.ball(0, 1.42, 0.03, 0.33, fur, MAT.bare, 0, 12);
        tuft(b, 0, 1.44, 0, 0.33, 40);
        b.ball(0, 1.4, 0.2, 0.21, skin, MAT.bare, 0, 10, 0.95);
        for (const s of [-1, 1]) {
          b.ball(s * 0.08, 1.46, 0.385, 0.04, TRIM, MAT.bare, 0, 7);
          b.gem(s * 0.08, 1.46, 0.425, 0.02, DARK, MAT.bare);
          b.ball(s * 0.2, 0.1, 0.1, 0.19, fur, MAT.bare, 0, 9, 0.7);
          b.box(s * 0.2, 0, 0.27, 0.2, 0.07, 0.14, skin, MAT.bare);
          b.gem(s * 0.04, 1.31, 0.4, 0.02, TRIM, MAT.bare);
        }
        b.at(0, 1.13, 0, () =>
          b.lathe(
            [
              [0.36, 0],
              [0.4, 0.06],
              [0.31, 0.14],
            ],
            16,
            scarf,
            MAT.bare,
          ),
        );
        b.box(0.2, 0.72, 0.46, 0.14, 0.42, 0.05, scarf, MAT.bare);
        b.bar([-0.42, 0.98, 0.05], [-0.62, 0.55, 0.25], 0.2, fur, MAT.bare);
        b.ball(-0.62, 0.5, 0.27, 0.12, skin, MAT.bare, 0, 8);
        b.cyl(-0.62, 0.52, 0.4, 0.07, 0.07, 0.13, 9, RED, MAT.bare);
      },
      (t: number) => trs(0, 0, 0, ctx.down + Math.sin(t * 0.4) * 0.3, 0, Math.sin(t * 1.6) * 0.04),
    );
    ctx.part(
      (b: Builder) => {
        b.bar([0, 0, 0], [0.3, 0.45, 0.05], 0.2, fur, MAT.bare);
        b.ball(0.32, 0.52, 0.06, 0.13, skin, MAT.bare, 0, 8);
      },
      (t: number) => ({
        in: trs(0, 0, 0, ctx.down + Math.sin(t * 0.4) * 0.3),
        m: trs(0.4, 1.02, 0, 0, 0, Math.sin(t * 5) * 0.28 * (Math.sin(t * 0.6) > 0 ? 1 : 0.15)),
      }),
    );
    for (let i = 0; i < 6; i++)
      m.ball(
        Math.sin(ctx.down) * (0.3 + i * 0.12) + (i % 2 ? 0.1 : -0.1),
        0.0,
        Math.cos(ctx.down) * (0.3 + i * 0.12),
        0.07,
        '#a9c4de',
        MAT.bare,
        0,
        7,
        0.2,
      );
    rock(m, r, -0.7, -0.4, 0.4, 0.8);
    conifer(m, r, 0.72, -0.45, 1.1);
    ctx.top = 1.8;
  },
  toboggan(m: Builder, ctx: Ctx) {
    const { r } = ctx;
    m.at(
      0,
      0,
      0,
      () => {
        for (const s of [-1, 1]) {
          m.cyl(s * 0.42, 0, 0.35, 0.05, 0.04, 1.0, 7, WOOD, MAT.bare);
          m.ball(s * 0.42, 1.03, 0.35, 0.06, RED, MAT.bare, 0, 7);
        }
        const sign = pick(ctx.q, [RED, GREEN, '#2d5a80', '#8a4d7a']);
        m.box(0, 0.8, 0.35, 0.86, 0.2, 0.04, sign, MAT.bare);
        for (let i = 0; i < 5; i++) m.gem(-0.3 + i * 0.15, 0.9, 0.38, 0.032, '#ffe2a0', MAT.bulb, 0.2 + i * 0.1);
        for (let i = 0; i < 3; i++)
          m.at(-0.55, 0.05 + i * 0.09, -0.35, () => {
            for (const s of [-0.09, 0.09]) m.bar([s, 0, -0.25], [s, 0, 0.25], 0.03, WOOD);
            m.box(0, 0.02, 0, 0.24, 0.03, 0.44, BULBS[i], MAT.bare);
          });
        for (const [x, z] of [
          [0.45, -0.3],
          [0.2, -0.15],
        ])
          m.at(x, 0, z, () => person(m, r));
        conifer(m, r, 0.7, -0.6, 1);
        lampPost(m, ctx, -0.65, 0.2, 0.9);
      },
      { ry: ctx.aim.ry },
    );
    ctx.top = 1.1;
  },
  skijump(m: Builder, ctx: Ctx) {
    const { r, q } = ctx,
      prof = JUMP,
      cabin = pick(q, ['#5f8bb0', '#c96a3b', '#8ca678']),
      trim = pick(q, [RED, '#2d5a80', GOLD]);
    m.at(
      0,
      0,
      0,
      () => {
        for (let i = 0; i < prof.length - 1; i++) {
          const [z0, y0] = prof[i],
            [z1, y1] = prof[i + 1];
          m.quad([-0.2, y0, z0], [0.2, y0, z0], [0.2, y1, z1], [-0.2, y1, z1], SNOW, MAT.cap, 0.01);
          for (const s of [-1, 1]) {
            m.bar([s * 0.21, y0 + 0.03, z0], [s * 0.21, y1 + 0.03, z1], 0.05, trim, MAT.bare);
            m.bar([s * 0.2, y0 - 0.02, z0], [s * 0.24, -0.1, z0], 0.045, WOOD, MAT.bare);
            if (i % 2 === 0 && y0 > 0.4) m.bar([s * 0.2, y0 - 0.02, z0], [s * 0.23, 0.05, z1], 0.028, WOOD, MAT.bare);
          }
          if (y0 > 0.5) m.bar([-0.22, y0 * 0.5, z0], [0.22, y0 * 0.5, z0], 0.03, WOOD, MAT.bare);
        }
        m.at(0, prof[0][1], prof[0][0] - 0.18, () => {
          m.box(0, -0.04, 0, 0.56, 0.05, 0.4, WOOD);
          box(m, r, 0.48, 0.32, 0, 0.38, cabin, { glow: 0 });
          gable(
            m,
            r,
            [
              [-0.24, 0.16],
              [0.24, 0.16],
              [0.24, -0.16],
              [-0.24, -0.16],
            ],
            0.38,
            { col: ROOFS[1], wall: cabin, pitch: 0.5, over: 0.07, snow: 0.1 },
          );
          for (const s of [-1, 1]) {
            flag(m, s * 0.27, 0.35, 0, 0.5, s > 0 ? RED : GOLD);
            m.bar([s * 0.22, 0, -0.1], [s * 0.3, -prof[0][1] - 0.1, -0.12], 0.05, WOOD, MAT.bare);
          }
        });
        eaveBulbs(m, r, [-0.25, prof.at(-1)![0]], [0.25, prof.at(-1)![0]], prof.at(-1)![1] - 0.05, 0.1);
      },
      { ry: ctx.aim.ry },
    );
    ctx.light(0, 0, '#ffd08a', 2, 0.8);
    ctx.top = 2.8;
  },
  skilift: (m: Builder, ctx: Ctx) => liftHouse(m, ctx, false),
  cablecar: (m: Builder, ctx: Ctx) => liftHouse(m, ctx, true),

  // ---------- the river ----------
  stream(m: Builder, ctx: Ctx) {
    const { r } = ctx,
      P = ctx.flow!;
    for (let i = 0; i < 6; i++) {
      const a = aside(ctx, P, r() < 0.5 ? 0.62 : -0.62, 0.1 + r() * 0.8),
        k = r();
      if (k < 0.45) m.ball(a.x, -0.08, a.z, 0.09 + r() * 0.1, mix(STONE, '#5d6068', r()), 0, 0, 7, 0.7);
      else if (k < 0.7)
        for (let j = 0; j < 4; j++) {
          const x = a.x + (r() - 0.5) * 0.2,
            z = a.z + (r() - 0.5) * 0.2;
          m.bar([x, -0.1, z], [x + r() * 0.05, 0.22 + r() * 0.2, z], 0.018, '#a98b52', MAT.bare);
          m.ball(x + 0.02, 0.36, z, 0.026, '#6b4a2c', MAT.bare, 0, 5, 2);
        }
    }
    if (r() < 0.5) {
      const a = aside(ctx, P, 0.78, r());
      conifer(m, r, a.x, a.z, 0.5 + r() * 0.5);
    }
    ctx.top = 0.05;
  },
  watermill(m: Builder, ctx: Ctx) {
    const { r, n } = ctx,
      a = aside(ctx, ctx.flow!, 0.74),
      wall = pick(r, WALLS),
      H = 0.35 + n * 0.6,
      in_ = trs(a.x, 0, a.z, a.ry);
    m.at(
      a.x,
      0,
      a.z,
      () => {
        box(m, r, 0.86, 0.56, -0.3, 0.55, STONE, { win: 0 });
        for (let k = 0; k < n; k++) box(m, r, 0.86, 0.56, 0.25 + k * 0.6, 0.6, wall);
        const P = [
            [-0.43, 0.28],
            [0.43, 0.28],
            [0.43, -0.28],
            [-0.43, -0.28],
          ],
          g = gable(m, r, P, H - 0.1 + 0.02, {
            col: pick(r, ROOFS),
            wall,
            along: 1,
            pitch: 0.75,
            over: 0.1,
            snow: 0.16,
          });
        eaveBulbs(m, r, g.E[1], g.E[2], g.eave);
        eaveBulbs(m, r, g.E[0], g.E[3], g.eave);
        m.at(
          pick(ctx.q, [-0.12, 0.16, -0.2]),
          0.0,
          -0.28,
          () => doorAt(m, r, pick(ctx.q, [RED, GREEN, '#2d5a80']), { lit: 1 }),
          { ry: Math.PI },
        );
        m.bar([0, 0.18, 0.2], [0, 0.18, 0.56], 0.07, WOOD, MAT.bare);
      },
      { ry: a.ry },
    );
    ctx.part(
      (b: Builder) => {
        const R = 0.43;
        for (const z of [-0.08, 0.08])
          for (let i = 0; i < 14; i++) {
            const p = (i / 14) * TAU,
              q = ((i + 1) / 14) * TAU;
            b.bar(
              [Math.cos(p) * R, Math.sin(p) * R, z],
              [Math.cos(q) * R, Math.sin(q) * R, z],
              0.045,
              '#8a5a38',
              MAT.bare,
            );
            if (i % 2 === 0) b.bar([0, 0, z], [Math.cos(p) * R, Math.sin(p) * R, z], 0.03, WOOD, MAT.bare);
          }
        for (let i = 0; i < 14; i++)
          b.at(0, 0, 0, () => b.box(R, -0.02, 0, 0.14, 0.035, 0.2, '#a9744a', MAT.bare), { rz: (i / 14) * TAU });
      },
      (t: number) => ({ in: in_, m: trs(0, 0.18, 0.45, 0, 0, t * 0.9) }),
    );
    ctx.smoke(a.x, H + 0.55, a.z, 'smoke');
    ctx.light(a.x, a.z, '#ffac55', 1.8, 1);
    ctx.top = H + 0.6;
  },
  houseboat(m: Builder, ctx: Ctx) {
    const { r, q } = ctx,
      [hull, home] = pick(q, [
        ['#2f6b4f', '#dc8a80'],
        ['#2d5a80', '#f1dcb8'],
        ['#a8362c', '#8ca678'],
        ['#5f4a80', '#e2a13f'],
      ]),
      c = along(ctx.flow!, 0.5),
      rock_ = (t: number) => trs(c.x, WATER, c.z, c.ry, Math.sin(t * 0.9) * 0.02, Math.sin(t * 1.3) * 0.025);
    ctx.part((b: Builder) => {
      const ring = [...Array(18)].map((_, i) => {
        const a = (i / 18) * TAU;
        return [Math.cos(a) * 0.36, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * 0.88];
      });
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % 18];
        b.quad(
          V(
            p.map((v) => v * 0.88),
            -0.05,
          ),
          V(
            q.map((v) => v * 0.88),
            -0.05,
          ),
          V(q, 0.2),
          V(p, 0.2),
          hull,
          MAT.bare,
        );
        b.bar(V(p, 0.2), V(q, 0.2), 0.05, GOLD, MAT.bare);
      });
      b.poly(ring, 0.17, '#b98a58', MAT.bare);
      b.at(0, 0.17, -0.12, () => {
        box(b, r, 0.46, 0.74, 0, 0.42, home, { glow: 0 });
        b.box(0, 0.42, 0, 0.58, 0.05, 0.86, TRIM);
        b.snow([-0.29, 0.47, 0.43], [0.29, 0.47, 0.43], [0.29, 0.47, -0.43], [-0.29, 0.47, -0.43], 0.11);
        b.cyl(0.12, 0.45, -0.25, 0.04, 0.04, 0.32, 7, DARK, MAT.metal);
      });
      for (let i = 0; i < 4; i++) {
        b.box(-0.18 + i * 0.12, 0.18, 0.42, 0.09, 0.08, 0.09, '#a9744a', MAT.bare);
        b.ball(-0.18 + i * 0.12, 0.31, 0.42, 0.06, i % 2 ? '#4f8f55' : '#ff8a3c', MAT.bare, 0, 6);
      }
      b.at(0, 0.17, 0.62, () => person(b, r));
      garland(b, r, [0, 0.66, 0.32], [0, 0.45, 0.85], 0.05, 0.11);
      garland(b, r, [0, 0.66, -0.55], [0, 0.4, -0.85], 0.05, 0.11);
    }, rock_);
    ctx.light(c.x, c.z, '#ffac55', 1.8, 1);
    ctx.top = 0.9;
  },
  bridge: (m: Builder, ctx: Ctx) => bridge(m, ctx, 'bridge'),
  coveredbridge: (m: Builder, ctx: Ctx) => bridge(m, ctx, 'covered'),
  lightbridge: (m: Builder, ctx: Ctx) => bridge(m, ctx, 'light'),
  ponte: (m: Builder, ctx: Ctx) => bridge(m, ctx, 'ponte'),
  canal(m: Builder, ctx: Ctx) {
    const { r } = ctx,
      L = line(ctx.flow!),
      n = 12,
      y = WATER + 0.05;
    for (let i = 0; i < n; i++) {
      const [p, q] = [i, i + 1].map((k): V3[] => {
        const s = Math.min(L.L - 0.001, (L.L * k) / n),
          a = L.at(s),
          d = L.dir(Math.max(0.03, Math.min(L.L - 0.03, s)), 0.03);
        return [
          [a[0] + d[1] * 0.62, y, a[1] - d[0] * 0.62],
          [a[0] - d[1] * 0.62, y, a[1] + d[0] * 0.62],
        ];
      });
      m.quad(
        p[0],
        p[1],
        q[1],
        q[0],
        '#a9d3ea',
        MAT.ice,
        0,
        [0, 0, 0, 0].map((): V3 => [0, 1, 0]),
      );
    }
    const a = aside(ctx, ctx.flow!, 0.78, 0.3),
      b = aside(ctx, ctx.flow!, 0.78, 0.75);
    lampPost(m, ctx, a.x, a.z, 1.0);
    bench(m, b.x, b.z, b.ry);
    m.at(b.x, 0.19, b.z, () => person(m, r), { ry: b.ry });
    ctx.top = 0.1;
  },
  lanterns(m: Builder, ctx: Ctx) {
    pier(m, ctx);
    ctx.top = 0.5;
  },
  swanboat(m: Builder, ctx: Ctx) {
    pier(m, ctx);
    const { r } = ctx,
      a = aside(ctx, ctx.flow!, 0.72, 0.8);
    m.box(a.x, 0, a.z, 0.3, 0.36, 0.24, RED, MAT.bare);
    m.box(a.x, 0.36, a.z, 0.38, 0.05, 0.32, TRIM);
    m.at(a.x, 0.4, a.z, () => m.star(0, 0.14, 0, 0.13, '#ffd35c', MAT.bulb));
    conifer(m, r, a.x * 1.15, a.z * 1.15, 0.5);
    ctx.top = 0.6;
  },

  // ---------- beside the track ----------
  rail(m: Builder, ctx: Ctx) {
    const { r } = ctx;
    for (let i = 0; i < 3; i++) {
      const a = aside(ctx, ctx.track[0], (i % 2 ? 1 : -1) * (0.62 + r() * 0.1), 0.15 + r() * 0.7);
      if (r() < 0.6) m.ball(a.x, -0.07, a.z, 0.16 + r() * 0.12, SNOW, MAT.cap, 0, 10, 0.5);
    }
    const a = aside(ctx, ctx.track[0], 0.5, 0.8);
    if (r() < 0.45 && spare(ctx, a.x, a.z) > 0.34) {
      m.cyl(a.x, 0, a.z, 0.03, 0.025, 0.75, 6, DARK, MAT.metal);
      m.box(a.x, 0.62, a.z, 0.12, 0.26, 0.07, DARK, MAT.bare, 0, a.ry);
      m.gem(a.x, 0.82, a.z, 0.06, '#49d08a', MAT.bulb);
      m.gem(a.x, 0.69, a.z, 0.06, '#ff4b38', MAT.bulb, 0.6);
    }
    ctx.top = 0.05;
  },
  station(m: Builder, ctx: Ctx) {
    const { r, n } = ctx,
      up = ctx.lift(0, 0.5),
      a = siding(ctx, 0.8),
      wall = pick(r, ['#c96a3b', '#b93a2f', '#e2a13f']),
      H = n * 0.62;
    if (up > 0.3)
      m.at(
        a.x,
        0,
        a.z,
        () => {
          // the way up: a hall below, with the stairs outside it
          const u = up / a.k;
          m.at(0, 0, 0.02, () => box(m, r, 1.3, 0.86, -0.05, u + 0.02, '#b9aea6'));
          m.at(0, 0, -0.42, () => doorAt(m, r, GREEN), { ry: Math.PI });
          for (let k = 0; k < 7; k++)
            m.box(0.8, -0.05, -0.42 + k * 0.12, 0.26, (u * (k + 1)) / 7 + 0.05, 0.13, '#a39b98', MAT.bare);
          for (const [z, y] of [
            [-0.42, 0],
            [0.34, u],
          ])
            m.bar([0.92, y, z], [0.92, y + 0.26, z], 0.03, DARK, MAT.metal);
          m.bar([0.92, 0.26, -0.42], [0.92, u + 0.26, 0.34], 0.03, DARK, MAT.metal);
        },
        { ry: a.ry, s: a.k },
      );
    m.at(
      a.x,
      up,
      a.z,
      () => {
        m.box(0, -0.05, 0.22, 1.35, 0.17, 0.52, '#a39b98');
        m.box(0, 0.115, 0.46, 1.35, 0.012, 0.04, '#ffd35c', MAT.bare);
        m.at(0, 0.1, -0.16, () => {
          for (let k = 0; k < n; k++) {
            box(m, r, 0.86, 0.44, k * 0.62, 0.62, wall);
            m.box(0, k * 0.62 + 0.6, 0, 0.9, 0.05, 0.48, TRIM);
          }
          const P = [
              [-0.43, 0.22],
              [0.43, 0.22],
              [0.43, -0.22],
              [-0.43, -0.22],
            ],
            g = gable(m, r, P, H, { col: ROOFS[1], wall, along: 1, pitch: 0.8, over: 0.1, snow: 0.14 });
          eaveBulbs(m, r, g.E[1], g.E[2], g.eave, 0.16);
          eaveBulbs(m, r, g.E[0], g.E[3], g.eave, 0.16);
          m.at(0, H + 0.2, 0.2, () => {
            m.box(0, -0.16, 0, 0.36, 0.38, 0.1, TRIM, MAT.bare);
            m.at(
              0,
              0.04,
              0.05,
              () => {
                m.cyl(0, 0, 0, 0.14, 0.14, 0.03, 18, GOLD, MAT.metal);
                m.cyl(0, 0.02, 0, 0.115, 0.115, 0.02, 18, '#fff2cf', MAT.bulb, -1);
              },
              { rx: Math.PI / 2 },
            );
          });
          m.box(0, 0.5, 0.4, 1.2, 0.04, 0.4, pick(ctx.q, [GREEN, RED, '#2d5a80']), MAT.bare);
          m.snow([-0.6, 0.54, 0.6], [0.6, 0.54, 0.6], [0.6, 0.54, 0.22], [-0.6, 0.54, 0.22], 0.08, { g: 4 });
          for (const x of [-0.55, 0, 0.55]) m.bar([x, 0, 0.56], [x, 0.5, 0.56], 0.035, TRIM, MAT.bare);
        });
        for (const x of [-0.42, 0.18, 0.4]) m.at(x, 0.12, 0.33 + r() * 0.06, () => person(m, r), { ry: r() - 0.5 });
        m.at(0, 0.12, 0, () => present(m, r, -0.12, 0.34, 0.14));
      },
      { ry: a.ry, s: a.k },
    );
    {
      const [u, v] = [Math.sin(a.ry), Math.cos(a.ry)],
        rails = ctx.track.flatMap((t) => {
          const l = line(t);
          return [...Array(41)].map((_, k) => l.at((l.L * k) / 40));
        }),
        door = (p: V2) => {
          const e = rails.reduce((s, o) =>
            Math.hypot(o[0] - p[0], o[1] - p[1]) < Math.hypot(s[0] - p[0], s[1] - p[1]) ? o : s,
          );
          return [0, 1].map((k) => p[k] + (e[k] - p[k]) * 0.75) as V2;
        },
        spot = (x: number, z: number): V2 => [a.x + v * x + u * z, a.z - u * x + v * z];
      ctx.halt = {
        y: 0.12 * a.k + up,
        ry: a.ry,
        spots: [-0.57, -0.27, 0.01, 0.57].map((x) => spot(x * a.k, 0.36 * a.k)).map((p): V2[] => [p, door(p)]),
      };
    } // where to wait, and where to step aboard
    ctx.light(a.c.x, a.c.z, '#ffb45e', 2.2, 1.4);
    ctx.top = (H + 0.7) * a.k + up;
  },
  avenue(m: Builder, ctx: Ctx) {
    const { r } = ctx;
    for (const t of [0.12, 0.38, 0.64, 0.9]) {
      const c = along(ctx.track[0], t);
      for (const s of [-1, 1])
        if (clear(ctx, c, s * 0.62))
          conifer(m, r, c.x + c.d[1] * s * 0.62, c.z - c.d[0] * s * 0.62, 1.1 + r() * 0.5, { lights: true, snow: 0.7 });
    }
    if (ctx.track.length === 2)
      for (const p of ctx.poly)
        if (spare(ctx, p[0] * 0.76, p[1] * 0.76, -1) > 0.4)
          conifer(m, r, p[0] * 0.76, p[1] * 0.76, 0.8 + r() * 0.3, { lights: true, snow: 0.7 });
    ctx.light(0, 0, '#ffb96b', 2.2, 0.9);
    ctx.top = 1;
  },
  lightarch(m: Builder, ctx: Ctx) {
    const { r } = ctx;
    let top = 0;
    for (const [k, c] of spans(
      ctx,
      [0, 1, 2, 3, 4, 5].map((q) => 0.06 + q * 0.176),
      0.5,
    ).entries()) {
      const R = 0.5,
        y = 0.55,
        p = (a: number): V3 => [Math.cos(a) * R, y + Math.sin(a) * R * 1.05, 0];
      const up = ctx.lift(ctx.track.indexOf(c.pts), c.t);
      top = Math.max(top, up);
      m.at(
        c.x,
        up,
        c.z,
        () => {
          for (const s of [-1, 1]) m.bar([s * R, -0.05 - up, 0], [s * R, y, 0], 0.045, '#263a3a', MAT.metal);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI,
              b = ((i + 1) / 12) * Math.PI;
            m.bar(p(a), p(b), 0.03, '#263a3a', MAT.metal);
            m.gem(
              ...p((a + b) / 2),
              0.052,
              k % 2 ? '#ffd98a' : BULBS[(i + k) % 5],
              MAT.bulb,
              0.05 + ((k * 0.17 + i * 0.03) % 0.9),
            );
          }
          for (const s of [-1, 1])
            for (let i = 0; i < 4; i++)
              m.gem(
                s * R,
                0.08 + i * 0.13,
                0,
                0.045,
                k % 2 ? '#ffd98a' : BULBS[(i + k) % 5],
                MAT.bulb,
                0.1 + r() * 0.8,
              );
        },
        { ry: c.ry },
      );
    }
    const c = along(ctx.track[0], 0.5);
    ctx.light(c.x, c.z, '#ffc46b', 2.8, 2);
    ctx.top = 1.2 + top;
  },
  icearch(m: Builder, ctx: Ctx) {
    const { r } = ctx;
    for (const [k, c] of spans(
      ctx,
      [0, 1, 2, 3, 4, 5, 6].map((q) => 0.05 + q * 0.15),
      0.57,
    ).entries()) {
      const up = ctx.lift(ctx.track.indexOf(c.pts), c.t);
      if (up > 0.05)
        m.at(
          c.x,
          0,
          c.z,
          () => {
            for (const s of [-1, 1])
              m.box(s * 0.58, -0.05, 0, 0.17, up, 0.2, mix('#dff1ff', '#9fd0ee', r()), MAT.ice, 0.45);
          },
          { ry: c.ry },
        );
      m.at(
        c.x,
        up - 0.05,
        c.z,
        () => {
          for (let i = 0; i < 9; i++) {
            const a = ((i + (k % 2) * 0.12) / 9) * Math.PI,
              b = ((i + 0.93) / 9) * Math.PI,
              v = (t: number, R: number, z: number): V3 => [Math.cos(t) * R, Math.sin(t) * R * 1.55, z],
              w = 0.66 + r() * 0.05,
              col = mix('#dff1ff', '#9fd0ee', r());
            m.quad(v(a, w, -0.1), v(b, w, -0.1), v(b, w, 0.1), v(a, w, 0.1), col, MAT.ice, 0.5);
            for (const z of [-0.1, 0.1])
              m.quad(v(a, 0.48, z), v(b, 0.48, z), v(b, w, z), v(a, w, z), col, MAT.ice, 0.45);
          }
        },
        { ry: c.ry },
      );
    }
    const c = along(ctx.track[0], 0.5);
    ctx.light(c.x, c.z, '#7cc9ff', 2.4, 1.4);
    ctx.top = 1.1 + ctx.lift(0, 0.5);
  },
  // ----- and once the track is carried on arches -----
  viaduct(m: Builder, ctx: Ctx) {
    // room to walk through, so nothing much: drifts against the piers
    const { r } = ctx,
      up = ctx.lift(0, 0.5);
    if (ctx.track.length === 1)
      for (const t of [0.25, 0.75])
        for (const s of [-1, 1])
          if (r() < 0.7) {
            const c = along(ctx.track[0], t),
              o = s * (0.44 + r() * 0.08);
            m.ball(c.x + c.d[1] * o, -0.06, c.z - c.d[0] * o, 0.13 + r() * 0.09, SNOW, MAT.cap, 0, 10, 0.6);
          }
    ctx.top = up + 0.3;
  },
  highstation(m: Builder, ctx: Ctx) {
    OUT.station(m, ctx);
  },
  treetops(m: Builder, ctx: Ctx) {
    // the tips of them level with the carriage windows
    const { r } = ctx;
    ctx.track.forEach((pts: V2[], k: number) => {
      for (const t of [0.1, 0.37, 0.63, 0.9]) {
        const c = along(pts, t);
        for (const s of [-1, 1])
          if (spare(ctx, c.x + c.d[1] * s * 0.74, c.z - c.d[0] * s * 0.74, k) > 0.6)
            conifer(m, r, c.x + c.d[1] * s * 0.74, c.z - c.d[0] * s * 0.74, 1.5 + r() * 0.45, {
              lights: true,
              snow: 0.7,
              w: 0.21,
            });
      }
    });
    ctx.light(0, 0, '#ffb96b', 2.4, 1.1);
    ctx.top = 1.7;
  },
  icefall(m: Builder, ctx: Ctx) {
    // water that froze on its way down from the arches, and the pool it never reached
    const { r } = ctx,
      up = ctx.lift(0, 0.5);
    const pts = ctx.track[0],
      L = line(pts).L;
    for (const c of spans(ctx, [0.12, 0.5, 0.88], 0.42))
      m.at(
        c.x,
        up + 0.1,
        c.z,
        () => {
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI,
              b = ((i + 0.93) / 9) * Math.PI,
              v = (t: number, R: number, z: number): V3 => [Math.cos(t) * R, Math.sin(t) * R * 1.95, z],
              w = 0.46 + r() * 0.04,
              col = mix('#dff1ff', '#9fd0ee', r());
            m.quad(v(a, w, -0.07), v(b, w, -0.07), v(b, w, 0.07), v(a, w, 0.07), col, MAT.ice, 0.5);
            for (const z of [-0.07, 0.07])
              m.quad(v(a, 0.36, z), v(b, 0.36, z), v(b, w, z), v(a, w, z), col, MAT.ice, 0.45);
          }
        },
        { ry: c.ry },
      );
    const glow = along(pts, 0.5);
    ctx.light(glow.x, glow.z, '#7cc9ff', 2.4, 1.4);
    for (const s of [-1, 1])
      for (let i = 0; i < 26; i++) {
        const t = (i + 0.5) / 26,
          c = along(pts, t),
          mid = Math.abs(t - 0.5) < 0.17,
          o = s * (0.42 + r() * 0.05);
        if (spare(ctx, c.x + c.d[1] * o, c.z - c.d[0] * o) < 0.4) continue;
        const len = mid ? up * (0.3 + r() * 0.3) : up * (0.85 + r() * 0.15),
          w = L / 26;
        m.cyl(
          c.x + c.d[1] * o,
          up - len,
          c.z - c.d[0] * o,
          mid ? 0.004 : w * 0.75,
          w * 0.62,
          len,
          6,
          mix('#e6f5ff', '#8fc8ee', r()),
          MAT.ice,
          0.55,
        );
        if (!mid && r() < 0.5)
          m.ball(
            c.x + c.d[1] * o * 1.15,
            -0.02,
            c.z - c.d[0] * o * 1.15,
            0.09 + r() * 0.05,
            '#d9efff',
            MAT.ice,
            0.4,
            7,
            0.6,
          );
      }
    ctx.top = up + 1;
  },
  arcade(m: Builder, ctx: Ctx) {
    // a shop in the arch, with its door on both sides, and a barrow outside
    const { r, q } = ctx,
      up = ctx.lift(0, 0.5),
      c = along(ctx.track[0], 0.5),
      P = line(ctx.track[0]).L,
      fit = Math.max(0.3, Math.min(1, up / 0.85)),
      w = (P * 0.41) / fit,
      H = up / fit - 0.12,
      cloth = pick(q, [RED, GREEN, '#2d5a80']);
    m.at(
      c.x,
      0,
      c.z,
      () => {
        for (const side of [0, Math.PI])
          m.at(
            0,
            0,
            0,
            () => {
              const z = 0.29,
                arch = [...Array(13)].map((_, i): V2 => {
                  const x = i / 6 - 1;
                  return [(x * w) / 2, H - 0.36 * (1 - Math.sqrt(1 - x * x)) + 0.02];
                });
              for (let i = 0; i < 12; i++)
                m.quad(
                  [arch[i][0], -0.05, z],
                  [arch[i + 1][0], -0.05, z],
                  [...arch[i + 1], z],
                  [...arch[i], z],
                  '#7b3a33',
                  MAT.bare,
                );
              m.at(-w * 0.2, 0, z, () => doorAt(m, r, GREEN));
              m.box(w * 0.2, 0.14, z, w * 0.44, 0.28, 0.02, '#ffc46b', MAT.window, 0.05);
              for (const k of [-1, 0, 1])
                m.box(w * 0.2 + k * w * 0.21, 0.12, z + 0.015, 0.025, 0.32, 0.02, TRIM, MAT.bare);
              m.box(w * 0.2, 0.1, z + 0.04, w * 0.5, 0.03, 0.1, TRIM, MAT.bare);
              for (let k = 0; k < 8; k++) {
                const a = (k / 8 - 0.5) * w * 1.1,
                  b = ((k + 1) / 8 - 0.5) * w * 1.1;
                m.quad(
                  [a, 0.42, z + 0.27],
                  [b, 0.42, z + 0.27],
                  [b, 0.54, z + 0.05],
                  [a, 0.54, z + 0.05],
                  k % 2 ? TRIM : cloth,
                  MAT.bare,
                );
                m.quad(
                  [a, 0.36, z + 0.27],
                  [b, 0.36, z + 0.27],
                  [b, 0.42, z + 0.27],
                  [a, 0.42, z + 0.27],
                  k % 2 ? TRIM : cloth,
                  MAT.bare,
                );
              }
              m.box(0, 0.585, z + 0.03, w * 0.5, 0.12, 0.04, WOOD, MAT.bare);
              m.gem(0, 0.645, z + 0.07, 0.05, GOLD, MAT.bulb);
              for (const k of [-1, 1]) m.gem(k * w * 0.4, 0.33, z + 0.28, 0.05, '#ffd48a', MAT.bulb);
              m.box(w * 0.3, 0, z + 0.3, 0.3, 0.17, 0.17, WOOD, MAT.bare);
              for (let k = 0; k < 6; k++)
                m.ball(
                  w * 0.3 + ((k % 3) - 1) * 0.085,
                  0.19,
                  z + 0.26 + (k > 2 ? 0.08 : 0),
                  0.042,
                  ['#ff9a2e', '#c23a2e', '#ffd166'][(k + (side ? 1 : 0)) % 3],
                  MAT.bare,
                  0,
                  6,
                );
              m.at(-w * 0.52, 0, z + 0.34, () => person(m, r), { ry: 2.6 });
              if (r() < 0.7) m.at(-w * 0.52 - 0.02, 0, z + 0.18, () => present(m, r, 0.16, 0, 0.13));
            },
            { ry: side },
          );
      },
      { ry: c.ry + Math.PI / 2, s: fit },
    );
    for (const s of [-1, 1]) ctx.light(c.x + c.d[1] * s * 0.6, c.z - c.d[0] * s * 0.6, '#ffb45e', 1.7, 1.2);
    ctx.top = up + 0.3;
  },
};
Object.assign(MODELS, OUT);

const WATER = WATERLINE / 1.17;
export const JUMP = [
  [-0.75, 2.25],
  [-0.5, 1.72],
  [-0.25, 1.28],
  [0, 0.97],
  [0.25, 0.78],
  [0.5, 0.72],
  [0.72, 0.77],
];
const clear = (ctx: Ctx, c: Spot, off: number) =>
  [0, 1, 2, 3].every((i) => {
    const e = edge(ctx.poly, i),
      x = c.x + c.d[1] * off,
      z = c.z - c.d[0] * off;
    return (
      e.n[0] * (e.m[0] - x) + e.n[1] * (e.m[1] - z) > 0.05 &&
      ctx.track.slice(1).every((t) => t.every((p) => Math.hypot(p[0] - x, p[1] - z) > 0.4))
    );
  });
function lampStoneAt(m: Builder, ctx: Ctx, x: number, z: number) {
  m.at(x, 0, z, () => lampStone(m, ctx));
}
function pier(m: Builder, ctx: Ctx) {
  const { r } = ctx,
    a = aside(ctx, ctx.flow!, 0.66, 0.35);
  m.at(
    a.x,
    0,
    a.z,
    () => {
      m.box(0, 0.02, 0.18, 0.5, 0.05, 0.7, '#a9744a');
      for (const s of [-1, 1])
        for (const z of [0, 0.5]) m.cyl(s * 0.23, -0.4, z, 0.035, 0.035, 0.62, 6, WOOD, MAT.bare);
      for (let i = 0; i < 5; i++) lantern(m, (i - 2) * 0.13 * (i % 2 ? 1 : 0.7), 0.07, -0.1 - (i % 2) * 0.13);
      m.at(0.12, 0.07, 0.3, () => person(m, r));
      m.at(-0.12, 0.07, 0.34, () => person(m, r), { ry: 0.4 });
    },
    { ry: a.ry },
  );
  ctx.light(a.x, a.z, '#ffa44d', 1.8, 1.1);
}
export function lantern(b: Builder, x = 0, y = 0, z = 0) {
  b.at(x, y, z, () => {
    b.box(0, 0, 0, 0.15, 0.025, 0.15, WOOD, MAT.bare);
    b.cyl(0, 0.025, 0, 0.05, 0.062, 0.13, 6, '#ffb04a', MAT.bulb, 0);
    b.box(0, 0.155, 0, 0.1, 0.015, 0.1, RED, MAT.bare);
  });
}
function liftHouse(m: Builder, ctx: Ctx, big: boolean) {
  const { r } = ctx,
    y = LIFT,
    w = big ? 1.1 : 0.8;
  m.at(
    0,
    0,
    0,
    () => {
      m.at(0, 0, -0.42, () => {
        box(m, r, w, 0.5, -0.2, 0.95, big ? '#c23a2e' : '#a8683c', { glow: 0 });
        m.at(0, 0, 0.25, () => doorAt(m, r, GREEN));
        gable(
          m,
          r,
          [
            [-w / 2, 0.25],
            [w / 2, 0.25],
            [w / 2, -0.25],
            [-w / 2, -0.25],
          ],
          0.75,
          { col: ROOFS[1], wall: big ? '#c23a2e' : '#a8683c', along: 1, pitch: 0.7, over: 0.12, snow: 0.18 },
        );
      });
      for (const s of big ? [-0.3, 0.3] : [0])
        m.bar([s, -0.1, 0.2], [s * 0.5, y, 0.2], big ? 0.1 : 0.12, '#46505c', MAT.metal);
      m.bar([-0.32, y, 0.2], [0.32, y, 0.2], 0.08, '#46505c', MAT.metal);
      m.cyl(0, y - 0.1, 0.2, 0.22, 0.22, 0.05, 18, GOLD, MAT.metal);
      m.gem(0, y + 0.14, 0.2, 0.07, '#ff4b38', MAT.bulb);
      m.at(0.5, 0, 0.35, () => person(m, r));
      m.at(-0.48, 0, 0.42, () => person(m, r));
      skis(m, 0.62, 0.1, 0.3, '#5f8bb0');
    },
    { ry: ctx.aim.ry },
  );
  ctx.light(0, 0, '#ffb45e', 2, 1);
  ctx.top = y;
}
export const LIFT = 1.75;
export function chair(b: Builder, r: Rand) {
  b.bar([0, 0, 0], [0, -0.42, 0], 0.022, DARK, MAT.metal);
  b.box(0, -0.72, 0, 0.36, 0.035, 0.18, RED, MAT.bare);
  b.box(0, -0.7, -0.09, 0.36, 0.22, 0.025, RED, MAT.bare);
  b.bar([0, -0.42, 0], [-0.18, -0.7, -0.05], 0.02, DARK);
  b.bar([0, -0.42, 0], [0.18, -0.7, -0.05], 0.02, DARK);
  if (r() < 0.8)
    b.at(-0.07, -0.72, 0, () => {
      person(b, r);
      for (const s of [-0.04, 0.04]) b.bar([s, -0.08, -0.1], [s, -0.08, 0.3], 0.025, GOLD, MAT.bare);
    });
}
export function gondola(b: Builder, r: Rand) {
  b.bar([0, 0, 0], [0, -0.35, 0], 0.035, DARK, MAT.metal);
  b.box(0, -0.98, 0, 0.5, 0.22, 0.66, RED, MAT.bare);
  b.box(0, -0.76, 0, 0.47, 0.28, 0.63, '#ffc46b', MAT.window, 0.05);
  b.box(0, -0.48, 0, 0.52, 0.12, 0.68, TRIM, MAT.bare);
  b.snow([-0.26, -0.36, 0.34], [0.26, -0.36, 0.34], [0.26, -0.36, -0.34], [-0.26, -0.36, -0.34], 0.07, { g: 4 });
  for (const x of [-0.24, 0.24]) for (const z of [-0.32, 0, 0.32]) b.box(x, -0.78, z, 0.03, 0.31, 0.03, RED, MAT.bare);
  b.star(0, -0.87, 0.34, 0.07, GOLD, MAT.bare);
}
export function sledger(b: Builder, r: Rand) {
  for (const s of [-0.09, 0.09]) b.bar([s, 0.02, -0.22], [s, 0.02, 0.26], 0.028, GOLD, MAT.metal);
  b.box(0, 0.05, 0, 0.24, 0.03, 0.44, pick(r, [RED, GREEN, '#5f8bb0']));
  b.at(0, 0.07, -0.05, () => person(b, r, { arms: 1 }));
}
export function skier(b: Builder, r: Rand) {
  person(b, r, { arms: 1 });
  for (const s of [-0.055, 0.055]) {
    b.bar([s, 0, -0.26], [s, 0, 0.32], 0.03, RED, MAT.bare);
    b.bar([s, 0, 0.32], [s, 0.06, 0.4], 0.03, RED, MAT.bare);
  }
}
// Salmon dressed for the run upstream, and rainbow trout. Nose along z, back just out of the water; the tail is a piece of its own, so that it can beat.
export const FISH = [
  { back: '#c9281c', side: '#e2452c', head: '#4c6b3c', fin: '#a81f18' },
  { back: '#6d7440', side: '#e58a80', head: '#6d7440', fin: '#b98a4e', spots: '#2b2a1c' },
  { back: '#d8432a', side: '#ee6a45', head: '#55734a', fin: '#b52c1d' },
  { back: '#8a8450', side: '#f09a8c', head: '#7c7a48', fin: '#c79a5c', spots: '#332f1e' },
];
interface Fish {
  back: string;
  side: string;
  head: string;
  fin: string;
  spots?: string;
}
export function fish(b: Builder, { back, side, head, fin, spots }: Fish) {
  const M = MAT.bare;
  b.at(
    0,
    0,
    0,
    () => {
      b.lathe(
        [
          [0.016, -0.22],
          [0.034, -0.15],
          [0.06, -0.03],
          [0.064, 0.05],
          [0.055, 0.125],
        ],
        10,
        back,
        M,
      );
      b.lathe(
        [
          [0.055, 0.125],
          [0.042, 0.18],
          [0.02, 0.222],
          [0.001, 0.234],
        ],
        10,
        head,
        M,
      );
    },
    { rx: Math.PI / 2 },
  );
  for (const m of [-1, 1]) {
    b.bar([m * 0.032, 0.018, -0.15], [m * 0.052, 0.022, 0.12], 0.028, side, M);
    b.tri([m * 0.05, 0.01, 0.1], [m * 0.135, 0.01, 0.03], [m * 0.05, 0.01, 0.045], fin, M);
    b.tri([m * 0.04, 0.01, -0.06], [m * 0.095, 0.01, -0.115], [m * 0.036, 0.01, -0.1], fin, M);
    b.ball(m * 0.036, 0.024, 0.178, 0.011, '#14130f', M, 0, 5);
  }
  b.tri([0, 0.055, 0.04], [0, 0.118, -0.03], [0, 0.05, -0.055], fin, M);
  b.tri([0, 0.034, -0.12], [0, 0.066, -0.17], [0, 0.026, -0.165], fin, M);
  if (spots)
    for (let k = 0; k < 11; k++) {
      const m = (k % 3) - 1,
        z = 0.1 - k * 0.022;
      b.ball(m * 0.026, 0.053 + (m ? -0.007 : 0.005) - Math.max(0, -z) * 0.11, z, 0.0095, spots, M, 0, 5);
    }
}
export function fishTail(b: Builder, { fin }: Fish) {
  for (const m of [-1, 1]) {
    b.tri([0, 0.012, 0.03], [m * 0.07, 0.012, -0.13], [0, 0.012, -0.065], fin, MAT.bare);
    b.tri([0, 0.012, 0.03], [0, 0.012 + m * 0.065, -0.125], [0, 0.012, -0.06], fin, MAT.bare);
  }
}
export function swan(b: Builder, r: Rand) {
  const w = '#fdfaf2';
  b.ball(0, 0.1, 0, 0.27, w, MAT.bare, 0, 12, 0.55);
  b.ball(0, 0.12, -0.2, 0.2, w, MAT.bare, 0, 10, 0.6);
  for (const s of [-1, 1]) {
    b.at(s * 0.2, 0.16, -0.06, () => b.ball(0, 0, 0, 0.2, w, MAT.bare, 0, 9, 0.62), { rz: s * 0.5 });
  }
  const N: V3[] = [
    [0, 0.12, 0.22],
    [0, 0.34, 0.34],
    [0, 0.56, 0.31],
    [0, 0.7, 0.33],
    [0, 0.7, 0.42],
  ];
  for (let i = 0; i < 4; i++) b.bar(N[i], N[i + 1], 0.1 - i * 0.012, w, MAT.bare);
  b.ball(0, 0.7, 0.4, 0.065, w, MAT.bare, 0, 8);
  b.at(0, 0.685, 0.45, () => b.cyl(0, 0, 0, 0.03, 0.005, 0.12, 6, '#f0932b', MAT.bare), { rx: Math.PI / 2 });
  b.at(0, 0.36, 0.33, () =>
    b.lathe(
      [
        [0.075, 0],
        [0.075, 0.05],
      ],
      9,
      RED,
      MAT.bare,
    ),
  );
  for (const s of [-0.08, 0.08]) b.at(s, 0.2, -0.05, () => person(b, r));
  b.gem(0, 0.83, 0.4, 0.04, '#ffd35c', MAT.bulb);
}
function bridge(m: Builder, ctx: Ctx, kind: string) {
  const { r } = ctx,
    c = along(ctx.flow!, 0.5),
    w = kind === 'ponte' ? 0.62 : 0.46,
    L = 0.92,
    stone = kind === 'ponte',
    top = (x: number) => 0.06 + 0.3 * Math.cos(((x / L) * Math.PI) / 2),
    n = 12;
  m.at(
    c.x,
    0,
    c.z,
    () => {
      for (let i = 0; i < n; i++) {
        const x0 = ((i / n) * 2 - 1) * L,
          x1 = (((i + 1) / n) * 2 - 1) * L,
          y0 = top(x0),
          y1 = top(x1);
        m.quad(
          [x0, y0, -w / 2],
          [x1, y1, -w / 2],
          [x1, y1, w / 2],
          [x0, y0, w / 2],
          stone ? '#a39b98' : i % 2 ? '#a9744a' : '#8a5a38',
        );
        for (const s of [-1, 1]) {
          const z = (s * w) / 2,
            under = (x: number) =>
              stone
                ? Math.max(-0.45, Math.abs(x) < 0.6 ? top(x) - 0.14 - 0.6 * (x / 0.6) ** 4 * 0.5 : -0.45)
                : top(x) - 0.09;
          m.quad(
            [x0, under(x0), z],
            [x1, under(x1), z],
            [x1, y1, z],
            [x0, y0, z],
            stone ? mix(STONE, '#c9b79a', r()) : WOOD,
            MAT.bare,
          );
          if (!stone) m.bar([x0, y0 + 0.24, z], [x1, y1 + 0.24, z], 0.035, kind === 'covered' ? RED : TRIM, MAT.bare);
          if (!stone && i % 2 === 0)
            m.bar([x0, y0, z], [x0, y0 + 0.24, z], 0.035, kind === 'covered' ? RED : TRIM, MAT.bare);
        }
      }
      if (kind === 'covered') {
        for (const s of [-1, 1])
          for (let i = 0; i < 6; i++) {
            const x = -0.6 + i * 0.24;
            m.bar([x, top(x), (s * w) / 2], [x, 0.98, (s * w) / 2], 0.045, '#8f2a24', MAT.bare);
            if (i < 5) {
              m.bar([x, top(x) + 0.05, (s * w) / 2], [x + 0.24, 0.95, (s * w) / 2], 0.03, '#8f2a24', MAT.bare);
              m.quad(
                [x, 0.72, (s * w) / 2],
                [x + 0.24, 0.72, (s * w) / 2],
                [x + 0.24, 0.98, (s * w) / 2],
                [x, 0.98, (s * w) / 2],
                RED,
                MAT.bare,
              );
            }
          }
        const g = gable(
          m,
          r,
          [
            [-0.66, w / 2],
            [0.66, w / 2],
            [0.66, -w / 2],
            [-0.66, -w / 2],
          ],
          0.96,
          { col: ROOFS[0], wall: RED, along: 1, pitch: 0.75, over: 0.12, snow: 0.17 },
        );
        eaveBulbs(m, r, g.E[1], g.E[2], g.eave, 0.15);
        eaveBulbs(m, r, g.E[0], g.E[3], g.eave, 0.15);
        m.gem(0, 0.85, 0, 0.07, '#ffd48a', MAT.bulb);
      } else if (stone)
        [-0.46, 0, 0.46].forEach((x, i) =>
          m.at(x, top(x) - 0.02, 0, () => {
            const h = 0.55 + (i === 1 ? 0.45 : r() * 0.2),
              wall = WALLS[(i * 3 + Math.floor(r() * 3)) % WALLS.length];
            box(m, r, 0.42, 0.56, 0, h, wall);
            gable(
              m,
              r,
              [
                [-0.21, 0.28],
                [0.21, 0.28],
                [0.21, -0.28],
                [-0.21, -0.28],
              ],
              h,
              { col: ROOFS[i], wall, pitch: 0.8, over: 0.05, snow: 0.11 },
            );
          }),
        );
      else {
        m.at(-0.12, top(0.12), 0, () => person(m, r), { ry: 0.3 });
        m.at(0.1, top(0.1), 0.02, () => person(m, r), { ry: -0.3 });
        if (kind === 'light')
          for (const s of [-1, 1]) {
            for (const x of [-0.75, 0.75]) {
              m.bar([x, 0, (s * w) / 2], [x, 1.05, (s * w) / 2], 0.04, '#263a3a', MAT.metal);
              m.gem(x, 1.12, (s * w) / 2, 0.075, '#ffd48a', MAT.bulb);
            }
            garland(m, r, [-0.75, 1.05, (s * w) / 2], [0.75, 1.05, (s * w) / 2], 0.22, 0.11);
          }
      }
    },
    { ry: c.ry },
  );
  ctx.light(c.x, c.z, '#ffac55', 2.1, kind === 'bridge' ? 0.35 : 1.3);
  ctx.top = stone || kind === 'covered' ? 1.4 : 0.6;
}

// ---------- the track, all in one piece ----------
// Who lives beside a plot, as far as the arches are concerned: wreaths for houses, greenery for trees, icicles for ice, bulbs for lights.
export function doorstep(town: Town, i: number) {
  const by: Neighbours = {};
  if (town.edition < 5) return by;
  for (const j of town.grid[i].near) {
    const c = town.cells[j];
    if (!c || c.rail) continue;
    if (HOMES.has(c.kind)) by.home = 1;
    if (['pine', 'fir', 'treehouse', 'xmastree', 'alpine'].includes(c.kind)) by.tree = 1;
    if (['pond', 'hut', 'ship', 'castle', 'aurora', 'igloo', 'canal'].includes(c.kind)) by.ice = 1;
    if (['lamp', 'xmastree', 'balloon', 'carousel', 'bonfire', 'lanterns', 'skilift'].includes(c.kind)) by.light = 1;
  }
  if (town.cells[i]!.kind === 'icearch') by.ice = 1;
  return by;
}
export function tracks(b: Builder, town: Town) {
  const {
      grid,
      cells,
      land,
      look: { track },
    } = town,
    peak = (i: number) => land.kind[i] === 'peak';
  const lay = (pts: V2[], gold: boolean, legs: boolean, h: (f: number) => number = () => 0) => {
    const L = line(pts),
      n = Math.max(1, Math.round(L.L / 0.27)),
      col = gold ? '#ffcf5a' : '#8f959d',
      at = (s: number, o: number): [number, number, V2] => {
        const p = L.at(s),
          d = L.dir(Math.max(0.04, Math.min(L.L - 0.04, s)), 0.04);
        return [p[0] + d[1] * o, p[1] - d[0] * o, d];
      };
    for (let i = 0; i < n; i++) {
      const [x, z, d] = at(((i + 0.5) * L.L) / n, 0);
      b.at(x, h((i + 0.5) / n), z, () => b.box(0, 0, 0, 0.6, 0.05, 0.13, '#6b4a36'), {
        ry: Math.atan2(d[0], d[1]),
        rx: -Math.atan2(h((i + 1) / n) - h(i / n), L.L / n),
      });
    }
    for (const o of [-0.18, 0.18])
      for (let i = 0; i < n; i++) {
        const p = at((i * L.L) / n, o),
          q = at(((i + 1) * L.L) / n, o);
        b.bar([p[0], 0.08 + h(i / n), p[1]], [q[0], 0.08 + h((i + 1) / n), q[1]], 0.045, col, MAT.metal);
      }
    if (legs)
      for (const o of [-0.3, 0.3])
        for (let i = 0; i <= 8; i++) {
          const p = at((i * L.L) / 8, o),
            H = h(i / 8),
            G = h((i + 1) / 8);
          b.bar([p[0], H + 0.02, p[1]], [p[0], -0.6, p[1]], 0.07, WOOD, MAT.bare);
          b.bar([p[0], H + 0.02, p[1]], [p[0], H + 0.3, p[1]], 0.035, RED, MAT.bare);
          if (i < 8) {
            const q = at(((i + 1) * L.L) / 8, o);
            b.bar([p[0], H + 0.3, p[1]], [q[0], G + 0.3, q[1]], 0.035, RED, MAT.bare);
            b.bar([p[0], H, p[1]], [q[0], G - 0.01, q[1]], 0.08, '#8a5a38', MAT.bare);
            b.bar([p[0], -0.5, p[1]], [q[0], -0.05, q[1]], 0.035, WOOD, MAT.bare);
          }
        }
  };
  // Stone arches under a stretch of track: one over the middle of the plot, to walk through, and half of one at each side,
  // to meet the next. Where the track is low, or has nothing to meet, the wall is solid. `by` is who lives next door.
  const W = 0.4,
    PIER = 0.045,
    viaduct = (
      pts: V2[],
      h: (f: number) => number,
      foot: number,
      { solid = false, ends = [0, 0], by = {}, thin = false, gold = false, others = [] }: Arches = {},
    ) => {
      const L = line(pts),
        spot = (f: number, o: number) => {
          const s = f * L.L,
            p = L.at(s),
            d = L.dir(Math.max(0.04, Math.min(L.L - 0.04, s)), 0.04);
          return [p[0] + d[1] * o, p[1] - d[0] * o, Math.atan2(d[0], d[1])];
        },
        half = 0.25 - PIER;
      const free = (f: number, o: number) => {
        if (!others.length) return true;
        const [x, z] = spot(f, o);
        return others.every((l) => l.every((p) => Math.hypot(p[0] - x, p[1] - z) > W + 0.02));
      }; // no parapet across the other line where two meet
      const wall = (f: number) => solid || h(f) < 0.5,
        under = (f: number, pier: boolean) => {
          if (pier || wall(f)) return foot;
          const x = Math.min(1, Math.min(f, Math.abs(f - 0.5), 1 - f) / half);
          return h(f) - 0.13 - (thin ? 0 : 0.42 * (1 - Math.sqrt(1 - x * x)));
        };
      const run = (a: number, b: number, n: number, pier: boolean) =>
          [...Array(n)].map((_, i): [number, number, boolean] => [
            a + ((b - a) * i) / n,
            a + ((b - a) * (i + 1)) / n,
            pier,
          ]),
        V3 = (f: number, o: number, y: number): V3 => {
          const p = spot(f, o);
          return [p[0], y, p[1]];
        };
      const bits = [
        ...run(0, half, 6, ends[0] === 2),
        ...run(half, 0.25 + PIER, 1, true),
        ...run(0.25 + PIER, 0.75 - PIER, 12, false),
        ...run(0.75 - PIER, 1 - half, 1, true),
        ...run(1 - half, 1, 6, ends[1] === 2),
      ];
      bits.forEach(([f, g, pier], i) => {
        const a = under(f + 1e-4, pier),
          c = under(g - 1e-4, pier),
          A = h(f),
          C = h(g),
          col = mix('#a89e98', '#8b828a', (i * 0.37) % 1),
          dark = '#6e666c';
        if (wall(f) && wall(g) && !solid && foot > -0.5) {
          // low down it is only a bank of snow
          const w = W * 1.2,
            out = (y: number) => w + Math.max(0, y) * 0.85 + 0.06;
          b.quad(V3(f, -w, A), V3(g, -w, C), V3(g, w, C), V3(f, w, A), SNOW);
          for (const s of [-1, 1]) {
            b.quad(V3(f, s * w, A), V3(g, s * w, C), V3(g, s * out(C), foot), V3(f, s * out(A), foot), SNOW);
            for (const [q, y, on] of [
              [f, A, f > 0 && !wall(f - 0.002)],
              [g, C, g < 1 && !wall(g + 0.002)],
              [f, A, f === 0],
              [g, C, g === 1],
            ] as [number, number, boolean][])
              if (on) b.tri(V3(q, s * w, y), V3(q, s * out(y), foot), V3(q, s * w, foot), '#b3a8a2', MAT.bare);
          }
          return;
        }
        for (const s of [-1, 1]) {
          const o = s * W,
            cut = (q: number, r: number) => (A - a > 0.32 ? [Math.max(a, A - 0.3), Math.max(c, C - 0.3)] : [a, c])[r];
          b.quad(V3(f, o, a), V3(g, o, c), V3(g, o, C + 0.02), V3(f, o, A + 0.02), col, MAT.bare);
          if (!pier && cut(0, 0) === a && !wall(f))
            b.bar(V3(f, o * 1.02, a + 0.02), V3(g, o * 1.02, c + 0.02), 0.05, '#c9b9a4', MAT.bare); // the ring of the arch
          if (!free((f + g) / 2, o * 1.07)) continue;
          b.quad(
            V3(f, o * 1.14, A),
            V3(g, o * 1.14, C),
            V3(g, o * 1.14, C + 0.13),
            V3(f, o * 1.14, A + 0.13),
            gold ? '#d9a53c' : '#b9aea6',
            gold ? MAT.metal : MAT.bare,
          );
          b.quad(V3(f, o, A), V3(g, o, C), V3(g, o, C + 0.13), V3(f, o, A + 0.13), '#9a9098', MAT.bare);
          b.quad(V3(f, o * 1.14, A), V3(g, o * 1.14, C), V3(g, o, C - 0.05), V3(f, o, A - 0.05), dark, MAT.bare);
          b.quad(
            V3(f, o, A + 0.13),
            V3(g, o, C + 0.13),
            V3(g, o * 1.14, C + 0.13),
            V3(f, o * 1.14, A + 0.13),
            SNOW,
            MAT.cap,
            0.05,
          );
        }
        b.quad(V3(f, -W, A), V3(g, -W, C), V3(g, W, C), V3(f, W, A), '#d9dfe8', MAT.bare);
        if (!wall(f)) b.quad(V3(f, -W, a), V3(g, -W, c), V3(g, W, c), V3(f, W, a), dark, MAT.bare);
        if (pier && !wall(f))
          for (const q of [f, g])
            b.quad(V3(q, -W, foot), V3(q, W, foot), V3(q, W, A - 0.13), V3(q, -W, A - 0.13), dark, MAT.bare);
      });
      [0, 1].forEach(
        (f) =>
          ends[f] &&
          b.quad(V3(f, -W, foot), V3(f, W, foot), V3(f, W, h(f) + 0.02), V3(f, -W, h(f) + 0.02), '#8b828a', MAT.bare),
      );
      for (const f of [0.25, 0.75])
        if (!wall(f))
          for (const s of [-1, 1]) {
            const [x, z, ry] = spot(f, s * (W + 0.03)),
              y = h(f);
            b.box(x, foot, z, 0.1, y - foot - 0.1, 0.2, '#b3a8a2', MAT.bare, 0, ry);
            b.box(x, y - 0.12, z, 0.14, 0.06, 0.26, '#c9b9a4', MAT.bare, 0, ry);
            if (by.home)
              b.at(
                x,
                y - 0.32,
                z,
                () => {
                  for (let k = 0; k < 10; k++) {
                    const a = (k / 10) * TAU;
                    b.gem(0.07, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.045, k % 3 ? GREEN : '#2f6b4f', MAT.bare);
                  }
                  b.gem(0.09, -0.09, 0, 0.045, RED, MAT.bare);
                },
                { ry: ry + (s < 0 ? Math.PI : 0) },
              );
          }
      for (const s of [-1, 1])
        for (let i = 0; i < 16; i++) {
          const f = (i + 0.5) / 16,
            [x, z] = spot(f, s * W * 1.19),
            sag = Math.abs(((f * 4) % 1) - 0.5) * 0.16,
            y = h(f) + 0.02 + sag;
          if (h(f) < 0.5 || !free(f, s * W * 1.07)) continue;
          if (by.tree) {
            const [u, v] = spot((i + 1) / 16, s * W * 1.19),
              [p, q] = spot(i / 16, s * W * 1.19),
              sg = (e: number) => h(e) + 0.02 + Math.abs(((e * 4) % 1) - 0.5) * 0.16;
            b.bar([p, sg(i / 16), q], [u, sg((i + 1) / 16), v], 0.055, i % 2 ? '#2f6b4f' : GREEN, MAT.bare);
            if (i % 4 === 0) b.gem(p, sg(i / 16), q, 0.055, RED, MAT.bare);
          }
          if (by.light) b.gem(x, y - 0.05, z, 0.045, BULBS[i % 5], MAT.bulb, (i * 0.13) % 0.9);
          if (by.ice) {
            const l = 0.1 + ((i * 7) % 5) * 0.045;
            b.cyl(x, h(f) - 0.02 - l, z, 0.002, 0.026, l, 5, '#cfeaff', MAT.ice, 0.5);
          }
        }
    };
  const portal = (x: number, z: number, n: V2, mound: number, deep = 1, y0 = 0) =>
    b.at(
      x,
      y0,
      z,
      () => {
        // a stone mouth; +z is out into the open
        const R = 0.44,
          y = 0.5,
          arc: V2[] = [
            [R, 0],
            ...[...Array(9)].map((_, i): V2 => {
              const a = (i / 8) * Math.PI;
              return [Math.cos(a) * R, y + Math.sin(a) * R];
            }),
            [-R, 0],
          ],
          big = arc.map(([p, q]): V2 => [p * 1.42, q * 1.2 + (q ? 0.02 : 0)]);
        for (let i = 0; i < arc.length - 1; i++) {
          const c = mix(STONE, '#77727a', (i * 0.37) % 1);
          b.quad([...arc[i], 0], [...arc[i + 1], 0], [...big[i + 1], 0], [...big[i], 0], c, MAT.bare);
          b.quad(
            [...big[i], 0],
            [...big[i + 1], 0],
            [...big[i + 1], -deep],
            [...big[i], -deep],
            i > 1 && i < 8 ? SNOW : c,
            i > 1 && i < 8 ? MAT.cap : MAT.bare,
            0.05,
          );
          b.quad([...arc[i], 0], [...arc[i + 1], 0], [...arc[i + 1], -0.5], [...arc[i], -0.5], '#3b3840', MAT.bare);
          b.tri([...arc[i], -0.5], [...arc[i + 1], -0.5], [0, 0.3, -0.5], '#0b0a10', MAT.bare);
          b.tri([...big[i + 1], -deep], [...big[i], -deep], [0, 0.3, -deep], c, MAT.bare);
        }
        b.gem(0, y + R * 1.42, 0.05, 0.065, '#ffd48a', MAT.bulb);
        for (const [px, py, pz, q] of y0
          ? []
          : deep < 1
            ? [
                [0.9, -0.1, -0.36, 0.4],
                [-0.9, -0.1, -0.36, 0.4],
              ]
            : [
                [0, 0, -0.56 - mound, mound],
                [1.02, -0.1, -0.75, 0.52],
                [-1.02, -0.1, -0.75, 0.52],
              ])
          b.ball(px, py, pz, q, SNOW, MAT.cap, 0, 14, 0.98); // heaped behind it, clear of the opening
      },
      { ry: Math.atan2(n[0], n[1]) },
    );
  // A raised way into the dark stands on a wall of its own.
  const plinth = (x: number, z: number, n: V2, deep: number, y: number) =>
    b.at(
      x,
      0,
      z,
      () => {
        b.box(0, -0.2, -deep / 2, 1.3, y + 0.2, deep, '#8b828a', MAT.bare);
        for (const s of [-1, 1]) {
          b.box(s * 0.66, -0.2, -0.06, 0.18, y + 0.14, 0.2, '#b3a8a2', MAT.bare);
          b.ball(s * 0.92, -0.1, -deep * 0.6, 0.45, SNOW, MAT.cap, 0, 12, 1);
        }
      },
      { ry: Math.atan2(n[0], n[1]) },
    );
  track.forEach((t, i) => {
    const { poly } = grid[i],
      gold = cells[i]!.rail === (town.edition > 4 ? 3 : 2),
      near = grid[i].near,
      by = doorstep(town, i);
    if (!peak(i))
      t.pairs.forEach(([p, q], k) => {
        const pts = town.curveOf(i, p, q),
          high = t.high?.[k],
          h = (f: number) => rise(high, f),
          off = high && (high[0] > 0.01 || high[2] > 0.01),
          low = off && t.over !== undefined,
          wet = land.kind[i] === 'river',
          stone = off && !(wet && !isUp(town, cells[i]));
        lay(pts, gold && (!low || high[0] > 0), wet && !stone, h);
        const open = (s: number | null) => (s === null || !t.sides.includes(s) ? 1 : 0);
        if (stone)
          viaduct(pts, h, wet ? -0.7 : -0.12, {
            ends: [open(p), open(q)],
            by,
            gold,
            thin: low,
            others: t.pairs.flatMap((o, n) =>
              n === k || low
                ? []
                : [line(town.curveOf(i, ...o))].map((l) => [...Array(41)].map((_, v) => l.at((l.L * v) / 40))),
            ),
          });
        if (q === null) {
          const e = pts.at(-1)!,
            f = pts.at(-2)!,
            ry = Math.atan2(e[0] - f[0], e[1] - f[1]);
          b.at(
            e[0],
            h(1),
            e[1],
            () => {
              for (const s of [-0.18, 0.18]) b.bar([s, 0, -0.1], [s, 0.34, 0], 0.06, DARK, MAT.metal);
              for (let k = 0; k < 6; k++)
                b.box(-0.275 + k * 0.11, 0.24, 0.02, 0.11, 0.15, 0.06, k % 2 ? TRIM : RED, MAT.bare);
              b.gem(0, 0.45, 0.02, 0.06, '#ff4b38', MAT.bulb);
            },
            { ry },
          );
        }
      });
    t.sides.forEach((s) => {
      const m = sideMid(poly, s),
        n = sideIn(poly, s),
        j = grid[i].near[s],
        k0 = t.pairs.findIndex((p) => p.includes(s)),
        y = t.high?.[k0]?.[t.pairs[k0][0] === s ? 0 : 2] ?? 0,
        h = () => y,
        up = (pts: V2[]) => y && viaduct(pts, h, -0.12, { solid: true, gold });
      if (s === t.exit && j < 0) {
        if (!peak(i)) {
          const k = portalAt(town) - Math.hypot(...m),
            e: V2 = [m[0] - n[0] * k, m[1] - n[1] * k];
          if (k > 0.05) {
            lay([m, e], gold, false, h);
            up([m, e]);
          }
          const deep = town.edition < 4 ? 1 : 0.6;
          if (y) plinth(e[0], e[1], n, deep, y);
          portal(e[0], e[1], n, 0.8, deep, y);
        }
      } else if (!peak(i) && peak(j)) {
        // snow and rock heaped over the back of it, up against the slope
        const r = rng(i * 7 + s),
          P: V2 = [m[0] + n[0] * 0.3, m[1] + n[1] * 0.3];
        if (y) plinth(...P, n, 1, y);
        portal(...P, n, 1.05, 1, y);
        b.at(
          P[0],
          y,
          P[1],
          () => {
            for (const k of [-1, 1]) rock(b, r, k * 0.86, -0.2, 0.26, 0.5, -0.1);
            rock(b, r, 0.25, -1.5, 0.4, 0.75, 0.55);
          },
          { ry: Math.atan2(n[0], n[1]) },
        );
      }
    });
  });
}
