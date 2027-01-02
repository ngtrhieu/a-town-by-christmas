// What the plots of A Village by Midnight do to each other. A prototype: see the pull request it came with.
// First what a second or third of the same kind turns into beside the first (TOGETHER in village.ts says which), and then what stands on the border of two
// plots because of what is on either side of it: washing between two houses, steps from a house down to the pond, a scoop between a pond and a paddy.
import { MAT, mix, trs } from '../../shared/mesh.ts';
import { MODELS, inset, TAU, TRIM, WOOD, DARK, GOLD, STONE } from '../../shared/models.ts';
import { rng } from '../../shared/grid.ts';
import { WATERLINE } from '../../shared/land.ts';
import {
  across,
  boat,
  buffalo,
  chicken,
  clump,
  field,
  jar,
  ledge,
  stork,
  string,
  tree,
  turned,
  uphill,
  villager,
  yard,
  BAMBOO,
  CANE,
  EARTH,
  LEAF,
  PINK,
  RED,
} from './villagemodels.ts';
import { bike, stool, thatch } from './villagevaried.ts';
import { VHOMES } from './village.ts';
import type { Builder, Colour, V3 } from '../../shared/mesh.ts';
import type { Ctx, Model } from '../../shared/models.ts';
import type { Rand } from '../../shared/grid.ts';

const WATER = WATERLINE / 1.17,
  GREEN = '#4c8a3c';
const loop = (n: number, fn: (a: number, i: number) => void) => {
  for (let i = 0; i < n; i++) fn((i / n) * TAU, i);
};
const basket = (m: Builder, x: number, z: number, col: Colour, s = 1) => {
  m.cyl(x, 0, z, 0.08 * s, 0.11 * s, 0.1 * s, 9, '#c9a05a', MAT.bare);
  loop(5, (a) =>
    m.ball(x + Math.cos(a) * 0.055 * s, 0.12 * s, z + Math.sin(a) * 0.055 * s, 0.042 * s, col, MAT.bare, 0, 6),
  );
};
const sack = (m: Builder, x: number, z: number, s = 1) => {
  m.cyl(x, 0, z, 0.1 * s, 0.085 * s, 0.17 * s, 8, '#e0cfa2', MAT.bare);
  m.ball(x, 0.17 * s, z, 0.075 * s, '#fbf6e6', MAT.bare, 0, 7, 0.6);
};
const sheaf = (m: Builder, x: number, z: number, s = 1) => {
  m.cyl(x, 0, z, 0.1 * s, 0.045 * s, 0.17 * s, 7, '#d9a63a', MAT.bare);
  m.cyl(x, 0.17 * s, z, 0.045 * s, 0.13 * s, 0.17 * s, 7, '#f3c94c', MAT.bare);
};

