// More of what stands in A Village by Midnight: what a third build makes, above all on the hill and the river, and a second look for whatever takes one
// build or two, so that the next one never looks like the last. Each draws around its own origin, on y = 0, with its front towards +z.
import { MAT, mix, trs } from '../../shared/mesh.ts';
import { MODELS, TAU, TRIM, WOOD, DARK, GOLD, STONE, along, windowAt } from '../../shared/models.ts';
import { rng } from '../../shared/grid.ts';
import { WATERLINE } from '../../shared/land.ts';
import {
  across,
  banana,
  boat,
  buffalo,
  clump,
  deck,
  duck,
  field,
  fire,
  flowers,
  jar,
  lamp,
  ledge,
  lion,
  pot,
  puff,
  road,
  roof,
  stairs,
  string,
  table,
  tree,
  turned,
  uphill,
  villager,
  yard,
  BAMBOO,
  CANE,
  LEAF,
  MUD,
  PINK,
  RED,
} from './villagemodels.ts';
import { bike, gable, silk, starLantern, stool, thatch } from './villagevaried.ts';
import './villagescenes.ts';
import type { Builder, Colour, V3 } from '../../shared/mesh.ts';
import type { Ctx, Model } from '../../shared/models.ts';
import type { Rand } from '../../shared/grid.ts';

const WATER = WATERLINE / 1.17,
  MOSS = '#7d8a5c',
  PLUM = '#fbf7f2',
  INDIGO = '#2b3a6b';

// ---------- pieces ----------
const ring = (n: number, out: number, fn: (x: number, z: number, a: number, i: number) => void, from = 0) => {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    fn(Math.cos(a) * out, Math.sin(a) * out, a, i);
  }
};
const someone = (
  m: Builder,
  r: Rand,
  x: number,
  z: number,
  ry: number,
  { y = 0, s = 0.9, hat = false, arms = 0 } = {},
) => m.at(x, y, z, () => villager(m, r, { hat, arms }), { ry, s });
const posts = (m: Builder, w: number, d: number, h: number, t = 0.05, col: Colour = CANE, y = 0) => {
  for (const s of [-1, 1]) for (const e of [-1, 1]) m.bar([s * w, y, e * d], [s * w, y + h, e * d], t, col, MAT.bare);
};
const basket = (m: Builder, x: number, z: number, col: Colour, s = 1, y = 0) => {
  m.cyl(x, y, z, 0.08 * s, 0.11 * s, 0.1 * s, 9, '#c9a05a', MAT.bare);
  ring(5, 0.055 * s, (a, b) => m.ball(x + a, y + 0.12 * s, z + b, 0.042 * s, col, MAT.bare, 0, 6));
};
// Flowers in pots, row upon row, as they stand in a boat or on the back of a bicycle.
const bunch = (m: Builder, r: Rand, x: number, y: number, z: number, out: number, cols: Colour[], n = 12) => {
  m.ball(x, y, z, out * 0.85, '#4c8a3c', MAT.bare, 0, 7, 0.8);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      e = r() * 1.3;
    m.gem(
      x + Math.cos(a) * Math.cos(e) * out,
      y + Math.sin(e) * out * 0.9,
      z + Math.sin(a) * Math.cos(e) * out,
      0.04,
      cols[i % cols.length],
      MAT.bare,
    );
  }
};
// The round woven roof in the middle of a boat.
const hood = (b: Builder, z: number, w = 0.15, L = 0.42, col: string = '#b98d48', high = w * 1.25) => {
  const n = 8,
    at = (i: number): [number, number] => [Math.cos((i / n) * Math.PI) * w, 0.14 + Math.sin((i / n) * Math.PI) * high];
  for (let i = 0; i < n; i++) {
    const [a, b_] = [at(i), at(i + 1)],
      c = i % 2 ? col : mix(col, '#4a3214', 0.22);
    b.quad(
      [a[0], a[1], z - L / 2],
      [b_[0], b_[1], z - L / 2],
      [b_[0], b_[1], z + L / 2],
      [a[0], a[1], z + L / 2],
      c,
      MAT.bare,
    );
  }
};
const landing = (m: Builder, s: number, z = 0) => {
  for (let i = 0; i < 4; i++)
    m.box(s * (0.98 - i * 0.13), 0.03, z, 0.12, 0.035, 0.42, i % 2 ? '#a9784a' : '#8f6434', MAT.bare);
  for (const e of [-1, 1]) m.bar([s * 0.6, -0.5, z + e * 0.18], [s * 0.6, 0.2, z + e * 0.18], 0.04, WOOD, MAT.bare);
};
const house = (m: Builder, w: number, d: number, h: number, wall: Colour, y = 0) => {
  m.box(0, y, 0, w, h, d, wall, MAT.bare);
  m.box(0, y, d / 2, w * 0.24, h * 0.78, 0.03, '#6b3a22', MAT.bare);
  for (const s of [-1, 1])
    m.box(s * w * 0.32, y + h * 0.36, d / 2, w * 0.15, h * 0.34, 0.03, '#ffbe68', MAT.window, 0.3);
};
// Somebody from the hills, in indigo with red at the hem.
const hillfolk = (m: Builder, r: Rand, x: number, z: number, ry: number, { y = 0.05, s = 0.86, arms = 0.3 } = {}) =>
  m.at(
    x,
    y,
    z,
    () => {
      villager(m, r, { hat: false, arms });
      m.cyl(0, 0.05, 0, 0.13, 0.1, 0.1, 9, INDIGO, MAT.bare);
      m.cyl(0, 0.05, 0, 0.134, 0.128, 0.025, 9, RED, MAT.bare);
      m.cyl(0, 0.41, 0, 0.085, 0.07, 0.035, 9, r() < 0.5 ? RED : INDIGO, MAT.bare);
    },
    { ry, s },
  );
const gong = (m: Builder, x: number, y: number, z: number, r: number) =>
  m.at(
    x,
    y,
    z,
    () => {
      m.cyl(0, 0, 0, r, r, 0.035, 14, '#b9862e', MAT.metal);
      m.ball(0, 0.04, 0, r * 0.34, '#e9b44c', MAT.metal, 0, 8, 0.6);
    },
    { rx: Math.PI / 2 },
  );
const skyLantern = (b: Builder) => {
  b.cyl(0, 0, 0, 0.075, 0.12, 0.17, 9, '#ffb45a', MAT.bulb);
  b.ball(0, 0.17, 0, 0.12, '#ffc878', MAT.bulb, 0, 9, 0.5);
  b.gem(0, 0.0, 0, 0.03, '#ffe6a0', MAT.bulb);
};
// A garden on the slope itself: something at every point of a grid, standing on the ground there.
const sown = (ctx: Ctx, n: number, fn: (x: number, y: number, z: number, i: number, k: number) => void) => {
  const a = ctx.aim.ry,
    size = ctx.spring ? 0.55 : 1;
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * 1.55 * size + (ctx.q() - 0.5) * 0.08,
        z = ((k + 0.5) / n - 0.5) * 1.55 * size + (ctx.q() - 0.5) * 0.08;
      fn(x, ctx.ground(x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)), z, i, k);
    }
};

