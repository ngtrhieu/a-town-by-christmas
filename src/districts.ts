// What grows when two of a kind stand side by side. The oldest stays what it is; the others become what
// goes with it, so that lamps make a park, carousels a fair and clock towers a town hall square.
import { MAT, mix, trs } from './mesh.ts';
import {
  MODELS,
  inset,
  conifer,
  person,
  garland,
  edge,
  V,
  mid,
  pick,
  windowAt,
  doorAt,
  gable,
  hip,
  lampPost,
  lampStone,
  bench,
  present,
  shore,
  fence,
  penguin,
  horse,
  floor,
  gates,
  spun,
  facing,
  snowfolk,
  TAU,
  TRIM,
  WOOD,
  DARK,
  GOLD,
  RED,
  GREEN,
  SNOW,
  STONE,
  BULBS,
} from './models.ts';
import { rng } from './grid.ts';
import type { Rand, V2 } from './grid.ts';
import type { Builder, Colour, V3 } from './mesh.ts';
import type { Ctx, Model } from './models.ts';

const ring = (n: number, fn: (c: number, s: number, a: number, i: number) => void, spin = 0) => {
  for (let i = 0; i < n; i++) {
    const a = spin + (i / n) * TAU;
    fn(Math.cos(a), Math.sin(a), a, i);
  }
};
const oblong = (w: number, d: number): V2[] => [
  [-w / 2, d / 2],
  [w / 2, d / 2],
  [w / 2, -d / 2],
  [-w / 2, -d / 2],
];
function walls(m: Builder, P: V2[], y: number, h: number, col: Colour) {
  P.forEach((a, i) => {
    const b = P[(i + 1) % 4];
    m.quad(V(a, y), V(b, y), V(b, y + h), V(a, y + h), col, MAT.bare);
  });
}
function pennant(m: Builder, x: number, y: number, z: number, h: number, col: Colour) {
  m.bar([x, y, z], [x, y + h, z], 0.022, TRIM, MAT.bare);
  m.tri([x, y + h, z], [x, y + h - 0.15, z], [x + 0.26, y + h - 0.075, z], col, MAT.bare);
}
function awning(m: Builder, w: number, y0: number, y1: number, z0: number, z1: number, col: Colour, n = 6) {
  for (let k = 0; k < n; k++) {
    const x0 = -w / 2 + (k * w) / n,
      x1 = x0 + w / n,
      c = k % 2 ? TRIM : col;
    m.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], c, MAT.bare);
    m.tri([x0, y0, z0], [x1, y0, z0], [(x0 + x1) / 2, y0 - 0.08, z0], c, MAT.bare);
  }
}
function booth(m: Builder, r: Rand, col: Colour, goods?: () => void) {
  // a stall that faces +z
  m.box(0, 0, 0, 0.6, 0.3, 0.26, '#8a5a38', MAT.bare);
  m.box(0, 0.3, 0, 0.66, 0.03, 0.32, TRIM, MAT.bare);
  goods?.();
  for (const s of [-0.3, 0.3])
    for (const z of [-0.18, 0.14]) m.bar([s, 0, z], [s, z < 0 ? 1.04 : 0.86, z], 0.03, WOOD, MAT.bare);
  awning(m, 0.72, 0.84, 1.06, 0.26, -0.22, col);
  m.snow([-0.33, 0.9, 0.16], [0.33, 0.9, 0.16], [0.33, 1.06, -0.2], [-0.33, 1.06, -0.2], 0.07, { g: 4 });
  m.gem(0, 0.76, 0, 0.05, '#ffd48a', MAT.bulb);
}
function barrel(m: Builder, x: number, z: number, s = 1) {
  m.at(
    x,
    0,
    z,
    () => {
      m.lathe(
        [
          [0.1, 0],
          [0.13, 0.14],
          [0.1, 0.29],
          [0, 0.29],
        ],
        9,
        '#8a5a38',
      );
      m.lathe(
        [
          [0.124, 0.08],
          [0.128, 0.11],
        ],
        9,
        DARK,
        MAT.metal,
      );
    },
    { s },
  );
}
function crate(m: Builder, x: number, z: number, s: number, ry: number, y = 0) {
  m.at(
    x,
    y,
    z,
    () => {
      m.box(0, 0, 0, s, s, s, '#a9744a', MAT.bare);
      for (const k of [0, s - 0.03]) m.box(0, k, 0, s + 0.02, 0.03, s + 0.02, WOOD, MAT.bare);
    },
    { ry },
  );
}
function log(m: Builder, x: number, z: number, ry: number, len = 0.6) {
  m.at(
    x,
    0.08,
    z,
    () => m.at(-len / 2, 0, 0, () => m.cyl(0, 0, 0, 0.075, 0.075, len, 8, WOOD, MAT.bare), { rz: -Math.PI / 2 }),
    { ry },
  );
}
function hound(b: Builder, col: Colour) {
  b.ball(0, 0.17, 0, 0.075, col, MAT.bare, 0, 7, 0.95);
  b.ball(0, 0.18, 0.1, 0.075, '#f7f3ec', MAT.bare, 0, 7);
  b.ball(0, 0.27, 0.17, 0.06, col, MAT.bare, 0, 7);
  b.gem(0, 0.255, 0.235, 0.026, '#f7f3ec', MAT.bare);
  b.gem(0, 0.262, 0.262, 0.011, DARK, MAT.bare);
  b.bar([0, 0.2, -0.07], [0, 0.32, -0.14], 0.045, col, MAT.bare);
  for (const s of [-1, 1]) {
    b.at(s * 0.035, 0.31, 0.15, () => b.cyl(0, 0, 0, 0.022, 0, 0.06, 4, col, MAT.bare));
    for (const z of [0.09, -0.05]) b.bar([s * 0.04, 0.14, z], [s * 0.04, 0, z], 0.028, '#f7f3ec', MAT.bare);
  }
}
function monkey(b: Builder) {
  b.ball(0, 0.08, 0, 0.1, '#b7a08c', MAT.bare, 0, 8, 1);
  b.ball(0, 0.22, 0.02, 0.085, '#c4ae99', MAT.bare, 0, 8);
  b.ball(0, 0.21, 0.07, 0.055, '#d9705f', MAT.bare, 0, 7);
  for (const s of [-1, 1]) {
    b.gem(s * 0.022, 0.228, 0.122, 0.01, DARK, MAT.bare);
    b.gem(s * 0.085, 0.23, 0.02, 0.022, '#d9705f', MAT.bare);
  }
  b.ball(0, 0.29, 0, 0.055, SNOW, MAT.bare, 0, 7, 0.5);
}
function sheep(m: Builder, x: number, z: number, ry: number) {
  m.at(
    x,
    0,
    z,
    () => {
      m.ball(0, 0.17, 0, 0.12, '#f4efe4', MAT.bare, 0, 8, 0.85);
      m.ball(0, 0.2, 0.13, 0.055, DARK, MAT.bare, 0, 7);
      for (const s of [-1, 1])
        for (const q of [-0.06, 0.06]) m.bar([s * 0.05, 0.1, q], [s * 0.05, 0, q], 0.025, DARK, MAT.bare);
    },
    { ry },
  );
}
function crystal(m: Builder, x: number, z: number, h: number, w: number, col = '#bfe6fb', y = 0) {
  m.at(
    x,
    y,
    z,
    () =>
      m.lathe(
        [
          [w * 0.7, 0],
          [w, h * 0.55],
          [0, h],
        ],
        6,
        col,
        MAT.ice,
        0.5,
        { smooth: false },
      ),
    { rx: Math.sin(x * 9) * 0.12, rz: Math.cos(z * 7) * 0.12 },
  );
}
function rowboat(b: Builder, col: Colour) {
  const st = 8,
    prof = (t: number) => [
      Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.14)) ** 0.6 * 0.2,
      0.2 + (2 * t - 1) ** 2 * 0.09,
      (t * 2 - 1) * 0.5,
    ];
  for (let i = 0; i < st; i++)
    for (const s of [-1, 1]) {
      const [w0, y0, z0] = prof(i / st),
        [w1, y1, z1] = prof((i + 1) / st);
      b.quad([0, 0, z0 * 0.85], [0, 0, z1 * 0.85], [s * w1, y1, z1], [s * w0, y0, z0], col, MAT.bare);
      b.bar([s * w0, y0, z0], [s * w1, y1, z1], 0.03, TRIM, MAT.bare);
      b.tri(
        [0, y0 - 0.1, z0 * 0.96],
        [s * w0 * 0.86, y0 - 0.08, z0],
        [s * w1 * 0.86, y1 - 0.08, z1],
        '#a9744a',
        MAT.bare,
      );
      b.tri([0, y0 - 0.1, z0 * 0.96], [0, y1 - 0.1, z1 * 0.96], [s * w1 * 0.86, y1 - 0.08, z1], '#a9744a', MAT.bare);
    }
  for (const z of [-0.18, 0.12]) b.box(0, 0.15, z, 0.32, 0.03, 0.09, WOOD, MAT.bare);
}