const BESIDE: Record<string, Model> = {
  // ---------- paddies ----------
  vscarecrow: (m, ctx) => {
    field(m, ctx, { cols: ['#d6d84e', '#b3c23e'], tall: 1.25, skip: (x, z) => Math.hypot(x, z) < 0.2 });
    ctx.part(
      (b) => {
        b.bar([0, -0.2, 0], [0, 0.78, 0], 0.035, WOOD, MAT.bare);
        b.bar([-0.34, 0.5, 0], [0.34, 0.5, 0], 0.03, WOOD, MAT.bare);
        b.lathe(
          [
            [0.17, 0.18],
            [0.13, 0.4],
            [0.07, 0.55],
          ],
          8,
          '#b0483a',
          MAT.bare,
        );
        for (const s of [-1, 1]) {
          b.bar([s * 0.06, 0.5, 0], [s * 0.3, 0.49, 0], 0.085, '#b0483a', MAT.bare);
          for (let k = -1; k < 2; k++)
            b.bar([s * 0.33, 0.49, 0], [s * 0.42, 0.45 + k * 0.05, k * 0.03], 0.016, '#e3bf57', MAT.bare);
        }
        b.ball(0, 0.68, 0, 0.1, '#ecd9a0', MAT.bare, 0, 9);
        for (const s of [-1, 1]) b.gem(s * 0.035, 0.7, 0.09, 0.015, DARK, MAT.bare);
        b.cyl(0, 0.74, 0, 0.22, 0, 0.17, 12, '#c9a24a', MAT.bare);
      },
      (t) => trs(0, 0.05, 0, Math.sin(t * 0.5) * 0.3, 0, Math.sin(t * 1.6) * 0.07, 1.25),
    );
    ctx.top = 1.1;
  },
  vharvest: (m, ctx) => {
    // half of it cut, and the sheaves stood up in rows
    const { q } = ctx;
    field(m, ctx, { cols: ['#f3c94c', '#d9a63a'], tall: 1.5, skip: (x) => x > -0.05 });
    m.poly(
      inset(
        ctx.poly,
        ctx.sides.map((s) => (s.water ? 0 : 0.14)),
      ).map(([x, z]) => [Math.max(x, -0.03), z]),
      0.058,
      '#b39a55',
      MAT.bare,
    );
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 4; k++) if ((i + k) % 2 === 0) sheaf(m, 0.16 + i * 0.22, -0.48 + k * 0.32, 1.25);
    for (let i = 0; i < 26; i++)
      m.cyl(0.02 + q() * 0.62, 0.05, (q() - 0.5) * 1.2, 0.016, 0.012, 0.06, 4, '#d9b85a', MAT.bare);
    for (const z of [-0.3, 0.3])
      m.at(-0.02, 0.03, z, () => villager(m, ctx.r, { hat: true, arms: 0.7 }), { ry: -1.5, rx: 0.3, s: 0.95 });
    ctx.top = 0.5;
  },
  // ---------- bamboo ----------
  vhammock: (m, ctx) => {
    const { q } = ctx;
    yard(m, ctx, '#b99a62', 0.14);
    for (const s of [-1, 1]) clump(m, q, s * 0.68, -0.1, 0, 0.66, 5);
    ctx.part(
      (b) => {
        let p: V3 = [-0.6, 0.06, 0];
        for (let i = 1; i <= 10; i++) {
          const u = i / 5 - 1,
            n: V3 = [u * 0.6, -0.34 * (1 - u * u) + 0.06, 0],
            w = 0.16 * (1 - u ** 4),
            o = 0.16 * (1 - (u - 0.2) ** 4);
          b.quad([p[0], p[1] + 0.05, -o], [n[0], n[1] + 0.05, -w], n, p, i % 2 ? '#3f7fb0' : '#f3ead6', MAT.bare);
          b.quad([p[0], p[1] + 0.05, o], [n[0], n[1] + 0.05, w], n, p, i % 2 ? '#3f7fb0' : '#f3ead6', MAT.bare);
          p = n;
        }
        // whoever is in it, with their hat over their face
        b.bar([-0.3, -0.15, 0], [0.18, -0.17, 0], 0.13, '#e9a22e', MAT.bare);
        b.bar([0.16, -0.16, 0], [0.4, -0.02, 0], 0.07, '#f3ead6', MAT.bare);
        b.at(-0.36, -0.06, 0, () => b.cyl(0, 0, 0, 0.13, 0, 0.11, 10, '#ead9a0', MAT.bare), { rz: 0.5 });
      },
      (t) => trs(0, 0.62, -0.06, 0, Math.sin(t * 1.3) * 0.34),
    );
    m.cyl(0.1, 0, 0.5, 0.06, 0.05, 0.14, 8, '#3f6f9a', MAT.bare);
    ctx.top = 1.5;
  },
  vbasketry: turned((m, ctx) => {
    // somebody splits it and weaves it: trays, baskets, and a coop for a fighting cock
    const { q, r } = ctx;
    yard(m, ctx, '#a9a05a', 0.1);
    for (const s of [-1, 1]) clump(m, q, s * 0.66, -0.62, 0, 0.66, 5);
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 7; i++) {
        const at = (a: number, h: number): V3 => [
          -0.46 + Math.cos(a) * (0.27 - h * h * 1.2),
          h,
          0.12 + Math.sin(a) * (0.27 - h * h * 1.2),
        ];
        m.bar(
          at((i / 7) * TAU, k * 0.1),
          at((i / 7) * TAU + (k % 2 ? 0.4 : -0.4), k * 0.1 + 0.1),
          0.018,
          CANE,
          MAT.bare,
        );
      }
    m.at(-0.46, 0.0, 0.12, () => chicken(m, rng(4)), { s: 1.1, ry: 0.8 });
    for (let i = 0; i < 3; i++) {
      m.at(
        0.44 + i * 0.05,
        0.34,
        -0.34 + i * 0.07,
        () => m.cyl(0, 0, 0, 0.26 - i * 0.04, 0.28 - i * 0.04, 0.03, 14, i % 2 ? '#e3c67a' : '#c9a24a', MAT.bare),
        { rx: 1.3 },
      );
    }
    for (let i = 0; i < 4; i++) m.cyl(0.62, i * 0.1, 0.24, 0.13, 0.17, 0.13, 10, i % 2 ? '#d6b55e' : CANE, MAT.bare);
    m.box(0.12, 0.02, 0.26, 0.56, 0.012, 0.46, '#d9b85a', MAT.bare);
    m.at(0.14, 0.02, 0.22, () => villager(m, r, { arms: 0.7 }), { ry: 0.2 });
    loop(9, (a) =>
      m.bar(
        [0.14, 0.1, 0.44],
        [0.14 + Math.cos(a) * 0.17, 0.16, 0.44 + Math.sin(a) * 0.17],
        0.014,
        '#e3c67a',
        MAT.bare,
      ),
    );
    ctx.top = 1.2;
  }),
  // ---------- lights ----------
  vkeoquan: turned((m, ctx) => {
    // the lantern that turns by itself: the warm air goes up through a wheel, and riders go round on the paper
    yard(m, ctx, '#c9a66c', 0.2);
    m.cyl(0, 0, 0, 0.5, 0.46, 0.16, 6, '#8f1f1c', MAT.bare, 0, { smooth: false });
    loop(6, (a) => {
      m.bar(
        [Math.cos(a) * 0.43, 0.14, Math.sin(a) * 0.43],
        [Math.cos(a) * 0.43, 1.2, Math.sin(a) * 0.43],
        0.05,
        '#b81f18',
        MAT.bare,
      );
      m.bar(
        [Math.cos(a) * 0.43, 1.18, Math.sin(a) * 0.43],
        [Math.cos(a) * 0.62, 1.32, Math.sin(a) * 0.62],
        0.04,
        GOLD,
        MAT.bare,
      );
      m.bar(
        [Math.cos(a) * 0.62, 1.3, Math.sin(a) * 0.62],
        [Math.cos(a) * 0.62, 1.02, Math.sin(a) * 0.62],
        0.022,
        RED,
        MAT.bare,
      );
    });
    m.cyl(0, 1.18, 0, 0.48, 0.2, 0.26, 6, '#b81f18', MAT.bare, 0, { smooth: false });
    m.ball(0, 1.5, 0, 0.08, GOLD, MAT.metal, 0, 8);
    ctx.part(
      (b) => {
        b.cyl(0, 0, 0, 0.36, 0.36, 0.96, 12, '#d9782a', MAT.bulb, 0, { smooth: false });
        for (let i = 0; i < 6; i++)
          b.at(
            0,
            0,
            0,
            () => {
              const ink = '#5a1410',
                z = 0.375;
              // a horse, and somebody on it with a flag
              b.box(0, 0.34, z, 0.2, 0.08, 0.01, ink, MAT.bare);
              b.box(0.11, 0.38, z, 0.05, 0.12, 0.01, ink, MAT.bare);
              for (const x of [-0.08, -0.03, 0.05, 0.09])
                b.bar([x, 0.36, z], [x + 0.02, 0.22, z], 0.018, ink, MAT.bare);
              b.box(-0.01, 0.42, z, 0.06, 0.14, 0.01, ink, MAT.bare);
              b.ball(-0.01, 0.6, z, 0.035, ink, MAT.bare, 0, 6);
              b.bar([0.04, 0.44, z], [0.06, 0.74, z], 0.012, ink, MAT.bare);
              b.tri([0.06, 0.74, z], [-0.06, 0.7, z], [0.055, 0.64, z], ink, MAT.bare);
            },
            { ry: (i / 6) * TAU },
          );
      },
      (t) => trs(0, 0.18, 0, t * 0.5),
    );
    ctx.light(0, 0, '#ffa040', 2.7, 1.3);
    ctx.top = 1.6;
  }),
  vcarplantern: turned((m, ctx) => {
    // a carp as long as the plot, on two poles
    yard(m, ctx, '#c9a66c', 0.2);
    for (const s of [-1, 1]) m.bar([0, 0, s * 0.42], [0, 0.8, s * 0.34], 0.05, '#8f1f1c', MAT.bare);
    ctx.part(
      (b) => {
        const R = [0.1, 0.24, 0.31, 0.3, 0.25, 0.18, 0.1];
        for (let i = 0; i < 6; i++)
          loop(10, (a, k) => {
            const e = ((k + 1) / 10) * TAU,
              z = (v: number) => 0.56 - v * 0.19,
              at = (v: number, c: number): V3 => [Math.cos(c) * R[v] * 0.62, Math.sin(c) * R[v], z(v)];
            b.quad(
              at(i, a),
              at(i, e),
              at(i + 1, e),
              at(i + 1, a),
              i < 1 ? '#d98a2a' : (i + k) % 2 ? '#d9331c' : '#e0662a',
              MAT.bulb,
            );
          });
        for (const s of [-1, 1]) {
          b.ball(s * 0.13, 0.08, 0.44, 0.055, TRIM, MAT.bare, 0, 8);
          b.gem(s * 0.17, 0.085, 0.45, 0.028, DARK, MAT.bare);
          b.tri([s * 0.16, -0.08, 0.16], [s * 0.42, -0.24, 0.02], [s * 0.16, -0.14, -0.1], '#ffd257', MAT.bulb);
          b.tri([0, 0, -0.56], [0, s * 0.34, -0.94], [0, s * 0.05, -0.82], '#ffd257', MAT.bulb);
        }
        for (let k = 0; k < 4; k++)
          b.tri(
            [0, 0.26 - k * 0.02, 0.2 - k * 0.14],
            [0, 0.44 - k * 0.04, 0.06 - k * 0.14],
            [0, 0.24 - k * 0.03, 0.04 - k * 0.14],
            '#ffd257',
            MAT.bulb,
          );
      },
      (t) => trs(0, 1.06 + Math.sin(t * 1.1) * 0.03, 0, Math.sin(t * 0.9) * 0.18, 0, Math.sin(t * 1.3) * 0.06),
    );
    ctx.light(0, 0, '#ff8a48', 2.6, 1.3);
    ctx.top = 1.5;
  }),
  // ---------- blossom ----------
  vmai: turned((m, ctx) => {
    // the yellow apricot of the south, in big pots on a step
    const { q } = ctx;
    yard(m, ctx, '#c9a66c', 0.18);
    m.box(0, 0, -0.34, 1.4, 0.14, 0.4, '#a9a294', MAT.bare);
    for (const [x, z, s, y] of [
      [-0.46, -0.34, 0.84, 0.14],
      [0.42, -0.34, 0.92, 0.14],
      [-0.06, 0.3, 0.7, 0],
    ]) {
      m.cyl(x, y, z, 0.15, 0.22, 0.2, 10, '#8a3a26', MAT.bare);
      m.cyl(x, y + 0.18, z, 0.24, 0.24, 0.03, 10, '#a8523a', MAT.bare);
      const tips = tree(m, q, x, z, s, { leaf: '#ffd83a', y: y + 0.16 });
      for (const t of tips)
        for (let k = 0; k < 4; k++)
          m.gem(
            t[0] + (q() - 0.5) * 0.34 * s,
            t[1] + 0.14 * s,
            t[2] + (q() - 0.5) * 0.34 * s,
            0.03,
            k ? '#fff3a8' : '#e8862e',
            MAT.bare,
          );
    }
    m.at(0.5, 0, 0.36, () => villager(m, ctx.r, { hat: false, arms: 0.8 }), { ry: -1.8 });
    ctx.top = 1.3;
  }),
  vpots: turned((m, ctx) => {
    // clay pots on a string, a blindfold and a stick
    const { r } = ctx;
    yard(m, ctx, EARTH, 0.16);
    for (const s of [-1, 1]) m.bar([s * 0.74, 0, -0.2], [s * 0.7, 1.16, -0.2], 0.05, s > 0 ? CANE : BAMBOO, MAT.bare);
    m.bar([-0.76, 1.12, -0.2], [0.76, 1.12, -0.2], 0.03, CANE, MAT.bare);
    for (let i = 0; i < 5; i++)
      ctx.part(
        (b) => {
          b.bar([0, 0, 0], [0, -0.3, 0], 0.012, '#d9c08a', MAT.bare);
          b.at(0, -0.52, 0, () =>
            b.lathe(
              [
                [0.05, 0],
                [0.115, 0.08],
                [0.1, 0.17],
                [0.065, 0.2],
                [0.085, 0.23],
              ],
              9,
              ['#9c5a3a', '#b56a42', '#8a4a30'][i % 3],
              MAT.bare,
            ),
          );
          b.box(0, -0.44, 0.11, 0.07, 0.07, 0.01, RED, MAT.bare);
        },
        (t) => trs(-0.56 + i * 0.28, 1.12, -0.2, 0, Math.sin(t * 1.5 + i) * 0.12),
      );
    ctx.part(
      (b) => {
        villager(b, rng(12), { hat: false, arms: 1 });
        b.cyl(0, 0.385, 0, 0.088, 0.088, 0.045, 10, '#f6f2e8', MAT.bare);
        b.bar([0.14, 0.28, 0.06], [0.2, 0.74, 0.3], 0.028, CANE, MAT.bare);
      },
      (t) =>
        trs(
          Math.sin(t * 0.5) * 0.4,
          0.02,
          0.18,
          Math.PI + Math.sin(t * 0.9) * 0.5,
          Math.max(0, Math.sin(t * 1.7)) * 0.2,
        ),
    );
    for (let i = 0; i < 3; i++)
      m.at(-0.5 + i * 0.5, 0, 0.7, () => villager(m, r, { arms: i % 2 }), { ry: Math.PI, s: i % 2 ? 0.7 : 0.9 });
    ctx.top = 1.2;
  }),
  // ---------- ponds ----------
  vfishing: (m, ctx) => {
    // the big net that is let down and levered up again, from a hut on legs
    field(m, ctx, { deep: true, rice: false });
    m.at(-0.5, 0, -0.46, () => {
      for (const s of [-1, 1])
        for (const e of [-1, 1]) m.bar([s * 0.18, 0, e * 0.16], [s * 0.18, 0.42, e * 0.16], 0.03, CANE, MAT.bare);
      m.box(0, 0.38, 0, 0.46, 0.03, 0.42, '#a9784a', MAT.bare);
      for (const s of [-1, 1]) m.bar([s * 0.18, 0.4, -0.16], [s * 0.18, 0.8, -0.16], 0.025, CANE, MAT.bare);
      m.box(0, 0.41, -0.17, 0.4, 0.34, 0.02, '#c9ad68', MAT.bare);
      thatch(m, 0.62, 0.58, 0.78, 0.26, '#b8923f');
      m.at(0.06, 0.38, 0.06, () => villager(m, ctx.r, { hat: true, arms: 0.8 }), { ry: 0.8, s: 0.85 });
    });
    ctx.part(
      (b) => {
        loop(4, (a) => {
          const p: V3 = [Math.cos(a + 0.78) * 0.5, -0.36, Math.sin(a + 0.78) * 0.5],
            q: V3 = [Math.cos(a + 2.35) * 0.5, -0.36, Math.sin(a + 2.35) * 0.5];
          b.bar([0, 0, 0], [p[0] * 0.6, -0.04, p[2] * 0.6], 0.024, CANE, MAT.bare);
          b.bar([p[0] * 0.6, -0.04, p[2] * 0.6], p, 0.02, CANE, MAT.bare);
          for (let k = 0; k <= 6; k++)
            b.bar(
              [p[0] + ((q[0] - p[0]) * k) / 6, -0.36, p[2] + ((q[2] - p[2]) * k) / 6],
              [0, -0.56, 0],
              0.009,
              '#efe6d0',
              MAT.bare,
            );
        });
        b.bar([0, 0, 0], [-0.62, 0.3, -0.56], 0.03, BAMBOO, MAT.bare);
      },
      (t) => trs(0.16, 0.66 + Math.sin(t * 0.55) * 0.24, 0.14),
    );
    ctx.top = 1.1;
  },
  vhyacinth: (m, ctx) => {
    // purple from bank to bank, and somebody on a stool with a rod
    const { q } = ctx;
    field(m, ctx, { deep: true, rice: false });
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        d = 0.16 * Math.sqrt(i) * 0.95,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (x > 0.1 && z > 0) continue;
      for (let k = 0; k < 4; k++)
        m.ball(
          x + Math.cos(k * 1.57) * 0.07,
          0.09,
          z + Math.sin(k * 1.57) * 0.07,
          0.055,
          k % 2 ? '#4f9a4a' : '#6fb455',
          MAT.bare,
          0,
          6,
          0.8,
        );
      if (i % 2)
        for (let k = 0; k < 5; k++)
          m.gem(
            x + (q() - 0.5) * 0.05,
            0.14 + k * 0.035,
            z + (q() - 0.5) * 0.05,
            0.036 - k * 0.003,
            k % 2 ? '#b48be0' : '#8f62cf',
            MAT.bare,
          );
    }
    m.at(0.66, 0.08, 0.6, () => villager(m, ctx.r, { hat: true, arms: 0.8 }), { ry: -2.2 });
    m.bar([0.58, 0.3, 0.52], [0.2, 0.78, 0.2], 0.018, CANE, MAT.bare);
    m.bar([0.2, 0.78, 0.2], [0.18, 0.06, 0.18], 0.006, TRIM, MAT.bare);
    m.gem(0.18, 0.07, 0.18, 0.03, RED, MAT.bare);
    basket(m, 0.78, 0.36, '#9fb2ba', 0.9);
    ctx.top = 0.8;
  },
  vlotusboat: (m, ctx) => {
    // out among the leaves in a flat boat, with an armful of flowers for the altar
    const { q } = ctx;
    field(m, ctx, { deep: true, rice: false });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU,
        d = 0.56 + (i % 3) * 0.08,
        h = (i % 2) * (0.1 + q() * 0.12);
      if (h)
        m.bar(
          [Math.cos(a) * d, 0.05, Math.sin(a) * d],
          [Math.cos(a) * d, 0.05 + h, Math.sin(a) * d],
          0.014,
          LEAF,
          MAT.bare,
        );
      m.cyl(Math.cos(a) * d, 0.05 + h, Math.sin(a) * d, 0.04, 0.14, 0.03, 9, i % 3 ? '#8cc06a' : '#b3d68a', MAT.bare);
    }
    ctx.part(
      (b) => {
        boat(b, 0.94, 0.32, '#6b4a30');
        b.at(0, 0.07, -0.18, () => villager(b, rng(21), { hat: true, arms: 0.6 }), { s: 0.95 });
        b.bar([0.1, 0.24, -0.12], [0.34, 0.7, 0.1], 0.02, CANE, MAT.bare);
        loop(9, (a, i) => {
          const [x, z] = [Math.cos(a) * 0.06, 0.18 + Math.sin(a) * 0.1];
          b.bar([x * 0.4, 0.1, 0.1], [x, 0.3, z], 0.012, LEAF, MAT.bare);
          b.cyl(x, 0.28, z, 0.02, 0.055, 0.07, 7, i % 3 ? '#f0709c' : '#ffd0dd', MAT.bare);
        });
      },
      (t) =>
        trs(
          Math.cos(t * 0.24) * 0.16,
          0.03 + Math.sin(t * 1.4) * 0.006,
          Math.sin(t * 0.24) * 0.16,
          -t * 0.24,
          0,
          Math.sin(t * 1.1) * 0.03,
        ),
    );
    ctx.top = 0.7;
  },
  // ---------- gardens and houses ----------
  vgourds: turned((m, ctx) => {
    // a trellis over the path, with everything hanging down from it
    const { q } = ctx;
    yard(m, ctx, '#7f9a4a', 0.1);
    for (const s of [-1, 1])
      for (const z of [-0.56, 0, 0.56]) m.bar([s * 0.6, 0, z], [s * 0.6, 1.0, z], 0.04, CANE, MAT.bare);
    for (let i = 0; i < 6; i++)
      m.bar([-0.7, 1.0, -0.65 + i * 0.26], [0.7, 1.0, -0.65 + i * 0.26], 0.025, CANE, MAT.bare);
    for (let i = 0; i < 46; i++)
      m.ball(
        (q() - 0.5) * 1.4,
        1.0 + q() * 0.1,
        (q() - 0.5) * 1.4,
        0.11,
        i % 2 ? '#5d9a44' : '#78b352',
        MAT.bare,
        0,
        6,
        0.45,
      );
    for (let i = 0; i < 12; i++) {
      const x = ((i % 4) - 1.5) * 0.34,
        z = (Math.floor(i / 4) - 1) * 0.44 + (i % 2) * 0.1,
        l = 0.12 + q() * 0.2,
        y = 0.96 - l;
      m.bar([x, 1, z], [x, y, z], 0.012, LEAF, MAT.bare);
      if (i % 3 === 0) m.cyl(x, y - 0.28, z, 0.05, 0.035, 0.3, 8, '#a9d27a', MAT.bare);
      else if (i % 3 === 1) {
        m.ball(x, y - 0.17, z, 0.095, '#8fbf5a', MAT.bare, 0, 8);
        m.ball(x, y - 0.05, z, 0.055, '#9fcb68', MAT.bare, 0, 7);
      } else
        for (let k = 0; k < 5; k++)
          m.ball(x + Math.sin(k) * 0.02, y - 0.03 - k * 0.055, z, 0.03, '#d8402c', MAT.bare, 0, 6);
      if (i % 4 === 0) m.gem(x + 0.1, 1.1, z, 0.05, '#ffd92e', MAT.bare);
    }
    m.box(0, 0.025, 0, 0.5, 0.012, 1.4, EARTH, MAT.bare);
    m.at(0, 0, 0.3, () => villager(m, ctx.r, { hat: false, arms: 1 }), { ry: 2.6 });
    ctx.top = 1.15;
  }),
  vbees: turned((m, ctx) => {
    // hives on legs in a field of mustard, and somebody in a veil
    const { q, r } = ctx;
    yard(m, ctx, '#7f9a4a', 0.08);
    for (let i = 0; i < 95; i++) {
      const x = (q() - 0.5) * 1.5,
        z = (q() - 0.5) * 1.5,
        h = 0.14 + q() * 0.1;
      if (Math.abs(z) < 0.16) continue;
      m.bar([x, 0.02, z], [x, h, z], 0.014, '#6fae3e', MAT.bare);
      m.gem(x, h, z, 0.04, i % 4 ? '#ffd92e' : '#fff08a', MAT.bare);
    }
    for (const [i, [x, z]] of [
      [-0.5, -0.42],
      [0.04, -0.5],
      [0.54, -0.36],
      [-0.4, 0.44],
    ].entries()) {
      for (const s of [-1, 1]) m.bar([x + s * 0.1, 0, z], [x + s * 0.1, 0.2, z], 0.03, WOOD, MAT.bare);
      m.box(x, 0.2, z, 0.3, 0.22, 0.24, ['#7fb0d0', '#f3ead6', '#f2c35a', '#9fcb9a'][i], MAT.bare);
      m.box(x, 0.42, z, 0.34, 0.035, 0.28, '#8f9aa2', MAT.metal);
      m.box(x, 0.23, z + 0.125, 0.16, 0.03, 0.012, DARK, MAT.bare);
    }
    m.at(
      0.34,
      0,
      0.1,
      () => {
        villager(m, r, { hat: true, arms: 0.7 });
        m.cyl(0, 0.3, 0, 0.14, 0.15, 0.14, 10, '#f6f2e8', MAT.bare);
      },
      { ry: -2.4 },
    );
    for (let i = 0; i < 9; i++)
      ctx.part(
        (b) => b.gem(0, 0, 0, 0.022, i % 2 ? '#ffb81e' : DARK, MAT.bare),
        (t) =>
          trs(Math.sin(t * 1.9 + i * 2) * 0.6, 0.44 + Math.sin(t * 3.1 + i) * 0.16, Math.cos(t * 1.5 + i * 1.3) * 0.6),
      );
    ctx.top = 0.5;
  }),
  vbirdcages: turned((m, ctx) => {
    // where people bring their birds to sing to each other
    const { r } = ctx;
    yard(m, ctx, '#b9a36a', 0.12);
    for (const x of [-0.72, 0.72]) m.bar([x, 0, -0.3], [x, 1.3, -0.3], 0.045, WOOD, MAT.bare);
    for (const [y, z] of [
      [1.28, -0.3],
      [1.28, 0.2],
    ])
      m.bar([-0.8, y, z], [0.8, y, z], 0.035, WOOD, MAT.bare);
    for (const x of [-0.72, 0.72]) {
      m.bar([x, 1.28, -0.34], [x, 1.28, 0.24], 0.035, WOOD, MAT.bare);
      m.bar([x, 0, 0.2], [x, 1.3, 0.2], 0.045, WOOD, MAT.bare);
    }
    for (let i = 0; i < 6; i++)
      ctx.part(
        (b) => {
          b.bar([0, 0, 0], [0, -0.14, 0], 0.014, GOLD, MAT.bare);
          loop(10, (a) => {
            const at = (o: number, y: number): V3 => [Math.cos(a) * o, y, Math.sin(a) * o];
            b.bar(at(0.03, -0.14), at(0.13, -0.22), 0.01, '#8a4a2a', MAT.bare);
            b.bar(at(0.13, -0.22), at(0.13, -0.5), 0.01, '#8a4a2a', MAT.bare);
          });
          b.cyl(0, -0.52, 0, 0.145, 0.145, 0.03, 12, '#8a4a2a', MAT.bare);
          b.ball(0, -0.4, 0, 0.045, ['#5a4a3c', '#f2c332', '#3f9f6a'][i % 3], MAT.bare, 0, 7);
          b.ball(0, -0.35, 0.04, 0.028, ['#c8402c', '#f2c332', '#3f9f6a'][i % 3], MAT.bare, 0, 6);
        },
        (t) => trs(-0.5 + (i % 3) * 0.5, 1.28, i > 2 ? 0.2 : -0.3, i, Math.sin(t * 1.2 + i) * 0.07),
      );
    m.box(0, 0.02, 0.56, 0.4, 0.15, 0.24, '#8a5a34', MAT.bare);
    m.ball(0, 0.21, 0.56, 0.05, '#3f6f9a', MAT.bare, 0, 7);
    for (const s of [-1, 1]) {
      stool(m, s * 0.34, 0.56, s > 0 ? '#3f7fc8' : '#d8342a');
      m.at(s * 0.34, 0.08, 0.56, () => villager(m, r), { ry: -s * 1.5, s: 0.9 });
    }
    ctx.top = 1.35;
  }),
  vwares: turned((m, ctx) => {
    // no stalls here: everything is on the ground, pots and baskets and brooms and a pig
    const { r } = ctx;
    yard(m, ctx, '#cfae7a', 0.05);
    for (const [x, z, c] of [
      [-0.42, -0.36, '#3f7fb0'],
      [0.44, -0.36, '#c8402c'],
      [-0.42, 0.42, '#d9b85a'],
      [0.44, 0.42, '#3f9f6a'],
    ] as [number, number, string][])
      m.box(x, 0.03, z, 0.7, 0.012, 0.56, c, MAT.bare);
    for (let i = 0; i < 6; i++) jar(m, -0.64 + (i % 3) * 0.22, -0.5 + Math.floor(i / 3) * 0.24, 0.95 - (i % 2) * 0.3);
    for (let i = 0; i < 6; i++) {
      const [x, z] = [0.22 + (i % 3) * 0.22, -0.5 + Math.floor(i / 3) * 0.24];
      m.cyl(x, 0.04, z, 0.06, 0.1, 0.06, 9, i % 2 ? '#f4efe2' : '#3a6ea0', MAT.bare);
      if (i % 2) m.cyl(x, 0.1, z, 0.1, 0.1, 0.008, 9, '#3a6ea0', MAT.bare);
    }
    for (let i = 0; i < 4; i++)
      m.cyl(
        -0.62 + (i % 2) * 0.3,
        0.04,
        0.3 + Math.floor(i / 2) * 0.24,
        0.1,
        0.13,
        0.15,
        9,
        i % 2 ? CANE : '#d6b55e',
        MAT.bare,
      );
    for (let i = 0; i < 5; i++) m.cyl(0.66, 0.05, 0.24 + i * 0.09, 0.07, 0.02, 0.24, 6, '#e3c67a', MAT.bare);
    // the pig, that is not for sale until somebody asks
    m.ball(0.34, 0.16, 0.42, 0.12, '#f0a8a0', MAT.bare, 0, 9, 0.85);
    m.ball(0.34, 0.17, 0.3, 0.09, '#f0a8a0', MAT.bare, 0, 8);
    m.cyl(0.34, 0.17, 0.23, 0.04, 0.04, 0.03, 8, '#e08a84', MAT.bare);
    for (const s of [-1, 1]) m.at(s * 0.44, 0, -0.02, () => villager(m, r, { arms: 0.5 }), { ry: s > 0 ? 0 : Math.PI });
    m.at(0, 0, 0.2, () => villager(m, r, { hat: true }), { ry: 0.6, s: 0.95 });
    ctx.light(0, 0, '#ffa050', 2, 0.9);
    ctx.top = 0.5;
  }),
  vwrapping: turned((m, ctx) => {
    // the cakes for the fire next door, before they are cakes: leaves, rice, beans, and everybody's hands
    const { r } = ctx;
    yard(m, ctx, '#b28a58', 0.1);
    m.box(0, 0.02, 0.02, 1.36, 0.014, 1.04, '#d9b85a', MAT.bare);
    for (let i = 0; i < 5; i++) m.box(0, 0.036, -0.4 + i * 0.21, 1.34, 0.004, 0.02, '#c29a44', MAT.bare);
    for (let i = 0; i < 9; i++)
      m.at(
        -0.42,
        0.03 + i * 0.016,
        -0.2,
        () =>
          m.quad([-0.24, 0, 0], [0, 0.01, -0.11], [0.24, 0, 0], [0, 0.01, 0.11], i % 2 ? GREEN : '#3f7a36', MAT.bare),
        { ry: i * 0.25 },
      );
    for (const [x, z, c] of [
      [0.06, -0.3, '#fffdf4'],
      [0.36, -0.3, '#f2cf4a'],
      [0.62, -0.18, '#e8a69a'],
    ] as [number, number, string][]) {
      m.cyl(x, 0.03, z, 0.11, 0.15, 0.07, 10, '#a8aeb5', MAT.metal);
      m.ball(x, 0.09, z, 0.12, c, MAT.bare, 0, 8, 0.5);
    }
    for (let i = 0; i < 8; i++) {
      const [x, y, z] = [0.42 + (i % 2) * 0.17, 0.03 + Math.floor(i / 4) * 0.09, 0.16 + (Math.floor(i / 2) % 2) * 0.17];
      m.box(x, y, z, 0.15, 0.08, 0.15, GREEN, MAT.bare);
      for (const s of [0, 1]) m.box(x, y + 0.002, z, s ? 0.155 : 0.02, 0.082, s ? 0.02 : 0.155, '#e9dca8', MAT.bare);
    }
    for (const [x, z, ry, s] of [
      [-0.42, 0.18, Math.PI, 0.95],
      [0.06, 0.1, Math.PI, 0.9],
      [0.1, -0.62, 0, 0.95],
      [-0.72, -0.16, 1.57, 0.68],
    ])
      m.at(x, 0.01, z, () => villager(m, r, { arms: 0.5 }), { ry, s });
    ctx.light(0, 0, '#ffb060', 1.7, 0.8);
    ctx.top = 0.5;
  }),
  // ---------- the hill ----------
  vweaving: uphill((m, ctx) => {
    // a loom on a ledge, and what has come off it hung out in the wind
    const { r } = ctx,
      cloth = ['#c8281e', '#2b3a6b', '#e9a22e', '#2f8f83', '#f3ead6'];
    ledge(m, ctx, 1.5, 1.3);
    for (const s of [-1, 1]) m.bar([s * 0.68, 0, -0.44], [s * 0.68, 1.1, -0.44], 0.045, WOOD, MAT.bare);
    m.bar([-0.74, 1.08, -0.44], [0.74, 1.08, -0.44], 0.035, WOOD, MAT.bare);
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 8; k++)
        m.box(-0.5 + i * 0.335, 1.0 - k * 0.105, -0.42, 0.28, 0.1, 0.014, cloth[(k * (i + 1) + i) % 5], MAT.bare);
    for (const s of [-1, 1])
      for (const z of [0, 0.44])
        m.bar([s * 0.28 + 0.2, 0, z], [s * 0.28 + 0.2, z ? 0.34 : 0.62, z], 0.04, WOOD, MAT.bare);
    for (let k = 0; k < 6; k++)
      m.quad(
        [-0.02, 0.6 - k * 0.05, k * 0.073],
        [0.42, 0.6 - k * 0.05, k * 0.073],
        [0.42, 0.55 - k * 0.05, (k + 1) * 0.073],
        [-0.02, 0.55 - k * 0.05, (k + 1) * 0.073],
        cloth[k % 5],
        MAT.bare,
      );
    m.at(0.2, 0.04, 0.58, () => villager(m, r, { hat: false, arms: 0.7 }), { ry: Math.PI });
    for (let i = 0; i < 4; i++)
      m.ball(-0.42 + (i % 2) * 0.16, 0.1, 0.2 + Math.floor(i / 2) * 0.16, 0.075, cloth[i], MAT.bare, 0, 8);
    ctx.top = 1.1;
  }),
  vban: (m, ctx) => {
    // the white trees that flower on the hills at the end of winter
    const { q } = ctx;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1,
        d = i ? (0.36 + q() * 0.34) * (ctx.spring ? 0.6 : 1) : 0,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      tree(m, q, x, z, 0.72 + q() * 0.24, {
        y: ctx.ground(x, z) - 0.1,
        leaf: i % 3 ? '#ffffff' : '#f3dcf0',
        dots: '#c98ad0',
      });
    }
    ctx.top = 1;
  },
  vpickers: uphill((m, ctx) => {
    // the same rows, with people in them and baskets on their backs
    const { q, r } = ctx,
      a = ctx.aim.ry,
      size = ctx.spring ? 0.6 : 1,
      at = (x: number, z: number) => ctx.ground(x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a));
    for (let k = 0; k < 7; k++)
      for (let i = 0; i < 9; i++) {
        const [x, z] = [(-0.72 + i * 0.18) * size, (-0.72 + k * 0.24) * size];
        m.ball(x, at(x, z) + 0.05, z, 0.1, mix('#4f8f3e', '#a6cf5c', q()), MAT.bare, 0, 6, 0.85);
      }
    for (const [x, z, s] of [
      [-0.42, -0.36, 1],
      [0.3, 0.12, 0.95],
      [-0.16, 0.6, 1],
    ])
      m.at(
        x * size,
        at(x * size, z * size) + 0.02,
        z * size,
        () => {
          villager(m, r, { hat: true, arms: 0.7 });
          m.cyl(0, 0.14, -0.13, 0.07, 0.11, 0.2, 9, CANE, MAT.bare);
          m.ball(0, 0.34, -0.13, 0.1, '#8fc44a', MAT.bare, 0, 7, 0.5);
        },
        { s, ry: x * 2 },
      );
    ctx.top = 0.6;
  }),
  // ---------- the river ----------
  vfishfarm: across((m, ctx) => {
    // cages in the water between walkways of plank, and a hut to sleep in
    for (const x of [-0.72, -0.24, 0.24, 0.72]) m.box(x, WATER + 0.02, 0, 0.1, 0.04, 1.4, '#a9793f', MAT.bare);
    for (const z of [-0.68, 0, 0.68]) m.box(0, WATER + 0.025, z, 1.5, 0.04, 0.1, '#8f6434', MAT.bare);
    for (const x of [-0.72, 0.72])
      for (const z of [-0.68, 0, 0.68])
        m.at(x, WATER - 0.02, z, () => m.cyl(0, -0.1, 0, 0.07, 0.07, 0.2, 8, '#3f7fb0', MAT.bare), { rx: 1.57 });
    m.box(-0.48, WATER + 0.06, -0.34, 0.5, 0.34, 0.46, '#a9784a', MAT.bare);
    m.box(-0.48, WATER + 0.06, -0.1, 0.16, 0.28, 0.015, '#f3ead6', MAT.bare);
    m.at(-0.48, 0, -0.34, () => thatch(m, 0.72, 0.66, WATER + 0.4, 0.26, '#a5894a'));
    m.at(0.24, WATER + 0.05, 0.3, () => villager(m, ctx.r, { hat: true, arms: 0.9 }), { ry: -1.4 });
    for (let i = 0; i < 5; i++)
      ctx.part(
        (b) => {
          b.ball(0, 0, 0, 0.045, i % 2 ? '#b9c4cc' : '#e8862e', MAT.bare, 0, 7, 0.8);
          b.tri([0, 0, -0.03], [0, 0.05, -0.1], [0, -0.05, -0.1], '#9fb2ba', MAT.bare);
        },
        (t) => {
          const k = (t * 0.6 + i * 0.37) % 1,
            on = Math.min(1, k * 3);
          return trs(
            0.05 - (i % 2) * 0.1,
            WATER - 0.08 + Math.sin(on * Math.PI) * 0.26,
            0.34 + (i % 3) * 0.06 + on * 0.16 - 0.1,
            i,
            on * 2.4 - 1.1,
          );
        },
      );
    ctx.top = 0.6;
  }),
};
Object.assign(MODELS, BESIDE);