// ---------- what is new ----------
const MORE: Record<string, Model> = {
  // ---------- on level ground ----------
  vwedding: turned((m, ctx) => {
    // the two of them under an arch of flowers, the table laid, and a tray carried under red silk
    yard(m, ctx, '#c9966a', 0.05);
    const { r } = ctx;
    m.at(0, 0, -0.46, () => {
      m.box(0, 0, 0, 1.3, 0.08, 0.66, '#aaa08c', MAT.bare);
      house(m, 1.16, 0.52, 0.62, '#eab7a0', 0.08);
      roof(m, 1.6, 0.96, 0.7, 0.44, { col: '#b3402f', curl: 0.2 });
      m.box(0, 0.62, 0.28, 0.5, 0.12, 0.02, RED, MAT.bare);
      for (const s of [-1, 1]) m.box(s * 0.1, 0.645, 0.295, 0.07, 0.07, 0.01, '#ffd257', MAT.bare);
    });
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI;
      m.ball(
        Math.cos(a) * 0.36,
        0.34 + Math.sin(a) * 0.46,
        0.16,
        0.075,
        i % 3 ? (i % 2 ? '#ff6f8f' : '#ffffff') : RED,
        MAT.bare,
        0,
        7,
      );
    }
    for (const s of [-1, 1]) m.bar([s * 0.36, 0, 0.16], [s * 0.36, 0.36, 0.16], 0.05, LEAF, MAT.bare);
    for (const s of [-1, 1])
      m.at(s * 0.11, 0.02, 0.2, () => {
        // both in red, and a turban each
        m.cyl(0, 0, 0, 0.1, 0.055, 0.28, 9, s < 0 ? '#d8231a' : '#2456a0', MAT.bare);
        m.ball(0, 0.33, 0, 0.062, '#f0c69c', MAT.bare, 0, 9);
        m.cyl(0, 0.35, -0.005, 0.085, 0.085, 0.05, 11, s < 0 ? '#ffd257' : '#2456a0', MAT.bare);
      });
    for (const s of [-1, 1]) {
      m.at(s * 0.56, 0, 0.44, () => table(m), { s: 0.72 });
      ring(4, 0.31, (x, z, a, i) => i !== 1 && stool(m, s * 0.56 + x, 0.44 + z, i % 2 ? '#d8342a' : '#3f7fb0'), 0.5);
      someone(m, r, s * 0.74, 0.12, -s * 0.9, { arms: 0.9, s: 0.84 });
    }
    for (const z of [0.5, 0.68]) someone(m, r, 0, z, Math.PI, { arms: 1, s: z < 0.6 ? 0.62 : 0.86 });
    m.cyl(0, 0.32, 0.6, 0.1, 0.1, 0.05, 12, RED, MAT.bare);
    for (const s of [-1, 1]) m.bar([s * 0.8, 0, 0.74], [s * 0.8, 1.05, 0.74], 0.04, '#8f1f1c', MAT.bare);
    string(m, [-0.8, 1.05, 0.74], [0.8, 1.05, 0.74], 6, 0.14, 0.72);
    ctx.light(0, 0.3, '#ff9a5a', 2.6, 1.5);
    ctx.top = 1.25;
  }),
  vcatchgoat: turned((m, ctx) => {
    // a ring of children, one with a scarf over the eyes, and a goat that keeps its distance
    yard(m, ctx, '#a9b866', 0.08);
    const { r, q } = ctx;
    tree(m, q, -0.6, -0.56, 1.05, { leaf: '#5d9a44' });
    ring(18, 0.66, (x, z, a) => {
      const b = a + TAU / 18;
      m.bar([x, 0.05, z], [Math.cos(b) * 0.66, 0.05, Math.sin(b) * 0.66], 0.03, '#f6ecd4', MAT.bare);
    });
    ring(
      8,
      0.78,
      (x, z, a, i) => i !== 5 && someone(m, r, x, z, Math.atan2(-x, -z), { arms: 0.6, s: i % 2 ? 0.66 : 0.8 }),
      0.2,
    );
    ctx.part(
      (b) => {
        villager(b, rng(12), { hat: false, arms: 0.9 });
        b.cyl(0, 0.36, 0, 0.072, 0.072, 0.045, 10, RED, MAT.bare);
        b.quad([0, 0.4, -0.06], [0, 0.36, -0.06], [0.05, 0.3, -0.2], [0.05, 0.36, -0.2], RED, MAT.bare);
      },
      (t) => {
        const a = t * 0.55 + Math.sin(t * 0.9) * 0.6;
        return trs(
          Math.cos(a) * 0.3,
          0.02,
          Math.sin(a) * 0.3,
          -a + Math.sin(t * 2.3) * 0.5,
          0,
          Math.sin(t * 5) * 0.07,
          0.82,
        );
      },
    );
    ctx.part(
      (b) => {
        b.ball(0, 0.2, 0, 0.11, '#fbf6ea', MAT.bare, 0, 9, 0.85);
        b.ball(0, 0.2, -0.11, 0.1, '#fbf6ea', MAT.bare, 0, 9, 0.85);
        b.bar([0, 0.22, 0.06], [0, 0.34, 0.14], 0.07, '#fbf6ea', MAT.bare);
        b.ball(0, 0.37, 0.17, 0.06, '#fbf6ea', MAT.bare, 0, 8);
        b.cyl(0, 0.24, 0.2, 0, 0.022, 0.08, 5, '#d9c9a8', MAT.bare);
        for (const s of [-1, 1]) {
          b.bar([s * 0.025, 0.41, 0.15], [s * 0.05, 0.53, 0.08], 0.022, '#8a7a5c', MAT.bare);
          b.gem(s * 0.04, 0.385, 0.215, 0.012, DARK, MAT.bare);
          for (const z of [0.06, -0.15]) b.bar([s * 0.055, 0, z], [s * 0.055, 0.16, z], 0.032, '#e6dcc4', MAT.bare);
        }
        b.cyl(0, 0.27, 0.1, 0.055, 0.055, 0.025, 9, RED, MAT.bare);
      },
      (t) => {
        const a = t * 0.55 + Math.sin(t * 0.9) * 0.6 + 2.3;
        return trs(Math.cos(a) * 0.44, 0.02 + Math.abs(Math.sin(t * 4)) * 0.05, Math.sin(a) * 0.44, -a, 0, 0, 0.95);
      },
    );
    lamp(m, -0.34, 0.82, -0.36, 1);
    ctx.light(0, 0, '#ffb060', 1.9, 1);
    ctx.top = 1.15;
  }),
  vturtle: (m, ctx) => {
    // a little tower on an island in the pond, and those who were here before the village
    field(m, ctx, { deep: true, rice: false });
    const { q } = ctx;
    m.ball(0, 0.0, 0, 0.36, '#8fa858', MAT.bare, 0, 14, 0.3);
    ring(9, 0.35, (x, z) => m.ball(x, 0.06, z, 0.07 + q() * 0.03, STONE, MAT.bare, 0, 6, 0.7));
    let y = 0.1;
    for (const [w, h] of [
      [0.4, 0.3],
      [0.31, 0.24],
      [0.22, 0.18],
    ]) {
      m.box(0, y, 0, w, h, w * 0.8, '#b9b09a', MAT.bare);
      for (const s of [-1, 1])
        for (let i = -1; i < 2; i++)
          m.box(i * w * 0.3, y + 0.05, (s * w * 0.8) / 2, w * 0.16, h * 0.6, 0.02, '#ffc06a', MAT.window, 0.4);
      y += h;
      roof(m, w + 0.18, w * 0.8 + 0.18, y - 0.02, 0.1, { col: MOSS, curl: 0.06, hip: 0.3, n: 6 });
      y += 0.05;
    }
    m.gem(0, y + 0.12, 0, 0.04, GOLD, MAT.metal);
    tree(m, q, -0.27, 0.12, 0.3, { y: 0.08 });
    for (let i = 0; i < 3; i++)
      ctx.part(
        (b) => {
          b.ball(0, 0, 0, 0.12, i % 2 ? '#5d6b3c' : '#6b6a42', MAT.bare, 0, 9, 0.55);
          b.ball(0, 0.02, 0.14, 0.04, '#8f9a5c', MAT.bare, 0, 7);
          for (const s of [-1, 1])
            for (const z of [0.07, -0.07]) b.ball(s * 0.11, -0.01, z, 0.035, '#8f9a5c', MAT.bare, 0, 5, 0.5);
        },
        (t) => {
          const a = i * 2.1 + t * 0.09;
          return trs(Math.cos(a) * 0.56, 0.06 + puff(i, t) * 0.012, Math.sin(a) * 0.54, -a);
        },
      );
    ctx.light(0, 0, '#ffb060', 1.9, 1);
    ctx.top = y + 0.15;
  },
  vflowerbikes: (m, ctx) => {
    // stood at the side of the road, with half a garden on the back of each
    road(m, ctx);
    const { r } = ctx,
      cols: Colour[][] = [
        ['#ff7aa0', '#ffffff'],
        ['#ffd02e', '#ff9d1e'],
        ['#b65ac0', '#f3d9ff'],
      ];
    const t = ctx.track[0];
    if (!t) return;
    for (const s of [-1, 1])
      [0.3, 0.7].forEach((f, k) => {
        const p = along(t, f),
          x = p.x + p.d[1] * 0.56 * s,
          z = p.z - p.d[0] * 0.56 * s;
        if (!ctx.track.every((u, j) => !j || u.every((v) => Math.hypot(v[0] - x, v[1] - z) > 0.4))) return;
        if (s > 0 && k)
          return void m.at(
            x,
            0,
            z,
            () => {
              someone(m, r, 0, 0, 0, { hat: true, arms: 0.7 });
              bunch(m, r, 0, 0.3, 0.16, 0.1, cols[0], 8);
            },
            { ry: p.ry - Math.PI / 2 },
          );
        m.at(
          x,
          0.02,
          z,
          () => {
            bike(m, 0, 0, 0, ['#2f6f8f', '#c8402c', '#3f9f7a'][(k + s + 1) % 3]);
            for (const e of [-1, 1]) {
              m.cyl(-0.2, 0.16, e * 0.13, 0.1, 0.12, 0.16, 9, '#c9a05a', MAT.bare);
              bunch(m, r, -0.2, 0.42, e * 0.13, 0.17, cols[(k + s + 1) % 3]);
            }
            bunch(m, r, -0.2, 0.6, 0, 0.19, cols[(k + s + 2) % 3], 14);
          },
          { ry: p.ry - Math.PI / 2 },
        );
      });
    ctx.top = 0.9;
  },

  // ---------- the hill ----------
  vplum: uphill((m, ctx) => {
    const { q } = ctx;
    sown(ctx, 4, (x, y, z, i, k) => {
      if ((i + k) % 2 && !ctx.spring) return;
      tree(m, q, x, z, 0.62 + q() * 0.16, {
        y: y - 0.04,
        leaf: ctx.v % 2 ? '#ffc4d2' : PLUM,
        dots: ctx.v % 2 ? '#f06a92' : '#dfeccb',
      });
      for (let j = 0; j < 7; j++)
        m.gem(
          x + (q() - 0.5) * 0.5,
          y + 0.02,
          z + (q() - 0.5) * 0.5,
          0.025,
          ctx.v % 2 ? '#ffb0c4' : '#ffffff',
          MAT.bare,
        );
    });
    ctx.top = 0.85;
  }),
  vbuckwheat: uphill((m, ctx) => {
    // flowers no higher than your knee, pink where they are old and white where they are new
    const { q, r } = ctx,
      late = ctx.v % 2;
    sown(ctx, 11, (x, y, z, i) => {
      const c = late ? pick(['#a63a6a', '#c8527f', '#e07aa0'], q) : pick(['#f3a9c4', '#fbe3ec', '#e98bb0'], q);
      if (i === 5) return; // the path up
      m.cyl(x, y - 0.03, z, 0.05, 0.02, 0.1, 5, '#6f9a3f', MAT.bare);
      m.ball(x, y + 0.11, z, 0.055 + q() * 0.02, c, MAT.bare, 0, 6, 0.8);
    });
    if (!ctx.spring) {
      const a = ctx.aim.ry,
        at = (x: number, z: number) => ctx.ground(x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a));
      if (late)
        m.at(0.3, at(0.3, -0.3), -0.3, () => {
          posts(m, 0.13, 0.11, 0.3, 0.03, WOOD, -0.05);
          m.box(0, 0.2, 0, 0.34, 0.03, 0.28, CANE, MAT.bare);
          thatch(m, 0.5, 0.44, 0.34, 0.2);
        });
      hillfolk(m, r, 0, 0.25, 0.3, { y: at(0, 0.25) });
      hillfolk(m, r, 0.03, 0, 2.6, { y: at(0.03, 0), s: 0.64 });
    }
    ctx.top = 0.45;
  }),
  vhillmarket: uphill((m, ctx) => {
    ledge(m, ctx, 1.75, 1.5, '#b99a6c');
    const { r } = ctx,
      cloths = ['#d7372a', '#e9a22e', INDIGO];
    if (ctx.v % 2) {
      // one long roof for everybody, and the jars of corn wine under it
      for (const x of [-0.68, 0, 0.68])
        for (const z of [-0.62, -0.2]) m.bar([x, 0, z], [x, 0.72, z], 0.045, '#7a5a3c', MAT.bare);
      m.at(0, 0, -0.41, () => thatch(m, 1.72, 0.8, 0.7, 0.36, '#a98a50'));
      for (let i = 0; i < 4; i++) jar(m, -0.56 + i * 0.2, -0.2, 0.62);
      for (const x of [-0.34, 0.2, 0.5]) hillfolk(m, r, x, -0.36, 0);
    } else
      [
        [-0.52, -0.38],
        [0.06, -0.46],
        [0.6, -0.3],
      ].forEach(([x, z], k) => {
        for (const s of [-1, 1])
          m.bar([x + s * 0.23, 0, z + 0.16], [x + s * 0.23, 0.62, z + 0.16], 0.03, CANE, MAT.bare);
        for (const s of [-1, 1]) m.bar([x + s * 0.23, 0, z - 0.2], [x + s * 0.23, 0.78, z - 0.2], 0.03, CANE, MAT.bare);
        m.quad(
          [x - 0.31, 0.6, z + 0.28],
          [x + 0.31, 0.6, z + 0.28],
          [x + 0.31, 0.84, z - 0.28],
          [x - 0.31, 0.84, z - 0.28],
          cloths[k],
          MAT.bare,
        );
        // cloth with a pattern, hung up at the back
        for (let i = 0; i < 4; i++) {
          m.box(x - 0.17 + i * 0.113, 0.26, z - 0.2, 0.1, 0.42, 0.015, i % 2 ? INDIGO : RED, MAT.bare);
          for (let j = 0; j < 3; j++)
            m.box(
              x - 0.17 + i * 0.113,
              0.32 + j * 0.12,
              z - 0.19,
              0.06,
              0.035,
              0.012,
              j % 2 ? '#ffd257' : TRIM,
              MAT.bare,
            );
        }
        hillfolk(m, r, x, z, 0);
      });
    if (ctx.v % 2) {
      // today it is animals: a buffalo, and somebody thinking about the price
      m.at(-0.3, 0.05, 0.34, () => buffalo(m), { ry: 1.1, s: 0.66 });
      for (let i = 0; i < 3; i++) {
        m.ball(0.36 + i * 0.15, 0.13, 0.42 - (i % 2) * 0.13, 0.075, '#3a3334', MAT.bare, 0, 7, 0.8);
        m.ball(0.43 + i * 0.15, 0.14, 0.45 - (i % 2) * 0.13, 0.04, '#5a4c4c', MAT.bare, 0, 6);
      }
    } else {
      for (let i = 0; i < 5; i++)
        basket(
          m,
          -0.6 + i * 0.3,
          0.22 + (i % 2) * 0.12,
          ['#f6a82a', '#8fc44a', '#d8402c', '#fbf6e6', '#7a4a90'][i],
          1,
          0.045,
        );
      // the pot that everybody comes for
      m.cyl(0.5, 0.045, 0.52, 0.13, 0.17, 0.2, 11, '#4a4543', MAT.metal);
      ctx.smoke(0.5, 0.35, 0.52, 'steam');
    }
    hillfolk(m, r, -0.1, 0.52, 2.9);
    hillfolk(m, r, 0.14, 0.5, -2.6);
    hillfolk(m, r, -0.66, 0.5, 2.2, { s: 0.62 });
    ctx.light(0, 0.2, '#ffae5c', 2, 1);
    ctx.top = 1;
  }),
  vgongs: uphill((m, ctx) => {
    ledge(m, ctx, 1.6, 1.4, '#9a7a52');
    const { q } = ctx;
    m.at(0, 0.04, 0, () => fire(m, ctx, 0, 0, 0.5));
    if (ctx.v % 2) {
      // under a long thatched roof, for tonight it may rain
      for (const s of [-1, 1]) m.bar([s * 0.66, 0, -0.82], [s * 0.66, 0.96, -0.82], 0.05, '#6b432c', MAT.bare);
      m.at(0, 0, -0.66, () => thatch(m, 1.66, 0.74, 0.9, 0.42, '#b98d48'));
      // a whole row of them on a beam, from the smallest to the biggest
      for (const s of [-1, 1]) m.bar([s * 0.66, 0, -0.5], [s * 0.66, 0.84, -0.5], 0.06, '#6b432c', MAT.bare);
      m.bar([-0.72, 0.84, -0.5], [0.72, 0.84, -0.5], 0.06, '#8f1f1c', MAT.bare);
      for (let i = 0; i < 5; i++) {
        const k = 0.07 + i * 0.018,
          x = -0.5 + i * 0.25;
        m.bar([x, 0.84, -0.5], [x, 0.6 + k, -0.5], 0.012, '#d9c08a', MAT.bare);
        gong(m, x, 0.58, -0.52, k);
      }
    } else {
      if (!ctx.spring) for (const s of [-1, 1]) tree(m, q, s * 0.78, -0.62, 0.62, { y: -0.12, leaf: '#3f7f45' });
      // the pole in the middle of every feast, hung with what was carved for it
      m.bar([0, 0, -0.5], [0, 1.7, -0.5], 0.06, '#6b432c', MAT.bare);
      for (let i = 0; i < 6; i++)
        m.box(
          0,
          0.5 + i * 0.18,
          -0.5,
          0.13 + (i % 2) * 0.09,
          0.05,
          0.1,
          ['#c8281e', '#f3ead6', '#2b211d'][i % 3],
          MAT.bare,
        );
      for (const s of [-1, 1]) {
        m.bar([0, 1.5, -0.5], [s * 0.4, 1.36, -0.5], 0.03, CANE, MAT.bare);
        for (let k = 0; k < 3; k++)
          m.bar([s * 0.4, 1.36 - k * 0.12, -0.5], [s * 0.4, 1.27 - k * 0.12, -0.5], 0.04, k % 2 ? TRIM : RED, MAT.bare);
      }
    }
    // round and round the fire, each with a gong
    ctx.part(
      (b) => {
        const who = rng(41);
        ring(7, 0.52, (x, z, a, i) =>
          b.at(
            x,
            0.05,
            z,
            () => {
              hillfolk(b, who, 0, 0, 0, { y: 0, s: 0.84, arms: 0.8 });
              if (i % 2) gong(b, 0, 0.2, 0.13, 0.085);
            },
            { ry: -a },
          ),
        );
      },
      (t) => trs(0, Math.abs(Math.sin(t * 2.6)) * 0.02, 0, t * 0.14),
    );
    ctx.top = ctx.v % 2 ? 1 : 1.7;
  }),
  vstillyard: uphill((m, ctx) => {
    // jars of rice wine, with long reeds to drink it through
    ledge(m, ctx, 1.6, 1.35, '#a98b5e');
    const { r } = ctx,
      long = ctx.v % 2;
    m.at(-0.1, 0.03, -0.34, () => {
      posts(m, 0.56, 0.2, 0.52, 0.05, WOOD);
      if (long) gable(m, 1.4, 0.72, 0.5, 0.32, '#7d6a4a', '#a9844a');
      else thatch(m, 1.4, 0.76, 0.5, 0.42);
      // the still itself
      m.cyl(-0.3, 0, 0, 0.16, 0.13, 0.16, 10, '#8b5a3c', MAT.bare);
      m.cyl(-0.3, 0.16, 0, 0.13, 0.17, 0.22, 10, '#6b6460', MAT.metal);
      m.gem(-0.3, 0.07, 0.15, 0.05, '#ff8a2c', MAT.fire);
      m.bar([-0.16, 0.34, 0.02], [0.24, 0.18, 0.04], 0.03, BAMBOO, MAT.bare);
      m.at(0.3, 0, 0.04, () => jar(m, 0, 0, 0.8));
    });
    const at = long
      ? [-0.5, -0.25, 0, 0.25, 0.5].map((x) => [x, 0.16])
      : [
          [-0.3, 0.3],
          [0.28, 0.26],
          [0, 0.1],
        ];
    at.forEach(([x, z], k) =>
      m.at(
        x,
        0.045,
        z,
        () => {
          m.lathe(
            [
              [0.09, 0],
              [0.16, 0.14],
              [0.14, 0.27],
              [0.075, 0.34],
              [0.09, 0.38],
            ],
            10,
            k % 2 ? '#6b4226' : '#8a5234',
            MAT.bare,
          );
          m.cyl(0, 0.36, 0, 0.085, 0.05, 0.05, 8, '#c9b36a', MAT.bare);
          for (let i = 0; i < (long ? 1 : 3); i++) {
            const a = i * 2.1 + k;
            m.bar([0, 0.36, 0], [Math.cos(a) * 0.16, 0.66, Math.sin(a) * 0.16], 0.016, CANE, MAT.bare);
          }
        },
        { s: long ? 0.72 : 1 },
      ),
    );
    if (long) {
      // and the maize it is made from, hung up under the eaves
      for (let i = 0; i < 11; i++)
        m.cyl(-0.68 + i * 0.115, 0.38, 0.02, 0.022, 0.035, 0.11, 6, i % 3 ? '#ffc93a' : '#f2a81e', MAT.bare);
      hillfolk(m, r, 0, 0.5, Math.PI);
    } else
      [
        [-0.58, 0.28, 1.6],
        [0.56, 0.3, -1.6],
        [-0.02, 0.56, Math.PI],
      ].forEach(([x, z, ry]) => hillfolk(m, r, x, z, ry, { arms: 0.7 }));
    ctx.smoke(-0.4, 0.75, -0.34, 'steam');
    ctx.light(0, 0.2, '#ffae5c', 1.8, 0.9);
    ctx.top = 1;
  }),
  vskylanterns: uphill((m, ctx) => {
    // let go from the top of the steps, one after another
    ledge(m, ctx, 1.3, 1.15, '#a59d8c');
    const { r } = ctx,
      many = ctx.v % 2;
    ring(
      many ? 4 : 3,
      0.4,
      (x, z, a) => someone(m, r, x, z, -a + Math.PI / 2, { y: 0.045, arms: 1, s: 0.85 }),
      many ? 0.5 : TAU / 4,
    );
    if (many) {
      // these are still being lit
      for (const s of [-1, 1]) {
        m.at(s * 0.5, 0.05, 0.36, () => skyLantern(m), { s: 1.2 });
        m.at(s * 0.48, 0.05, -0.38, () => skyLantern(m), { s: 1.2 });
      }
    } else {
      m.cyl(0, 0.04, -0.4, 0.13, 0.17, 0.2, 9, '#9c7a34', MAT.metal);
      for (const s of [-1, 1]) lion(m, s * 0.46, 0.44, 0);
    }
    const n = many ? 11 : 8;
    for (let i = 0; i < n; i++)
      ctx.part(skyLantern, (t) => {
        const u = (t * 0.045 + i / n) % 1,
          a = i * 2.4 + u * 1.2;
        return trs(
          Math.cos(a) * u * 0.75,
          0.45 + u * 2.3,
          Math.sin(a) * u * 0.6,
          t * 0.3 + i,
          0,
          Math.sin(t + i) * 0.08,
          Math.max(0.01, Math.min(1, u * 9, (1 - u) * 5)) * 1.05,
        );
      });
    ctx.light(0, 0, '#ffb45a', 2.5, 1.5);
    ctx.top = 1.9;
  }),

  // ---------- the river ----------
  vferry: across((m, ctx) => {
    const { r } = ctx,
      roofed = ctx.v % 2;
    landing(m, -1);
    landing(m, 1);
    if (roofed)
      m.at(-0.84, 0.02, -0.42, () => {
        posts(m, 0.16, 0.14, 0.44, 0.035, CANE);
        thatch(m, 0.5, 0.46, 0.44, 0.24);
        someone(m, r, 0, 0, 1.4, { s: 0.8 });
      });
    else {
      // the bell to call the ferryman with
      m.bar([-0.8, 0, -0.34], [-0.8, 0.78, -0.34], 0.045, WOOD, MAT.bare);
      m.bar([-0.8, 0.75, -0.34], [-0.58, 0.75, -0.34], 0.035, WOOD, MAT.bare);
      m.cyl(-0.6, 0.55, -0.34, 0.07, 0.035, 0.12, 9, GOLD, MAT.metal);
      m.bar([-0.6, 0.67, -0.34], [-0.6, 0.75, -0.34], 0.012, DARK, MAT.bare);
    }
    someone(m, r, 0.9, 0.06, -1.5, { y: 0.06, hat: true });
    m.bar([-0.7, 0.3, 0.3], [0.7, 0.3, 0.3], 0.012, '#d9c08a', MAT.bare);
    for (const s of [-1, 1]) m.bar([s * 0.7, -0.4, 0.3], [s * 0.7, 0.34, 0.3], 0.045, WOOD, MAT.bare);
    ctx.part(
      (b) => {
        const who = rng(roofed ? 8 : 23);
        boat(b, 1.05, 0.42, roofed ? '#3f7f8a' : '#9a6a3c');
        b.at(0, 0.07, -0.36, () => villager(b, who, { hat: true, arms: 1 }), { s: 0.9, ry: 1.57 });
        b.bar([0.14, 0.42, -0.36], [0.24, -0.2, -0.36], 0.022, CANE, MAT.bare);
        for (const [x, z] of [
          [-0.07, 0.0],
          [0.08, 0.12],
          [-0.05, 0.28],
        ])
          b.at(x, 0.05, z, () => villager(b, who, { hat: false }), { s: 0.8 });
        if (roofed) hood(b, 0.14, 0.2, 0.5, '#b98d48', 0.4);
        else bike(b, 0.02, -0.14, 0.25, '#c8402c');
      },
      (t) => trs(Math.sin(t * 0.22) * 0.26, WATER - 0.05 + Math.sin(t * 1.3) * 0.01, -0.02, Math.PI / 2, 0, 0),
    );
    ctx.top = 0.8;
  }),
  vduckboat: across((m, ctx) => {
    // a hundred ducks on their way to somebody's field, and one boat to see that they get there
    const white = ctx.v % 2;
    for (let i = 0; i < 15; i++)
      ctx.part(
        (b) => duck(b, white ? i % 5 > 0 : i % 5 === 0),
        (t) =>
          trs(
            ((i % 5) - 2) * 0.17 + puff(i, t * 0.6) * 0.05,
            WATER - 0.01 + puff(i + 2, t) * 0.01,
            0.66 - Math.floor(i / 5) * 0.2 - (i % 2) * 0.08 + Math.sin(t * 0.3) * 0.06,
            puff(i, t * 0.5) * 0.3,
            0,
            0,
            1.15,
          ),
      );
    ctx.part(
      (b) => {
        boat(b, 0.9, 0.28, white ? '#6f7f3a' : '#8a5a34');
        b.at(0, 0.07, -0.16, () => villager(b, rng(white ? 5 : 31), { hat: true, arms: 1 }), { s: 0.9 });
        b.bar([0.1, 0.34, -0.1], [0.34, 0.66, 0.5], 0.02, CANE, MAT.bare);
        b.tri([0.34, 0.66, 0.5], [0.34, 0.5, 0.54], [0.44, 0.58, 0.42], RED, MAT.bare);
        b.at(0, 0.06, 0.2, () => basket(b, 0, 0, '#fbf6ea', 0.95));
      },
      (t) => trs(Math.sin(t * 0.4) * 0.12, WATER - 0.05, -0.45 + Math.sin(t * 0.3) * 0.06, Math.sin(t * 0.4) * 0.15),
    );
    if (white) {
      // the pen they slept in
      for (let i = 0; i < 9; i++)
        m.bar(
          [-0.94 + (i % 2) * 0.03, -0.25, -0.5 + i * 0.12],
          [-0.94, 0.26, -0.5 + i * 0.12],
          0.024,
          i % 2 ? CANE : BAMBOO,
          MAT.bare,
        );
      m.bar([-0.94, 0.16, -0.52], [-0.94, 0.16, 0.5], 0.02, CANE, MAT.bare);
    } else banana(m, ctx.q, -0.92, -0.3, 0.7);
    ctx.top = 0.7;
  }),
  vlampfishing: across((m, ctx) => {
    // the fish come to see what is so bright
    const nets = ctx.v % 2;
    for (let i = 0; i < 3; i++)
      ctx.part(
        (b) => {
          boat(b, 0.8, 0.28, ['#2c6f7f', '#8a5a34', '#a8452f'][(i + nets) % 3]);
          b.at(0, 0.06, -0.14, () => villager(b, rng(i * 11 + 4 + nets), { hat: true, arms: 0.9 }), { s: 0.85 });
          b.bar([0, 0.12, 0.3], [0, 0.62, 0.4], 0.024, CANE, MAT.bare);
          if (nets) {
            silk(b, 0, 0.46, 0.44, 0.9, '#ffe2a0');
            b.cyl(0.0, 0.1, 0.1, 0.1, 0.04, 0.1, 9, '#dfe6e0', MAT.bare);
          } else {
            b.ball(0, 0.52, 0.44, 0.1, '#fff0b8', MAT.bulb, 0, 9);
            b.cyl(0, 0.58, 0.44, 0.13, 0.03, 0.06, 10, '#8f959d', MAT.metal);
            b.bar([0.06, 0.34, 0.0], [0.28, 0.5, 0.18], 0.014, CANE, MAT.bare);
            b.bar([0.28, 0.5, 0.18], [0.28, 0.02, 0.2], 0.006, TRIM, MAT.bare);
          }
        },
        (t) =>
          trs(
            [-0.3, 0.3, -0.05][i] + puff(i, t * 0.4) * 0.04,
            WATER - 0.05 + puff(i, t) * 0.01,
            [-0.5, 0, 0.5][i],
            i * 1.9 + Math.sin(t * 0.3 + i) * 0.2,
          ),
      );
    for (let i = 0; i < 6; i++)
      ctx.part(
        (b) => b.ball(0, 0, 0, 0.05, '#cfe3ea', MAT.metal, 0, 6, 0.5),
        (t) => {
          const a = t * 0.6 + i;
          return trs(Math.cos(a) * 0.35, WATER - 0.01, Math.sin(a) * 0.5, -a, 0, 0, [0.5, 0.7, 1.6]);
        },
      );
    if (nets) {
      for (const z of [-0.6, 0.6]) m.bar([-0.9, -0.2, z], [-0.9, 0.7, z], 0.035, CANE, MAT.bare);
      for (let i = 0; i < 9; i++) {
        m.bar([-0.9, 0.66, -0.6 + i * 0.15], [-0.84, 0.1, -0.56 + i * 0.14], 0.008, TRIM, MAT.bare);
        if (i < 5) m.bar([-0.9, 0.64 - i * 0.12, -0.6], [-0.9, 0.64 - i * 0.12, 0.6], 0.008, TRIM, MAT.bare);
      }
    }
    ctx.light(0, 0, '#ffe09a', 2.6, 1.6);
    ctx.top = 0.7;
  }),
  vlanternbridge: across((m, ctx) => {
    const y = deck(m, 1.06, 0.56, 0.46, '#8f4a34', 16),
      cols = ['#ff5a34', '#ffb03c', '#ff7aa0', '#7fc8ff', '#b6e06a', '#c88aff'];
    for (const u of [-0.5, 0.5])
      for (const z of [-0.2, 0.2]) m.bar([u * 1.06, -0.6, z], [u * 1.06, y(u) - 0.03, z], 0.09, '#8f887a', MAT.bare);
    for (const z of [-0.27, 0.27]) {
      for (let i = 0; i < 7; i++) {
        const u = -0.96 + i * 0.32;
        m.bar([u * 1.06, y(u), z], [u * 1.06, y(u) + (i % 3 ? 0.24 : 0.86), z], 0.04, '#8f1f1c', MAT.bare);
        if (i < 6)
          m.bar([u * 1.06, y(u) + 0.22, z], [(u + 0.32) * 1.06, y(u + 0.32) + 0.22, z], 0.03, '#8f1f1c', MAT.bare);
      }
      for (let i = 0; i < 6; i++) {
        const u = -0.8 + i * 0.32,
          sag = y(u) + 0.66 - (i % 3 === 1 ? 0.04 : 0);
        if (ctx.v % 2) starLantern(m, u * 1.06, sag - 0.06, z, 0.115, cols[(i + (z > 0 ? 3 : 0)) % 6]);
        else silk(m, u * 1.06, sag, z, 0.95, cols[(i + (z > 0 ? 3 : 0)) % 6]);
      }
      for (let i = 0; i < 2; i++) {
        const [a, b] = [-0.96 + i * 0.96, i * 0.96];
        m.bar([a * 1.06, y(a) + 0.84, z], [b * 1.06, y(b) + 0.84, z], 0.014, DARK, MAT.bare);
      }
    }
    someone(m, ctx.r, 0.1, 0, 1.5, { y: y(0.1) });
    someone(m, ctx.r, -0.1, 0.06, -1.5, { y: y(-0.1), s: 0.82 });
    ctx.light(0, 0, '#ffa860', 2.7, 1.7);
    ctx.top = 1.4;
  }),
  vflowerboat: across((m, ctx) => {
    const cols: Colour[][] =
      ctx.v % 2
        ? [
            ['#ff9d1e', '#ffbf3a'],
            [PINK, '#ffe3ea'],
          ]
        : [
            ['#ffd02e', '#fff0a0'],
            ['#e84a78', '#ff9ab5'],
          ];
    for (const k of [0, 1])
      ctx.part(
        (b) => {
          const r = rng(k * 7 + 2 + (ctx.v % 2));
          boat(b, 1.3, 0.4, k ? '#3f7f8a' : '#a8452f');
          for (let i = 0; i < 5; i++)
            for (const s of [-1, 1]) {
              b.cyl(s * 0.085, 0.08, 0.42 - i * 0.17, 0.055, 0.075, 0.09, 7, '#9c5a34', MAT.bare);
              bunch(b, r, s * 0.085, 0.25, 0.42 - i * 0.17, 0.1, cols[k], 9);
            }
          b.at(0, 0.07, -0.47, () => villager(b, r, { hat: true, arms: 0.8 }), { s: 0.9 });
          if (k) lamp(b, 0, 0.5, 0.56, 0.8);
        },
        (t) =>
          trs(
            k ? 0.29 : -0.29,
            WATER - 0.05 + puff(k, t) * 0.01,
            (k ? 0.16 : -0.12) + Math.sin(t * 0.25 + k * 2) * 0.1,
            k ? Math.PI + 0.08 : 0.06,
          ),
      );
    // and up on the bank, those that have been carried off already
    const r = ctx.r;
    for (let i = 0; i < 4; i++)
      if (ctx.v % 2) pot(m, r, -0.9, -0.5 + i * 0.3, '#ff9d1e', 1.1);
      else pot(m, r, -0.9, -0.5 + i * 0.3, i % 2 ? '#ffd02e' : '#ff6f8f', 1.1);
    someone(m, r, 0.9, 0, -1.5, { arms: 0.6 });
    ctx.light(0, 0, '#ffb068', 1.9, 0.9);
    ctx.top = 0.7;
  }),
  vquanho: across((m, ctx) => {
    // one boat sings a line and the other has to answer it
    const gold = ctx.v % 2;
    for (const k of [0, 1])
      ctx.part(
        (b) => {
          const r = rng(k * 19 + 6 + gold);
          boat(b, 1.2, 0.36, gold ? (k ? '#c98a1e' : '#2c7f6a') : k ? '#8f1f1c' : '#6b432c');
          for (let i = 0; i < 3; i++)
            b.at(
              i % 2 ? 0.05 : -0.05,
              0.06,
              0.32 - i * 0.24,
              () => {
                villager(b, r, { hat: false, arms: i === 1 ? 0.9 : 0.2 });
                if (k) return void b.cyl(0, 0.39, 0, 0.082, 0.082, 0.04, 10, '#2b211d', MAT.bare); // the men, in turbans
                b.cyl(0, 0.47, -0.02, 0.15, 0.15, 0.028, 14, '#c9a05a', MAT.bare); // the women, in hats as flat as a table
                b.cyl(0, 0.455, -0.02, 0.152, 0.152, 0.02, 14, '#8a5f2e', MAT.bare);
              },
              { ry: k ? -Math.PI / 2 : Math.PI / 2, s: 0.86 },
            );
          b.at(0, 0.06, -0.45, () => villager(b, r, { hat: true, arms: 1 }), { s: 0.8 });
          b.bar([0, 0.1, 0.52], [0, 0.56, 0.52], 0.02, '#8f1f1c', MAT.bare);
          if (gold) starLantern(b, 0, 0.5, 0.56, 0.12, '#ffb03c');
          else lamp(b, 0, 0.44, 0.56, 0.95);
        },
        (t) =>
          trs(
            k ? 0.32 : -0.32,
            WATER - 0.05 + puff(k, t) * 0.012,
            Math.sin(t * 0.3 + k) * 0.07,
            0,
            0,
            Math.sin(t * 1.1 + k) * 0.03,
          ),
      );
    for (const s of [-1, 1]) m.bar([s * 0.88, -0.1, -0.5], [s * 0.88, 0.96, -0.5], 0.04, '#8f1f1c', MAT.bare);
    string(m, [-0.88, 0.96, -0.5], [0.88, 0.96, -0.5], 6, 0.16, 0.8);
    ctx.light(0, 0, '#ffa252', 2.4, 1.4);
    ctx.top = 1;
  }),
};
function pick<T>(list: T[], r: Rand): T {
  return list[Math.floor(r() * list.length)];
}
Object.assign(MODELS, MORE);

