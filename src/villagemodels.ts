// What stands in A Village by Midnight. A prototype: see the pull request it came with.
// Houses with curved tiles, bamboo, peach trees and paddies, out of the same few shapes as the town. Each draws around its own origin, on y = 0.
import { MAT, mix, trs } from './mesh.ts';
import {
  MODELS,
  inset,
  V,
  mid,
  pick,
  windowAt,
  spun,
  facing,
  person,
  bench,
  TAU,
  TRIM,
  WOOD,
  DARK,
  GOLD,
  STONE,
} from './models.ts';
import { along, aside, siding } from './outdoors.ts';
import { rng } from './grid.ts';
import { line, sideIn, sideMid, WATERLINE } from './land.ts';
import { PORTAL } from './rail.ts';
import { FIELDS, ROADS } from './village.ts';
import type { Rand, V2 } from './grid.ts';
import type { Builder, Colour, V3 } from './mesh.ts';
import type { Ctx, Model } from './models.ts';
import type { Town } from './town.ts';

export const TILE = '#a5492f',
  RED = '#c8281e',
  MUD = '#9a7448',
  EARTH = '#c39a63',
  LEAF = '#4f9440',
  BAMBOO = '#86a83f',
  CANE = '#b9a04e',
  WALLS = ['#ecd9ae', '#f0e2c4', '#e3c184', '#e9cf9a', '#d9b98a'],
  PINK = '#f48fa9',
  WET = '#8fbfc0',
  WATER = WATERLINE / 1.17;

// ---------- the pieces ----------
// A tiled roof: two slopes that sag towards the eaves, with the four corners turned up. `hip` pulls the ridge in from the ends.
export function roof(
  m: Builder,
  w: number,
  d: number,
  y: number,
  h: number,
  { col = TILE, hip = 0.12, curl = 0.16, n = 12 }: { col?: string; hip?: number; curl?: number; n?: number } = {},
) {
  const V_ = [0, 0.3, 0.62, 1],
    at = (s: number, u: number, v: number): V3 => [
      (u * w * (1 - hip * v)) / 2,
      y + h * v ** 1.35 + curl * Math.abs(u) ** 5 * (1 - v) ** 2,
      (s * d * (1 - v)) / 2,
    ];
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const [a, b] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
        m.quad(
          at(s, a, V_[k]),
          at(s, b, V_[k]),
          at(s, b, V_[k + 1]),
          at(s, a, V_[k + 1]),
          i % 2 ? col : mix(col, '#5d2418', 0.28),
          MAT.bare,
        );
      }
  for (const u of [-1, 1]) {
    const under: V3 = [u * w * 0.5 * (1 - hip) * 0.98, y, 0];
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++)
        m.tri(at(s, u, V_[k]), at(s, u, V_[k + 1]), under, mix(WALLS[0], col, 0.35), MAT.bare);
    m.ball(...at(1, u, 1), 0.055, mix(col, '#5d2418', 0.5), MAT.bare, 0, 6);
  }
  m.bar(at(1, -1, 1), at(1, 1, 1), 0.085, mix(col, '#5d2418', 0.5), MAT.bare);
  m.quad(
    [-w / 2, y - 0.01, -d / 2],
    [w / 2, y - 0.01, -d / 2],
    [w / 2, y - 0.01, d / 2],
    [-w / 2, y - 0.01, d / 2],
    WOOD,
    MAT.bare,
  );
}
export function lamp(m: Builder, x: number, y: number, z: number, s = 1, col: Colour = '#ff4a2a') {
  m.bar([x, y + 0.2 * s, z], [x, y + 0.1 * s, z], 0.012, DARK, MAT.bare);
  m.cyl(x, y + 0.08 * s, z, 0.05 * s, 0.045 * s, 0.03 * s, 7, GOLD, MAT.metal);
  m.ball(x, y, z, 0.11 * s, col, MAT.bulb, 0, 9, 0.84);
  m.cyl(x, y - 0.11 * s, z, 0.045 * s, 0.05 * s, 0.03 * s, 7, GOLD, MAT.metal);
  m.cyl(x, y - 0.22 * s, z, 0.008, 0.026 * s, 0.11 * s, 5, RED, MAT.bare);
}
export function string(m: Builder, a: V3, b: V3, n: number, sag = 0.16, s = 0.62) {
  const at = (t: number): V3 => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
    a[2] + (b[2] - a[2]) * t,
  ];
  for (let i = 0; i <= n; i++) {
    m.bar(at(i / (n + 1)), at((i + 1) / (n + 1)), 0.012, DARK, MAT.bare);
    if (i)
      lamp(m, at(i / (n + 1))[0], at(i / (n + 1))[1] - 0.17 * s, at(i / (n + 1))[2], s, i % 2 ? '#ff4a2a' : '#ffb03c');
  }
}
export function clump(m: Builder, r: Rand, x: number, z: number, y: number, h: number, n = 4) {
  // bamboo, leaning out from one foot
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      lean = 0.1 + r() * 0.16,
      H = h * (1.5 + r() * 0.8),
      top: V3 = [x + Math.cos(a) * lean * H, y + H, z + Math.sin(a) * lean * H],
      base: V3 = [x + Math.cos(a) * 0.05, y, z + Math.sin(a) * 0.05];
    m.bar(base, top, 0.035 + h * 0.02, i % 2 ? CANE : BAMBOO, MAT.bare);
    for (let k = 0; k < 9; k++) {
      const t = 0.36 + k * 0.08,
        b = r() * TAU,
        l = h * (0.42 + r() * 0.2),
        p = base.map((v, j) => v + (top[j] - v) * t) as V3;
      m.tri(
        p,
        [p[0] + Math.cos(b) * l, p[1] - l * 0.3, p[2] + Math.sin(b) * l],
        [p[0] + Math.cos(b + 0.55) * l * 0.7, p[1] + l * 0.12, p[2] + Math.sin(b + 0.55) * l * 0.7],
        k % 2 ? LEAF : '#7fae45',
        MAT.bare,
      );
    }
  }
}
export function tree(
  m: Builder,
  r: Rand,
  x: number,
  z: number,
  s: number,
  {
    leaf = LEAF,
    dots = null,
    fruit = null,
    y = 0,
  }: { leaf?: Colour; dots?: Colour | null; fruit?: Colour | null; y?: number } = {},
) {
  const tips: V3[] = [];
  m.at(
    x,
    y,
    z,
    () => {
      m.cyl(0, 0, 0, 0.075, 0.05, 0.42, 7, '#6b4630', MAT.bare);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + r(),
          d = 0.22 + r() * 0.16,
          tip: V3 = [Math.cos(a) * d, 0.72 + r() * 0.32, Math.sin(a) * d];
        m.bar([0, 0.36, 0], tip, 0.035, '#6b4630', MAT.bare);
        tips.push(tip);
      }
      tips.push([0, 1.08, 0]);
      for (const t of tips) {
        m.ball(...t, 0.2 + r() * 0.07, mix(leaf, '#ffffff', r() * 0.18), MAT.bare, 0, 8, 0.85);
        for (let k = 0; k < (dots || fruit ? 6 : 0); k++) {
          const a = r() * TAU,
            e = r() * 1.6 - 0.5,
            q = 0.235;
          m.gem(
            t[0] + Math.cos(a) * Math.cos(e) * q,
            t[1] + Math.sin(e) * q * 0.9,
            t[2] + Math.sin(a) * Math.cos(e) * q,
            fruit ? 0.042 : 0.03,
            (dots ?? fruit)!,
            MAT.bare,
          );
        }
      }
    },
    { s },
  );
  return tips.map((t): V3 => [x + t[0] * s, y + t[1] * s, z + t[2] * s]);
}
export function banana(m: Builder, r: Rand, x: number, z: number, h = 0.7) {
  m.cyl(x, 0, z, 0.055, 0.04, h * 0.6, 6, '#9bab55', MAT.bare);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + r() * 0.5,
      l = 0.42 + r() * 0.12,
      c = Math.cos(a),
      s = Math.sin(a);
    m.quad(
      [x, h * 0.58, z],
      [x + c * l * 0.55 - s * 0.09, h * 0.95, z + s * l * 0.55 + c * 0.09],
      [x + c * l, h * 0.68, z + s * l],
      [x + c * l * 0.55 + s * 0.09, h * 0.95, z + s * l * 0.55 - c * 0.09],
      i % 2 ? '#6fae3e' : LEAF,
      MAT.bare,
    );
  }
}
export const yard = (m: Builder, ctx: Ctx, col: Colour = EARTH, by = 0.12) =>
  m.poly(inset(ctx.poly, by), 0.025, col, MAT.bare);
