// The rest of what stands in A Village by Midnight: what a second or third thing on the same plot turns into. A prototype: see the pull request it came with.
// Made from the pieces in villagemodels.ts. Each draws around its own origin, on y = 0, with its front towards +z.
import { MAT, mix, trs } from '../../shared/mesh.ts';
import { MODELS, inset, mid, TAU, TRIM, WOOD, DARK, GOLD, STONE } from '../../shared/models.ts';
import { siding } from '../../shared/outdoors.ts';
import { rng } from '../../shared/grid.ts';
import { WATERLINE } from '../../shared/land.ts';
import {
  across,
  boat,
  buffalo,
  chicken,
  clump,
  field,
  flowers,
  house,
  jar,
  lamp,
  ledge,
  lion,
  lionBack,
  lionHead,
  pot,
  puff,
  road,
  roof,
  stall,
  stork,
  string,
  tree,
  turned,
  uphill,
  villager,
  yard,
  RED,
  CANE,
  BAMBOO,
  MUD,
  PINK,
  TILE,
} from './villagemodels.ts';
import type { Builder, Colour, V3 } from '../../shared/mesh.ts';
import type { Ctx, Model } from '../../shared/models.ts';
import type { Rand } from '../../shared/grid.ts';

const WATER = WATERLINE / 1.17,
  THATCH = '#b8923f',
  SAND = '#dcc08a';

// ---------- more pieces ----------
const someone = (
  m: Builder,
  r: Rand,
  x: number,
  z: number,
  ry: number,
  { y = 0, s = 0.9, hat = false, arms = 0 } = {},
) => m.at(x, y, z, () => villager(m, r, { hat, arms }), { ry, s });
const ring = (n: number, out: number, fn: (x: number, z: number, a: number, i: number) => void, from = 0) => {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    fn(Math.cos(a) * out, Math.sin(a) * out, a, i);
  }
};
// The festival flag: five colours, one inside the other.
function flag(m: Builder, x: number, z: number, h = 1.3) {
  m.bar([x, 0, z], [x, h, z], 0.028, CANE, MAT.bare);
  ['#2f8f83', '#f3ead6', '#3f7fb0', '#e0261b', '#ffd02e'].forEach((col, i) => {
    const s = 0.4 - i * 0.075;
    m.box(x + 0.22, h - 0.22 - s / 2, z, s, s, 0.012 + i * 0.005, col, MAT.bare);
  });
}
const posts = (m: Builder, w: number, d: number, h: number, t = 0.05, col: Colour = CANE, y = 0) => {
  for (const s of [-1, 1]) for (const e of [-1, 1]) m.bar([s * w, y, e * d], [s * w, y + h, e * d], t, col, MAT.bare);
};
const hut = (m: Builder, w: number, d: number, y: number, h: number, hip = 0.2) =>
  roof(m, w, d, y, h, { col: THATCH, curl: 0.01, hip, n: 8 });
function basket(m: Builder, x: number, z: number, col: Colour, s = 1) {
  m.cyl(x, 0, z, 0.08 * s, 0.11 * s, 0.1 * s, 9, '#c9a05a', MAT.bare);
  ring(5, 0.055 * s, (a, b) => m.ball(x + a, 0.12 * s, z + b, 0.042 * s, col, MAT.bare, 0, 6));
}