// ---------- the second look ----------
const OTHER: Record<string, Model> = {
  // ---------- on level ground ----------
  vmarket: turned((m, ctx) => {
    // the old market: two long thatched roofs, and everything on the ground
    yard(m, ctx, '#bfa06c', 0.05);
    const { r } = ctx;
    for (const s of [-1, 1])
      m.at(0, 0, s * 0.42, () => {
        for (const x of [-0.6, 0, 0.6])
          for (const z of [-0.16, 0.16]) m.bar([x, 0, z], [x, 0.56, z], 0.045, '#7a5a3c', MAT.bare);
        thatch(m, 1.6, 0.66, 0.56, 0.3, '#b59252');
        for (let i = 0; i < 6; i++)
          basket(
            m,
            -0.56 + i * 0.22,
            s * 0.36 * (i % 2 ? 1 : 0.7),
            ['#f6942a', '#6fae3e', '#d8402c', '#ffd02e', '#fbf6e6', PINK][(i + (s > 0 ? 2 : 0)) % 6],
            1.05,
          );
      });
    for (const x of [-0.5, 0.1, 0.52]) someone(m, r, x, 0, x * 3, { hat: true, s: 0.86 });
    for (let i = 0; i < 3; i++) pot(m, r, -0.8 + i * 0.16, 0.02 + (i % 2) * 0.12, '#ffd02e', 0.9);
    lamp(m, 0, 0.44, 0.02, 0.9);
    ctx.light(0, 0, '#ffa050', 2.4, 1.2);
    ctx.top = 0.95;
  }),
  vred: turned((m, ctx) => {
    // a narrow house of two floors, whitewashed for the New Year, and red wherever it can be
    yard(m, ctx, '#a9a294', 0.08);
    const { r } = ctx,
      red = '#c4261c';
    m.at(0, 0, -0.36, () => {
      m.box(0, 0, 0.04, 1.06, 0.1, 0.86, '#8f887a', MAT.bare);
      m.box(0, 0.1, -0.06, 0.92, 1.12, 0.62, '#f6efdf', MAT.bare);
      roof(m, 1.2, 0.98, 1.22, 0.36, { col: '#8a3a26', curl: 0.14, n: 10 });
      m.box(0, 0.64, 0.34, 1, 0.045, 0.22, '#8f1f1c', MAT.bare);
      for (let i = 0; i < 9; i++)
        m.bar([-0.46 + i * 0.115, 0.68, 0.43], [-0.46 + i * 0.115, 0.84, 0.43], 0.02, red, MAT.bare);
      m.bar([-0.5, 0.85, 0.43], [0.5, 0.85, 0.43], 0.035, red, MAT.bare);
      for (const s of [-1, 1]) {
        m.box(s * 0.1, 0.1, 0.26, 0.19, 0.48, 0.03, red, MAT.bare);
        m.box(s * 0.1, 0.34, 0.28, 0.11, 0.11, 0.012, '#ffd257', MAT.bare);
        // the couplets, one on each side of the door
        m.box(s * 0.33, 0.14, 0.27, 0.13, 0.46, 0.02, '#e0261b', MAT.bare);
        for (let k = 0; k < 4; k++) m.box(s * 0.33, 0.17 + k * 0.105, 0.283, 0.06, 0.06, 0.01, '#ffd257', MAT.bare);
        m.at(s * 0.22, 0.78, 0.26, () => windowAt(m, r, 0.2, 0.26));
        for (const t of [-1, 1]) m.box(s * 0.22 + t * 0.15, 0.78, 0.265, 0.08, 0.26, 0.02, red, MAT.bare);
        lamp(m, s * 0.44, 0.48, 0.42, 1.1, RED);
      }
    });
    for (const s of [-1, 1]) {
      tree(m, r, s * 0.6, 0.42, 0.46, { leaf: '#4c8a3c', fruit: '#ff9d1e', y: 0.1 });
      m.cyl(s * 0.6, 0, 0.42, 0.09, 0.13, 0.17, 9, '#3a6ea0', MAT.bare);
    }
    someone(m, r, 0.14, 0.34, 0.3, { arms: 0.8 });
    ctx.light(0, 0.3, '#ff8a4a', 2.5, 1.35);
    ctx.top = 1.6;
  }),
  vlotus: (m, ctx) => {
    // white ones, out at the edges, and a jetty into the open water to pick them from
    field(m, ctx, { deep: true, rice: false });
    const { q } = ctx;
    ring(9, 0.58, (x, z, a, i) => {
      const y = 0.06 + (i % 3) * 0.05;
      m.cyl(x, y, z, 0.05, 0.16, 0.03, 10, i % 2 ? '#3f8a52' : '#2f7350', MAT.bare);
      if (i % 2) return;
      for (let k = 0; k < 8; k++) {
        const c = (k / 8) * TAU,
          at = (v: number, o: number, h: number): V3 => [x + Math.cos(v) * o, y + 0.1 + h, z + Math.sin(v) * o];
        m.quad(
          [x, y + 0.08, z],
          at(c - 0.34, 0.1, 0.04),
          at(c, 0.18, 0.13),
          at(c + 0.34, 0.1, 0.04),
          k % 2 ? '#ffffff' : '#ffe9f0',
          MAT.bare,
        );
      }
      m.cyl(x, y + 0.09, z, 0.02, 0.04, 0.05, 8, '#ffd257', MAT.bare);
    });
    for (let i = 0; i < 7; i++)
      m.box(0, 0.14, 0.78 - i * 0.12, 0.34, 0.03, 0.1, i % 2 ? '#a9793f' : '#8f6434', MAT.bare);
    for (const s of [-1, 1])
      for (const z of [0.1, 0.7]) m.bar([s * 0.15, -0.1, z], [s * 0.15, 0.26, z], 0.035, CANE, MAT.bare);
    someone(m, q, 0, 0.16, Math.PI, { y: 0.17, arms: 0.8, hat: true });
    basket(m, 0.08, 0.46, '#ffffff', 0.9, 0.17);
    ctx.top = 0.6;
  },
  vstars: turned((m, ctx) => {
    // the biggest one that they have ever made, and everybody small has come to walk behind it
    yard(m, ctx, '#9c8f7a', 0.05);
    const { r } = ctx,
      cols = ['#ffb52e', '#3fbf7a', '#4f8fff', '#ff6aa8'];
    for (const s of [-1, 1]) m.bar([s * 0.3, 0, -0.4], [s * 0.05, 1.1, -0.3], 0.045, BAMBOO, MAT.bare);
    m.bar([0, 0, -0.66], [0, 1.1, -0.3], 0.045, BAMBOO, MAT.bare);
    starLantern(m, 0, 0.92, -0.2, 0.56, ctx.v % 4 === 1 ? '#ff3a2a' : '#ffb52e');
    ring(
      4,
      0.66,
      (x, z, a, i) => {
        someone(m, r, x, z, i - 1.5, { s: 0.68, arms: 1 });
        m.bar([x, 0.22, z + 0.08], [x, 0.56, z + 0.22], 0.016, CANE, MAT.bare);
        starLantern(m, x, 0.5, z + 0.26, 0.1, cols[i]);
      },
      0.35,
    );
    ctx.light(0, 0.1, '#ffa050', 2.7, 1.5);
    ctx.top = 1.5;
  }),
  vbuffalo: (m, ctx) => {
    // down at the stubble end, with a haystack to lean on and bananas behind
    field(m, ctx, { cols: ['#d9b45a', '#b9a04e'], tall: 0.55, skip: (x, z) => Math.hypot(x, z) < 0.66 });
    const { q } = ctx;
    m.ball(0, 0, 0, 0.56, '#a9a050', MAT.bare, 0, 12, 0.22);
    m.at(-0.56, 0.05, -0.5, () => {
      m.lathe(
        [
          [0.24, 0],
          [0.3, 0.22],
          [0.22, 0.5],
          [0.04, 0.78],
        ],
        11,
        '#d9b04c',
        MAT.bare,
      );
      m.bar([0, 0.6, 0], [0, 0.94, 0], 0.03, WOOD, MAT.bare);
    });
    m.at(0.6, 0.05, -0.56, () => banana(m, q, 0, 0, 0.95));
    m.at(0.38, 0.05, -0.66, () => banana(m, q, 0, 0, 0.7));
    ctx.top = 1.1;
  },
  vneu: (m, ctx) => {
    // painted red and gold, with a carp made of cloth swimming in the wind
    yard(m, ctx, '#b98a5c', 0.3);
    let p: V3 = [0, 0, 0];
    for (let i = 1; i <= 14; i++) {
      const n: V3 = [(i / 14) ** 4 * 0.3, (i / 14) * 2.9, 0];
      m.bar(p, n, 0.085 - i * 0.003, i % 2 ? RED : '#ffd257', MAT.bare);
      p = n;
    }
    m.cyl(0, 0, 0, 0.34, 0.28, 0.14, 8, STONE, MAT.bare);
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9;
      m.tri(
        p,
        [p[0] + Math.cos(a) * 0.3, p[1] + 0.16, Math.sin(a) * 0.3],
        [p[0] + Math.cos(a + 0.4) * 0.22, p[1] - 0.08, Math.sin(a + 0.4) * 0.22],
        LEAF,
        MAT.bare,
      );
    }
    for (let k = 0; k < 2; k++)
      ctx.part(
        (b) => {
          const c = k ? '#ff8a2c' : '#e0261b';
          for (let i = 0; i < 6; i++) {
            const w = [0.05, 0.095, 0.1, 0.085, 0.06, 0.03][i];
            b.ball(0, 0, 0.1 + i * 0.13, w, i % 2 ? c : mix(c, '#ffffff', 0.35), MAT.bare, 0, 8, 1.1);
          }
          for (const s of [-1, 1]) {
            b.tri([0, 0, 0.78], [0, s * 0.17, 1.0], [0, 0, 0.9], '#ffd257', MAT.bare);
            b.gem(s * 0.06, 0.03, 0.14, 0.022, DARK, MAT.bare);
          }
        },
        (t) => trs(0.12, 2.35 - k * 0.5, 0, 1.1 + k * 0.5 + Math.sin(t * 0.8 + k) * 0.35, Math.sin(t * 2 + k) * 0.12),
      );
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      m.bar([0, 1.5, 0], [Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66], 0.014, '#e9d6ae', MAT.bare);
      for (let k = 1; k < 5; k++) {
        const f = k / 5.5;
        m.tri(
          [Math.cos(a) * 0.66 * f, 1.5 * (1 - f), Math.sin(a) * 0.66 * f],
          [Math.cos(a) * 0.66 * (f + 0.07), 1.5 * (1 - f - 0.07), Math.sin(a) * 0.66 * (f + 0.07)],
          [Math.cos(a) * 0.66 * f, 1.5 * (1 - f) - 0.17, Math.sin(a) * 0.66 * f],
          ['#ffd02e', '#3f9f7a', '#4f7fd0', '#e0261b'][(i + k) % 4],
          MAT.bare,
        );
      }
    }
    lamp(m, 0.24, 2.66, 0, 1.3);
    ctx.light(0.2, 0, '#ff8a4a', 2.3, 1.2);
    ctx.top = 2.9;
  },
  vbanhchung: turned((m, ctx) => {
    // indoors, or nearly: a thatched kitchen with two drums on the boil
    yard(m, ctx, '#a67c4c', 0.12);
    m.at(0, 0, -0.22, () => {
      posts(m, 0.62, 0.36, 0.72, 0.06, WOOD);
      m.box(0, 0, -0.36, 1.24, 0.72, 0.03, '#b98d52', MAT.bare);
      thatch(m, 1.66, 1.12, 0.74, 0.5);
    });
    fire(m, ctx, 0, 0, 0.16);
    for (const s of [-1, 1]) {
      m.cyl(s * 0.27, 0.2, 0, 0.17, 0.17, 0.4, 12, s > 0 ? '#3f6f8a' : '#7a3a2a', MAT.metal);
      m.cyl(s * 0.27, 0.59, 0, 0.185, 0.185, 0.025, 12, '#a8aeb5', MAT.metal);
      m.box(s * 0.27, 0, 0, 0.3, 0.2, 0.08, '#8b5a3c', MAT.bare);
    }
    // the first ones out, hung in pairs to drip
    for (const s of [-1, 1]) m.bar([s * 0.5, 0, 0.6], [s * 0.5, 0.5, 0.6], 0.035, CANE, MAT.bare);
    m.bar([-0.54, 0.5, 0.6], [0.54, 0.5, 0.6], 0.03, CANE, MAT.bare);
    for (let i = 0; i < 6; i++) {
      const x = -0.4 + i * 0.16;
      m.bar([x, 0.5, 0.6], [x, 0.38, 0.6], 0.01, TRIM, MAT.bare);
      m.box(x, 0.24, 0.6, 0.13, 0.14, 0.09, i % 2 ? '#4c8a3c' : '#5f9f4a', MAT.bare);
      m.box(x, 0.24, 0.6, 0.02, 0.145, 0.095, '#e0cfa2', MAT.bare);
    }
    jar(m, 0.74, 0.34, 1.3);
    ctx.smoke(0, 0.7, 0, 'steam');
    ctx.top = 1.2;
  }),
  vpuppets: turned((m, ctx) => {
    // a stage of bamboo and thatch: a unicorn, two farmers and a boat rather than dragons
    field(m, ctx, { deep: true, rice: false });
    m.at(0, 0, -0.5, () => {
      posts(m, 0.6, 0.14, 0.84, 0.055, BAMBOO);
      for (let i = 0; i < 11; i++)
        m.box(-0.5 + i * 0.1, 0.18, 0, 0.085, 0.62, 0.02, i % 2 ? '#2f8f83' : '#3fa596', MAT.cloth);
      thatch(m, 1.62, 0.76, 0.84, 0.48);
      for (const s of [-1, 1]) silk(m, s * 0.4, 0.62, 0.26, 1, '#ffb03c');
    });
    for (let k = 0; k < 4; k++)
      ctx.part(
        (b) => {
          if (k < 2) {
            boat(b, 0.5, 0.18, k ? '#d8342a' : '#2f6fa8');
            for (const z of [-0.1, 0.1])
              b.at(0, 0.02, z, () => villager(b, rng(k * 3 + 1), { hat: !k, arms: 0.9 }), { s: 0.56 });
            return;
          }
          b.at(0, 0, 0, () => villager(b, rng(k * 5), { hat: true, arms: 1 }), { s: 0.7 });
        },
        (t) => {
          const a = t * 0.5 + k * 1.57;
          return trs(
            Math.cos(a) * 0.48,
            0.03 + Math.sin(t * 2 + k) * 0.02,
            0.22 + Math.sin(a) * 0.26,
            -a,
            0,
            Math.sin(t * 2.4 + k) * 0.1,
          );
        },
      );
    ctx.light(0, 0.1, '#ffb050', 2.2, 1.2);
    ctx.top = 1.3;
  }),
  vpagoda: turned((m, ctx) => {
    // long and low: three roofs behind one another, white frangipani, and stone stupas for those who kept it before
    yard(m, ctx, '#bfae86', 0.06);
    const { q } = ctx;
    for (const [z, w, y] of [
      [-0.52, 1.0, 0.2],
      [-0.12, 1.3, 0],
    ]) {
      m.at(0, y * 0.6, z, () => {
        m.box(0, 0, 0, w, 0.56 + y * 0.6, 0.44, '#e6b552', MAT.bare);
        for (let i = -1; i < 2; i++)
          m.box(
            i * w * 0.3,
            0.1,
            0.225,
            w * 0.17,
            0.42,
            0.02,
            i ? '#7a3a22' : '#ffbe68',
            i ? MAT.bare : MAT.window,
            0.3,
          );
        roof(m, w + 0.4, 0.84, 0.54 + y * 0.6, 0.38, { col: '#8a4632', curl: 0.24, hip: 0.18 });
      });
    }
    for (const s of [-1, 1]) {
      m.at(s * 0.68, 0, 0.3, () => {
        m.box(0, 0, 0, 0.22, 0.2, 0.22, '#b9b3a4', MAT.bare);
        m.box(0, 0.2, 0, 0.17, 0.16, 0.17, '#a9a294', MAT.bare);
        m.lathe(
          [
            [0.11, 0.36],
            [0.09, 0.48],
            [0.02, 0.58],
            [0, 0.7],
          ],
          8,
          '#c9c3b4',
          MAT.bare,
        );
      });
      tree(m, q, s * 0.36, 0.56, 0.5, { leaf: '#6f9a4a', dots: '#ffffff' });
      lamp(m, s * 0.5, 0.44, 0.2, 0.8);
    }
    m.cyl(0, 0, 0.5, 0.11, 0.15, 0.22, 9, '#9c7a34', MAT.metal);
    ctx.smoke(0, 0.35, 0.5, 'smoke');
    ctx.light(0, 0.3, '#ffb060', 2.1, 1.1);
    ctx.top = 1.2;
  }),
  vcauseway: (m, ctx) => {
    // the same field a few weeks on: ripe, half of it cut, and drying where you walk
    const clear = (x: number, z: number, room: number) =>
      ctx.track.every((t) => t.every((p) => Math.hypot(p[0] - x, p[1] - z) > room));
    field(
      m,
      { ...ctx, sides: ctx.sides },
      { cols: ['#f0c040', '#d9a63a'], tall: 1.25, skip: (x, z) => !clear(x, z, 0.52) },
    );
    ctx.poly.forEach((p) => {
      const [x, z] = p.map((v) => v * 0.56);
      if (!clear(x, z, 0.5)) return;
      for (const [u, v] of [
        [0, 0],
        [0.17, 0.05],
        [0.06, 0.16],
      ]) {
        m.cyl(x + u, 0.05, z + v, 0.1, 0.045, 0.17, 7, '#d9a63a', MAT.bare);
        m.cyl(x + u, 0.22, z + v, 0.045, 0.13, 0.17, 7, '#f3c94c', MAT.bare);
      }
    });
    m.at(0, 0.07, 0, () => road(m, ctx));
    ctx.top = 0.45;
  },
  vgate: (m, ctx) => {
    // the oldest gate: one arch of bare brick, and a tree that has grown into it
    road(m, ctx);
    const t = ctx.track[0],
      p = t ? along(t, 0.5) : { x: 0, z: 0, ry: 0 },
      { q } = ctx;
    m.at(
      p.x,
      0,
      p.z,
      () => {
        for (const s of [-1, 1])
          for (let i = 0; i < 8; i++)
            m.box(s * 0.66, i * 0.17, 0, 0.38 - (i % 2) * 0.02, 0.17, 0.46, i % 3 ? '#a8674a' : '#8f5a42', MAT.bare);
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * Math.PI;
          m.at(
            Math.cos(a) * 0.58,
            1.02 + Math.sin(a) * 0.48,
            0,
            () => m.box(0, -0.1, 0, 0.2, 0.2, 0.46, i % 2 ? '#a8674a' : '#94604a', MAT.bare),
            { rz: a - Math.PI / 2 },
          );
        }
        m.box(0, 1.5, 0, 1.74, 0.26, 0.46, '#9a6248', MAT.bare);
        for (const e of [-1, 1]) m.box(0, 1.53, e * 0.235, 0.62, 0.19, 0.02, '#e9dcc0', MAT.bare);
        roof(m, 1.9, 0.74, 1.76, 0.26, { col: MOSS, curl: 0.1 });
        // roots down one side, and the crown over the roof
        for (let i = 0; i < 6; i++)
          m.bar([0.66 + (i - 2.5) * 0.07, 1.9, 0.24], [0.6 + (i - 2.5) * 0.11, 0, 0.3], 0.035, '#8a6a4c', MAT.bare);
        for (let i = 0; i < 6; i++)
          m.ball(
            0.66 + (q() - 0.5) * 0.6,
            2.15 + q() * 0.35,
            (q() - 0.5) * 0.5,
            0.26,
            mix('#3f7f3a', LEAF, q()),
            MAT.bare,
            0,
            8,
            0.8,
          );
        for (let i = 0; i < 7; i++) m.ball(-0.85 + q() * 0.3, q() * 1.2, 0.24, 0.05, MOSS, MAT.bare, 0, 6, 0.6);
        for (const s of [-1, 1]) lamp(m, s * 0.36, 1.1, 0.3, 1.1);
      },
      { ry: p.ry },
    );
    ctx.light(p.x, p.z, '#ff9a50', 2.2, 1.1);
    ctx.top = 2.5;
  },

  // ---------- the hill ----------
  vsteps: uphill((m, ctx) => {
    // no gate here: a shrine under a pine, flags, and bamboo to hold on to
    ledge(m, ctx, 0.95, 0.9, '#a58f68');
    stairs(m, ctx, 0.4, 16, 0.38, 1.2);
    m.at(-0.22, 0.04, -0.14, () => {
      m.box(0, 0, 0, 0.32, 0.22, 0.28, STONE, MAT.bare);
      m.box(0, 0.22, -0.03, 0.24, 0.22, 0.18, '#e6b552', MAT.bare);
      m.box(0, 0.24, 0.065, 0.12, 0.15, 0.01, '#ffd68a', MAT.window, 0);
      roof(m, 0.44, 0.38, 0.43, 0.17, { col: '#8a4632', curl: 0.07, n: 6 });
    });
    tree(m, ctx.q, 0.3, -0.24, 0.9, { leaf: '#3f7f45' });
    ['#ffd02e', '#3f7fb0', '#e0261b', '#2f8f83'].forEach((c, i) => {
      const x = i % 2 ? 0.36 : -0.36,
        z = i > 1 ? 0.36 : 0.12;
      m.bar([x, 0, z], [x, 0.86, z], 0.026, BAMBOO, MAT.bare);
      m.quad([x, 0.84, z], [x, 0.5, z], [x + 0.16, 0.54, z], [x + 0.16, 0.8, z], c, MAT.bare);
    });
    for (const s of [-1, 1]) silk(m, s * 0.24, 0.62, 0.4, 0.9, '#ffb03c');
    ctx.light(0, 0.4, '#ffae5c', 1.9, 1);
    ctx.top = 1;
  }),
  vhilltemple: uphill((m, ctx) => {
    // half of it is a cave: a front of yellow plaster, and lamps going back into the rock
    ledge(m, ctx, 1.7, 1.45, '#a59d8c');
    stairs(m, ctx, 0.4, 14, 0.66, 1.2);
    if (!ctx.spring)
      for (const [x, z, w, h] of [
        [-0.42, -0.5, 0.48, 1.3],
        [0.36, -0.52, 0.52, 1.6],
        [0, -0.62, 0.4, 1.9],
      ])
        m.cyl(x, -0.1, z, w, w * 0.3, h, 7, mix('#8d8a80', '#6f6d66', h - 1.1), MAT.bare);
    m.at(0, 0.03, -0.12, () => {
      m.box(0, 0, 0, 1.06, 0.72, 0.3, '#efc562', MAT.bare);
      for (const s of [-1, 1]) m.box(s * 0.5, 0, 0.02, 0.12, 0.86, 0.36, '#e0a93e', MAT.bare);
      m.at(0, 0.36, 0.13, () => windowAt(m, rng(3), 0.3, 0.5, { arch: true, cross: false, glow: 0.2 }));
      roof(m, 1.24, 0.5, 0.72, 0.2, { col: '#7a4634', curl: 0.14, n: 8 });
      for (const s of [-1, 1]) silk(m, s * 0.34, 0.48, 0.28, 0.95, '#ff6a3a');
    });
    for (const s of [-1, 1]) {
      lion(m, s * 0.56, 0.48, 0);
      tree(m, ctx.q, s * 0.74, 0.14, 0.45, { leaf: PINK, dots: '#fff2f4' });
    }
    m.cyl(0, 0.045, 0.4, 0.1, 0.14, 0.2, 9, '#9c7a34', MAT.metal);
    ctx.smoke(0, 0.35, 0.4, 'smoke');
    ctx.light(0, 0.4, '#ffa050', 2.4, 1.3);
    ctx.top = 1.8;
  }),
  vtea: uphill((m, ctx) => {
    // old trees rather than hedges, and a hut for drying the leaves
    const { q } = ctx;
    sown(ctx, 4, (x, y, z, i, k) => {
      if (i > 1 && k > 1 && !ctx.spring) return;
      m.bar([x, y - 0.05, z], [x + 0.02, y + 0.26, z], 0.04, '#a8a08c', MAT.bare);
      for (let j = 0; j < 4; j++)
        m.ball(
          x + (q() - 0.5) * 0.2,
          y + 0.3 + q() * 0.12,
          z + (q() - 0.5) * 0.2,
          0.12,
          mix('#2f6b38', '#5d9a44', q()),
          MAT.bare,
          0,
          7,
          0.75,
        );
    });
    if (!ctx.spring) {
      const a = ctx.aim.ry,
        y = ctx.ground(0.38 * Math.cos(a) + 0.38 * Math.sin(a), 0.38 * Math.cos(a) - 0.38 * Math.sin(a));
      m.at(0.38, y, 0.38, () => {
        posts(m, 0.24, 0.2, 0.62, 0.045, WOOD, -0.3);
        m.box(0, 0.06, 0, 0.56, 0.04, 0.48, '#a9784a', MAT.bare);
        m.box(0, 0.1, -0.1, 0.46, 0.24, 0.22, '#b98d52', MAT.bare);
        gable(m, 0.78, 0.66, 0.33, 0.24, '#6f6a5c', '#a9844a', 6);
        for (const x of [-0.14, 0.12]) m.cyl(x, 0.1, 0.13, 0.09, 0.1, 0.02, 10, '#5d7a34', MAT.bare);
      });
    }
    ctx.top = 0.65;
  }),
  vnemcon: uphill((m, ctx) => {
    // the same game with a taller pole and a sun for a hoop, and a house on legs to watch it from
    ledge(m, ctx, 1.55, 1.3, '#b08a5a');
    const { r } = ctx;
    let p: V3 = [0.2, 0, 0];
    for (let i = 1; i <= 8; i++) {
      const n: V3 = [0.2, i * 0.27, 0];
      m.bar(p, n, 0.05, i % 2 ? '#f6f2e8' : '#e0261b', MAT.bare);
      p = n;
    }
    m.at(0.2, 2.32, 0, () =>
      ring(18, 0.2, (x, y, a, i) => {
        const b = a + TAU / 18;
        m.bar([x, y, 0], [Math.cos(b) * 0.2, Math.sin(b) * 0.2, 0], 0.035, '#ffd02e', MAT.bare);
        if (i % 2)
          m.tri([x, y, 0], [Math.cos(b) * 0.2, Math.sin(b) * 0.2, 0], [x * 1.5, y * 1.5, 0], '#ff8a2c', MAT.bare);
      }),
    );
    m.at(-0.54, 0.04, -0.2, () => {
      posts(m, 0.18, 0.28, 0.3, 0.045, WOOD);
      m.box(0, 0.28, 0, 0.46, 0.04, 0.68, '#a9784a', MAT.bare);
      m.box(-0.05, 0.32, 0, 0.3, 0.26, 0.5, '#c9a468', MAT.bare);
      m.at(0, 0, 0, () => thatch(m, 0.84, 0.62, 0.56, 0.3), { ry: Math.PI / 2 });
    });
    for (const s of [-1, 1]) {
      hillfolk(m, r, 0.06, s * 0.5, s > 0 ? Math.PI : 0, { arms: 1 });
      hillfolk(m, r, 0.34, s * 0.52, s > 0 ? Math.PI : 0);
      hillfolk(m, r, 0.58, s * 0.44, s > 0 ? 3.4 : -0.3, { s: 0.66 });
    }
    ctx.part(
      (b) => {
        b.ball(0, 0, 0, 0.055, '#3f9f7a', MAT.bare, 0, 8);
        for (let i = 0; i < 5; i++)
          b.box(0, -0.02, -0.08 - i * 0.065, 0.045, 0.03, 0.05, i % 2 ? RED : '#ffd257', MAT.bare);
      },
      (t) => {
        const u = (t * 0.4) % 2,
          f = u % 1,
          s = u < 1 ? 1 : -1;
        return trs(0.2, 0.3 + Math.sin(f * Math.PI) * 2, s * (-0.5 + f), s > 0 ? 0 : Math.PI, -(0.5 - f) * 2.4);
      },
    );
    ctx.light(0, 0, '#ffa860', 1.8, 0.9);
    ctx.top = 2.5;
  }),
  vcloud: uphill((m, ctx) => {
    // one big house on legs, roofed with shingles, and the clouds come right up to the ladder
    ledge(m, ctx, 1.7, 1.45, '#9c8a62');
    const { q, r } = ctx;
    m.at(0, 0.03, -0.14, () => {
      for (const x of [-0.5, 0, 0.5])
        for (const z of [-0.26, 0.26]) m.bar([x, 0, z], [x, 0.36, z], 0.06, '#5a3a24', MAT.bare);
      m.box(0, 0.34, 0, 1.24, 0.05, 0.76, '#a9784a', MAT.bare);
      m.box(0, 0.39, -0.06, 1.04, 0.38, 0.5, '#7a5030', MAT.bare);
      for (const x of [-0.34, 0.34]) m.box(x, 0.46, 0.2, 0.17, 0.18, 0.02, '#ffbe68', MAT.window, 0.3);
      m.box(0, 0.39, 0.2, 0.18, 0.32, 0.02, '#3f2818', MAT.bare);
      gable(m, 1.5, 1.04, 0.74, 0.48, '#8d8f8a', '#7a5030', 12);
      for (let i = 0; i < 4; i++) m.box(0.2, i * 0.09, 0.56 - i * 0.05, 0.2, 0.03, 0.07, '#8a5a34', MAT.bare);
      for (let i = 0; i < 9; i++)
        m.cyl(
          -0.5 + i * 0.12,
          0.66 - (i % 2) * 0.03,
          0.26,
          0.02,
          0.035,
          0.1,
          5,
          i % 2 ? '#ffc93a' : '#d8402c',
          MAT.bare,
        );
    });
    hillfolk(m, r, -0.5, 0.46, 0.4);
    if (!ctx.spring) tree(m, q, 0.72, 0.3, 0.6, { y: -0.05, leaf: PINK, dots: '#fff2f4' });
    ctx.smoke(0.3, 1.2, -0.14, 'smoke');
    for (let i = 0; i < 8; i++)
      ctx.part(
        (b) => {
          for (let k = 0; k < 4; k++)
            b.ball(
              (k - 1.5) * 0.18,
              (k % 2) * 0.06,
              (k % 3) * 0.05,
              0.16 + (k % 2) * 0.06,
              i % 2 ? '#fdeee6' : '#f4f6fa',
              MAT.bare,
              0,
              8,
              0.6,
            );
        },
        (t) => {
          const a = (i / 8) * TAU - t * 0.04;
          return trs(
            Math.cos(a) * 1,
            -0.16 + Math.sin(t * 0.4 + i) * 0.05,
            Math.sin(a) * 0.92,
            -a + Math.PI / 2,
            0,
            0,
            0.9 + (i % 3) * 0.2,
          );
        },
      );
    ctx.light(0, 0.3, '#ffb868', 2, 1);
    ctx.top = 1.3;
  }),
  vrong: uphill((m, ctx) => {
    // a longhouse: as long as the family, and it gets longer
    ledge(m, ctx, 1.75, 1.15, '#9a7f52');
    const { r, q } = ctx,
      L = ctx.spring ? 1.2 : 1.6;
    for (let i = 0; i < 6; i++)
      for (const z of [-0.24, 0.24])
        m.cyl((i / 5 - 0.5) * L * 0.94, 0, z - 0.1, 0.045, 0.045, 0.3, 7, '#5a3a24', MAT.bare);
    m.box(0, 0.28, -0.1, L, 0.05, 0.64, '#a9784a', MAT.bare);
    m.box(0, 0.33, -0.12, L * 0.92, 0.3, 0.46, '#b98d52', MAT.bare);
    for (let i = 0; i < 5; i++)
      m.box((i / 4 - 0.5) * L * 0.72, 0.41, 0.115, 0.1, 0.15, 0.02, '#ffbe68', MAT.window, 0.2);
    m.at(0, 0, -0.1, () => {
      gable(m, L + 0.26, 0.92, 0.6, 0.5, '#a5823c', '#8a6a34', 14);
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          m.bar([s * (L / 2 + 0.13), 1.1, 0], [s * (L / 2 + 0.2), 1.3, e * 0.12], 0.035, '#6b432c', MAT.bare);
    });
    // the ladder is a single log, with a moon cut into the top of it
    m.bar([-0.3, 0.02, 0.5], [-0.3, 0.36, 0.22], 0.12, '#8a5a34', MAT.bare);
    for (let i = 0; i < 4; i++) m.box(-0.3, 0.06 + i * 0.08, 0.47 - i * 0.07, 0.13, 0.03, 0.05, '#5a3a24', MAT.bare);
    jar(m, 0.3, 0.42, 1.2);
    jar(m, 0.5, 0.4, 1);
    hillfolk(m, r, 0.02, 0.44, 0.3);
    if (!ctx.spring) clump(m, q, 0.8, -0.44, -0.1, 0.4, 3);
    ctx.light(0, 0.3, '#ffae5c', 2.1, 1);
    ctx.top = 1.3;
  }),

  // ---------- the river ----------
  vnets: across((m, ctx) => {
    // thrown by hand: it opens like a flower, and comes down around the fish
    ctx.part(
      (b) => {
        boat(b, 1.15, 0.34, '#4a5a4a');
        b.at(0, 0.07, 0.06, () => villager(b, rng(14), { hat: true, arms: 1 }), { ry: 1.2, s: 1 });
        b.at(0, 0.07, -0.38, () => villager(b, rng(22), { hat: true, arms: 0.6 }), { s: 0.9 });
        basket(b, 0, 0.34, '#9fb2ba', 0.95, 0.07);
      },
      (t) => trs(-0.34, WATER - 0.05 + Math.sin(t * 1.2) * 0.01, 0, 0),
    );
    ctx.part(
      (b) => {
        const n = 14;
        for (let i = 0; i < n; i++) {
          const [a, c] = [(i / n) * TAU, ((i + 1) / n) * TAU];
          b.bar([0, 0.2, 0], [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], 0.009, '#f3ead6', MAT.bare);
          for (const k of [0.5, 0.78, 1])
            b.bar(
              [Math.cos(a) * 0.42 * k, 0.2 * (1 - k), Math.sin(a) * 0.42 * k],
              [Math.cos(c) * 0.42 * k, 0.2 * (1 - k), Math.sin(c) * 0.42 * k],
              k === 1 ? 0.02 : 0.009,
              k === 1 ? '#8f959d' : '#f3ead6',
              MAT.bare,
            );
        }
      },
      (t) => {
        const u = (t * 0.16) % 1,
          f = Math.min(1, u * 4), // out, down, and slowly in again
          k = u < 0.25 ? 0.2 + f * 0.8 : 1 - (u - 0.25) * 1.05;
        return trs(-0.1 + f * 0.36, WATER + 0.02 + Math.sin(f * Math.PI) * 0.6, 0.05, t * 0.1, 0, 0, Math.max(0.2, k));
      },
    );
    for (let i = 0; i < 4; i++) {
      // and a fence of stakes along the far bank, for those that got away
      m.bar([0.86, -0.4, -0.6 + i * 0.4], [0.84, 0.3, -0.58 + i * 0.4], 0.035, BAMBOO, MAT.bare);
      if (i < 3)
        m.quad(
          [0.86, 0.16, -0.6 + i * 0.4],
          [0.86, 0.16, -0.2 + i * 0.4],
          [0.86, -0.2, -0.2 + i * 0.4],
          [0.86, -0.2, -0.6 + i * 0.4],
          '#c9b98a',
          MAT.bare,
        );
    }
    ctx.top = 0.9;
  }),
  vriverlanterns: across((m, ctx) => {
    // big ones, in the shape of lotus flowers, and somebody kneeling on the bank to let them go
    for (let i = 0; i < 6; i++)
      ctx.part(
        (b) => {
          const c = i % 2 ? '#ff7aa0' : '#ff9ab5';
          for (const [n, out, up] of [
            [8, 0.17, 0.08],
            [6, 0.11, 0.14],
          ])
            ring(n, 1, (x, z, a) => {
              const e = a + TAU / n;
              b.tri(
                [x * 0.05, 0, z * 0.05],
                [Math.cos(e) * 0.05, 0, Math.sin(e) * 0.05],
                [Math.cos(a + Math.PI / n) * out, up, Math.sin(a + Math.PI / n) * out],
                n === 8 ? c : '#ffd9e4',
                MAT.bulb,
              );
            });
          b.gem(0, 0.1, 0, 0.045, '#ffe08a', MAT.bulb);
          b.cyl(0, -0.015, 0, 0.19, 0.19, 0.015, 10, '#3f8f4a', MAT.bare);
        },
        (t) =>
          trs(
            ((i % 3) - 1) * 0.36,
            WATER + 0.01 + puff(i, t) * 0.008,
            ((((i * 0.29 + t * 0.03) % 1) + 1) % 1) * 1.6 - 0.8,
            t * 0.15 + i,
            0,
            0,
            1.1,
          ),
      );
    landing(m, -1, 0.1);
    someone(m, ctx.r, -0.72, 0.14, 1.57, { y: 0.06, arms: 0.9 });
    someone(m, ctx.r, 0.9, -0.3, -1.4, { arms: 0.3, s: 0.66 });
    for (const z of [-0.45, 0.6]) {
      m.bar([-0.88, -0.05, z], [-0.88, 0.7, z], 0.035, CANE, MAT.bare);
      silk(m, -0.84, 0.56, z, 1, '#ffb03c');
    }
    ctx.light(0, 0, '#ff9fa0', 2.3, 1.4);
    ctx.top = 0.8;
  }),
  vfloating: across((m, ctx) => {
    // bigger boats that people live on, tied up side by side, each with a pole that says what it sells
    for (const k of [0, 1, 2])
      ctx.part(
        (b) => {
          const r = rng(k * 5 + 8);
          boat(b, k === 2 ? 0.7 : 1.15, k === 2 ? 0.24 : 0.42, ['#2c6f7f', '#b3402f', '#8a5a34'][k]);
          for (const s of [-1, 1]) b.ball(s * 0.07, 0.17, k === 2 ? 0.29 : 0.5, 0.024, TRIM, MAT.bare, 0, 6); // it has eyes
          if (k === 2) {
            b.at(0, 0.06, -0.14, () => villager(b, r, { hat: true, arms: 0.9 }), { s: 0.84 });
            b.cyl(0, 0.07, 0.12, 0.07, 0.09, 0.09, 9, '#8f959d', MAT.metal);
            return;
          }
          hood(b, -0.16, 0.2, 0.5, k ? '#b98d48' : '#8f9aa2');
          for (let i = 0; i < 9; i++)
            b.ball(
              ((i % 3) - 1) * 0.1,
              0.13 + (i > 5 ? 0.07 : 0),
              0.18 + Math.floor((i % 6) / 3) * 0.11,
              0.06,
              k ? '#7fae3e' : i % 2 ? '#f6942a' : '#ffbf3a',
              MAT.bare,
              0,
              7,
            );
          b.bar([0.12, 0.1, 0.42], [0.12, 1.0, 0.42], 0.022, CANE, MAT.bare);
          b.ball(0.12, 0.92, 0.42, 0.065, k ? '#7fae3e' : '#f6942a', MAT.bare, 0, 7);
          b.ball(0.12, 0.79, 0.42, 0.055, k ? '#4c8a3c' : '#ffbf3a', MAT.bare, 0, 7);
          b.at(0, 0.07, 0.08, () => villager(b, r, { hat: false, arms: 0.5 }), { s: 0.82 });
        },
        (t) =>
          trs(
            [-0.38, 0.1, 0.5][k],
            WATER - 0.05 + puff(k, t) * 0.01,
            [-0.1, 0.12, -0.2][k] + Math.sin(t * 0.3 + k) * 0.02 + (k === 2 ? Math.sin(t * 0.2) * 0.2 : 0),
            k === 2 ? 0.1 : 0.03 * (k ? -1 : 1),
          ),
      );
    ctx.light(0, 0, '#ffa860', 2.1, 0.9);
    ctx.top = 0.95;
  }),
  vtiledbridge: across((m, ctx) => {
    // the one with a temple on its back: pink walls, a long roof of old tiles, and no nails in it
    const y = deck(m, 1.06, 0.66, 0.16, '#9c6a44', 16);
    for (const u of [-0.6, 0, 0.6]) {
      m.box(u, -0.62, 0, 0.17, 0.66, 0.6, '#9d978a', MAT.bare);
      if (u < 0.5) m.at(u + 0.3, -0.12, 0, () => m.box(0, 0, 0, 0.44, 0.13, 0.58, '#b3aea4', MAT.bare));
    }
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        m.box(s * 0.84, y(0.8), e * 0.3, 0.26, 0.6, 0.06, '#d98a7a', MAT.bare);
        m.box(s * 0.2, y(0.2), e * 0.3, 0.08, 0.66, 0.05, '#7a3a2a', MAT.bare);
        m.box(s * 0.46, y(0.4), e * 0.3, 0.52, 0.2, 0.03, '#8f4a34', MAT.bare);
      }
    for (const s of [-1, 1])
      m.at(s * 0.84, 0.02, 0, () => roof(m, 0.52, 0.98, 0.7, 0.3, { col: '#8a5a48', curl: 0.12, n: 6 }));
    roof(m, 1.32, 1.0, 0.86, 0.4, { col: '#94604a', curl: 0.16 });
    m.at(0, 0.1, -0.44, () => {
      m.box(0, 0, 0, 0.44, 0.58, 0.24, '#d98a7a', MAT.bare);
      roof(m, 0.64, 0.46, 0.56, 0.2, { col: '#8a5a48', curl: 0.08, n: 6 });
    });
    for (const x of [-0.34, 0.34])
      for (const z of [-0.36, 0.36]) silk(m, x, 0.66, z, 0.85, x < 0 ? '#ff6a3a' : '#ffb03c');
    ctx.light(0, 0, '#ff9f5a', 2.2, 1.2);
    ctx.top = 1.3;
  }),
  vdragonboat: across((m, ctx) => {
    // the king's own, once: a pavilion on two hulls, blue and gold, with a phoenix in front
    ctx.part(
      (b) => {
        for (const s of [-1, 1]) b.at(s * 0.16, 0, 0, () => boat(b, 1.5, 0.28, '#2456a0'));
        b.box(0, 0.16, -0.04, 0.58, 0.05, 1.0, '#a9784a', MAT.bare);
        posts(b, 0.23, 0.36, 0.42, 0.04, '#c8281e', 0.2);
        for (const s of [-1, 1]) b.bar([s * 0.23, 0.32, -0.36], [s * 0.23, 0.32, 0.36], 0.03, GOLD, MAT.metal);
        b.at(0, 0, 0, () => roof(b, 0.98, 0.72, 0.62, 0.3, { col: '#d99a2a', curl: 0.16, n: 8 }), { ry: Math.PI / 2 });
        for (const s of [-1, 1]) {
          let p: V3 = [s * 0.16, 0.2, 0.68];
          for (let i = 1; i <= 5; i++) {
            const q: V3 = [s * 0.16, 0.2 + i * 0.085, 0.68 + Math.sin(i * 0.8) * 0.13];
            b.bar(p, q, 0.075 - i * 0.006, i % 2 ? '#2f8fa8' : '#3fb0a0', MAT.bare);
            p = q;
          }
          b.ball(p[0], p[1] + 0.02, p[2] + 0.02, 0.065, '#ffd257', MAT.bare, 0, 8);
          b.cyl(p[0], p[1] + 0.06, p[2], 0.025, 0, 0.13, 5, RED, MAT.bare);
          for (let i = -1; i < 2; i++)
            b.bar(
              [s * 0.16, 0.2, -0.66],
              [s * 0.16 + i * 0.09, 0.66, -0.88],
              0.04,
              ['#e0261b', '#ffd257', '#3fb0a0'][i + 1],
              MAT.bare,
            );
          lamp(b, s * 0.26, 0.48, 0.42, 0.8);
        }
        const r = rng(17);
        for (const z of [-0.2, 0.02, 0.22])
          b.at(0, 0.2, z, () => villager(b, r, { hat: false, arms: 0.4 }), { s: 0.76, ry: z * 5 });
      },
      (t) => trs(0, WATER - 0.05 + Math.sin(t * 1.1) * 0.012, Math.sin(t * 0.3) * 0.12, 0, Math.sin(t * 1.6) * 0.012),
    );
    ctx.light(0, 0, '#ffb04a', 2.3, 1.3);
    ctx.top = 1;
  }),
  vmonkeybridge: across((m, ctx) => {
    // hung from two ropes this time, and it swings when you least want it to
    const y = (x: number) => 0.14 + x * x * 0.2,
      up = (x: number) => 0.46 + x * x * 0.5;
    for (const s of [-1, 1]) {
      for (const z of [-0.24, 0.24]) m.bar([s * 0.98, -0.4, z], [s * 0.98, 1.06, z], 0.06, '#6b432c', MAT.bare);
      m.bar([s * 0.98, 1.0, -0.28], [s * 0.98, 1.0, 0.28], 0.045, '#6b432c', MAT.bare);
      m.ball(s * 0.94, -0.07, 0, 0.16, MUD, MAT.bare, 0, 8, 0.6);
    }
    for (let i = 0; i < 17; i++) {
      const x = -0.96 + i * 0.12;
      m.box(x, y(x), 0, 0.095, 0.025, 0.38, i % 3 ? '#b98d52' : '#8f6434', MAT.bare);
      for (const z of [-0.22, 0.22]) {
        if (i % 2) m.bar([x, y(x), z * 0.85], [x, up(x), z], 0.01, '#d9c08a', MAT.bare);
        if (i < 16) m.bar([x, up(x), z], [x + 0.12, up(x + 0.12), z], 0.024, '#d9c08a', MAT.bare);
      }
    }
    ctx.part(
      (b) => {
        villager(b, rng(33), { hat: false, arms: 0.7 });
        b.box(0, 0.16, -0.11, 0.13, 0.15, 0.06, '#e0261b', MAT.bare); // school things
      },
      (t) => {
        const u = (t * 0.08) % 2,
          x = (u < 1 ? u * 2 - 1 : 3 - u * 2) * 0.82;
        return trs(x, y(x) + 0.03, 0, u < 1 ? Math.PI / 2 : -Math.PI / 2, 0, Math.sin(t * 3) * 0.08, 0.78);
      },
    );
    ctx.top = 1.05;
  }),
  vwaterwheel: across((m, ctx) => {
    // two of them, one behind the other, as they stand where the river is quick
    for (const k of [0, 1]) {
      const z = k ? 0.42 : -0.42,
        R = k ? 0.5 : 0.6;
      for (const x of [-0.2, 0.2]) {
        m.bar([x, -0.5, z - 0.16], [x, R - 0.06, z], 0.045, '#8a6a3c', MAT.bare);
        m.bar([x, -0.5, z + 0.16], [x, R - 0.06, z], 0.045, '#8a6a3c', MAT.bare);
      }
      ctx.part(
        (b) => {
          const n = 12,
            p = (v: number, q: number, x: number): V3 => [x, Math.sin(v) * q, Math.cos(v) * q];
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU,
              c = a + TAU / n;
            for (const x of [-0.07, 0.07]) {
              b.bar([x, 0, 0], p(a, R, x), 0.024, '#8a5a34', MAT.bare);
              b.bar(p(a, R * 0.92, x), p(c, R * 0.92, x), 0.028, '#a9793f', MAT.bare);
            }
            b.quad(
              p(a, R * 1.06, -0.1),
              p(a, R * 1.06, 0.1),
              p(a, R * 0.8, 0.1),
              p(a, R * 0.8, -0.1),
              '#6b432c',
              MAT.bare,
            );
          }
          b.bar([-0.26, 0, 0], [0.26, 0, 0], 0.07, WOOD, MAT.bare);
        },
        (t) => trs(0, R - 0.06, z, 0, t * (k ? 0.62 : 0.5)),
      );
    }
    // a wooden trough takes it up to the bank
    m.bar([0.3, 0.86, -0.42], [0.98, 0.4, -0.3], 0.1, '#8a5a34', MAT.bare);
    m.bar([0.3, 0.92, -0.42], [0.98, 0.46, -0.3], 0.05, '#9fd0d8', MAT.bare);
    m.bar([0.66, -0.3, -0.36], [0.66, 0.62, -0.36], 0.045, WOOD, MAT.bare);
    banana(m, ctx.q, -0.9, 0.2, 0.75);
    ctx.top = 1.2;
  }),
  vbaskets: across((m, ctx) => {
    // on land today: turned over and tarred, with a new one still being woven
    const tub = (b: Builder, over: boolean, col: Colour) =>
      b.at(
        0,
        over ? 0.17 : 0,
        0,
        () => {
          b.lathe(
            [
              [0, 0],
              [0.16, 0],
              [0.26, 0.06],
              [0.28, 0.16],
            ],
            16,
            col,
            MAT.bare,
          );
          ring(16, 0.28, (x, z, a) =>
            b.bar([x, 0.16, z], [Math.cos(a + 0.4) * 0.28, 0.16, Math.sin(a + 0.4) * 0.28], 0.032, '#c99a4a', MAT.bare),
          );
        },
        { rx: over ? Math.PI : 0 },
      );
    for (const [x, z, k] of [
      [-0.82, -0.52, 0],
      [-0.84, 0.1, 1],
      [0.84, 0.42, 0],
    ])
      m.at(x, 0, z, () => tub(m, true, k ? '#2c6f8f' : '#4a3a2c'), { s: 1.05 });
    m.at(0.84, 0, -0.24, () => {
      tub(m, false, '#d6b55e');
      ring(9, 0.28, (x, z) => m.bar([x, 0.14, z], [x * 1.2, 0.34, z * 1.2], 0.014, '#e3cd84', MAT.bare));
    });
    someone(m, ctx.r, 0.74, 0.06, -2.6, { hat: true, arms: 0.9 });
    for (const k of [0, 1])
      ctx.part(
        (b) => {
          tub(b, false, k ? '#3f8fb0' : '#d8603a');
          b.at(0, 0.03, 0, () => villager(b, rng(k * 9 + 5), { hat: true, arms: 0.9 }), { s: 0.84 });
          b.bar([0.1, 0.34, 0.06], [0.18, -0.02, 0.36], 0.022, WOOD, MAT.bare);
        },
        (t) =>
          trs(
            k ? 0.16 : -0.2,
            WATER - 0.04 + puff(k, t) * 0.012,
            k ? 0.4 : -0.3,
            (k ? -0.7 : 0.5) * t,
            0,
            puff(k, t) * 0.05,
          ),
      );
    ctx.top = 0.55;
  }),
  vcarp: across((m, ctx) => {
    // the other way to send them off: three of them in a bowl each, and paper hats for the kitchen gods on a tray
    for (let i = 0; i < 9; i++)
      ctx.part(
        (b) => {
          const c = ['#ffffff', '#ff8a2c', '#ffd257'][i % 3];
          b.ball(0, 0, 0, 0.075, c, MAT.bare, 0, 8, 0.6);
          b.ball(0, 0.01, 0.07, 0.06, i % 3 ? c : '#e8402a', MAT.bare, 0, 7, 0.6);
          b.ball(0, 0, -0.08, 0.05, c, MAT.bare, 0, 7, 0.6);
          for (const s of [-1, 1]) b.tri([0, 0.02, -0.11], [s * 0.08, 0.02, -0.23], [0, 0.02, -0.17], c, MAT.bare);
        },
        (t) => {
          const a = t * 0.35 + (i / 9) * TAU,
            k = 0.26 + (i % 3) * 0.09;
          return trs(Math.cos(a) * k, WATER + 0.005, Math.sin(a) * k * 1.7, -a + Math.sin(t * 4 + i) * 0.12);
        },
      );
    for (let i = 0; i < 5; i++)
      m.cyl(0.44 - (i % 2) * 0.12, WATER, -0.7 + i * 0.34, 0.11, 0.11, 0.012, 10, '#4c9a4a', MAT.bare);
    landing(m, -1);
    m.box(-0.8, 0.06, -0.42, 0.34, 0.16, 0.3, '#8a3a26', MAT.bare);
    for (let i = -1; i < 2; i++) {
      // two for him, and one for her
      m.box(-0.8 + i * 0.1, 0.22, -0.42, 0.075, 0.1, 0.06, i ? '#e0261b' : '#2f8f83', MAT.bare);
      for (const s of [-1, 1]) m.box(-0.8 + i * 0.1 + s * 0.045, 0.27, -0.42, 0.04, 0.09, 0.015, GOLD, MAT.metal);
    }
    someone(m, ctx.r, -0.7, 0.02, 1.57, { y: 0.06, arms: 0.9 });
    someone(m, ctx.r, -0.92, 0.18, 1.5, { s: 0.64 });
    m.cyl(-0.56, 0.07, 0.1, 0.05, 0.085, 0.07, 10, '#e9f2f4', MAT.ice);
    m.cyl(-0.8, 0.22, -0.28, 0.02, 0.03, 0.05, 7, GOLD, MAT.metal);
    lamp(m, -0.94, 0.5, 0.42, 1);
    m.bar([-0.94, 0, 0.42], [-0.94, 0.72, 0.42], 0.03, CANE, MAT.bare);
    flowers(m, ctx.q, 0.9, 0.2, 7, 0.24, ['#ffd02e', PINK]);
    ctx.light(-0.5, 0, '#ffb05a', 1.9, 1);
    ctx.top = 0.6;
  }),
};
for (const [kind, other] of Object.entries(OTHER)) {
  const first = MODELS[kind];
  MODELS[kind] = (m, ctx, more) => (ctx.v % 2 ? other : first)(m, ctx, more);
}