// ---------- between two plots ----------
// Each draws with the border along x and the plot next door towards +z. `w` is half of how long the border is.
type Border = (m: Builder, r: Rand, w: number) => void;
const washing: Border = (m, r, w) => {
  const W = Math.min(0.56, w * 0.8);
  for (const s of [-1, 1]) m.bar([s * W, 0, 0], [s * W, 0.74, 0], 0.03, CANE, MAT.bare);
  const at = (u: number) => 0.71 - 0.06 * (1 - (u / W) ** 2);
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 4 - 1) * W, ((i + 1) / 4 - 1) * W];
    m.bar([a, at(a), 0], [b, at(b), 0], 0.01, '#f3ead6', MAT.bare);
  }
  for (let i = 0; i < 4; i++) {
    const x = (-0.72 + i * 0.48) * W,
      c = ['#e0461f', '#f6f2e8', '#4f7fd0', '#f2b632', '#e88aa8', '#3f9f7a'][Math.floor(r() * 6)],
      h = 0.2 + r() * 0.12;
    m.box(x, at(x) - h, 0, 0.17, h, 0.014, c, MAT.bare);
    if (i % 2) for (const s of [-1, 1]) m.box(x + s * 0.1, at(x) - 0.1, 0, 0.07, 0.09, 0.013, c, MAT.bare);
  }
};
const hedge: Border = (m, r, w) => {
  // a clipped hedge with red flowers in it, and a gap to go and borrow fish sauce through
  const W = w * 0.8;
  for (let x = -W; x <= W; x += 0.12) {
    if (Math.abs(x) < 0.15) continue;
    m.ball(x, 0.12, 0, 0.11, r() < 0.5 ? '#4f8f3e' : '#5d9a44', MAT.bare, 0, 7, 1.1);
    m.gem(x + (r() - 0.5) * 0.1, 0.22, (r() - 0.5) * 0.1, 0.035, r() < 0.7 ? '#e0261b' : PINK, MAT.bare);
  }
  for (const s of [-1, 1]) m.bar([s * 0.15, 0, 0], [s * 0.15, 0.4, 0], 0.04, CANE, MAT.bare);
};
const steps: Border = (m) => {
  // down to the water, with the washing-up
  for (let i = 0; i < 4; i++)
    m.box(0, 0.13 - i * 0.025, -0.1 + i * 0.11, 0.42, 0.03, 0.1, i % 2 ? '#a9784a' : '#8f6434', MAT.bare);
  for (const s of [-1, 1]) m.bar([s * 0.2, 0, 0.22], [s * 0.2, 0.3, 0.22], 0.035, WOOD, MAT.bare);
  m.cyl(0.08, 0.14, 0.0, 0.08, 0.11, 0.06, 10, '#a8aeb5', MAT.metal);
  for (let i = 0; i < 3; i++)
    m.cyl(0.08, 0.17 + i * 0.015, 0, 0.05, 0.06, 0.012, 8, i % 2 ? '#3a6ea0' : '#f4efe2', MAT.bare);
  jar(m, -0.36, -0.1, 0.9);
};
const drying: Border = (m, r, w) => {
  // rice on trays, before it goes indoors
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * Math.min(0.4, w * 0.5);
    m.cyl(x, 0.02, -0.06 + (i % 2) * 0.08, 0.17, 0.18, 0.03, 12, '#c9a24a', MAT.bare);
    m.cyl(x, 0.045, -0.06 + (i % 2) * 0.08, 0.15, 0.15, 0.012, 12, i === 1 ? '#fbf6e6' : '#f0bd3c', MAT.bare);
  }
  m.at(0.2, 0, 0.14, () => chicken(m, r), { ry: 2.4, s: 0.9 });
};
const trellis: Border = (m, r, w) => {
  const W = Math.min(0.6, w * 0.75);
  for (let i = 0; i < 7; i++)
    m.bar([-W + (i * W) / 3, 0, 0], [-W + (i * W) / 3, 0.56, 0], 0.024, i % 2 ? CANE : BAMBOO, MAT.bare);
  for (const y of [0.16, 0.34, 0.52]) m.bar([-W, y, 0], [W, y, 0], 0.02, CANE, MAT.bare);
  for (let i = 0; i < 15; i++)
    m.ball((r() - 0.5) * 2 * W, 0.18 + r() * 0.38, 0.02, 0.08, i % 2 ? '#5d9a44' : LEAF, MAT.bare, 0, 6, 0.8);
  for (let i = 0; i < 4; i++) m.cyl(-W + 0.14 + i * W * 0.55, 0.2, 0.08, 0.04, 0.025, 0.2, 7, '#a9d27a', MAT.bare);
  for (let i = 0; i < 4; i++) m.gem((r() - 0.5) * 2 * W, 0.5, 0.09, 0.045, '#ffd92e', MAT.bare);
};
const teaUnder: Border = (m) => {
  // the tray of five fruits, and somewhere to sit and look at the flowers
  m.box(0, 0.02, 0, 0.34, 0.17, 0.26, '#8a3a26', MAT.bare);
  m.cyl(0, 0.19, 0, 0.09, 0.14, 0.035, 12, GOLD, MAT.metal);
  for (const [x, z, c, s] of [
    [-0.05, 0, '#6fae3e', 0.07],
    [0.05, 0.03, '#f6942a', 0.055],
    [0.03, -0.05, '#d8402c', 0.055],
    [0, 0.01, '#ffd02e', 0.05],
  ] as [number, number, string, number][])
    m.ball(x, c === '#ffd02e' ? 0.34 : 0.26, z, s, c, MAT.bare, 0, 7);
  for (const s of [-1, 1]) m.cyl(s * 0.34, 0.01, 0, 0.1, 0.09, 0.14, 10, s > 0 ? '#3a6ea0' : '#f4efe2', MAT.bare);
};
const bulbs: Border = (m, r, w) => {
  const W = Math.min(0.66, w * 0.85);
  for (const s of [-1, 1]) m.bar([s * W, 0, 0], [s * W, 0.98, 0], 0.035, '#8f1f1c', MAT.bare);
  string(m, [-W, 0.97, 0], [W, 0.97, 0], 4, 0.12, 0.72);
};
const leaves: Border = (m, r) => {
  // what the fire still needs: a stack of leaves tied up, split bamboo, and rice
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 5; i++)
      m.at(
        -0.3 + k * 0.26,
        0.02 + i * 0.035,
        0,
        () =>
          m.quad([-0.14, 0, 0], [0, 0.015, -0.12], [0.14, 0, 0], [0, 0.015, 0.12], i % 2 ? GREEN : '#62a34e', MAT.bare),
        { ry: r() },
      );
  sack(m, 0.26, 0);
  sack(m, 0.44, 0.06, 0.85);
};
const flags: Border = (m, _, w) => {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * Math.min(0.5, w * 0.62);
    m.bar([x, 0, 0], [x, 1.02, 0], 0.026, CANE, MAT.bare);
    ['#2f8f83', '#ffd02e', '#3f7fb0', '#e0261b'].forEach((c, k) =>
      m.box(
        x + 0.14,
        0.99 - 0.14 - (0.27 - k * 0.065) / 2,
        0,
        0.27 - k * 0.065,
        0.27 - k * 0.065,
        0.01 + k * 0.005,
        c,
        MAT.bare,
      ),
    );
  }
};
const parked: Border = (m, r) => {
  bike(m, -0.22, 0, 0.3, r() < 0.5 ? '#c8402c' : '#3f9f7a');
  bike(m, 0.26, 0.02, 0.45, '#3f6f9a');
  basket(m, 0, 0.2, r() < 0.5 ? '#f6a82a' : '#6fae3e', 0.9);
};
const landing: Border = (m) => {
  // out over the river, with a boat pulled up beside it
  for (let i = 0; i < 6; i++)
    m.box(0, 0.05, -0.06 + i * 0.13, 0.3, 0.03, 0.12, i % 2 ? '#a9784a' : '#8f6434', MAT.bare);
  for (const s of [-1, 1])
    for (const z of [0.2, 0.58]) m.bar([s * 0.14, -0.5, z], [s * 0.14, 0.22, z], 0.035, WOOD, MAT.bare);
  m.at(-0.42, 0.0, -0.02, () => boat(m, 0.7, 0.24, '#8a5a34'), { ry: 1.4 });
};
const scoop: Border = (m) => {
  // a scoop on a tripod, that throws the pond over the bank into the paddy
  for (const [x, z] of [
    [-0.3, 0],
    [0.24, -0.22],
    [0.24, 0.22],
  ])
    m.bar([x, 0, z], [0, 0.96, 0], 0.032, BAMBOO, MAT.bare);
  m.bar([0, 0.92, 0], [0, 0.34, 0.06], 0.012, '#d9c08a', MAT.bare);
  m.bar([0, 0.34, -0.32], [0, 0.26, 0.34], 0.026, CANE, MAT.bare);
  m.at(0, 0.18, 0.34, () => m.cyl(0, 0, 0, 0.06, 0.12, 0.13, 8, '#c9a05a', MAT.bare), { rx: 0.8 });
  m.at(0, 0.02, -0.4, () => villager(m, rng(5), { hat: true, arms: 0.8 }), { s: 0.9 });
};
const pipe: Border = (m) => {
  // water from the bamboo to the field, in a bamboo
  for (const [z, y] of [
    [-0.34, 0.42],
    [0, 0.34],
    [0.3, 0.27],
  ])
    for (const s of [-1, 1]) m.bar([s * 0.1, 0, z], [-s * 0.05, y + 0.07, z], 0.022, CANE, MAT.bare);
  m.bar([0, 0.46, -0.42], [0, 0.26, 0.42], 0.07, BAMBOO, MAT.bare);
  m.bar([0, 0.3, -0.42 + 0.84], [0, 0.05, 0.5], 0.03, '#bfe6ea', MAT.water);
};
const traps: Border = (m) => {
  for (let i = 0; i < 3; i++)
    m.at(
      -0.3 + i * 0.27,
      0.09,
      0.02,
      () => {
        m.cyl(0, -0.16, 0, 0.09, 0.07, 0.24, 9, i % 2 ? CANE : '#d6b55e', MAT.bare);
        m.cyl(0, 0.08, 0, 0.07, 0.015, 0.1, 9, CANE, MAT.bare);
      },
      { rx: 1.45, ry: i * 0.3 },
    );
  for (const s of [-1, 1]) {
    m.bar([s * 0.46, 0, -0.06], [s * 0.3, 0.62, 0.44], 0.018, CANE, MAT.bare);
    m.bar([s * 0.3, 0.62, 0.44], [s * 0.3, 0.06, 0.46], 0.006, TRIM, MAT.bare);
  }
};
const over: Border = (m) => {
  // from one pole to the next, across the border
  for (const s of [-1, 1]) m.bar([0, 0, s * 0.52], [0, 1.2, s * 0.52], 0.035, '#8f1f1c', MAT.bare);
  for (let i = 0; i < 9; i++) {
    const at = (k: number): V3 => [0, 1.18 - Math.sin((k / 9) * Math.PI) * 0.14, -0.52 + (k / 9) * 1.04];
    m.bar(at(i), at(i + 1), 0.012, DARK, MAT.bare);
    const [, y, z] = at(i + 0.5);
    m.tri(
      [0, y, z - 0.045],
      [0, y, z + 0.045],
      [0, y - 0.13, z],
      ['#e0261b', '#ffd02e', '#3f9f7a', '#4f7fd0', '#f07aa0'][i % 5],
      MAT.bare,
    );
  }
};
const afloat: Border = (m, r, w) => {
  for (let i = 0; i < 5; i++) {
    const [x, z] = [(i / 2 - 1) * w * 0.6, 0.24 + r() * 0.2];
    loop(6, (a) =>
      m.tri(
        [x + Math.cos(a) * 0.03, 0.06, z + Math.sin(a) * 0.03],
        [x + Math.cos(a + 1) * 0.03, 0.06, z + Math.sin(a + 1) * 0.03],
        [x + Math.cos(a + 0.5) * 0.11, 0.13, z + Math.sin(a + 0.5) * 0.11],
        i % 2 ? '#ff8fae' : '#ffd257',
        MAT.bare,
      ),
    );
    m.gem(x, 0.15, z, 0.035, '#ffc24a', MAT.bulb);
  }
};
const petals: Border = (m, r, w) => {
  // a seat where the flowers of both come down
  for (let i = 0; i < 26; i++)
    m.gem((r() - 0.5) * w * 1.7, 0.02, (r() - 0.5) * 0.6, 0.026, i % 3 ? '#ffb9c8' : '#ffffff', MAT.bare);
  for (const s of [-1, 1]) m.box(s * 0.2, 0, 0, 0.07, 0.14, 0.17, STONE, MAT.bare);
  m.box(0, 0.14, 0, 0.56, 0.045, 0.2, '#b3aea4', MAT.bare);
  const k = r() * 99;
  m.at(-0.1, 0.12, 0, () => villager(m, rng(k)), { s: 0.85 });
  m.at(0.12, 0.12, 0, () => villager(m, rng(k + 9)), { s: 0.85 });
};
const scales: Border = (m) => {
  sack(m, -0.34, 0.02, 1.1);
  sack(m, -0.2, 0.14);
  sack(m, -0.24, -0.1, 0.9);
  for (const s of [-1, 1]) m.bar([0.2 + s * 0.14, 0, 0], [0.2, 0.62, 0], 0.026, CANE, MAT.bare);
  m.bar([-0.04, 0.55, 0], [0.46, 0.63, 0], 0.022, WOOD, MAT.bare);
  for (const [x, y] of [
    [-0.02, 0.55],
    [0.44, 0.62],
  ]) {
    m.bar([x, y, 0], [x, 0.26, 0], 0.01, '#d9c08a', MAT.bare);
    m.cyl(x, 0.2, 0, 0.07, 0.1, 0.05, 10, '#c9a05a', MAT.bare);
  }
  m.ball(0.44, 0.26, 0, 0.07, '#fbf6e6', MAT.bare, 0, 7, 0.6);
};
const awning: Border = (m, r, w) => {
  // one market runs on into the other under a sheet of cloth
  const W = Math.min(0.5, w * 0.7);
  for (const s of [-1, 1])
    for (const e of [-1, 1]) m.bar([s * W, 0, e * 0.32], [s * W, 0.82, e * 0.32], 0.028, CANE, MAT.bare);
  for (let i = 0; i < 6; i++) {
    const at = (k: number, z: number): V3 => [(k / 3 - 1) * (W + 0.08), 0.84 - 0.07 * Math.sin((k / 6) * Math.PI), z];
    m.quad(at(i, -0.4), at(i + 1, -0.4), at(i + 1, 0.4), at(i, 0.4), i % 2 ? '#fff3dc' : '#3f9f9a', MAT.bare);
  }
  for (let i = 0; i < 3; i++) basket(m, (i - 1) * 0.26, 0, ['#f6942a', '#d8402c', '#8fc44a'][i], 1.05);
};
const basins: Border = (m, r) => {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.3,
      z = (i % 2) * 0.1;
    m.cyl(x, 0, z, 0.11, 0.14, 0.08, 11, ['#c8402c', '#3f7fc8', '#a8aeb5'][i], MAT.bare);
    m.cyl(x, 0.06, z, 0.12, 0.12, 0.01, 11, '#8fc8d8', MAT.water);
    for (let k = 0; k < 3; k++)
      m.at(
        x + (k - 1) * 0.06,
        0.08,
        z,
        () => m.ball(0, 0, 0, 0.045, k % 2 ? '#e8862e' : '#9fb2ba', MAT.bare, 0, 7, 0.6),
        { ry: r() * 3, s: [0.55, 1, 1.4] },
      );
  }
};
const branches: Border = (m, r) => {
  // for taking home on the back of a bicycle
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.3;
    m.cyl(x, 0, 0, 0.08, 0.1, 0.17, 9, '#8f9aa2', MAT.metal);
    for (let k = 0; k < 5; k++) {
      const a = r() * TAU,
        tip: V3 = [x + Math.cos(a) * 0.15, 0.5 + r() * 0.16, Math.sin(a) * 0.15];
      m.bar([x, 0.14, 0], tip, 0.016, '#6b4630', MAT.bare);
      for (let j = 0; j < 4; j++)
        m.gem(
          x + (tip[0] - x) * (0.5 + j * 0.16),
          0.14 + (tip[1] - 0.14) * (0.5 + j * 0.16),
          tip[2] * (0.5 + j * 0.16) + 0.02,
          0.036,
          i % 2 ? '#ffd83a' : j % 2 ? PINK : '#e84a78',
          MAT.bare,
        );
    }
  }
};
const streamers: Border = (m, r, w) => {
  // strips of anything that shines, to keep the birds off both
  const W = w * 0.75;
  for (const x of [-W, 0, W]) m.bar([x, 0, 0], [x, 0.56, 0], 0.024, CANE, MAT.bare);
  m.bar([-W, 0.54, 0], [W, 0.54, 0], 0.008, TRIM, MAT.bare);
  for (let i = 0; i < 9; i++) {
    const x = -W + ((i + 0.5) * W * 2) / 9;
    m.quad(
      [x - 0.02, 0.54, 0],
      [x + 0.02, 0.54, 0],
      [x + 0.05, 0.36, 0.06 - r() * 0.12],
      [x + 0.01, 0.36, 0.06 - r() * 0.12],
      i % 3 ? '#f6f2e8' : i % 2 ? '#e0461f' : '#4f7fd0',
      MAT.bare,
    );
  }
  m.at(W * 0.5, 0.06, 0.1, () => stork(m), { ry: r() * 6, s: 0.8 });
};
const stones: Border = (m, r, w) => {
  // a wall of field stones with a stile in it
  for (let x = -w * 0.8; x <= w * 0.8; x += 0.11)
    if (Math.abs(x) > 0.12)
      for (const y of [0, 0.1])
        m.ball(
          x + (y ? 0.05 : 0),
          y + 0.03,
          (r() - 0.5) * 0.05,
          0.07 + r() * 0.02,
          ['#8d8a80', '#a59a88', '#79756c'][Math.floor(r() * 3)],
          MAT.bare,
          0,
          6,
          0.8,
        );
  tree(m, r, w * 0.55, -0.16, 0.42, { leaf: PINK, dots: '#fff2f4' });
};
const rack: Border = (m, r, w) => {
  // maize and sheaves, on poles in the wind
  const W = Math.min(0.55, w * 0.75);
  for (const s of [-1, 1])
    for (const e of [-1, 1]) m.bar([s * W, -0.2, e * 0.14], [s * W, 0.62, 0], 0.028, WOOD, MAT.bare);
  for (const y of [0.56, 0.34]) m.bar([-W, y, 0], [W, y, 0], 0.022, WOOD, MAT.bare);
  for (let i = 0; i < 9; i++) {
    const x = -W + ((i + 0.5) * W * 2) / 9;
    if (i % 3 === 2) m.cyl(x, 0.34, 0.02, 0.06, 0.02, 0.22, 7, '#e6c35a', MAT.bare);
    else
      for (let k = 0; k < 2; k++)
        m.cyl(x, 0.44 - k * 0.1, 0.03, 0.026, 0.02, 0.1, 6, k ? '#f2a81e' : '#ffc83a', MAT.bare);
  }
};
const logs: Border = (m) => {
  for (let i = 0; i < 12; i++) {
    const row = i < 5 ? 0 : i < 9 ? 1 : 2,
      k = i - [0, 5, 9][row];
    m.bar(
      [-0.25 + k * 0.11 + row * 0.055, 0.05 + row * 0.09, -0.17],
      [-0.25 + k * 0.11 + row * 0.055, 0.05 + row * 0.09, 0.17],
      0.095,
      i % 2 ? '#8a5a34' : '#a9784a',
      MAT.bare,
    );
  }
  m.cyl(0.46, 0, 0, 0.11, 0.1, 0.14, 9, '#a9784a', MAT.bare);
  m.bar([0.46, 0.14, 0], [0.34, 0.4, 0.06], 0.024, WOOD, MAT.bare);
  m.box(0.46, 0.13, 0, 0.1, 0.07, 0.02, '#9aa0a6', MAT.metal);
};
const plank: Border = (m) => {
  // the neighbours, over the water
  for (let i = 0; i < 8; i++)
    m.box(
      0,
      0.2 - Math.sin((i / 7) * Math.PI) * 0.03,
      -0.42 + i * 0.12,
      0.26,
      0.03,
      0.1,
      i % 2 ? '#a9784a' : '#8f6434',
      MAT.bare,
    );
  for (const s of [-1, 1]) {
    m.bar([s * 0.12, -0.6, 0], [s * 0.12, 0.48, 0], 0.03, CANE, MAT.bare);
    m.bar([s * 0.12, 0.44, -0.44], [s * 0.12, 0.44, 0.44], 0.018, CANE, MAT.bare);
  }
};
const stoneLamps: Border = (m, _r, w) => {
  for (const s of [-1, 1]) {
    const x = s * Math.min(0.4, w * 0.5);
    m.cyl(x, 0, 0, 0.11, 0.09, 0.06, 6, '#9d978a', MAT.bare);
    m.cyl(x, 0.06, 0, 0.045, 0.045, 0.2, 7, '#b3aea4', MAT.bare);
    m.cyl(x, 0.26, 0, 0.07, 0.07, 0.11, 6, '#ffb24a', MAT.bulb);
    m.cyl(x, 0.37, 0, 0.14, 0.03, 0.09, 6, '#8b857a', MAT.bare);
  }
};
// ...and what is left lying about on open ground, by whoever is next door
const coop: Border = (m, r) => {
  m.cyl(-0.18, 0, -0.1, 0.19, 0.14, 0.14, 10, CANE, MAT.bare);
  m.cyl(-0.18, 0.14, -0.1, 0.14, 0.03, 0.1, 10, '#d6bd6c', MAT.bare);
  for (let i = 0; i < 4; i++) m.ball(0.12 + r() * 0.3, 0.045, -0.2 + r() * 0.3, 0.035, '#ffd94a', MAT.bare, 0, 6);
};
const stack: Border = (m, r) => {
  m.at(0, 0, -0.2, () => {
    m.lathe(
      [
        [0.24, 0],
        [0.29, 0.2],
        [0.23, 0.44],
        [0.05, 0.68],
      ],
      10,
      '#d9b04c',
      MAT.bare,
    );
    m.bar([0, 0.5, 0], [0, 0.82, 0], 0.03, WOOD, MAT.bare);
  });
  if (r() < 0.6) m.at(0.5, 0, -0.16, () => buffalo(m), { ry: -1.2, s: 0.62 });
};
const shoots: Border = (m, r) => {
  for (let i = 0; i < 5; i++)
    m.cyl(
      -0.4 + i * 0.18,
      0,
      -0.1 - r() * 0.2,
      0.045,
      0,
      0.12 + r() * 0.14,
      6,
      i % 2 ? '#a9784a' : '#8fb54a',
      MAT.bare,
    );
  for (let i = 0; i < 4; i++)
    m.bar(
      [0.1, 0.03 + (i > 2 ? 0.06 : 0), -0.5 + i * 0.07],
      [0.66, 0.03 + (i > 2 ? 0.06 : 0), -0.46 + i * 0.07],
      0.05,
      CANE,
      MAT.bare,
    );
};
const angler: Border = (m, r) => {
  m.at(0, 0.02, -0.14, () => villager(m, r, { hat: true, arms: 0.9 }), { s: 0.9 });
  m.bar([0.1, 0.22, -0.06], [0.16, 0.62, 0.42], 0.016, CANE, MAT.bare);
  m.bar([0.16, 0.62, 0.42], [0.16, 0.06, 0.44], 0.006, TRIM, MAT.bare);
  basket(m, -0.24, -0.1, '#9fb2ba', 0.8);
};
const poles: Border = (m, r) => {
  // somebody has put down what they carried here
  basket(m, -0.26, -0.14, '#f6a82a', 1.1);
  basket(m, 0.26, -0.14, '#8fc44a', 1.1);
  m.bar([-0.3, 0.03, -0.3], [0.34, 0.03, -0.26], 0.03, CANE, MAT.bare);
  m.at(0, 0, -0.14, () => villager(m, r), { ry: r() * 6, s: 0.9 });
};
const fallen: Border = (m, r, w) => {
  for (let i = 0; i < 16; i++)
    m.gem((r() - 0.5) * w * 1.6, 0.02, -0.05 - r() * 0.4, 0.026, i % 3 ? '#ffb9c8' : '#ffffff', MAT.bare);
};

