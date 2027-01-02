// What people build most in A Village by Midnight, and so what has to differ from one to the next. A prototype: see the pull request it came with.
// `ctx.v` says how many of the same were built before this one. The next one takes the next look, and keeps it whatever is built afterwards.
import { MAT, mix, trs } from '../../shared/mesh.ts';
import { MODELS, inset, mid, pick, TAU, TRIM, WOOD, DARK, GOLD, STONE } from '../../shared/models.ts';
import { along, siding } from '../../shared/outdoors.ts';
import { WATERLINE } from '../../shared/land.ts';
import {
  across,
  banana,
  boat,
  clump,
  deck,
  field,
  flowers,
  grass,
  house,
  jar,
  lamp,
  ledge,
  pot,
  puff,
  road,
  roof,
  string,
  tree,
  turned,
  uphill,
  verge,
  villager,
  yard,
  BAMBOO,
  CANE,
  EARTH,
  LEAF,
  MUD,
  PINK,
  RED,
} from './villagemodels.ts';
import type { Builder, Colour, V3 } from '../../shared/mesh.ts';
import type { Model } from '../../shared/models.ts';
import type { Rand } from '../../shared/grid.ts';

const WATER = WATERLINE / 1.17,
  STRAW = '#c9a24a',
  SILKS = ['#e0461f', '#f2b632', '#3f9f7a', '#4f7fd0', '#b65ac0', '#f07aa0'];

// ---------- pieces ----------
// Straw or palm leaves, thick and round, sloping down on all four sides.
export function thatch(m: Builder, w: number, d: number, y: number, h: number, col: string = STRAW) {
  const rows = [0, 0.3, 0.6, 0.85, 1],
    at = (k: number): [number, number, number] => {
      const t = rows[k];
      return [(w / 2) * (1 - t * 0.62), (d / 2) * (1 - t * 0.96), y + h * Math.sin((t * Math.PI) / 2) ** 0.9];
    };
  for (let k = 0; k < 4; k++) {
    const [a, b, lo] = at(k),
      [e, f, hi] = at(k + 1),
      c = mix(col, '#6b4a1c', k % 2 ? 0.06 : 0.22);
    for (const s of [-1, 1]) {
      m.quad([-a, lo, s * b], [a, lo, s * b], [e, hi, s * f], [-e, hi, s * f], c, MAT.bare);
      m.quad([s * a, lo, -b], [s * a, lo, b], [s * e, hi, f], [s * e, hi, -f], mix(c, '#6b4a1c', 0.12), MAT.bare);
    }
  }
  for (const s of [-1, 1]) {
    m.box(0, y - 0.04, (s * d) / 2, w, 0.05, 0.03, mix(col, '#6b4a1c', 0.4), MAT.bare);
    m.box((s * w) / 2, y - 0.04, 0, 0.03, 0.05, d, mix(col, '#6b4a1c', 0.4), MAT.bare);
  }
  m.bar([-w * 0.2, y + h, 0], [w * 0.2, y + h, 0], 0.07, mix(col, '#6b4a1c', 0.45), MAT.bare);
}
// Two straight slopes and a ridge along x: palm leaves, or plain tiles.
export function gable(m: Builder, w: number, d: number, y: number, h: number, col: string, wall: Colour, n = 10) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n - 0.5) * w, ((i + 1) / n - 0.5) * w];
      m.quad(
        [a, y, (s * d) / 2],
        [b, y, (s * d) / 2],
        [b, y + h, 0],
        [a, y + h, 0],
        i % 2 ? col : mix(col, '#1d2a30', 0.2),
        MAT.bare,
      );
    }
    m.tri([s * w * 0.46, y, -d * 0.4], [s * w * 0.46, y, d * 0.4], [s * w * 0.46, y + h * 0.9, 0], wall, MAT.bare);
  }
  m.bar([-w / 2, y + h, 0], [w / 2, y + h, 0], 0.05, mix(col, '#1d2a30', 0.35), MAT.bare);
}
// A slim palm with a ringed trunk: an areca, two or three of which stand at many a front door.
export function areca(m: Builder, r: Rand, x: number, z: number, h = 1.5) {
  const bend = (r() - 0.5) * 0.12;
  for (let i = 0; i < 6; i++)
    m.bar(
      [x + bend * (i / 6) ** 2, (h * i) / 6, z],
      [x + bend * ((i + 1) / 6) ** 2, (h * (i + 1)) / 6, z],
      0.055 - i * 0.003,
      i % 2 ? '#b9ae92' : '#a39a7d',
      MAT.bare,
    );
  m.cyl(x + bend, h - 0.02, z, 0.04, 0.03, 0.14, 7, '#7fae45', MAT.bare);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + r() * 0.4,
      [c, s] = [Math.cos(a), Math.sin(a)],
      l = 0.4 + r() * 0.08;
    let p: V3 = [x + bend, h + 0.1, z];
    for (let k = 1; k < 4; k++) {
      const t = k / 3,
        q: V3 = [x + bend + c * l * t, h + 0.1 + Math.sin(t * 2.6) * 0.16 - t * 0.12, z + s * l * t],
        w = 0.09 * (1 - t * 0.5);
      m.quad(
        [p[0] - s * w, p[1] - 0.04, p[2] + c * w],
        p,
        q,
        [q[0] - s * w * 0.7, q[1] - 0.05, q[2] + c * w * 0.7],
        LEAF,
        MAT.bare,
      );
      m.quad(
        [p[0] + s * w, p[1] - 0.04, p[2] - c * w],
        p,
        q,
        [q[0] + s * w * 0.7, q[1] - 0.05, q[2] - c * w * 0.7],
        '#6fae3e',
        MAT.bare,
      );
      p = q;
    }
  }
  for (let i = 0; i < 6; i++)
    m.ball(
      x + bend + Math.cos(i) * 0.06,
      h - 0.07 - (i % 2) * 0.05,
      z + Math.sin(i) * 0.06,
      0.032,
      '#e8862e',
      MAT.bare,
    );
}
// A bicycle, along x. It stands on its wheels, or with `up` on its saddle to be mended.
export function bike(m: Builder, x: number, z: number, ry: number, col: Colour = '#2f6f8f', up = false) {
  m.at(
    x,
    up ? 0.4 : 0,
    z,
    () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 12; i++) {
          const [a, b] = [(i / 12) * TAU, ((i + 1) / 12) * TAU],
            at = (v: number, r = 0.13): V3 => [s * 0.2 + Math.cos(v) * r, 0.13 + Math.sin(v) * r, 0];
          m.bar(at(a), at(b), 0.022, DARK, MAT.bare);
          if (i % 3 === 0) m.bar([s * 0.2, 0.13, 0], at(a), 0.007, '#b9bec4', MAT.bare);
        }
      const B: V3 = [-0.03, 0.14, 0],
        S: V3 = [-0.09, 0.33, 0],
        H: V3 = [0.14, 0.34, 0];
      for (const [a, b] of [
        [[-0.2, 0.13, 0], B],
        [B, H],
        [B, S],
        [S, H],
        [[-0.2, 0.13, 0], S],
        [H, [0.2, 0.13, 0]],
      ] as [V3, V3][])
        m.bar(a, b, 0.02, col, MAT.bare);
      m.bar([0.13, 0.39, -0.08], [0.13, 0.39, 0.08], 0.018, DARK, MAT.bare);
      m.box(-0.1, 0.34, 0, 0.1, 0.03, 0.06, DARK, MAT.bare);
    },
    { ry, rx: up ? Math.PI : 0 },
  );
}
// A low stool of bright plastic.
export const stool = (m: Builder, x: number, z: number, col: Colour) =>
  m.cyl(x, 0.02, z, 0.085, 0.065, 0.12, 7, col, MAT.bare);