export function jar(m: Builder, x: number, z: number, s = 1) {
  m.at(
    x,
    0,
    z,
    () =>
      m.lathe(
        [
          [0.07, 0],
          [0.13, 0.1],
          [0.12, 0.2],
          [0.075, 0.25],
          [0.09, 0.28],
        ],
        9,
        '#8a5234',
        MAT.bare,
      ),
    { s },
  );
}
export function pot(m: Builder, r: Rand, x: number, z: number, col: Colour, s = 1) {
  m.at(
    x,
    0,
    z,
    () => {
      m.cyl(0, 0, 0, 0.08, 0.12, 0.15, 8, '#3f6f9a', MAT.bare);
      m.ball(0, 0.26, 0, 0.13, '#4c8a3c', MAT.bare, 0, 7, 0.85);
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU,
          e = r() * 1.3;
        m.gem(
          Math.cos(a) * Math.cos(e) * 0.14,
          0.26 + Math.sin(e) * 0.12,
          Math.sin(a) * Math.cos(e) * 0.14,
          0.034,
          col,
          MAT.bare,
        );
      }
    },
    { s },
  );
}
// One storey: walls, a red door, shutters and a floor to sit on outside. It faces +z.
function storey(
  m: Builder,
  r: Rand,
  w: number,
  d: number,
  y: number,
  h: number,
  wall: Colour,
  { door = true, couplets = false }: { door?: boolean; couplets?: boolean } = {},
) {
  m.box(0, y, 0, w, h, d, wall, MAT.bare);
  m.box(0, y, 0, w + 0.06, 0.07, d + 0.06, '#b0703f', MAT.bare);
  for (const s of [-1, 1]) for (const z of [-1, 1]) m.box((s * w) / 2, y, (z * d) / 2, 0.065, h, 0.065, WOOD, MAT.bare);
  if (door) {
    m.box(0, y, d / 2, 0.44, 0.66, 0.05, WOOD, MAT.bare);
    for (const s of [-1, 1])
      m.box(s * 0.1, y + 0.02, d / 2 + 0.02, 0.185, 0.6, 0.045, couplets ? '#a31b16' : '#9c5a2e', MAT.bare);
    if (couplets) {
      for (const s of [-1, 1]) {
        m.box(s * 0.31, y + 0.12, d / 2 + 0.01, 0.1, 0.54, 0.03, '#e0261b', MAT.bare);
        for (let k = 0; k < 4; k++)
          m.box(s * 0.31, y + 0.18 + k * 0.12, d / 2 + 0.03, 0.045, 0.06, 0.01, '#ffd257', MAT.bare);
      }
      m.box(0, y + 0.68, d / 2 + 0.01, 0.5, 0.1, 0.03, '#e0261b', MAT.bare);
      m.at(0, y + 0.38, d / 2 + 0.05, () => m.box(0, -0.06, 0, 0.12, 0.12, 0.015, '#ffcf4a', MAT.bare), {
        rz: Math.PI / 4,
      });
    }
  }
  for (const s of [-1, 1])
    m.at(s * w * 0.36, y + h * 0.52, d / 2 + 0.005, () => windowAt(m, r, 0.22, 0.27, { cross: true }));
  for (const s of [-1, 1])
    m.at((s * w) / 2, y + h * 0.52, 0, () => windowAt(m, r, 0.24, 0.27, { shut: '#8a5a34' }), {
      ry: (s * Math.PI) / 2,
    });
  m.at(0, y + h * 0.52, -d / 2, () => windowAt(m, r, 0.26, 0.26, {}), { ry: Math.PI });
}
export function house(
  m: Builder,
  ctx: Ctx,
  { n = ctx.n, z = -0.2, w = 1.36, red = false }: { n?: number; z?: number; w?: number; red?: boolean } = {},
) {
  const { r, q } = ctx,
    wall = pick(q, WALLS),
    two = n > 1,
    d = 0.86,
    h = 0.74,
    col = pick(q, [TILE, '#9c4430', '#b05a38']);
  m.box(0, 0, z + 0.1, w + 0.22, 0.09, d + 0.42, '#b98f66', MAT.bare);
  m.at(0, 0, z, () => {
    storey(m, r, w, d, 0.09, h, wall, { couplets: red });
    if (two) {
      roof(m, w + 0.34, d + 0.42, h + 0.09, 0.26, { col });
      storey(m, r, w * 0.78, d * 0.78, h + 0.2, h * 0.82, wall, { door: false });
      roof(m, w * 0.78 + 0.34, d * 0.78 + 0.4, h * 1.82 + 0.2, 0.42, { col });
    } else roof(m, w + 0.34, d + 0.44, h + 0.09, 0.52, { col });
    for (const s of [-1, 1])
      m.bar([s * w * 0.46, 0.09, d / 2 + 0.2], [s * w * 0.46, h + 0.1, d / 2 + 0.2], 0.045, WOOD, MAT.bare);
    if (red) for (const s of [-1, 1]) lamp(m, s * 0.36, h - 0.1, d / 2 + 0.22, 0.95);
  });
  ctx.light(0, z + 0.7, '#ffb060', red ? 2.1 : 1.6, red ? 1.15 : 0.75);
  ctx.smoke(w * 0.3, (two ? h * 1.82 + 0.45 : h + 0.5) + 0.1, z - 0.2, 'smoke');
  ctx.top = two ? 2.05 : 1.35;
}
// A field under water, between low banks that stop where the next field begins.
export function field(
  m: Builder,
  ctx: Ctx,
  {
    deep = false,
    rice = true,
    skip = () => false,
  }: { deep?: boolean; rice?: boolean; skip?: (x: number, z: number) => boolean } = {},
) {
  const P = inset(
      ctx.poly,
      ctx.sides.map((s) => (s.water ? -0.005 : 0.13)),
    ),
    { q } = ctx;
  m.poly(P, 0.05, deep ? '#5f9fae' : WET, MAT.water);
  P.forEach((a, i) => {
    const b = P[(i + 1) % 4];
    if (ctx.sides[i].water) return;
    m.bar(V(a, 0.05), V(b, 0.05), 0.15, MUD, MAT.bare);
    for (let k = 0; k < 7; k++) {
      const p = mid(a, b, (k + q()) / 7);
      m.cyl(p[0], 0.1, p[1], 0.04, 0, 0.08 + q() * 0.06, 4, LEAF, MAT.bare);
    }
  });
  if (!rice) return;
  const N = 7;
  for (let i = 0; i < N; i++)
    for (let k = 0; k < N; k++) {
      const p = mid(
        mid(P[0], P[1], (i + 0.6) / (N + 0.2)),
        mid(P[3], P[2], (i + 0.6) / (N + 0.2)),
        (k + 0.6) / (N + 0.2),
      );
      if (skip(p[0], p[1])) continue;
      const h = 0.17 + q() * 0.08;
      for (let j = 0; j < 3; j++) {
        const a = j * 2.1 + q();
        m.tri(
          [p[0] - 0.02, 0.05, p[1]],
          [p[0] + 0.02, 0.05, p[1]],
          [p[0] + Math.cos(a) * 0.065, 0.05 + h, p[1] + Math.sin(a) * 0.065],
          j ? '#6fae3e' : '#93c255',
          MAT.bare,
        );
      }
    }
}
// The road itself is laid in one piece by `lanes`. What lies beside it comes from next door.
export function road(m: Builder, ctx: Ctx, bare = true) {
  ctx.top = 0.15;
  if (bare) return;
  let stone = false;
  const { q } = ctx,
    used = (x: number, z: number, room: number) =>
      ctx.track.some((t) => t.some((p) => Math.hypot(p[0] - x, p[1] - z) < room));
  ctx.sides.forEach((side, k) => {
    const a = ctx.poly[k],
      b = ctx.poly[(k + 1) % 4],
      kind = side.kind ?? '',
      ry = Math.atan2(-(a[0] + b[0]), -(a[1] + b[1]));
    for (const f of [0.28, 0.72]) {
      const [x, z] = mid(a, b, f).map((v) => v * 0.78),
        left = f < 0.5;
      if (used(x, z, 0.5)) continue;
      m.at(
        x,
        0,
        z,
        () => {
          if (FIELDS.has(kind)) {
            if (left) {
              // rice spread out to dry, and a rake
              m.box(0, 0.005, 0, 0.46, 0.022, 0.34, '#c9ad68', MAT.bare);
              m.box(0, 0.02, 0, 0.4, 0.022, 0.28, '#f0bd3c', MAT.bare);
              m.bar([-0.1, 0.05, 0.1], [0.2, 0.05, -0.16], 0.02, WOOD, MAT.bare);
            } else
              for (let i = 0; i < 3; i++)
                m.at(i * 0.11 - 0.11, 0, (i % 2) * 0.08, () => {
                  m.cyl(0, 0, 0, 0.075, 0.03, 0.13, 7, '#d9a63a', MAT.bare);
                  m.cyl(0, 0.13, 0, 0.03, 0.1, 0.13, 7, '#f3c94c', MAT.bare);
                });
          } else if (['vmarket', 'vfloating', 'vflowermarket', 'vnightmarket'].includes(kind))
            for (let i = 0; i < 2; i++) {
              m.cyl(i * 0.2 - 0.1, 0, i * 0.07, 0.08, 0.11, 0.1, 9, '#c9a05a', MAT.bare);
              for (let n = 0; n < 5; n++)
                m.ball(
                  i * 0.2 - 0.1 + Math.cos(n * 1.26) * 0.055,
                  0.12,
                  i * 0.07 + Math.sin(n * 1.26) * 0.055,
                  0.042,
                  i === +left ? '#f6a82a' : '#e0463a',
                  MAT.bare,
                  0,
                  6,
                );
            }
          else if (['vlantern', 'vdrums', 'vgoat', 'vneu'].includes(kind)) {
            if (!left) return;
            m.bar([0, 0, 0], [0, 0.92, 0], 0.045, '#8f1f1c', MAT.bare);
            m.bar([0, 0.88, 0], [0, 0.88, 0.22], 0.03, '#8f1f1c', MAT.bare);
            lamp(m, 0, 0.64, 0.2, 1);
            ctx.light(x, z, '#ff8f48', 1.5, 0.9);
          } else if (side.home || ['vpagoda', 'vtower', 'vbell'].includes(kind)) {
            if (left) pot(m, q, 0, 0, '#f6a82a');
            else m.at(0, 0, 0, () => bench(m, 0, 0, 0));
          } else if (kind === 'vbamboo' || kind === 'vpeach') {
            if (left) clump(m, q, 0, 0, 0, 0.34, 3);
          } else if (!kind && left && !stone) {
            // a kilometre stone: white, with a red head
            stone = true;
            m.box(0, 0, 0, 0.2, 0.2, 0.1, '#f4efe2', MAT.bare);
            m.at(0, 0.2, 0, () => m.cyl(0, -0.05, 0, 0.1, 0.1, 0.1, 14, '#d8342a', MAT.bare), { rx: Math.PI / 2 });
            for (const e of [-1, 1]) m.box(0, 0.08, e * 0.052, 0.1, 0.05, 0.005, DARK, MAT.bare);
          } else if (q() < 0.5) {
            m.ball(0, 0.03, 0, 0.07 + q() * 0.05, '#a59a88', MAT.bare, 0, 7, 0.7);
            m.cyl(0.12, 0, 0.05, 0.05, 0, 0.14, 4, LEAF, MAT.bare);
          }
        },
        { ry },
      );
    }
  });
}
// A dirt road from plot to plot: two ruts where the wheels go, grass between them, and ragged edges. Over the river it is a bridge of planks.
export function lanes(b: Builder, town: Town) {
  const { grid, cells, land } = town;
  const lay = (pts: V2[], y: number, [from, to]: [boolean, boolean] = [false, false], ends = false) => {
    // where it peters out it gets narrower, and sinks into the grass
    const L = line(pts),
      r = rng(Math.round(Math.abs(pts[0][0] * 131 + pts[0][1] * 977) * 10)),
      n = Math.max(2, Math.round(L.L / 0.13)),
      across = [-0.56, -0.43, -0.31, -0.13, 0.13, 0.31, 0.43, 0.56],
      cols = ['#b58d56', '#c69c63', '#b88c53', '#c4a065', '#b88c53', '#c69c63', '#b58d56'],
      rows = [...Array(n + 1)].map((_, i) => {
        const s = (L.L * i) / n,
          p = L.at(s),
          d = L.dir(Math.max(0.04, Math.min(L.L - 0.04, s)), 0.04),
          e = Math.min(1, from ? s / 0.5 : 1, to ? (L.L - s) / 0.5 : 1),
          slim = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2));
        return across.map((o, k): V3 => {
          const edge = k < 2 || k > 5,
            w = o * (edge ? 1 + 0.11 * Math.sin(p[0] * 7.3 + p[1] * 5.1 + (o > 0 ? 2 : 0)) : 1),
            x = p[0] + d[1] * w * slim,
            z = p[1] - d[0] * w * slim,
            deep = k === 0 || k === 7 ? -y - 0.02 : k === 2 || k === 5 ? -0.014 : 0;
          return [x, y * Math.min(1, e * 2) + deep * Math.min(1, e * 2), z];
        });
      });
    rows.slice(1).forEach((row, i) => {
      for (let k = 0; k < 7; k++) b.quad(rows[i][k], row[k], row[k + 1], rows[i][k + 1], cols[k], MAT.bare);
      // grass in patches down the middle and along the edges, and here and there a stone
      const grow = (from: V3, to: V3, f: number, col: Colour) =>
          b.cyl(
            from[0] + (to[0] - from[0]) * f,
            from[1] - 0.01,
            from[2] + (to[2] - from[2]) * f,
            0.045,
            0.01,
            0.06 + r() * 0.07,
            4,
            col,
            MAT.bare,
          ),
        green = () => pick(r, ['#86a84c', '#6f9a3f', '#9ab85a']);
      if (Math.sin(row[3][0] * 3.7 + row[3][2] * 4.3) > 0.1)
        for (let k = 0; k < 2; k++) if (r() < 0.75) grow(rows[i][3], row[4], r(), green());
      for (const k of [1, 5]) if (r() < 0.45) grow(rows[i][k], row[k + 1], r(), green());
      if (r() < 0.1) b.ball(row[5][0], row[5][1], row[5][2], 0.03 + r() * 0.03, '#a59a88', MAT.bare, 0, 6, 0.6);
    });
    if (ends) b.cyl(pts.at(-1)![0], -0.02, pts.at(-1)![1], 0.47, 0.4, y + 0.02, 14, '#c89f66', MAT.bare);
  };
  const planks = (pts: V2[]) => {
    const L = line(pts),
      n = Math.max(4, Math.round(L.L / 0.15)),
      at = (s: number, o: number, y: number): V3 => {
        const p = L.at(s),
          d = L.dir(Math.max(0.04, Math.min(L.L - 0.04, s)), 0.04);
        return [p[0] + d[1] * o, y, p[1] - d[0] * o];
      };
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * L.L) / n,
        d = L.dir(Math.max(0.04, Math.min(L.L - 0.04, s)), 0.04),
        p = at(s, 0, 0);
      b.box(
        p[0],
        0,
        p[2],
        0.98 + ((i * 0.37) % 0.08),
        0.05,
        (L.L / n) * 0.9,
        i % 3 ? '#a9793f' : '#8f6434',
        MAT.bare,
        0,
        Math.atan2(d[0], d[1]),
      );
    }
    const posts = Math.max(2, Math.round(L.L / 0.5));
    for (const o of [-0.5, 0.5])
      for (let i = 0; i <= posts; i++) {
        const s = (i * L.L) / posts;
        b.bar(at(s, o, -0.65), at(s, o, 0.34), 0.055, CANE, MAT.bare);
        if (i < posts)
          for (const y of [0.16, 0.31]) b.bar(at(s, o, y), at(((i + 1) * L.L) / posts, o, y), 0.035, BAMBOO, MAT.bare);
      }
  };
  // The road leaves between two clumps of bamboo, and whoever is on it is lost to sight there.
  const leaves = (e: V2, n: V2, r: Rand, y: number) => {
    for (const s of [-1, 1])
      for (const [side, back, h] of [
        [0.72, -0.1, 0.5],
        [0.58, -0.5, 0.62],
      ]) {
        const x = e[0] + n[1] * s * side + n[0] * back,
          z = e[1] - n[0] * s * side + n[1] * back;
        clump(b, r, x, z, y, h, 5);
      }
  };
  town.look.track.forEach((t, i) => {
    const wet = land.kind[i] === 'river',
      y = cells[i]!.kind === 'vcauseway' ? 0.085 : 0.045,
      // nothing beyond that side but grass
      ends = (s: number | null) => {
        const j = s === null ? -1 : grid[i].near[s];
        return j >= 0 && !cells[j];
      };
    t.pairs.forEach(([p, q], k) => {
      const pts = town.curveOf(i, p, q),
        on = (s: number | null): V2[] => {
          // a few steps on into the grass
          if (!ends(s)) return [];
          const m = sideMid(grid[i].poly, s!),
            n = sideIn(grid[i].poly, s!);
          return [[m[0] - n[0] * 0.36, m[1] - n[1] * 0.36]];
        };
      if (wet) planks(pts);
      else lay([...on(p), ...pts, ...on(q)], y + k * 0.003, [ends(p), ends(q)], q === null);
    });
    for (const s of t.sides) {
      if (grid[i].near[s] >= 0) continue;
      const m = sideMid(grid[i].poly, s),
        n = sideIn(grid[i].poly, s),
        k = PORTAL - Math.hypot(...m),
        e: V2 = [m[0] - n[0] * k, m[1] - n[1] * k];
      if (k > 0.05) lay([m, e], y);
      leaves(e, n, rng(i * 7 + s), 0);
    }
  });
}
// Both sides of the road, every so often.
function verge(ctx: Ctx, off: number, at: number[], fn: (x: number, z: number, ry: number, k: number) => void) {
  const t = ctx.track[0];
  if (!t) return;
  at.forEach((f, k) => {
    for (const s of [-1, 1]) {
      const p = along(t, f),
        x = p.x + p.d[1] * off * s,
        z = p.z - p.d[0] * off * s;
      if (ctx.track.every((u, j) => !j || u.every((q) => Math.hypot(q[0] - x, q[1] - z) > 0.42))) fn(x, z, p.ry, k);
    }
  });
}
export function stall(
  m: Builder,
  r: Rand,
  x: number,
  z: number,
  ry: number,
  col: string,
  goods: 'flowers' | 'fruit' | 'cakes' | 'red',
) {
  m.at(
    x,
    0,
    z,
    () => {
      m.box(0, 0.22, 0, 0.56, 0.06, 0.34, '#b9824c', MAT.bare);
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          m.bar([s * 0.25, 0, e * 0.14], [s * 0.25, 0.78 - (e > 0 ? 0.1 : 0), e * 0.14], 0.03, CANE, MAT.bare);
      for (let i = 0; i < 6; i++)
        m.quad(
          [-0.34 + i * 0.113, 0.69, 0.26],
          [-0.227 + i * 0.113, 0.69, 0.26],
          [-0.227 + i * 0.113, 0.86, -0.22],
          [-0.34 + i * 0.113, 0.86, -0.22],
          i % 2 ? '#fff3dc' : col,
          MAT.bare,
        );
      for (let i = 0; i < 8; i++) {
        const gx = -0.22 + (i % 4) * 0.147,
          gz = i > 3 ? 0.08 : -0.06;
        if (goods === 'flowers') {
          m.bar([gx, 0.28, gz], [gx + (r() - 0.5) * 0.1, 0.5, gz], 0.014, '#6b4630', MAT.bare);
          for (let k = 0; k < 4; k++)
            m.gem(
              gx + (r() - 0.5) * 0.12,
              0.42 + r() * 0.14,
              gz + (r() - 0.5) * 0.08,
              0.03,
              i % 2 ? PINK : '#ffd02e',
              MAT.bare,
            );
        } else if (goods === 'fruit')
          m.ball(gx, 0.32, gz, 0.05, pick(r, ['#f6942a', '#e9c02e', '#6fae3e', '#d8402c']), MAT.bare, 0, 6);
        else if (goods === 'cakes') m.box(gx, 0.28, gz, 0.1, 0.06, 0.1, '#4c8a3c', MAT.bare);
        else m.box(gx, 0.28, gz, 0.07, 0.015, 0.11, i % 2 ? RED : '#e9b44c', MAT.bare);
      }
    },
    { ry },
  );
}
export function lion(m: Builder, x: number, z: number, ry: number) {
  // the stone one, that sits beside a gate
  m.at(
    x,
    0,
    z,
    () => {
      m.box(0, 0, 0, 0.2, 0.12, 0.24, STONE, MAT.bare);
      m.ball(0, 0.22, -0.02, 0.1, '#b3aea4', MAT.bare, 0, 7, 1.15);
      m.ball(0, 0.37, 0.04, 0.085, '#b3aea4', MAT.bare, 0, 7);
    },
    { ry },
  );
}
export function fire(m: Builder, ctx: Ctx, x: number, z: number, h = 0.34) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    m.bar(
      [x + Math.cos(a) * 0.24, 0.04, z + Math.sin(a) * 0.24],
      [x + Math.cos(a) * 0.05, 0.13, z + Math.sin(a) * 0.05],
      0.06,
      '#5a3a24',
      MAT.bare,
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    m.cyl(
      x + Math.cos(a) * 0.11,
      0.05,
      z + Math.sin(a) * 0.11,
      0.08,
      0,
      h * (0.7 + (i % 2) * 0.35),
      5,
      i % 2 ? '#ff8a2c' : '#ffc23e',
      MAT.fire,
      i / 5,
    );
  }
  ctx.light(x, z, '#ff8a3c', 2.7, 1.7, true);
  ctx.smoke(x, 0.4, z, 'spark');
}
// A level place cut into the hill, held up by a stone wall.
export function ledge(m: Builder, ctx: Ctx, w: number, d: number, col: Colour = '#b39a72') {
  if (ctx.spring) {
    // over the waterfall the land is a shelf already, and anything under this one would stand in front of the water
    m.box(0, -0.05, 0, Math.min(w, 1.2), 0.095, Math.min(d, 1), col, MAT.bare);
    return;
  }
  m.at(0, 0, 0, () => m.cyl(0, -1.6, 0, w * 0.98, w * 0.7, 1.5, 7, '#8b857a', MAT.bare), {
    s: [1, 1, d / w] as unknown as number,
  });
  m.box(0, -0.16, 0, w, 0.19, d, '#9d978a', MAT.bare);
  m.box(0, 0.0, 0, w - 0.08, 0.045, d - 0.08, col, MAT.bare);
}
export function stairs(m: Builder, ctx: Ctx, w = 0.42, n = 14, from = 0.5, to = 1.15) {
  for (let i = 0; i < n; i++) {
    const z = from + ((to - from) * i) / (n - 1),
      a = ctx.aim.ry,
      y = Math.min(0.04, ctx.ground(Math.sin(a) * z, Math.cos(a) * z));
    m.box(0, y - 0.22, z, w, 0.27, (to - from) / n + 0.03, i % 2 ? '#aaa59a' : '#99948a', MAT.bare);
  }
}
export function boat(m: Builder, L: number, w: number, col: Colour = '#8a5a34') {
  const ring = (k: number, y: number, t: number): V3 => [
    (k * w * (1 - Math.abs(t) ** 2.6)) / 2,
    y + Math.abs(t) ** 3 * 0.16,
    (t * L) / 2,
  ];
  for (let i = 0; i < 8; i++) {
    const [a, b] = [i / 4 - 1, (i + 1) / 4 - 1];
    for (const k of [-1, 1])
      m.quad(
        ring(k * 0.55, 0, a),
        ring(k * 0.55, 0, b),
        ring(k, 0.17, b),
        ring(k, 0.17, a),
        i % 2 ? col : mix(col, '#3a2416', 0.25),
        MAT.bare,
      );
    m.quad(ring(-0.8, 0.06, a), ring(0.8, 0.06, a), ring(0.8, 0.06, b), ring(-0.8, 0.06, b), '#b98a58', MAT.bare);
  }
}
// Over the river: where it is in the middle of the plot, and which way it runs.
const reach = (ctx: Ctx, t = 0.5) => along(ctx.flow!, t);
export function reeds(m: Builder, ctx: Ctx, n = 6) {
  const { q } = ctx;
  for (let i = 0; i < n; i++) {
    const a = aside(ctx, ctx.flow!, q() < 0.5 ? 0.66 : -0.66, 0.08 + q() * 0.84);
    if (q() < 0.3) m.ball(a.x, -0.07, a.z, 0.08 + q() * 0.07, STONE, MAT.bare, 0, 7, 0.7);
    else
      for (let j = 0; j < 4; j++) {
        const x = a.x + (q() - 0.5) * 0.18,
          z = a.z + (q() - 0.5) * 0.18;
        m.cyl(x, -0.1, z, 0.03, 0, 0.3 + q() * 0.22, 4, j % 2 ? LEAF : '#8fb54a', MAT.bare);
      }
  }
}
// From bank to bank, with an arch in it. Gives how high it is at each point across, from -1 to 1.
export function deck(m: Builder, half: number, w: number, high: number, col: Colour, n = 14) {
  const y = (u: number) => 0.06 + high * (1 - u * u);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1],
      x = ((a + b) / 2) * half;
    m.box(
      x,
      y((a + b) / 2) - 0.035,
      0,
      (half * 2) / n - 0.012,
      0.05,
      w,
      i % 2 ? col : mix(col, '#4a3020', 0.18),
      MAT.bare,
    );
  }
  return y;
}
export function flowers(m: Builder, r: Rand, x: number, z: number, n: number, out: number, cols: Colour[]) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      d = Math.sqrt(r()) * out,
      px = x + Math.cos(a) * d,
      pz = z + Math.sin(a) * d,
      h = 0.1 + r() * 0.1;
    m.bar([px, 0, pz], [px, h, pz], 0.014, LEAF, MAT.bare);
    m.gem(px, h, pz, 0.042, pick(r, cols), MAT.bare);
  }
}
export const grass = (m: Builder, ctx: Ctx, n: number) => {
  for (let i = 0; i < n; i++) {
    const x = (ctx.r() - 0.5) * 1.5,
      z = (ctx.r() - 0.5) * 1.5;
    for (let k = 0; k < 3; k++)
      m.cyl(
        x + k * 0.035,
        ctx.ground(x, z) - 0.02,
        z + (k % 2) * 0.03,
        0.022,
        0,
        0.1 + ctx.r() * 0.08,
        4,
        k ? '#7fae45' : LEAF,
        MAT.bare,
      );
  }
};
export const turned =
  (fn: (m: Builder, ctx: Ctx) => void): Model =>
  (m, ctx) =>
    spun(m, ctx, facing(ctx), () => fn(m, ctx));