const POND = ['vpond', 'vducks', 'vlotus', 'vpuppets', 'vwish', 'vonepillar', 'vstorks', 'vturtle'],
  FIELD = ['vpaddy', 'vbuffalo', 'vplough'],
  HALL = ['vdinh', 'vbanyan', 'vstage', 'vwrestle', 'vchess'],
  HOLY = ['vpagoda', 'vtower', 'vbell'],
  HOME = VHOMES.filter((k) => !['vmarket', 'vhillhouse', 'vcloud', 'vrong', 'vstilts', ...HALL, ...HOLY].includes(k)),
  BUSY = ['vmarket', 'vflowermarket', 'vnightmarket', 'vricepaper'],
  BLOOM = ['vpeach', 'vkumquat', 'vbuds'],
  LIT = ['vlantern', 'vstars', 'vgoat', 'vneu'],
  CUT = ['vterrace', 'vgolden', 'vtea', 'vnemcon', 'vbuckwheat'],
  HIGH = ['vhillhouse', 'vcloud', 'vrong', 'vstillyard', 'vhillmarket'],
  RIVER = [
    '~',
    'vstilts',
    'vbamboobridge',
    'vnets',
    'vriverlanterns',
    'vfloating',
    'vdragonboat',
    'vbaskets',
    'vcarp',
    'vrace',
    'vferry',
    'vduckboat',
    'vlampfishing',
    'vflowerboat',
    'vquanho',
  ];