export function parasol(m: Builder, x: number, z: number, h: number, w: number, a: Colour, b: Colour) {
  m.bar([x, 0, z], [x, h + 0.12, z], 0.035, '#e8e0cc', MAT.bare);
  for (let i = 0; i < 10; i++) {
    const [p, q] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
    m.tri(
      [x + Math.cos(p) * w, h - 0.06, z + Math.sin(p) * w],
      [x + Math.cos(q) * w, h - 0.06, z + Math.sin(q) * w],
      [x, h + 0.16, z],
      i % 2 ? a : b,
      MAT.bare,
    );
  }
}
// The five-pointed lantern of split bamboo and coloured film, with a ring round it and a fringe below.
export function starLantern(m: Builder, x: number, y: number, z: number, r: number, col: Colour, ry = 0) {
  m.at(
    x,
    y,
    z,
    () => {
      m.star(0, 0, 0, r, col, MAT.bulb);
      for (let i = 0; i < 16; i++) {
        const [a, b] = [(i / 16) * TAU, ((i + 1) / 16) * TAU];
        m.bar(
          [Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 0],
          [Math.cos(b) * r * 0.92, Math.sin(b) * r * 0.92, 0],
          r * 0.07,
          '#ffe08a',
          MAT.bare,
        );
      }
      for (let i = -2; i < 3; i++)
        m.bar([i * r * 0.14, -r * 0.9, 0], [i * r * 0.17, -r * 1.35, 0], r * 0.06, i % 2 ? '#ffd02e' : RED, MAT.bare);
    },
    { ry },
  );
}
export function silk(m: Builder, x: number, y: number, z: number, s: number, col: Colour) {
  // the silk ones: wide, or long like a garlic
  m.bar([x, y + 0.24 * s, z], [x, y + 0.12 * s, z], 0.012, DARK, MAT.bare);
  m.ball(x, y, z, 0.14 * s, col, MAT.bulb, 0, 10, 0.72);
  for (const k of [-1, 1]) m.cyl(x, y + k * 0.1 * s - 0.01, z, 0.05 * s, 0.05 * s, 0.025 * s, 8, WOOD, MAT.bare);
  m.cyl(x, y - 0.26 * s, z, 0.01, 0.03 * s, 0.15 * s, 5, col, MAT.bare);
}
const fence = (m: Builder, a: V3, b: V3, h = 0.24) => {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.13)),
    at = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i <= n; i++) m.bar(at(i / n, 0), at(i / n, h + (i % 2) * 0.05), 0.022, CANE, MAT.bare);
  for (const y of [0.35, 0.8]) m.bar(at(0, h * y), at(1, h * y), 0.018, BAMBOO, MAT.bare);
};
// ---------- the plots ----------
const VARIED: Record<string, Model> = {
  // ---------- houses ----------
  vhouse: turned((m, ctx) => {
    const { r, q } = ctx,
      v = ctx.v % 4;
    yard(m, ctx, [EARTH, '#b98f5c', '#bdb3a0', '#cfae7a'][v]);
    if (v === 0) {
      // three rooms under red tiles
      house(m, ctx);
      jar(m, -0.72, 0.05);
      banana(m, q, 0.78, -0.7, 0.8);
    } else if (v === 1) {
      // mud walls and straw, low and round, with the firewood stacked outside
      const wall = '#b98a58';
      m.at(-0.06, 0, -0.16, () => {
        m.box(0, 0, 0, 1.24, 0.07, 0.86, MUD, MAT.bare);
        m.box(0, 0.07, 0, 1.08, 0.52, 0.66, wall, MAT.bare);
        m.box(-0.1, 0.07, 0.34, 0.26, 0.42, 0.02, '#4a3120', MAT.bare);
        m.box(0.28, 0.27, 0.34, 0.2, 0.17, 0.02, '#ffbe68', MAT.window, 0.2);
        for (let i = 0; i < 3; i++)
          m.bar([0.22 + i * 0.06, 0.27, 0.36], [0.22 + i * 0.06, 0.44, 0.36], 0.014, WOOD, MAT.bare);
        for (const s of [-1, 1]) m.bar([s * 0.56, 0.05, 0.46], [s * 0.56, 0.6, 0.46], 0.045, CANE, MAT.bare);
        thatch(m, 1.62, 1.3, 0.55, 0.62);
      });
      for (let i = 0; i < 12; i++)
        m.at(0.72, 0.05 + Math.floor(i / 4) * 0.085, -0.34 + (i % 4) * 0.09, () =>
          m.bar([-0.14, 0, 0], [0.14, 0, 0], 0.08, i % 2 ? '#8a5a34' : '#a9784a', MAT.bare),
        );
      jar(m, 0.66, 0.4, 1.15);
      ctx.light(0, 0.5, '#ffb060', 1.5, 0.75);
      ctx.smoke(0.2, 1.15, -0.2, 'smoke');
      ctx.top = 1.2;
    } else if (v === 2) {
      // split bamboo, up off the wet on short legs, under a tall roof of palm leaves with a porch below it
      const leaf = '#8f7440',
        cane = '#dcc77e';
      for (const x of [-0.56, 0, 0.56])
        for (const z of [-0.52, 0.0, 0.42]) m.bar([x, 0, z], [x, z > 0.3 ? 0.72 : 0.3, z], 0.05, CANE, MAT.bare);
      m.box(0, 0.2, -0.05, 1.3, 0.05, 1.1, '#a9784a', MAT.bare);
      m.box(0, 0.25, -0.26, 1.16, 0.46, 0.56, cane, MAT.bare);
      for (let i = 0; i < 12; i++)
        for (let k = 0; k < 4; k++)
          if ((i + k) % 2) m.box(-0.53 + i * 0.096, 0.27 + k * 0.11, 0.022, 0.09, 0.1, 0.012, '#bfa04e', MAT.bare);
      m.box(-0.22, 0.25, 0.03, 0.24, 0.4, 0.015, '#4a3120', MAT.bare);
      m.box(0.26, 0.42, 0.03, 0.24, 0.17, 0.015, '#ffbe68', MAT.window, 0.3);
      m.at(0.26, 0.6, 0.05, () => m.box(0, 0, 0, 0.28, 0.015, 0.2, '#bfa04e', MAT.bare), { rx: 0.5 }); // the shutter, propped open
      m.at(0, 0, -0.06, () => gable(m, 1.56, 1.36, 0.68, 0.86, leaf, cane, 14));
      for (const e of [-1, 1])
        for (const k of [-1, 1]) m.bar([e * 0.78, 1.5, -0.06], [e * 0.84, 1.68, -0.06 + k * 0.1], 0.03, CANE, MAT.bare);
      for (let i = 0; i < 3; i++) m.box(-0.22, i * 0.075, 0.68 - i * 0.07, 0.3, 0.03, 0.08, CANE, MAT.bare);
      for (let i = 0; i < 3; i++)
        m.cyl(0.5 - i * 0.16, 0.25, 0.34, 0.06, 0.085, 0.1, 9, i % 2 ? '#c9a05a' : '#8a5234', MAT.bare);
      banana(m, q, 0.8, 0.5, 0.66);
      ctx.light(0, 0.5, '#ffb060', 1.5, 0.75);
      ctx.smoke(0.3, 1.5, -0.2, 'smoke');
      ctx.top = 1.6;
    } else {
      // dark timber with its gable to the street, brown tiles, and two arecas at the door
      const wood = pick(q, ['#8a5a38', '#7a4c30', '#96683f']);
      m.at(0, 0, -0.18, () => {
        m.box(0, 0, 0.06, 1.02, 0.1, 1.24, '#a9a294', MAT.bare);
        m.box(0, 0.1, 0, 0.86, 0.64, 1.0, wood, MAT.bare);
        for (let i = 0; i < 8; i++)
          m.box(-0.385 + i * 0.11, 0.1, 0.503, 0.014, 0.64, 0.01, mix(wood, '#2b1a10', 0.45), MAT.bare);
        m.tri([-0.43, 0.74, 0.5], [0.43, 0.74, 0.5], [0, 1.2, 0.5], '#d9c08a', MAT.bare);
        for (const s of [-1, 1]) m.bar([s * 0.4, 0.74, 0.51], [0, 1.18, 0.51], 0.04, wood, MAT.bare);
        m.bar([0, 0.74, 0.51], [0, 1.16, 0.51], 0.035, wood, MAT.bare);
        m.at(0, 0, 0, () => gable(m, 1.34, 1.1, 0.72, 0.52, '#8c6350', wood, 11), { ry: Math.PI / 2 });
        m.box(0, 0.1, 0.51, 0.3, 0.48, 0.02, '#4a2c1a', MAT.bare);
        for (const s of [-1, 1]) m.box(s * 0.29, 0.32, 0.51, 0.15, 0.2, 0.02, '#ffbe68', MAT.window, 0.4);
        m.quad([-0.5, 0.56, 0.84], [0.5, 0.56, 0.84], [0.5, 0.7, 0.5], [-0.5, 0.7, 0.5], STRAW, MAT.bare);
        for (const s of [-1, 1]) m.bar([s * 0.46, 0.05, 0.8], [s * 0.46, 0.58, 0.8], 0.04, WOOD, MAT.bare);
      });
      for (const s of [-1, 1]) areca(m, q, s * 0.72, 0.34 - s * 0.14, 1.5 + q() * 0.3);
      flowers(m, r, -0.66, -0.5, 8, 0.16, ['#ffe08a', PINK, '#ffffff']);
      ctx.light(0, 0.6, '#ffb060', 1.6, 0.8);
      ctx.top = 1.4;
    }
  }),
  // Two taps: not a taller one, but a family's whole place.
  vcourt: turned((m, ctx) => {
    const { r, q } = ctx;
    if (ctx.v % 2) {
      // a garden house: five low bays of carved wood, all open, a mossy roof, and a screen in front to keep the spirits from walking straight in
      yard(m, ctx, '#9aa35e', 0.06);
      const moss = '#5f6b52',
        dark = '#5a3420';
      m.at(0, 0, -0.36, () => {
        m.box(0, 0, 0.04, 1.7, 0.12, 0.96, '#a9a294', MAT.bare);
        m.box(0, 0.12, -0.16, 1.5, 0.5, 0.46, '#7a4a2c', MAT.bare);
        for (let i = 0; i < 5; i++) {
          const x = -0.6 + i * 0.3;
          m.box(x, 0.12, 0.075, 0.24, 0.42, 0.015, i % 2 ? '#8f5a34' : '#ffbe68', i % 2 ? MAT.bare : MAT.window, 0.3);
          for (let k = 1; k < 3; k++) m.box(x, 0.12, 0.085 + k * 0.002, 0.02, 0.42, 0.01, dark, MAT.bare);
          m.box(x, 0.32, 0.088, 0.24, 0.02, 0.01, dark, MAT.bare);
        }
        for (let i = 0; i < 6; i++) m.cyl(-0.75 + i * 0.3, 0.12, 0.36, 0.035, 0.035, 0.52, 7, dark, MAT.bare);
        m.bar([-0.8, 0.6, 0.36], [0.8, 0.6, 0.36], 0.06, '#8f5a34', MAT.bare);
        roof(m, 1.96, 1.3, 0.63, 0.24, { col: moss, hip: 0.3, curl: 0.1, n: 16 });
        m.box(0, 0.78, 0, 1.0, 0.14, 0.34, '#7a4a2c', MAT.bare);
        roof(m, 1.34, 0.72, 0.9, 0.28, { col: moss, hip: 0.14, curl: 0.14, n: 12 });
      });
      m.box(0, 0, 0.7, 0.66, 0.06, 0.16, '#9d978a', MAT.bare);
      m.box(0, 0.06, 0.7, 0.56, 0.32, 0.07, '#dfd0a8', MAT.bare);
      m.at(0, 0.23, 0.74, () => m.cyl(0, 0, 0, 0.1, 0.1, 0.012, 14, '#b5483a', MAT.bare), { rx: Math.PI / 2 });
      m.at(0, 0, 0.7, () => roof(m, 0.72, 0.2, 0.37, 0.09, { col: moss, n: 6, curl: 0.06 }));
      m.cyl(0, 0.02, 0.4, 0.22, 0.24, 0.1, 12, '#a9a294', MAT.bare);
      m.cyl(0, 0.1, 0.4, 0.2, 0.2, 0.03, 12, '#5f9fae', MAT.water);
      for (let i = 0; i < 3; i++)
        m.cyl(Math.cos(i * 2.1) * 0.1, 0.135, 0.4 + Math.sin(i * 2.1) * 0.1, 0.05, 0.05, 0.01, 8, LEAF, MAT.bare);
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          m.ball(s * (0.46 + i * 0.1), 0.09, 0.7, 0.1, i % 2 ? '#4f8f3e' : '#5d9a44', MAT.bare, 0, 7, 1.05);
      areca(m, q, 0.78, 0.3, 1.45);
      ctx.light(0, 0.3, '#ffb060', 2, 1.05);
      ctx.smoke(-0.6, 0.95, -0.4, 'smoke');
      ctx.top = 1.2;
      return;
    }
    // three low roofs round a brick yard, behind a wall with a gate in it
    yard(m, ctx, '#b0603f', 0.05);
    const T = '#7b5347',
      wall = '#e6cfa2';
    for (let i = 0; i < 5; i++) m.box(-0.36 + i * 0.18, 0.026, 0.12, 0.012, 0.006, 0.9, '#8f4a30', MAT.bare);
    m.at(0, 0, -0.56, () => {
      m.box(0, 0, 0, 1.62, 0.08, 0.6, '#b98f66', MAT.bare);
      m.box(0, 0.08, -0.04, 1.5, 0.58, 0.44, wall, MAT.bare);
      for (const x of [-0.5, 0, 0.5])
        m.box(x, 0.08, 0.19, 0.26, 0.44, 0.02, x ? '#7a4a2a' : '#ffbe68', x ? MAT.bare : MAT.window, 0.1);
      for (let i = 0; i < 5; i++)
        m.bar([-0.72 + i * 0.36, 0.08, 0.3], [-0.72 + i * 0.36, 0.66, 0.3], 0.045, WOOD, MAT.bare);
      roof(m, 1.84, 0.9, 0.64, 0.46, { col: T, n: 16 });
    });
    for (const s of [-1, 1])
      m.at(
        s * 0.66,
        0,
        0.16,
        () => {
          m.box(0, 0, 0, 0.78, 0.44, 0.34, wall, MAT.bare);
          m.box(-0.2, 0, 0.175, 0.17, 0.34, 0.015, '#7a4a2a', MAT.bare);
          m.box(0.16, 0.14, 0.175, 0.2, 0.16, 0.015, '#ffbe68', MAT.window, 0.5);
          roof(m, 0.98, 0.58, 0.43, 0.26, { col: T, n: 8 });
        },
        { ry: (-s * Math.PI) / 2 },
      );
    for (const s of [-1, 1]) {
      m.box(s * 0.56, 0, 0.76, 0.62, 0.24, 0.07, wall, MAT.bare);
      m.box(s * 0.56, 0.24, 0.76, 0.66, 0.035, 0.11, T, MAT.bare);
      m.box(s * 0.24, 0, 0.76, 0.1, 0.5, 0.1, wall, MAT.bare);
    }
    m.at(0, 0, 0.76, () => roof(m, 0.72, 0.28, 0.5, 0.15, { col: T, n: 6, curl: 0.06 }));
    pot(m, r, -0.26, -0.1, '#f6a82a', 0.9);
    jar(m, 0.27, -0.12);
    ctx.light(0, 0, '#ffb060', 2, 1);
    ctx.smoke(0.66, 0.75, 0.1, 'smoke');
    ctx.top = 1.15;
  }),
  vred: turned((m, ctx) => {
    // everything out for the New Year: lacquered doors standing open, the altar lit, firecrackers, and the couplets at the gate
    yard(m, ctx, '#c47a52', 0.08);
    const { r } = ctx,
      gold = '#ffd257';
    m.at(0, 0, -0.34, () => {
      m.box(0, 0, 0.06, 1.5, 0.12, 0.92, '#a9a294', MAT.bare);
      m.box(0, 0.12, -0.08, 1.3, 0.66, 0.6, '#f1b93c', MAT.bare);
      m.box(0, 0.12, 0.22, 0.34, 0.56, 0.03, '#e89a3a', MAT.bare);
      m.box(0, 0.12, 0.235, 0.26, 0.2, 0.02, '#7a1a16', MAT.bare);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          m.box(s * (0.29 + i * 0.2), 0.12, 0.23, 0.18, 0.58, 0.03, '#b81f18', MAT.bare);
          for (const y of [0.18, 0.4]) m.box(s * (0.29 + i * 0.2), y, 0.25, 0.12, 0.17, 0.012, gold, MAT.bare);
          for (const y of [0.2, 0.42]) m.box(s * (0.29 + i * 0.2), y, 0.257, 0.09, 0.13, 0.012, '#8f1f1c', MAT.bare);
        }
        m.cyl(s * 0.64, 0.12, 0.4, 0.045, 0.045, 0.66, 8, '#b81f18', MAT.bare);
        silk(m, s * 0.42, 0.56, 0.44, 1.35, '#ff3a22');
      }
      roof(m, 1.74, 1.26, 0.77, 0.5, { col: '#56636b', curl: 0.28, n: 14 });
      m.bar([-0.7, 0.81, 0.58], [0.7, 0.81, 0.58], 0.05, gold, MAT.bare);
    });
    for (const s of [-1, 1]) {
      m.bar([s * 0.66, 0, 0.66], [s * 0.66, 0.98, 0.66], 0.06, '#8f1f1c', MAT.bare);
      m.box(s * 0.66, 0.16, 0.7, 0.2, 0.74, 0.02, '#e0261b', MAT.bare);
      for (let k = 0; k < 4; k++) m.box(s * 0.66, 0.24 + k * 0.165, 0.713, 0.1, 0.1, 0.01, gold, MAT.bare);
    }
    m.bar([-0.78, 0.97, 0.66], [0.78, 0.97, 0.66], 0.06, '#8f1f1c', MAT.bare);
    m.box(0, 0.8, 0.67, 0.56, 0.15, 0.02, '#e0261b', MAT.bare);
    for (let k = -1; k < 2; k++) m.box(k * 0.16, 0.83, 0.683, 0.09, 0.09, 0.01, gold, MAT.bare);
    // the string of firecrackers
    for (let k = 0; k < 11; k++)
      for (const s of [-1, 1])
        m.bar(
          [0.43, 0.9 - k * 0.062, 0.68],
          [0.43 + s * 0.055, 0.86 - k * 0.062, 0.68],
          0.034,
          k % 3 === 2 ? gold : '#d8201a',
          MAT.bare,
        );
    if (ctx.v % 2) m.at(-0.34, 0, 0.46, () => tree(m, r, 0, 0, 0.5, { leaf: '#4c8a3c', fruit: '#ff9d1e', y: 0.1 }));
    else m.at(-0.34, 0, 0.46, () => tree(m, r, 0, 0, 0.52, { leaf: PINK, dots: '#fff2f4', y: 0.1 }));
    m.cyl(-0.34, 0, 0.46, 0.09, 0.13, 0.17, 9, '#3a6ea0', MAT.bare);
    ctx.light(0, 0.4, '#ff8a4a', 2.5, 1.35);
    ctx.top = 1.4;
  }),
  vgarden: turned((m, ctx) => {
    // the garden is what there is to see. The house is a hut in the corner of it.
    const { r, q } = ctx,
      orchard = ctx.v % 2;
    yard(m, ctx, '#7f9a4a', 0.06);
    m.at(-0.5, 0, -0.5, () => {
      m.box(0, 0, 0, 0.62, 0.42, 0.5, '#d9bd7a', MAT.bare);
      m.box(0.04, 0, 0.255, 0.17, 0.33, 0.015, '#5a3a22', MAT.bare);
      thatch(m, 0.9, 0.78, 0.41, 0.36, '#b8923f');
    });
    if (orchard) {
      // pomelos, for the altar, and a ladder up to the last of them
      for (const [x, z, s] of [
        [0.42, -0.46, 1],
        [0.56, 0.36, 0.92],
        [-0.46, 0.4, 0.86],
      ]) {
        const tips = tree(m, q, x, z, s, { leaf: '#3f7f3c' });
        for (const t of tips.slice(0, 5))
          for (const a of [q() * TAU, q() * TAU])
            m.ball(
              t[0] + Math.cos(a) * 0.19 * s,
              t[1] - 0.14 * s,
              t[2] + Math.sin(a) * 0.19 * s,
              0.075,
              '#d8d84a',
              MAT.bare,
              0,
              7,
            );
        m.cyl(x, 0.02, z, 0.24, 0.2, 0.04, 10, MUD, MAT.bare);
      }
      for (const s of [-1, 1]) m.bar([0.2 + s * 0.08, 0, 0.1], [0.34 + s * 0.06, 0.92, -0.34], 0.024, CANE, MAT.bare);
      for (let k = 1; k < 6; k++)
        m.bar(
          [0.12 + k * 0.025, k * 0.15, 0.1 - k * 0.072],
          [0.28 + k * 0.022, k * 0.15, 0.1 - k * 0.072],
          0.02,
          WOOD,
          MAT.bare,
        );
      for (const x of [-0.1, 0.1]) {
        m.cyl(x, 0, 0.56, 0.1, 0.14, 0.13, 9, '#c9a05a', MAT.bare);
        for (let k = 0; k < 4; k++)
          m.ball(x + Math.cos(k * 1.6) * 0.06, 0.16, 0.56 + Math.sin(k * 1.6) * 0.06, 0.055, '#d8d84a', MAT.bare, 0, 7);
      }
      ctx.top = 1.2;
    } else {
      const bed = (x: number, z: number, w: number, put: (x: number, z: number, i: number) => void) => {
        m.box(x, 0.02, z, w, 0.07, 0.17, '#7a5433', MAT.bare);
        const n = Math.round(w / 0.13);
        for (let i = 0; i < n; i++) put(x - w / 2 + ((i + 0.5) * w) / n, z, i);
      };
      const cabbage = (x: number, z: number) => {
          m.ball(x, 0.12, z, 0.06, '#a9d27a', MAT.bare, 0, 7, 0.8);
          for (let k = 0; k < 5; k++)
            m.tri(
              [x, 0.08, z],
              [x + Math.cos(k * 1.26) * 0.09, 0.14, z + Math.sin(k * 1.26) * 0.09],
              [x + Math.cos(k * 1.26 + 0.9) * 0.09, 0.13, z + Math.sin(k * 1.26 + 0.9) * 0.09],
              '#6fae3e',
              MAT.bare,
            );
        },
        onion = (x: number, z: number) => {
          for (let k = 0; k < 4; k++)
            m.cyl(x + (k - 1.5) * 0.02, 0.08, z, 0.012, 0, 0.17, 4, k % 2 ? '#4f9440' : '#7fc04a', MAT.bare);
        },
        kohlrabi = (x: number, z: number) => {
          m.ball(x, 0.12, z, 0.05, '#c9a0d0', MAT.bare, 0, 7);
          for (let k = -1; k < 2; k++) m.bar([x, 0.14, z], [x + k * 0.05, 0.26, z + 0.01], 0.016, '#5d9a44', MAT.bare);
        },
        mustard = (x: number, z: number) => {
          m.bar([x, 0.08, z], [x, 0.26, z], 0.014, '#6fae3e', MAT.bare);
          for (let k = 0; k < 3; k++) m.gem(x + (k - 1) * 0.03, 0.26 + (k % 2) * 0.04, z, 0.026, '#ffd92e', MAT.bare);
        };
      [cabbage, onion, mustard, kohlrabi].forEach((put, k) => bed(0.4, -0.66 + k * 0.27, 0.84, put));
      [onion, cabbage].forEach((put, k) => bed(-0.46, 0.14 + k * 0.27, 0.66, put));
      fence(m, [-0.84, 0, 0.66], [-0.2, 0, 0.66]);
      fence(m, [0.2, 0, 0.66], [0.84, 0, 0.66]);
      m.at(0.06, 0, 0.3, () => villager(m, r, { hat: true, arms: 0.3 }), { ry: 1.2 });
      m.cyl(-0.05, 0, -0.14, 0.07, 0.085, 0.12, 9, '#8f9aa2', MAT.metal);
      ctx.top = 0.9;
    }
    ctx.light(-0.4, -0.1, '#ffb060', 1.3, 0.55);
    ctx.smoke(-0.5, 0.85, -0.5, 'smoke');
  }),
  vteahouse: turned((m, ctx) => {
    const { r, q } = ctx;
    if (ctx.v % 2) {
      // mats on the ground under a trellis of flowers
      yard(m, ctx, '#a9a05a', 0.1);
      for (const s of [-1, 0, 1])
        for (const e of [-1, 1]) m.bar([s * 0.62, 0, e * 0.46], [s * 0.62, 0.92, e * 0.46], 0.045, CANE, MAT.bare);
      for (let i = 0; i < 7; i++)
        m.bar([-0.78, 0.94, -0.54 + i * 0.18], [0.78, 0.94, -0.54 + i * 0.18], 0.028, WOOD, MAT.bare);
      for (let i = 0; i < 78; i++) {
        const x = (q() - 0.5) * 1.5,
          z = (q() - 0.5) * 1.1;
        if (i % 3) m.ball(x, 0.99 + q() * 0.05, z, 0.14, i % 2 ? '#5d9a44' : LEAF, MAT.bare, 0, 6, 0.6);
        else
          for (let k = 0; k < 4; k++)
            m.gem(
              x + (q() - 0.5) * 0.06,
              0.92 - k * 0.07,
              z + (q() - 0.5) * 0.06,
              0.062 - k * 0.008,
              k % 2 ? '#d84a9a' : '#f07ab8',
              MAT.bare,
            );
      }
      for (const s of [-1, 1])
        m.at(s * 0.36, 0, s * 0.06, () => {
          m.box(0, 0.025, 0, 0.56, 0.015, 0.76, s > 0 ? '#c8402c' : '#d9b85a', MAT.bare);
          m.box(0, 0.04, 0, 0.28, 0.1, 0.2, '#8a5a34', MAT.bare);
          m.ball(0, 0.19, 0, 0.055, '#3f6f9a', MAT.bare, 0, 7);
          for (const e of [-1, 1]) m.at(0, -0.01, e * 0.25, () => villager(m, r), { ry: e > 0 ? Math.PI : 0, s: 0.84 });
        });
      ctx.light(0, 0, '#ffb060', 1.9, 1);
      ctx.top = 1.05;
      return;
    }
    // six posts and a pointed roof, and stepping stones to it
    yard(m, ctx, '#8fa858', 0.14);
    const at = (k: number, o: number): [number, number] => [Math.cos((k * TAU) / 6) * o, Math.sin((k * TAU) / 6) * o];
    m.cyl(0, 0, 0, 0.72, 0.7, 0.14, 6, '#a9a294', MAT.bare, 0, { smooth: false });
    m.cyl(0, 0.14, 0, 0.66, 0.66, 0.03, 6, '#a9683c', MAT.bare, 0, { smooth: false });
    for (let k = 0; k < 6; k++) {
      const [x, z] = at(k, 0.56),
        [a, b] = at(k + 1, 0.56);
      m.bar([x, 0.14, z], [x, 0.84, z], 0.055, '#8f1f1c', MAT.bare);
      if (k !== 1) m.bar([x, 0.36, z], [a, 0.36, b], 0.035, '#8f1f1c', MAT.bare);
      m.bar([x, 0.8, z], [a, 0.8, b], 0.05, '#8f1f1c', MAT.bare);
      // six slopes, each lifted at its corners
      const [x0, z0] = at(k, 0.94),
        [x1, z1] = at(k + 1, 0.94),
        [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      for (const [c, d, col] of [
        [[x0, 0.9, z0], [mx, 0.79, mz], '#3f7f6b'],
        [[mx, 0.79, mz], [x1, 0.9, z1], '#4f927c'],
      ] as [V3, V3, string][]) {
        const up = (p: V3): V3 => [p[0] * 0.42, 1.12, p[2] * 0.42];
        m.quad(c, d, up(d), up(c), col, MAT.bare);
        m.tri(up(c), up(d), [0, 1.52, 0], col, MAT.bare);
      }
      m.bar([x0, 0.91, z0], [x0 * 0.42, 1.13, z0 * 0.42], 0.045, '#2c5f4e', MAT.bare);
      if (k % 2) silk(m, x0 * 0.86, 0.66, z0 * 0.86, 0.9, '#ffb03c');
    }
    m.ball(0, 1.55, 0, 0.07, GOLD, MAT.metal, 0, 8);
    m.cyl(0, 0.17, 0, 0.2, 0.2, 0.13, 10, '#8a5a34', MAT.bare);
    m.ball(0, 0.36, 0, 0.06, '#f4efe2', MAT.bare, 0, 7);
    for (const s of [-1, 1]) m.at(s * 0.34, 0.14, 0, () => villager(m, r), { ry: -s * 1.57, s: 0.86 });
    for (let i = 0; i < 3; i++) m.cyl((i % 2) * 0.1 - 0.05, 0.0, 0.76 + i * 0.1, 0.09, 0.08, 0.05, 8, STONE, MAT.bare);
    clump(m, q, -0.76, -0.66, 0, 0.5, 3);
    ctx.light(0, 0.2, '#ffb060', 1.9, 1);
    ctx.smoke(0, 0.5, 0, 'steam');
    ctx.top = 1.6;
  }),
  vstation: (m, ctx) => {
    // where whoever is going home waits for a cart: a place for iced tea under an awning, or somebody who mends bicycles
    const { r } = ctx,
      a = siding(ctx, 0.84);
    road(m, ctx);
    m.at(
      a.x,
      0,
      a.z,
      () => {
        if (ctx.v % 2) {
          parasol(m, -0.1, -0.06, 0.92, 0.62, '#e0461f', '#ffe9c0');
          bike(m, 0.16, 0.16, 0.25, '#c8402c', true);
          bike(m, -0.6, -0.1, 1.2, '#2f6f8f');
          // old tyres on a pole, which is the sign for it everywhere
          m.bar([0.62, 0, -0.16], [0.62, 0.95, -0.16], 0.035, WOOD, MAT.bare);
          for (let k = 0; k < 3; k++)
            m.at(0.62, 0.72 - k * 0.2, -0.12, () => {
              for (let i = 0; i < 12; i++) {
                const [p, q] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
                m.bar(
                  [Math.cos(p) * 0.13, Math.sin(p) * 0.13, 0],
                  [Math.cos(q) * 0.13, Math.sin(q) * 0.13, 0],
                  0.035,
                  k % 2 ? '#3a3a40' : DARK,
                  MAT.bare,
                );
              }
            });
          m.box(-0.2, 0.02, 0.02, 0.26, 0.13, 0.16, '#3f7fb0', MAT.bare);
          m.cyl(0.42, 0.02, 0.1, 0.035, 0.035, 0.28, 7, '#c9ced2', MAT.metal);
          m.at(-0.14, 0, 0.26, () => villager(m, r, { hat: true, arms: 0.6 }), { ry: 1.3, s: 0.86 });
        } else {
          for (const s of [-1, 1]) {
            m.bar([s * 0.6, 0, 0.32], [s * 0.6, 0.66, 0.32], 0.03, CANE, MAT.bare);
            m.bar([s * 0.6, 0, -0.34], [s * 0.6, 0.94, -0.34], 0.03, CANE, MAT.bare);
          }
          // a sheet of striped plastic, tied at the corners
          for (let i = 0; i < 9; i++) {
            const [x, x2] = [(i / 9 - 0.5) * 1.34, ((i + 1) / 9 - 0.5) * 1.34],
              sag = (u: number) => 0.05 * (1 - (u / 0.67) ** 2);
            m.quad(
              [x, 0.66 - sag(x), 0.42],
              [x2, 0.66 - sag(x2), 0.42],
              [x2, 0.95 - sag(x2), -0.4],
              [x, 0.95 - sag(x), -0.4],
              ['#3f7fc8', '#f6f2e8', '#e0461f'][i % 3],
              MAT.bare,
            );
          }
          m.box(0, 0.02, -0.12, 0.7, 0.26, 0.24, '#8a5a34', MAT.bare);
          ['#e9c23a', '#c8402c', '#8fb04a', '#f0e2c4'].forEach((c, i) => {
            m.cyl(-0.27 + i * 0.13, 0.28, -0.14, 0.045, 0.045, 0.11, 8, c, MAT.bare);
            m.cyl(-0.27 + i * 0.13, 0.39, -0.14, 0.047, 0.04, 0.025, 8, RED, MAT.bare);
          });
          m.ball(0.27, 0.35, -0.1, 0.07, '#7a4a30', MAT.bare, 0, 8, 0.9);
          [
            [-0.44, 0.16, '#d8342a'],
            [-0.2, 0.3, '#3f7fc8'],
            [0.1, 0.26, '#d8342a'],
            [0.36, 0.2, '#3f9f6a'],
          ].forEach(([x, z, c]) => stool(m, x as number, z as number, c as string));
          m.at(0, 0, -0.36, () => villager(m, r, { hat: false }), { s: 0.9 });
          for (let i = 0; i < 5; i++)
            m.ball(-0.5, 0.7 - i * 0.05, -0.28, 0.034, i % 2 ? '#e9c23a' : '#8fb04a', MAT.bare, 0, 6);
        }
      },
      { ry: a.ry, s: a.k },
    );
    ctx.light(a.x, a.z, '#ffae5c', 1.9, 1.1);
    ctx.top = 1.05 * a.k;
  },

  // ---------- the trees ----------
  vbamboo: (m, ctx) => {
    const { q } = ctx,
      v = ctx.v % 3;
    if (v === 0)
      for (let i = 0; i < 6; i++)
        clump(m, q, Math.cos(i * 1.05) * (i ? 0.55 : 0), Math.sin(i * 1.05) * (i ? 0.55 : 0), 0, 0.62 + q() * 0.24);
    else if (v === 1) {
      // old and tall, bending over together, and some of it cut and stacked
      for (let i = 0; i < 9; i++) {
        const a = -0.6 + i * 0.15,
          h = 2.1 + q() * 0.5,
          z = -0.34 + (i % 3) * 0.14;
        let p: V3 = [a, 0, z];
        for (let k = 1; k <= 8; k++) {
          const t = k / 8,
            n: V3 = [a * (1 + t * 0.35), h * (t - t ** 4 * 0.2), z + t ** 3 * 0.75];
          m.bar(p, n, 0.06 - t * 0.032, k % 2 ? CANE : BAMBOO, MAT.bare);
          if (k > 3)
            for (let j = 0; j < 3; j++) {
              const b = q() * TAU,
                l = 0.26 + q() * 0.1;
              m.tri(
                n,
                [n[0] + Math.cos(b) * l, n[1] - 0.12, n[2] + Math.sin(b) * l],
                [n[0] + Math.cos(b + 0.5) * l * 0.7, n[1] + 0.03, n[2] + Math.sin(b + 0.5) * l * 0.7],
                j % 2 ? LEAF : '#7fae45',
                MAT.bare,
              );
            }
          p = n;
        }
      }
      for (let i = 0; i < 9; i++) {
        const y = 0.04 + (i > 4 ? 0.07 : 0) + (i > 7 ? 0.07 : 0),
          z = 0.46 + (i % 5) * 0.075 + (i > 4 ? 0.035 : 0);
        m.bar([-0.56, y, z], [0.6, y, z], 0.065, i % 2 ? CANE : '#a9b95a', MAT.bare);
      }
    } else {
      // a young one, yellow in the stem, with shoots coming up all round it
      for (let i = 0; i < 4; i++) clump(m, q, Math.cos(i * 1.6) * 0.3, Math.sin(i * 1.6) * 0.3, 0, 0.44 + q() * 0.1, 5);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + q() * 0.4,
          d = 0.58 + q() * 0.14,
          h = 0.16 + q() * 0.18;
        m.cyl(Math.cos(a) * d, 0, Math.sin(a) * d, 0.055, 0.03, h * 0.55, 7, '#a9784a', MAT.bare);
        m.cyl(Math.cos(a) * d, h * 0.55, Math.sin(a) * d, 0.042, 0, h * 0.6, 7, '#8fb54a', MAT.bare);
      }
    }
    grass(m, ctx, 4);
    ctx.top = [1.3, 2, 0.9][v];
  },
  vpeach: (m, ctx) => {
    const { q } = ctx,
      v = ctx.v % 3,
      petals = (col: Colour) => {
        for (let i = 0; i < 22; i++) m.gem((q() - 0.5) * 1.3, 0.03, (q() - 0.5) * 1.3, 0.026, col, MAT.bare);
      };
    if (v === 0) {
      m.poly(inset(ctx.poly, 0.34), 0.02, '#8a6a42', MAT.bare);
      tree(m, q, 0, 0, 1.5, { leaf: PINK, dots: '#fff2f4' });
      petals('#ffb9c8');
      ctx.top = 1.7;
    } else if (v === 1) {
      // three slim ones, nearly white, leaning over a stone to sit on
      for (const [x, z, s, h] of [
        [-0.42, -0.3, 0.95, 0.2],
        [0.36, -0.42, 1.1, 0],
        [0.5, 0.38, 0.8, 0.1],
      ])
        tree(m, q, x, z, s + h * 0.3, { leaf: '#fbdbe2', dots: '#e86a8c' });
      petals('#fff0f3');
      m.ball(-0.28, 0.05, 0.42, 0.22, '#a59a88', MAT.bare, 0, 8, 0.6);
      ctx.top = 1.3;
    } else {
      // a very old one, trained into a shape, on a stand of its own
      yard(m, ctx, '#c9a66c', 0.28);
      m.box(0, 0, 0, 0.94, 0.16, 0.66, '#7a3a26', MAT.bare);
      m.box(0, 0.16, 0, 0.84, 0.2, 0.52, '#3a6ea0', MAT.bare);
      m.box(0, 0.35, 0, 0.9, 0.04, 0.58, TRIM, MAT.bare);
      let p: V3 = [-0.18, 0.38, 0];
      const way: V3[] = [
        [0.06, 0.56, 0.04],
        [0.2, 0.76, -0.04],
        [-0.02, 0.96, -0.08],
        [-0.22, 1.16, 0.02],
        [0.0, 1.38, 0.06],
      ];
      way.forEach((n, i) => {
        m.bar(p, n, 0.13 - i * 0.018, '#5a3a2a', MAT.bare);
        const s = i % 2 ? -1 : 1,
          tip: V3 =
            i < 4
              ? [n[0] + s * (0.42 - i * 0.05), n[1] + 0.1, n[2] + (i % 2 ? 0.16 : -0.12)]
              : [n[0], n[1] + 0.1, n[2]];
        m.bar(n, tip, 0.05, '#5a3a2a', MAT.bare);
        for (let k = 0; k < 3; k++)
          m.ball(
            tip[0] + (k - 1) * 0.13,
            tip[1] + 0.06 + (k % 2) * 0.04,
            tip[2] + (q() - 0.5) * 0.1,
            0.13,
            mix('#e84a78', PINK, q()),
            MAT.bare,
            0,
            8,
            0.6,
          );
        for (let k = 0; k < 7; k++)
          m.gem(tip[0] + (q() - 0.5) * 0.44, tip[1] + 0.13, tip[2] + (q() - 0.5) * 0.24, 0.028, '#ffe3ea', MAT.bare);
        p = n;
      });
      m.box(0, 0.19, 0.265, 0.2, 0.15, 0.015, RED, MAT.bare);
      petals('#e86a8c');
      ctx.top = 1.5;
    }
  },

  // ---------- the water ----------
  vpaddy: (m, ctx) => {
    const { q } = ctx,
      v = ctx.v % 3;
    if (v === 0) field(m, ctx);
    else if (v === 1) {
      // not planted out yet: seedlings thick in one corner, and the rest in bundles waiting for somebody
      const P = inset(ctx.poly, 0.2),
        at = (u: number, w: number) => mid(mid(P[0], P[1], u), mid(P[3], P[2], u), w);
      field(m, ctx, { rice: false });
      for (let i = 0; i < 9; i++)
        for (let k = 0; k < 9; k++) {
          const p = at(0.04 + i * 0.05, 0.08 + k * 0.1);
          m.cyl(p[0], 0.05, p[1], 0.05, 0, 0.16 + q() * 0.05, 4, k % 2 ? '#b4dc4a' : '#c8e65e', MAT.bare);
        }
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 7; k++) {
          const p = at(0.56 + i * 0.1, 0.06 + k * 0.14);
          for (let j = 0; j < 3; j++)
            m.cyl(
              p[0] + Math.cos(j * 2) * 0.02,
              0.05,
              p[1] + Math.sin(j * 2) * 0.02,
              0.014,
              0,
              0.13,
              3,
              '#8fcf45',
              MAT.bare,
            );
        }
      for (let i = 0; i < 5; i++) {
        const p = at(0.9, 0.1 + i * 0.2);
        m.cyl(p[0], 0.06, p[1], 0.05, 0.03, 0.07, 6, '#e6d9a0', MAT.bare);
        m.cyl(p[0], 0.13, p[1], 0.03, 0.09, 0.14, 6, '#a6d84a', MAT.bare);
      }
    } else {
      // heavy and bowed, a week before the harvest, with a path trodden through it
      field(m, ctx, { cols: ['#c2b23c', '#e0c24a'], tall: 1.35, skip: (x, z) => Math.abs(x - z * 0.3) < 0.1 });
      for (let i = 0; i < 46; i++) {
        const x = (q() - 0.5) * 1.35,
          z = (q() - 0.5) * 1.35;
        if (Math.abs(x - z * 0.3) > 0.14) m.gem(x, 0.26 + q() * 0.06, z, 0.03, '#f0c83c', MAT.bare);
      }
    }
    ctx.top = 0.3;
  },
  vpond: (m, ctx) => {
    const { q } = ctx;
    field(m, ctx, { deep: true, rice: false });
    if (ctx.v % 2) {
      // reeds all round, and a little boat tied up
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU,
          d = 0.62 + q() * 0.1;
        if (i % 9 < 3) continue;
        for (let k = 0; k < 2; k++)
          m.cyl(
            Math.cos(a) * d + k * 0.05,
            0.04,
            Math.sin(a) * d,
            0.025,
            0,
            0.34 + q() * 0.26,
            4,
            k ? '#8fb54a' : LEAF,
            MAT.bare,
          );
        if (i % 4 === 0) m.cyl(Math.cos(a) * d, 0.46, Math.sin(a) * d, 0.026, 0.026, 0.12, 6, '#7a4a2a', MAT.bare);
      }
      m.at(0.06, 0.03, 0.08, () => boat(m, 0.86, 0.3), { ry: 0.7 });
      m.bar([0.06, 0.12, 0], [0.34, 0.2, 0.34], 0.025, CANE, MAT.bare);
    } else {
      // a landing stage, a keep-net hung from it, and a fish that jumps
      for (let i = 0; i < 6; i++)
        m.box(-0.5, 0.17, 0.8 - i * 0.15, 0.3, 0.03, 0.13, i % 2 ? '#a9784a' : '#8f6434', MAT.bare);
      for (const s of [-1, 1])
        for (const z of [0.72, 0.1]) m.bar([-0.5 + s * 0.13, 0, z], [-0.5 + s * 0.13, 0.26, z], 0.035, WOOD, MAT.bare);
      m.cyl(-0.26, 0.04, 0.14, 0.11, 0.13, 0.16, 10, CANE, MAT.bare);
      for (let i = 0; i < 4; i++)
        m.cyl(0.2 + (q() - 0.5) * 0.7, 0.055, -0.3 + (q() - 0.5) * 0.5, 0.12, 0.12, 0.012, 9, LEAF, MAT.bare);
      ctx.part(
        (b) => {
          b.ball(0, 0, 0, 0.07, '#e8862e', MAT.bare, 0, 8, 0.8);
          b.ball(0, 0, 0.07, 0.05, '#ff9d4a', MAT.bare, 0, 7, 0.8);
          b.tri([0, 0, -0.05], [0, 0.08, -0.17], [0, -0.06, -0.16], RED, MAT.bare);
        },
        (t) => {
          const k = (t * 0.45) % 1,
            on = Math.min(1, k * 2.4);
          return trs(0.25, -0.1 + Math.sin(on * Math.PI) * 0.5, -0.3 + on * 0.5, 0, on * 2.6 - 1.2);
        },
      );
    }
    ctx.top = 0.3;
  },
  vducks: turned((m, ctx) => {
    field(m, ctx, { deep: true, rice: false });
    if (ctx.v % 2) {
      // a round woven shelter, and a fence of bamboo to keep them in at night
      m.at(0.3, 0.02, -0.34, () => {
        for (let k = 0; k < 4; k++)
          m.cyl(
            0,
            0.05 + k * 0.1,
            0,
            0.36 - k * k * 0.018,
            0.36 - (k + 1) ** 2 * 0.018,
            0.1,
            12,
            k % 2 ? CANE : '#d6bd6c',
            MAT.bare,
          );
        m.box(-0.1, 0.05, 0.33, 0.2, 0.2, 0.04, DARK, MAT.bare);
      });
      for (let i = 0; i < 15; i++) {
        const a = -0.9 + i * 0.26;
        m.bar(
          [Math.cos(a) * 0.72, 0.02, Math.sin(a) * 0.72],
          [Math.cos(a) * 0.74, 0.34 + (i % 2) * 0.06, Math.sin(a) * 0.74],
          0.022,
          i % 2 ? CANE : BAMBOO,
          MAT.bare,
        );
        const b = a + 0.26;
        m.bar(
          [Math.cos(a) * 0.73, 0.24, Math.sin(a) * 0.73],
          [Math.cos(b) * 0.73, 0.24, Math.sin(b) * 0.73],
          0.016,
          CANE,
          MAT.bare,
        );
      }
      ctx.top = 0.5;
      return;
    }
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
    // leaves like plates, flowers as big as a head, and more of them than water
    field(m, ctx, { deep: true, rice: false });
    const { q } = ctx,
      [a, b] = ctx.v % 2 ? ['#ffffff', '#ffe9f0'] : ['#f0709c', '#ffb3ca'];
    for (let i = 0; i < 17; i++) {
      const t = i * 2.4,
        d = 0.14 * Math.sqrt(i),
        x = Math.cos(t) * d * 1.05,
        z = Math.sin(t) * d * 1.05,
        h = i % 3 === 1 ? 0.01 : 0.14 + q() * 0.2;
      if (h > 0.1) m.bar([x, 0.05, z], [x, 0.05 + h, z], 0.016, LEAF, MAT.bare);
      m.cyl(x, 0.05 + h, z, 0.04, 0.17 + q() * 0.05, 0.035, 10, ['#4f9a5a', '#63ac5c', '#3f8a52'][i % 3], MAT.bare);
    }
    for (let i = 0; i < 6; i++) {
      const t = i * 1.05 + 0.5,
        d = i ? 0.46 : 0,
        x = Math.cos(t) * d,
        z = Math.sin(t) * d,
        y = 0.42 + q() * 0.16,
        open = i % 3 ? 1 : 0.35;
      m.bar([x, 0.05, z], [x, y, z], 0.02, LEAF, MAT.bare);
      for (const [n, out, up] of [
        [8, 0.19, 0.1],
        [6, 0.11, 0.17],
      ])
        for (let k = 0; k < n; k++) {
          const c = (k / n) * TAU,
            at = (v: number, o: number, h: number): V3 => [
              x + Math.cos(v) * o * open,
              y + h,
              z + Math.sin(v) * o * open,
            ];
          m.quad(
            [x, y, z],
            at(c - 0.34, out * 0.6, up * 0.55),
            at(c, out, up),
            at(c + 0.34, out * 0.6, up * 0.55),
            k % 2 ? a : b,
            MAT.bare,
          );
        }
      m.cyl(x, y + 0.01, z, 0.02, 0.045, 0.06, 8, '#ffd257', MAT.bare);
    }
    ctx.top = 0.6;
  },

  // ---------- the lights ----------
  vlantern: (m, ctx) => {
    const v = ctx.v % 4,
      { q } = ctx;
    yard(m, ctx, '#c9a66c', 0.4);
    if (v === 0) {
      m.cyl(0, 0, 0, 0.1, 0.07, 0.1, 8, STONE, MAT.bare);
      m.bar([0, 0, 0], [0, 1.25, 0], 0.045, '#8f1f1c', MAT.bare);
      for (const s of [-1, 1]) {
        m.bar([0, 1.2, 0], [s * 0.34, 1.31, 0], 0.035, '#8f1f1c', MAT.bare);
        lamp(m, s * 0.33, 1, 0, 1.5, s > 0 ? '#ff4a2a' : '#ffae38');
      }
    } else if (v === 1) {
      // one big star on a bent bamboo
      let p: V3 = [-0.4, 0, 0];
      for (let i = 1; i <= 9; i++) {
        const t = i / 9,
          n: V3 = [-0.4 + t ** 2.4 * 0.62, 1.66 * Math.sin(t * 1.75), 0];
        m.bar(p, n, 0.06 - t * 0.03, i % 2 ? CANE : BAMBOO, MAT.bare);
        p = n;
      }
      ctx.part(
        (b) => {
          b.bar([0, 0, 0], [0, -0.2, 0], 0.012, DARK, MAT.bare);
          starLantern(b, 0, -0.52, 0, 0.36, '#ff3a2a');
        },
        (t) => trs(p[0], p[1], 0, Math.sin(t * 0.7) * 0.6, 0, Math.sin(t * 1.3) * 0.09),
      );
    } else if (v === 2) {
      // stone, with the light inside it
      m.cyl(0, 0, 0, 0.32, 0.27, 0.12, 8, '#9d978a', MAT.bare, 0, { smooth: false });
      m.cyl(0, 0.12, 0, 0.11, 0.1, 0.5, 8, '#b3aea4', MAT.bare);
      m.cyl(0, 0.6, 0, 0.14, 0.24, 0.1, 6, '#9d978a', MAT.bare, 0, { smooth: false });
      m.cyl(0, 0.7, 0, 0.13, 0.13, 0.22, 6, '#ffb24a', MAT.bulb);
      for (let k = 0; k < 6; k++)
        m.bar(
          [Math.cos(k * 1.047) * 0.17, 0.7, Math.sin(k * 1.047) * 0.17],
          [Math.cos(k * 1.047) * 0.17, 0.92, Math.sin(k * 1.047) * 0.17],
          0.045,
          '#b3aea4',
          MAT.bare,
        );
      m.cyl(0, 0.92, 0, 0.36, 0.1, 0.2, 6, '#8b857a', MAT.bare, 0, { smooth: false });
      m.ball(0, 1.17, 0, 0.08, '#9d978a', MAT.bare, 0, 7, 1.2);
      flowers(m, q, 0, 0, 16, 0.6, ['#ffd02e', '#ffffff', PINK]);
    } else {
      // silk in every colour, off three branches of one pole
      m.cyl(0, 0, 0, 0.14, 0.1, 0.08, 8, STONE, MAT.bare);
      m.bar([0, 0, 0], [0, 1.6, 0], 0.05, WOOD, MAT.bare);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU,
          h = i % 2 ? 1.54 : 1.16,
          l = i % 2 ? 0.3 : 0.44,
          [x, z] = [Math.cos(a) * l, Math.sin(a) * l];
        m.bar([0, h - 0.06, 0], [x, h, z], 0.026, WOOD, MAT.bare);
        silk(m, x, h - 0.26, z, 1.15, SILKS[i]);
      }
    }
    ctx.light(0, 0, '#ff8f48', 2.4, 1.35);
    ctx.top = [1.3, 1.7, 1.25, 1.65][v];
  },
  // Two lanterns are somebody who makes them.
  vstars: turned((m, ctx) => {
    yard(m, ctx, '#c9a66c', 0.14);
    const { r } = ctx,
      cols = ['#ff3a2a', '#ffb52e', '#3fbf7a', '#4f8fff', '#ff6aa8'];
    for (const x of [-0.72, 0, 0.72]) m.bar([x, 0, -0.46], [x, 1.34, -0.46], 0.045, CANE, MAT.bare);
    for (const y of [1.32, 0.78]) m.bar([-0.8, y, -0.46], [0.8, y, -0.46], 0.035, BAMBOO, MAT.bare);
    for (let i = 0; i < 5; i++) {
      const x = -0.6 + i * 0.3;
      if (i % 2) silk(m, x, 1.02, -0.44, 1.05, cols[(i + ctx.v) % 5]);
      else starLantern(m, x, 1.06, -0.44, 0.17, cols[(i + ctx.v) % 5]);
      if (i % 2) starLantern(m, x, 0.52, -0.44, 0.15, cols[(i + 2 + ctx.v) % 5]);
    }
    // one not finished, which is only split bamboo so far
    m.at(-0.5, 0.3, 0.28, () => {
      for (let i = 0; i < 5; i++) {
        const at = (k: number): V3 => [Math.cos((k * TAU) / 5 + 0.31) * 0.27, Math.sin((k * TAU) / 5 + 0.31) * 0.27, 0];
        m.bar(at(i), at(i + 2), 0.018, CANE, MAT.bare);
      }
    });
    m.box(0.16, 0.02, 0.2, 0.62, 0.012, 0.5, '#d9b85a', MAT.bare);
    m.box(0.3, 0.03, 0.22, 0.26, 0.1, 0.18, '#8a5a34', MAT.bare);
    cols
      .slice(0, 4)
      .forEach((c, i) =>
        m.at(0.3, 0.14 + i * 0.012, 0.22, () => m.box(0, 0, 0, 0.2, 0.01, 0.14, c, MAT.bare), { ry: i * 0.3 }),
      );
    m.at(0.02, 0, 0.24, () => villager(m, r, { hat: false, arms: 0.6 }), { ry: 1.4, s: 0.95 });
    for (let i = 0; i < 6; i++)
      m.bar(
        [0.66, 0.03 + (i % 3) * 0.03, -0.1 + i * 0.03],
        [0.82, 0.03 + (i % 3) * 0.03, 0.5 + i * 0.02],
        0.022,
        CANE,
        MAT.bare,
      );
    ctx.light(0, -0.2, '#ffa050', 2.7, 1.5);
    ctx.top = 1.35;
  }),

  // ---------- the road ----------
  vavenue: (m, ctx) => {
    road(m, ctx);
    const v = ctx.v % 3,
      { q } = ctx;
    verge(ctx, 0.74, [0.2, 0.55, 0.9], (x, z, _, k) => {
      if (v === 1) areca(m, q, x, z, 1.25 + q() * 0.3);
      else
        tree(
          m,
          q,
          x,
          z,
          v ? 0.72 : 0.6,
          v ? { leaf: '#4f9440', dots: '#ff4a24' } : { leaf: k % 2 ? '#ffd44a' : PINK, dots: '#fff4e0' },
        );
    });
    ctx.top = v === 1 ? 1.5 : 0.8;
  },
  vlightroad: (m, ctx) => {
    road(m, ctx);
    const t = ctx.track[0];
    for (const [k, f] of (t ? [0.12, 0.5, 0.88] : []).entries()) {
      const p = along(t, f),
        end = (s: number, y = 1.75): V3 => [p.x + p.d[1] * 0.72 * s, y, p.z - p.d[0] * 0.72 * s];
      if (ctx.v % 2) {
        // hoops of bamboo, with a star under each
        let a = end(-1, 0);
        for (let i = 1; i <= 12; i++) {
          const b = end(-Math.cos((i / 12) * Math.PI), Math.sin((i / 12) * Math.PI) * 1.45);
          m.bar(a, b, 0.045, i % 2 ? CANE : BAMBOO, MAT.bare);
          if (i > 2 && i < 11 && i % 2 && i !== 7)
            m.ball(b[0], b[1] - 0.08, b[2], 0.06, SILKS[(i + k) % 6], MAT.bulb, 0, 7);
          a = b;
        }
        starLantern(m, p.x, 1.16, p.z, 0.22, ['#ff3a2a', '#ffb52e', '#3fbf7a'][k], p.ry);
      } else {
        for (const s of [-1, 1]) m.bar(end(s, 0), end(s), 0.045, '#8f1f1c', MAT.bare);
        string(m, end(-1), end(1), 3, 0.08, 0.9);
      }
    }
    ctx.light(0, 0, '#ff8f48', 2.7, 1.5);
    ctx.top = 1.75;
  },

  // ---------- the hill ----------
  vhillhouse: uphill((m, ctx) => {
    const { q, r } = ctx;
    ledge(m, ctx, 1.5, 1.35);
    if (ctx.v % 2) {
      // on posts, with a deep roof of palm leaves and the steps going up under it
      for (const s of [-1, 0, 1])
        for (const e of [-1, 1])
          m.bar([s * 0.5, 0, e * 0.28 - 0.06], [s * 0.5, 0.42, e * 0.28 - 0.06], 0.055, WOOD, MAT.bare);
      m.box(0, 0.38, -0.02, 1.3, 0.05, 0.9, '#a9784a', MAT.bare);
      m.box(0, 0.43, -0.08, 1.1, 0.4, 0.58, '#9a6a3c', MAT.bare);
      for (let i = 0; i < 9; i++) m.box(-0.5 + i * 0.125, 0.43, 0.215, 0.02, 0.4, 0.015, '#7a5230', MAT.bare);
      m.box(0.2, 0.55, 0.22, 0.22, 0.18, 0.02, '#ffbe68', MAT.window, 0.2);
      m.at(0, 0, -0.04, () => thatch(m, 1.56, 1.16, 0.84, 0.72, '#9c7a3c'));
      for (let i = 0; i < 5; i++) m.box(-0.28, i * 0.09, 0.68 - i * 0.07, 0.26, 0.035, 0.08, CANE, MAT.bare);
      for (let i = 0; i < 9; i++)
        m.bar(
          [0.3 + (i % 3) * 0.09, 0.03 + Math.floor(i / 3) * 0.08, -0.3],
          [0.3 + (i % 3) * 0.09, 0.03 + Math.floor(i / 3) * 0.08, 0.1],
          0.07,
          '#8a5a34',
          MAT.bare,
        );
      ctx.light(0, 0.5, '#ffb060', 1.5, 0.8);
      ctx.smoke(0.1, 1.5, -0.1, 'smoke');
      ctx.top = 1.6;
      return;
    }
    // walls of beaten earth as thick as an arm, a low dark roof, maize hung up to dry, and a wall of stones round it
    const wall = '#d29a4a';
    m.at(0, 0.03, -0.16, () => {
      m.box(0, 0, 0, 1.2, 0.54, 0.62, wall, MAT.bare);
      for (let i = 1; i < 4; i++) m.box(0, i * 0.13, 0, 1.21, 0.012, 0.63, '#b07c34', MAT.bare);
      m.box(-0.06, 0, 0.315, 0.24, 0.42, 0.015, '#4a3120', MAT.bare);
      m.box(0.36, 0.22, 0.315, 0.13, 0.13, 0.015, '#ffbe68', MAT.window, 0.3);
      m.box(-0.4, 0.22, 0.315, 0.13, 0.13, 0.015, '#ffbe68', MAT.window, 0.6);
      gable(m, 1.5, 1.14, 0.5, 0.36, '#5e5a58', wall, 12);
      for (let i = 0; i < 7; i++)
        for (let k = 0; k < 3; k++)
          m.cyl(-0.5 + i * 0.166, 0.34 - k * 0.07, 0.42, 0.028, 0.02, 0.08, 6, k % 2 ? '#f2a81e' : '#ffc83a', MAT.bare);
      m.bar([-0.56, 0.45, 0.42], [0.56, 0.45, 0.42], 0.022, WOOD, MAT.bare);
    });
    for (let i = 0; i < 15; i++) {
      const x = -0.7 + i * 0.1;
      if (Math.abs(x) > 0.16)
        for (const y of [0.06, 0.15])
          m.ball(
            x + (y > 0.1 ? 0.05 : 0),
            y,
            0.56,
            0.068,
            pick(q, ['#8d8a80', '#a59a88', '#79756c']),
            MAT.bare,
            0,
            6,
            0.8,
          );
    }
    if (!ctx.spring) tree(m, r, 0.56, 0.3, 0.6, { leaf: '#f6a9bd', dots: '#fff2f4', y: 0.02 });
    ctx.light(0, 0.4, '#ffb060', 1.6, 0.8);
    ctx.smoke(0.3, 0.95, -0.2, 'smoke');
    ctx.top = 1;
  }),
  vhillwood: (m, ctx) => {
    const { q } = ctx,
      pines = ctx.v % 2;
    for (let i = 0; i < (pines ? 9 : 7); i++) {
      const a = i * 0.95,
        d = i ? (0.35 + q() * 0.4) * (ctx.spring ? 0.6 : 1) : 0,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        y = ctx.ground(x, z) - 0.1;
      if (pines) {
        // tall, bare below, with their needles in flat shelves
        const h = 1.1 + q() * 0.5;
        m.bar([x, y, z], [x + 0.04, y + h, z], 0.055, '#8a5a3c', MAT.bare);
        for (let k = 0; k < 4; k++)
          m.cyl(
            x + 0.03,
            y + h * (0.52 + k * 0.14),
            z,
            0.3 - k * 0.06,
            0.04,
            0.15,
            7,
            k % 2 ? '#2f6f4f' : '#3f7f56',
            MAT.bare,
            0,
            { smooth: false },
          );
      } else tree(m, q, x, z, 0.75 + q() * 0.3, { y, leaf: pick(q, ['#4f8f3e', '#3f7f45', '#6fa03e']) });
    }
    ctx.top = 1;
  },

  // ---------- the river ----------
  vstilts: across((m, ctx) => {
    const { r } = ctx;
    for (const x of [-0.5, 0, 0.5])
      for (const z of [-0.42, 0.34]) m.bar([x, -0.6, z], [x, 0.26, z], 0.05, '#7a5636', MAT.bare);
    m.box(0, 0.22, 0.02, 1.5, 0.045, 1.2, '#a9784a', MAT.bare);
    if (ctx.v % 2) {
      // palm leaves on everything, nets hung up on the deck
      m.box(-0.06, 0.26, -0.16, 0.92, 0.46, 0.6, '#b8975a', MAT.bare);
      for (let i = 0; i < 4; i++) m.box(-0.06, 0.28 + i * 0.11, -0.16, 0.94, 0.02, 0.62, '#96783f', MAT.bare);
      m.box(-0.1, 0.26, 0.145, 0.24, 0.38, 0.015, '#4a3120', MAT.bare);
      m.at(-0.06, 0, -0.16, () => thatch(m, 1.3, 1, 0.7, 0.5, '#a5894a'));
      for (const s of [-1, 1]) m.bar([s * 0.56, 0.26, 0.54], [s * 0.56, 0.84, 0.54], 0.03, CANE, MAT.bare);
      for (let i = 0; i < 12; i++)
        m.bar(
          [-0.56 + i * 0.1, 0.82 - Math.sin((i / 11) * Math.PI) * 0.1, 0.54],
          [-0.54 + i * 0.098, 0.34, 0.56],
          0.01,
          '#8fd0c0',
          MAT.bare,
        );
      for (let i = 0; i < 4; i++)
        m.bar([-0.56, 0.78 - i * 0.12, 0.54], [0.56, 0.78 - i * 0.12, 0.54], 0.01, '#8fd0c0', MAT.bare);
      ctx.light(0, 0.4, '#ffb060', 1.5, 0.8);
      ctx.top = 1.2;
    } else {
      // painted boards and a tiled roof, washing out on the line, and the boat below
      const wall = ['#6fa898', '#c98a68', '#8fa4b0'][Math.floor(ctx.v / 2) % 3];
      m.box(-0.1, 0.26, -0.16, 1, 0.54, 0.66, wall, MAT.bare);
      for (let i = 0; i < 9; i++)
        m.box(-0.57 + i * 0.118, 0.26, 0.175, 0.014, 0.54, 0.012, mix(wall, '#1d2a30', 0.3), MAT.bare);
      m.box(-0.32, 0.26, 0.18, 0.22, 0.42, 0.015, '#f3ead6', MAT.bare);
      m.box(0.1, 0.42, 0.18, 0.28, 0.2, 0.015, '#ffce80', MAT.window, 0.3);
      m.at(-0.1, 0, -0.1, () => gable(m, 1.26, 1.08, 0.78, 0.34, '#8c6350', wall, 13));
      for (const x of [-0.66, 0.66]) m.bar([x, 0.26, 0.52], [x, 0.74, 0.52], 0.028, CANE, MAT.bare);
      m.bar([-0.66, 0.72, 0.52], [0.66, 0.72, 0.52], 0.01, TRIM, MAT.bare);
      ['#e0461f', '#f3ead6', '#4f7fd0', '#f2b632', '#f3ead6'].forEach((c, i) =>
        m.box(-0.46 + i * 0.22, 0.72 - (i % 2 ? 0.26 : 0.2), 0.52, 0.15, i % 2 ? 0.26 : 0.2, 0.012, c, MAT.bare),
      );
      pot(m, r, 0.56, 0.1, '#ffd02e', 0.8);
      m.at(0.3, WATER - 0.03, 0.9, () => boat(m, 0.75, 0.26, '#3f7f8a'), { ry: 1.4 });
      ctx.light(0, 0.4, '#ffc070', 1.6, 0.85);
      ctx.top = 1.2;
    }
    for (let i = 0; i < 4; i++)
      m.bar([-0.34, 0.2 - i * 0.12, 0.66], [-0.14, 0.2 - i * 0.12, 0.66], 0.025, CANE, MAT.bare);
  }),
  vbamboobridge: across((m, ctx) => {
    if (ctx.v % 2) {
      // planks on a row of old drums. It goes up and down with the river.
      for (let i = 0; i < 6; i++)
        ctx.part(
          (b) => {
            b.at(
              0,
              0,
              0,
              () => b.cyl(0, -0.3, 0, 0.12, 0.12, 0.6, 10, ['#3f7fb0', '#c8402c', '#3f9f6a'][i % 3], MAT.bare),
              { rx: Math.PI / 2 },
            );
            for (let k = 0; k < 3; k++)
              b.box(-0.12 + k * 0.12, 0.12, 0, 0.1, 0.03, 0.5, k % 2 ? '#a9793f' : '#8f6434', MAT.bare);
            for (const s of [-1, 1]) {
              b.bar([0, 0.12, s * 0.24], [0, 0.42, s * 0.24], 0.022, CANE, MAT.bare);
              b.bar([-0.18, 0.4, s * 0.24], [0.18, 0.4, s * 0.24], 0.018, '#e9d6ae', MAT.bare);
            }
          },
          (t) => trs(-0.9 + i * 0.36, WATER + 0.03 + puff(i, t) * 0.014, 0, 0, 0, puff(i + 2, t) * 0.03),
        );
      ctx.top = 0.4;
      return;
    }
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
  vedge: (m, ctx) => {
    // what stands here comes from next door, and the rest is grass
    const { q } = ctx;
    grass(m, ctx, 6);
    const k = q();
    if (k < 0.24) banana(m, q, (q() - 0.5) * 0.9, (q() - 0.5) * 0.9);
    else if (k < 0.5) flowers(m, q, (q() - 0.5) * 0.9, (q() - 0.5) * 0.9, 6, 0.22, ['#ffe08a', '#ffffff', PINK]);
    ctx.top = 0.1;
  },
};
Object.assign(MODELS, VARIED);