const SCENES: Record<string, Model> = {
  // ---------- at the communal house ----------
  vstage: turned((m, ctx) => {
    yard(m, ctx, '#c98f62', 0.05);
    const { r } = ctx;
    m.at(0, 0, -0.36, () => {
      m.box(0, 0, 0, 1.44, 0.26, 0.8, '#8f5a34', MAT.bare);
      m.box(0, 0.26, 0, 1.36, 0.02, 0.74, '#c9402c', MAT.bare);
      posts(m, 0.64, 0.32, 0.86, 0.065, '#8f1f1c', 0.26);
      m.box(0, 0.28, -0.3, 1.22, 0.78, 0.03, '#e9c98c', MAT.bare);
      // the painted cloth behind them: a sun over water
      m.at(0, 0.72, -0.28, () => m.cyl(0, 0, 0, 0.2, 0.2, 0.012, 18, '#e0482a', MAT.bare), { rx: Math.PI / 2 });
      for (let i = 0; i < 3; i++) m.box(0, 0.34 + i * 0.08, -0.275, 1.1 - i * 0.16, 0.035, 0.012, '#3f7fb0', MAT.bare);
      roof(m, 1.82, 1.16, 1.1, 0.52, { curl: 0.26 });
      for (const s of [-1, 1]) lamp(m, s * 0.5, 0.92, 0.36, 0.95);
    });
    [0, 1, 2].forEach((k) =>
      ctx.part(
        (b) => {
          villager(b, rng(k * 31 + 5), { hat: false, arms: 1 });
          if (k === 1)
            ring(7, 0.1, (x, y) =>
              b.tri([0.2, 0.3, 0.06], [0.2 + x, 0.3 + y, 0.06], [0.2 + y, 0.3 - x, 0.06], RED, MAT.bare),
            );
        },
        (t) =>
          trs(
            (k - 1) * 0.36 + Math.sin(t * 0.8 + k) * 0.06,
            0.28,
            -0.28 + (k % 2) * 0.1,
            Math.sin(t * 1.1 + k * 2) * 0.8,
            0,
            Math.sin(t * 2.2 + k) * 0.08,
            0.95,
          ),
      ),
    );
    for (let i = 0; i < 5; i++)
      someone(m, r, -0.56 + i * 0.28, 0.42 + (i % 2) * 0.24, Math.PI, { s: i % 2 ? 0.66 : 0.85 });
    flag(m, -0.86, 0.3);
    ctx.light(0, 0, '#ffa050', 2.5, 1.4);
    ctx.top = 1.75;
  }),
  vwrestle: turned((m, ctx) => {
    yard(m, ctx, '#c9a66c', 0.05);
    const { r } = ctx;
    m.cyl(0, 0.02, 0, 0.6, 0.58, 0.05, 26, SAND, MAT.bare);
    ring(26, 0.6, (x, z, _, i) => m.ball(x, 0.07, z, 0.045, i % 2 ? RED : '#ffd02e', MAT.bare, 0, 6));
    ctx.part(
      (b) => {
        for (const s of [-1, 1]) {
          // two of them, head to head, in belts and not much else
          const skin = s > 0 ? '#d09a6c' : '#e2b184';
          b.bar([0.07, 0, s * 0.24], [0.05, 0.19, s * 0.2], 0.07, skin, MAT.bare);
          b.bar([-0.07, 0, s * 0.3], [-0.05, 0.19, s * 0.2], 0.07, skin, MAT.bare);
          b.bar([0, 0.18, s * 0.21], [0, 0.34, s * 0.09], 0.15, skin, MAT.bare);
          b.box(0, 0.15, s * 0.21, 0.17, 0.07, 0.15, s > 0 ? RED : '#3f7fb0', MAT.bare);
          b.ball(0, 0.4, s * 0.06, 0.075, skin, MAT.bare, 0, 8);
          b.ball(0, 0.425, s * 0.075, 0.072, '#2b211d', MAT.bare, 0, 7, 0.8);
          for (const e of [-1, 1]) b.bar([e * 0.08, 0.33, s * 0.1], [e * 0.12, 0.27, -s * 0.12], 0.045, skin, MAT.bare);
        }
      },
      (t) => trs(Math.sin(t * 0.7) * 0.12, 0.07, Math.cos(t * 0.9) * 0.1, t * 0.5, 0, Math.sin(t * 5) * 0.05, 1.1),
    );
    ring(
      7,
      0.82,
      (x, z, a, i) => i !== 1 && someone(m, r, x, z, Math.atan2(-x, -z), { s: i % 3 ? 0.9 : 0.68, arms: i % 2 }),
      0.3,
    );
    m.at(-0.1, 0.16, -0.86, () => m.cyl(0, -0.13, 0, 0.17, 0.17, 0.26, 12, '#c8281e', MAT.bare), { rx: Math.PI / 2 });
    flag(m, 0.72, -0.66);
    flag(m, -0.9, -0.66, 1.15);
    ctx.top = 1.3;
  }),
  vchess: turned((m, ctx) => {
    yard(m, ctx, '#cdb58c', 0.03);
    const { r } = ctx,
      W = 0.19;
    m.box(0, 0.02, 0, W * 8 + 0.1, 0.012, W * 7.4, '#efe2c0', MAT.bare);
    for (let i = 0; i < 9; i++) m.box((i - 4) * W, 0.03, 0, 0.014, 0.01, W * 7, '#8f1f1c', MAT.bare);
    for (let i = 0; i < 8; i++) m.box(0, 0.03, (i - 3.5) * W, W * 8, 0.01, 0.014, '#8f1f1c', MAT.bare);
    // the pieces, each with its name on a pole
    for (const [x, z, red, k] of [
      [-3, -2.5, 1, 0],
      [0, -3.5, 1, 1],
      [2, -1.5, 1, 2],
      [-2, -0.5, 1, 3],
      [3, 2.5, 0, 4],
      [0, 3.5, 0, 5],
      [-1, 1.5, 0, 6],
      [1, 0.5, 0, 7],
    ] as const)
      ctx.part(
        (b) => {
          const col = red ? '#d3261c' : '#2c5f4e';
          b.lathe(
            [
              [0.1, 0],
              [0.085, 0.16],
              [0.045, 0.3],
            ],
            8,
            col,
            MAT.bare,
          );
          b.ball(0, 0.36, 0, 0.07, '#e2b184', MAT.bare, 0, 8);
          b.cyl(0, 0.39, 0, 0.078, 0.06, 0.05, 8, red ? '#ffd257' : DARK, MAT.bare);
          b.bar([0.1, 0.08, 0.03], [0.1, 0.56, 0.03], 0.016, WOOD, MAT.bare);
          b.at(0.1, 0.62, 0.03, () => b.cyl(0, -0.01, 0, 0.085, 0.085, 0.02, 12, '#f6e7c4', MAT.bare), {
            rx: Math.PI / 2,
          });
          b.box(0.1, 0.59, 0.045, 0.06, 0.06, 0.01, col, MAT.bare);
        },
        (t) => {
          // one of them moves now and then
          const on = Math.floor(t / 5) % 8 === k ? Math.sin(((t % 5) / 5) * Math.PI) : 0;
          return trs(x * W, 0.03 + on * 0.04, (z + on * (red ? 1 : -1)) * W, red ? 0 : Math.PI, 0, 0, 0.92);
        },
      );
    for (const s of [-1, 1]) {
      flag(m, s * 0.9, -s * 0.72, 1.2);
      someone(m, r, s * 0.88, s * 0.5, -s * 1.57, { s: 0.85 });
    }
    ctx.top = 1.2;
  }),

  // ---------- behind the red doors, and at the market ----------
  vscholar: turned((m, ctx) => {
    yard(m, ctx, '#c9a66c', 0.1);
    const { r, q } = ctx;
    // an old wall with what he has written hung on it
    m.box(0, 0, -0.62, 1.5, 0.82, 0.1, '#e6cf9c', MAT.bare);
    m.at(0, 0, -0.62, () => roof(m, 1.7, 0.34, 0.8, 0.14, { curl: 0.06, n: 10 }));
    for (let i = 0; i < 6; i++) {
      const x = -0.58 + i * 0.232;
      m.box(x, 0.16, -0.56, 0.16, 0.56, 0.015, i % 2 ? '#e0261b' : '#ffce4a', MAT.bare);
      for (let k = 0; k < 3; k++)
        m.box(x + (k % 2) * 0.02, 0.25 + k * 0.155, -0.55, 0.085, 0.085, 0.012, '#231b18', MAT.bare);
    }
    m.box(0, 0.02, 0.02, 1, 0.02, 0.8, '#b98f4c', MAT.bare);
    m.box(0, 0.04, 0.18, 0.66, 0.16, 0.3, '#7a4a2a', MAT.bare);
    m.box(0, 0.2, 0.18, 0.2, 0.008, 0.34, '#e0261b', MAT.bare);
    m.cyl(0.25, 0.2, 0.16, 0.035, 0.04, 0.05, 8, DARK, MAT.bare);
    ctx.part(
      (b) => {
        b.lathe(
          [
            [0.17, 0],
            [0.13, 0.16],
            [0.05, 0.32],
          ],
          9,
          '#2f3d5c',
          MAT.bare,
        );
        b.ball(0, 0.38, 0, 0.08, '#e2b184', MAT.bare, 0, 9);
        b.cyl(0, 0.42, -0.005, 0.088, 0.08, 0.055, 12, DARK, MAT.bare);
        b.cyl(0, 0.26, 0.07, 0.012, 0.035, 0.09, 6, '#f6f2ea', MAT.bare);
        b.bar([0.1, 0.24, 0.02], [0.08, 0.17, 0.2], 0.05, '#2f3d5c', MAT.bare);
        b.bar([0.08, 0.2, 0.2], [0.07, 0.08, 0.22], 0.016, CANE, MAT.bare);
      },
      (t) => trs(Math.sin(t * 1.7) * 0.012, 0.06, -0.1, Math.sin(t * 0.9) * 0.1, 0.1 + Math.sin(t * 2.1) * 0.05),
    );
    someone(m, r, -0.22, 0.66, Math.PI);
    someone(m, r, 0.1, 0.72, Math.PI, { s: 0.64 });
    tree(m, q, 0.72, 0.16, 0.9, { leaf: PINK, dots: '#fff2f4' });
    pot(m, r, -0.72, 0.3, '#f6a82a', 1.1);
    ctx.top = 1.2;
  }),
  vprints: turned((m, ctx) => {
    yard(m, ctx);
    const { r } = ctx;
    house(m, ctx, { z: -0.44, w: 1.24, col: '#4f6f78', wall: '#cfe0c8' });
    // sheets on two lines across the yard, with a pig, a rooster, a carp
    [0.28, 0.66].forEach((z, row) => {
      for (const s of [-1, 1]) m.bar([s * 0.78, 0, z], [s * 0.78, 0.74, z], 0.035, CANE, MAT.bare);
      m.bar([-0.78, 0.72, z], [0.78, 0.72, z], 0.012, TRIM, MAT.bare);
      for (let i = 0; i < 4; i++) {
        if (row && i === 2) continue; // a way through
        const x = -0.56 + i * 0.37,
          k = (i + row * 2) % 3;
        m.box(x, 0.36, z, 0.28, 0.35, 0.01, ['#f5dfa4', '#f7c9a0', '#f4ead0'][k], MAT.bare);
        for (const e of [-1, 1]) {
          const f = z + e * 0.012;
          if (!k) {
            for (const d of [-0.05, 0.05]) m.box(x + d, 0.42, f, 0.025, 0.06, 0.006, '#c23a2e', MAT.bare);
            m.box(x, 0.47, f, 0.17, 0.1, 0.006, '#d8452f', MAT.bare);
            m.box(x + 0.09, 0.5, f, 0.05, 0.05, 0.008, '#2c5f4e', MAT.bare);
          } else if (k === 1) {
            m.box(x, 0.46, f, 0.1, 0.1, 0.006, '#c23a2e', MAT.bare);
            m.box(x + 0.05, 0.55, f, 0.05, 0.07, 0.006, '#e9a22e', MAT.bare);
            m.box(x - 0.07, 0.5, f, 0.06, 0.13, 0.006, '#2c5f4e', MAT.bare);
          } else {
            m.box(x, 0.48, f, 0.16, 0.08, 0.006, '#e9762e', MAT.bare);
            m.box(x - 0.1, 0.49, f, 0.05, 0.12, 0.006, '#3f7fb0', MAT.bare);
          }
        }
      }
    });
    someone(m, r, 0.2, 0.84, 2.6);
    ctx.top = 1.35;
  }),
  vsilk: turned((m, ctx) => {
    yard(m, ctx, '#b7a468', 0.06);
    const { r, q } = ctx,
      dyes = ['#d3261c', '#f2a81e', '#e86f9a', '#2f8f83', '#6a62b0'];
    for (const z of [-0.66, 0.66])
      for (let i = 0; i < 3; i++) m.bar([-0.74 + i * 0.74, 0, z], [-0.74 + i * 0.74, 1.25, z], 0.045, CANE, MAT.bare);
    for (const z of [-0.66, 0.66]) m.bar([-0.78, 1.22, z], [0.78, 1.22, z], 0.035, BAMBOO, MAT.bare);
    dyes.forEach((col, i) =>
      ctx.part(
        (b) => {
          // one long piece, over both poles and down in between
          const N = 12,
            at = (k: number): V3 => {
              const u = k / N;
              return [0, 1.25 - Math.sin(u * Math.PI) * (0.5 + (i % 3) * 0.14), -0.66 + u * 1.32];
            };
          for (let k = 0; k < N; k++) {
            const [a, c] = [at(k), at(k + 1)];
            b.quad(
              [-0.12, a[1], a[2]],
              [0.12, a[1], a[2]],
              [0.12, c[1], c[2]],
              [-0.12, c[1], c[2]],
              k % 2 ? col : mix(col, '#ffffff', 0.12),
              MAT.bare,
            );
          }
          for (const e of [-1, 1])
            b.quad(
              [-0.12, 1.25, e * 0.67],
              [0.12, 1.25, e * 0.67],
              [0.12, 0.55, e * 0.72],
              [-0.12, 0.55, e * 0.72],
              col,
              MAT.bare,
            );
        },
        (t) => trs(-0.58 + i * 0.29 + Math.sin(t * 1.1 + i) * 0.015, 0, 0, 0, 0, Math.sin(t * 1.3 + i * 0.8) * 0.045),
      ),
    );
    m.cyl(-0.2, 0, 0, 0.16, 0.18, 0.2, 12, '#7a5234', MAT.bare);
    m.cyl(-0.2, 0.17, 0, 0.15, 0.15, 0.02, 12, '#c8281e', MAT.ice);
    someone(m, r, 0.12, 0, -1.57, { hat: true, arms: 1 });
    tree(m, q, -0.86, 0.1, 0.55, { leaf: '#6fa03e' });
    ctx.top = 1.3;
  }),
  vflowermarket: turned((m, ctx) => {
    yard(m, ctx, '#cfae7a', 0.04);
    const { r, q } = ctx;
    for (let i = 0; i < 4; i++) {
      const x = -0.66 + i * 0.44;
      m.cyl(x, 0, -0.64, 0.1, 0.13, 0.17, 8, '#8a5234', MAT.bare);
      tree(m, q, x, -0.64, 0.68 + (i % 2) * 0.12, {
        y: 0.1,
        leaf: i % 2 ? '#ffd44a' : PINK,
        dots: '#fff4e0',
      });
    }
    // rows in bloom, with a lane between them
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 6; i++) {
        if (i === 3) continue;
        pot(
          m,
          q,
          -0.72 + i * 0.28,
          -0.14 + k * 0.27,
          k === 1 ? '#f6a82a' : ['#ffd02e', '#e86f9a', '#ff7a3c', '#ffffff'][(i + k) % 4],
          0.95,
        );
      }
    // and one going home on the back of a bicycle
    m.at(0.14, 0, 0.3, () => {
      for (const z of [-0.2, 0.2])
        m.at(0, 0.13, z, () => m.cyl(0, -0.012, 0, 0.13, 0.13, 0.024, 14, '#3a3634', MAT.bare), { rz: Math.PI / 2 });
      m.bar([0, 0.14, -0.2], [0, 0.34, 0.14], 0.022, '#3f7fb0', MAT.bare);
      m.bar([0, 0.14, 0.2], [0, 0.42, 0.14], 0.022, '#3f7fb0', MAT.bare);
      tree(m, q, 0, -0.2, 0.42, { y: 0.24, leaf: PINK, dots: '#fff2f4' });
    });
    someone(m, r, 0.3, 0.42, -1.2, { hat: true });
    someone(m, r, 0.12, 0.78, 3.0, { s: 0.66 });
    string(m, [-0.86, 1.15, 0.1], [0.86, 1.15, 0.1], 6);
    for (const s of [-1, 1]) m.bar([s * 0.86, 0, 0.1], [s * 0.86, 1.15, 0.1], 0.035, CANE, MAT.bare);
    ctx.light(0, 0, '#ffa860', 2.2, 1.1);
    ctx.top = 1.2;
  }),
  vnightmarket: turned((m, ctx) => {
    yard(m, ctx, '#a98a62', 0.04);
    const { r } = ctx;
    (['cakes', 'fruit', 'red'] as const).forEach((g, i) =>
      stall(m, r, -0.58 + i * 0.58, -0.6, 0, ['#6a62b0', '#2f8f83', '#d7372a'][i], g),
    );
    // little tables, and something on the grill
    for (const [x, z] of [
      [-0.5, 0.3],
      [0.5, 0.42],
    ]) {
      m.cyl(x, 0, z, 0.03, 0.03, 0.17, 6, WOOD, MAT.bare);
      m.cyl(x, 0.17, z, 0.18, 0.18, 0.025, 12, '#3f7fb0', MAT.bare);
      m.cyl(x, 0.2, z, 0.04, 0.06, 0.04, 8, TRIM, MAT.bare);
      ring(3, 0.3, (a, b) => someone(m, r, x + a, z + b, Math.atan2(-a, -b), { s: 0.72 }), x);
    }
    m.box(0, 0.16, 0.06, 0.34, 0.07, 0.16, '#3a3634', MAT.bare);
    for (let i = 0; i < 5; i++) {
      m.bar(
        [-0.13 + i * 0.065, 0.25, -0.04],
        [-0.13 + i * 0.065, 0.25, 0.18],
        0.02,
        i % 2 ? '#a8522a' : '#c97a3a',
        MAT.bare,
      );
      m.gem(-0.13 + i * 0.065, 0.2, 0.06, 0.03, '#ff7a2c', MAT.bulb);
    }
    for (const s of [-1, 1])
      for (const z of [-0.3, 0.74]) m.bar([s * 0.86, 0, z], [s * 0.86, 1.3, z], 0.035, '#8f1f1c', MAT.bare);
    string(m, [-0.86, 1.3, -0.3], [0.86, 1.3, -0.3], 6, 0.1, 0.8);
    string(m, [-0.86, 1.3, 0.74], [0.86, 1.3, 0.74], 6, 0.1, 0.8);
    string(m, [-0.86, 1.3, -0.3], [0.86, 1.3, 0.74], 7, 0.14, 0.7);
    ctx.smoke(0, 0.3, 0.06, 'steam');
    ctx.light(0, 0.2, '#ff9040', 3, 1.9);
    ctx.top = 1.35;
  }),

  // ---------- crafts ----------
  vricepaper: turned((m, ctx) => {
    yard(m, ctx, '#c7b27a', 0.04);
    const { r } = ctx;
    for (const [x, z] of [
      [-0.46, -0.34],
      [0.46, -0.34],
      [-0.46, 0.44],
      [0.46, 0.44],
    ])
      m.at(
        x,
        0.3,
        z,
        () => {
          // a mat of split bamboo on trestles, tipped to the sun
          m.box(0, 0, 0, 0.84, 0.018, 0.56, '#c9a24a', MAT.bare);
          for (let i = 0; i < 7; i++) m.box(-0.36 + i * 0.12, 0.016, 0, 0.012, 0.006, 0.56, '#9a7a34', MAT.bare);
          for (let i = 0; i < 4; i++)
            for (let k = 0; k < 2; k++)
              m.cyl(-0.3 + i * 0.2, 0.022, -0.13 + k * 0.26, 0.092, 0.092, 0.006, 14, '#fffaf0', MAT.bare);
          for (const s of [-1, 1]) {
            m.bar([s * 0.38, 0, -0.24], [s * 0.38, -0.46, -0.2], 0.025, CANE, MAT.bare);
            m.bar([s * 0.38, 0, 0.24], [s * 0.38, -0.22, 0.26], 0.025, CANE, MAT.bare);
          }
        },
        { rx: 0.42 },
      );
    m.cyl(0, 0, 0.05, 0.13, 0.11, 0.2, 10, '#8a5234', MAT.bare);
    m.cyl(0, 0.2, 0.05, 0.12, 0.12, 0.02, 10, '#fff6e6', MAT.bare);
    ctx.smoke(0, 0.3, 0.05, 'steam');
    someone(m, r, 0, 0.32, Math.PI, { hat: true, arms: 1 });
    ctx.top = 0.65;
  }),
  vincense: turned((m, ctx) => {
    yard(m, ctx, '#c9a66c', 0.03);
    const { r } = ctx,
      bundle = (x: number, z: number, s: number) =>
        // stood on end and opened out, like a flower
        m.at(
          x,
          0,
          z,
          () => {
            ring(13, 1, (a, b, _, i) => {
              m.bar(
                [a * 0.035, 0, b * 0.035],
                [a * 0.2, 0.34, b * 0.2],
                0.022,
                i % 2 ? '#e0261b' : '#c81c2c',
                MAT.bare,
              );
              m.tri(
                [a * 0.05, 0.12, b * 0.05],
                [a * 0.2, 0.34, b * 0.2],
                [b * -0.12 + a * 0.15, 0.34, a * 0.12 + b * 0.15],
                '#ee3a48',
                MAT.bare,
              );
            });
            m.cyl(0, 0.1, 0, 0.03, 0.15, 0.22, 11, '#f0485a', MAT.bare);
            m.cyl(0, 0.05, 0, 0.055, 0.06, 0.03, 9, '#ffd257', MAT.bare);
          },
          { s },
        );
    const spots: [number, number][] = [];
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 5; k++) {
        const x = -0.7 + i * 0.35 + (k % 2) * 0.1,
          z = -0.7 + k * 0.35;
        if (Math.hypot(x - 0.1, z - 0.1) > 0.3) spots.push([x, z]);
      }
    spots.forEach(([x, z]) => bundle(x, z, 0.85 + r() * 0.15));
    someone(m, r, 0.06, 0.08, 0.4, { hat: true, arms: 1, s: 1 });
    ctx.top = 0.5;
  }),
  vkiln: turned((m, ctx) => {
    yard(m, ctx, '#a9835a', 0.05);
    const { r } = ctx;
    m.at(-0.22, 0, -0.32, () => {
      m.lathe(
        [
          [0.56, 0],
          [0.58, 0.3],
          [0.47, 0.66],
          [0.26, 0.9],
          [0.17, 0.98],
          [0.16, 1.42],
          [0.19, 1.46],
        ],
        14,
        ['#b0603c', '#9c5233', '#bb6c46'],
        MAT.bare,
      );
      m.box(0, 0, 0.5, 0.36, 0.4, 0.14, '#7a3f28', MAT.bare);
      m.box(0, 0.03, 0.56, 0.24, 0.29, 0.04, '#ff8a2c', MAT.fire, 0.3);
      for (let i = 0; i < 4; i++)
        m.bar([-0.5 + i * 0.07, 0.04, 0.6], [-0.44 + i * 0.07, 0.04, 0.9], 0.055, WOOD, MAT.bare);
    });
    // what came out of it, on planks
    for (let k = 0; k < 3; k++) {
      m.box(0.56, 0.1 + k * 0.19, -0.5 + k * 0.16, 0.66, 0.025, 0.15, '#a9784a', MAT.bare);
      for (const s of [-1, 1]) m.box(0.56 + s * 0.3, 0, -0.5 + k * 0.16, 0.03, 0.1 + k * 0.19, 0.12, WOOD, MAT.bare);
      for (let i = 0; i < 5; i++)
        m.at(0.32 + i * 0.12, 0.125 + k * 0.19, -0.5 + k * 0.16, () => {
          m.lathe(
            i % 2
              ? [
                  [0.025, 0],
                  [0.05, 0.05],
                  [0.02, 0.1],
                  [0.03, 0.13],
                ]
              : [
                  [0.025, 0],
                  [0.055, 0.06],
                ],
            8,
            ['#f4f1e6', '#3f6fa8', '#f4f1e6'],
            MAT.bare,
          );
        });
    }
    // and whoever is at the wheel
    m.cyl(0.28, 0, 0.5, 0.15, 0.17, 0.12, 12, '#8f887a', MAT.bare);
    ctx.part(
      (b) =>
        b.lathe(
          [
            [0.07, 0],
            [0.095, 0.07],
            [0.05, 0.14],
            [0.065, 0.18],
          ],
          9,
          ['#a8765a', '#996a50'],
          MAT.bare,
        ),
      (t) => trs(0.28, 0.12, 0.5, t * 5),
    );
    someone(m, r, 0.56, 0.54, -1.57, { arms: 0.6 });
    jar(m, -0.66, 0.66, 1.3);
    jar(m, -0.4, 0.74, 0.9);
    ctx.smoke(-0.22, 1.5, -0.32, 'smoke');
    ctx.light(-0.2, 0.35, '#ff8a3c', 2, 1.2, true);
    ctx.top = 1.5;
  }),

  // ---------- games ----------
  vbaichoi: turned((m, ctx) => {
    yard(m, ctx, '#c9a66c', 0.03);
    const { r } = ctx;
    ring(
      5,
      0.66,
      (x, z, _, i) =>
        m.at(
          x,
          0,
          z,
          () => {
            // a hut on legs, just big enough for one family and its cards
            posts(m, 0.17, 0.15, 0.74, 0.03, CANE);
            m.box(0, 0.34, 0, 0.42, 0.03, 0.38, '#a9784a', MAT.bare);
            m.box(0, 0.37, -0.16, 0.38, 0.2, 0.02, '#d9bd7a', MAT.bare);
            hut(m, 0.58, 0.54, 0.73, 0.26, 0.3);
            someone(m, r, 0, 0, 0, { y: 0.37, s: 0.66 });
            m.box(0.13, 0.5, 0.18, 0.05, 0.13, 0.01, i % 2 ? '#e0261b' : '#ffd257', MAT.bare);
            for (let k = 0; k < 3; k++)
              m.bar(
                [-0.08, 0.3 - k * 0.1, 0.2 + k * 0.03],
                [0.08, 0.3 - k * 0.1, 0.2 + k * 0.03],
                0.018,
                CANE,
                MAT.bare,
              );
          },
          { ry: Math.atan2(-x, -z) },
        ),
      Math.PI * 1.1,
    );
    ctx.part(
      (b) => villager(b, rng(41), { hat: false, arms: 1 }),
      (t) => trs(0, 0.02 + Math.abs(Math.sin(t * 3)) * 0.03, 0.06, t * 0.6),
    );
    m.cyl(0.18, 0, 0, 0.06, 0.07, 0.2, 9, CANE, MAT.bare);
    for (let i = 0; i < 5; i++)
      m.bar([0.18, 0.15, 0], [0.13 + i * 0.025, 0.36, (i % 2) * 0.05], 0.016, i % 2 ? RED : '#ffd257', MAT.bare);
    flag(m, -0.16, -0.14, 1.5);
    for (const s of [-1, 1]) lamp(m, s * 0.5, 0.66, 0.6, 0.75);
    ctx.light(0, 0, '#ff9a50', 2.2, 1.1);
    ctx.top = 1.4;
  }),
  vlion: turned((m, ctx) => {
    yard(m, ctx, '#c98f62', 0.05);
    const { r } = ctx,
      tops: V3[] = [
        [-0.56, 0.5, 0.1],
        [-0.2, 0.72, -0.12],
        [0.18, 0.95, 0.08],
        [0.54, 0.7, -0.1],
      ];
    for (const [x, h, z] of tops)
      for (const e of [-0.13, 0.13]) {
        m.cyl(x, 0, z + e, 0.045, 0.035, h, 8, '#c8281e', MAT.bare);
        m.cyl(x, h, z + e, 0.1, 0.1, 0.03, 12, '#ffd257', MAT.metal);
        m.bar([x, 0.04, z + e], [x + 0.14, 0, z + e * 2], 0.025, '#8f1f1c', MAT.bare);
      }
    // from pole to pole and back: first the head, then whoever has the tail
    const where = (t: number): V3 => {
      const u = 3 * (0.5 - 0.5 * Math.cos(t * 0.55)),
        i = Math.min(2, Math.floor(u)),
        f = u - i,
        g = f * f * (3 - 2 * f);
      return tops[i].map((v, k) => v + (tops[i + 1][k] - v) * g + (k === 1 ? Math.sin(f * Math.PI) * 0.22 : 0)) as V3;
    };
    ctx.part(
      (b) => lionHead(b),
      (t) => {
        const p = where(t);
        return trs(
          p[0] + 0.05,
          p[1] + 0.17 + Math.sin(t * 7) * 0.02,
          p[2] + 0.06,
          Math.PI / 2 + Math.sin(t * 2) * 0.35,
          Math.sin(t * 5) * 0.14,
        );
      },
    );
    ctx.part(
      (b) => lionBack(b),
      (t) => {
        const p = where(t - 0.12);
        return trs(p[0], p[1] - 0.08, p[2] + 0.06, Math.PI / 2, 0, 0, 0.9);
      },
    );
    someone(m, r, -0.62, 0.72, 2.8, { arms: 1 });
    someone(m, r, -0.3, 0.78, Math.PI, { s: 0.66 });
    someone(m, r, 0.62, 0.66, -2.8, { arms: 1 });
    m.cyl(0.24, 0, 0.72, 0.15, 0.15, 0.26, 12, '#c8281e', MAT.bare);
    m.cyl(0.24, 0.26, 0.72, 0.15, 0.15, 0.015, 12, '#f0dcb0', MAT.bare);
    flag(m, -0.9, -0.6);
    ctx.light(0, 0.3, '#ffa050', 2, 1);
    ctx.top = 1.45;
  }),
  vdragon: (m, ctx) => {
    yard(m, ctx, '#c9a66c', 0.03);
    const N = 15,
      path = (a: number): V3 => {
        const k = 0.6 + Math.sin(a * 2) * 0.1;
        return [Math.cos(a) * k, 0.86 + Math.sin(a * 3) * 0.13, Math.sin(a) * k];
      };
    for (let i = 0; i < N; i++) {
      const at = (t: number) => t * 0.75 - i * 0.3;
      ctx.part(
        (b) => {
          if (i) {
            const s = 1 - (i / N) * 0.45;
            b.ball(0, 0, 0, 0.13 * s, i % 2 ? '#ffb41e' : '#e8331f', MAT.bare, 0, 9);
            b.tri([0, 0.1 * s, 0.09], [0, 0.1 * s, -0.09], [0, 0.24 * s, -0.03], '#2f9a58', MAT.bare);
            b.gem(0, -0.12 * s, 0, 0.03, '#ffd257', MAT.bulb);
          } else {
            b.ball(0, 0.03, 0, 0.17, '#ffb41e', MAT.bare, 0, 10, 0.9);
            b.box(0, -0.06, 0.16, 0.19, 0.07, 0.16, '#e8331f', MAT.bare);
            b.box(0, -0.12, 0.14, 0.16, 0.03, 0.14, '#ffffff', MAT.bare);
            for (const s of [-1, 1]) {
              b.ball(s * 0.08, 0.12, 0.11, 0.045, '#ffffff', MAT.bare, 0, 7);
              b.gem(s * 0.085, 0.125, 0.155, 0.02, DARK, MAT.bare);
              b.bar([s * 0.07, 0.15, 0], [s * 0.16, 0.34, -0.12], 0.03, GOLD, MAT.metal);
              b.bar([s * 0.08, -0.03, 0.24], [s * 0.2, 0.04, 0.34], 0.012, '#2f9a58', MAT.bare);
            }
            for (let k = 0; k < 6; k++)
              b.bar([0, 0.05, -0.08], [Math.cos(k) * 0.2, 0.08 + (k % 3) * 0.06, -0.24], 0.03, '#2f9a58', MAT.bare);
          }
        },
        (t) => {
          const [p, q] = [path(at(t)), path(at(t) + 0.05)];
          return trs(
            ...p,
            Math.atan2(q[0] - p[0], q[2] - p[2]),
            -Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])),
          );
        },
      );
      if (i % 2) continue;
      // somebody under every second piece, with a pole
      ctx.part(
        (b) => {
          villager(b, rng(i * 5 + 2), { hat: false, arms: 1 });
          b.bar([0, 0.3, 0.07], [0, 0.72, 0.02], 0.022, '#8f1f1c', MAT.bare);
        },
        (t) => {
          const [p, q] = [path(at(t)), path(at(t) + 0.05)];
          return trs(
            p[0],
            Math.abs(Math.sin(t * 6 + i)) * 0.04 + (p[1] - 0.86) * 0.3 + 0.03,
            p[2],
            Math.atan2(q[0] - p[0], q[2] - p[2]),
            0,
            0,
            0.95,
          );
        },
      );
    }
    ctx.part(
      (b) => {
        b.ball(0, 0, 0, 0.1, '#ffe07a', MAT.bulb, 0, 9);
        ring(6, 0.16, (x, y) => b.tri([x * 0.5, y * 0.5, 0], [x, y, 0], [y * 0.5, -x * 0.5, 0], '#ff7a2c', MAT.bulb));
      },
      (t) => {
        const p = path(t * 0.75 + 0.5);
        return trs(p[0] * 0.95, p[1] + 0.12, p[2] * 0.95, t * 2);
      },
    );
    ctx.light(0, 0, '#ffb04a', 2.6, 1.5);
    ctx.top = 1.2;
  },

  // ---------- fields and water ----------
  vplough: (m, ctx) => {
    field(m, ctx, { rice: false });
    // the furrows, and the buffalo going along them
    const P = inset(ctx.poly, 0.26);
    for (let i = 0; i < 7; i++)
      for (let k = 0; k < 11; k++) {
        // across the plot, whatever its shape
        const p = mid(mid(P[0], P[1], i / 6), mid(P[3], P[2], i / 6), k / 10);
        m.ball(p[0], 0.045, p[1], 0.08, (i + k) % 2 ? '#7a5636' : '#8a6340', MAT.bare, 0, 6, 0.6);
      }
    const along = (t: number) => {
      const u = (t * 0.07) % 2,
        back = u >= 1;
      return { z: (back ? 1 - (u - 1) * 2 : u * 2 - 1) * 0.24, back };
    };
    ctx.part(
      (b) => {
        b.at(0, 0, 0.22, () => buffalo(b), { s: 0.95 });
        b.bar([0, 0.34, 0.12], [0, 0.12, -0.5], 0.035, WOOD, MAT.bare);
        b.bar([0, 0.02, -0.44], [0, 0.42, -0.58], 0.035, WOOD, MAT.bare);
        b.tri([-0.06, 0.1, -0.42], [0.06, 0.1, -0.42], [0, -0.03, -0.3], '#8f959d', MAT.metal);
        b.at(0, 0, -0.74, () => villager(b, rng(12), { hat: true, arms: 0.6 }), { s: 0.95 });
      },
      (t) => {
        const p = along(t);
        return trs(
          p.back ? 0.16 : -0.16,
          0.06 + Math.abs(Math.sin(t * 2)) * 0.012,
          p.z + (p.back ? -0.1 : 0.1),
          p.back ? Math.PI : 0,
          0,
          0,
          0.74,
        );
      },
    );
    flag(m, -0.84, -0.7, 1.25);
    flag(m, 0.6, 0.78, 1.15);
    ctx.top = 0.9;
  },
  vonepillar: turned((m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    const { q } = ctx;
    m.cyl(0, 0, -0.1, 0.16, 0.14, 0.62, 12, '#b3aea4', MAT.bare);
    // wooden arms that open like a flower, and the shrine on top
    ring(8, 1, (x, z) => m.bar([x * 0.1, 0.36, -0.1 + z * 0.1], [x * 0.4, 0.62, -0.1 + z * 0.4], 0.05, WOOD, MAT.bare));
    m.at(0, 0.62, -0.1, () => {
      m.box(0, 0, 0, 0.92, 0.05, 0.92, '#a9784a', MAT.bare);
      m.box(0, 0.05, 0, 0.56, 0.42, 0.56, '#c9402c', MAT.bare);
      m.box(0, 0.07, 0.28, 0.24, 0.34, 0.02, '#ffc46b', MAT.window, 0.1);
      posts(m, 0.38, 0.38, 0.44, 0.04, '#8f1f1c', 0.05);
      for (const y of [0.14, 0.22])
        for (const s of [-1, 1]) {
          m.bar([s * 0.43, y, -0.43], [s * 0.43, y, 0.43], 0.02, '#8f1f1c', MAT.bare);
          m.bar([-0.43, y, -0.43], [0.43, y, -0.43], 0.02, '#8f1f1c', MAT.bare);
        }
      for (const a of [0, Math.PI / 2])
        m.at(0, 0, 0, () => roof(m, 1.24, 1.24, 0.5, 0.4, { curl: 0.24, hip: 0.62, n: 10 }), { ry: a });
      m.ball(0, 0.96, 0, 0.055, GOLD, MAT.metal, 0, 8);
    });
    for (let i = 0; i < 9; i++)
      m.box(0, 0, 0.84 - i * 0.055, 0.26, 0.08 + i * 0.066, 0.056, i % 2 ? '#aaa59a' : '#99948a', MAT.bare);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        d = 0.5 + q() * 0.26,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (Math.abs(x) < 0.24 && z > 0) continue;
      m.cyl(x, 0.06, z, 0.11 + q() * 0.05, 0.13, 0.014, 9, i % 3 ? '#5a9a4a' : '#79b45a', MAT.bare);
      if (i % 2) continue;
      ring(6, 1, (u, v) =>
        m.tri([x, 0.1, z], [x + u * 0.09, 0.2, z + v * 0.09], [x + v * 0.06, 0.13, z - u * 0.06], '#ff9ab8', MAT.bare),
      );
    }
    for (const s of [-1, 1]) lamp(m, s * 0.42, 0.9, 0.34, 0.7);
    ctx.light(0, 0.3, '#ffb060', 2.1, 1.1);
    ctx.top = 1.65;
  }),
  vstorks: (m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    const { q } = ctx;
    m.ball(0, -0.05, 0, 0.56, '#6f9a44', MAT.bare, 0, 14, 0.34);
    for (const [x, z, h] of [
      [-0.16, -0.14, 0.72],
      [0.2, 0.0, 0.62],
      [0, 0.22, 0.5],
    ])
      clump(m, q, x, z, 0.08, h, 5);
    // in the tops, on the bank, and one that comes and goes
    for (const [x, y, z, s] of [
      [-0.2, 1.1, -0.1, 0.9],
      [0.26, 0.98, 0.06, 0.85],
      [0.02, 0.84, 0.3, 0.8],
      [-0.36, 0.72, 0.14, 0.8],
      [0.42, 0.06, 0.34, 1],
      [-0.5, 0.05, -0.26, 1.05],
    ])
      m.at(x, y, z, () => stork(m), { ry: q() * TAU, s });
    for (const e of [-1, 1])
      ctx.part(
        (b) => {
          if (e < 0) {
            b.ball(0, 0, 0, 0.055, '#ffffff', MAT.bare, 0, 7, 0.7);
            b.bar([0, 0.01, 0.05], [0, 0.03, 0.24], 0.018, '#ffffff', MAT.bare);
          }
          b.tri([0, 0.01, 0.07], [0, 0.01, -0.07], [e * 0.36, 0.01, -0.05], '#ffffff', MAT.bare);
          b.tri([0, 0.0, -0.07], [0, 0.0, 0.07], [e * 0.36, 0.0, -0.05], '#e6e6e2', MAT.bare);
        },
        (t) => {
          const a = t * 0.5;
          return trs(
            Math.cos(a) * 0.62,
            1.45 + Math.sin(t * 0.7) * 0.12,
            Math.sin(a) * 0.62,
            -a,
            0,
            e * (0.2 + Math.sin(t * 5) * 0.4),
          );
        },
      );
    flowers(m, q, 0.1, 0.1, 7, 0.4, ['#ffffff', '#ffe08a']);
    ctx.top = 1.5;
  },

  // ---------- at the pagoda ----------
  vtower: turned((m, ctx) => {
    yard(m, ctx, '#c6b48c', 0.05);
    m.cyl(0, 0, -0.12, 0.66, 0.62, 0.12, 8, '#aaa08c', MAT.bare);
    let y = 0.12;
    for (let k = 0; k < 7; k++) {
      const w = 0.44 - k * 0.043,
        h = 0.34 - k * 0.018;
      m.cyl(0, y, -0.12, w, w * 0.95, h, 8, k % 2 ? '#d9a06a' : '#e2b080', MAT.bare);
      for (let a = 0; a < 8; a += 2)
        m.at(
          0,
          y,
          -0.12,
          () =>
            m.box(
              0,
              0.06,
              w * 0.91,
              0.1,
              h * 0.55,
              0.03,
              k ? '#ffc46b' : '#7a1a16',
              k ? MAT.window : MAT.bare,
              0.2 + k * 0.05,
            ),
          { ry: (a * Math.PI) / 4 + Math.PI / 8 },
        );
      m.cyl(0, y + h - 0.03, -0.12, w + 0.11, w * 0.9, 0.09, 8, k % 2 ? TILE : '#8f3f2a', MAT.bare);
      y += h + 0.02;
    }
    m.lathe(
      [
        [0.11, 0],
        [0.06, 0.08],
        [0.08, 0.13],
        [0.02, 0.2],
        [0, 0.4],
      ].map(([a, b]) => [a, b + y]),
      8,
      GOLD,
      MAT.metal,
    );
    m.cyl(0, 0, 0.66, 0.12, 0.16, 0.22, 9, '#9c7a34', MAT.metal);
    for (const s of [-1, 1]) {
      lion(m, s * 0.46, 0.7, 0);
      tree(m, ctx.q, s * 0.76, 0.1, 0.5, { leaf: '#f6efe0', dots: '#ffe08a' });
    }
    ctx.smoke(0, 0.4, 0.66, 'smoke');
    ctx.light(0, 0.3, '#ffb060', 2.4, 1.3);
    ctx.top = y + 0.3;
  }),
  vbell: turned((m, ctx) => {
    yard(m, ctx, '#c6b48c', 0.05);
    const { r } = ctx;
    m.box(0, 0, -0.06, 1.3, 0.3, 1.2, '#a59c8a', MAT.bare);
    for (let i = 0; i < 4; i++) m.box(0, 0, 0.78 - i * 0.07, 0.42, 0.075 * (i + 1), 0.07, '#b8b0a0', MAT.bare);
    m.at(0, 0.3, -0.06, () => {
      posts(m, 0.46, 0.42, 1.02, 0.08, '#8f1f1c');
      roof(m, 1.56, 1.4, 1.0, 0.3, { curl: 0.24 });
      m.box(0, 1.26, 0, 0.7, 0.2, 0.6, '#c9402c', MAT.bare);
      roof(m, 1.1, 0.98, 1.44, 0.4, { curl: 0.22 });
      m.bar([-0.46, 0.98, 0], [0.46, 0.98, 0], 0.07, WOOD, MAT.bare);
    });
    ctx.part(
      (b) => {
        b.lathe(
          [
            [0.27, -0.66],
            [0.25, -0.58],
            [0.215, -0.3],
            [0.17, -0.14],
            [0.06, -0.08],
          ],
          16,
          ['#8a7434', '#a58c42', '#7d6a30'],
          MAT.metal,
        );
        b.cyl(0, -0.1, 0, 0.035, 0.03, 0.1, 8, '#7d6a30', MAT.metal);
      },
      (t) => trs(0, 1.3, -0.06, 0, 0, Math.sin(t * 1.5) * 0.035),
    );
    // the log that rings it
    ctx.part(
      (b) => {
        b.bar([0, 0, 0], [0.5, 0, 0], 0.085, '#a9784a', MAT.bare);
        for (const x of [0.12, 0.4]) b.bar([x, 0, 0], [x, 0.44, 0], 0.012, TRIM, MAT.bare);
      },
      (t) => trs(0.3 + Math.max(0, Math.sin(t * 1.5)) * 0.12, 0.84, -0.06),
    );
    someone(m, r, 0.74, 0.12, -1.57, { y: 0.02, arms: 1 });
    for (const s of [-1, 1]) lamp(m, s * 0.5, 1.02, 0.5, 0.95);
    ctx.light(0, 0.3, '#ffae5c', 2.3, 1.2);
    ctx.top = 2.1;
  }),

  // ---------- beside the road ----------
  vpho: (m, ctx) => {
    road(m, ctx);
    const { r } = ctx,
      a = siding(ctx, 0.86);
    m.at(
      a.x,
      0,
      a.z,
      () => {
        m.box(0, -0.05, 0, 1.36, 0.08, 0.8, '#b08a58', MAT.bare);
        posts(m, 0.58, 0.3, 0.78, 0.045, '#3f6f6a');
        m.quad(
          [-0.58, 0.03, -0.31],
          [0.58, 0.03, -0.31],
          [0.58, 0.76, -0.31],
          [-0.58, 0.76, -0.31],
          '#8fc0b4',
          MAT.bare,
        );
        roof(m, 1.5, 1.02, 0.78, 0.3, { curl: 0.06 });
        // the pot has been on since three in the morning
        m.cyl(-0.4, 0.03, 0.04, 0.17, 0.17, 0.12, 12, '#7a3f28', MAT.bare);
        m.cyl(-0.4, 0.15, 0.04, 0.16, 0.18, 0.24, 14, '#a8aeb5', MAT.metal);
        m.cyl(-0.4, 0.37, 0.04, 0.165, 0.165, 0.02, 14, '#c98f4a', MAT.bare);
        m.cyl(0.24, 0.03, 0.04, 0.03, 0.03, 0.19, 6, WOOD, MAT.bare);
        m.box(0.24, 0.21, 0.04, 0.5, 0.025, 0.28, '#d7372a', MAT.bare);
        for (let i = 0; i < 3; i++) {
          m.cyl(0.08 + i * 0.16, 0.235, 0.04 + (i % 2) * 0.05, 0.035, 0.062, 0.04, 9, '#f4f1e6', MAT.bare);
          m.cyl(
            0.08 + i * 0.16,
            0.27,
            0.04 + (i % 2) * 0.05,
            0.05,
            0.05,
            0.008,
            9,
            i % 2 ? '#8fc44a' : '#d9a05a',
            MAT.bare,
          );
        }
        someone(m, r, -0.4, -0.18, 0, { arms: 1 });
        someone(m, r, 0.1, 0.27, Math.PI, { s: 0.72 });
        someone(m, r, 0.38, 0.27, Math.PI, { s: 0.72 });
        // the sign: a bowl
        m.bar([0.62, 0, 0.5], [0.62, 0.98, 0.5], 0.035, '#3f6f6a', MAT.bare);
        m.at(0.62, 0.98, 0.5, () => {
          m.cyl(0, 0, 0, 0.07, 0.14, 0.1, 12, '#ffe2a0', MAT.bulb);
          m.bar([0.02, 0.08, 0], [0.16, 0.24, 0], 0.016, RED, MAT.bare);
        });
      },
      { ry: a.ry, s: a.k },
    );
    ctx.smoke(a.x - Math.cos(a.ry) * 0.4 * a.k, 0.45, a.z + Math.sin(a.ry) * 0.4 * a.k, 'steam');
    ctx.light(a.x, a.z, '#ffae5c', 2, 1.2);
    ctx.top = 1.1 * a.k;
  },
  vbus: (m, ctx) => {
    road(m, ctx);
    const { r, q } = ctx,
      a = siding(ctx, 0.8);
    m.at(
      a.x,
      0,
      a.z,
      () => {
        m.box(0, -0.05, 0.02, 1.5, 0.08, 0.7, '#b08a58', MAT.bare);
        m.at(0, 0.03, -0.02, () => {
          for (const x of [-0.42, 0.42])
            for (const z of [-0.2, 0.2])
              m.at(
                x,
                0.1,
                z,
                () => {
                  m.cyl(0, -0.035, 0, 0.105, 0.105, 0.07, 12, '#2f2b2c', MAT.bare);
                  m.cyl(0, -0.042, 0, 0.05, 0.05, 0.084, 8, '#c9c4b8', MAT.metal);
                },
                { rx: Math.PI / 2 },
              );
          m.box(0, 0.11, 0, 1.24, 0.24, 0.44, '#2f8f83', MAT.bare);
          m.box(0, 0.35, 0, 1.2, 0.2, 0.41, '#fff0d0', MAT.bare);
          m.box(0, 0.55, 0, 1.22, 0.04, 0.44, '#2f8f83', MAT.bare);
          for (const z of [-0.21, 0.21]) {
            for (let i = 0; i < 5; i++)
              m.box(-0.44 + i * 0.22, 0.385, z, 0.16, 0.13, 0.012, '#ffcf80', MAT.window, 0.1 + i * 0.06);
            m.box(0, 0.24, z * 1.06, 1.25, 0.035, 0.01, '#ffd257', MAT.bare);
          }
          m.box(0.61, 0.385, 0, 0.012, 0.14, 0.34, '#9ac0c4', MAT.bare);
          for (const z of [-0.14, 0.14]) m.ball(0.63, 0.2, z, 0.04, '#ffe6a0', MAT.bulb, 0, 7);
          // on the roof: the peach tree, the bags, the hen
          for (const z of [-0.19, 0.19]) m.bar([-0.56, 0.64, z], [0.5, 0.64, z], 0.018, '#8f959d', MAT.metal);
          m.at(-0.1, 0.72, 0, () => tree(m, q, 0, 0, 0.5, { leaf: PINK, dots: '#fff2f4' }), { rz: 1.15 });
          m.box(0.24, 0.59, 0.04, 0.24, 0.15, 0.22, '#a8452f', MAT.bare);
          m.box(0.24, 0.74, 0.02, 0.18, 0.1, 0.16, '#3f6f9a', MAT.bare);
          m.cyl(0.44, 0.59, -0.02, 0.1, 0.07, 0.12, 9, '#c9a05a', MAT.bare);
          m.at(0.44, 0.68, 0, () => chicken(m, r), { s: 0.8, ry: 1 });
        });
        someone(m, r, 0.3, 0.38, Math.PI, { arms: 1, s: 0.85 });
        someone(m, r, 0.02, 0.38, 2.6, { s: 0.62 });
        m.box(-0.3, 0.02, 0.38, 0.15, 0.12, 0.1, '#6a62b0', MAT.bare);
        basket(m, -0.52, 0.36, '#f6a82a', 0.9);
      },
      { ry: a.ry, s: a.k },
    );
    ctx.light(a.x, a.z, '#ffc070', 1.8, 1);
    ctx.top = 1.1 * a.k;
  },

  // ---------- the hill ----------
  vcloud: uphill((m, ctx) => {
    ledge(m, ctx, 1.75, 1.5);
    const { q } = ctx;
    for (const [x, z, s, ry] of [
      [-0.44, -0.24, 0.66, 0.3],
      [0.42, -0.34, 0.72, -0.25],
      [0.02, 0.32, 0.56, 0],
    ])
      m.at(
        x,
        0.02,
        z,
        () => {
          // walls of beaten earth under deep thatch
          m.box(0, 0, 0, 0.9, 0.52, 0.72, '#d3a25a', MAT.bare);
          m.box(0, 0, 0.36, 0.22, 0.4, 0.02, '#5a3a24', MAT.bare);
          for (const e of [-1, 1]) m.box(e * 0.29, 0.2, 0.36, 0.13, 0.13, 0.02, '#ffbe68', MAT.window, 0.3 + x * 0.3);
          hut(m, 1.24, 1.12, 0.5, 0.62, 0.34);
          for (let i = 0; i < 5; i++)
            m.cyl(0.34, 0.34 - (i % 2) * 0.04, 0.38, 0.02, 0.035, 0.09, 5, '#ffc93a', MAT.bare);
        },
        { s, ry },
      );
    tree(m, q, -0.02, -0.52, 0.62, { leaf: '#fbf6f4', dots: PINK });
    ctx.smoke(0.42, 0.9, -0.34, 'smoke');
    // and below the doors, nothing but white
    for (let i = 0; i < 9; i++)
      ctx.part(
        (b) => {
          for (let k = 0; k < 3; k++)
            b.ball((k - 1) * 0.19, (k % 2) * 0.05, 0, 0.17 + (k % 2) * 0.05, '#f4f6fa', MAT.bare, 0, 8, 0.6);
        },
        (t) => {
          const a = (i / 9) * TAU + t * 0.05;
          return trs(
            Math.cos(a) * 0.96,
            -0.14 + Math.sin(t * 0.5 + i) * 0.04 - (i % 3) * 0.09,
            Math.sin(a) * 0.9,
            -a + Math.PI / 2,
            0,
            0,
            0.75 + (i % 3) * 0.16,
          );
        },
      );
    ctx.light(0, 0.3, '#ffb868', 2, 1);
    ctx.top = 1.2;
  }),
  vrong: uphill((m, ctx) => {
    ledge(m, ctx, 1.45, 1.2, '#a88a5c');
    const { r, q } = ctx;
    for (const x of [-0.5, -0.17, 0.17, 0.5])
      for (const z of [-0.3, 0.22]) m.cyl(x, 0, z, 0.05, 0.05, 0.36, 7, '#6b432c', MAT.bare);
    m.box(0, 0.34, -0.02, 1.26, 0.05, 0.86, '#a9784a', MAT.bare);
    m.box(0, 0.39, -0.06, 1.06, 0.3, 0.56, '#c9a468', MAT.bare);
    m.box(0, 0.39, 0.225, 0.24, 0.28, 0.02, '#ffb860', MAT.window, 0.15);
    // the roof, like an axe standing on its back
    const N = 8,
      half = (v: number) => 0.44 * (1 - v) ** 1.5 + 0.02,
      wide = (v: number) => 0.66 + Math.sin(v * 2.4) * 0.05;
    for (let i = 0; i < N; i++) {
      const [a, b] = [i / N, (i + 1) / N],
        y = (v: number) => 0.68 + v * 1.5;
      for (const s of [-1, 1]) {
        m.quad(
          [-wide(a), y(a), s * half(a)],
          [wide(a), y(a), s * half(a)],
          [wide(b), y(b), s * half(b)],
          [-wide(b), y(b), s * half(b)],
          i % 2 ? '#a5823c' : '#b8923f',
          MAT.bare,
        );
        m.quad(
          [s * wide(a), y(a), -half(a)],
          [s * wide(a), y(a), half(a)],
          [s * wide(b), y(b), half(b)],
          [s * wide(b), y(b), -half(b)],
          i === 3 || i === 5 ? '#8f1f1c' : '#94743a',
          MAT.bare,
        );
      }
    }
    for (let i = 0; i < 9; i++)
      m.bar([-0.64 + i * 0.16, 2.16, 0], [-0.64 + i * 0.16, 2.3, 0], 0.02, '#6b432c', MAT.bare);
    for (let i = 0; i < 5; i++) m.box(0, 0.02, 0.62 - i * 0.05, 0.16, 0.07 * (i + 1), 0.05, '#8a5a34', MAT.bare);
    for (const s of [-1, 1]) someone(m, r, s * 0.44, 0.48, s * 0.4, { s: 0.85 });
    if (!ctx.spring) for (const s of [-1, 1]) tree(m, q, s * 0.82, -0.3, 0.62, { y: -0.1, leaf: '#3f7f45' });
    ctx.light(0, 0.4, '#ffae5c', 2.2, 1.1);
    ctx.top = 2.3;
  }),
  vnemcon: uphill((m, ctx) => {
    ledge(m, ctx, 1.5, 1.25, '#9fb45c');
    const { r } = ctx;
    m.bar([0, 0, 0], [0, 2.1, 0], 0.045, BAMBOO, MAT.bare);
    m.at(0, 2.2, 0, () => {
      ring(16, 0.19, (x, y, a) => {
        const b = a + TAU / 16;
        m.bar([x, y, 0], [Math.cos(b) * 0.19, Math.sin(b) * 0.19, 0], 0.03, RED, MAT.bare);
      });
      m.cyl(0, 0, 0, 0, 0, 0.001, 3, RED, MAT.bare);
    });
    for (let i = 0; i < 4; i++)
      m.tri(
        [0, 1.95 - i * 0.14, 0],
        [0, 1.85 - i * 0.14, 0],
        [0.34, 1.9 - i * 0.14, 0],
        ['#ffd02e', '#3f7fb0', '#e0261b', '#2f8f83'][i],
        MAT.bare,
      );
    const at = [-0.52, 0.52];
    at.forEach((z, k) => {
      for (const x of [-0.26, 0.02, 0.3])
        someone(m, r, x, z + (x === 0.02 ? 0 : z * 0.12), k ? Math.PI : 0, { arms: x === 0.02 ? 1 : 0.4, s: 0.82 });
    });
    // over, and through the hoop, and back again
    ctx.part(
      (b) => {
        b.ball(0, 0, 0, 0.055, '#e0261b', MAT.bare, 0, 8);
        for (let i = 0; i < 5; i++)
          b.box(0, -0.02, -0.08 - i * 0.065, 0.045, 0.03, 0.05, i % 2 ? '#ffd257' : '#2f8f83', MAT.bare);
      },
      (t) => {
        const u = (t * 0.42) % 2,
          f = u % 1,
          s = u < 1 ? 1 : -1,
          hit = Math.floor(t * 0.42) % 3 ? 0.3 : 0;
        return trs(hit, 0.3 + Math.sin(f * Math.PI) * 1.9, s * (-0.5 + f), s > 0 ? 0 : Math.PI, -(0.5 - f) * 2.4);
      },
    );
    ctx.light(0, 0, '#ffa860', 1.8, 0.9);
    ctx.top = 2.4;
  }),

  // ---------- the river ----------
  vwaterwheel: across((m, ctx) => {
    for (const s of [-1, 1]) {
      m.bar([0.16, -0.5, s * 0.16], [0.16, 0.66, s * 0.16], 0.055, CANE, MAT.bare);
      m.bar([0.16, 0.6, s * 0.16], [0.16, -0.45, s * 0.52], 0.035, CANE, MAT.bare);
    }
    ctx.part(
      (b) => {
        // thin spokes, a double rim, and a bamboo cup at the end of each
        const n = 16,
          R = 0.74;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            c = a + TAU / n,
            p = (v: number, k: number, x: number): V3 => [x, Math.sin(v) * k, Math.cos(v) * k];
          for (const x of [-0.06, 0.06]) {
            b.bar([x * 1.6, 0, 0], p(a, R, x), 0.018, i % 2 ? CANE : BAMBOO, MAT.bare);
            b.bar(p(a, R * 0.9, x), p(c, R * 0.9, x), 0.02, CANE, MAT.bare);
          }
          b.bar(p(a, R, -0.1), p(a, R, 0.1), 0.055, '#a9793f', MAT.bare);
        }
        b.bar([-0.2, 0, 0], [0.2, 0, 0], 0.07, WOOD, MAT.bare);
      },
      (t) => trs(0, 0.58, 0, 0, t * 0.5),
    );
    // along this the water goes to the field
    m.bar([0.18, 1.06, 0.1], [0.98, 0.7, 0.1], 0.07, BAMBOO, MAT.bare);
    m.bar([0.18, 1.1, 0.1], [0.98, 0.74, 0.1], 0.035, '#9fd0d8', MAT.bare);
    for (const x of [0.5, 0.9]) m.bar([x, -0.1, 0.1], [x, 1.1 - x * 0.42, 0.1], 0.04, CANE, MAT.bare);
    m.bar([-0.86, -0.35, 0.5], [0.02, -0.35, 0.05], 0.05, CANE, MAT.bare);
    for (let i = 0; i < 7; i++)
      m.bar(
        [-0.86 + i * 0.13, -0.5, 0.5 - i * 0.065],
        [-0.86 + i * 0.13, 0.02, 0.5 - i * 0.065],
        0.025,
        BAMBOO,
        MAT.bare,
      );
    clump(m, ctx.q, -0.84, -0.5, -0.05, 0.42, 3);
    ctx.top = 1.35;
  }),
  vmonkeybridge: across((m, ctx) => {
    // one bamboo to walk on, and one to hold
    const y = (x: number) => 0.34 - x * x * 0.24;
    for (let i = 0; i < 8; i++) {
      const [a, b] = [-1.02 + i * 0.255, -1.02 + (i + 1) * 0.255];
      m.bar([a, y(a), 0], [b, y(b), 0], 0.06, i % 2 ? CANE : '#a98f42', MAT.bare);
      m.bar([a, y(a) + 0.36, 0.12], [b, y(b) + 0.36, 0.12], 0.028, BAMBOO, MAT.bare);
    }
    for (const x of [-0.62, 0, 0.62])
      for (const s of [-1, 1])
        m.bar([x + s * 0.03, -0.6, s * 0.26], [x - s * 0.03, y(x) + 0.42, -s * 0.13], 0.04, CANE, MAT.bare);
    ctx.part(
      (b) => {
        villager(b, rng(9), { hat: true, arms: 0.8 });
        b.bar([0, 0.3, -0.3], [0, 0.3, 0.3], 0.02, CANE, MAT.bare);
        for (const s of [-1, 1]) {
          b.bar([0, 0.3, s * 0.29], [0, 0.16, s * 0.29], 0.01, DARK, MAT.bare);
          b.cyl(0, 0.08, s * 0.29, 0.05, 0.075, 0.08, 8, '#c9a05a', MAT.bare);
        }
      },
      (t) => {
        const u = (t * 0.06) % 2,
          x = (u < 1 ? u * 2 - 1 : 3 - u * 2) * 0.82;
        return trs(x, y(x) + 0.03, 0, u < 1 ? Math.PI / 2 : -Math.PI / 2, 0, Math.sin(t * 3) * 0.1, 0.85);
      },
    );
    // the one before did not make it
    m.cyl(0.3, WATER, 0.5, 0.15, 0, 0.1, 12, '#ead9a0', MAT.bare);
    banks(m, ctx);
    ctx.top = 0.85;
  }),
  vbaskets: across((m, ctx) => {
    for (let i = 0; i < 4; i++)
      ctx.part(
        (b) => {
          b.lathe(
            [
              [0.14, 0],
              [0.24, 0.05],
              [0.27, 0.15],
              [0.25, 0.16],
              [0.2, 0.06],
              [0, 0.04],
            ],
            16,
            ['#b98a4a', '#a3773c'],
            MAT.bare,
          );
          ring(16, 0.262, (x, z, a) =>
            b.bar(
              [x, 0.155, z],
              [Math.cos(a + 0.4) * 0.262, 0.155, Math.sin(a + 0.4) * 0.262],
              0.028,
              '#8a5f2e',
              MAT.bare,
            ),
          );
          if (i === 3) {
            for (let k = 0; k < 5; k++)
              b.ball((k % 3) * 0.08 - 0.08, 0.1, (k % 2) * 0.1 - 0.05, 0.05, '#9fb6c0', MAT.metal, 0, 6, 0.6);
            return;
          }
          b.at(0, 0.05, -0.04, () => villager(b, rng(i * 13 + 1), { hat: true, arms: 0.7 }), { s: 0.85 });
          b.bar([0.1, 0.34, 0.06], [0.16, 0.0, 0.34], 0.022, WOOD, MAT.bare);
        },
        (t) =>
          trs(
            [-0.3, 0.26, -0.12, 0.34][i] + puff(i, t * 0.5) * 0.05,
            WATER - 0.03 + puff(i + 2, t) * 0.014,
            [-0.56, -0.16, 0.3, 0.62][i],
            (i % 2 ? 1 : -1) * t * (i === 1 ? 0.9 : 0.2) + i,
            puff(i, t) * 0.05,
          ),
      );
    banks(m, ctx);
    ctx.top = 0.5;
  }),
  vcarp: across((m, ctx) => {
    const { r } = ctx;
    // jumping: they have a message to take to heaven before midnight
    for (let i = 0; i < 5; i++)
      ctx.part(
        (b) => {
          const c = i % 2 ? '#ffb02e' : '#e8402a';
          b.ball(0, 0, 0, 0.085, c, MAT.bare, 0, 8, 0.8);
          b.ball(0, 0, 0.09, 0.065, mix(c, '#ffffff', 0.3), MAT.bare, 0, 7, 0.8);
          b.ball(0, 0, -0.09, 0.055, c, MAT.bare, 0, 7, 0.8);
          for (const s of [-1, 1]) {
            b.tri([0, 0, -0.12], [0, s * 0.1, -0.26], [0, 0, -0.18], '#ffd257', MAT.bare);
            b.tri([s * 0.06, 0, 0.04], [s * 0.16, -0.03, -0.03], [s * 0.06, 0, -0.03], '#ffd257', MAT.bare);
            b.gem(s * 0.05, 0.025, 0.12, 0.014, DARK, MAT.bare);
          }
          b.tri([0, 0.05, 0.05], [0, 0.05, -0.08], [0, 0.14, -0.05], '#ffd257', MAT.bare);
        },
        (t) => {
          const u = (t * 0.36 + i * 0.21) % 1,
            h = Math.sin(u * Math.PI);
          return trs(
            ((i % 3) - 1) * 0.28,
            WATER - 0.2 + h * (0.62 + (i % 2) * 0.16),
            0.7 - u * 1.2 - (i % 2) * 0.1,
            Math.PI,
            -(0.5 - u) * 2.2,
            0,
            1.15,
          );
        },
      );
    for (let i = 0; i < 4; i++)
      ctx.part(
        (b) => {
          ring(6, 1, (x, z) =>
            b.tri(
              [x * 0.04, 0, z * 0.04],
              [z * 0.04, 0, -x * 0.04],
              [x * 0.13, 0.08, z * 0.13],
              i % 2 ? '#ff8fae' : '#ffd257',
              MAT.bare,
            ),
          );
          b.gem(0, 0.08, 0, 0.035, '#ffc24a', MAT.bulb);
        },
        (t) =>
          trs(i % 2 ? 0.44 : -0.44, WATER + puff(i, t) * 0.008, (((i * 0.29 + t * 0.03) % 1) - 0.5) * 1.6, t * 0.2),
      );
    m.box(-0.86, -0.04, 0.1, 0.36, 0.07, 0.56, '#a9784a', MAT.bare);
    someone(m, r, -0.84, 0.2, 1.57, { y: 0.03, arms: 0.7 });
    someone(m, r, -0.86, -0.06, 1.3, { y: 0.03, s: 0.62 });
    m.cyl(-0.72, 0.03, 0.34, 0.06, 0.08, 0.1, 9, '#3f7fb0', MAT.bare);
    ctx.light(0, 0, '#ffb05a', 2, 1);
    ctx.top = 0.7;
  }),
  vrace: across((m, ctx) => {
    for (const k of [0, 1])
      ctx.part(
        (b) => {
          const col = k ? '#2c7f6a' : '#d3261c';
          boat(b, 1.36, 0.27, col);
          b.bar([0, 0.18, 0.62], [0, 0.38, 0.76], 0.07, '#ffb41e', MAT.bare);
          b.ball(0, 0.42, 0.78, 0.085, '#ffb41e', MAT.bare, 0, 8);
          b.box(0, 0.37, 0.86, 0.08, 0.05, 0.1, col, MAT.bare);
          b.bar([0, 0.2, -0.64], [0, 0.44, -0.76], 0.045, '#ffb41e', MAT.bare);
          for (let i = 0; i < 4; i++)
            b.at(0, 0.05, 0.34 - i * 0.24, () => villager(b, rng(k * 20 + 3), { hat: false, arms: 0.5 }), { s: 0.74 });
        },
        (t) =>
          trs(
            k ? 0.24 : -0.24,
            WATER - 0.05 + Math.sin(t * 5 + k) * 0.012,
            Math.sin(t * 0.5 + k * 1.3) * 0.22,
            0,
            Math.sin(t * 5 + k) * 0.03,
          ),
      );
    // the oars, all at once
    for (const k of [0, 1])
      for (const s of [-1, 1])
        ctx.part(
          (b) => {
            for (let i = 0; i < 4; i++) {
              b.bar([0, 0.18, 0.3 - i * 0.24], [s * 0.17, -0.02, 0.3 - i * 0.24], 0.018, CANE, MAT.bare);
              b.box(s * 0.18, -0.06, 0.3 - i * 0.24, 0.02, 0.08, 0.05, WOOD, MAT.bare);
            }
          },
          (t) =>
            trs(
              (k ? 0.24 : -0.24) + s * 0.07,
              WATER + 0.03 + Math.sin(t * 5 + k) * 0.03,
              Math.sin(t * 0.5 + k * 1.3) * 0.22 + Math.cos(t * 5 + k) * 0.07,
            ),
        );
    for (const s of [-1, 1]) {
      flag(m, s * 0.88, -0.66, 1.1);
      someone(m, ctx.r, s * 0.92, 0.2, -s * 1.57, { arms: 1, s: 0.8 });
      someone(m, ctx.r, s * 0.92, 0.5, -s * 1.57, { arms: 1, s: 0.64 });
    }
    string(m, [-0.88, 1.06, -0.66], [0.88, 1.06, -0.66], 5, 0.12, 0.7);
    ctx.light(0, 0, '#ffa050', 2.2, 1.2);
    ctx.top = 1.1;
  }),
};
// somewhere to step off on either side
function banks(m: Builder, ctx: Ctx) {
  for (const s of [-1, 1]) m.ball(s * 0.94, -0.07, 0, 0.14, ctx.q() < 0.5 ? STONE : MUD, MAT.bare, 0, 8, 0.6);
}
Object.assign(MODELS, SCENES);