// What is on this side, what is on the other, and what comes of it. Where both would draw it, the one with the lower number does.
// '' is open ground, and '~' the river with nothing on it.
const MEET: [here: string[], there: string[], what: Border[]][] = [
  [HOME, HOME, [washing, hedge]],
  [HOME, POND, [steps]],
  [HOME, FIELD, [drying]],
  [HOME, ['vbamboo'], [trellis]],
  [HOME, BLOOM, [teaUnder]],
  [HOME, LIT, [bulbs]],
  [HOME, ['vbanhchung'], [leaves]],
  [HOME, HALL, [flags]],
  [HOME, HOLY, [stoneLamps]],
  [HOME, BUSY, [parked]],
  [HOME, RIVER, [landing]],
  [FIELD, POND, [scoop]],
  [['vbamboo'], FIELD, [pipe]],
  [['vbamboo'], POND, [traps]],
  [['vbamboo'], ['vbanhchung'], [leaves]],
  [LIT, LIT, [over]],
  [LIT, POND, [afloat]],
  [BLOOM, BLOOM, [petals]],
  [BUSY, FIELD, [scales]],
  [BUSY, BUSY, [awning]],
  [BUSY, [...POND, ...RIVER], [basins]],
  [BUSY, BLOOM, [branches]],
  [HALL, LIT, [flags]],
  [HALL, [...POND, ...RIVER], [landing, steps]],
  [HOLY, [...LIT, ...POND, ...BLOOM], [stoneLamps]],
  [FIELD, FIELD, [streamers]],
  [HIGH, HIGH, [stones]],
  [HIGH, CUT, [rack]],
  [HIGH, ['vhillwood', 'vplum'], [logs]],
  [['vstilts'], ['vstilts', 'vnets', 'vfloating'], [plank]],
  [[''], HOME, [coop]],
  [[''], [...FIELD, 'vducks'], [stack]],
  [[''], ['vbamboo'], [shoots]],
  [[''], POND, [angler]],
  [[''], BUSY, [poles]],
  [[''], BLOOM, [fallen]],
  [[''], HOLY, [stoneLamps]],
];
// What to put on one side of a plot, or nothing.
export function meeting(here: string, there: string | null, mine: boolean, turn: number): Border | null {
  if (there === null || (!here && !mine)) return null;
  for (const [a, b, what] of MEET) {
    if (!a.includes(here) || !b.includes(there)) continue;
    if (!mine && a.includes(there) && b.includes(here)) return null;
    return what[turn % what.length];
  }
  return null;
}
export function borders(m: Builder, ctx: Ctx, here: string, seed: number) {
  ctx.sides.forEach((side, k) => {
    const draw = meeting(here, side.beside ?? null, !!side.mine, side.turn ?? 0);
    if (!draw) return;
    const a = ctx.poly[k],
      b = ctx.poly[(k + 1) % 4],
      [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long],
      out = v * x - u * z > 0 ? 1 : -1, // which way is next door
      front = k === ctx.front && here && ![washing, hedge, bulbs, plank].includes(draw),
      // where two roofs meet, things stand out at the end by the front yard or the open grass, where they can be seen
      roofed = [washing, hedge, stoneLamps, flags].includes(draw) && !front && here && side.beside,
      ends = roofed ? [(k + 1) % 4, (k + 3) % 4] : [],
      end = ends.find((e) => e === ctx.front) ?? ends.find((e) => !ctx.sides[e].beside),
      to = end === undefined ? 0 : end === (k + 1) % 4 ? 1 : -1,
      beside = front ? long * 0.27 : to * long * (end !== undefined && !ctx.sides[end].beside ? 0.6 : 0.38); // and never in front of the door
    m.at(
      x + u * beside,
      side.ground === 'peak' ? ctx.ground(x, z) : 0,
      z + v * beside,
      () => draw(m, rng(seed * 17 + k * 101 + 5), (long / 2) * (front || to ? 0.55 : 1)),
      { ry: Math.atan2(v * out, -u * out) },
    );
    if (draw === bulbs) ctx.light(x, z, '#ff8f48', 1.3, 0.7);
  });
}