const NEW: Record<string, Model> = {
  // ---------- lamps: a park ----------
  fountain(m, ctx) {
    const { r, q } = ctx,
      stone = pick(q, ['#c9c2ba', '#b7b2b8', '#d2c3ab']),
      tint = pick(q, ['#9fdcff', '#b9f0ff', '#a8c8ff']);
    floor(m, ctx, 'lamp');
    gates(m, ctx, 'lamp');
    m.lathe(
      [
        [0.62, 0],
        [0.62, 0.2],
        [0.54, 0.2],
        [0.52, 0.12],
      ],
      24,
      stone,
    );
    m.cyl(0, 0.03, 0, 0.53, 0.53, 0.09, 24, tint, MAT.ice, 0.6);
    m.lathe(
      [
        [0.13, 0.1],
        [0.07, 0.3],
        [0.09, 0.56],
        [0.34, 0.66],
        [0.34, 0.71],
        [0, 0.67],
      ],
      18,
      stone,
    );
    m.lathe(
      [
        [0.05, 0.66],
        [0.04, 0.95],
        [0.17, 1.02],
        [0.17, 1.05],
        [0, 1.03],
      ],
      14,
      stone,
    );
    ring(12, (c, s) => {
      const h = 0.2 + r() * 0.26;
      m.at(c * 0.33, 0.68, s * 0.33, () => m.cyl(0, -h, 0, 0.004, 0.035, h, 5, '#d8f3ff', MAT.ice, 0.7));
    });
    ring(7, (c, s) =>
      m.at(c * 0.16, 1.03, s * 0.16, () => m.cyl(0, -0.22, 0, 0.004, 0.028, 0.22, 5, '#d8f3ff', MAT.ice, 0.7)),
    );
    ring(9, (c, s, a) => {
      let p: V3 = [0, 1.04, 0];
      for (let k = 1; k <= 4; k++) {
        const t = k / 4,
          n: V3 = [c * 0.22 * t, 1.04 + Math.sin(t * 2.6) * 0.3, s * 0.22 * t];
        m.bar(p, n, 0.03, '#e6f8ff', MAT.ice, 0.8);
        p = n;
      }
    });
    ring(16, (c, s, a, i) => m.gem(c * 0.58, 0.225, s * 0.58, 0.028, i % 2 ? '#ffe2a0' : '#bfeaff', MAT.bulb, r()));
    ring(3, (c, s, a) => bench(m, c * 0.8, s * 0.8, -a - Math.PI / 2), q() * TAU);
    ctx.light(0, 0, '#a8dcff', 2.2, 1.1);
    ctx.light(0.4, 0.4, '#ffb45e', 1.6, 0.6);
    ctx.top = 1.4;
  },
  bandstand(m, ctx) {
    const { r, q } = ctx,
      col = pick(q, [GREEN, RED, '#2d5a80', '#8a4d7a']);
    floor(m, ctx, 'lamp');
    gates(m, ctx, 'lamp');
    m.at(
      0,
      0,
      0,
      () => {
        m.lathe(
          [
            [0.7, 0],
            [0.7, 0.2],
            [0, 0.2],
          ],
          8,
          ['#d9cdbb', '#a9744a'],
          MAT.bare,
          0,
          { smooth: false },
        );
        m.box(0, 0, 0.74, 0.34, 0.1, 0.16, STONE);
        ring(
          8,
          (c, s, a, i) => {
            m.bar([c * 0.62, 0.2, s * 0.62], [c * 0.62, 1.12, s * 0.62], 0.045, TRIM, MAT.bare);
            const b = a + TAU / 8,
              p = [Math.cos(b) * 0.62, Math.sin(b) * 0.62];
            if (i !== 1) m.bar([c * 0.62, 0.42, s * 0.62], [p[0], 0.42, p[1]], 0.03, TRIM, MAT.bare);
            garland(m, r, [c * 0.62, 1.1, s * 0.62], [p[0], 1.1, p[1]], 0.09, 0.11);
          },
          TAU / 16,
        );
        m.at(
          0,
          1.12,
          0,
          () => {
            m.lathe(
              [
                [0.78, 0],
                [0.42, 0.28],
                [0.1, 0.62],
                [0, 0.66],
              ],
              16,
              null,
              MAT.bare,
              0,
              { stripes: [col, col, TRIM, TRIM] },
            );
            m.ball(0, 0.7, 0, 0.07, GOLD, MAT.metal, 0, 8);
            m.poly(
              [...Array(8)].map((_, i) => [Math.cos((i / 8) * TAU) * 0.74, Math.sin((i / 8) * TAU) * 0.74]),
              0.005,
              '#ffd99a',
              MAT.window,
              0,
            );
          },
          { ry: TAU / 16 },
        );
        [
          [-0.26, 0.1, 0.4],
          [0.26, 0.1, -0.4],
          [0, -0.24, 0],
        ].forEach(([x, z, ry], i) =>
          m.at(
            x,
            0.2,
            z,
            () => {
              person(m, r, { coat: col, arms: 1 });
              if (i === 0)
                m.at(0, 0.3, 0.1, () => m.cyl(0, 0, 0, 0.016, 0.075, 0.26, 9, GOLD, MAT.metal), { rx: 1.35 });
              else if (i === 1) {
                m.ball(0.03, 0.2, 0.13, 0.1, '#a9602f', MAT.bare, 0, 8);
                m.bar([0.03, 0.28, 0.14], [-0.02, 0.46, 0.16], 0.03, WOOD, MAT.bare);
              } else
                m.at(0, 0.18, 0.18, () => {
                  m.cyl(0, -0.08, -0.05, 0.13, 0.13, 0.13, 12, RED, MAT.bare);
                  m.cyl(0, 0.045, -0.05, 0.135, 0.135, 0.015, 12, TRIM, MAT.bare);
                });
            },
            { ry },
          ),
        );
      },
      { ry: facing(ctx) },
    );
    ctx.light(0, 0, '#ffc070', 2.6, 1.7);
    ctx.top = 1.8;
  },
  topiary(m, ctx) {
    const { r, q } = ctx,
      tw = pick(q, ['#fff0c8', '#cfeaff', '#ffd9e8']);
    floor(m, ctx, 'lamp');
    gates(m, ctx, 'lamp');
    const beds = inset(ctx.poly, 0.34);
    beds.forEach((p, i) => {
      const s = [0.62, 0.62];
      m.at(p[0] * s[0], 0, p[1] * s[1], () => {
        m.box(0, 0, 0, 0.42, 0.2, 0.42, '#2f6b4f', MAT.bare);
        m.snow([-0.21, 0.2, 0.21], [0.21, 0.2, 0.21], [0.21, 0.2, -0.21], [-0.21, 0.2, -0.21], 0.06, { g: 3 });
        if (i % 2)
          m.at(0, 0.18, 0, () => {
            m.ball(0, 0.16, 0, 0.17, '#37795a', MAT.bare, 0, 9);
            m.ball(0, 0.4, 0, 0.11, '#37795a', MAT.bare, 0, 8);
            m.ball(0, 0.5, 0, 0.07, SNOW, MAT.cap, 0.02, 7, 0.5);
          });
        else conifer(m, r, 0, 0, 0.72, { y: 0.15 });
      });
    });
    m.at(
      0,
      0.03,
      0,
      () => {
        // a deer of wire and small lights
        m.cyl(0, 0, 0, 0.3, 0.28, 0.08, 16, STONE);
        const B = (a: V3, b: V3, n = 4) => {
          m.bar(a, b, 0.02, TRIM, MAT.bare);
          for (let k = 0; k <= n; k++)
            m.gem(...(a.map((v, j) => v + ((b[j] - v) * k) / n) as V3), 0.026, tw, MAT.bulb, r());
        };
        for (const s of [-0.06, 0.06]) {
          B([s, 0.08, 0.16], [s, 0.42, 0.13]);
          B([s, 0.08, -0.18], [s, 0.42, -0.14]);
          B([s, 0.42, 0.14], [s, 0.42, -0.15]);
          B([s, 0.58, 0.12], [s, 0.56, -0.15]);
          B([s, 0.42, -0.15], [s, 0.56, -0.15], 2);
          B([s * 0.6, 0.58, 0.13], [s * 0.5, 0.84, 0.24], 3);
          B([s * 0.5, 0.86, 0.24], [s * 0.3, 0.8, 0.4], 2);
          B([s * 0.6, 0.88, 0.22], [s * 2.6, 1.12, 0.14], 3);
          B([s * 1.6, 1.0, 0.18], [s * 1.7, 1.14, 0.28], 2);
        }
      },
      { ry: q() * TAU },
    );
    const e = pick(q, [0, 1, 2, 3]),
      p = ctx.poly[e];
    lampPost(m, ctx, p[0] * 0.2, p[1] * 0.2 * -1, 0.01 + 1.2);
    m.at(p[0] * 0.05 + 0.3, 0.02, p[1] * 0.05 - 0.36, () => person(m, r), { ry: q() * TAU });
    ctx.light(0, 0, '#ffe0a8', 2, 1);
    ctx.top = 1.3;
  },

  // ---------- carousels: a fair ----------
  ferris(m, ctx) {
    const { r, q } = ctx,
      R = 0.82,
      H = 1.12,
      cols = pick(q, [
        [RED, TRIM],
        ['#2f7f7b', GOLD],
        ['#5f6fb0', '#f3b8a8'],
        ['#e2a13f', RED],
      ]),
      ry = facing(ctx),
      n = 8,
      dir = q() < 0.5 ? 1 : -1;
    floor(m, ctx, 'carousel');
    gates(m, ctx, 'carousel');
    spun(m, ctx, ry, () => {
      for (const z of [-0.24, 0.24]) {
        for (const s of [-1, 1]) m.bar([s * 0.42, 0, z * 1.3], [0, H, z], 0.06, TRIM, MAT.bare);
        m.bar([-0.21, H / 2, z * 1.15], [0.21, H / 2, z * 1.15], 0.04, TRIM, MAT.bare);
      }
      m.bar([0, H, -0.27], [0, H, 0.27], 0.07, GOLD, MAT.metal);
      m.box(0, 0, 0, 0.62, 0.12, 0.5, cols[0], MAT.bare);
      m.box(0.62, 0, 0.42, 0.2, 0.4, 0.2, cols[0], MAT.bare);
      m.at(0.62, 0.4, 0.42, () => m.cyl(0, 0, 0, 0.18, 0, 0.16, 4, TRIM, MAT.bare));
      m.at(0.3, 0, 0.6, () => person(m, r));
      m.at(0.08, 0, 0.66, () => person(m, r), { ry: 0.6 });
      const turn = (t: number) => t * 0.32 * dir;
      ctx.part(
        (b) => {
          for (const z of [-0.16, 0.16])
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * TAU,
                c = ((i + 1) / 24) * TAU,
                p = (t: number, k = R): V3 => [Math.cos(t) * k, Math.sin(t) * k, z];
              b.bar(p(a), p(c), 0.032, cols[0], MAT.bare);
              b.gem(...p(a, R + 0.03), 0.032, i % 2 ? '#ffe2a0' : BULBS[(i / 2) % 5], MAT.bulb, r());
              if (i % 3 === 0) {
                b.bar([0, 0, z], p(a), 0.022, cols[1], MAT.bare);
                b.gem(...p(a, R * 0.5), 0.024, '#ffe2a0', MAT.bulb, r());
              }
            }
          b.star(0, 0, 0.2, 0.17, '#ffd35c', MAT.bulb, 0);
        },
        (t) => trs(0, H, 0, 0, 0, turn(t)),
      );
      for (let i = 0; i < n; i++)
        ctx.part(
          (b) => {
            const c = [RED, '#e2a13f', '#2f7f7b', '#5f6fb0'][i % 4];
            b.bar([0, 0, -0.16], [0, 0, 0.16], 0.02, DARK, MAT.metal);
            b.box(0, -0.25, 0, 0.21, 0.1, 0.24, c, MAT.bare);
            for (const s of [-1, 1]) b.bar([s * 0.09, -0.16, 0], [0, 0, 0], 0.016, GOLD, MAT.metal);
            b.at(0, 0, 0, () => b.cyl(0, -0.03, 0, 0.14, 0, 0.08, 8, c, MAT.bare));
            if (i % 3) b.at(0, -0.24, 0, () => person(b, rng(i * 7 + 3)), { s: 0.42 });
          },
          (t) => {
            const a = turn(t) + (i / n) * TAU;
            return trs(Math.cos(a) * R, H + Math.sin(a) * R, 0, 0, 0, Math.sin(t * 1.3 + i) * 0.08);
          },
        );
    });
    ctx.light(0, 0, '#ffc46b', 2.8, 1.7);
    ctx.top = 2.1;
  },
  helter(m, ctx) {
    const { r, q } = ctx,
      H = 1.75,
      cols = pick(q, [
        [RED, TRIM],
        ['#2f7f7b', TRIM],
        ['#e2a13f', RED],
        ['#5f6fb0', TRIM],
      ]),
      dir = q() < 0.5 ? 1 : -1,
      turns = 2.1,
      at = (t: number) => {
        const a = dir * t * turns * TAU,
          k = 0.36 + 0.26 * t;
        return { a, k, y: H * (1 - t) * 0.88 + 0.12 };
      };
    floor(m, ctx, 'carousel');
    gates(m, ctx, 'carousel');
    spun(m, ctx, facing(ctx), () => {
      for (let k = 0; k < 7; k++) {
        const f = (y: number) => 0.36 - 0.13 * y;
        m.lathe(
          [
            [f(k / 7), (H * k) / 7],
            [f((k + 1) / 7), (H * (k + 1)) / 7],
          ],
          14,
          k % 2 ? cols[1] : cols[0],
          MAT.bare,
        );
      }
      m.lathe(
        [
          [0.23, H],
          [0.3, H],
          [0.3, H + 0.05],
          [0, H + 0.05],
        ],
        14,
        GOLD,
        MAT.metal,
      );
      ring(6, (c, s) => m.bar([c * 0.24, H, s * 0.24], [c * 0.24, H + 0.34, s * 0.24], 0.03, TRIM, MAT.bare));
      m.at(0, H + 0.34, 0, () =>
        m.lathe(
          [
            [0.36, 0],
            [0.12, 0.3],
            [0, 0.48],
          ],
          14,
          null,
          MAT.bare,
          0,
          { stripes: cols },
        ),
      );
      pennant(m, 0, H + 0.8, 0, 0.3, cols[0]);
      const n = 44;
      for (let i = 0; i < n; i++) {
        const [p, o] = [i, i + 1].map((v) => at(v / n)),
          w = 0.19,
          pt = (v: { a: number; k: number; y: number }, k: number, y: number): V3 => [
            Math.cos(v.a) * k,
            v.y + y,
            Math.sin(v.a) * k,
          ];
        m.quad(
          pt(p, p.k - w / 2, 0),
          pt(o, o.k - w / 2, 0),
          pt(o, o.k + w / 2, 0),
          pt(p, p.k + w / 2, 0),
          '#f3e3b5',
          MAT.bare,
        );
        m.quad(
          pt(p, p.k + w / 2, -0.05),
          pt(o, o.k + w / 2, -0.05),
          pt(o, o.k + w / 2, 0.09),
          pt(p, p.k + w / 2, 0.09),
          cols[0],
          MAT.bare,
        );
        if (i % 3 === 0) m.gem(...pt(p, p.k + w / 2, 0.11), 0.026, i % 2 ? '#ffe2a0' : BULBS[i % 5], MAT.bulb, r());
        if (i % 7 === 3) m.bar(pt(p, p.k, -0.02), [Math.cos(p.a) * p.k, 0, Math.sin(p.a) * p.k], 0.03, TRIM, MAT.bare);
      }
      m.at(0, 0, 0.36, () => doorAt(m, r, GREEN), { s: 0.7 });
      m.at(-0.66, 0, 0.5, () => person(m, r), { ry: 0.7 });
      for (const off of [0, 0.5])
        ctx.part(
          (b) => {
            b.box(0, 0.01, 0, 0.13, 0.02, 0.2, '#a9744a', MAT.bare);
            b.at(0, 0.02, 0, () => person(b, rng(off * 10 + 4), { arms: 1.6 }), { s: 0.55 });
          },
          (t) => {
            const v = (t * 0.16 + off) % 1,
              g = Math.min(1, v * 1.25),
              p = at(g),
              hide = v > 0.86 ? 0.001 : 1;
            return trs(
              Math.cos(p.a) * p.k,
              p.y + 0.01,
              Math.sin(p.a) * p.k,
              dir > 0 ? -p.a : -p.a + Math.PI,
              0.12,
              0,
              hide,
            );
          },
        );
    });
    ctx.light(0, 0, '#ffc46b', 2.4, 1.3);
    ctx.top = 2.7;
  },
  stalls(m, ctx) {
    const { r, q } = ctx,
      c = [RED, '#2f7f7b', '#e2a13f', '#5f6fb0', '#8a4d7a'],
      k = Math.floor(q() * 5);
    floor(m, ctx, 'carousel');
    gates(m, ctx, 'carousel');
    spun(m, ctx, facing(ctx), () => {
      m.at(
        -0.36,
        0,
        0.28,
        () =>
          booth(m, r, c[k], () => {
            for (let i = 0; i < 4; i++) {
              m.bar([-0.2 + i * 0.13, 0.32, 0.02], [-0.2 + i * 0.13, 0.46, 0.02], 0.012, TRIM, MAT.bare);
              m.ball(-0.2 + i * 0.13, 0.52, 0.02, 0.07, i % 2 ? '#ffb7d5' : '#bfe3ff', MAT.bare, 0, 7);
            }
          }),
        { ry: -0.35 },
      );
      m.at(-0.36, 0, 0.04, () => person(m, r));
      m.at(
        0.34,
        0,
        -0.38,
        () =>
          booth(m, r, c[(k + 2) % 5], () => {
            for (let i = 0; i < 3; i++)
              m.ball(-0.18 + i * 0.18, 0.39, 0, 0.07, [GOLD, '#c98a5a', RED][i], MAT.bare, 0, 7);
            for (let i = 0; i < 4; i++) m.ball(-0.21 + i * 0.14, 0.7, -0.1, 0.05, BULBS[i], MAT.bare, 0, 6);
          }),
        { ry: 0.3 },
      );
      m.at(0.22, 0, 0.02, () => person(m, r), { ry: Math.PI - 0.3 });
      m.at(0.44, 0, 0.0, () => person(m, r), { ry: Math.PI + 0.2, s: 0.75 });
      m.box(0.56, 0, 0.42, 0.28, 0.08, 0.28, c[(k + 1) % 5], MAT.bare);
      m.box(0.56, 0.08, 0.34, 0.13, 1.35, 0.06, TRIM, MAT.bare);
      for (let i = 0; i < 7; i++) m.gem(0.56, 0.24 + i * 0.17, 0.385, 0.03, BULBS[i % 5], MAT.bulb, r());
      m.ball(0.56, 1.5, 0.34, 0.09, GOLD, MAT.metal, 0, 9); // test your strength
      ctx.part(
        (b) => b.box(0, 0, 0, 0.09, 0.05, 0.03, RED, MAT.bare),
        (t) => {
          const v = (t * 0.35) % 1;
          return trs(0.56, 0.1 + Math.max(0, Math.sin(Math.min(1, v * 2.4) * Math.PI)) * 1.2, 0.385);
        },
      );
      m.at(
        0.26,
        0,
        0.56,
        () => {
          person(m, r, { arms: 2 });
          m.bar([0.15, 0.4, 0.08], [0.24, 0.66, 0.1], 0.025, WOOD, MAT.bare);
          m.at(0.24, 0.66, 0.1, () => m.box(0, -0.05, 0, 0.18, 0.1, 0.1, WOOD, MAT.bare));
        },
        { ry: 0.9 },
      );
    });
    ctx.light(0, 0, '#ffb45e', 2.6, 1.6);
    ctx.top = 1.6;
  },
  swings(m, ctx) {
    const { r, q } = ctx,
      H = 1.55,
      cols = pick(q, [
        [TRIM, RED],
        ['#ffd48a', '#2f7f7b'],
        [TRIM, '#5f6fb0'],
      ]),
      dir = q() < 0.5 ? 1 : -1,
      spin = (t: number) => t * 0.8 * dir;
    floor(m, ctx, 'carousel');
    gates(m, ctx, 'carousel');
    m.cyl(0, 0, 0, 0.36, 0.32, 0.16, 18, cols[1], MAT.bare);
    m.cyl(0, 0.14, 0, 0.13, 0.1, H, 10, TRIM, MAT.bare, 0, { stripes: cols });
    ctx.part(
      (b) => {
        b.at(0, H, 0, () => {
          b.lathe(
            [
              [0.5, 0],
              [0.53, 0.14],
            ],
            20,
            null,
            MAT.bare,
            0,
            { stripes: cols },
          );
          b.lathe(
            [
              [0.55, 0.13],
              [0.2, 0.36],
              [0, 0.46],
            ],
            20,
            null,
            MAT.bare,
            0,
            { stripes: cols },
          );
          b.ball(0, 0.5, 0, 0.06, GOLD, MAT.metal, 0, 8);
          b.poly(
            [...Array(14)].map((_, i) => [Math.cos((i / 14) * TAU) * 0.5, Math.sin((i / 14) * TAU) * 0.5]),
            0,
            '#ffdf9a',
            MAT.window,
            0,
          );
          ring(20, (c, s, a, i) =>
            b.gem(c * 0.54, 0, s * 0.54, 0.028, i % 2 ? '#ffe2a0' : BULBS[i % 5], MAT.bulb, r()),
          );
        });
        ring(8, (c, s, a, i) => {
          const o = 0.78,
            y = H - 0.72;
          for (const w of [-0.05, 0.05])
            b.bar(
              [c * 0.47 - s * w, H, s * 0.47 + c * w],
              [c * o - s * w, y + 0.2, s * o + c * w],
              0.012,
              DARK,
              MAT.metal,
            );
          b.at(
            c * o,
            y,
            s * o,
            () => {
              b.box(0, 0.05, 0, 0.16, 0.03, 0.13, cols[1], MAT.bare);
              if (i % 4) b.at(0, 0.07, 0, () => person(b, r, { arms: 0.8 }), { s: 0.6 });
            },
            { ry: -a + (dir > 0 ? Math.PI : 0), rz: 0.4 },
          );
        });
      },
      (t) => trs(0, Math.sin(t * 0.5) * 0.06, 0, -spin(t)),
    );
    ctx.light(0, 0, '#ffc46b', 2.6, 1.5);
    ctx.top = 2.1;
  },

  // ---------- balloons: a gathering of them ----------
  bauble(m, ctx) {
    const { r, q } = ctx,
      col = pick(q, [RED, '#2f6b4f', '#3f63a8', '#8a4d7a']),
      sway = (t: number) =>
        trs(
          Math.sin(t * 0.6 + 2) * 0.08,
          0.95 + Math.sin(t * 0.9 + 1) * 0.1,
          Math.cos(t * 0.5) * 0.08,
          Math.sin(t * 0.2) * 0.6,
        );
    m.cyl(0, 0, 0, 0.5, 0.47, 0.07, 16, WOOD);
    ring(4, (c, s) => m.cyl(c * 0.38, 0.07, s * 0.38, 0.055, 0.05, 0.13, 7, '#a98b52', MAT.bare), 0.6);
    m.at(0.62, 0, 0.3, () => person(m, r, { arms: 1.6 }), { ry: -1 });
    crate(m, -0.58, 0.32, 0.22, q());
    ctx.part((b) => {
      b.lathe(
        [
          [0.17, 0],
          [0.21, 0.24],
        ],
        12,
        '#a9744a',
        MAT.bare,
      );
      b.lathe(
        [
          [0.215, 0.23],
          [0.215, 0.27],
        ],
        12,
        WOOD,
        MAT.bare,
      );
      for (const x of [-0.08, 0.08]) b.at(x, 0.06, 0, () => person(b, r, { arms: x > 0 ? 1.6 : 0 }), { s: 0.7 });
      ring(4, (c, s) => b.bar([c * 0.2, 0.26, s * 0.2], [c * 0.26, 0.78, s * 0.26], 0.014, DARK, MAT.bare));
      b.gem(0, 0.66, 0, 0.07, '#ffb347', MAT.fire, 0.4);
      b.ball(0, 1.24, 0, 0.62, col, MAT.cloth, 0, 20);
      b.lathe(
        [
          [0.627, 1.16],
          [0.632, 1.24],
          [0.627, 1.32],
        ],
        24,
        GOLD,
        MAT.metal,
      );
      ring(10, (c, s, a, i) =>
        b.star(c * 0.6, 1.24 + (i % 2 ? 0.2 : -0.2), s * 0.6, 0.075, '#ffe2a0', MAT.bulb, r(), Math.PI / 2 - a),
      );
      b.cyl(0, 1.84, 0, 0.13, 0.12, 0.13, 12, GOLD, MAT.metal);
      ring(8, (c, s, a) => {
        const n = a + TAU / 8;
        b.bar(
          [c * 0.08, 2.05 + s * 0.08, 0],
          [Math.cos(n) * 0.08, 2.05 + Math.sin(n) * 0.08, 0],
          0.025,
          GOLD,
          MAT.metal,
        );
      });
    }, sway);
    ctx.part(
      (b) => b.bar([0, 0, 0], [0, 1, 0], 0.02, '#c9a877', MAT.bare),
      (t) => {
        const s = sway(t),
          y = s[10] - 0.08;
        return trs(0, 0.08, 0, 0, Math.atan2(s[11], y), -Math.atan2(s[9], y), [1, y, 1]);
      },
    );
    ctx.light(0, 0, '#ffac55', 2, 0.9);
    ctx.top = 3;
  },
  launch(m, ctx) {
    // still on its side, and still being argued about
    const { r, q } = ctx,
      cols = pick(q, [
        ['#e2a13f', RED],
        ['#5f8bb0', TRIM],
        ['#8ca678', '#fff0da'],
      ]);
    spun(m, ctx, q() * TAU, () => {
      ctx.part(
        (b) =>
          b.at(
            0,
            0,
            0,
            () =>
              b.lathe(
                [
                  [0.16, 0],
                  [0.3, 0.2],
                  [0.44, 0.5],
                  [0.46, 0.78],
                  [0.34, 1.02],
                  [0, 1.12],
                ],
                18,
                cols[0],
                MAT.cloth,
                0,
                { stripes: [cols[0], cols[0], cols[1], cols[1]] },
              ),
            { rz: Math.PI / 2 },
          ),
        (t) => {
          const k = 1 + Math.sin(t * 1.4) * 0.05;
          return trs(0.36, 0.38 * k, 0, 0, 0, 0.05, [1, k, k]);
        },
      );
      m.at(
        0.62,
        0.17,
        0,
        () => {
          m.lathe(
            [
              [0.15, 0],
              [0.19, 0.26],
            ],
            12,
            '#a9744a',
            MAT.bare,
          );
          m.lathe(
            [
              [0.195, 0.24],
              [0.195, 0.28],
            ],
            12,
            WOOD,
            MAT.bare,
          );
        },
        { rz: Math.PI / 2 },
      );
      for (const s of [-1, 1])
        m.bar([0.36, 0.17 + s * 0.12, s * 0.1], [0.3, 0.3 + s * 0.12, s * 0.12], 0.014, DARK, MAT.bare);
      m.at(
        0.62,
        0,
        0.42,
        () => {
          m.box(0, 0, 0, 0.24, 0.26, 0.12, RED, MAT.bare);
          m.at(0, 0.15, 0.07, () => m.cyl(0, 0, 0, 0.09, 0.09, 0.015, 12, '#d8dde6', MAT.metal), { rx: Math.PI / 2 });
        },
        { ry: 2.6 },
      );
      for (const [x, z, ry] of [
        [-0.62, 0.56, 2.6],
        [0.1, 0.66, 3],
        [-0.3, -0.66, 0.2],
      ])
        m.at(x, 0, z, () => person(m, r, { arms: 1.5 }), { ry });
      ring(
        4,
        (c, s) => {
          m.bar([c * 0.74 - 0.05, 0, s * 0.62], [c * 0.74 - 0.05, 0.12, s * 0.62], 0.03, WOOD, MAT.bare);
        },
        0.8,
      );
    });
    ctx.light(0.3, 0.2, '#ffac55', 1.8, 0.8);
    ctx.top = 0.9;
  },
  giftballoon(m, ctx) {
    const { r, q } = ctx,
      [col, tie] = pick(q, [
        ['#f3e3c8', RED],
        ['#2f7f7b', GOLD],
        ['#c23a2e', '#fff0da'],
      ]),
      sway = (t: number) =>
        trs(
          Math.cos(t * 0.45) * 0.1,
          1.5 + Math.sin(t * 0.7 + 3) * 0.14,
          Math.sin(t * 0.52) * 0.1,
          Math.sin(t * 0.17) * 0.4,
          0,
          Math.sin(t * 0.8) * 0.03,
        );
    m.cyl(0, 0, 0, 0.5, 0.47, 0.07, 6, WOOD);
    for (let i = 0; i < 5; i++) {
      const a = q() * TAU;
      m.at(0, 0.06, 0, () => present(m, r, Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.12 + r() * 0.08));
    }
    ctx.part((b) => {
      b.box(0, 0, 0, 0.34, 0.22, 0.3, '#a9744a', MAT.bare);
      b.box(0, 0.21, 0, 0.38, 0.035, 0.34, WOOD, MAT.bare);
      for (const x of [-0.08, 0.09]) b.at(x, 0.05, 0, () => person(b, r, { arms: 1 }), { s: 0.7 });
      for (const x of [-1, 1])
        for (const z of [-1, 1]) b.bar([x * 0.17, 0.22, z * 0.15], [x * 0.24, 0.72, z * 0.24], 0.014, DARK, MAT.bare);
      b.gem(0, 0.6, 0, 0.07, '#ffb347', MAT.fire, 0.4);
      const P = 0.5;
      b.at(
        0,
        0.72,
        0,
        () => {
          b.lathe(
            [
              [0.32, 0],
              [P * 1.33, 0.22],
            ],
            4,
            col,
            MAT.cloth,
            0,
            { smooth: false },
          );
          b.lathe(
            [
              [P * 1.33, 0.22],
              [P * 1.38, 0.95],
              [P * 1.2, 1.1],
              [0, 1.16],
            ],
            4,
            col,
            MAT.cloth,
            0,
            { smooth: false },
          );
        },
        { ry: Math.PI / 4 },
      );
      for (const [w, d] of [
        [0.17, 1.0],
        [1.0, 0.17],
      ])
        b.box(0, 0.92, 0, w, 0.97, d, tie, MAT.cloth);
      for (const s of [-1, 1])
        b.at(s * 0.14, 1.97, 0, () => b.ball(0, 0, 0, 0.16, tie, MAT.cloth, 0, 9, 0.6), { rz: s * 0.5 });
      b.ball(0, 1.94, 0, 0.08, tie, MAT.cloth, 0, 7);
    }, sway);
    ctx.part(
      (b) => b.bar([0, 0, 0], [0, 1, 0], 0.02, '#c9a877', MAT.bare),
      (t) => {
        const s = sway(t),
          y = s[10] - 0.08;
        return trs(0, 0.08, 0, 0, Math.atan2(s[11], y), -Math.atan2(s[9], y), [1, y, 1]);
      },
    );
    ctx.light(0, 0, '#ffac55', 2, 0.8);
    ctx.top = 3.5;
  },

  // ---------- fires: a winter camp ----------
  tents(m, ctx) {
    const { r, q } = ctx,
      cols = ['#e2a13f', '#c96a3b', '#2f7f7b', '#8ca678', '#5f8bb0'],
      k = Math.floor(q() * 5);
    spun(m, ctx, facing(ctx) + (q() - 0.5) * 0.5, () => {
      const tent = (x: number, z: number, ry: number, s: number, col: Colour) =>
        m.at(
          x,
          0,
          z,
          () => {
            const w = 0.34,
              h = 0.58,
              d = 0.42;
            for (const e of [-1, 1]) {
              m.quad([e * w, 0, d], [e * w, 0, -d], [0, h, -d], [0, h, d], col, MAT.bare);
              m.snow(
                [e * w * 0.62, h * 0.4, d],
                [e * w * 0.62, h * 0.4, -d],
                [e * 0.02, h, -d],
                [e * 0.02, h, d],
                0.05,
                { g: 4 },
              );
              m.tri(
                [e * w, 0, d - 0.02],
                [e * 0.07, 0, d - 0.02],
                [0, h, d - 0.02],
                mix(col, '#33261f', 0.2),
                MAT.bare,
              );
              m.bar([e * w * 1.02, 0, d], [-e * 0.05, h * 1.12, d], 0.028, WOOD, MAT.bare);
            }
            m.tri([-w, 0, -d], [w, 0, -d], [0, h, -d], col, MAT.bare);
            m.tri(
              [-w * 0.9, 0.01, d - 0.05],
              [w * 0.9, 0.01, d - 0.05],
              [0, h * 0.95, d - 0.05],
              '#ffb45e',
              MAT.window,
              0.02,
            );
          },
          { ry, s },
        );
      tent(-0.36, -0.22, 0.35, 1, cols[k]);
      tent(0.42, -0.32, -0.45, 0.86, cols[(k + 2) % 5]);
      log(m, 0.05, 0.5, 0.2);
      m.at(0.02, 0.1, 0.5, () => person(m, r), { ry: 0.3 });
      m.at(0.24, 0.1, 0.47, () => person(m, r), { ry: -0.2 });
      m.at(-0.56, 0, 0.5, () => lampStone(m, ctx));
      conifer(m, r, 0.76, 0.24, 0.6 + q() * 0.3);
    });
    ctx.light(0, 0.1, '#ffac55', 2.2, 1.2);
    ctx.top = 0.7;
  },
  cookout(m, ctx) {
    const { r, q } = ctx;
    spun(m, ctx, q() * TAU, () => {
      ring(8, (c, s) => m.ball(c * 0.25, 0.02, s * 0.25, 0.07, mix(STONE, '#55585e', r()), 0, 0, 6, 0.8));
      m.at(0, 0.03, 0, () =>
        m.lathe(
          [
            [0.1, 0],
            [0.16, 0.08],
            [0.09, 0.2],
            [0, 0.3],
          ],
          8,
          '#ff8a2e',
          MAT.fire,
          1,
        ),
      );
      ring(3, (c, s) => m.bar([c * 0.36, 0, s * 0.36], [-c * 0.04, 0.95, -s * 0.04], 0.04, WOOD, MAT.bare));
      m.bar([0, 0.9, 0], [0, 0.56, 0], 0.014, DARK, MAT.metal);
      m.at(0, 0.32, 0, () => {
        m.lathe(
          [
            [0.1, 0],
            [0.19, 0.08],
            [0.19, 0.2],
            [0.21, 0.22],
            [0.16, 0.22],
          ],
          14,
          DARK,
          MAT.metal,
        );
        m.cyl(0, 0.17, 0, 0.17, 0.17, 0.015, 14, '#6b3b22', MAT.bare);
        ring(4, (c, s) => m.gem(c * 0.08, 0.2, s * 0.08, 0.03, '#fff4ea', MAT.bare));
      }); // cocoa, with marshmallows
      ring(
        3,
        (c, s, a, i) => {
          log(m, c * 0.66, s * 0.66, -a + Math.PI / 2, 0.62);
          for (const o of i === 1 ? [0] : [-0.15, 0.15])
            m.at(
              c * 0.66 - s * o,
              0.11,
              s * 0.66 + c * o,
              () => {
                person(m, r, { arms: 1 });
                m.cyl(0.0, 0.24, 0.13, 0.03, 0.035, 0.06, 7, [RED, TRIM, '#5f8bb0'][i], MAT.bare);
              },
              { ry: -a - Math.PI / 2 },
            );
        },
        0.4,
      );
      for (let j = 0; j < 6; j++) {
        const row = j < 3 ? 0 : j < 5 ? 1 : 2,
          x = [-1, 0, 1, -0.5, 0.5, 0][j];
        m.at(
          0.62,
          0.06 + row * 0.1,
          -0.52,
          () =>
            m.at(x * 0.12, 0, 0, () => m.cyl(0, -0.16, 0, 0.056, 0.056, 0.32, 7, j % 2 ? '#a9744a' : WOOD), {
              rx: Math.PI / 2,
            }),
          { ry: 0.8 },
        );
      }
    });
    ctx.smoke(0, 0.6, 0, 'steam');
    ctx.light(0, 0, '#ff8a36', 2.4, 1.8, true);
    ctx.top = 0.9;
  },

  // ---------- hot springs: a bath house ----------
  bathhouse(m, ctx) {
    const { r, q } = ctx,
      wall = pick(q, ['#8a5a38', '#7a4a34', '#96694a']),
      roof = pick(q, ['#3d4b48', '#46505c', '#5a3b36']),
      cloth = pick(q, ['#2d5a80', RED, '#5f4a80']);
    m.poly(inset(ctx.poly, 0.12), 0.06, '#9a8f86', MAT.bare);
    spun(m, ctx, facing(ctx), () => {
      m.box(0, 0.06, -0.12, 1.24, 0.1, 0.9, WOOD);
      const P = oblong(1.04, 0.68).map(([x, z]): V2 => [x, z - 0.14]);
      walls(m, P, 0.16, 0.62, wall);
      for (const x of [-0.52, -0.2, 0.2, 0.52]) m.box(x, 0.16, 0.2, 0.05, 0.62, 0.04, DARK, MAT.bare);
      for (const x of [-0.36, 0.36]) {
        m.quad(
          [x - 0.13, 0.32, 0.215],
          [x + 0.13, 0.32, 0.215],
          [x + 0.13, 0.66, 0.215],
          [x - 0.13, 0.66, 0.215],
          '#ffd9a0',
          MAT.window,
          0.02,
        );
        for (const k of [-0.05, 0.05]) m.box(x + k, 0.32, 0.22, 0.012, 0.34, 0.01, DARK, MAT.bare);
        m.box(x, 0.48, 0.22, 0.26, 0.012, 0.01, DARK, MAT.bare);
      }
      m.quad(
        [-0.17, 0.16, 0.21],
        [0.17, 0.16, 0.21],
        [0.17, 0.72, 0.21],
        [-0.17, 0.72, 0.21],
        '#ffbe72',
        MAT.window,
        0.02,
      );
      for (let i = 0; i < 3; i++) m.box(-0.115 + i * 0.115, 0.5, 0.24, 0.105, 0.22, 0.015, cloth, MAT.bare);
      m.at(0, 0.61, 0.255, () => m.cyl(0, 0, 0, 0.05, 0.05, 0.008, 12, TRIM, MAT.bare), { rx: Math.PI / 2 });
      hip(m, inset(P, -0.12), 0.78, 0.36, roof, 0.1, 0.16);
      hip(
        m,
        oblong(0.5, 0.32).map(([x, z]): V2 => [x, z - 0.14]),
        1.06,
        0.3,
        roof,
        0.09,
        0.1,
      );
      for (const s of [-1, 1]) {
        m.bar([s * 0.62, 0.8, 0.32], [s * 0.62, 0.62, 0.32], 0.012, DARK, MAT.bare);
        m.ball(s * 0.62, 0.55, 0.32, 0.09, '#ff7a4a', MAT.bulb, 0, 9, 1.2);
      }
      m.box(0, 0.06, 0.42, 0.5, 0.05, 0.16, STONE);
      m.at(0.4, 0.06, 0.6, () => person(m, r, { coat: '#f3ead9' }), { ry: 0.4 });
      m.at(-0.42, 0.06, 0.56, () => {
        m.cyl(0, 0, 0, 0.15, 0.17, 0.17, 12, '#b98a58', MAT.bare);
        m.cyl(0, 0.14, 0, 0.15, 0.15, 0.01, 12, '#5fd0ca', MAT.water, 1);
      });
    });
    ctx.smoke(0, 1.3, 0, 'steam');
    ctx.light(0, 0, '#ffb45e', 2.2, 1.3);
    ctx.top = 1.4;
  },
  monkeys(m, ctx) {
    const { r, q } = ctx,
      n = 3 + Math.floor(q() * 2);
    spun(m, ctx, q() * TAU, () => {
      const rim = [...Array(20)].map((_, i) => {
        const a = (i / 20) * TAU,
          k = 0.56 + Math.sin(a * 2 + 1) * 0.08;
        return [Math.cos(a) * k, Math.sin(a) * k];
      });
      m.poly(rim, 0.1, '#4cc2b4', MAT.water, 1);
      rim.forEach(([x, z], i) =>
        m.ball(x * 1.12, 0.05, z * 1.12, 0.13 + r() * 0.1, mix(STONE, '#54585f', r()), 0, 0, 7, 0.85),
      );
      for (let i = 0; i < n; i++) {
        const a = 0.4 + (i / n) * 4.6,
          d = 0.26 + r() * 0.1;
        ctx.part(
          (b) => monkey(b),
          (t) =>
            trs(
              Math.cos(a) * d,
              0.04 + Math.sin(t * 1.2 + i * 2) * 0.012,
              Math.sin(a) * d,
              -a - Math.PI / 2 + Math.sin(t * 0.4 + i) * 0.25,
              0,
              0,
              i ? 0.95 : 1.15,
            ),
        );
      }
      m.at(0.52, 0.2, -0.42, () => monkey(m), { ry: -0.9 }); // one of them would rather watch
      m.bar([-0.86, 0.62, -0.3], [-0.42, 0.42, -0.16], 0.075, '#a3a55a', MAT.bare);
      m.bar([-0.7, 0, -0.25], [-0.7, 0.56, -0.25], 0.05, WOOD, MAT.bare);
      m.bar([-0.41, 0.41, -0.155], [-0.37, 0.11, -0.14], 0.035, '#a8ece6', MAT.water, 1);
      for (let i = 0; i < 4; i++)
        m.bar(
          [-0.6 - r() * 0.2, 0, 0.45 + r() * 0.25],
          [-0.62 - r() * 0.2, 0.75 + r() * 0.4, 0.5 + r() * 0.2],
          0.03,
          '#7f9a4a',
          MAT.bare,
        );
      m.at(0.3, 0, 0.68, () => lampStone(m, ctx));
    });
    ctx.smoke(0.1, 0.15, 0.1, 'steam');
    ctx.smoke(-0.2, 0.15, -0.1, 'steam');
    ctx.light(0, 0, '#63d8d0', 1.6, 0.5);
    ctx.light(0.2, 0.5, '#ffb45e', 1.5, 0.8);
    ctx.top = 0.9;
  },

  // ---------- Christmas trees: everything that goes under and around one ----------
  gifts(m, ctx) {
    const { r, q } = ctx;
    m.cyl(0, 0, 0, 0.82, 0.78, 0.05, 24, pick(q, [RED, GREEN, '#2d5a80']), MAT.bare);
    spun(m, ctx, q() * TAU, () =>
      m.at(0, 0.05, 0, () => {
        m.at(-0.16, 0, -0.14, () => {
          m.lathe(
            [
              [0.3, 0],
              [0.38, 0.22],
              [0.34, 0.52],
              [0.2, 0.68],
              [0.25, 0.78],
            ],
            14,
            '#a8322a',
            MAT.cloth,
          );
          m.lathe(
            [
              [0.21, 0.66],
              [0.22, 0.71],
            ],
            14,
            GOLD,
            MAT.metal,
          );
          for (let i = 0; i < 4; i++)
            m.at((r() - 0.5) * 0.2, 0.68 + r() * 0.06, (r() - 0.5) * 0.2, () => present(m, r, 0, 0, 0.17));
        });
        for (const [x, z, s] of [
          [0.4, 0.1, 0.36],
          [0.12, 0.46, 0.3],
          [-0.42, 0.38, 0.26],
          [0.42, -0.42, 0.28],
          [0.62, 0.4, 0.18],
          [-0.62, 0.05, 0.2],
        ])
          present(m, r, x, z, s);
        m.at(0.4, 0.29, 0.1, () => present(m, r, 0, 0, 0.23));
        m.at(0.12, 0.24, 0.46, () => present(m, r, 0, 0, 0.16));
        m.at(-0.1, 0, 0.62, () => {
          const c = '#a9744a';
          m.ball(0, 0.1, 0, 0.1, c, MAT.bare, 0, 9);
          m.ball(0, 0.25, 0.01, 0.08, c, MAT.bare, 0, 9);
          m.ball(0, 0.235, 0.075, 0.035, '#e3c39a', MAT.bare, 0, 6);
          for (const s of [-1, 1]) {
            m.ball(s * 0.06, 0.32, 0, 0.03, c, MAT.bare, 0, 6);
            m.ball(s * 0.06, 0.04, 0.09, 0.045, c, MAT.bare, 0, 6);
            m.gem(s * 0.03, 0.27, 0.078, 0.01, DARK, MAT.bare);
          }
          m.box(0, 0.165, 0.06, 0.12, 0.03, 0.06, RED, MAT.bare);
        });
      }),
    );
    ctx.light(0, 0, '#ffb96b', 2.2, 1.1);
    ctx.top = 1;
  },
  treelot(m, ctx) {
    const { r, q } = ctx,
      themes = [{ bulbs: ['#ffe2a0'] }, { bulbs: BULBS }, { bulbs: ['#bfeaff', '#ffffff'] }];
    spun(m, ctx, facing(ctx), () => {
      fence(m, [-0.76, 0.62], [-0.2, 0.62]);
      fence(m, [0.3, 0.62], [0.76, 0.62]);
      for (const [x, z, h] of [
        [-0.55, -0.42, 1.25],
        [0, -0.55, 1.0],
        [0.52, -0.46, 1.4],
        [-0.6, 0.18, 0.8],
        [0.62, 0.16, 0.9],
      ]) {
        m.at(x, 0.01, z, () => {
          for (const k of [0, Math.PI / 2]) m.box(0, 0, 0, 0.3, 0.04, 0.05, WOOD, MAT.bare, 0, k);
        });
        conifer(m, r, x, z, h * (0.9 + q() * 0.25), {
          y: 0.02,
          lights: q() < 0.45,
          bulbs: pick(q, themes).bulbs,
          snow: 0.7,
        });
      }
      for (const x of [-0.72, 0.72]) m.bar([x, 0, 0.62], [x, 1.35, 0.62], 0.045, WOOD, MAT.bare);
      garland(m, r, [-0.72, 1.32, 0.62], [0.72, 1.32, 0.62], 0.16, 0.13);
      m.at(0.05, 1.0, 0.62, () => {
        m.box(0, 0, 0, 0.44, 0.2, 0.03, GREEN, MAT.bare);
        m.at(0, 0.03, 0.02, () =>
          m.lathe(
            [
              [0.07, 0],
              [0, 0.14],
            ],
            3,
            TRIM,
            MAT.bare,
          ),
        );
      });
      m.at(
        0.02,
        0,
        0.2,
        () => {
          person(m, r, { arms: 1 });
          m.at(-0.3, 0.2, 0.06, () => conifer(m, r, 0, 0, 0.62, { snow: 0 }), { rz: -Math.PI / 2 });
        },
        { ry: 0.5 },
      );
      m.at(0.3, 0, 0.34, () => person(m, r), { ry: -1 });
    });
    ctx.light(0, 0.2, '#ffc070', 2.4, 1.3);
    ctx.top = 1.5;
  },
  nutcrackers(m, ctx) {
    const { r, q } = ctx,
      cols = pick(q, [
        [RED, '#2d5a80'],
        [GREEN, RED],
        ['#2d5a80', '#e2a13f'],
      ]);
    spun(m, ctx, facing(ctx), () => {
      m.poly(
        [
          [-0.2, 0.86],
          [0.2, 0.86],
          [0.2, -0.7],
          [-0.2, -0.7],
        ],
        0.03,
        RED,
        MAT.bare,
      );
      const soldier = (x: number, c: Colour) =>
        m.at(x, 0, 0.18, () => {
          m.box(0, 0, 0, 0.42, 0.12, 0.36, STONE);
          for (const s of [-1, 1]) {
            m.box(s * 0.08, 0.12, 0, 0.13, 0.4, 0.15, TRIM, MAT.bare);
            m.box(s * 0.08, 0.12, 0.03, 0.14, 0.14, 0.2, DARK, MAT.bare);
            m.bar([s * 0.2, 0.92, 0], [s * 0.23, 0.56, 0.04], 0.09, c, MAT.bare);
            m.box(s * 0.17, 0.92, 0, 0.12, 0.05, 0.18, GOLD, MAT.metal);
            m.gem(s * 0.05, 1.12, 0.13, 0.022, DARK, MAT.bare);
          }
          m.box(0, 0.5, 0, 0.32, 0.45, 0.2, c, MAT.bare);
          m.box(0, 0.58, 0, 0.33, 0.05, 0.21, DARK, MAT.bare);
          for (let i = 0; i < 3; i++) m.gem(0, 0.68 + i * 0.09, 0.11, 0.022, GOLD, MAT.metal);
          m.box(0, 0.96, 0, 0.23, 0.25, 0.22, '#f3cfae', MAT.bare);
          m.box(0, 0.98, 0.11, 0.14, 0.055, 0.02, TRIM, MAT.bare);
          m.box(0, 0.86, 0.08, 0.16, 0.12, 0.1, '#ffffff', MAT.bare);
          m.cyl(0, 1.2, 0, 0.14, 0.17, 0.3, 10, DARK, MAT.bare);
          m.lathe(
            [
              [0.15, 1.23],
              [0.155, 1.27],
            ],
            10,
            GOLD,
            MAT.metal,
          );
          m.ball(0, 1.56, 0, 0.05, c, MAT.bare, 0, 7);
        });
      soldier(-0.44, cols[0]);
      soldier(0.44, cols[1]);
      for (const [x, z, s] of [
        [-0.62, 0.66, 1],
        [0.62, 0.66, -1],
        [-0.6, -0.5, 1],
        [0.6, -0.5, -1],
      ]) {
        let p: V3 = [x, 0, z];
        for (let k = 1; k <= 12; k++) {
          const a = Math.max(0, (k - 7) / 5) * 2.7,
            n: V3 = k <= 7 ? [x, k * 0.095, z] : [x + s * (0.1 - Math.cos(a) * 0.1), 0.665 + Math.sin(a) * 0.12, z];
          m.bar(p, n, 0.06, k % 2 ? RED : TRIM, MAT.bare);
          p = n;
        }
      }
      conifer(m, r, 0, -0.45, 1.25, { lights: true, bulbs: ['#ffe2a0'] });
    });
    ctx.light(0, 0.2, '#ffb96b', 2.4, 1.3);
    ctx.top = 1.6;
  },

  // ---------- snowmen: the family, and one on the way ----------
  snowfamily(m, ctx) {
    const { r, q } = ctx,
      hats = ['bobble', 'santa', 'bucket', 'bonnet'],
      k = Math.floor(q() * 4),
      ry = facing(ctx),
      at = (x: number, z: number): V2 => [x * Math.cos(ry) + z * Math.sin(ry), z * Math.cos(ry) - x * Math.sin(ry)];
    [
      [-0.34, -0.1, 0.78, 0.2],
      [0.24, -0.2, 0.62, -0.15],
      [0.02, 0.4, 0.46, 0],
    ].forEach(([x, z, s, a], i) => {
      const [X, Z] = at(x, z),
        c = pick(q, [RED, '#2f7f7b', '#e2a13f', '#5f6fb0', '#8a4d7a']);
      ctx.part(
        (b) => snowfolk(b, r, { hat: hats[(k + i) % 4], col: c, pose: i }),
        (t) => trs(X, 0, Z, ry + a + Math.sin(t * 0.5 + i) * 0.12, 0, Math.sin(t * 1.5 + i * 2) * 0.04, s),
      );
    });
    m.at(
      ...((p): V3 => [p[0], 0, p[1]])(at(0.58, 0.34)),
      () => {
        m.ball(0, 0.14, 0, 0.14, SNOW, MAT.cap, 0, 9, 0.9);
        m.ball(0, 0.16, -0.17, 0.12, SNOW, MAT.cap, 0, 9, 0.9);
        m.ball(0, 0.32, 0.12, 0.1, SNOW, MAT.cap, 0, 9);
        m.gem(0, 0.31, 0.225, 0.025, DARK, MAT.bare);
        for (const s of [-1, 1]) {
          m.gem(s * 0.04, 0.35, 0.205, 0.014, DARK, MAT.bare);
          m.bar([s * 0.08, 0.38, 0.1], [s * 0.13, 0.24, 0.11], 0.04, WOOD, MAT.bare);
        }
        m.bar([0, 0.2, -0.27], [0.04, 0.4, -0.36], 0.025, WOOD, MAT.bare);
      },
      { ry: ry - 0.5 },
    ); // and the snow dog
    conifer(m, r, ...at(-0.72, -0.5), 0.6);
    conifer(m, r, ...at(0.7, -0.52), 0.75);
    ctx.top = 1.6;
  },
  snowwip(m, ctx) {
    const { r, q } = ctx;
    spun(m, ctx, q() * TAU, () => {
      m.ball(-0.12, 0.42, -0.12, 0.5, SNOW, MAT.cap, 0, 16, 0.92);
      m.ball(-0.12, 1.0, -0.12, 0.33, SNOW, MAT.cap, 0, 14);
      for (const s of [-0.1, 0.1])
        m.bar([0.36 + s * 0.3, 0, 0.36 - s], [0.12 + s * 0.3, 1.1, 0.1 - s], 0.03, WOOD, MAT.bare);
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        m.bar(
          [0.36 - 0.24 * t - 0.03, 1.1 * t, 0.36 - 0.26 * t + 0.1],
          [0.36 - 0.24 * t + 0.03, 1.1 * t, 0.36 - 0.26 * t - 0.1],
          0.024,
          WOOD,
          MAT.bare,
        );
      }
      m.at(0.2, 0.68, 0.2, () => person(m, r, { arms: 1.6 }), { ry: -2.4, s: 0.85 });
      m.at(-0.7, 0, 0.42, () => {
        m.cyl(0, 0, 0, 0.08, 0.1, 0.15, 10, RED, MAT.metal);
        m.bar([0, 0.13, 0], [0.05, 0.27, 0.12], 0.035, '#f07f2c', MAT.bare);
        m.gem(-0.03, 0.16, 0, 0.03, DARK, MAT.bare);
      });
      const roll = (t: number) => {
        const a = Math.sin(t * 0.4) * 0.5;
        return [Math.cos(a + 1.2) * 0.72, Math.sin(a + 1.2) * 0.72, a];
      };
      ctx.part(
        (b) => {
          b.ball(0, 0, 0, 0.24, SNOW, MAT.cap, 0, 12);
          ring(5, (c, s) => b.gem(c * 0.22, s * 0.1, s * 0.22, 0.02, '#a9c4de', MAT.bare));
        },
        (t) => {
          const p = roll(t);
          return trs(p[0], 0.22, p[1], -p[2], 0, p[2] * 4);
        },
      );
      ctx.part(
        (b) => person(b, rng(5), { arms: 1.4 }),
        (t) => {
          const p = roll(t),
            a = p[2] + 1.2 - 0.46;
          return trs(Math.cos(a) * 0.72, Math.abs(Math.sin(t * 5)) * 0.03, Math.sin(a) * 0.72, -a, 0, 0, 0.85);
        },
      );
    });
    ctx.top = 1.3;
  },

  // ---------- treehouses: bridges from one to the next ----------
  lookout(m, ctx) {
    const { r, q } = ctx,
      y = 1.25,
      col = pick(q, ['#c9a24e', '#b98a4a', '#7f8f4a']),
      spin = q() * TAU;
    MODELS.ropes(m, ctx, y);
    spun(m, ctx, spin, () => {
      m.cyl(0, 0, 0, 0.22, 0.17, y, 9, WOOD, MAT.bare);
      ring(5, (c, s) => {
        m.bar([0, 0.35, 0], [c * 0.42, -0.02, s * 0.42], 0.13, WOOD, MAT.bare);
        m.bar([0, y - 0.45, 0], [c * 0.55, y, s * 0.55], 0.06, WOOD, MAT.bare);
      });
      m.cyl(0, y, 0, 0.7, 0.7, 0.07, 14, '#8a5a38');
      ring(14, (c, s, a) => {
        const b = a + TAU / 14;
        m.bar([c * 0.66, y, s * 0.66], [c * 0.66, y + 0.26, s * 0.66], 0.03, TRIM, MAT.bare);
        m.bar([c * 0.66, y + 0.26, s * 0.66], [Math.cos(b) * 0.66, y + 0.26, Math.sin(b) * 0.66], 0.03, TRIM, MAT.bare);
      });
      ring(5, (c, s) => m.bar([c * 0.42, y, s * 0.42], [c * 0.42, y + 0.8, s * 0.42], 0.045, WOOD, MAT.bare));
      m.at(0, y + 0.78, 0, () => {
        m.lathe(
          [
            [0.68, -0.08],
            [0.4, 0.28],
            [0, 0.72],
          ],
          12,
          col,
          MAT.bare,
          0,
          { smooth: false },
        );
        m.lathe(
          [
            [0.42, 0.29],
            [0.2, 0.54],
            [0, 0.76],
          ],
          12,
          SNOW,
          MAT.cap,
          0.04,
        );
      });
      pennant(m, 0, y + 1.5, 0, 0.36, pick(q, [RED, GOLD, '#5f8bb0']));
      m.gem(0, y + 0.66, 0, 0.09, '#ffd48a', MAT.bulb);
      m.at(0.36, y + 0.05, 0.2, () => {
        ring(3, (c, s) => m.bar([0, 0.24, 0], [c * 0.09, 0, s * 0.09], 0.02, DARK, MAT.bare));
        m.at(0, 0.26, 0, () => m.cyl(0, -0.12, 0, 0.03, 0.05, 0.32, 9, GOLD, MAT.metal), { rx: 1.2, ry: 1 });
      });
      m.at(0.14, y + 0.07, 0.06, () => person(m, r, { arms: 0.6 }), { ry: 1 });
      const n = 9;
      for (let i = 0; i < n; i++) {
        const p = (t: number) => [0.66 + t * 0.2 + Math.sin(t * 3) * 0.02, y * (1 - t) ** 1.25 + 0.06, -0.3 + t * 1.05],
          a = p(i / n),
          b = p((i + 1) / n);
        m.quad(
          [a[0] - 0.1, a[1], a[2]],
          [a[0] + 0.1, a[1], a[2]],
          [b[0] + 0.1, b[1], b[2]],
          [b[0] - 0.1, b[1], b[2]],
          RED,
          MAT.bare,
        );
        for (const s of [-0.1, 0.1])
          m.bar([a[0] + s, a[1] + 0.05, a[2]], [b[0] + s, b[1] + 0.05, b[2]], 0.03, '#e2a13f', MAT.bare);
      } // the quick way down
    });
    ctx.light(0.2, 0.2, '#ffac55', 2, 1);
    ctx.top = y + 1.9;
  },
  firs(m, ctx) {
    // a giant's neighbours, and one that came down
    const { r, q } = ctx,
      a = q() * TAU;
    [
      [0, 0.32, 3.1 + q() * 0.7],
      [2.2, 0.42, 2.3 + q() * 0.5],
      [4.1, 0.4, 1.7 + q() * 0.4],
    ].forEach(([b, d, h]) => conifer(m, r, Math.cos(a + b) * d, Math.sin(a + b) * d, h, { w: 0.25 }));
    m.at(Math.cos(a + 5.2) * 0.62, 0, Math.sin(a + 5.2) * 0.62, () => {
      m.cyl(0, 0, 0, 0.15, 0.13, 0.24, 9, WOOD, MAT.bare);
      m.cyl(0, 0.235, 0, 0.12, 0.12, 0.012, 9, '#d9b07a', MAT.bare);
    });
    for (let i = 0; i < 3; i++) {
      const b = a + 5 + i * 0.4;
      m.at(Math.cos(b) * 0.82, 0, Math.sin(b) * 0.82, () => {
        m.cyl(0, 0, 0, 0.018, 0.015, 0.08, 5, TRIM, MAT.bare);
        m.at(0, 0.07, 0, () =>
          m.lathe(
            [
              [0.05, 0],
              [0.03, 0.035],
              [0, 0.045],
            ],
            7,
            RED,
            MAT.bare,
          ),
        );
      });
    }
    ctx.top = 3.2;
  },

  // ---------- clock towers: the square around one ----------
  townhall(m, ctx) {
    const { r, q } = ctx,
      P = inset(ctx.poly, 0.24),
      H = 1.5,
      wall = pick(q, ['#e8d9bd', '#d9b9a0', '#cfd3cf']),
      roof = pick(q, ['#3f8274', '#46505c', '#7b3a33']);
    MODELS.plinth(m, ctx, '#b9a88a');
    [0, 1, 2, 3].forEach((i) => {
      const e = edge(P, i),
        n = Math.max(2, Math.round(e.len / 0.36));
      m.quad(V(e.a, 0), V(e.b, 0), V(e.b, H), V(e.a, H), wall, MAT.bare);
      m.at(
        e.m[0],
        0,
        e.m[1],
        () => {
          for (const y of [0.08, 0.76, H - 0.06]) m.box(0, y, 0, e.len + 0.07, 0.07, 0.09, TRIM);
          if (i === ctx.front) return;
          for (const y of [0.42, 1.1])
            for (let k = 0; k < n; k++)
              m.at(((k + 0.5) / n - 0.5) * (e.len - 0.1), y, 0.02, () =>
                windowAt(m, r, 0.17, 0.32, { arch: y < 1, cross: y > 1 }),
              );
        },
        { ry: e.ry },
      );
      ctx.light(e.m[0] + e.n[0] * 0.4, e.m[1] + e.n[1] * 0.4, '#ffb45e', 1.4, 0.5);
    });
    const f = edge(P, ctx.front),
      w = Math.min(f.len, 1.2);
    m.at(
      f.m[0],
      0,
      f.m[1],
      () => {
        m.box(0, 0, 0.1, w + 0.1, 0.1, 0.34, TRIM);
        m.box(0, 0, 0.2, w + 0.2, 0.05, 0.36, STONE);
        for (let i = 0; i < 4; i++)
          m.at((i / 3 - 0.5) * (w - 0.14), 0.1, 0.19, () => {
            m.cyl(0, 0, 0, 0.052, 0.044, 0.98, 10, '#fff6e6', MAT.bare);
            m.box(0, 0.98, 0, 0.13, 0.04, 0.13, TRIM);
          });
        m.box(0, 1.12, 0.12, w + 0.06, 0.09, 0.3, TRIM);
        m.tri([-w / 2 - 0.03, 1.21, 0.27], [w / 2 + 0.03, 1.21, 0.27], [0, 1.5, 0.27], wall, MAT.bare);
        for (const s of [-1, 1]) {
          m.quad(
            [s * (w / 2 + 0.06), 1.2, 0.29],
            [s * (w / 2 + 0.06), 1.2, 0],
            [0, 1.54, 0],
            [0, 1.54, 0.29],
            TRIM,
            MAT.bare,
          );
          m.at(s * w * 0.32, 0.55, 0.02, () => windowAt(m, r, 0.16, 0.4, { arch: true, cross: false, glow: 0 }));
        }
        m.at(0, 1.33, 0.28, () => {
          m.at(0, 0, 0, () =>
            ring(10, (c, s, a, i) => m.gem(c * 0.08, s * 0.08, 0, 0.035, i % 3 ? GREEN : RED, MAT.bare)),
          );
        });
        m.at(0, 0.1, 0.02, () => doorAt(m, r, pick(q, [RED, GREEN, '#2d5a80'])));
      },
      { ry: f.ry },
    );
    const tip = hip(m, P, H, 0.62, roof, 0.12, 0.16);
    m.at(tip[0], tip[1] - 0.3, tip[2], () => {
      m.lathe(
        [
          [0.2, 0],
          [0.2, 0.32],
          [0.24, 0.34],
        ],
        8,
        TRIM,
        MAT.bare,
        0,
        { smooth: false },
      );
      m.at(0, 0.34, 0, () =>
        m.lathe(
          [
            [0.24, 0],
            [0.2, 0.14],
            [0.08, 0.25],
            [0, 0.28],
          ],
          12,
          roof,
          MAT.metal,
        ),
      );
      pennant(m, 0, 0.6, 0, 0.45, RED);
    });
    ctx.light(f.m[0] + f.n[0] * 0.6, f.m[1] + f.n[1] * 0.6, '#ffc070', 2, 1);
    ctx.top = H + 1.2;
  },
  library(m, ctx) {
    const { r, q } = ctx,
      P = inset(ctx.poly, 0.26),
      H = 1.12,
      wall = pick(q, ['#b9674a', '#a8563f', '#c98a62']),
      dome = pick(q, ['#6fae9a', '#8fb7ad', '#5f8bb0']);
    MODELS.plinth(m, ctx, '#b9a88a');
    [0, 1, 2, 3].forEach((i) => {
      const e = edge(P, i),
        n = Math.max(2, Math.round(e.len / 0.4));
      m.quad(V(e.a, 0), V(e.b, 0), V(e.b, H), V(e.a, H), wall, MAT.bare);
      m.at(
        e.m[0],
        0,
        e.m[1],
        () => {
          m.box(0, 0.06, 0, e.len + 0.06, 0.08, 0.09, TRIM);
          m.box(0, H - 0.05, 0, e.len + 0.12, 0.1, 0.13, TRIM);
          for (const s of [-1, 1]) m.box(s * (e.len / 2 - 0.04), 0, 0, 0.1, H, 0.07, TRIM, MAT.bare);
          for (let k = 0; k < n; k++) {
            const x = ((k + 0.5) / n - 0.5) * (e.len - 0.14);
            if (i === ctx.front && k === n >> 1) m.at(x, 0.08, 0.02, () => doorAt(m, r, GREEN), { s: 0.9 });
            else m.at(x, 0.5, 0.02, () => windowAt(m, r, 0.2, 0.46, { arch: true, glow: 0.1 }));
          }
        },
        { ry: e.ry },
      );
      ctx.light(e.m[0] + e.n[0] * 0.4, e.m[1] + e.n[1] * 0.4, '#ffb45e', 1.4, 0.55);
    });
    m.poly(inset(P, -0.06), H + 0.05, '#d9cdbb');
    m.lathe(
      [
        [0.48, H + 0.05],
        [0.48, H + 0.25],
        [0.52, H + 0.28],
      ],
      16,
      TRIM,
      MAT.bare,
    );
    ring(8, (c, s, a) =>
      m.at(c * 0.48, H + 0.15, s * 0.48, () => windowAt(m, r, 0.09, 0.09, { cross: false, glow: 0 }), {
        ry: Math.PI / 2 - a,
      }),
    );
    m.at(0, H + 0.28, 0, () => {
      m.lathe(
        [
          [0.5, 0],
          [0.47, 0.18],
          [0.34, 0.37],
          [0.14, 0.48],
          [0, 0.5],
        ],
        18,
        dome,
        MAT.metal,
      );
      m.lathe(
        [
          [0.35, 0.37],
          [0.15, 0.49],
          [0, 0.52],
        ],
        18,
        SNOW,
        MAT.cap,
        0.04,
      );
      m.cyl(0, 0.5, 0, 0.05, 0.04, 0.14, 8, GOLD, MAT.metal);
      m.ball(0, 0.68, 0, 0.055, GOLD, MAT.metal, 0, 8);
    });
    const f = edge(P, ctx.front),
      [ox, oz] = f.n;
    for (const s of [-1, 1])
      m.at(
        f.m[0] + ox * 0.22 - oz * s * 0.42,
        0.08,
        f.m[1] + oz * 0.22 + ox * s * 0.42,
        () => {
          m.box(0, 0, 0, 0.17, 0.17, 0.22, STONE);
          m.ball(0, 0.23, 0, 0.075, '#e6ddcc', MAT.bare, 0, 7, 0.9);
          m.ball(0, 0.33, 0.06, 0.06, '#e6ddcc', MAT.bare, 0, 7);
        },
        { ry: f.ry },
      );
    ctx.top = H + 1;
  },

  // ---------- chapels: what a parish needs ----------
  nativity(m, ctx) {
    const { r, q } = ctx,
      F = facing(ctx);
    m.poly(inset(ctx.poly, 0.12), 0.02, '#c9a65c', MAT.bare);
    spun(m, ctx, F, () => {
      for (const x of [-0.52, 0.52])
        for (const z of [-0.42, 0.18]) m.bar([x, 0, z], [x, z < 0 ? 0.72 : 0.86, z], 0.07, WOOD, MAT.bare);
      m.quad([-0.52, 0, -0.42], [0.52, 0, -0.42], [0.52, 0.72, -0.42], [-0.52, 0.72, -0.42], '#8a5a38', MAT.bare);
      const P = oblong(1.08, 0.66).map(([x, z]): V2 => [x, z - 0.12]);
      gable(m, r, P, 0.8, { col: '#a98b52', wall: '#7a4a34', pitch: 0.34, over: 0.12, snow: 0.18 });
      m.star(0, 1.62, 0.2, 0.2, '#ffe08a', MAT.bulb, 0);
      m.bar([0, 1.2, 0.18], [0, 1.45, 0.18], 0.02, GOLD, MAT.metal);
      m.box(0, 0.02, 0.02, 0.26, 0.11, 0.16, WOOD, MAT.bare);
      m.ball(0, 0.15, 0.02, 0.09, '#ffe2a0', MAT.window, 0.02, 9, 0.55);
      for (const [x, c, h] of [
        [-0.24, '#3f63a8', '#cfe0f2'],
        [0.24, '#8a5a38', '#c9a06a'],
      ] as [number, string, string][])
        m.at(
          x,
          0.02,
          -0.06,
          () => {
            m.lathe(
              [
                [0.13, 0],
                [0.09, 0.24],
                [0.05, 0.31],
              ],
              9,
              c,
              MAT.bare,
            );
            m.ball(0, 0.38, 0, 0.075, '#d9a378', MAT.bare, 0, 8);
            m.at(0, 0.38, -0.012, () =>
              m.lathe(
                [
                  [0.095, -0.1],
                  [0.09, 0.03],
                  [0, 0.1],
                ],
                9,
                h,
                MAT.bare,
              ),
            );
          },
          { ry: x < 0 ? 0.9 : -0.9 },
        );
      const kings = [
        ['#8a4d7a', GOLD],
        ['#2f7f7b', '#f1dcb8'],
        ['#c23a2e', '#e9b44c'],
      ];
      kings.forEach(([c, k], i) =>
        m.at(
          0.36 + i * 0.13,
          0.02,
          0.5 - i * 0.16,
          () => {
            m.lathe(
              [
                [0.12, 0],
                [0.08, 0.28],
                [0.05, 0.33],
              ],
              9,
              c,
              MAT.bare,
            );
            m.ball(0, 0.4, 0, 0.07, ['#6f4630', '#f3cfae', '#a86f48'][i], MAT.bare, 0, 8);
            m.cyl(0, 0.44, 0, 0.055, 0.07, 0.07, 6, k, MAT.metal);
            m.box(0, 0.2, 0.11, 0.07, 0.06, 0.05, GOLD, MAT.metal);
          },
          { ry: -2.2 },
        ),
      );
      sheep(m, -0.5, 0.46, 1.9 + q());
      sheep(m, -0.28, 0.66, 2.6 + q());
      sheep(m, -0.7, 0.18, 1.2);
    });
    ctx.light(0, 0, '#ffd27a', 2.4, 1.6);
    ctx.top = 1.8;
  },
  school(m, ctx) {
    const { r, q } = ctx,
      wall = pick(q, ['#b93a2f', '#c96a3b', '#5f8bb0']);
    MODELS.plinth(m, ctx);
    spun(m, ctx, facing(ctx), () =>
      m.at(0, 0.08, 0, () => {
        const P = oblong(0.92, 0.94).map(([x, z]): V2 => [x, z - 0.14]),
          H = 0.72;
        walls(m, P, 0, H, wall);
        for (const [x, z] of P) m.box(x, 0, z, 0.08, H, 0.08, TRIM, MAT.bare);
        const g = gable(m, r, P, H, { col: '#46505c', wall, pitch: 0.55, over: 0.1 });
        for (const s of [-1, 1])
          for (const z of [0.1, -0.2, -0.48])
            m.at(s * 0.47, 0.4, z, () => windowAt(m, r, 0.17, 0.3, { glow: 0 }), { ry: (s * Math.PI) / 2 });
        m.at(0, 0, 0.34, () => doorAt(m, r, GREEN));
        for (const s of [-0.32, 0.32]) m.at(s, 0.4, 0.34, () => windowAt(m, r, 0.13, 0.28, { glow: 0 }));
        m.at(0, g.top - 0.12, 0.16, () => {
          m.box(0, 0, 0, 0.26, 0.16, 0.26, TRIM, MAT.bare);
          for (const x of [-0.1, 0.1])
            for (const z of [-0.1, 0.1]) m.box(x, 0.16, z, 0.035, 0.24, 0.035, TRIM, MAT.bare);
          m.at(0, 0.24, 0, () =>
            m.lathe(
              [
                [0.075, 0],
                [0.05, 0.08],
                [0, 0.11],
              ],
              9,
              GOLD,
              MAT.metal,
            ),
          );
          hip(m, oblong(0.28, 0.28), 0.4, 0.26, '#46505c', 0.04, 0.05);
        });
        m.at(0.64, -0.06, 0.48, () => person(m, r, { arms: 1.4 }), { ry: -0.6, s: 0.8 });
        m.at(-0.6, -0.06, 0.56, () => person(m, r), { ry: 0.6, s: 0.8 });
        m.at(-0.34, -0.06, 0.66, () => person(m, r), { ry: -0.9, s: 0.75 });
      }),
    );
    ctx.light(0, 0.4, '#ffb45e', 2, 1.1);
    ctx.top = 1.8;
  },
  keeper(m, ctx) {
    // the lighthouse keeper has to sleep somewhere
    const { r, q } = ctx;
    spun(m, ctx, facing(ctx), () => {
      const P = oblong(0.98, 0.66).map(([x, z]): V2 => [x, z - 0.24]),
        H = 0.62;
      walls(m, P, -0.1, H + 0.1, '#fdf3e4');
      m.box(0, 0, -0.24, 1.02, 0.12, 0.7, STONE);
      const g = gable(m, r, P, H, { col: RED, wall: '#fdf3e4', along: 1, pitch: 0.6, over: 0.1, snow: 0.14 });
      m.at(0.1, 0, 0.1, () => doorAt(m, r, '#2d5a80'), { s: 0.85 });
      for (const x of [-0.3, 0.38]) m.at(x, 0.36, 0.1, () => windowAt(m, r, 0.18, 0.24, { glow: 0 }));
      m.box(-0.34, g.top - 0.35, -0.24, 0.2, 0.5, 0.2, STONE, MAT.bare);
      ctx.smoke(-0.34, g.top + 0.2, -0.24, 'smoke');
      const c = pick(q, ['#2f7f7b', RED, '#5f8bb0']);
      m.at(-0.5, 0.2, 0.52, () => rowboat(m, c), { ry: 1.4, rz: Math.PI - 0.2 });
      m.at(0.56, 0, 0.5, () => {
        m.bar([0, 0, 0], [0, 0.42, -0.06], 0.045, DARK, MAT.metal);
        m.bar([-0.12, 0.34, -0.05], [0.12, 0.34, -0.05], 0.035, DARK, MAT.metal);
        let p: V3 = [-0.18, 0.13, 0];
        for (let k = 1; k <= 8; k++) {
          const a = Math.PI + (k / 8) * Math.PI,
            n: V3 = [Math.cos(a) * 0.18, 0.13 + Math.sin(a) * 0.13, 0];
          m.bar(p, n, 0.04, DARK, MAT.metal);
          p = n;
        }
      });
      m.at(0.2, 0, 0.56, () => person(m, r, { coat: '#e2a13f' }), { ry: 0.3 });
      barrel(m, 0.74, 0.1);
    });
    ctx.light(0, 0.4, '#ffb45e', 1.9, 1.1);
    ctx.top = 1.3;
  },

  // ---------- glasshouses: a botanical garden ----------
  orangery(m, ctx) {
    const { r, q } = ctx,
      L = 0.7,
      W = 0.52,
      base = 0.3,
      frame = pick(q, ['#f6fbf5', '#2f5a4a', '#e9e2d2']),
      fruit = pick(q, ['#ff9a2e', '#ffd166', '#ff5d6e']),
      arc = (k: number, x: number): V3 => {
        const a = (k / 8) * Math.PI;
        return [x, base + Math.sin(a) * 0.72, Math.cos(a) * W];
      };
    MODELS.plinth(m, ctx);
    spun(m, ctx, facing(ctx) + (q() < 0.5 ? 0 : Math.PI / 2), () => {
      m.box(0, 0.06, W, L * 2, base - 0.06, 0.06, '#b9674a', MAT.bare);
      m.box(0, 0.06, -W, L * 2, base - 0.06, 0.06, '#b9674a', MAT.bare);
      for (const s of [-1, 1]) m.box(s * L, 0.06, 0, 0.06, base - 0.06, W * 2, '#b9674a', MAT.bare);
      for (const x of [-0.46, 0, 0.46])
        for (const z of [-0.22, 0.22])
          m.at(x, 0.08, z, () => {
            m.box(0, 0, 0, 0.18, 0.16, 0.18, TRIM, MAT.bare);
            m.bar([0, 0.14, 0], [0, 0.36, 0], 0.03, WOOD, MAT.bare);
            m.ball(0, 0.47, 0, 0.17, mix('#3f8f4f', '#6fae5a', r()), MAT.bare, 0, 8);
            for (let i = 0; i < 6; i++) {
              const a = r() * TAU,
                h = r() * 0.2 - 0.08;
              m.gem(Math.cos(a) * 0.16, 0.47 + h, Math.sin(a) * 0.16, 0.032, fruit, MAT.bare);
            }
          });
      for (let j = 0; j <= 5; j++) {
        const x = -L + (j / 5) * 2 * L;
        for (let k = 0; k < 8; k++) m.bar(arc(k, x), arc(k + 1, x), 0.035, frame, MAT.bare);
      }
      for (let k = 0; k <= 8; k += 2) m.bar(arc(k, -L), arc(k, L), 0.03, frame, MAT.bare);
      ctx.part(
        (b) => {
          for (let k = 0; k < 8; k++)
            b.quad(arc(k, -L), arc(k, L), arc(k + 1, L), arc(k + 1, -L), '#ffe3b5', MAT.glass, 0.13);
          for (const x of [-L, L])
            for (let k = 0; k < 8; k++) b.tri(arc(k, x), arc(k + 1, x), [x, base, 0], '#ffd9a0', MAT.glass, 0.1);
        },
        () => trs(0, 0, 0),
        { glass: true },
      );
      for (let k = 0; k <= 14; k++)
        m.gem(-L + (k / 14) * 2 * L, base + 0.75, 0, 0.032, k % 2 ? '#ffe2a0' : BULBS[k % 5], MAT.bulb, r());
    });
    ctx.light(0, 0, '#ffd27a', 2.4, 1.3);
    ctx.top = 1.1;
  },
  garden(m, ctx) {
    const { r, q } = ctx;
    m.poly(inset(ctx.poly, 0.12), 0.02, '#a08c78', MAT.bare);
    spun(m, ctx, facing(ctx), () => {
      [
        [-0.44, 0.2, 0.36, 0.62],
        [0.44, 0.2, 0.36, 0.62],
      ].forEach(([x, z, w, d], k) => {
        m.box(x, 0.02, z, w, 0.14, d, '#8a5a38', MAT.bare);
        m.box(x, 0.13, z, w - 0.06, 0.04, d - 0.06, '#4a3527', MAT.bare);
        for (let i = 0; i < 6; i++) {
          const X = x + (i % 2 ? 0.08 : -0.08),
            Z = z - 0.2 + Math.floor(i / 2) * 0.2;
          if ((k + ((q() < 0.5) as unknown as number)) % 2) {
            m.ball(X, 0.2, Z, 0.07, '#6fae5a', MAT.bare, 0, 7, 0.8);
            m.ball(X, 0.23, Z, 0.045, '#a9cf7a', MAT.bare, 0, 6);
          } else {
            m.bar([X, 0.15, Z], [X, 0.3, Z], 0.02, GREEN, MAT.bare);
            m.gem(X, 0.33, Z, 0.055, pick(r, ['#ff5d6e', '#ffd166', '#ffb7d5']), MAT.bare);
          }
        }
      });
      m.at(-0.42, 0.02, -0.46, () => {
        m.box(0, 0, 0, 0.56, 0.16, 0.36, TRIM, MAT.bare);
        ctx.part(
          (b) =>
            b.quad(
              [-0.7, 0.18, -0.28],
              [-0.14, 0.18, -0.28],
              [-0.14, 0.34, -0.64],
              [-0.7, 0.34, -0.64],
              '#ffe3b5',
              MAT.glass,
              0.25,
            ),
          () => trs(0, 0, 0),
          { glass: true },
        );
        for (let i = 0; i < 5; i++) m.ball(-0.2 + i * 0.1, 0.18, 0, 0.055, '#6fae5a', MAT.bare, 0, 6);
      });
      for (const x of [-0.24, 0.24]) for (const z of [0.6, 0.76]) m.bar([x, 0, z], [x, 0.7, z], 0.03, TRIM, MAT.bare);
      let p = [-0.24, 0.7];
      for (let k = 1; k <= 7; k++) {
        const a = Math.PI * (1 - k / 7),
          n = [Math.cos(a) * 0.24, 0.7 + Math.sin(a) * 0.24];
        for (const z of [0.6, 0.76]) m.bar([p[0], p[1], z], [n[0], n[1], z], 0.03, TRIM, MAT.bare);
        m.gem(n[0], n[1] + 0.02, 0.68, 0.06, k % 2 ? '#37795a' : '#ff8aa0', MAT.bare);
        p = n;
      }
      for (const s of [-0.24, 0.24])
        for (let k = 0; k < 4; k++) m.gem(s, 0.12 + k * 0.17, 0.68, 0.06, k % 2 ? '#ff8aa0' : '#37795a', MAT.bare);
      m.at(
        0.0,
        0,
        0.12,
        () => {
          person(m, r, { coat: GREEN, arms: 0.6 });
          m.at(0.16, 0.12, 0.12, () => {
            m.cyl(0, 0, 0, 0.05, 0.05, 0.09, 8, '#8fb7ad', MAT.metal);
            m.bar([0.04, 0.03, 0], [0.14, 0.1, 0], 0.018, '#8fb7ad', MAT.metal);
          });
        },
        { ry: 1 },
      );
      m.at(
        0.44,
        0,
        -0.5,
        () => {
          m.box(0, 0.12, 0, 0.26, 0.12, 0.36, '#5f8bb0', MAT.bare);
          m.at(0.02, 0.08, 0.24, () => m.cyl(0, 0, 0, 0.08, 0.08, 0.035, 10, DARK, MAT.bare), { rz: Math.PI / 2 });
          for (const s of [-0.1, 0.1]) m.bar([s, 0.16, -0.16], [s, 0.22, -0.4], 0.028, WOOD, MAT.bare);
          m.ball(0, 0.25, 0, 0.11, '#ff8a3c', MAT.bare, 0, 8, 0.8);
          m.ball(0.06, 0.24, 0.1, 0.07, '#ff8a3c', MAT.bare, 0, 7, 0.8);
        },
        { ry: 0.5 },
      );
    });
    m.at(ctx.poly[0][0] * 0.6, 0, ctx.poly[0][1] * 0.6, () => lampStone(m, ctx));
    ctx.light(0, 0, '#ffd27a', 2, 1);
    ctx.top = 1;
  },

  // ---------- igloos: a village in the snow ----------
  huskies(m, ctx) {
    const { r, q } = ctx;
    spun(m, ctx, q() * TAU, () => {
      m.at(-0.1, 0, -0.35, () => {
        for (const s of [-0.14, 0.14]) {
          m.bar([-0.5, 0.05, s], [0.32, 0.05, s], 0.035, WOOD, MAT.bare);
          m.bar([0.32, 0.05, s], [0.44, 0.2, s], 0.035, WOOD, MAT.bare);
          m.bar([-0.44, 0.05, s], [-0.5, 0.52, s], 0.035, WOOD, MAT.bare);
        }
        m.bar([-0.5, 0.52, -0.14], [-0.5, 0.52, 0.14], 0.035, WOOD, MAT.bare);
        m.box(-0.06, 0.12, 0, 0.76, 0.04, 0.3, '#a9744a', MAT.bare);
        m.box(-0.05, 0.16, 0, 0.5, 0.14, 0.26, pick(q, [RED, '#2f7f7b', '#5f6fb0']), MAT.bare);
        m.at(0.26, 0.16, 0, () => present(m, r, 0, 0, 0.17));
      });
      m.at(-0.76, 0, -0.35, () => person(m, r), { ry: Math.PI / 2 });
      const coats = ['#6d7480', '#8a7a6a', '#4b4f5a', '#a9988a'];
      [
        [0.52, -0.46],
        [0.56, -0.2],
        [0.1, 0.28],
        [-0.36, 0.42],
      ].forEach(([x, z], i) =>
        ctx.part(
          (b) => hound(b, coats[i]),
          (t) =>
            trs(
              x,
              Math.abs(Math.sin(t * 3 + i * 2)) * (Math.sin(t * 0.5 + i) > 0.4 ? 0.05 : 0),
              z,
              i < 2 ? Math.PI / 2 + Math.sin(t * 0.8 + i) * 0.2 : 2 + i + Math.sin(t * 0.5 + i) * 0.4,
              0,
              0,
              i === 3 ? 0.75 : 1,
            ),
        ),
      );
      for (const x of [-0.1, 0.62])
        for (const s of [-0.1, 0.1]) m.bar([x, 0, 0.62 + s], [x, 0.62, 0.62], 0.03, WOOD, MAT.bare);
      m.bar([-0.14, 0.6, 0.62], [0.66, 0.6, 0.62], 0.03, WOOD, MAT.bare);
      for (let i = 0; i < 6; i++) {
        const x = 0 + i * 0.105;
        m.ball(x, 0.46, 0.62, 0.035, i % 2 ? '#e08a6a' : '#9fb4c4', MAT.bare, 0, 6, 2.4);
        m.tri(
          [x - 0.035, 0.34, 0.62],
          [x + 0.035, 0.34, 0.62],
          [x, 0.4, 0.62],
          i % 2 ? '#e08a6a' : '#9fb4c4',
          MAT.bare,
        );
      }
    });
    ctx.top = 0.7;
  },
  iceslide(m, ctx) {
    const { r, q } = ctx,
      tint = pick(q, ['#cfeaff', '#c4e6f7', '#d6e2ff']),
      at = (t: number) => [
        -0.55 + t * 1.15,
        0.12 + 0.78 * (1 - Math.min(1, t * 1.25)) ** 1.6 + (t > 0.85 ? (t - 0.85) * 0.4 : 0),
        0.05 + Math.sin(t * 2.6) * 0.16,
      ];
    spun(m, ctx, q() * TAU, () => {
      for (let i = 0; i < 16; i++) {
        const a = at(i / 16),
          b = at((i + 1) / 16);
        m.quad(
          [a[0], a[1], a[2] - 0.17],
          [b[0], b[1], b[2] - 0.17],
          [b[0], b[1], b[2] + 0.17],
          [a[0], a[1], a[2] + 0.17],
          '#e6f7ff',
          MAT.ice,
          0.6,
        );
        for (const s of [-1, 1]) {
          m.quad(
            [a[0], 0, a[2] + s * 0.19],
            [b[0], 0, b[2] + s * 0.19],
            [b[0], b[1] + 0.07, b[2] + s * 0.19],
            [a[0], a[1] + 0.07, a[2] + s * 0.19],
            tint,
            MAT.ice,
            0.4,
          );
          m.bar([a[0], a[1] + 0.07, a[2] + s * 0.18], [b[0], b[1] + 0.07, b[2] + s * 0.18], 0.045, SNOW, MAT.bare);
        }
      }
      for (let i = 0; i < 5; i++)
        m.box(
          -0.68 - i * 0.0,
          0,
          -0.52 + i * 0.11,
          0.3,
          0.17 * (i + 1),
          0.11,
          mix(tint, '#ffffff', r() * 0.4),
          MAT.ice,
          0.35,
        );
      m.box(-0.68, 0, 0.08, 0.3, 0.89, 0.34, tint, MAT.ice, 0.35);
      for (let i = 0; i < 2; i++)
        ctx.part(
          (b) => penguin(b),
          (t) => {
            const v = (t * 0.28 + i * 0.5) % 1,
              k = Math.min(1, v * 1.5),
              p = at(k),
              n = at(Math.min(1, k + 0.02)),
              done = Math.max(0, v - 0.67) * 3;
            return v < 0.67
              ? trs(p[0], p[1] + 0.09, p[2], Math.PI / 2, 1.35 + Math.atan2(p[1] - n[1], 0.03) * 0.4, 0, 0.9)
              : trs(
                  at(1)[0] + 0.06,
                  Math.abs(Math.sin(done * 9)) * 0.06,
                  at(1)[2] + done * 0.45,
                  0,
                  0,
                  0,
                  done > 0.9 ? 0.001 : 0.9,
                );
          },
        );
      m.at(-0.66, 0.89, 0.08, () => penguin(m), { ry: Math.PI / 2 });
      m.at(-0.2, 0, 0.6, () => penguin(m), { ry: 2.6 });
      m.at(0.05, 0, 0.68, () => penguin(m), { ry: 3.2, s: 0.7 });
      for (const [x, z, h] of [
        [0.66, -0.5, 0.5],
        [0.5, -0.64, 0.34],
      ])
        crystal(m, x, z, h, 0.1);
    });
    ctx.light(0, 0, '#a8dcff', 1.8, 0.7);
    ctx.top = 1.2;
  },

  // ---------- on the ice: a fishing village, a harbour, a palace, a ring of stones ----------
  fishers(m, ctx) {
    const { r, q } = ctx;
    shore(m, ctx, 0.02);
    spun(m, ctx, q() * TAU, () => {
      ring(3, (c, s, a, i) =>
        m.at(
          c * 0.4,
          0.03,
          s * 0.4,
          () => {
            m.cyl(0, 0, 0, 0.12, 0.12, 0.012, 14, '#0f3a56', MAT.water);
            m.at(0, 0, 0.28, () => {
              m.cyl(0, 0, 0, 0.09, 0.09, 0.13, 8, WOOD, MAT.bare);
              m.at(0, 0.09, 0, () => person(m, r), { ry: Math.PI });
              m.bar([0.04, 0.3, -0.08], [0.02, 0.56, -0.24], 0.014, WOOD, MAT.bare);
              m.bar([0.02, 0.56, -0.24], [0.01, 0, -0.28], 0.006, DARK, MAT.bare);
            });
            if (i === 0)
              m.at(0.2, 0, 0.2, () => {
                m.cyl(0, 0, 0, 0.065, 0.08, 0.13, 9, '#8fb7ad', MAT.metal);
                m.bar([0, 0.1, 0], [0.04, 0.22, 0], 0.04, '#9fb4c4', MAT.bare);
              });
          },
          { ry: -a + Math.PI / 2 },
        ),
      );
      const col = pick(q, [RED, '#e2a13f', '#2f7f7b']);
      m.at(
        -0.5,
        0.02,
        -0.38,
        () => {
          m.lathe(
            [
              [0.27, 0],
              [0.2, 0.4],
              [0, 0.56],
            ],
            6,
            null,
            MAT.bare,
            0,
            { smooth: false, stripes: [col, TRIM] },
          );
          m.at(0, 0, 0.225, () =>
            m.quad(
              [-0.08, 0, 0.01],
              [0.08, 0, 0.01],
              [0.05, 0.32, -0.03],
              [-0.05, 0.32, -0.03],
              '#ffbe72',
              MAT.window,
              0.05,
            ),
          );
        },
        { ry: 0.9 },
      );
      m.at(0.52, 0.02, 0.5, () => {
        m.bar([0, 0, 0], [0, 0.6, 0], 0.03, WOOD, MAT.bare);
        m.gem(0, 0.6, 0, 0.07, '#ffd48a', MAT.bulb);
      });
    });
    ctx.light(0, 0, '#ffac55', 1.8, 0.9);
    ctx.top = 0.6;
  },
  skiff(m, ctx) {
    const { r, q } = ctx,
      c = pick(q, ['#2f7f7b', RED, '#e2a13f', '#5f8bb0']);
    shore(m, ctx, 0.02);
    spun(m, ctx, q() * TAU, () => {
      m.at(
        -0.2,
        0.0,
        0.12,
        () => {
          rowboat(m, c);
          m.at(0.02, 0.14, -0.12, () => person(m, r, { coat: '#e2a13f' }), { ry: 1 });
          m.bar([0.16, 0.24, 0.1], [0.62, 0.05, 0.3], 0.03, WOOD, MAT.bare);
        },
        { ry: 0.5, rz: 0.1, s: 1.15 },
      );
      for (const x of [0.28, 0.72]) m.bar([x, 0, -0.42], [x, 0.7, -0.42], 0.035, WOOD, MAT.bare);
      m.bar([0.24, 0.68, -0.42], [0.76, 0.68, -0.42], 0.03, WOOD, MAT.bare);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          const x = 0.3 + i * 0.1,
            y = 0.66 - j * 0.13;
          m.bar([x, y, -0.42], [x + 0.05, y - 0.13, -0.41], 0.01, '#d9c7a6', MAT.bare);
          m.bar([x + 0.05, y - 0.13, -0.41], [x + 0.1, y, -0.42], 0.01, '#d9c7a6', MAT.bare);
        }
      for (let i = 0; i < 4; i++) m.ball(0.32 + i * 0.13, 0.12, -0.4, 0.04, i % 2 ? RED : '#ff8a3c', MAT.bare, 0, 6);
      crate(m, 0.52, 0.16, 0.2, 0.3, 0.02);
      crate(m, 0.6, 0.42, 0.16, 0.9, 0.02);
      m.at(0.52, 0.22, 0.16, () => {
        for (let i = 0; i < 3; i++) m.ball(-0.05 + i * 0.05, 0.02, 0, 0.03, '#9fb4c4', MAT.bare, 0, 6, 0.7);
      });
      m.at(-0.3, 0.02, -0.5, () => barrel(m, 0, 0));
      m.at(-0.5, 0.02, -0.42, () => barrel(m, 0, 0, 0.8));
    });
    ctx.light(0.3, 0, '#ffac55', 1.6, 0.7);
    ctx.top = 0.7;
  },
  harbour(m, ctx) {
    const { r, q } = ctx;
    shore(m, ctx, 0.02);
    spun(m, ctx, q() * TAU, () => {
      for (let i = 0; i < 9; i++) m.box(-0.64 + i * 0.16, 0.2, -0.18, 0.145, 0.04, 0.56, i % 2 ? '#a9744a' : '#97663f');
      for (const x of [-0.62, 0, 0.62])
        for (const z of [-0.44, 0.08]) m.cyl(x, 0, z, 0.045, 0.045, z > 0 ? 0.38 : 0.3, 7, WOOD, MAT.bare);
      crate(m, -0.48, -0.26, 0.24, 0.2, 0.24);
      crate(m, -0.24, -0.3, 0.2, 0.7, 0.24);
      crate(m, -0.44, -0.27, 0.18, 0.9, 0.48);
      m.at(-0.06, 0.24, -0.34, () => barrel(m, 0, 0));
      m.at(-0.1, 0.24, -0.06, () => person(m, r, { coat: '#2d5a80' }), { ry: 0.4 });
      m.at(0.4, 0.24, -0.2, () => {
        m.box(0, 0, 0, 0.24, 0.08, 0.24, DARK, MAT.metal);
        m.bar([0, 0.06, 0], [0, 1.0, 0], 0.07, '#e2a13f', MAT.bare);
      });
      ctx.part(
        (b) => {
          b.bar([-0.16, 0, 0], [0.62, 0.32, 0], 0.055, '#e2a13f', MAT.bare);
          b.bar([0, 0.3, 0], [0.6, 0.31, 0], 0.012, DARK, MAT.bare);
          b.bar([0, -0.05, 0], [0, 0.32, 0], 0.05, '#e2a13f', MAT.bare);
          b.bar([0.6, 0.31, 0], [0.6, -0.36, 0], 0.012, DARK, MAT.bare);
          b.at(0.6, -0.56, 0, () => present(b, rng(9), 0, 0, 0.22));
          b.box(-0.18, -0.09, 0, 0.12, 0.13, 0.14, DARK, MAT.metal);
        },
        (t) => trs(0.4, 1.2, -0.2, -0.9 + Math.sin(t * 0.35) * 0.8),
      );
      m.at(-0.34, 0.0, 0.46, () => rowboat(m, pick(q, ['#2f7f7b', RED, '#5f8bb0'])), { ry: 1.5, rz: 0.08, s: 0.9 });
      m.bar([0.62, 0.36, 0.08], [0.62, 0.62, 0.08], 0.03, DARK, MAT.metal);
      m.gem(0.62, 0.68, 0.08, 0.075, '#ffd48a', MAT.bulb);
    });
    ctx.light(0, 0, '#ffb45e', 2, 1.2);
    ctx.top = 1.6;
  },
  sloop(m, ctx) {
    const { r, q } = ctx,
      [hull, sail] = pick(q, [
        ['#f3ead9', RED],
        ['#2f7f7b', '#ffd48a'],
        ['#5f6fb0', '#f3b8a8'],
      ]);
    shore(m, ctx, 0.02);
    spun(m, ctx, q() * TAU, () => {
      m.at(
        0,
        0.0,
        0,
        () => {
          m.at(0, 0, 0, () => rowboat(m, hull), { s: 1.35 });
          m.bar([0, 0.15, 0.05], [0, 1.6, 0.05], 0.04, WOOD, MAT.bare);
          m.bar([0, 0.42, 0.05], [0, 0.4, -0.6], 0.03, WOOD, MAT.bare);
          for (let k = 0; k < 5; k++) {
            const y = (t: number) => 0.46 + t * 1.08,
              w = (t: number) => 0.62 * (1 - t);
            const a = k / 5,
              b = (k + 1) / 5;
            m.quad(
              [0.0, y(a), 0.03],
              [0.07 * (1 - a), y(a), 0.03 - w(a)],
              [0.07 * (1 - b), y(b), 0.03 - w(b)],
              [0, y(b), 0.03],
              k % 2 ? TRIM : sail,
              MAT.cloth,
            );
          }
          m.tri([0, 0.42, 0.62], [0, 1.4, 0.08], [0.04, 0.44, 0.1], TRIM, MAT.cloth);
          pennant(m, 0, 1.58, 0.05, 0.16, sail);
          garland(m, r, [0, 1.56, 0.05], [0, 0.42, 0.66], 0.06, 0.13);
          garland(m, r, [0, 1.56, 0.05], [0, 0.42, -0.66], 0.06, 0.13);
        },
        { rz: 0.09 },
      );
      ring(7, (c, s) =>
        m.at(c * 0.4, -0.02, s * 0.66, () => m.cyl(0, 0, 0, 0.1, 0.02, 0.15, 4, '#cfeaff', MAT.ice, 0.2), {
          rz: r() - 0.5,
          ry: r() * 3,
        }),
      );
      m.at(0.56, 0.02, 0.2, () => person(m, r, { arms: 1.2 }), { ry: -1.4 });
    });
    ctx.light(0.2, 0.2, '#ffb45e', 1.8, 0.9);
    ctx.top = 1.7;
  },
  icegate(m, ctx) {
    const { r, q } = ctx,
      ice = ctx.ice ?? '#bfe6fb',
      flag = pick(q, ['#5f6fb0', '#2f7f7b', '#8a4d7a']);
    shore(m, ctx, 0.02);
    MODELS.icewalls(m, ctx);
    spun(m, ctx, facing(ctx), () => {
      for (const s of [-1, 1])
        m.at(s * 0.44, 0, 0.1, () => {
          m.lathe(
            [
              [0.24, 0],
              [0.2, 0.12],
              [0.18, 1.2],
              [0.24, 1.28],
              [0.24, 1.4],
              [0, 1.4],
            ],
            8,
            ice,
            MAT.ice,
            0.55,
            { smooth: false },
          );
          m.at(0, 1.4, 0, () =>
            m.lathe(
              [
                [0.22, 0],
                [0, 0.62],
              ],
              8,
              '#8ec9f2',
              MAT.ice,
              0.6,
              { smooth: false },
            ),
          );
          m.gem(0, 2.12, 0, 0.055, '#e6f7ff', MAT.bulb);
          m.box(0, 0.5, 0.185, 0.18, 0.5, 0.02, flag, MAT.bare);
          m.star(0, 0.8, 0.21, 0.06, '#ffe2a0', MAT.bulb);
        });
      m.box(0, 0.86, 0.1, 0.62, 0.3, 0.24, ice, MAT.ice, 0.5);
      for (let i = 0; i < 4; i++) m.box(-0.24 + i * 0.16, 1.16, 0.1, 0.09, 0.1, 0.24, '#dcf3ff', MAT.ice, 0.4);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI,
          b = ((i + 1) / 6) * Math.PI,
          p = (t: number): V2 => [Math.cos(t) * 0.24, 0.62 + Math.sin(t) * 0.24];
        m.quad([...p(a), 0.23], [...p(b), 0.23], [p(b)[0], 0.88, 0.23], [p(a)[0], 0.88, 0.23], ice, MAT.ice, 0.5);
        m.bar([...p(a), 0.23], [...p(b), 0.23], 0.035, '#eaf8ff', MAT.ice, 0.7);
      }
      for (const s of [-1, 1]) m.box(s * 0.27, 0, 0.1, 0.06, 0.88, 0.24, ice, MAT.ice, 0.5);
      m.poly(
        [
          [-0.2, 0.8],
          [0.2, 0.8],
          [0.2, -0.7],
          [-0.2, -0.7],
        ],
        0.035,
        '#5f6fb0',
        MAT.bare,
      );
      for (const s of [-1, 1])
        m.at(s * 0.3, 0.02, 0.56, () => {
          person(m, r, { coat: flag });
          m.bar([s * 0.12, 0, 0.06], [s * 0.12, 0.72, 0.06], 0.02, '#dcf3ff', MAT.ice, 0.5);
        });
      for (const s of [-1, 1]) crystal(m, s * 0.5, -0.5, 0.6, 0.12, ice);
    });
    ctx.light(0, 0, '#7cc9ff', 2, 0.45);
    ctx.top = 2.1;
  },
  icegarden(m, ctx) {
    const { r, q } = ctx,
      ice = '#c9ecff';
    shore(m, ctx, 0.02);
    MODELS.icewalls(m, ctx);
    spun(m, ctx, q() * TAU, () => {
      m.lathe(
        [
          [0.36, 0],
          [0.36, 0.14],
          [0.28, 0.14],
        ],
        12,
        ice,
        MAT.ice,
        0.5,
        { smooth: false },
      );
      ctx.part(
        (b) => {
          // a swan, cut from one block
          b.ball(0, 0.16, 0, 0.17, '#e6f7ff', MAT.ice, 0.7, 10, 0.75);
          let p: V3 = [0, 0.2, 0.12];
          for (let k = 1; k <= 7; k++) {
            const t = k / 7,
              n: V3 = [0, 0.2 + t * 0.42, 0.13 + Math.sin(t * 3.4) * 0.11];
            b.bar(p, n, 0.07 - t * 0.02, '#e6f7ff', MAT.ice, 0.7);
            p = n;
          }
          b.ball(0, 0.64, 0.13, 0.055, '#e6f7ff', MAT.ice, 0.7, 7);
          b.at(0, 0.63, 0.17, () => b.cyl(0, 0, 0, 0.02, 0, 0.09, 5, '#9be1ff', MAT.ice, 0.8), { rx: Math.PI / 2 });
          for (const s of [-1, 1])
            b.tri([s * 0.1, 0.18, 0.1], [s * 0.14, 0.16, -0.18], [s * 0.2, 0.5, -0.22], '#f3fbff', MAT.ice, 0.8);
        },
        (t) => trs(0, 0.12, 0, t * 0.25),
      );
      ring(5, (c, s, a, i) => {
        m.cyl(c * 0.6, 0.02, s * 0.6, 0.03, 0.03, 0.16, 6, ice, MAT.ice, 0.5);
        for (let k = 0; k < 3; k++)
          m.at(c * 0.6, 0.16 + k * 0.17, s * 0.6, () =>
            m.lathe(
              [
                [0.19 - k * 0.05, 0],
                [0, 0.26],
              ],
              7,
              k % 2 ? ice : '#a9daf7',
              MAT.ice,
              0.6,
              { smooth: false },
            ),
          );
        m.gem(c * 0.6, 0.8, s * 0.6, 0.04, '#e6f7ff', MAT.bulb, r());
      });
      m.at(0.36, 0.02, 0.36, () => person(m, r), { ry: -2.4 });
    });
    ctx.light(0, 0, '#7cc9ff', 1.8, 0.4);
    ctx.top = 0.9;
  },
  trilithon(m, ctx) {
    const { r, q } = ctx;
    shore(m, ctx, 0.02, '#4fe0b0', 0.9);
    spun(m, ctx, q() * TAU, () => {
      ring(3, (c, s, a) =>
        m.at(
          c * 0.52,
          0,
          s * 0.52,
          () => {
            const st = mix(STONE, '#5b6470', r()),
              h = 0.72 + r() * 0.18;
            for (const x of [-0.2, 0.2]) {
              m.box(x, 0, 0, 0.16, h, 0.15, st);
              m.box(x, h * 0.3, 0.076, 0.035, h * 0.4, 0.01, '#6dffcf', MAT.bulb, 0);
            }
            m.box(0, h, 0, 0.64, 0.14, 0.18, st);
            m.snow(
              [-0.32, h + 0.14, 0.09],
              [0.32, h + 0.14, 0.09],
              [0.32, h + 0.14, -0.09],
              [-0.32, h + 0.14, -0.09],
              0.06,
              { g: 3 },
            );
          },
          { ry: -a - Math.PI / 2 },
        ),
      );
      m.box(0, 0, 0, 0.34, 0.16, 0.26, STONE);
      ctx.part(
        (b) => {
          b.lathe(
            [
              [0, 0],
              [0.09, 0.14],
              [0, 0.34],
            ],
            6,
            '#7dffd6',
            MAT.bulb,
            0,
            { smooth: false },
          );
        },
        (t) => trs(0, 0.3 + Math.sin(t * 1.1) * 0.05, 0, t * 0.6),
      );
      ctx.smoke(0, 0.4, 0, 'spark');
    });
    ctx.light(0, 0, '#45f0b0', 2.4, 1.4);
    ctx.top = 1;
  },

  // ---------- the mountain ----------
  spa(m, ctx) {
    // the grand hotel's terrace
    const { r, q } = ctx;
    m.at(
      0,
      0,
      0,
      () => {
        m.box(0, -0.3, 0, 1.4, 0.34, 1.2, STONE);
        m.box(0, 0.04, 0, 1.36, 0.04, 1.16, '#a9744a', MAT.bare);
        m.cyl(0, 0.05, 0.06, 0.46, 0.44, 0.12, 24, TRIM, MAT.bare);
        m.cyl(0, 0.07, 0.06, 0.39, 0.39, 0.115, 24, '#4cc8c0', MAT.water, 1);
        for (const [x, z, a] of [
          [0.18, 0.2, 0],
          [-0.2, 0, 1.4],
          [0.06, -0.14, 3],
        ])
          m.at(x, 0.0, z, () => person(m, r, { arms: 1.2 }), { ry: a, s: 0.95 });
        for (const s of [-1, 1]) {
          m.at(
            s * 0.54,
            0.08,
            0.36,
            () => {
              m.box(0, 0.08, 0, 0.17, 0.03, 0.42, TRIM, MAT.bare);
              m.at(0, 0.1, -0.2, () => m.box(0, 0, 0, 0.17, 0.2, 0.03, TRIM, MAT.bare), { rx: -0.5 });
            },
            { ry: s * -0.2 },
          );
          m.at(s * 0.56, 0.08, -0.38, () => {
            m.bar([0, 0, 0], [0, 0.72, 0], 0.03, WOOD, MAT.bare);
            m.at(0, 0.6, 0, () =>
              m.lathe(
                [
                  [0.27, 0],
                  [0, 0.17],
                ],
                8,
                null,
                MAT.bare,
                0,
                { stripes: [s > 0 ? RED : '#2f7f7b', TRIM] },
              ),
            );
          });
        }
        garland(m, r, [-0.56, 0.78, -0.38], [0.56, 0.78, -0.38], 0.12, 0.12);
        conifer(m, r, 0, -0.56, 0.85);
      },
      { ry: ctx.down },
    );
    ctx.smoke(0, 0.3, 0, 'steam');
    ctx.light(0, 0, '#ffc070', 2.2, 1.3);
    ctx.top = 1;
  },
  stargazers(m, ctx) {
    const { r, q } = ctx;
    m.at(
      0,
      0,
      0,
      () => {
        m.cyl(0, -0.2, 0, 0.78, 0.76, 0.26, 20, STONE);
        [
          [-0.36, 0.2, 0.4],
          [0.36, 0.26, -0.5],
          [0.05, -0.36, 2.6],
        ].forEach(([x, z, a], i) =>
          m.at(
            x,
            0.06,
            z,
            () => {
              ring(3, (c, s) => m.bar([0, 0.4, 0], [c * 0.14, 0, s * 0.14], 0.024, WOOD, MAT.bare));
              m.at(
                0,
                0.42,
                0,
                () => {
                  m.cyl(0, -0.16, 0, 0.035, 0.06, 0.46, 10, [TRIM, RED, '#5f8bb0'][i], MAT.metal);
                  m.cyl(0, 0.29, 0, 0.065, 0.065, 0.04, 10, GOLD, MAT.metal);
                },
                { rx: 0.7 },
              );
              m.at(0, 0, -0.26, () => person(m, r));
            },
            { ry: a },
          ),
        );
        m.at(0.02, 0.06, 0.1, () => {
          m.cyl(0, 0, 0, 0.12, 0.1, 0.2, 10, STONE);
          m.star(0, 0.36, 0, 0.13, '#ffe08a', MAT.bulb, 0, 0.5);
        });
      },
      { ry: ctx.down },
    );
    ctx.light(0, 0, '#ffd08a', 1.8, 0.8);
    ctx.top = 0.9;
  },
  yetikids(m, ctx) {
    const { r, q } = ctx,
      fur = '#e4f0fa',
      skin = '#7fa3c4',
      kid = (b: Builder, c: Colour) => {
        b.ball(0, 0.3, 0, 0.21, fur, MAT.bare, 0, 10, 1.1);
        b.ball(0, 0.6, 0.02, 0.17, fur, MAT.bare, 0, 10);
        b.ball(0, 0.59, 0.09, 0.115, skin, MAT.bare, 0, 8);
        for (const s of [-1, 1]) {
          b.gem(s * 0.045, 0.62, 0.2, 0.017, DARK, MAT.bare);
          b.ball(s * 0.09, 0.06, 0.05, 0.085, fur, MAT.bare, 0, 7, 0.7);
          b.bar([s * 0.17, 0.4, 0], [s * 0.3, 0.52, 0.08], 0.09, fur, MAT.bare);
          b.ball(s * 0.31, 0.54, 0.09, 0.05, skin, MAT.bare, 0, 6);
        }
        b.at(0, 0.45, 0, () =>
          b.lathe(
            [
              [0.16, 0],
              [0.18, 0.04],
              [0.13, 0.08],
            ],
            12,
            c,
            MAT.bare,
          ),
        );
      };
    (
      [
        [-0.32, 0.3, RED, 0],
        [0.36, 0.22, '#e2a13f', 2],
      ] as [number, number, string, number][]
    ).forEach(([x, z, c, ph]) =>
      ctx.part(
        (b) => kid(b, c),
        (t) => ({
          in: trs(0, 0, 0, ctx.down),
          m: trs(
            x,
            Math.abs(Math.sin(t * 2.6 + ph)) * 0.14,
            z,
            Math.sin(t * 0.7 + ph) * 0.6,
            0,
            Math.sin(t * 2.6 + ph) * 0.08,
          ),
        }),
      ),
    );
    m.at(
      0,
      0,
      0,
      () => {
        for (let i = 0; i < 4; i++) m.ball(-0.24 + i * 0.16, 0.08, -0.34, 0.13, SNOW, MAT.cap, 0, 8);
        for (let i = 0; i < 3; i++) m.ball(-0.16 + i * 0.16, 0.24, -0.34, 0.11, SNOW, MAT.cap, 0, 8);
        conifer(m, r, 0.68, -0.4, 1.0);
        conifer(m, r, -0.7, -0.36, 0.8);
      },
      { ry: ctx.down },
    );
    ctx.top = 0.9;
  },
};
Object.assign(MODELS, NEW);