export const uphill =
  (fn: (m: Builder, ctx: Ctx) => void): Model =>
  (m, ctx) =>
    spun(m, ctx, ctx.aim.ry, () => fn(m, ctx));
export const across =
  (fn: (m: Builder, ctx: Ctx) => void): Model =>
  (m, ctx) => {
    // the river runs along z, and the banks are at either end of x
    const c = reach(ctx);
    reeds(m, ctx, 3);
    spun(m, ctx, c.ry, (b) => b.at(0, 0, 0, () => fn(m, ctx)));
  };
export const puff = (k: number, t: number) => Math.sin(t * 1.3 + k * 2.1);

// ---------- the plots ----------
const VILLAGE: Record<string, Model> = {
  vempty: (m, ctx) => {
    grass(m, ctx, 4);
    if (ctx.q() < 0.3)
      flowers(m, ctx.q, (ctx.q() - 0.5) * 0.9, (ctx.q() - 0.5) * 0.9, 5, 0.22, ['#ffe08a', '#ffffff', PINK]);
    ctx.top = 0.1;
  },
  vedge: (m, ctx) => {
    grass(m, ctx, 6);
    const { q } = ctx,
      k = q();
    if (k < 0.3 && !ctx.sides.some((s) => ROADS.has(s.kind!))) {
      // straw, heaped round a pole
      m.at((q() - 0.5) * 0.7, 0, (q() - 0.5) * 0.7, () => {
        m.lathe(
          [
            [0.27, 0],
            [0.33, 0.22],
            [0.26, 0.5],
            [0.05, 0.78],
          ],
          10,
          '#d9b04c',
          MAT.bare,
        );
        m.bar([0, 0.6, 0], [0, 0.95, 0], 0.03, WOOD, MAT.bare);
      });
    } else if (k < 0.5) banana(m, q, (q() - 0.5) * 0.9, (q() - 0.5) * 0.9);
    ctx.top = 0.1;
  },
  vstreet: (m, ctx) => {
    yard(m, ctx, EARTH, 0.06);
    const { r } = ctx;
    for (let i = 0; i < 10; i++)
      m.box(
        (r() - 0.5) * 1.5,
        0.02,
        (r() - 0.5) * 1.5,
        0.13,
        0.014,
        0.1,
        mix(EARTH, '#8f7046', r() * 0.6),
        MAT.bare,
        0,
        r() * 3,
      );
    if (ctx.q() < 0.5) pot(m, r, 0.72, -0.72, '#f6a82a');
    ctx.top = 0.1;
  },
  vhouse: turned((m, ctx) => {
    yard(m, ctx);
    house(m, ctx);
    jar(m, -0.72, 0.05);
    if (ctx.q() < 0.5) banana(m, ctx.q, 0.78, -0.7, 0.8);
    else pot(m, ctx.r, 0.55, 0.62, '#f6a82a');
  }),
  vred: turned((m, ctx) => {
    yard(m, ctx);
    house(m, ctx, { red: true, n: ctx.n });
    for (const s of [-1, 1]) pot(m, ctx.r, s * 0.5, 0.62, '#f6a82a', 1.15);
  }),
  vgarden: turned((m, ctx) => {
    yard(m, ctx, '#8fa858');
    house(m, ctx, { n: 1, z: -0.34, w: 1.2 });
    const { r } = ctx;
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 5; i++) {
        if (!i) m.box(-0.45, 0.02, 0.4 + k * 0.16, 0.62, 0.05, 0.1, MUD, MAT.bare);
        m.ball(-0.7 + i * 0.125, 0.09, 0.4 + k * 0.16, 0.045, k % 2 ? '#8fc44a' : LEAF, MAT.bare, 0, 5);
      }
    tree(m, r, 0.55, 0.52, 0.72, { leaf: '#5d9a44', dots: '#ffd02e' });
  }),
  vdinh: turned((m, ctx) => communal(m, ctx)),
  vbanyan: turned((m, ctx) => {
    communal(m, ctx, 0.86);
    const { r } = ctx;
    m.at(0.68, 0, 0.6, () => {
      m.cyl(0, 0, 0, 0.17, 0.1, 0.75, 8, '#7a5a40', MAT.bare);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU,
          d = 0.2 + r() * 0.25;
        m.bar(
          [Math.cos(a) * d, 1.05, Math.sin(a) * d],
          [Math.cos(a) * d * 0.8, 0, Math.sin(a) * d * 0.8],
          0.02,
          '#8a6a4c',
          MAT.bare,
        );
        m.ball(
          Math.cos(a) * d * 1.3,
          1.08 + r() * 0.34,
          Math.sin(a) * d * 1.3,
          0.24,
          mix('#3f7f3a', LEAF, r()),
          MAT.bare,
          0,
          8,
          0.8,
        );
      }
      m.ball(0, 1.45, 0, 0.3, '#4a8a3e', MAT.bare, 0, 8, 0.8);
    });
    jar(m, -0.72, 0.72, 1.2);
    ctx.top = 2;
  }),
  vmarket: turned((m, ctx) => {
    yard(m, ctx, '#cfae7a', 0.05);
    const { r } = ctx,
      cols = ['#d7372a', '#2f8f83', '#e9a22e', '#4f7fb8'];
    (['flowers', 'fruit', 'cakes', 'red'] as const).forEach((g, i) =>
      stall(m, r, i % 2 ? 0.46 : -0.46, i > 1 ? 0.5 : -0.5, i > 1 ? Math.PI : 0, cols[i], g),
    );
    for (const s of [-1, 1]) m.bar([s * 0.82, 0, 0], [s * 0.82, 1.2, 0], 0.035, CANE, MAT.bare);
    string(m, [-0.82, 1.2, 0], [0.82, 1.2, 0], 5);
    tree(m, r, -0.8, 0.1, 0.5, { leaf: PINK, dots: '#fff0f2' });
    ctx.light(0, 0, '#ffa050', 2.6, 1.3);
    ctx.top = 1.15;
  }),
  vbamboo: (m, ctx) => {
    const { q } = ctx;
    for (let i = 0; i < 6; i++)
      clump(m, q, Math.cos(i * 1.05) * (i ? 0.55 : 0), Math.sin(i * 1.05) * (i ? 0.55 : 0), 0, 0.62 + q() * 0.24);
    grass(m, ctx, 4);
    ctx.top = 1.3;
  },
  vteahouse: turned((m, ctx) => {
    yard(m, ctx, '#b9a36a');
    const { r, q } = ctx;
    m.at(0, 0, -0.1, () => {
      m.box(0, 0, 0, 1.2, 0.16, 0.9, '#a9784a', MAT.bare);
      for (const s of [-1, 0, 1])
        for (const e of [-1, 1]) m.bar([s * 0.52, 0.1, e * 0.36], [s * 0.52, 0.86, e * 0.36], 0.05, CANE, MAT.bare);
      m.box(0, 0.16, -0.36, 1.05, 0.7, 0.04, '#d9bd7a', MAT.bare);
      // thatch
      roof(m, 1.5, 1.24, 0.84, 0.5, { col: '#c9a24a', curl: 0.02, hip: 0.34 });
      m.box(0, 0.16, 0.02, 0.44, 0.18, 0.3, '#8a5a34', MAT.bare);
      m.ball(0, 0.39, 0.02, 0.065, '#3f6f9a', MAT.bare, 0, 7);
      for (const s of [-1, 1]) m.cyl(s * 0.14, 0.34, 0.06, 0.02, 0.03, 0.04, 6, TRIM, MAT.bare);
      for (const s of [-1, 1]) m.at(s * 0.36, 0.1, 0.02, () => person(m, r), { ry: -s * 1.5, s: 0.9 });
    });
    for (const s of [-1, 1]) clump(m, q, s * 0.78, -0.62, 0, 0.56);
    lamp(m, 0, 0.62, 0.45, 0.9);
    ctx.light(0, 0.4, '#ffb060', 1.8, 0.9);
    ctx.smoke(0.1, 0.5, 0, 'steam');
    ctx.top = 1.35;
  }),
  vpeach: (m, ctx) => {
    const { q } = ctx;
    m.poly(inset(ctx.poly, 0.34), 0.02, '#8a6a42', MAT.bare);
    tree(m, q, 0, 0, 1.5, { leaf: PINK, dots: '#fff2f4' });
    for (let i = 0; i < 22; i++) m.gem((q() - 0.5) * 1.3, 0.03, (q() - 0.5) * 1.3, 0.026, '#ffb9c8', MAT.bare);
    ctx.top = 1.7;
  },
  vflowers: (m, ctx) => {
    // next to one peach tree, rows of flowers in pots
    const { q } = ctx;
    yard(m, ctx, '#8fa858', 0.2);
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 4; k++)
        pot(m, q, -0.57 + i * 0.38, -0.57 + k * 0.38, ['#ffd02e', PINK, '#ff7a3c', '#ffffff'][(i + k) % 4], 0.95);
    ctx.top = 0.4;
  },
  vkumquat: (m, ctx) => {
    const { q } = ctx;
    yard(m, ctx, '#c9a66c', 0.28);
    m.cyl(0, 0, 0, 0.3, 0.46, 0.44, 12, '#3a6ea0', MAT.bare);
    m.cyl(0, 0.38, 0, 0.5, 0.5, 0.07, 12, TRIM, MAT.bare);
    m.lathe(
      [
        [0.1, 0.44],
        [0.55, 0.72],
        [0.5, 1.1],
        [0.3, 1.55],
        [0, 1.86],
      ],
      12,
      '#3f7f38',
      MAT.bare,
    );
    for (let i = 0; i < 95; i++) {
      const y = 0.68 + q() * 1.1,
        rad = y < 1.1 ? 0.56 - Math.abs(y - 0.85) * 0.12 : 0.5 - ((y - 1.1) / 0.76) * 0.46,
        a = q() * TAU;
      m.ball(Math.cos(a) * rad, y, Math.sin(a) * rad, 0.058, i % 4 ? '#ff9d1e' : '#ffbf3a', MAT.bare, 0, 6);
    }
    m.box(0, 0.16, 0.43, 0.26, 0.2, 0.02, RED, MAT.bare);
    ctx.top = 1.85;
  },
  vbuds: (m, ctx) => {
    const { q } = ctx;
    m.poly(inset(ctx.poly, 0.3), 0.02, '#8a6a42', MAT.bare);
    const tips = tree(m, q, 0, 0, 1.55, { leaf: PINK, dots: '#fff2f4' });
    tips.forEach((p, i) =>
      ctx.part(
        (b) => {
          b.bar([0, 0, 0], [0, -0.14, 0], 0.01, GOLD, MAT.bare);
          b.box(0, -0.34, 0, 0.13, 0.2, 0.02, '#e0261b', MAT.bare);
          b.box(0, -0.27, 0, 0.05, 0.06, 0.03, '#ffd257', MAT.bare);
        },
        (t) => trs(p[0] * 1.3, p[1] - 0.2, p[2] * 1.3, i, 0, Math.sin(t * 1.9 + i) * 0.22),
      ),
    );
    for (const s of [-1, 1]) lamp(m, s * 0.34, 0.72, 0.2, 0.8);
    ctx.light(0, 0.2, '#ffa05a', 2.1, 1.1);
    ctx.top = 1.8;
  },
  vbuffalo: (m, ctx) => {
    field(m, ctx, { skip: (x, z) => Math.hypot(x, z) < 0.62 });
    const { q } = ctx;
    clump(m, q, -0.66, -0.66, 0.06, 0.66);
    clump(m, q, 0.68, -0.62, 0.06, 0.6);
    m.ball(0, 0.0, 0, 0.5, '#7fa04a', MAT.bare, 0, 12, 0.24);
    ctx.top = 1.1;
  },
  vneu: (m, ctx) => {
    // a whole bamboo with its leaves left on top, a ring of charms under them, and a lantern
    yard(m, ctx, EARTH, 0.35);
    let p: V3 = [0, 0, 0];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12,
        n: V3 = [t ** 4 * 0.55, t * 3.1 - t ** 5 * 0.12, 0];
      m.bar(p, n, 0.07 - t * 0.035, i % 2 ? CANE : BAMBOO, MAT.bare);
      p = n;
    }
    for (let k = 0; k < 12; k++) {
      const a = k * 1.7;
      m.tri(
        [p[0], p[1] - k * 0.03, 0],
        [p[0] + Math.cos(a) * 0.4, p[1] - 0.05 - k * 0.03, Math.sin(a) * 0.4],
        [p[0] + Math.cos(a + 0.4) * 0.26, p[1] + 0.1 - k * 0.03, Math.sin(a + 0.4) * 0.26],
        k % 2 ? LEAF : '#7fae45',
        MAT.bare,
      );
    }
    ctx.part(
      (b) => {
        b.at(0, 0, 0, () =>
          b.lathe(
            [
              [0.26, 0],
              [0.28, 0.025],
              [0.26, 0.05],
            ],
            14,
            GOLD,
            MAT.bare,
          ),
        );
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          b.bar(
            [Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27],
            [Math.cos(a) * 0.27, -0.2, Math.sin(a) * 0.27],
            0.01,
            DARK,
            MAT.bare,
          );
          b.box(
            Math.cos(a) * 0.27,
            -0.33,
            Math.sin(a) * 0.27,
            0.07,
            0.13,
            0.02,
            i % 2 ? '#e0261b' : '#ffd257',
            MAT.bare,
            0,
            a,
          );
        }
      },
      (t) => trs(0.16, 2.3, 0, t * 0.4, Math.sin(t * 1.4) * 0.05),
    );
    ctx.part(
      (b) => lamp(b, 0, -0.3, 0, 1.5),
      (t) => trs(0.55, 2.95, 0, 0, Math.sin(t * 1.2) * 0.1, Math.sin(t * 1.7) * 0.08),
    );
    for (let i = 0; i < 4; i++)
      m.bar([0, 1.1, 0], [Math.cos(i * 1.57) * 0.6, 0, Math.sin(i * 1.57) * 0.6], 0.014, '#e9d6ae', MAT.bare);
    ctx.light(0.3, 0, '#ff8a4a', 2.4, 1.2);
    ctx.top = 3.1;
  },
  vswing: turned((m, ctx) => {
    // the tall bamboo swing that goes up at the New Year
    yard(m, ctx, EARTH, 0.25);
    for (const s of [-1, 1]) {
      for (const e of [-1, 1])
        m.bar([s * 0.55, 0, e * 0.4], [s * 0.42, 2.0, 0], 0.055, e > 0 ? CANE : BAMBOO, MAT.bare);
      m.gem(s * 0.42, 2.08, 0, 0.08, RED, MAT.bare);
    }
    m.bar([-0.5, 1.98, 0], [0.5, 1.98, 0], 0.06, CANE, MAT.bare);
    const kid = ctx.r() * 99;
    ctx.part(
      (b) => {
        for (const s of [-1, 1]) b.bar([s * 0.14, 0, 0], [s * 0.14, -1.55, 0], 0.014, '#d9c08a', MAT.bare);
        b.box(0, -1.57, 0, 0.36, 0.035, 0.16, WOOD, MAT.bare);
        b.at(0, -1.54, 0, () => person(b, rng(kid), { arms: 1 }));
      },
      (t) => trs(0, 1.97, 0, 0, Math.sin(t * 1.7) * 0.75),
    );
    ctx.top = 2;
  }),
  vpaddy: (m, ctx) => {
    field(m, ctx);
    ctx.top = 0.3;
  },
  vpond: (m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    const { q } = ctx;
    for (let i = 0; i < 4; i++)
      m.cyl((q() - 0.5) * 1.1, 0.055, (q() - 0.5) * 1.1, 0.12, 0.12, 0.012, 9, LEAF, MAT.bare);
    ctx.top = 0.15;
  },
  vwell: turned((m, ctx) => {
    yard(m, ctx, '#b5a486', 0.1);
    m.lathe(
      [
        [0.5, 0],
        [0.5, 0.3],
        [0.4, 0.34],
        [0.38, 0.1],
      ],
      16,
      ['#a9a294', '#c2bbab', '#8f887a'],
      MAT.bare,
    );
    m.cyl(0, 0.0, 0, 0.39, 0.39, 0.16, 16, '#3f7f8f', MAT.ice);
    for (const s of [-1, 1]) m.bar([s * 0.52, 0, 0], [s * 0.52, 1.0, 0], 0.06, WOOD, MAT.bare);
    roof(m, 1.35, 0.7, 0.98, 0.32);
    m.bar([-0.52, 0.8, 0], [0.52, 0.8, 0], 0.05, WOOD, MAT.bare);
    ctx.part(
      (b) => {
        b.bar([0, 0, 0], [0, 1, 0], 0.014, '#d9c08a', MAT.bare);
        b.cyl(0, -0.16, 0, 0.07, 0.09, 0.16, 8, '#9c6a3c', MAT.bare);
      },
      (t) =>
        trs(
          0,
          0.42 + Math.sin(t * 0.6) * 0.18,
          0,
          0,
          0,
          0,
          [1, 0.38 - Math.sin(t * 0.6) * 0.18, 1].map((v) => Math.max(0.15, v)),
        ),
    );
    jar(m, 0.72, 0.5, 1.2);
    jar(m, -0.7, 0.55);
    ctx.top = 1.3;
  }),
  vducks: turned((m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    // a little house on legs for them, with a ramp
    m.at(-0.38, 0, -0.4, () => {
      for (const s of [-1, 1])
        for (const e of [-1, 1]) m.bar([s * 0.2, 0, e * 0.15], [s * 0.2, 0.3, e * 0.15], 0.03, CANE, MAT.bare);
      m.box(0, 0.28, 0, 0.5, 0.28, 0.4, '#d9bd7a', MAT.bare);
      m.box(0, 0.3, 0.2, 0.16, 0.18, 0.02, DARK, MAT.bare);
      roof(m, 0.72, 0.6, 0.56, 0.26, { col: '#c9a24a', curl: 0.02 });
      m.quad([-0.08, 0.3, 0.2], [0.08, 0.3, 0.2], [0.08, 0.05, 0.6], [-0.08, 0.05, 0.6], '#b98a58', MAT.bare);
    });
    ctx.top = 0.8;
  }),
  vlotus: (m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    const { q } = ctx;
    for (let i = 0; i < 16; i++) {
      const x = (q() - 0.5) * 1.4,
        z = (q() - 0.5) * 1.4,
        h = i % 2 ? 0.02 : 0.14 + q() * 0.16;
      m.bar([x, 0.05, z], [x, 0.05 + h, z], 0.014, LEAF, MAT.bare);
      m.cyl(x, 0.05 + h, z, 0.05, 0.15 + q() * 0.06, 0.025, 9, i % 3 ? '#5a9a4a' : '#79b45a', MAT.bare);
      if (i % 3) continue;
      const y = 0.26 + q() * 0.18;
      m.bar([x + 0.1, 0.05, z], [x + 0.1, y, z], 0.014, LEAF, MAT.bare);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU;
        m.tri(
          [x + 0.1, y, z],
          [x + 0.1 + Math.cos(a) * 0.12, y + 0.12, z + Math.sin(a) * 0.12],
          [x + 0.1 + Math.cos(a + 0.7) * 0.07, y + 0.07, z + Math.sin(a + 0.7) * 0.07],
          k % 2 ? '#ff9ab8' : '#ffc3d4',
          MAT.bare,
        );
      }
      m.ball(x + 0.1, y + 0.05, z, 0.035, '#ffd257', MAT.bare, 0, 6);
    }
    ctx.top = 0.5;
  },
  vpuppets: turned((m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    // the stage stands in the water, and the puppeteers behind the blind
    m.at(0, 0, -0.52, () => {
      for (const s of [-1, 1]) m.cyl(s * 0.62, 0, 0, 0.055, 0.055, 0.92, 8, '#b3201a', MAT.bare);
      m.box(0, 0.24, -0.02, 1.2, 0.62, 0.03, '#d6b45a', MAT.bare);
      for (let i = 0; i < 9; i++)
        m.box(-0.52 + i * 0.13, 0.24, 0.0, 0.05, 0.58, 0.02, i % 2 ? '#c8281e' : '#8f1f1c', MAT.cloth);
      roof(m, 1.62, 0.6, 0.9, 0.34, { curl: 0.2 });
      roof(m, 0.8, 0.4, 1.2, 0.26, { curl: 0.16 });
      for (const s of [-1, 1]) lamp(m, s * 0.46, 0.66, 0.26, 0.9);
    });
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 6; i++)
        ctx.part(
          (b) => {
            if (i) {
              b.ball(0, 0, 0, 0.085 - i * 0.008, i % 2 ? '#2f9a58' : '#e9b02e', MAT.bare, 0, 7);
              b.tri([0, 0.05, 0.05], [0, 0.05, -0.05], [0, 0.15, 0], RED, MAT.bare);
              return;
            }
            b.ball(0, 0.04, 0, 0.1, k ? '#e0482a' : '#e9b02e', MAT.bare, 0, 8);
            b.box(0, 0.0, 0.1, 0.1, 0.05, 0.1, RED, MAT.bare);
            for (const s of [-1, 1]) {
              b.gem(s * 0.045, 0.1, 0.07, 0.02, TRIM, MAT.bare);
              b.bar([s * 0.04, 0.12, 0], [s * 0.09, 0.22, -0.06], 0.02, GOLD, MAT.bare);
            }
          },
          (t) => {
            const a = t * 0.9 + k * Math.PI - i * 0.27,
              b = a + 0.05,
              at = (v: number): V2 => [Math.cos(v) * 0.5, 0.2 + Math.sin(v * 2) * 0.2];
            return trs(
              at(a)[0],
              0.07 + Math.max(-0.07, Math.sin(t * 3 - i * 0.8) * 0.06),
              at(a)[1],
              Math.atan2(at(b)[0] - at(a)[0], at(b)[1] - at(a)[1]),
            );
          },
        );
    ctx.light(0, 0.1, '#ff9a50', 2.3, 1.3);
    ctx.top = 1.4;
  }),
  vwish: (m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    for (let i = 0; i < 11; i++)
      ctx.part(
        (b) => {
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU;
            b.tri(
              [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04],
              [Math.cos(a + 1) * 0.04, 0, Math.sin(a + 1) * 0.04],
              [Math.cos(a + 0.5) * 0.14, 0.09, Math.sin(a + 0.5) * 0.14],
              i % 3 ? '#ff8fae' : '#ffd257',
              MAT.bare,
            );
          }
          b.cyl(0, 0.01, 0, 0.025, 0.02, 0.07, 6, TRIM, MAT.bare);
          b.gem(0, 0.12, 0, 0.032, '#ffc24a', MAT.bulb);
        },
        (t) => {
          const d = 0.18 + (i % 4) * 0.16,
            a = i * 2.4 + t * 0.07 * (i % 2 ? 1 : 0.6);
          return trs(Math.cos(a) * d, 0.065 + puff(i, t) * 0.008, Math.sin(a) * d, t * 0.2 + i);
        },
      );
    ctx.light(0, 0, '#ffae5a', 2.3, 1.35);
    ctx.top = 0.2;
  },
  vlantern: (m, ctx) => {
    const { n } = ctx;
    yard(m, ctx, '#c9a66c', 0.4);
    for (let k = 0; k < n; k++)
      m.at(n > 1 ? (k ? 0.3 : -0.3) : 0, 0, n > 1 ? (k ? -0.22 : 0.18) : 0, () => {
        const H = 1.25 + k * 0.35;
        m.cyl(0, 0, 0, 0.1, 0.07, 0.1, 8, STONE, MAT.bare);
        m.bar([0, 0, 0], [0, H, 0], 0.045, '#8f1f1c', MAT.bare);
        for (const s of [-1, 1]) {
          m.bar([0, H - 0.05, 0], [s * 0.34, H + 0.06, 0], 0.035, '#8f1f1c', MAT.bare);
          lamp(m, s * 0.33, H - 0.25, 0, 1.5, s > 0 ? '#ff4a2a' : '#ffae38');
        }
      });
    ctx.light(0, 0, '#ff8f48', 2.1 + n * 0.3, 1.05 + n * 0.3);
    ctx.top = 1.3 + n * 0.3;
  },
  vdrums: turned((m, ctx) => {
    // beside one lantern, the big drum under a roof, waiting for the lions
    yard(m, ctx, '#c9a66c', 0.2);
    for (const s of [-1, 1])
      for (const e of [-1, 1]) m.bar([s * 0.52, 0, e * 0.34], [s * 0.52, 1.15, e * 0.34], 0.055, '#8f1f1c', MAT.bare);
    roof(m, 1.5, 1.1, 1.13, 0.44, { curl: 0.2 });
    m.at(
      0,
      0.56,
      0,
      () => {
        m.lathe(
          [
            [0.3, -0.24],
            [0.38, 0],
            [0.3, 0.24],
          ],
          14,
          '#c8281e',
          MAT.bare,
        );
        for (const y of [-0.24, 0.24]) m.at(0, y, 0, () => m.cyl(0, -0.01, 0, 0.3, 0.3, 0.02, 14, '#f0dcb0', MAT.bare));
        for (let i = 0; i < 12; i++)
          m.gem(Math.cos((i / 12) * TAU) * 0.325, 0.2, Math.sin((i / 12) * TAU) * 0.325, 0.022, GOLD, MAT.metal);
      },
      { rx: Math.PI / 2 },
    );
    for (const s of [-1, 1]) m.bar([s * 0.3, 0, 0], [s * 0.2, 0.3, 0], 0.06, WOOD, MAT.bare);
    for (const s of [-1, 1]) lamp(m, s * 0.5, 0.86, 0.46, 0.9);
    ctx.light(0, 0.3, '#ff8f48', 2, 1);
    ctx.top = 1.55;
  }),
  vgoat: turned((m, ctx) => {
    // the biggest lantern of them all, in the shape of the year
    yard(m, ctx, '#c9a66c', 0.12);
    m.cyl(0, 0, 0, 0.72, 0.66, 0.2, 18, '#a31b16', MAT.bare);
    m.cyl(0, 0.2, 0, 0.69, 0.69, 0.04, 18, GOLD, MAT.metal);
    const P = '#fff0c8';
    for (const s of [-1, 1])
      for (const z of [-0.3, 0.26]) m.cyl(s * 0.16, 0.24, z, 0.055, 0.075, 0.42, 7, '#ffd98a', MAT.bulb, 0);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      m.ball(
        Math.cos(a) * 0.17,
        0.82 + Math.sin(a) * 0.14,
        (i % 3) * 0.24 - 0.26,
        0.22,
        i % 2 ? P : '#ffe2a0',
        MAT.bulb,
        0,
        8,
      );
    }
    m.ball(0, 1.2, 0.44, 0.19, P, MAT.bulb, 0, 9, 1.05);
    m.ball(0, 1.13, 0.6, 0.11, '#ffd98a', MAT.bulb, 0, 8);
    m.cyl(0, 0.87, 0.6, 0.0, 0.05, 0.17, 5, TRIM, MAT.bare);
    for (const s of [-1, 1]) {
      let p: V3 = [s * 0.09, 1.34, 0.4];
      for (let k = 1; k <= 9; k++) {
        const a = k * 0.5,
          q: V3 = [s * (0.09 + Math.sin(a * 0.5) * 0.28), 1.34 + Math.sin(a) * 0.2, 0.4 - (1 - Math.cos(a)) * 0.14];
        m.bar(p, q, 0.075 - k * 0.005, '#ff8a2c', MAT.bulb);
        p = q;
      }
      m.ball(s * 0.085, 1.24, 0.6, 0.026, DARK, MAT.bare, 0, 6);
      m.ball(s * 0.25, 1.18, 0.38, 0.07, '#ffb0a0', MAT.bulb, 0, 6, 0.5);
    }
    for (let i = 0; i < 10; i++)
      m.ball(
        Math.cos((i / 10) * TAU) * 0.58,
        0.28,
        Math.sin((i / 10) * TAU) * 0.58,
        0.07,
        i % 2 ? '#ff7aa0' : '#ffd257',
        MAT.bulb,
        0,
        6,
      );
    ctx.light(0, 0, '#ffb45a', 3, 2);
    ctx.top = 1.65;
  }),
  vpagoda: turned((m, ctx) => {
    yard(m, ctx, '#c6b48c', 0.06);
    m.box(0, 0, -0.18, 1.2, 0.14, 1.06, '#aaa08c', MAT.bare);
    let y = 0.14;
    for (let k = 0; k < 4; k++) {
      const w = 0.84 - k * 0.16;
      m.at(0, 0, -0.18, () => {
        m.box(0, y, 0, w, 0.46, w, k % 2 ? '#e9c98c' : '#d9a05a', MAT.bare);
        for (const a of [0, 1, 2, 3])
          m.at(
            0,
            y + 0.24,
            0,
            () =>
              m.at(0, 0, w / 2, () =>
                a || k
                  ? windowAt(m, ctx.r, 0.16, 0.2, { arch: true, cross: false, glow: 0.3 })
                  : m.box(0, -0.24, 0, 0.26, 0.38, 0.03, '#7a1a16', MAT.bare),
              ),
            { ry: (a * Math.PI) / 2 },
          );
        for (const a of [0, 1])
          m.at(0, 0, 0, () => roof(m, w + 0.42, w + 0.42, y + 0.44, 0.2, { curl: 0.17, hip: 0.5, n: 8 }), {
            ry: (a * Math.PI) / 2,
          });
      });
      y += 0.58;
    }
    m.lathe(
      [
        [0.1, y - 0.04],
        [0.05, y + 0.06],
        [0.07, y + 0.12],
        [0.02, y + 0.2],
        [0, y + 0.46],
      ],
      8,
      GOLD,
      MAT.metal,
    );
    // incense in front
    m.cyl(0, 0, 0.66, 0.13, 0.17, 0.24, 9, '#9c7a34', MAT.metal);
    for (let i = 0; i < 5; i++) {
      m.bar([(i - 2) * 0.05, 0.24, 0.66], [(i - 2) * 0.07, 0.46, 0.66], 0.012, RED, MAT.bare);
      m.gem((i - 2) * 0.07, 0.47, 0.66, 0.016, '#ff8a3c', MAT.bulb);
    }
    for (const s of [-1, 1]) {
      lion(m, s * 0.5, 0.72, 0);
      lamp(m, s * 0.42, 0.42, 0.42, 0.8);
    }
    ctx.smoke(0, 0.5, 0.66, 'smoke');
    ctx.light(0, 0.3, '#ffb060', 2.2, 1.2);
    ctx.top = y + 0.3;
  }),
  vbanhchung: (m, ctx) => {
    yard(m, ctx, '#b28a58', 0.16);
    const { r } = ctx;
    fire(m, ctx, 0, 0, 0.3);
    for (let i = 0; i < 3; i++)
      m.ball(Math.cos(i * 2.1) * 0.22, 0.12, Math.sin(i * 2.1) * 0.22, 0.12, '#6f6a62', MAT.bare, 0, 7);
    m.cyl(0, 0.26, 0, 0.28, 0.33, 0.46, 14, '#8f959d', MAT.metal);
    m.cyl(0, 0.7, 0, 0.35, 0.35, 0.03, 14, '#a8aeb5', MAT.metal);
    for (let i = 0; i < 4; i++)
      m.box(((i % 2) - 0.5) * 0.2, 0.7, ((i >> 1) - 0.5) * 0.2, 0.17, 0.1, 0.17, '#4c8a3c', MAT.bare);
    m.at(
      0.68,
      0,
      -0.5,
      () => {
        for (let i = 0; i < 7; i++)
          m.bar(
            [-0.28, 0.06 + (i >> 2) * 0.1, (i % 4) * 0.1 - 0.15],
            [0.28, 0.06 + (i >> 2) * 0.1, (i % 4) * 0.1 - 0.15],
            0.09,
            i % 2 ? '#8a5a34' : '#6b432c',
            MAT.bare,
          );
      },
      { ry: 0.6 },
    );
    m.at(-0.66, 0, -0.5, () => {
      m.cyl(0, 0, 0, 0.25, 0.28, 0.1, 10, CANE, MAT.bare);
      for (let i = 0; i < 6; i++)
        m.box(
          ((i % 3) - 1) * 0.13,
          0.1 + (i > 2 ? 0.09 : 0),
          (r() - 0.5) * 0.16,
          0.13,
          0.08,
          0.13,
          '#4c8a3c',
          MAT.bare,
        );
    });
    ctx.smoke(0, 0.85, 0, 'steam');
    ctx.top = 0.85;
  },
  // ---------- the road ----------
  vroad: (m, ctx) => road(m, ctx, false),
  vavenue: (m, ctx) => {
    road(m, ctx);
    verge(ctx, 0.74, [0.2, 0.55, 0.9], (x, z, _, k) =>
      tree(m, ctx.q, x, z, 0.6, { leaf: k % 2 ? '#ffd44a' : PINK, dots: '#fff4e0' }),
    );
    ctx.top = 0.7;
  },
  vcauseway: (m, ctx) => {
    field(
      m,
      { ...ctx, sides: ctx.sides },
      {
        skip: (x, z) => ctx.track.some((t) => t.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.52)),
      },
    );
    m.at(0, 0.07, 0, () => road(m, ctx));
    ctx.top = 0.3;
  },
  vlightroad: (m, ctx) => {
    road(m, ctx);
    const t = ctx.track[0];
    for (const f of t ? [0.12, 0.5, 0.88] : []) {
      const p = along(t, f),
        end = (s: number): V3 => [p.x + p.d[1] * 0.72 * s, 1.75, p.z - p.d[0] * 0.72 * s];
      for (const s of [-1, 1]) m.bar([end(s)[0], 0, end(s)[2]], end(s), 0.045, '#8f1f1c', MAT.bare);
      string(m, end(-1), end(1), 3, 0.08, 0.9);
    }
    ctx.light(0, 0, '#ff8f48', 2.7, 1.5);
    ctx.top = 1.75;
  },
  vgate: (m, ctx) => {
    road(m, ctx);
    const t = ctx.track[0],
      p = t ? along(t, 0.5) : { x: 0, z: 0, ry: 0 };
    m.at(
      p.x,
      0,
      p.z,
      () => {
        for (const s of [-1, 1]) {
          m.box(s * 0.68, 0, 0, 0.26, 1.72, 0.34, '#d8b878', MAT.bare);
          m.box(s * 0.68, 0, 0, 0.34, 0.16, 0.42, '#8f887a', MAT.bare);
          m.box(s * 0.68, 0.45, 0.18, 0.13, 0.95, 0.02, RED, MAT.bare);
          m.box(s * 0.68, 0.45, -0.18, 0.13, 0.95, 0.02, RED, MAT.bare);
          for (const e of [-1, 1])
            for (let k = 0; k < 4; k++)
              m.box(s * 0.68, 0.55 + k * 0.2, e * 0.195, 0.06, 0.1, 0.01, '#ffd257', MAT.bare);
          lion(m, s * 0.68, 0.44, 0);
          lamp(m, s * 0.42, 1.38, 0.24, 1.1);
        }
        m.box(0, 1.6, 0, 1.62, 0.3, 0.3, '#d8b878', MAT.bare);
        for (const e of [-1, 1]) m.box(0, 1.65, e * 0.155, 0.7, 0.2, 0.02, '#8f1f1c', MAT.bare);
        roof(m, 2.05, 0.8, 1.9, 0.3, { curl: 0.22 });
        m.box(0, 2.05, 0, 0.7, 0.26, 0.24, '#d8b878', MAT.bare);
        roof(m, 1.15, 0.62, 2.3, 0.32, { curl: 0.2 });
      },
      { ry: p.ry },
    );
    ctx.light(p.x, p.z, '#ff9a50', 2.3, 1.2);
    ctx.top = 2.5;
  },
  vstation: (m, ctx) => {
    // a tea stall under thatch, where whoever is going home waits for a cart
    const { q } = ctx,
      a = siding(ctx, 0.86);
    road(m, ctx);
    m.at(
      a.x,
      0,
      a.z,
      () => {
        m.box(0, -0.05, 0, 1.3, 0.08, 0.76, '#b08a58', MAT.bare);
        for (const s of [-1, 1]) {
          m.bar([s * 0.56, 0, 0.3], [s * 0.56, 0.62, 0.3], 0.05, CANE, MAT.bare);
          m.bar([s * 0.56, 0, -0.3], [s * 0.56, 0.74, -0.3], 0.05, CANE, MAT.bare);
        }
        m.quad([-0.56, 0.03, -0.3], [0.56, 0.03, -0.3], [0.56, 0.5, -0.3], [-0.56, 0.5, -0.3], '#c9ad68', MAT.bare);
        roof(m, 1.5, 1, 0.62, 0.42, { col: '#b8923f', curl: 0, hip: 0.2 });
        m.box(-0.2, 0.03, -0.1, 0.56, 0.2, 0.2, '#8a5a34', MAT.bare);
        m.ball(-0.34, 0.29, -0.1, 0.06, '#7a4a30', MAT.bare, 0, 8, 0.9);
        for (let i = 0; i < 3; i++) m.cyl(-0.2 + i * 0.09, 0.23, -0.06, 0.02, 0.026, 0.04, 6, '#f0e2c4', MAT.bare);
        for (let i = 0; i < 4; i++)
          m.ball(0.02, 0.5 - i * 0.055, 0.28, 0.034, i % 2 ? '#e9c23a' : '#8fb04a', MAT.bare, 0, 6);
        m.at(0.34, 0.03, -0.02, () => bench(m, 0, 0, 0));
        lamp(m, 0.42, 0.52, 0.34, 0.8);
        pot(m, q, -0.72, 0.1, '#f6a82a');
      },
      { ry: a.ry, s: a.k },
    );
    ctx.light(a.x, a.z, '#ffae5c', 1.9, 1.1);
    ctx.top = 1.05 * a.k;
  },
  // ---------- the hill ----------
  vcrag: (m, ctx) => {
    const { q } = ctx;
    if (ctx.first) {
      crag(m, ctx);
      ctx.top = 0.5;
      return;
    }
    if (ctx.spring) return;
    for (let i = 0; i < 4; i++) {
      const a = q() * TAU,
        d = 0.3 + q() * 0.5,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        y = ctx.ground(x, z);
      if (q() < 0.45) m.ball(x, y, z, 0.14 + q() * 0.12, '#8d8a80', MAT.bare, 0, 7, 0.75);
      else m.ball(x, y + 0.08, z, 0.17 + q() * 0.1, q() < 0.5 ? '#5d9a44' : LEAF, MAT.bare, 0, 8, 0.8);
    }
    ctx.top = 0.2;
  },
  vhillhouse: uphill((m, ctx) => {
    ledge(m, ctx, 1.5, 1.35);
    for (const s of [-1, 1])
      for (const e of [-1, 1]) m.bar([s * 0.5, 0, e * 0.3 - 0.1], [s * 0.5, 0.36, e * 0.3 - 0.1], 0.06, WOOD, MAT.bare);
    m.at(0, 0.3, 0.1, () => house(m, ctx, { n: 1, z: -0.2, w: 1.1 }));
    for (let i = 0; i < 4; i++) m.box(0, 0, 0.66 - i * 0.07, 0.3, 0.1 * (i + 1), 0.07, CANE, MAT.bare);
    ctx.top = 1.5;
  }),
  vhillwood: (m, ctx) => {
    const { q } = ctx;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.95,
        d = i ? (0.35 + q() * 0.4) * (ctx.spring ? 0.6 : 1) : 0,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      tree(m, q, x, z, 0.75 + q() * 0.3, {
        y: ctx.ground(x, z) - 0.1,
        leaf: pick(q, ['#4f8f3e', '#3f7f45', '#6fa03e']),
      });
    }
    ctx.top = 1;
  },
  vterrace: (m, ctx) => terraces(m, ctx, ['#8cc04c', '#a6cf5c', '#79b044'], 0.34),
  vgolden: (m, ctx) => terraces(m, ctx, ['#f0c040', '#e6ab2e', '#f6d35c', '#d9b840'], 0),
  vsteps: uphill((m, ctx) => {
    ledge(m, ctx, 0.9, 0.9);
    stairs(m, ctx, 0.46, 16, 0.38, 1.2);
    for (const s of [-1, 1]) {
      m.bar([s * 0.3, 0, 0.2], [s * 0.3, 0.95, 0.2], 0.045, '#8f1f1c', MAT.bare);
      lamp(m, s * 0.3, 0.72, 0.3, 1.05);
      lion(m, s * 0.3, 0.36, 0);
    }
    m.bar([-0.42, 0.95, 0.2], [0.42, 0.95, 0.2], 0.06, '#8f1f1c', MAT.bare);
    m.cyl(0, 0.04, -0.12, 0.13, 0.17, 0.2, 9, '#9c7a34', MAT.metal);
    ctx.light(0, 0.4, '#ff9a50', 2, 1);
    ctx.top = 1;
  }),
  vhilltemple: uphill((m, ctx) => {
    ledge(m, ctx, 1.7, 1.45);
    stairs(m, ctx, 0.4, 14, 0.66, 1.2);
    const w = 1.14;
    m.at(0, 0.03, -0.14, () => {
      m.box(0, 0, 0, w + 0.2, 0.12, 0.9, '#aaa08c', MAT.bare);
      m.box(0, 0.12, -0.06, w, 0.66, 0.64, '#c9402c', MAT.bare);
      for (const s of [-1.5, -0.5, 0.5, 1.5]) m.cyl(s * 0.34, 0.12, 0.36, 0.045, 0.045, 0.66, 7, '#8f1f1c', MAT.bare);
      m.box(0, 0.12, 0.27, 0.34, 0.52, 0.03, '#ffc46b', MAT.window, 0.1);
      roof(m, w + 0.5, 1.24, 0.78, 0.4, { curl: 0.26 });
      m.box(0, 1.02, 0, w * 0.58, 0.24, 0.4, '#c9402c', MAT.bare);
      roof(m, w * 0.58 + 0.44, 0.84, 1.24, 0.42, { curl: 0.24 });
      for (const s of [-1, 1]) lamp(m, s * 0.5, 0.56, 0.5, 0.95);
    });
    ctx.smoke(0, 0.3, 0.55, 'smoke');
    ctx.light(0, 0.4, '#ffa050', 2.5, 1.4);
    ctx.top = 1.75;
  }),
  vtea: uphill((m, ctx) => {
    const { q } = ctx;
    for (let k = 0; k < 7; k++)
      for (let i = 0; i < 9; i++) {
        const size = ctx.spring ? 0.6 : 1,
          z = (-0.72 + k * 0.24) * size,
          x = (-0.72 + i * 0.18) * size,
          a = ctx.aim.ry,
          y = ctx.ground(x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a));
        m.ball(x, y + 0.05, z, 0.105, mix('#3f7f38', '#7fb544', q()), MAT.bare, 0, 6, 0.85);
      }
    ctx.top = 0.25;
  }),
  // ---------- the river ----------
  vstream: (m, ctx) => {
    reeds(m, ctx, 8);
    ctx.top = 0.05;
  },
  vstilts: across((m, ctx) => {
    for (const x of [-0.5, 0, 0.5])
      for (const z of [-0.34, 0.34]) m.bar([x, -0.6, z], [x, 0.3, z], 0.055, '#7a5636', MAT.bare);
    m.box(0, 0.22, 0.08, 1.4, 0.05, 1.05, '#a9784a', MAT.bare);
    m.at(0, 0.18, 0, () => house(m, ctx, { n: 1, z: -0.1, w: 1.14 }));
    m.at(0.4, WATER - 0.03, 0.86, () => boat(m, 0.75, 0.26), { ry: 1.4 });
    for (let i = 0; i < 4; i++)
      m.bar([-0.34, 0.2 - i * 0.12, 0.62], [-0.14, 0.2 - i * 0.12, 0.62], 0.025, CANE, MAT.bare);
    ctx.top = 1.5;
  }),
  vbamboobridge: across((m, ctx) => {
    const y = deck(m, 1.0, 0.34, 0.24, CANE, 20);
    for (const u of [-0.55, 0, 0.55])
      for (const s of [-1, 1])
        m.bar([u - 0.1, -0.6, s * 0.3], [u + 0.1, y(u) + 0.5, -s * 0.02 + s * 0.16], 0.04, BAMBOO, MAT.bare);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i / 4 - 1, (i + 1) / 4 - 1];
      m.bar([a, y(a) + 0.32, 0.17], [b, y(b) + 0.32, 0.17], 0.03, CANE, MAT.bare);
    }
    ctx.top = 0.5;
  }),
  vtiledbridge: across((m, ctx) => {
    const y = deck(m, 1.06, 0.6, 0.3, '#a5683e', 16);
    for (const u of [-0.55, 0, 0.55])
      for (const z of [-0.24, 0.24]) m.bar([u, -0.6, z], [u, y(u), z], 0.08, '#8f887a', MAT.bare);
    const seg = [-0.68, 0, 0.68];
    seg.forEach((x, i) => {
      for (const s of [-1, 1])
        for (const z of [-0.27, 0.27])
          m.bar(
            [x + s * 0.28, y(x) - 0.1, z],
            [x + s * 0.28, 0.96 + (i === 1 ? 0.18 : 0), z],
            0.055,
            '#8f1f1c',
            MAT.bare,
          );
      roof(m, i === 1 ? 0.98 : 0.84, 0.98, i === 1 ? 1.13 : 0.94, i === 1 ? 0.42 : 0.34, { curl: 0.16, n: 8 });
      lamp(m, x, 0.82 + (i === 1 ? 0.14 : 0), 0.34, 0.85);
      lamp(m, x, 0.82 + (i === 1 ? 0.14 : 0), -0.34, 0.85);
      for (const z of [-0.27, 0.27])
        m.bar([x - 0.28, y(x) + 0.22, z], [x + 0.28, y(x) + 0.22, z], 0.035, '#8f1f1c', MAT.bare);
    });
    ctx.light(0, 0, '#ff9a50', 2.3, 1.3);
    ctx.top = 1.55;
  }),
  vnets: across((m, ctx) => {
    // four bent poles and a net between them, let down and lifted out
    m.box(-0.78, -0.02, 0, 0.3, 0.06, 0.5, CANE, MAT.bare);
    m.bar([-0.7, 0, 0], [-0.56, 1.3, 0], 0.05, BAMBOO, MAT.bare);
    ctx.part(
      (b) => {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.78,
            c = (a + 1.57) % TAU,
            p: V3 = [Math.cos(a) * 0.52, -0.42, Math.sin(a) * 0.52],
            q: V3 = [Math.cos(c) * 0.52, -0.42, Math.sin(c) * 0.52];
          b.bar([0, 0, 0], [p[0] * 0.6, -0.05, p[2] * 0.6], 0.025, CANE, MAT.bare);
          b.bar([p[0] * 0.6, -0.05, p[2] * 0.6], p, 0.022, CANE, MAT.bare);
          for (let k = 0; k <= 6; k++)
            b.bar(
              [p[0] + ((q[0] - p[0]) * k) / 6, -0.42, p[2] + ((q[2] - p[2]) * k) / 6],
              [0, -0.62, 0],
              0.008,
              '#efe6d0',
              MAT.bare,
            );
          b.bar(p, q, 0.012, '#efe6d0', MAT.bare);
        }
      },
      (t) => trs(0.08, 0.72 + Math.sin(t * 0.5) * 0.3, 0),
    );
    m.bar([-0.56, 1.3, 0], [0.08, 1.15, 0], 0.035, BAMBOO, MAT.bare);
    m.at(-0.78, 0.04, 0.1, () => person(m, ctx.r, { arms: 1 }), { ry: 1.5 });
    ctx.top = 1.2;
  }),
  vriverlanterns: across((m, ctx) => {
    for (let i = 0; i < 9; i++)
      ctx.part(
        (b) => {
          b.box(0, 0, 0, 0.13, 0.03, 0.13, '#8a5a34', MAT.bare);
          b.box(0, 0.03, 0, 0.1, 0.13, 0.1, i % 3 ? '#ffb24a' : '#ff6a4a', MAT.bulb);
        },
        (t) =>
          trs(
            ((i % 3) - 1) * 0.3 + puff(i, t) * 0.03,
            WATER - 0.005 + puff(i + 3, t) * 0.008,
            ((((i * 0.37 + t * 0.035) % 1) + 1) % 1) * 1.7 - 0.85,
            t * 0.1 + i,
          ),
      );
    for (const s of [-1, 1]) {
      m.bar([s * 0.8, -0.1, 0], [s * 0.8, 1, 0], 0.04, '#8f1f1c', MAT.bare);
    }
    string(m, [-0.8, 1, 0], [0.8, 1, 0], 5, 0.14, 0.9);
    ctx.light(0, 0, '#ff9f4a', 2.4, 1.4);
    ctx.top = 1;
  }),
  vdragonboat: across((m, ctx) => {
    ctx.part(
      (b) => {
        boat(b, 1.6, 0.36, '#c8281e');
        b.bar([0, 0.2, 0.74], [0, 0.46, 0.92], 0.1, '#2f9a58', MAT.bare);
        b.ball(0, 0.5, 0.94, 0.11, '#e9b02e', MAT.bare, 0, 8);
        b.box(0, 0.44, 1.05, 0.11, 0.06, 0.13, RED, MAT.bare);
        b.bar([0, 0.2, -0.74], [0, 0.48, -0.92], 0.06, '#2f9a58', MAT.bare);
        for (const s of [-1, 1]) {
          b.bar([s * 0.04, 0.58, 0.9], [s * 0.11, 0.72, 0.8], 0.024, GOLD, MAT.bare);
          b.gem(s * 0.055, 0.56, 1.02, 0.022, TRIM, MAT.bare);
          for (let k = 0; k < 4; k++)
            b.bar([s * 0.12, 0.24, 0.35 - k * 0.24], [s * 0.34, 0.0, 0.28 - k * 0.24], 0.02, CANE, MAT.bare);
        }
        const r = rng(7);
        for (let k = 0; k < 4; k++)
          b.at(0, 0.06, 0.36 - k * 0.24, () => person(b, r, { coat: k % 2 ? '#e9b44c' : '#c23a2e', arms: 0.8 }), {
            s: 0.8,
          });
        lamp(b, 0, 0.72, -0.9, 0.9);
      },
      (t) => trs(0, WATER - 0.05 + Math.sin(t * 1.4) * 0.015, Math.sin(t * 0.35) * 0.16, 0, Math.sin(t * 2.2) * 0.025),
    );
    ctx.light(0, 0, '#ff9f4a', 2.2, 1.1);
    ctx.top = 0.7;
  }),
  vfloating: across((m, ctx) => {
    for (let i = 0; i < 4; i++)
      ctx.part(
        (b) => {
          const r = rng(i * 9 + 3);
          boat(b, 0.86, 0.3, ['#8a5a34', '#3f7f8a', '#a8452f', '#6f7f3a'][i]);
          for (let k = 0; k < 7; k++)
            b.ball(
              (r() - 0.5) * 0.14,
              0.12 + r() * 0.06,
              -0.02 + k * 0.05,
              0.055,
              [
                ['#f6942a', '#ffbf3a'],
                ['#6fae3e', '#93c255'],
                [PINK, '#ffd02e'],
                ['#d8402c', '#e9c02e'],
              ][i][k % 2],
              MAT.bare,
              0,
              6,
            );
          b.at(0, 0.07, -0.22, () => person(b, r), { s: 0.85 });
          b.bar([0.06, 0.1, 0.34], [0.06, 0.78, 0.34], 0.02, CANE, MAT.bare);
          b.ball(0.06, 0.74, 0.34, 0.05, ['#f6942a', '#6fae3e', PINK, '#d8402c'][i], MAT.bare, 0, 6);
          if (i % 2) lamp(b, 0, 0.5, 0.42, 0.7);
        },
        (t) =>
          trs(
            i % 2 ? 0.27 : -0.27,
            WATER - 0.05 + puff(i, t) * 0.012,
            (i > 1 ? 0.5 : -0.45) + Math.sin(t * 0.3 + i) * 0.06,
            (i % 2 ? 0.25 : -0.2) + Math.sin(t * 0.4 + i) * 0.1 + (i > 1 ? Math.PI : 0),
          ),
      );
    ctx.light(0, 0, '#ffa860', 2.1, 0.9);
    ctx.top = 0.7;
  }),
};
function communal(m: Builder, ctx: Ctx, k = 1) {
  // long and low, with a yard in front, and the roof is most of it
  yard(m, ctx, '#c98f62', 0.05);
  const { r } = ctx;
  m.at(
    k < 1 ? -0.1 : 0,
    0,
    -0.3,
    () => {
      m.box(0, 0, 0, 1.56, 0.16, 0.98, '#aaa08c', MAT.bare);
      m.box(0, 0.16, -0.08, 1.3, 0.62, 0.66, '#b5683a', MAT.bare);
      for (let i = 0; i < 6; i++) m.cyl(-0.65 + i * 0.26, 0.16, 0.38, 0.045, 0.04, 0.64, 7, '#8f1f1c', MAT.bare);
      for (const x of [-0.39, 0, 0.39])
        m.box(x, 0.16, 0.26, 0.24, 0.5, 0.03, x ? '#7a4a2a' : '#ffbe68', x ? MAT.bare : MAT.window, 0.1);
      roof(m, 1.9, 1.34, 0.78, 0.74, { curl: 0.3, hip: 0.2, n: 16 });
      for (const s of [-1, 1]) {
        m.ball(s * 0.16, 1.58, 0, 0.05, GOLD, MAT.metal, 0, 6);
        m.bar([s * 0.24, 1.56, 0], [s * 0.5, 1.64, 0], 0.05, '#e9b02e', MAT.bare);
        lamp(m, s * 0.52, 0.58, 0.54, 1);
      }
      m.ball(0, 1.62, 0, 0.075, '#ff7a3c', MAT.metal, 0, 8);
    },
    { s: k },
  );
  for (const s of k < 1 ? [-1] : [-1, 1]) {
    m.bar([s * 0.76, 0, 0.66], [s * 0.76, 1.15, 0.66], 0.03, CANE, MAT.bare);
    m.quad(
      [s * 0.76, 1.13, 0.66],
      [s * 0.76, 0.78, 0.66],
      [s * 0.76 - s * 0.32, 0.8, 0.68],
      [s * 0.76 - s * 0.32, 1.11, 0.68],
      '#e9b02e',
      MAT.bare,
    );
    m.quad(
      [s * 0.76, 1.07, 0.665],
      [s * 0.76, 0.84, 0.665],
      [s * 0.76 - s * 0.24, 0.86, 0.685],
      [s * 0.76 - s * 0.24, 1.05, 0.685],
      RED,
      MAT.bare,
    );
  }
  m.cyl(0, 0, 0.62, 0.1, 0.14, 0.2, 8, '#9c7a34', MAT.metal);
  m.at(-0.42, 0, 0.66, () => bench(m, 0, 0, 0));
  if (r() < 0.5) pot(m, r, 0.4, 0.7, '#f6a82a');
  ctx.light(0, 0.4, '#ffae5c', 2.5, 1.35);
  ctx.top = 1.6;
}
// Rice on a steep hill, as in Mù Cang Chải: a ragged patch of thin level fields cut into the slope, each with a tall leaning wall of the hill's own rock behind it. Nothing
// stands out from the hill. The front edge of a field is where the slope was, and its back is dug in. Towards the edge of the patch the fields run out to nothing, and the hill
// goes on. Heights are counted from the foot of the hill, so that the fields run on from one plot to the next.
function terraces(m: Builder, ctx: Ctx, rice: Colour[], water: number) {
  const { q, poly } = ctx,
    [X, Z, base] = ctx.place,
    STEP = 0.15,
    N = 28,
    OVER = 4; // the hill is drawn a little way past the plot, over the dip in the ground
  const ease = (a: number, b: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const plan = (u: number, v: number) =>
    [0, 1].map((k) => {
      const a = poly[0][k] + (poly[1][k] - poly[0][k]) * u,
        b = poly[3][k] + (poly[2][k] - poly[3][k]) * u;
      return a + (b - a) * v;
    }) as V2;
  const wave = (x: number, z: number) => Math.sin(x * 3.1 + 1 + Math.sin(z * 1.7)) * Math.cos(z * 2.7 + x * 0.9);
  // the hill, with spurs and hollows in it where the patch is
  const hill = (x: number, z: number) =>
    ctx.ground(x, z) + base + 0.012 + wave(x + X, z + Z) * 0.13 * ease(0.05, 0.5, ctx.patch(x, z));
  type P = [x: number, z: number, high: number, patch: number, wall: number, gx: number, gz: number];
  const at = (u: number, v: number): P => {
    const [x, z] = plan(u, v),
      e = 0.05,
      high = hill(x, z),
      gx = (hill(x + e, z) - hill(x - e, z)) / (2 * e),
      gz = (hill(x, z + e) - hill(x, z - e)) / (2 * e);
    let patch =
      ctx.patch(x, z) - 0.2 + 0.16 * Math.sin((x + X) * 5.3 + Math.sin((z + Z) * 4.1) * 1.4) * Math.cos((z + Z) * 4.7);
    if (ctx.first) patch = Math.min(patch, Math.hypot(x, z) - 0.62); // the rocks at the top stay
    if (ctx.spring) patch = Math.min(patch, (high / base - 0.92) * 4); // and nothing in front of the waterfall
    return [x, z, high, patch, Math.max(0.14, Math.min(0.45, Math.hypot(gx, gz) * 0.4)), gx, gz];
  };
  const clip = (pts: P[], value: (p: P) => number) =>
    pts.flatMap((p, i) => {
      const o = pts[(i + 1) % pts.length],
        [a, b] = [value(p), value(o)],
        out: P[] = a >= 0 ? [p] : [];
      if (a !== 0 && b !== 0 && a > 0 !== b > 0) out.push(p.map((v, k) => v + ((o[k] - v) * a) / (a - b)) as P);
      return out;
    });
  const luck = (k: number) => Math.abs((Math.sin(k * 12.9898 + 3) * 43758.5453) % 1);
  const face = (part: P[], y: (p: P) => number, n: (p: P) => V3, col: Colour, mat: number, aux: (p: P) => number) => {
    for (let i = 1; i < part.length - 1; i++) {
      const [a, b, c] = [part[0], part[i], part[i + 1]],
        turn = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0,
        t = [a, turn ? b : c, turn ? c : b];
      m.tri(...(t.map((p) => [p[0], y(p) - base, p[1]]) as [V3, V3, V3]), col, mat, t.map(aux), t.map(n));
    }
  };
  const slope = (p: P, steep: number): V3 => {
    const l = Math.hypot(p[5] * steep, 1, p[6] * steep);
    return [(-p[5] * steep) / l, 1 / l, (-p[6] * steep) / l];
  };
  const level = (h: number) => Math.floor(h / STEP + 1e-6);
  const cut = (p: P) => ease(-0.02, 0.1, p[3]);
  const draw = (tri: P[]) => {
    if (tri.every((p) => p[3] <= -0.02))
      return face(
        tri,
        (p) => p[2],
        (p) => slope(p, 1),
        '#ffffff',
        MAT.ground,
        () => 0,
      );
    const heights = tri.map((p) => p[2]);
    for (let k = level(Math.min(...heights)); k * STEP < Math.max(...heights); k++) {
      const lo = k * STEP,
        f = (p: P) => (p[2] - lo) / STEP,
        part = clip(
          clip(tri, (p) => p[2] - lo),
          (p) => lo + STEP - p[2],
        );
      if (part.length < 3) continue;
      const back = (p: P) => 1 - p[4] - f(p), // below 0 in the wall behind the field
        ends = 0.05 + luck(k * 1.7) * 0.1, // some fields go further than others
        y = (p: P) => {
          const dug = lo + STEP * Math.max(0, 1 - (1 - f(p)) / p[4]);
          return p[2] + (dug - p[2]) * cut(p);
        },
        rock = (p: P) => 0.85 * cut(p);
      const floor = clip(part, back),
        field = clip(floor, (p) => p[3] - ends),
        wet = luck(k) < water;
      face(
        clip(part, (p) => -back(p)),
        y,
        (p) => slope(p, 1 + (1 / p[4] - 1) * cut(p)),
        '#ffffff',
        MAT.ground,
        rock,
      );
      face(
        clip(floor, (p) => ends - p[3]),
        y,
        (p) => slope(p, 1 - cut(p)),
        '#ffffff',
        MAT.ground,
        () => 0,
      );
      // the bank along the front, and what it holds in
      const up = (): V3 => [0, 1, 0],
        bank = (p: P) => f(p) - 0.09;
      face(
        clip(field, (p) => -bank(p)),
        (p) => y(p) + 0.012,
        up,
        wet ? '#8a8248' : '#7f8a3c',
        MAT.bare,
        () => 0,
      );
      face(
        clip(field, bank),
        (p) => y(p) + (wet ? 0 : 0.012),
        up,
        wet ? WET : rice[Math.floor(luck(k * 7.3) * rice.length)],
        wet ? MAT.water : MAT.bare,
        () => 0,
      );
    }
  };
  const row = [...Array(N + 1 + OVER * 2)].map((_, i) => (i - OVER) / N),
    grid = row.map((u) => row.map((v) => at(u, v)));
  for (let i = 0; i < row.length - 1; i++)
    for (let j = 0; j < row.length - 1; j++) {
      const out = i < OVER || j < OVER || i >= N + OVER || j >= N + OVER;
      if (out && ctx.patch(...plan((i + 0.5 - OVER) / N, (j + 0.5 - OVER) / N)) > 0) continue; // that plot has its own
      const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
      draw([a, b, c]);
      draw([a, c, d]);
    }

  // What grew and lay there before is still there, all round the patch.
  if (ctx.first) crag(m, ctx);
  const wild = (x: number, z: number) => {
    const y = hill(x, z) - base;
    if (q() < 0.5) m.ball(x, y - 0.02, z, 0.09 + q() * 0.1, pick(q, ['#8d8a80', '#7b776c']), MAT.bare, 0, 7, 0.75);
    else m.ball(x, y + 0.04, z, 0.1 + q() * 0.1, pick(q, ['#5d9a44', LEAF, '#4f8f3e']), MAT.bare, 0, 8, 0.85);
  };
  for (let i = 0; i < 26; i++) {
    const [u, v] = [q(), q()],
      p = at(0.05 + u * 0.9, 0.05 + v * 0.9);
    if (p[3] < -0.06 && !ctx.spring && !(ctx.first && Math.hypot(p[0], p[1]) < 0.6)) wild(p[0], p[1]);
  }
  // and here and there a hut to keep an eye on the birds from
  if (!ctx.spring && !ctx.first && q() < 0.35) {
    const p = at(0.4 + q() * 0.2, 0.4 + q() * 0.2);
    m.at(
      p[0],
      level(p[2]) * STEP - base,
      p[1],
      () => {
        for (const s of [-1, 1])
          for (const e of [-1, 1]) m.bar([s * 0.08, -0.1, e * 0.06], [s * 0.08, 0.24, e * 0.06], 0.02, WOOD, MAT.bare);
        m.box(0, 0.11, 0, 0.21, 0.02, 0.17, CANE, MAT.bare);
        m.box(0, 0.13, -0.06, 0.18, 0.1, 0.015, '#a9793f', MAT.bare);
        roof(m, 0.32, 0.27, 0.23, 0.12, { col: '#b8923f', curl: 0, hip: 0.1, n: 6 });
      },
      { ry: ctx.aim.ry },
    );
  }
  ctx.top = 0.3;
}
// the rocks at the very top
function crag(m: Builder, ctx: Ctx) {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3,
      d = i ? 0.45 : 0;
    m.cyl(
      Math.cos(a) * d,
      ctx.ground(Math.cos(a) * d, Math.sin(a) * d) - 0.65,
      Math.sin(a) * d,
      0.44 - i * 0.03,
      0.1,
      1.2 - i * 0.1,
      6,
      mix('#8d8a80', '#6f6d66', ctx.r()),
      MAT.bare,
    );
  }
}
Object.assign(MODELS, VILLAGE);

// ---------- those who live there ----------
const COATS = ['#c8281e', '#2f8f83', '#e9a22e', '#6a62b0', '#c2507a', '#4f8d4a', '#e0703a', '#3f7fb0'];
// A villager: a long tunic over pale trousers, and a cone of a hat, or black hair for those who left it at home.
export function villager(m: Builder, r: Rand, { hat = r() < 0.55, arms = 0 } = {}) {
  const coat = pick(r, COATS),
    skin = pick(r, ['#f0c69c', '#e2b184', '#d09a6c']);
  for (const s of [-1, 1]) m.bar([s * 0.045, 0, 0], [s * 0.04, 0.14, 0], 0.055, '#f3ead6', MAT.bare);
  m.lathe(
    [
      [0.115, 0.06],
      [0.1, 0.16],
      [0.07, 0.28],
      [0.045, 0.32],
    ],
    9,
    coat,
    MAT.bare,
  );
  m.bar([0.02, 0.3, 0.06], [0.05, 0.16, 0.095], 0.014, GOLD, MAT.bare);
  m.ball(0, 0.385, 0, 0.08, skin, MAT.bare, 0, 9);
  for (const s of [-1, 1]) {
    m.bar([s * 0.075, 0.27, 0], [s * (0.125 + arms * 0.08), 0.16 + arms * 0.13, 0.05], 0.042, coat, MAT.bare);
    m.gem(s * 0.028, 0.39, 0.074, 0.012, DARK, MAT.bare);
  }
  if (hat) m.cyl(0, 0.425, 0, 0.17, 0, 0.13, 12, '#ead9a0', MAT.bare);
  else {
    m.ball(0, 0.41, -0.014, 0.084, '#2b211d', MAT.bare, 0, 8, 0.9);
    m.ball(0, 0.47, -0.05, 0.035, '#2b211d', MAT.bare, 0, 6);
  }
}
export function buffalo(m: Builder) {
  const c = '#5a5458';
  m.ball(0, 0.36, 0, 0.23, c, MAT.bare, 0, 10, 0.85);
  m.ball(0, 0.37, -0.22, 0.21, c, MAT.bare, 0, 10, 0.85);
  m.bar([0, 0.4, 0.15], [0, 0.4, 0.36], 0.2, c, MAT.bare);
  m.ball(0, 0.4, 0.42, 0.13, c, MAT.bare, 0, 8, 0.9);
  m.ball(0, 0.35, 0.53, 0.085, '#8a8083', MAT.bare, 0, 7, 0.8);
  m.bar([0, 0.4, -0.42], [0, 0.18, -0.5], 0.022, '#3a3538', MAT.bare);
  for (const s of [-1, 1]) {
    for (const z of [0.1, -0.28]) m.bar([s * 0.12, 0.24, z], [s * 0.12, 0, z], 0.075, '#47424a', MAT.bare);
    let p: V3 = [s * 0.08, 0.48, 0.4];
    for (const q of [
      [0.24, 0.52, 0.36],
      [0.33, 0.62, 0.28],
      [0.3, 0.74, 0.22],
    ]) {
      const n: V3 = [s * q[0], q[1], q[2]];
      m.bar(p, n, 0.045, '#2f2b2c', MAT.bare);
      p = n;
    }
    m.gem(s * 0.085, 0.43, 0.51, 0.016, '#1c1818', MAT.bare);
  }
}
// Who goes along the road: a buffalo cart with a family in it, or with rice; a handcart; a bicycle; and a shoulder pole, with fruit or with rice.
// Each stands on y = 0 and goes towards +z.
export const GOERS = ['family', 'harvest', 'handcart', 'bicycle', 'fruit', 'sheaves'] as const;
export type Goer = (typeof GOERS)[number];
export function traveller(m: Builder, r: Rand, who: Goer) {
  const k = GOERS.indexOf(who);
  const wheel = (x: number, y: number, z: number, R: number, spokes: number, col: Colour, w = 0.03) => {
    for (let i = 0; i < 14; i++) {
      const [a, b] = [(i / 14) * TAU, ((i + 1) / 14) * TAU];
      m.bar(
        [x, y + Math.sin(a) * R, z + Math.cos(a) * R],
        [x, y + Math.sin(b) * R, z + Math.cos(b) * R],
        w,
        col,
        MAT.bare,
      );
    }
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * TAU;
      m.bar([x, y, z], [x, y + Math.sin(a) * R, z + Math.cos(a) * R], w * 0.6, col, MAT.bare);
    }
  };
  if (k < 2) {
    m.at(0, 0, 0.72, () => {
      buffalo(m);
      m.bar([-0.3, 0.57, 0.17], [0.3, 0.57, 0.17], 0.05, WOOD, MAT.bare); // the yoke
    });
    m.at(0, 0, -0.42, () => {
      for (const s of [-1, 1]) {
        wheel(s * 0.35, 0.23, -0.05, 0.22, 8, '#6b432c', 0.042);
        m.bar([s * 0.26, 0.3, -0.45], [s * 0.27, 0.54, 1.28], 0.04, '#8a5a34', MAT.bare); // the shafts, as far as the yoke
        for (const z of [-0.42, -0.05, 0.32]) m.bar([s * 0.29, 0.3, z], [s * 0.33, 0.52, z], 0.03, CANE, MAT.bare);
        m.bar([s * 0.33, 0.52, -0.44], [s * 0.33, 0.52, 0.34], 0.032, CANE, MAT.bare);
      }
      m.bar([-0.35, 0.23, -0.05], [0.35, 0.23, -0.05], 0.045, '#5a3a26', MAT.bare);
      m.box(0, 0.28, -0.05, 0.6, 0.05, 0.84, '#a9793f', MAT.bare);
      m.at(-0.1, 0.33, 0.24, () => villager(m, r, { hat: true }), { s: 0.86 });
      if (k) {
        for (let i = 0; i < 14; i++)
          m.at((i % 3) * 0.17 - 0.17, 0.33 + Math.floor(i / 9) * 0.13, -0.38 + (Math.floor(i / 3) % 3) * 0.17, () =>
            m.cyl(0, 0, 0, 0.09, 0.07, 0.16, 7, i % 2 ? '#f3c94c' : '#dba12a', MAT.bare),
          );
        return;
      }
      m.at(0.13, 0.33, 0.0, () => villager(m, r, { hat: false }), { s: 0.66, ry: 0.5 });
      tree(m, r, 0.08, -0.32, 0.5, { y: 0.3, leaf: PINK, dots: '#fff4e0' });
      for (let i = 0; i < 3; i++)
        m.ball(-0.18 + (i % 2) * 0.13, 0.39, -0.3 + i * 0.11, 0.085, '#d9c08a', MAT.bare, 0, 7, 0.9);
    });
    return;
  }
  if (k === 2) {
    // pulled by hand
    for (const s of [-1, 1]) {
      wheel(s * 0.27, 0.17, -0.16, 0.16, 6, '#4a4340', 0.032);
      m.bar([s * 0.19, 0.24, -0.45], [s * 0.14, 0.27, 0.42], 0.03, CANE, MAT.bare);
    }
    m.bar([-0.14, 0.27, 0.42], [0.14, 0.27, 0.42], 0.03, CANE, MAT.bare);
    m.box(0, 0.22, -0.18, 0.44, 0.04, 0.56, '#a9793f', MAT.bare);
    for (const s of [-1, 1]) m.box(s * 0.21, 0.26, -0.18, 0.02, 0.12, 0.56, '#8f6434', MAT.bare);
    for (let i = 0; i < 9; i++)
      m.box(
        (i % 3) * 0.12 - 0.12,
        0.26 + (i > 5 ? 0.09 : 0),
        -0.36 + (Math.floor(i / 3) % 2) * 0.16,
        0.1,
        0.085,
        0.13,
        i % 2 ? '#4f8d4a' : '#5d9a44',
        MAT.bare,
      ); // bánh chưng
    pot(m, r, 0, -0.02, '#f6a82a');
    m.at(0, 0, 0.34, () => villager(m, r, { hat: true }), { rx: 0.16 });
    return;
  }
  if (k === 3) {
    // a bicycle with the whole flower market behind the saddle
    for (const z of [-0.27, 0.27]) wheel(0, 0.15, z, 0.14, 6, '#3a3538', 0.02);
    for (const [a, b] of [
      [
        [0, 0.15, -0.27],
        [0, 0.34, -0.08],
      ],
      [
        [0, 0.15, -0.27],
        [0, 0.17, 0],
      ],
      [
        [0, 0.17, 0],
        [0, 0.34, -0.08],
      ],
      [
        [0, 0.17, 0],
        [0, 0.34, 0.2],
      ],
      [
        [0, 0.15, 0.27],
        [0, 0.42, 0.19],
      ],
      [
        [-0.11, 0.42, 0.17],
        [0.11, 0.42, 0.17],
      ],
    ] as [V3, V3][])
      m.bar(a, b, 0.022, '#2f6f8f', MAT.bare);
    m.at(0, 0.25, -0.05, () => villager(m, r, { hat: true, arms: 0.4 }), { rx: 0.1 });
    for (const s of [-1, 1]) {
      m.cyl(s * 0.15, 0.14, -0.29, 0.09, 0.12, 0.16, 8, '#c9a05a', MAT.bare);
      for (let i = 0; i < 9; i++)
        m.ball(
          s * 0.15 + (r() - 0.5) * 0.2,
          0.34 + r() * 0.12,
          -0.29 + (r() - 0.5) * 0.2,
          0.045,
          pick(r, ['#ffd44a', PINK, '#ff7a3a', '#ffffff']),
          MAT.bare,
          0,
          6,
        );
    }
    return;
  }
  // a shoulder pole, and a basket at either end of it
  villager(m, r, { hat: true });
  m.bar([0.05, 0.34, -0.42], [0.05, 0.37, 0], 0.024, CANE, MAT.bare);
  m.bar([0.05, 0.37, 0], [0.05, 0.34, 0.42], 0.024, CANE, MAT.bare);
  for (const z of [-0.4, 0.4]) {
    for (const s of [-1, 1]) m.bar([0.05, 0.34, z], [0.05 + s * 0.1, 0.13, z], 0.008, DARK, MAT.bare);
    m.cyl(0.05, 0.06, z, 0.08, 0.13, 0.08, 9, '#c9a05a', MAT.bare);
    if (k === 5) {
      m.cyl(0.05, 0.13, z, 0.06, 0.13, 0.17, 8, '#f3c94c', MAT.bare);
      continue;
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      m.ball(
        0.05 + Math.cos(a) * 0.06,
        0.16,
        z + Math.sin(a) * 0.06,
        0.042,
        z > 0 ? '#f6a82a' : '#7fae45',
        MAT.bare,
        0,
        6,
      );
    }
  }
}
export function stork(m: Builder) {
  m.ball(0, 0.26, 0, 0.07, '#ffffff', MAT.bare, 0, 7, 0.8);
  m.tri([-0.05, 0.27, -0.03], [0.05, 0.27, -0.03], [0, 0.24, -0.17], '#e6e6e2', MAT.bare);
  m.bar([0, 0.29, 0.05], [0, 0.43, 0.08], 0.026, '#ffffff', MAT.bare);
  m.ball(0, 0.44, 0.09, 0.032, '#ffffff', MAT.bare, 0, 6);
  m.bar([0, 0.44, 0.11], [0, 0.41, 0.22], 0.014, '#e9a22e', MAT.bare);
  for (const s of [-1, 1]) m.bar([s * 0.02, 0.21, 0], [s * 0.022, 0, 0], 0.012, '#4a4340', MAT.bare);
}
export function bird(m: Builder, s: number) {
  // one wing of a stork on its way
  m.tri([0, 0, 0.06], [0, 0, -0.06], [s * 0.34, 0.03, -0.05], '#ffffff', MAT.bare);
  m.tri([0, 0, 0.06], [s * 0.34, 0.03, -0.05], [s * 0.2, 0.02, 0.07], '#f4f4f0', MAT.bare);
}
export function chicken(m: Builder, r: Rand) {
  const c = pick(r, ['#a8522a', '#e9c98c', '#f2eee2', '#6b3a26']);
  m.ball(0, 0.1, 0, 0.075, c, MAT.bare, 0, 7, 0.95);
  m.ball(0, 0.19, 0.06, 0.04, c, MAT.bare, 0, 6);
  m.gem(0, 0.235, 0.06, 0.025, RED, MAT.bare);
  m.gem(0, 0.185, 0.105, 0.014, '#e9a22e', MAT.bare);
  m.tri([-0.03, 0.12, -0.05], [0.03, 0.12, -0.05], [0, 0.24, -0.13], mix(c, '#2a1a14', 0.45), MAT.bare);
  for (const s of [-1, 1]) m.bar([s * 0.025, 0.05, 0], [s * 0.025, 0, 0.01], 0.011, '#e9a22e', MAT.bare);
}
export function duck(m: Builder, white: boolean) {
  const c = white ? '#fbf6ea' : '#a5834f';
  m.ball(0, 0.05, 0, 0.075, c, MAT.bare, 0, 8, 0.72);
  m.tri([-0.035, 0.07, -0.05], [0.035, 0.07, -0.05], [0, 0.11, -0.13], c, MAT.bare);
  m.ball(0, 0.14, 0.055, 0.04, white ? c : '#2f6f4a', MAT.bare, 0, 7);
  m.box(0, 0.125, 0.105, 0.034, 0.014, 0.05, '#f0982a', MAT.bare);
}
export function dog(m: Builder) {
  const c = '#c98d4e';
  m.ball(0, 0.17, 0, 0.07, c, MAT.bare, 0, 7);
  m.ball(0, 0.17, -0.1, 0.066, c, MAT.bare, 0, 7);
  m.ball(0, 0.25, 0.09, 0.055, c, MAT.bare, 0, 7);
  m.gem(0, 0.235, 0.145, 0.026, '#5a3a24', MAT.bare);
  m.bar([0, 0.2, -0.16], [0, 0.3, -0.2], 0.025, c, MAT.bare);
  for (const s of [-1, 1]) {
    m.gem(s * 0.035, 0.31, 0.08, 0.022, '#8a5a30', MAT.bare);
    for (const z of [0.04, -0.12]) m.bar([s * 0.04, 0.12, z], [s * 0.04, 0, z], 0.024, c, MAT.bare);
  }
}
export function kite(m: Builder, i: number) {
  const [a, b] = [
    ['#e0261b', '#ffd257'],
    ['#2f9a8a', '#fff3dc'],
    ['#e9762e', '#ffe08a'],
    ['#6a62b0', '#ffc3d4'],
  ][i % 4];
  m.quad([0, 0.34, 0], [-0.26, 0.05, 0], [0, -0.3, 0], [0.26, 0.05, 0], a, MAT.cloth);
  m.quad([0, 0.17, 0.005], [-0.13, 0.03, 0.005], [0, -0.15, 0.005], [0.13, 0.03, 0.005], b, MAT.cloth);
  for (let k = 0; k < 5; k++)
    m.quad(
      [-0.03, -0.3 - k * 0.1, 0],
      [0.03, -0.3 - k * 0.1, 0],
      [0.03 + (k % 2) * 0.04, -0.4 - k * 0.1, 0],
      [-0.03 + (k % 2) * 0.04, -0.4 - k * 0.1, 0],
      k % 2 ? b : a,
      MAT.cloth,
    );
}
// The lion: a big head that nods, and a coat with two people under it.
export function lionHead(m: Builder) {
  m.ball(0, 0.1, 0, 0.19, '#e0261b', MAT.bare, 0, 10, 0.9);
  m.ball(0, 0.0, 0.13, 0.13, '#ffd257', MAT.bare, 0, 9, 0.6);
  m.box(0, -0.06, 0.2, 0.2, 0.03, 0.1, '#ffffff', MAT.bare);
  m.cyl(0, 0.24, 0.04, 0.045, 0, 0.13, 6, GOLD, MAT.metal);
  for (const s of [-1, 1]) {
    m.ball(s * 0.085, 0.15, 0.15, 0.05, '#ffffff', MAT.bare, 0, 7);
    m.gem(s * 0.088, 0.15, 0.2, 0.024, DARK, MAT.bare);
    m.ball(s * 0.19, 0.2, -0.02, 0.06, '#ffd257', MAT.bare, 0, 6);
  }
  for (let i = 0; i < 9; i++)
    m.ball(
      Math.cos((i / 8) * Math.PI) * 0.2,
      0.04 + Math.sin((i / 8) * Math.PI) * 0.2,
      -0.08,
      0.065,
      i % 2 ? '#fff3dc' : '#ffb03c',
      MAT.bare,
      0,
      6,
    );
}
export function lionBack(m: Builder) {
  for (let i = 0; i < 5; i++)
    m.ball(
      0,
      0.24 + Math.sin((i / 4) * Math.PI) * 0.03,
      -i * 0.13,
      0.145,
      i % 2 ? '#ffd257' : '#e0261b',
      MAT.bare,
      0,
      8,
      0.8,
    );
  for (const z of [-0.05, -0.46])
    for (const s of [-1, 1]) m.bar([s * 0.06, 0.18, z], [s * 0.06, 0, z], 0.06, '#ffb03c', MAT.bare);
  m.bar([0, 0.28, -0.56], [0, 0.42, -0.68], 0.05, '#fff3dc', MAT.bare);
}
export function table(m: Builder) {
  // the feast: a low round tray, and everybody around it
  m.cyl(0, 0, 0, 0.3, 0.33, 0.09, 14, '#c9542e', MAT.bare);
  m.cyl(0, 0.09, 0, 0.35, 0.35, 0.02, 14, '#e9b44c', MAT.metal);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    m.cyl(Math.cos(a) * 0.21, 0.11, Math.sin(a) * 0.21, 0.045, 0.07, 0.03, 8, TRIM, MAT.bare);
    m.ball(
      Math.cos(a) * 0.21,
      0.135,
      Math.sin(a) * 0.21,
      0.045,
      ['#d8402c', '#6fae3e', '#f6c04a', '#b06a3a', '#f6942a', '#fff6e0'][i],
      MAT.bare,
      0,
      6,
      0.6,
    );
  }
  m.box(0, 0.11, 0, 0.13, 0.07, 0.13, '#4c8a3c', MAT.bare);
}
export function envelope(m: Builder) {
  m.box(0, 0, 0, 0.09, 0.13, 0.014, '#e0261b', MAT.bare);
  m.box(0, 0.04, 0, 0.035, 0.045, 0.02, '#ffd257', MAT.bare);
}
