// Turns a town into something alive: meshes, light, weather, people, a train.
import { signed, SIGN } from './words.ts';
import { Builder, MAT, rgb, trs, mul } from './mesh.ts';
import { grounds } from './fun.ts';
import { rise } from './rail.ts';
import { MODELS, edge as sideOf, conifer, person, penguin, deer, sleigh } from './models.ts';
import { doorstep, tracks } from './outdoors.ts';
import './districts.ts';
import { guest, village, welcome } from './guest.ts';
import { Life, REACT, RUNS, piste } from './life.ts';
import { sideMid, WATERLINE } from './land.ts';
import { HOMES, WATER } from './town.ts';
import { rng } from './grid.ts';
import { BALL } from './render.ts';
import { drawWord } from './letters.ts';
import { Table } from './table.ts';
import type { Speaker } from './chatter.ts';
import type { Grounds } from './fun.ts';
import type { Plot, V2 } from './grid.ts';
import type { Land, River } from './land.ts';
import type { Actor } from './life.ts';
import type { Colour, Mat4x3, V3 } from './mesh.ts';
import type { Ctx, Halt, Pose, Side } from './models.ts';
import type { High, Tile } from './rail.ts';
import type { Item, Light, Mesh, Renderer, Scene } from './render.ts';
import type { Cell, Town } from './town.ts';

// ---------- what a world is made of ----------
interface Part {
  mesh: Mesh;
  move: (t: number) => Pose;
  glass?: boolean;
}
interface Lamp {
  x: number;
  z: number;
  col: number[];
  rad: number;
  k: number;
  fire: boolean;
  ph: number;
}
interface Smoke {
  x: number;
  y: number;
  z: number;
  kind?: string;
  wait: number;
}
// A plot as it stands: what it looks like, and how it is moving.
interface Standing {
  facing: number; // which way the front of it looks
  look: string;
  n?: number;
  sig: string;
  mesh: Mesh | null;
  parts: Part[];
  lights: Lamp[];
  smokes: Smoke[];
  halt?: Halt;
  c: V2;
  y: number;
  top: number;
  perch: number[];
  hot: boolean;
  born: number;
  hop: number;
  poke: number;
  boost: number;
  spun?: number;
  how?: string;
}
interface Walker extends Actor {
  at: number;
  to: number;
  f: number;
  x: number;
  z: number;
  ry: number;
  ph: number;
  off: V2;
  pause: number;
  still?: boolean;
} // `walk` moves these, and not `move`
interface Spark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  g: number;
  life: number;
  max: number;
  size: number;
  grow?: number;
  col: number[] | null;
  quick?: number;
  tone?: number;
  a: number;
  drag: number;
  star?: boolean;
}
interface Rocket {
  x: number;
  y: number;
  z: number;
  t: number;
  cols: number[][];
}
interface Flash {
  x: number;
  z: number;
  t: number;
  col: number[];
}
interface Meteor {
  t: number;
  life: number;
  a: number;
  da: number;
  e: number;
  de: number;
}
interface Flakes {
  p: Float32Array;
  v: Float32Array;
  s: Float32Array;
  up: Uint8Array;
  q: Float32Array;
}
interface Cloud {
  a: number;
  d: number;
  y: number;
  s: number;
  w: number;
}
interface Sky {
  star: number;
  more: number;
  lights: number;
  glow: number;
  snow: number;
  fall: number;
}
type Drawn = { mesh: Mesh };
type Moods = Light & Record<string, number & number[]>; // to go through every colour alike

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const scale = (hex: string, k: number) => rgb(hex).map((v) => v * k);

// The light over twenty-four days: a pale first morning, a gold week, a red one, then the night.
const MOODS = (
  [
    {
      t: 0.0,
      skyT: ['#5f9fcb', 0.85],
      skyB: ['#f3dccb', 0.72],
      sun: [-0.62, 0.62, 0.62],
      sunCol: ['#ffe6c4', 0.92],
      ambS: ['#a3c4ea', 0.44],
      ambG: ['#b9b4c0', 0.32],
      roomT: ['#a9cfc3', 0.62],
      roomB: ['#f1dcc2', 0.7],
      night: 0,
    },
    {
      t: 0.36,
      skyT: ['#4f98cc', 0.85],
      skyB: ['#ffdfae', 0.75],
      sun: [-0.7, 0.55, 0.55],
      sunCol: ['#ffcf88', 1.05],
      ambS: ['#9fc0e8', 0.42],
      ambG: ['#c4ab98', 0.32],
      roomT: ['#e9cf9f', 0.7],
      roomB: ['#f6dcb4', 0.78],
      night: 0.04,
    },
    {
      t: 0.62,
      skyT: ['#5d6fae', 0.9],
      skyB: ['#ff9566', 0.8],
      sun: [-0.86, 0.34, 0.38],
      sunCol: ['#ff8a4a', 1.25],
      ambS: ['#8f8ccb', 0.42],
      ambG: ['#b57f80', 0.32],
      roomT: ['#8d4a4f', 0.6],
      roomB: ['#c4705a', 0.62],
      night: 0.42,
    },
    {
      t: 0.82,
      skyT: ['#27336f', 0.8],
      skyB: ['#c07a98', 0.7],
      sun: [-0.7, 0.5, 0.5],
      sunCol: ['#9a86d8', 0.75],
      ambS: ['#6f78c0', 0.42],
      ambG: ['#6f5a80', 0.3],
      roomT: ['#2c4f4a', 0.62],
      roomB: ['#5a4340', 0.5],
      night: 0.8,
    },
    {
      t: 1.0,
      skyT: ['#0a1440', 0.8],
      skyB: ['#33589c', 0.62],
      sun: [-0.55, 0.62, 0.55],
      sunCol: ['#a6c4ff', 0.62],
      ambS: ['#5f80c8', 0.36],
      ambG: ['#3a4470', 0.26],
      roomT: ['#17493f', 0.75],
      roomB: ['#123a33', 0.62],
      night: 1,
    },
  ] as Record<string, number | (string | number)[]>[]
).map((m) =>
  Object.fromEntries(
    Object.entries(m).map(([k, v]) => [
      k,
      Array.isArray(v) && typeof v[0] === 'string' ? scale(...(v as [string, number])) : v,
    ]),
  ),
) as unknown as Light[];

// The village's day is a whole one, from one in the morning to midnight, and `t` is the hour of it.
const colours = (m: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(m).map(([k, v]) => [
      k,
      Array.isArray(v) && typeof v[0] === 'string' ? rgb(v[0]).map((x) => x * (v[1] as number)) : v,
    ]),
  ) as unknown as Moods;
const HOURS: Moods[] = [
  {
    t: 1,
    skyT: ['#1c2c66', 0.85],
    skyB: ['#4a6fa8', 0.62],
    sun: [0.5, 0.66, 0.5],
    sunCol: ['#b4cdfa', 0.78],
    ambS: ['#6f8fd0', 0.44],
    ambG: ['#4a5478', 0.32],
    roomT: ['#4a2a2c', 0.6],
    roomB: ['#3a2226', 0.6],
    night: 0.86,
  },
  {
    t: 4.6,
    skyT: ['#2b3f80', 0.85],
    skyB: ['#7a86b4', 0.66],
    sun: [0.6, 0.55, 0.5],
    sunCol: ['#b0bff0', 0.74],
    ambS: ['#7f95cf', 0.46],
    ambG: ['#585a78', 0.32],
    roomT: ['#5c3434', 0.62],
    roomB: ['#4c2e30', 0.6],
    night: 0.7,
  },
  {
    t: 6.4,
    skyT: ['#7fa3cf', 0.85],
    skyB: ['#ffc49a', 0.78],
    sun: [0.82, 0.36, 0.44],
    sunCol: ['#ffc088', 1.05],
    ambS: ['#a9b9dc', 0.44],
    ambG: ['#a08c78', 0.32],
    roomT: ['#c98f76', 0.64],
    roomB: ['#e8bd98', 0.66],
    night: 0.18,
  },
  {
    t: 9,
    skyT: ['#5fa6d3', 0.88],
    skyB: ['#e8efdc', 0.76],
    sun: [0.5, 0.74, 0.46],
    sunCol: ['#fff0cc', 1.02],
    ambS: ['#a9cbe6', 0.44],
    ambG: ['#a9ad84', 0.34],
    roomT: ['#e0b98a', 0.66],
    roomB: ['#f2dcb6', 0.72],
    night: 0,
  },
  {
    t: 15,
    skyT: ['#579fcf', 0.87],
    skyB: ['#f7e4b8', 0.76],
    sun: [-0.45, 0.76, 0.48],
    sunCol: ['#ffe2a6', 1.08],
    ambS: ['#a6c6e4', 0.43],
    ambG: ['#b0a57c', 0.33],
    roomT: ['#e2b27c', 0.68],
    roomB: ['#f4d6a6', 0.74],
    night: 0,
  },
  {
    t: 17.6,
    skyT: ['#6b6aa8', 0.9],
    skyB: ['#ff8a58', 0.82],
    sun: [-0.86, 0.33, 0.4],
    sunCol: ['#ff7f48', 1.25],
    ambS: ['#a08cc0', 0.42],
    ambG: ['#b07a6a', 0.33],
    roomT: ['#9a3f38', 0.62],
    roomB: ['#cf6a4c', 0.64],
    night: 0.34,
  },
  {
    t: 19.4,
    skyT: ['#2c2f6c', 0.82],
    skyB: ['#b06a80', 0.68],
    sun: [-0.66, 0.52, 0.5],
    sunCol: ['#8f84cf', 0.7],
    ambS: ['#6c76bc', 0.42],
    ambG: ['#6c5668', 0.3],
    roomT: ['#5a2428', 0.62],
    roomB: ['#6a3330', 0.54],
    night: 0.82,
  },
  {
    t: 24,
    skyT: ['#0a1236', 0.8],
    skyB: ['#33508c', 0.6],
    sun: [-0.5, 0.64, 0.55],
    sunCol: ['#9dbcf6', 0.56],
    ambS: ['#5a78be', 0.35],
    ambG: ['#43425e', 0.27],
    roomT: ['#54191c', 0.66],
    roomB: ['#3c1418', 0.62],
    night: 1,
  },
].map(colours);
export const hourMood = (hour: number): Light => blend(HOURS, hour);
export function mood(t: number): Light {
  return blend(MOODS as unknown as Moods[], t);
}
function blend(MOODS: Moods[], t: number): Light {
  let i = 0;
  while (i < MOODS.length - 2 && t > MOODS[i + 1].t) i++;
  const a = MOODS[i] as Moods,
    b = MOODS[i + 1] as Moods,
    f = clamp((t - a.t) / (b.t - a.t)),
    out: Moods = {} as Moods;
  for (const k in a)
    out[k] = (Array.isArray(a[k]) ? a[k].map((v, j) => v + (b[k][j] - v) * f) : a[k] + (b[k] - a[k]) * f) as number &
      number[];
  return out;
}

const INDOORS: Record<string, string[]> = {
  home: ['house', 'townhall', 'hotel', 'lodge', 'keeper', 'treehouse', 'igloo', 'hut', 'houseboat', 'watermill'],
  market: ['market', 'stalls', 'treelot', 'arcade'],
  ride: ['carousel', 'ferris', 'helter', 'swings'],
  bath: ['spring', 'spa', 'bathhouse'],
  fire: ['bonfire', 'tents', 'cookout'],
  school: ['school', 'library'],
}; // where to knock
welcome(({ life }) => Object.assign(INDOORS, life.VINDOORS));
// Steps of rice, on a hill in the village.
const stepped = (town: Town, i: number) => !!town.village && village().rules.STEPPED.has(town.cells[i]?.kind as string);
const SIZE = 1.17; // models are drawn for a slightly smaller plot
const PETALS = ['#ffb3c6', '#ffd257', '#ff8fae'].map((c) => rgb(c));
const FLAKES = 3400,
  DRIFT = 420;

// A pencil, cut into the brass like the letters: a dark groove, with light on its lower lip.
const PENCIL = [
  [-0.62, -0.2, 0.36, -0.2, 0.36, 0.2, -0.62, 0.2, 1],
  [0.36, -0.2, 0.74, 0, 0.36, 0.2],
  [-0.38, -0.2, -0.38, 0.2],
]; // the wood, the point, and the band of the rubber
function pencil(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  c.lineWidth = size * 0.1;
  c.lineJoin = c.lineCap = 'round';
  for (const [dx, dy, col] of [
    [size * 0.03, size * 0.055, '#f7dfa6'],
    [0, 0, '#5a2410'],
  ] as const) {
    c.save();
    c.translate(dx, dy);
    c.rotate(2.36);
    c.strokeStyle = c.fillStyle = col;
    for (const l of PENCIL) {
      c.beginPath();
      for (let i = 0; i + 1 < l.length; i += 2) c.lineTo(l[i] * size, l[i + 1] * size);
      if (l.length % 2) c.closePath();
      c.stroke();
    }
    c.beginPath();
    c.moveTo(0.76 * size, 0);
    c.lineTo(0.58 * size, -0.1 * size);
    c.lineTo(0.58 * size, 0.1 * size);
    c.fill();
    c.restore();
  }
  c.restore();
}
// At midnight the whole sky goes off, whatever the village has built.
const midnight = (town: Town | undefined): V2 | null => (town?.village && town.done ? [0, 0] : null);
// What a ski run had better not go through on its way out of the mountain.
function obstacles({ cells, land, look: { track }, grid }: Town): V3[] {
  const out: V3[] = [];
  if (!land.peaks.length) return out;
  cells.forEach((c, i) => {
    if (c && !c.rail && land.kind[i] === 'flat') out.push([...grid[i].c, 0.85]);
  });
  track.forEach((t, i) => {
    for (const s of t.sides) {
      const m = sideMid(grid[i].poly, s);
      out.push([...m, land.kind[grid[i].near[s]] === 'peak' ? 1 : 0.5]);
    }
    out.push([...grid[i].c, 0.5]);
  });
  return out;
}

export class World {
  declare gfx: Renderer;
  declare time: number;
  declare plots: Standing[];
  declare actors: Actor[];
  declare sparks: Spark[];
  declare rockets: Rocket[];
  declare flashes: Flash[];
  declare meteors: Meteor[];
  declare tuck: number;
  declare day: number;
  declare dusk: number;
  declare aurora: number;
  declare fade: number;
  declare hover: number;
  declare k: number;
  declare life: Life;
  declare table: Table;
  declare town: Town;
  declare meshes: Record<string, Mesh>;
  declare plaqueText: string | null;
  declare sealed: boolean;
  declare bulbs: number; // how many are lit on the stand
  declare glowing: number; // the northern lights
  declare levelled: string;
  declare trackKey: string | null;
  declare pointKey: number | string;
  declare grounds: Grounds;
  declare roads: boolean[];
  declare under: Set<number>;
  declare ground: Drawn;
  declare water: Drawn | null;
  declare track: Drawn | null;
  declare stand: Drawn;
  declare days?: Drawn;
  declare seams: Drawn;
  declare cursor: Drawn | null;
  declare spray: [number, number, number, number[]] | null;
  declare sleighBorn?: number;
  declare fireAt: V2 | null;
  declare nextFire?: number;
  declare beat?: number;
  declare wantAurora: number;
  declare f: Flakes;
  declare clouds: Cloud[];
  declare wind: number;
  declare air: number;
  declare settled: number;
  declare drift: number;
  declare sky: Sky;
  declare hue: number;
  declare tint: number;
  declare light: Light;
  declare from?: number[];
  declare calm?: boolean; // where it is seen from, and whether it should keep still
  declare hear?: (kind: string, x: number, z: number, loud?: number) => void;
  declare speak?: (who: Speaker, does?: string, asked?: boolean) => void;
  declare boom?: () => void; // what others make of it
  constructor(gfx: Renderer) {
    this.gfx = gfx;
    this.time = 0;
    this.plots = [];
    this.actors = [];
    this.sparks = [];
    this.rockets = [];
    this.flashes = [];
    this.tuck = 1;
    this.day = 0;
    this.dusk = 0;
    this.aurora = 0;
    this.fade = 0;
    this.hover = -1;
    this.k = 1;
    this.life = new Life(this);
    this.table = new Table(this);
    this.weather();
    this.base();
    this.bulbs = -1;
    this.glowing = 0;
    this.meshes = {};
    this.plaqueText = null;
    this.sealed = true; // whether the name is past changing
  }
  // Whether the page is dark behind its words at that hour of the village's day.
  darkAt(hour: number) {
    return hourMood(hour).night > 0.3;
  }
  make(fn: (b: Builder) => void) {
    const b = new Builder();
    fn(b);
    return this.gfx.mesh(b.data);
  }

  // ---------- scenery ----------
  terrain(town: Town) {
    const { land, scale: K } = town,
      patch = town.village ? village().rules.patches(town) : null,
      // under rice on the hill the ground makes way, for the cut is drawn with the rice
      at = (x: number, z: number) => land.at(x, z) - (patch ? 0.4 * Math.min(1, patch(x, z) / 0.3) : 0);
    // the ground, shaped once for every new globe
    this.gfx.free(this.ground?.mesh);
    this.gfx.free(this.water?.mesh);
    this.water = null;
    const r = rng(12),
      hilly = land.peaks.length > 0 || !!land.river; // shaped at all
    const full = K > 0.8 && K < 1,
      lip = full ? 8.8 : 8.45,
      y = (d: number, a: number) =>
        d > lip ? (d - lip) * (0.42 + 0.16 * Math.sin(a * 5) + 0.1 * Math.sin(a * 11)) : 0;
    this.ground = {
      mesh: this.make((b) => {
        const up: V3 = [0, 1, 0];
        if (hilly) {
          const N = 46,
            S = 132,
            h = [...Array(N + 1)].map((_, k) =>
              [...Array(S)].map((_, i) => {
                const d = (k / N) * 9.2,
                  a = (i / S) * TAU;
                return y(d, a) + at((Math.cos(a) * d) / K, (Math.sin(a) * d) / K) * K;
              }),
            );
          const p = (k: number, i: number): V3 => {
            const d = (k / N) * 9.2,
              a = (i / S) * TAU;
            return [Math.cos(a) * d, h[k][((i % S) + S) % S], Math.sin(a) * d];
          };
          const n = (k: number, i: number): V3 => {
            const u = p(Math.min(N, k + 1), i),
              v = p(Math.max(0, k - 1), i),
              s = p(k || 1, i + 1),
              t = p(k || 1, i - 1),
              e = [u[0] - v[0], u[1] - v[1], u[2] - v[2]],
              f = [s[0] - t[0], s[1] - t[1], s[2] - t[2]],
              c = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]],
              l = Math.hypot(...c) || 1;
            return k ? (c.map((q) => (q / l) * Math.sign(c[1] || 1)) as V3) : up;
          };
          for (let k = 0; k < N; k++)
            for (let i = 0; i < S; i++)
              b.quad(p(k, i), p(k, i + 1), p(k + 1, i + 1), p(k + 1, i), '#ffffff', MAT.ground, 0, [
                n(k, i),
                n(k, i + 1),
                n(k + 1, i + 1),
                n(k + 1, i),
              ]);
        }
        const R = hilly ? [] : [0, 1.5, 3, 4.5, 6, 7, 7.6, lip, full ? 9 : 8.8, 9.2],
          seg = 72;
        for (let k = 0; k < R.length - 1; k++)
          for (let i = 0; i < seg; i++) {
            const a = (i / seg) * TAU,
              c = ((i + 1) / seg) * TAU,
              p = (d: number, q: number): V3 => [Math.cos(q) * d, y(d, q), Math.sin(q) * d];
            b.quad(p(R[k], a), p(R[k], c), p(R[k + 1], c), p(R[k + 1], a), '#ffffff', MAT.ground, 0, [up, up, up, up]);
          }
        const mouths = land.river ? [land.river.at(land.river.L), ...(land.fall ? [] : [land.river.at(0)])] : [];
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * TAU + r() * 0.1,
            d = (full ? 8.97 : 8.72) + r() * (full ? 0.06 : 0.12);
          const big = r(),
            tint = r();
          if (mouths.some((m) => Math.hypot(Math.cos(a) * d - m[0] * K, Math.sin(a) * d - m[1] * K) < 0.9)) continue;
          if (town.village) {
            village().models.clump(
              b,
              r,
              Math.cos(a) * d,
              Math.sin(a) * d,
              y(d, a) - 0.04,
              full ? 0.42 + big * tint * 0.3 : 0.62 + big * tint * 0.5,
            );
            continue;
          }
          conifer(b, r, Math.cos(a) * d, Math.sin(a) * d, full ? 0.24 + big * tint * 0.3 : 0.42 + big * tint * 0.8, {
            y: y(d, a) - 0.04,
            tint: 0.3,
          });
        }
      }),
    };
    if (land.river)
      this.water = {
        mesh: this.make((b) => {
          // colour carries how far along, how far across, and how white the water is
          const { river, fall } = land as Land & { river: River },
            n = 90,
            w = 0.8,
            up: V3 = [0, 1, 0],
            at = (s: number, o: number): V3 => {
              const p = river.at(s),
                d = river.dir(Math.max(0.05, Math.min(river.L - 0.05, s)), 0.05);
              return [p[0] + d[1] * o, WATERLINE, p[1] - d[0] * o];
            };
          const flow = (P: V3[], U: V3[], normals: V3[]) =>
            [
              [0, 1, 2],
              [0, 2, 3],
            ].forEach((t) => t.forEach((k) => b.d.push(...P[k], ...normals[k], ...U[k], MAT.water, 1)));
          const white = (s: number) => (fall ? 0.55 : 0) * Math.max(0, 1 - Math.max(0, s - 0.5) / 1.5);
          for (let i = 0; i < n; i++)
            for (const [o, e] of [
              [-w, 0],
              [0, w],
            ]) {
              const s = (river.L * i) / n,
                t = (river.L * (i + 1)) / n;
              flow(
                [at(s, o), at(t, o), at(t, e), at(s, e)],
                [
                  [s, o, white(s)],
                  [t, o, white(t)],
                  [t, e, white(t)],
                  [s, e, white(s)],
                ],
                [up, up, up, up],
              );
            }
          this.spray = null;
          if (!fall) return;
          // Out from between the rocks, along the ledge, and over.
          const along = [-fall.in[1], fall.in[0]],
            y0 = WATERLINE - 0.02,
            H = fall.h + 0.05 - y0,
            N = 16,
            half = (u: number) => 0.3 + 0.1 * u,
            v = (u: number, o: number): V3 => {
              const e = u < 0.3 ? 0.95 - (u / 0.3) * 0.6 : 0.35 - ((u - 0.3) / 0.7) * 0.72,
                q = u < 0.3 ? 0 : ((u - 0.3) / 0.7) ** 1.7;
              return [
                fall.at[0] + fall.in[0] * e + along[0] * o * half(u),
                y0 + H * (1 - q),
                fall.at[1] + fall.in[1] * e + along[1] * o * half(u),
              ];
            };
          const nor: V3 = [-fall.in[0] * 0.8, 0.6, -fall.in[1] * 0.8];
          for (let i = 0; i < N; i++)
            for (let j = 0; j < 4; j++) {
              const [u, t] = [i / N, (i + 1) / N],
                [o, e] = [-1 + j / 2, -0.5 + j / 2],
                uv = (u: number, o: number): V3 => [u * 1.7, o * 0.4, u < 0.25 ? 0.75 : 1];
              flow(
                [v(u, o), v(u, e), v(t, e), v(t, o)],
                [uv(u, o), uv(u, e), uv(t, e), uv(t, o)],
                [nor, nor, nor, nor],
              );
            }
          const stone = (e: number, o: number, R: number, y: number, k: Colour) =>
            b.ball(
              fall.at[0] + fall.in[0] * e + along[0] * o,
              y,
              fall.at[1] + fall.in[1] * e + along[1] * o,
              R,
              k,
              0,
              0,
              7,
              0.85,
            );
          for (const m of [-1, 1]) {
            stone(0.32, m * 0.52, 0.24, fall.h - 0.02, '#77727a');
            stone(0.12, m * 0.6, 0.26, fall.h * 0.55, '#6f6a72');
            stone(-0.02, m * 0.62, 0.24, fall.h * 0.15, '#7d7880');
            stone(0.8, m * 0.36, 0.2, fall.h + 0.02, '#837d85');
            stone(-0.34, m * 0.56, 0.13, WATERLINE, '#6f6a72');
          }
          stone(1.0, 0, 0.27, fall.h + 0.06, '#77727a');
          this.spray = [fall.at[0] - fall.in[0] * 0.36, WATERLINE, fall.at[1] - fall.in[1] * 0.36, along];
        }),
      };
    else this.spray = null;
  }
  base() {
    this.stand = {
      mesh: this.make((b) => {
        b.lathe(
          [
            [9.15, 0.1],
            [9.3, 0.32],
            [9.62, 0.34],
            [9.86, 0.16],
            [9.86, -0.12],
            [9.7, -0.26],
          ],
          96,
          '#d9a441',
          MAT.metal,
        );
        b.lathe(
          [
            [9.7, -0.26],
            [9.62, -0.42],
            [9.86, -1.1],
            [10.2, -1.9],
            [10.62, -2.5],
          ],
          96,
          '#8f1d1e',
          MAT.metal,
        );
        b.lathe(
          [
            [10.62, -2.5],
            [10.8, -2.56],
            [10.86, -2.72],
            [10.78, -2.88],
          ],
          96,
          '#d9a441',
          MAT.metal,
        );
        b.lathe(
          [
            [10.78, -2.88],
            [11.0, -3.0],
            [11.25, -3.3],
            [11.3, -3.8],
          ],
          96,
          '#6d1517',
          MAT.metal,
        );
        const n = 24,
          A = 0.44,
          at = (a: number, y: number, d: number): V3 => [Math.sin(a) * d, y, Math.cos(a) * d],
          rad = (y: number) => 9.72 + (-0.45 - y) * 0.36;
        for (let i = 0; i < n; i++) {
          const a = -A + (2 * A * i) / n,
            c = -A + (2 * A * (i + 1)) / n,
            u0 = i / n,
            u1 = (i + 1) / n,
            t = -0.62,
            l = -1.9;
          const v = [
            [at(a, l, rad(l) + 0.1), [u0, 0, 0]],
            [at(c, l, rad(l) + 0.1), [u1, 0, 0]],
            [at(c, t, rad(t) + 0.1), [u1, 1, 0]],
            [at(a, t, rad(t) + 0.1), [u0, 1, 0]],
          ];
          const nn = (q: number) => [Math.sin(q), 0.3, Math.cos(q)];
          for (const [x, y, z] of [
            [0, 1, 2],
            [0, 2, 3],
          ])
            [x, y, z].forEach((k) => {
              const q = k === 0 || k === 3 ? a : c,
                N = nn(q);
              b.d.push(...v[k][0], ...N, ...v[k][1], MAT.plaque, 0);
            });
        }
      }),
    };
  }
  // Twenty-four little lamps around the stand, one for each day used.
  lamps(day: number) {
    const red = this.town?.village ?? false,
      key = red ? 100 + day : day;
    if (key === this.bulbs) return;
    this.bulbs = key;
    this.gfx.free(this.days?.mesh);
    this.days = {
      mesh: this.make((b) => {
        for (let i = 0; i < 24; i++) {
          const a = ((-82 + (i * 164) / 23) * Math.PI) / 180,
            x = Math.sin(a),
            z = Math.cos(a);
          b.at(
            x * 10.36,
            -2.2,
            z * 10.36,
            () => {
              b.at(
                0,
                0,
                0,
                () =>
                  b.lathe(
                    [
                      [0.25, 0],
                      [0.27, 0.07],
                      [0.19, 0.09],
                    ],
                    14,
                    '#d9a441',
                    MAT.metal,
                  ),
                { rx: Math.PI / 2 - 0.35 },
              );
              if (red) {
                // a little lantern for every hour
                b.cyl(0, -0.03, 0.1, 0.09, 0.09, 0.06, 10, '#d9a441', MAT.metal);
                b.ball(0, 0.0, 0.1, 0.2, i < day ? '#ff5a34' : '#5a1f1c', i < day ? MAT.bulb : MAT.bare, 0, 12, 0.86);
                b.cyl(0, -0.3, 0.1, 0.02, 0.045, 0.12, 6, '#d9a441');
                return;
              }
              b.ball(
                0,
                0,
                0.07,
                0.19,
                i < day ? (i % 2 ? '#ffc766' : '#ff7a4a') : '#4a2024',
                i < day ? MAT.bulb : MAT.bare,
                0,
                12,
              );
            },
            { ry: a },
          );
        }
      }),
    };
  }
  name(text: string) {
    // with a pencil beside it, while the name is yours to change
    const key = `${text}|${this.sealed}`;
    if (key === this.plaqueText) return;
    this.plaqueText = key;
    const open = text && !this.sealed;
    const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 160 }),
      c = cv.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, '#f0cf86');
    g.addColorStop(0.5, '#d8a64c');
    g.addColorStop(1, '#b98232');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 160);
    c.strokeStyle = '#7a4a1c';
    c.lineWidth = 5;
    c.strokeRect(14, 14, 996, 132);
    for (const x of [38, 986]) {
      c.fillStyle = '#7a4a1c';
      c.beginPath();
      c.arc(x, 80, 9, 0, 7);
      c.fill();
    }
    if (text) {
      const tall = signed(text) === SIGN.vi && /[\u00c0-\u1fff]/.test(text),
        word = document.createElement('canvas');
      word.width = 1024;
      word.height = 160;
      const { w = 0 } =
        drawWord(word.getContext('2d')!, text.toUpperCase(), 512, tall ? 58 : 46, tall ? 54 : 68, {
          font: signed(text),
          fill: '#5a2410',
          shade: '#f7dfa6',
          edge: '#d8a64c',
          snow: false,
          maxWidth: open ? 700 : 860,
          weight: 1.9,
        }) ?? {};
      c.drawImage(word, open ? -58 : 0, 0);
      if (open) pencil(c, 512 - 58 + w / 2 + 84, 80, 78);
    }
    this.gfx.setPlaque(cv);
  }

  // ---------- the town ----------
  show(town: Town, { pop = true } = {}) {
    const fresh = this.town !== town;
    this.town = town;
    // steps of rice follow the hill as it is, and everything else up there stands on level ground
    town.land.built = town.land.peaks.filter((i) => town.cells[i] && !stepped(town, i));
    town.land.avoid = obstacles(town);
    const cut = town.land.peaks.filter((i) => stepped(town, i)).map((i) => i + town.cells[i]!.kind),
      levelled = town.land.built.join() + '|' + cut;
    // `tuck` keeps what flies inside the glass
    if (fresh) {
      this.k = town.scale;
      this.tuck = 0.71 / this.k;
      this.plots.forEach((p) => this.drop(p));
      this.plots = [];
      this.terrain(town);
      this.outline();
      this.levelled = levelled;
      this.trackKey = null;
      for (const act of this.life.acts.values()) act.gone?.();
      this.life = Object.assign(new Life(this));
      this.actors = [];
    } else if (levelled !== this.levelled) {
      this.levelled = levelled;
      this.terrain(town);
      this.outline();
    }
    const { looks, track } = town.look,
      { land } = town,
      runs = land.built
        .filter((i) => RUNS[town.cells[i]!.kind] || ['toboggan', 'skijump'].includes(town.cells[i]!.kind))
        .map((i) =>
          RUNS[town.cells[i]!.kind]
            ? piste(town, i, RUNS[town.cells[i]!.kind])
            : [...Array(12)].map((_, k) => {
                const c = town.grid[i].c,
                  p = land.valley(i, 3.4);
                return [0, 1].map((v) => c[v] + ((p[v] - c[v]) * k) / 11) as V2;
              }),
        );
    this.grounds = town.village
      ? { play: [], fetch: [], clear: new Set() }
      : grounds(town, fresh ? null : this.grounds, runs.flat());
    const spare = (j: number) => {
      const free = town.grid[j].near.filter((n) => n >= 0 && !town.cells[n] && land.kind[n] === 'flat');
      return free[town.since[j] % free.length];
    };
    town.grid.forEach((g, i) => {
      const cell = town.cells[i],
        sides = g.near.map((j, s): Side => {
          const k = j < 0 ? null : (town.cells[j]?.kind ?? null);
          return {
            kind: k,
            home: HOMES.has(k!),
            wall: cell?.kind === 'house' && k === 'house' ? town.cells[j]!.n : 0,
            water: WATER.has(k!) && WATER.has(cell?.kind!),
            road: j >= 0 && !k && land.kind[j] === 'flat',
            ...(town.village && {
              beside: j < 0 ? null : (k ?? (land.kind[j] === 'river' ? '~' : '')),
              ground: land.kind[i],
              // open ground stays mostly open: what a plot leaves lying about goes to one of its neighbours only
              mine: cell || !k ? i < j : spare(j) === i,
              turn: i + j + (s % 2),
            }),
          };
        });
      const look = this.grounds.clear.has(i)
        ? 'yard'
        : looks[i] === 'empty' && !town.village && town.day > 5 + ((i * 7 + town.seed) % 15)
          ? 'woods'
          : looks[i]; // the forest creeps in
      const rails = track.get(i)?.pairs,
        high = track.get(i)?.high,
        clear = runs.flat().filter((p) => Math.hypot(p[0] - g.c[0], p[1] - g.c[1]) < 1.9),
        sig = JSON.stringify([
          look,
          cell?.n,
          cell?.v,
          cell?.rail,
          sides,
          rails,
          high,
          stepped(town, i) && cut,
          clear.map((p) => p.map((v) => +v.toFixed(2))),
        ]);
      if (this.plots[i]?.sig === sig) return;
      const old = this.plots[i],
        same = old && old.look === look && old.n === cell?.n;
      if (old) this.drop(old);
      this.plots[i] = this.build(i, g, look, cell, sides, sig, rails, clear, high);
      this.plots[i].born = !pop ? -9 : same ? old.born : this.time;
    });
    const key = JSON.stringify(
      [...track].map(([i, t]) => [
        i,
        t.pairs,
        town.cells[i]!.rail,
        t.high,
        doorstep(town, i),
        town.village && town.grid[i].near.map((j) => !!town.cells[j]),
      ]),
    );
    if (key !== this.trackKey) {
      this.trackKey = key;
      this.gfx.free(this.track?.mesh);
      this.track = track.size
        ? { mesh: this.make((b) => (town.village ? village().models.lanes(b, town) : tracks(b, town))) }
        : null;
    }
    this.populate(town);
    this.lamps(town.village ? Math.floor(village().rules.hourOf(town)) : Math.floor(town.day));
    this.name(town.name);
    this.wantAurora = looks.includes('aurora') ? 1 : 0;
  }
  drop(p: Standing) {
    this.gfx.free(p.mesh);
    p.parts.forEach((q) => this.gfx.free(q.mesh));
  }
  build(
    i: number,
    g: Plot,
    look: string,
    cell: Cell | null,
    sides: Side[],
    sig: string,
    rails?: Tile['pairs'],
    clear: V2[] = [],
    high: High[] | null = null,
  ) {
    const { town } = this,
      { land } = town,
      near = (pts: V2[]) => pts.map((p): V2 => [(p[0] - g.c[0]) / SIZE, (p[1] - g.c[1]) / SIZE]),
      peak = land.kind[i] === 'peak',
      base = peak ? land.h[i] : 0,
      down = peak ? land.valley(i, { cablecar: 5.6, skilift: 3.6 }[look] ?? 3.4) : [0, 0],
      aim = Math.atan2(down[0] - g.c[0], down[1] - g.c[1]);
    const r = rng(this.town.seed * 131 + i * 977 + (cell ? 7 : 3)),
      b = new Builder();
    const open = [0, 1, 2, 3].filter((k) => sides[k].road),
      wet = [0, 1, 2, 3].filter((k) => sides[k].water || (look === 'lighthouse' && WATER.has(sides[k].kind!)));
    const plot = {
      look,
      n: cell?.n,
      sig,
      parts: [],
      lights: [],
      smokes: [],
      c: g.c,
      top: 1,
      hop: -9,
      y: base,
      poke: -9,
      boost: 0,
    } as unknown as Standing;
    const patch = town.village ? village().rules.patches(town) : () => 0;
    const ctx: Ctx = {
      r,
      q: rng(this.town.seed * 389 + i * 7919 + 17),
      n: cell?.n ?? 0,
      v: cell?.v ?? 0,
      sides,
      poly: near(g.poly),
      first: i === land.peaks[0],
      spring: i === land.source,
      ground: (x, z) => (land.at(g.c[0] + x * SIZE, g.c[1] + z * SIZE) - base) / SIZE,
      patch: (x, z) => patch(g.c[0] + x * SIZE, g.c[1] + z * SIZE) / SIZE,
      free: (x, z, r = 0.5) => clear.every((p) => Math.hypot(p[0] - g.c[0] - x * SIZE, p[1] - g.c[1] - z * SIZE) > r),
      back: peak
        ? (g.c[0] - town.grid[land.peaks[0]].c[0]) * g.c[0] + (g.c[1] - town.grid[land.peaks[0]].c[1]) * g.c[1] > 0
        : false,
      down: Math.atan2(-g.c[0], -g.c[1]),
      aim: { ry: aim },
      place: [g.c[0] / SIZE, g.c[1] / SIZE, base / SIZE],
      lift: (k, f) => rise(high?.[Math.max(0, k)], f) / SIZE,
      track: (rails ?? []).map(([a, b]) => near(this.town.curveOf(i, a, b))),
      flow: land.kind[i] === 'river' ? near(this.town.curveOf(i, ...land.river!.sides.get(i)!)) : null,
      front: wet[0] ?? open[Math.floor(r() * open.length)] ?? 0,
      now: () => new Date(),
      top: 1,
      light: (x, z, col, rad, k, fire = false) =>
        plot.lights.push({ x: x * SIZE, z: z * SIZE, col: rgb(col), rad: rad * SIZE, k, fire, ph: r() * 9 }),
      smoke: (x, y, z, kind) => plot.smokes.push({ x: x * SIZE, y: y * SIZE, z: z * SIZE, kind, wait: r() }),
      part: (fn, move, o = {}) => plot.parts.push({ mesh: this.make(fn), move, ...o }),
    };
    plot.facing = sideOf(ctx.poly, ctx.front).ry;
    MODELS[look](b, ctx);
    if (town.village) village().beside.borders(b, ctx, cell?.kind ?? (land.kind[i] === 'flat' ? '' : '-'), i);
    if (ctx.halt)
      plot.halt = {
        ...ctx.halt,
        y: ctx.halt.y * SIZE,
        spots: ctx.halt.spots.map((s) => s.map((p) => p.map((v, k) => g.c[k] + v * SIZE) as V2)),
      };
    plot.top = ctx.top * SIZE;
    plot.mesh = b.d.length ? this.gfx.mesh(b.data) : null;
    // Somewhere for a bird to sit: the highest thing there is, and only as high as it really is.
    // Not in the smoke, though, and never anywhere near a fire.
    plot.hot = ['bonfire', 'balloon', 'bauble', 'giftballoon', 'cookout', 'vbanhchung'].includes(look);
    const smoky = (k: number) =>
      plot.smokes.some((s) => Math.hypot(b.d[k] * SIZE - s.x, b.d[k + 2] * SIZE - s.z) < 0.45);
    let best = -1;
    if (!plot.hot)
      for (let k = 0; k < b.d.length; k += 11)
        if (
          !smoky(k) &&
          b.d[k + 9] !== MAT.beam &&
          b.d[k + 9] !== MAT.glass &&
          (best < 0 ||
            b.d[k + 1] + (b.d[k + 9] === MAT.cap ? b.d[k + 10] : 0) >
              b.d[best + 1] + (b.d[best + 9] === MAT.cap ? b.d[best + 10] : 0) + 1e-4)
        )
          best = k;
    const edge = near(g.poly)[0].map((v) => v * 0.8 * SIZE);
    plot.perch =
      best >= 0 && b.d[best + 1] > 0.1
        ? [
            b.d[best] * SIZE,
            b.d[best + 1] * SIZE - 0.04,
            b.d[best + 2] * SIZE,
            b.d[best + 9] === MAT.cap ? b.d[best + 10] * SIZE : 0,
          ]
        : [edge[0], land.at(g.c[0] + edge[0], g.c[1] + edge[1]) - base, edge[1]];
    return plot;
  }
  outline() {
    // the plots, drawn as faint seams in the snow
    this.gfx.free(this.seams?.mesh);
    this.seams = {
      mesh: this.make((b) => {
        for (const g of this.town.grid)
          g.poly.forEach((p, i) => {
            const q = g.poly[(i + 1) % 4],
              k = 0.955,
              on = (v: V2, k: number): V3 => {
                const x = g.c[0] + (v[0] - g.c[0]) * k,
                  z = g.c[1] + (v[1] - g.c[1]) * k;
                return [x, Math.max(0, this.town.land.at(x, z)) + 0.05, z];
              },
              mix = (t: number): V2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
              n = 5;
            for (let e = 0; e < n; e++) {
              const u = mix(e / n),
                v = mix((e + 1) / n);
              b.quad(on(u, k), on(v, k), on(v, k - 0.045), on(u, k - 0.045), '#5f7fae', MAT.line, 0.5);
            }
          });
      }),
    };
  }
  point(cell: number, ok = true) {
    // the plot under the finger
    const key = cell < 0 ? -1 : `${cell}${ok}${this.plots[cell]?.sig}`;
    if (key === this.pointKey) return;
    this.pointKey = key;
    this.hover = cell;
    this.gfx.free(this.cursor?.mesh);
    this.cursor = null;
    if (cell < 0) return;
    const g = this.town.grid[cell],
      col = ok ? '#ff5a3c' : '#6f7480';
    const on = (v: V2, k: number): V3 => {
        const x = g.c[0] + (v[0] - g.c[0]) * k,
          z = g.c[1] + (v[1] - g.c[1]) * k;
        return [x, Math.max(0, this.town.land.at(x, z)) + 0.07, z];
      },
      n = this.town.land.kind[cell] === 'peak' ? 6 : 1,
      rings = n > 1 ? [0.88, 0.7, 0.5, 0.25, 0] : [0.88, 0];
    this.cursor = {
      mesh: this.make((b) =>
        g.poly.forEach((p, i) => {
          const q = g.poly[(i + 1) % 4];
          for (let e = 0; e < n; e++) {
            const [u, v] = [e / n, (e + 1) / n].map((t): V2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
            b.quad(on(u, 0.98), on(v, 0.98), on(v, 0.88), on(u, 0.88), col, MAT.line, 1);
            for (let k = 1; k < rings.length; k++)
              b.quad(on(u, rings[k - 1]), on(v, rings[k - 1]), on(v, rings[k]), on(u, rings[k]), col, MAT.line, 0.13);
          }
        }),
      ),
    };
  }

  // ---------- inhabitants ----------
  stock(key: string, fn: (b: Builder) => void) {
    return (this.meshes[key] ??= this.make(fn));
  }
  populate(town: Town) {
    const { looks, rinks, forests, homes, wonders } = town.look,
      grid = town.grid,
      keep = (kind: string) => this.actors.filter((a) => a.kind === kind);
    const list: Actor[] = [],
      r = rng(town.seed + 77);
    const roads = grid.map((_, i) => ['street', 'market', 'edge', 'vstreet', 'vedge', 'vmarket'].includes(looks[i])),
      gy = (x: number, z: number) => town.land.at(x, z);
    const walkers = (keep('walker') as Walker[]).filter((a) => roads[a.at] || roads[a.to]);
    const want = Math.min(26, Math.round(homes.length * (town.village ? 2 : 1.7)));
    const doorsteps = homes.map((h) => grid[h].near.filter((j) => j >= 0 && roads[j])).filter((d) => d.length); // houses that open onto a street
    while (doorsteps.length && walkers.length < want) {
      const k = walkers.length,
        doors = doorsteps[k % doorsteps.length],
        at = doors[Math.floor(Math.random() * doors.length)];
      walkers.push({
        kind: 'walker',
        does: 'walk',
        folk: true,
        mesh: town.village
          ? this.stock('v' + (k % 14), (b) => village().models.villager(b, rng((k % 14) * 31 + 5)))
          : this.stock('p' + (k % 9), (b) => person(b, rng(k * 31 + 5))),
        at,
        to: at,
        f: 1,
        x: grid[at].c[0],
        z: grid[at].c[1],
        ry: 0,
        ph: k,
        off: [Math.random() - 0.5, Math.random() - 0.5],
        pause: Math.random() * 2,
      } as Walker);
    }
    list.push(...walkers);
    this.roads = roads;
    rinks.forEach((g, gi) => {
      const pts = g.map((i) => grid[i].c),
        c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]),
        path =
          g.length > 2
            ? [...pts].sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]))
            : pts;
      for (let k = 0; k < g.length + 1; k++)
        list.push({
          kind: 'skater',
          does: 'skate',
          folk: true,
          mesh: this.stock('p' + ((k * 2 + gi) % 9), (b) => person(b, rng(((k * 2 + gi) % 9) * 31 + 5))),
          move: (t) => {
            const q = (u: number) => {
              const n = path.length,
                x = ((u % n) + n) % n,
                i = Math.floor(x),
                f = x - i,
                [a, b, d, e] = [-1, 0, 1, 2].map((o) => path[(i + o + n) % n]);
              return [0, 1].map(
                (j) =>
                  0.5 *
                  (2 * b[j] +
                    (d[j] - a[j]) * f +
                    (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * f * f +
                    (3 * b[j] - a[j] - 3 * d[j] + e[j]) * f ** 3),
              );
            };
            const u = t * 0.32 + (k / (g.length + 1)) * path.length,
              a = q(u),
              b = q(u + 0.02),
              w = Math.sin(t * 2.4 + k) * 0.16,
              ry = Math.atan2(b[0] - a[0], b[1] - a[1]) + (k === 1 ? t * 5 : Math.cos(t * 2.4 + k) * 0.35);
            return trs(
              c[0] + (a[0] - c[0]) * 0.9 + w * 0.6,
              0.03,
              c[1] + (a[1] - c[1]) * 0.9 + w * 0.4,
              ry,
              0.13,
              Math.cos(t * 2.4 + k) * 0.12,
            );
          },
        });
    });
    if (!town.village)
      forests.forEach((g) => {
        let n = 0;
        g.forEach((i) =>
          grid[i].near.forEach((j, e) => {
            if (n > 3 || j < i || !g.includes(j)) return;
            const a = grid[i].poly[e],
              b = grid[i].poly[(e + 1) % 4],
              ry = r() * TAU,
              k = n++;
            list.push({
              kind: 'deer',
              mesh: this.stock('d' + (k % 3), (q) => deer(q, rng(k + 3))),
              move: (t) =>
                trs(
                  (a[0] + b[0]) / 2,
                  gy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
                  (a[1] + b[1]) / 2,
                  ry + Math.sin(t * 0.23 + k) * 0.5,
                  Math.max(0, Math.sin(t * 0.4 + k * 2)) * 0.09,
                  0,
                  1.1,
                ),
            });
          }),
        );
      });
    if (wonders.has('penguins')) {
      const at = wonders.get('penguins')!,
        j = grid[at].near.find((q) => q >= 0 && WATER.has(town.cells[q]?.kind!))!,
        [x, z] = grid[j].c,
        [hx, hz] = grid[at].c;
      for (let k = 0; k < 5; k++)
        list.push({
          kind: 'penguin',
          mesh: this.stock('pen', penguin),
          move: (t) => {
            const f = 0.35 + 0.3 * Math.sin(t * 0.35 + k * 1.3),
              s = (k - 2) * 0.17,
              dx = x - hx,
              dz = z - hz,
              l = Math.hypot(dx, dz),
              slide = k === 2;
            return trs(
              hx + dx * (0.45 + f * 0.55) - (dz / l) * s * 1.8,
              slide ? 0.13 : Math.abs(Math.sin(t * 5 + k)) * 0.03,
              hz + dz * (0.45 + f * 0.55) + (dx / l) * s * 1.8,
              Math.atan2(dx, dz) + (Math.cos(t * 0.35 + k * 1.3) < 0 ? Math.PI : 0),
              slide ? 1.45 : 0,
              slide ? 0 : Math.sin(t * 5 + k) * 0.13,
              0.92,
            );
          },
        });
    }
    if (wonders.has('sleigh')) {
      this.sleighBorn ??= this.time;
      const fly = this.rounds(town);
      list.push({ kind: 'sleigh', mesh: this.stock('sleigh', (b) => sleigh(b, rng(4))), move: (t) => fly(t, 0) });
      for (let k = 0; k < 3; k++)
        for (const s of k === 2 ? [0] : [-0.17, 0.17])
          list.push({
            kind: 'team',
            mesh: this.stock(k === 2 ? 'rudolph' : 'd1', (b) => deer(b, rng(4), { glow: k === 2 })),
            move: (t) =>
              mul(
                fly(t, -0.2 - k * 0.125),
                trs(s, Math.sin(t * 7 + k * 2 + s * 9) * 0.05, 0, 0, Math.sin(t * 7 + k * 2 + s * 9) * 0.12, 0, 0.62),
              ),
          });
    } else this.sleighBorn = undefined;
    this.under = new Set();
    this.life.populate(town, roads);
    grid.forEach((g, i) => {
      const t = town.look.track.get(i)!;
      if (
        looks[i] === 'viaduct' &&
        town.land.kind[i] === 'flat' &&
        t.pairs.length === 1 &&
        t.pairs[0][1] !== null &&
        (t.pairs[0][1] - t.pairs[0][0]) % 2 === 0 &&
        t.high![0][0] > 0.95 &&
        t.high![0][2] > 0.95
      ) {
        this.under.add(i);
        roads[i] = true;
      }
    }); // a way through, under the arches
    this.actors = list;
    this.fireAt = wonders.has('fireworks') ? town.grid[wonders.get('fireworks')!].c : null;
  }
  // On Christmas Eve the sleigh calls at the chimneys.
  rounds(town: Town) {
    const homes = town.look.homes
        .map((i) => ({ i, a: Math.atan2(town.grid[i].c[1], town.grid[i].c[0]) }))
        .sort((p, q) => q.a - p.a),
      n = homes.length,
      calls = n <= 5 ? homes : [0, 1, 2, 3, 4].map((k) => homes[Math.floor((k * n) / 5)]),
      pts: V3[] = [];
    for (let k = 0; k < Math.max(3, calls.length); k++) {
      const h = calls[k],
        a = h?.a ?? (-k * TAU) / 3,
        b = calls[(k + 1) % calls.length]?.a ?? a - 1,
        gap = (((a - b) % TAU) + TAU) % TAU || TAU,
        m = a - gap / 2;
      if (h) {
        const c = town.grid[h.i].c;
        pts.push([c[0], this.plots[h.i].top + 1.5, c[1]]);
      }
      pts.push([Math.cos(m) * 7.4 * this.tuck, 12.6 * this.tuck, Math.sin(m) * 7.4 * this.tuck]);
    }
    const N = pts.length,
      out: number[][] = [],
      cum = [0];
    for (let k = 0; k < N; k++)
      for (let j = 0; j < 16; j++) {
        const f = j / 16,
          [a, b, c, d] = [-1, 0, 1, 2].map((o) => pts[(k + o + N) % N]);
        out.push(
          [0, 1, 2].map(
            (q) =>
              0.5 *
              (2 * b[q] +
                (c[q] - a[q]) * f +
                (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f +
                (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3),
          ),
        );
      }
    out.push(out[0]);
    for (let i = 1; i < out.length; i++)
      cum.push(cum[i - 1] + Math.hypot(...[0, 1, 2].map((q) => out[i][q] - out[i - 1][q])));
    const L = cum.at(-1)!,
      at = (s: number) => {
        s = ((s % L) + L) % L;
        let i = 1;
        while (cum[i] < s) i++;
        const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]);
        return out[i].map((v, q) => out[i - 1][q] + (v - out[i - 1][q]) * f);
      };
    const high = pts.findIndex((p) => p[1] > 12 * this.tuck) * 16,
      start = cum[Math.max(0, high)];
    return (t: number, lag: number) => {
      const s = start + (t - this.sleighBorn!) * 3.1 - lag * 7.4,
        p = at(s),
        a = at(s - 0.35),
        b = at(s + 0.35),
        l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      return trs(
        p[0],
        p[1],
        p[2],
        Math.atan2(b[0] - a[0], b[2] - a[2]),
        -Math.atan2(b[1] - a[1], l),
        0,
        1.25 * clamp((this.time - this.sleighBorn!) * 0.8),
      );
    };
  }
  // Whether one can walk from one plot to the next: under the railway only straight through, never along it.
  way(i: number, j: number) {
    const {
        grid,
        look: { track },
      } = this.town,
      along = (p: number, q: number) => this.under.has(p) && track.get(p)!.pairs[0].includes(grid[p].near.indexOf(q));
    return this.roads[j] && !along(i, j) && !along(j, i) && !(this.under.has(i) && this.under.has(j));
  }
  walk(a: Walker, dt: number) {
    if (a.pause > 0) {
      a.pause -= dt;
      return;
    }
    const g = this.town.grid,
      p = g[a.to].c,
      tx = p[0] + a.off[0] * 0.5,
      tz = p[1] + a.off[1] * 0.5,
      dx = tx - a.x,
      dz = tz - a.z,
      l = Math.hypot(dx, dz);
    if (l < 0.06) {
      a.at = a.to;
      const next = g[a.at].near.filter((j) => j >= 0 && this.way(a.at, j));
      if (next.length) a.to = next[Math.floor(Math.random() * next.length)];
      a.off = [Math.random() - 0.5, Math.random() - 0.5];
      a.pause = Math.random() < 0.4 ? Math.random() * 3 : 0;
      a.still = !next.length;
      return;
    }
    const v = Math.min(l, 0.5 * dt);
    a.x += (dx / l) * v;
    a.z += (dz / l) * v;
    const want = Math.atan2(dx, dz);
    a.ry += Math.atan2(Math.sin(want - a.ry), Math.cos(want - a.ry)) * Math.min(1, dt * 6);
  }

  // ---------- weather ----------
  weather() {
    const n = FLAKES;
    this.f = {
      p: new Float32Array(n * 3),
      v: new Float32Array(n * 3),
      s: new Float32Array(n),
      up: new Uint8Array(n),
      q: new Float32Array(n),
    };
    for (let i = 0; i < n; i++) {
      this.f.s[i] = 0.05 + Math.random() ** 3 * 0.09;
      this.f.q[i] = Math.random() * TAU;
      if (i < DRIFT) this.release(i, Math.random());
    }
    this.clouds = [...Array(130)].map(() => ({
      a: Math.random() * TAU,
      d: Math.sqrt(Math.random()) * 8,
      y: Math.random() * 11,
      s: 4 + Math.random() * 3.4,
      w: 0.6 + Math.random(),
    }));
    this.wind = 0;
    this.air = DRIFT;
    this.settled = 1;
    this.drift = DRIFT;
    const R = Math.random;
    this.sky = { star: 5 + R() * 6, more: 0, lights: 22 + R() * 25, glow: 0, snow: 45 + R() * 40, fall: 0 };
    this.meteors = [];
    this.hue = 0;
    this.tint = 0;
  }
  release(i: number, high = 1) {
    const a = Math.random() * TAU,
      y = high * 12.6 + 0.3,
      R = Math.sqrt(Math.max(0, 92 - (y - BALL.y) ** 2)) * Math.sqrt(Math.random()),
      f = this.f;
    f.p.set([Math.cos(a) * R, y, Math.sin(a) * R], i * 3);
    f.v.set([0, -0.8, 0], i * 3);
    f.up[i] = 1;
  }
  stir(power: number, hush?: boolean) {
    this.life.tumble(power, hush);
    this.plots.forEach((p) => {
      p.poke = this.time + Math.random() * 0.25;
      p.how = REACT[p.look]?.[0] === 'lean' ? 'lean' : 'shiver';
      p.boost = Math.max(p.boost, power * 2);
    });
    this.wind = Math.min(3.2, this.wind + power);
    const f = this.f;
    for (let i = 0; i < FLAKES; i++)
      if (!f.up[i] && Math.random() < power * 0.75) {
        const a = Math.random() * TAU,
          d = Math.sqrt(Math.random()) * 8.4;
        f.p.set([Math.cos(a) * d, 0.1 + Math.random() * 1.5, Math.sin(a) * d], i * 3);
        f.v.set([Math.random() * 2 - 1, 2 + Math.random() * 7 * Math.min(1.6, power), Math.random() * 2 - 1], i * 3);
        f.up[i] = 1;
      }
  }
  // Now and then: a shooting star, a visit from the northern lights, a flurry of snow. Nothing falls from a sky that is still light.
  skies(dt: number) {
    const s = this.sky,
      R = Math.random;
    if (this.calm) {
      this.meteors.length = 0;
      s.star = s.snow = 9;
    }
    const warm = this.town?.village;
    if (warm) s.lights = s.snow = 99; // no northern lights so far south, and no snow
    if ((warm ? this.light?.night > 0.6 : this.dusk > 0.5) && (s.star -= dt) < 0) {
      if (!s.more && R() < 0.14) s.more = 5 + Math.floor(R() * 4);
      if (s.more) s.more--;
      s.star = s.more ? 0.25 + R() * 0.5 : 16 + R() * 28;
      this.shoot();
    }
    if (s.glow > 0) s.glow -= dt;
    else if (this.dusk > 0.35 && (s.lights -= dt) < 0) {
      s.glow = 20 + R() * 12;
      s.lights = 45 + R() * 50;
      this.tint = R() < 0.4 ? 0 : 0.35 + R() * 0.65;
    }
    if (s.fall > 0) s.fall -= dt;
    else if ((s.snow -= dt) < 0) {
      s.fall = 14 + R() * 10;
      s.snow = 60 + R() * 60;
    }
    const own = this.wantAurora || 0;
    this.glowing = s.glow > 0 ? 0.85 + own * 0.45 : own;
    this.hue += ((s.glow > 0 ? this.tint : 0) - this.hue) * (1 - Math.exp(-dt * 0.5));
    this.drift += ((s.fall > 0 ? DRIFT + (FLAKES - DRIFT) * 0.3 : DRIFT) - this.drift) * (1 - Math.exp(-dt * 0.4));
    this.meteors = this.meteors.filter((m) => {
      const n = 5;
      for (let i = 0; i < n; i++) {
        m.t += dt / n;
        const a = m.a + m.da * m.t,
          e = m.e + m.de * m.t,
          c = Math.cos(e) * 9.1,
          k = 1 / this.k,
          f = Math.sin(Math.PI * clamp(m.t / m.life)) ** 0.6;
        this.sparks.push({
          x: Math.sin(a) * c * k,
          y: (BALL.y + Math.sin(e) * 9.1) * k,
          z: Math.cos(a) * c * k,
          vx: 0,
          vy: 0,
          vz: 0,
          g: 0,
          life: 0.55,
          max: 0.55,
          size: 0.1 + 0.05 * f,
          col: [1.5 * f, 1.7 * f, 2.2 * f],
          a: 0,
          drag: 0,
          star: true,
        });
      }
      return m.t < m.life;
    });
  }
  shoot() {
    const R = Math.random,
      [x, , z] = this.from ?? [0, 0, 1],
      way = R() < 0.5 ? -1 : 1;
    this.meteors.push({
      t: 0,
      life: 0.6 + R() * 0.5,
      a: Math.atan2(-x, -z) - way * (0.1 + R() * 0.75),
      da: way * (0.7 + R() * 0.5),
      e: 0.62 + R() * 0.3,
      de: -0.25 - R() * 0.3,
    });
  } // across the far side of the glass, where it can be seen
  blow(dt: number) {
    const { p, v, up, q } = this.f,
      t = this.time,
      E = this.wind;
    let air = 0;
    const k = 1 - Math.exp(-dt * (1.1 + E)),
      rest = [];
    for (let i = 0; i < FLAKES; i++) {
      if (!up[i]) {
        if (rest.length < 6) rest.push(i);
        continue;
      }
      air++;
      const o = i * 3,
        x = p[o],
        y = p[o + 1],
        z = p[o + 2],
        w = E * (0.75 + 0.35 * Math.sin(y * 0.5 + q[i]));
      const gx = -z * w * 0.55 + Math.sin(y * 0.8 + t * 1.1 + q[i]) * (0.35 + E * 1.4),
        gz = x * w * 0.55 + Math.cos(y * 0.7 - t * 0.9 + q[i]) * (0.35 + E * 1.4),
        gy = -0.95 - (q[i] % 1) * 0.6 + Math.sin(x * 0.45 + t * 1.7 + q[i]) * E * 3.1 + E * 0.5;
      v[o] += (gx - v[o]) * k;
      v[o + 1] += (gy - v[o + 1]) * k;
      v[o + 2] += (gz - v[o + 2]) * k;
      p[o] += v[o] * dt;
      p[o + 1] += v[o + 1] * dt;
      p[o + 2] += v[o + 2] * dt;
      const d = Math.hypot(p[o], p[o + 1] - BALL.y, p[o + 2]);
      if (d > 9.6) {
        const s = 9.6 / d;
        p[o] *= s;
        p[o + 1] = BALL.y + (p[o + 1] - BALL.y) * s;
        p[o + 2] *= s;
      }
      if (p[o + 1] < 0.08) {
        if (E < 0.5) up[i] = 0;
        else {
          p[o + 1] = 0.1;
          v[o + 1] = 2 + E * 2;
        }
      }
    }
    this.wind *= Math.exp(-dt / 1.9);
    if (air < this.drift) rest.forEach((i) => this.release(i, 0.75 + Math.random() * 0.25));
    this.air = air;
    const want = 1 - clamp(((air - this.drift - 2) / (FLAKES - this.drift)) * 1.15);
    this.settled += (want - this.settled) * (1 - Math.exp(-dt * (want < this.settled ? 5 : 1.2)));
  }
  dust(x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n && this.sparks.length < 2400; i++) {
      const a = Math.random() * TAU,
        s = Math.random() * 0.8;
      this.sparks.push({
        x,
        y: y + 0.05,
        z,
        vx: Math.cos(a) * s,
        vy: 0.4 + Math.random() * 1.1,
        vz: Math.sin(a) * s,
        g: -4,
        life: 0.6,
        max: 0.6,
        size: 0.07 + Math.random() * 0.09,
        col: [0.9, 0.93, 1],
        a: 0.75,
        drag: 1.5,
      });
    }
  }
  // Steam from the funnel: a fat puff at every beat of the wheels, and a wisp in between.
  plume(m: Mat4x3, dt: number, v = 1.25, beat = this.time * 1.25) {
    const R = Math.random,
      x = m[9] + m[6] * 0.38,
      z = m[11] + m[8] * 0.38,
      y = m[10] + 0.8,
      puff = (size: number, life: number, a: number, up: number) =>
        this.sparks.push({
          x: x + (R() - 0.5) * 0.05,
          y,
          z: z + (R() - 0.5) * 0.05,
          vx: m[6] * v * 0.35 + (R() - 0.5) * 0.22,
          vy: up,
          vz: m[8] * v * 0.35 + (R() - 0.5) * 0.22,
          g: 0,
          life,
          max: life,
          size,
          grow: 0.3,
          col: null,
          quick: 25,
          tone: R() < 0.45 ? 0.5 + R() * 0.15 : 1.2 + R() * 0.4,
          a,
          drag: 1.5,
        });
    const n = Math.floor(beat / 0.42);
    if (n !== this.beat && v > 0.1) {
      this.beat = n;
      for (let k = 0; k < 7; k++) puff(0.2 + R() * 0.2, 1.8 + R() * 1.3, 0.95, 0.8 + R() * 1.1);
    }
    if (R() < dt * (v > 0.1 ? 14 : 6)) puff(0.18, 1.4 + R() * 0.8, 0.85, 0.7 + R() * 0.5);
  }
  jets(m: Mat4x3) {
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const R = Math.random;
        this.sparks.push({
          x: m[9] + m[6] * 0.4 + m[0] * s * 0.2,
          y: m[10] + 0.14,
          z: m[11] + m[8] * 0.4 + m[2] * s * 0.2,
          vx: m[0] * s * (0.7 + R()),
          vy: 0.15 + R() * 0.4,
          vz: m[2] * s * (0.7 + R()),
          g: 0,
          life: 1.3,
          max: 1.3,
          size: 0.16,
          grow: 0.5,
          col: null,
          tone: 1.3,
          a: 0.75,
          drag: 1.8,
        });
      }
  }
  steam(x: number, y: number, z: number) {
    for (let i = 0; i < 14; i++)
      this.sparks.push({
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * 1.2,
        vy: 0.9 + Math.random() * 1.4,
        vz: (Math.random() - 0.5) * 1.2,
        g: 0,
        life: 1.8,
        max: 1.8,
        size: 0.2,
        grow: 0.6,
        col: null,
        a: 0.5,
        drag: 1.1,
      });
  }
  puff(cell: number, n = 34) {
    const [x, z] = this.town.grid[cell].c,
      py = this.plots[cell]?.y ?? 0;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        s = 1.2 + Math.random() * 1.8;
      this.sparks.push({
        x: x + Math.cos(a) * 0.7,
        y: py + 0.1,
        z: z + Math.sin(a) * 0.7,
        vx: Math.cos(a) * s,
        vy: 0.8 + Math.random() * 2.2,
        vz: Math.sin(a) * s,
        g: -4,
        life: 0.9,
        max: 0.9,
        size: 0.2 + Math.random() * 0.3,
        col: [0.9, 0.93, 1],
        a: 0.65,
        drag: 1.5,
      });
    }
  }
  rocket() {
    // up from somewhere in the town, and open over it
    const R = Math.random,
      a = R() * TAU,
      d = 1 + R() * 4,
      i = 1 / this.k;
    this.rockets.push({
      x: Math.cos(a) * d * i,
      z: Math.sin(a) * d * i,
      y: Math.min(8.6 + R() * 2.6, BALL.y + Math.sqrt(52 - d * d)) * i,
      t: 0,
      cols: [
        [5, 1.2, 0.6],
        [4.5, 3, 0.9],
        [0.8, 3.6, 1.9],
        [1.2, 2.2, 5],
        [4.5, 1.2, 3.4],
      ].sort(() => R() - 0.5),
    });
  }
  soar(dt: number) {
    this.rockets = this.rockets.filter((r) => {
      r.t += dt / 0.8;
      if (r.t < 1) {
        const h = r.y * (1 - (1 - r.t) ** 2);
        for (let i = 0; i < 2; i++)
          this.sparks.push({
            x: r.x,
            y: Math.max(1.2, h) - i * 0.1,
            z: r.z,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.4,
            vz: (Math.random() - 0.5) * 0.3,
            g: -0.6,
            life: 0.45,
            max: 0.45,
            size: 0.08,
            col: [4, 2.4, 0.9],
            a: 0,
            drag: 0.8,
          });
        return true;
      }
      this.burst(r.x, r.y, r.z, 95, r.cols[0], 2.9);
      this.burst(r.x, r.y, r.z, 45, r.cols[1], 1.5);
      this.flashes.push({ x: r.x, z: r.z, t: 0, col: r.cols[0] });
      this.boom?.();
      return false;
    });
    this.flashes = this.flashes.filter((f) => (f.t += dt / 0.7) < 1);
  }
  burst(x: number, y: number, z: number, n: number, col: number[], speed: number) {
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1,
        a = Math.random() * TAU,
        q = Math.sqrt(1 - u * u),
        s = speed * (0.8 + Math.random() * 0.3),
        l = 0.9 + Math.random() * 0.8;
      this.sparks.push({
        x,
        y,
        z,
        vx: Math.cos(a) * q * s,
        vy: u * s,
        vz: Math.sin(a) * q * s,
        g: -0.9,
        life: l,
        max: l,
        size: 0.13,
        col,
        a: 0,
        drag: 1.5,
      });
    }
  }

  // ---------- being touched ----------
  *everyone(): Generator<Actor> {
    yield* this.actors;
    yield* this.life;
  }
  // Everything answers: a tree drops its snow, a bridge sways, a bell rings, and the neighbours notice.
  poke(cell: number) {
    const p = this.plots[cell],
      [how, sound, fx] = REACT[p.look] ?? REACT.empty,
      [x, z] = p.c,
      y = p.y,
      R = Math.random;
    p.poke = this.time;
    p.how = how;
    p.boost += 3;
    this.hear?.(sound, x, z, 2);
    const fall = (n: number, h: number, out = 0.6) => {
      for (let i = 0; i < n; i++) {
        const a = R() * TAU,
          d = Math.sqrt(R()) * out;
        this.sparks.push({
          x: x + Math.cos(a) * d,
          y: y + h * (0.35 + R() * 0.6),
          z: z + Math.sin(a) * d,
          vx: Math.cos(a) * 0.5,
          vy: R() * 0.6,
          vz: Math.sin(a) * 0.5,
          g: -3.2,
          life: 1.3,
          max: 1.3,
          size: 0.09 + R() * 0.16,
          col: this.town.village ? [1, 0.72, 0.5] : [0.9, 0.93, 1],
          a: 0.7,
          drag: 1,
        });
      }
    };
    if (fx === 'snow') fall(26, Math.max(0.6, p.top));
    else if (fx === 'stars') this.burst(x, y + p.top * 0.8 + 0.3, z, 46, [4.2, 2.8, 0.9], 1.6);
    else if (fx === 'spark') this.burst(x, y + Math.min(1.8, p.top), z, 40, [5, 2, 0.5], 1.7);
    else if (fx === 'smoke') {
      fall(10, p.top, 0.8);
      this.steam(x, y + p.top, z);
    } else if (fx === 'splash')
      for (let i = 0; i < 26; i++) {
        const a = R() * TAU,
          s = 0.4 + R() * 1.1;
        this.sparks.push({
          x,
          y: -0.1,
          z,
          vx: Math.cos(a) * s,
          vy: 1.6 + R() * 1.8,
          vz: Math.sin(a) * s,
          g: -6,
          life: 0.9,
          max: 0.9,
          size: 0.07 + R() * 0.07,
          col: [0.75, 0.9, 1],
          a: 0.7,
          drag: 0.4,
        });
      }
    else if (fx === 'slide') {
      const v = this.town.land.valley(cell),
        l = Math.hypot(v[0] - x, v[1] - z),
        d = [(v[0] - x) / l, (v[1] - z) / l];
      for (let i = 0; i < 70; i++) {
        const s = 1.4 + R() * 2.4,
          o = (R() - 0.5) * 1.1;
        this.sparks.push({
          x: x + d[1] * o,
          y: y + 0.3 + R() * 0.7,
          z: z - d[0] * o,
          vx: d[0] * s,
          vy: 0.4,
          vz: d[1] * s,
          g: -2.4,
          life: 1.8,
          max: 1.8,
          size: 0.2 + R() * 0.4,
          grow: 0.2,
          col: [0.9, 0.93, 1],
          a: 0.55,
          drag: 0.5,
        });
      }
    }
    const does = Object.keys(INDOORS).find((k) => INDOORS[k].includes(p.look));
    if (does)
      this.speak?.(
        { spot: true, last: [x, y, z], high: 0, s: 0, hat: Math.min(p.top, 2.4) * 0.72 * SIZE, does } as Speaker,
        does,
        true,
      ); // somebody in there heard that
    this.life.startle(x, z, 1.9);
  }
  // Somebody under the finger?
  meet(o: number[], d: number[]) {
    const q = o.map((v) => v / this.k);
    let best: [number, Actor] | null = null;
    for (const a of this.everyone()) {
      if (
        !a.last ||
        !(
          a.folk ||
          [
            'train',
            'dog',
            'deer',
            'penguin',
            'fox',
            'rabbit',
            'robin',
            'squirrel',
            'owl',
            'swan',
            'fish',
            'sleigh',
            'team',
            'lantern',
            ...(guest?.life.BEASTS ?? []),
          ].includes(a.kind)
        )
      )
        continue;
      const c = [a.last[0], a.last[1] + (a.kind === 'train' ? 0.45 : 0.22), a.last[2]],
        v = c.map((n, i) => n - q[i]),
        t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2],
        m = Math.hypot(...v.map((n, i) => n - d[i] * t));
      if (m < (a.kind === 'train' || a.kind === 'sleigh' ? 0.5 : 0.3) && (!best || m < best[0])) best = [m, a];
    }
    return best?.[1] ?? null;
  }

  // ---------- time passes ----------
  update(dt: number, light: number) {
    this.time += dt;
    this.dusk += (light - this.dusk) * (1 - Math.exp(-dt * 1.6));
    this.skies(dt);
    this.aurora += (this.glowing - this.aurora) * (1 - Math.exp(-dt * 0.6));
    this.light = this.town?.village ? hourMood(this.dusk * 24) : mood(this.dusk);
    this.blow(dt);
    this.life.update(dt);
    for (const p of this.plots) {
      p.spun = (p.spun ?? 0) + p.boost * dt * 2;
      p.boost *= Math.exp(-dt * 0.9);
    }
    for (const a of this.actors) if (a.kind === 'walker') this.walk(a as Walker, dt);
    for (const p of this.plots)
      for (const s of p.smokes) {
        s.wait -= dt;
        if (s.wait > 0 || this.sparks.length > 2400) continue;
        const x = p.c[0] + s.x,
          z = p.c[1] + s.z,
          R = Math.random;
        if (s.kind === 'spark') {
          s.wait = 0.07;
          this.sparks.push({
            x: x + (R() - 0.5) * 0.2,
            y: p.y + s.y,
            z: z + (R() - 0.5) * 0.2,
            vx: (R() - 0.5) * 0.5,
            vy: 1 + R(),
            vz: (R() - 0.5) * 0.5,
            g: 0.3,
            life: 1.2,
            max: 1.2,
            size: 0.06,
            col: [5, 1.7, 0.4],
            a: 0,
            drag: 0.2,
          });
        } else {
          const steam = s.kind === 'steam';
          s.wait = steam ? 0.16 : 0.34;
          const l = steam ? 2 : 3.4;
          this.sparks.push({
            x: x + (R() - 0.5) * (steam ? 0.7 : 0.05),
            y: p.y + s.y,
            z: z + (R() - 0.5) * (steam ? 0.7 : 0.05),
            vx: 0.1 + R() * 0.08,
            vy: steam ? 0.4 : 0.55,
            vz: 0.05,
            g: 0,
            life: l,
            max: l,
            size: steam ? 0.35 : 0.16,
            grow: steam ? 0.5 : 0.28,
            col: null,
            a: steam ? 0.3 : 0.42,
            drag: 0.1,
          });
        }
      }
    const engine = this.actors.find((a) => a.kind === 'train');
    if (engine) this.plume(engine.move(this.time)!, dt);
    if (this.spray && this.sparks.length < 2000 && Math.random() < dt * 26) {
      const [x, y, z, w] = this.spray,
        R = Math.random,
        o = (R() - 0.5) * 0.8,
        mist = R() < 0.45,
        l = mist ? 1.5 : 0.6;
      this.sparks.push({
        x: x + w[0] * o,
        y: y + 0.06,
        z: z + w[1] * o,
        vx: (R() - 0.5) * 0.7,
        vy: mist ? 0.35 : 0.9 + R() * 0.8,
        vz: (R() - 0.5) * 0.7,
        g: mist ? 0 : -4,
        life: l,
        max: l,
        size: mist ? 0.16 : 0.05 + R() * 0.05,
        grow: mist ? 0.3 : 0,
        col: mist ? null : [0.9, 0.96, 1],
        tone: 1.1,
        a: mist ? 0.3 : 0.75,
        drag: 0.6,
      });
    }
    const sl = this.actors.find((a) => a.kind === 'sleigh');
    if (sl)
      for (let i = 0; i < 3; i++) {
        const m = sl.move(this.time)!,
          l = 1 + Math.random();
        this.sparks.push({
          x: m[9] + (Math.random() - 0.5) * 0.3,
          y: m[10] + (Math.random() - 0.5) * 0.2,
          z: m[11] + (Math.random() - 0.5) * 0.3,
          vx: 0,
          vy: -0.2,
          vz: 0,
          g: -0.35,
          life: l,
          max: l,
          size: 0.075,
          col: [3.2, 2, 0.7],
          a: 0,
          drag: 0.5,
        });
      }
    this.soar(dt);
    if ((this.fireAt ??= midnight(this.town)) && (this.nextFire = (this.nextFire ?? 0.8) - dt) < 0) {
      this.nextFire = 0.9 + Math.random() * 1.6;
      const c = [
        [5, 1.2, 0.6],
        [4.5, 3, 0.9],
        [0.8, 3.6, 1.9],
        [1.2, 2.2, 5],
        [4.5, 1.2, 3.4],
      ][Math.floor(Math.random() * 5)];
      this.burst(
        (this.fireAt[0] * 0.6 + (Math.random() - 0.5) * 5) * this.tuck,
        (7.6 + Math.random() * 3) / this.k,
        (this.fireAt[1] * 0.6 + (Math.random() - 0.5) * 5) * this.tuck,
        90,
        c,
        2.6 + Math.random(),
      );
    }
    this.sparks = this.sparks.filter((s) => {
      s.life -= dt;
      if (s.life <= 0) return false;
      const d = Math.exp(-dt * s.drag);
      s.vx *= d;
      s.vz *= d;
      s.vy = s.vy * d + s.g * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.03, s.y + s.vy * dt);
      s.z += s.vz * dt;
      if (s.grow) s.size += s.grow * dt;
      return true;
    });
  }

  // How a plot is standing right now: springing up, or hopping to its bar of the song.
  pose(p: Standing) {
    const a = this.time - p.born,
      h = this.time - p.hop;
    let sy = 1,
      sx = 1,
      y = 0;
    if (a < 1.4) {
      const e = 1 - Math.exp(-5.5 * a) * Math.cos(13 * a);
      sy = Math.max(0.01, e);
      sx = Math.max(0.01, 1 - Math.exp(-9 * a) * (1 + 0) + (1 - e) * -0.18 * Math.exp(-2 * a));
    }
    if (h >= 0 && h < 1.1) {
      const e = Math.exp(-3.4 * h);
      sy *= 1 + 0.2 * e * Math.sin(h * 15 + 0.3);
      sx *= 1 - 0.1 * e * Math.sin(h * 15 + 0.3);
      y = Math.max(0, Math.sin(Math.min(Math.PI, h * 9))) * 0.32;
    }
    const q = this.time - p.poke;
    let rx = 0,
      rz = 0,
      dx = 0;
    if (q >= 0 && q < 2) {
      const e = Math.exp(-2.6 * q),
        w = Math.sin(q * 17) * e;
      if (p.how === 'lean') {
        rz = w * 0.13;
        rx = Math.cos(q * 13) * e * 0.06;
      } else if (p.how === 'wave') {
        rz = Math.sin(q * 11) * e * 0.07;
        y += Math.abs(Math.sin(q * 11)) * e * 0.1;
      } else if (p.how === 'shiver') {
        dx = Math.sin(q * 46) * e * 0.045;
        sy *= 1 + w * 0.06;
      } else if (p.how === 'hop') {
        sy *= 1 + 0.2 * w;
        sx *= 1 - 0.1 * w;
        y += Math.max(0, Math.sin(Math.min(Math.PI, q * 9))) * 0.3;
      }
    }
    return trs(p.c[0] + dx, p.y + y, p.c[1], 0, rx, rz, [sx * SIZE, sy * SIZE, sx * SIZE]);
  }
  hop(cell: number) {
    if (this.plots[cell]) this.plots[cell].hop = this.time;
  }

  // Hand the renderer everything it needs.
  scene({ still = false, yaw = 0 } = {}): Scene {
    // yaw: the globe turns, but its stand and the table stay where they are
    const K = this.k,
      grow = (m: Mat4x3) => (K === 1 ? m : m.map((v) => v * K)),
      whole = grow(trs(0, 0, 0)),
      t = this.time,
      solid: Item[] = [this.ground],
      clear: Item[] = [],
      L = this.light,
      lamps = this.gfx.lamps,
      pts = this.gfx.points;
    lamps.n = 0;
    pts.n = 0;
    for (const o of [this.water, this.track])
      if (o) solid.push({ mesh: o.mesh, m: whole, ...(o === this.track ? { rails: true, of: 240 } : {}) });
    const glow = (x: number, z: number, rad: number, k: number, col: number[]) => {
      if (lamps.n < lamps.max)
        lamps.data.set([x * K, 0, z * K, rad * 3.1 * K, col[0] * k, col[1] * k, col[2] * k, 1], lamps.n++ * 8);
    };
    for (const [of, p] of this.plots.entries()) {
      const m = grow(this.pose(p));
      if (p.mesh) solid.push({ mesh: p.mesh, m, of });
      for (const q of p.parts) {
        let a = q.move(t + (p.spun ?? 0));
        if (a.in) a = mul(a.in, a.m);
        (q.glass ? clear : solid).push({ mesh: q.mesh, m: mul(m, a), of });
      }
      for (const l of p.lights)
        if (lamps.n < lamps.max) {
          const f = l.fire
              ? 0.8 + 0.2 * Math.sin(t * 11 + l.ph) * Math.sin(t * 7.3)
              : 0.95 + 0.05 * Math.sin(t * 2 + l.ph),
            k = l.k * f * (m[4] / SIZE / K) * 1.5;
          glow(p.c[0] + l.x, p.c[1] + l.z, l.rad, k, l.col);
        }
    }
    for (const f of this.flashes) glow(f.x, f.z, 2.6, 0.3 * (1 - f.t) ** 2, f.col);
    const warm = rgb('#ffa44d');
    for (const act of this.life.acts.values()) act.lights?.(t, (x, z, rad, k) => glow(x, z, rad, k, warm));
    for (const a of this.everyone() as Iterable<Walker>) {
      // walkers, and everybody else
      let m =
        a.kind === 'walker'
          ? trs(
              a.x,
              a.pause > 0 || a.still ? 0 : Math.abs(Math.sin(t * 7 + a.ph)) * 0.035,
              a.z,
              a.ry,
              0,
              a.pause > 0 || a.still ? 0 : Math.sin(t * 7 + a.ph) * 0.07,
            )
          : a.move(t);
      if (!m) {
        a.last = null;
        continue;
      }
      a.last = [m[9], m[10], m[11]];
      const h = t - a.hopAt!,
        f = t - a.fellAt!;
      if (h > 0 && h < 0.6) {
        m = [...m];
        m[10] += Math.sin((h / 0.6) * Math.PI) * (a.kind === 'train' ? 0.16 : 0.3);
      }
      if (f > 0 && f < 2.4)
        m = mul(
          m,
          trs(
            0,
            0.05 * clamp(f * 5),
            0,
            0,
            1.45 * clamp(f * 5) * clamp((2.4 - f) * 1.6),
            Math.sin(f * 9) * 0.25 * clamp(1 - f),
          ),
        );
      solid.push({ mesh: a.mesh, m: grow(m), who: a });
    }
    const flake = this.stock('ball', (b) => b.ball(0, 0, 0, 0.065, '#ffffff', MAT.cap, 0, 7));
    for (const b of this.life.balls)
      solid.push({
        mesh: flake,
        m: grow(
          trs(
            ...([0, 1, 2].map(
              (k) =>
                b.from[k] +
                (b.to[k] + (k === 1 ? 0.25 : 0) - b.from[k]) * b.t +
                (k === 1 ? Math.sin(b.t * Math.PI) * 0.35 : 0),
            ) as V3),
          ),
        ),
      });
    if (this.fade > 0.01 && !still) {
      clear.push({ ...this.seams, m: whole });
      if (this.cursor) clear.push({ ...this.cursor, m: whole });
    }
    const white = [0, 1, 2].map((i) => (L.ambS[i] + L.sunCol[i] * 0.42) * 0.95 + L.night * 0.16),
      add = (x: number, y: number, z: number, s: number, r: number, g: number, b: number, a: number) => {
        if (pts.n < pts.max) pts.data.set([x, y, z, s, r, g, b, a], pts.n++ * 8);
      };
    if (this.wind > 0.06)
      for (const c of this.clouds) {
        const a = c.a + t * c.w * 0.9,
          k = 0.27 * clamp(this.wind * 0.85),
          y = 0.6 + ((c.y + t * c.w) % 11),
          R = Math.min(c.d, Math.sqrt(Math.max(0, 50 - (y - 4) ** 2)));
        add(Math.cos(a) * R, y, Math.sin(a) * R, c.s, white[0] * k, white[1] * k, white[2] * k, k);
      }
    for (const p of this.life.prints) {
      const a = 0.3 * clamp(p.life / 3);
      add(p.x * K, p.y * K, p.z * K, 0.075 * K, white[0] * 0.45 * a, white[1] * 0.52 * a, white[2] * 0.7 * a, a);
    }
    for (const s of this.sparks) {
      const k = clamp((s.life / s.max) * (s.col ? 1.6 : 1.1)) * (s.col ? 1 : clamp((s.max - s.life) * (s.quick ?? 4)));
      if (s.a) {
        const c = s.col ? white : white.map((v) => v * (s.tone ?? 0.85)),
          a = s.a * k;
        add(s.x * K, s.y * K, s.z * K, s.size * K, c[0] * a, c[1] * a, c[2] * a, a);
      } else add(s.x * K, s.y * K, s.z * K, s.size * K, s.col![0] * k, s.col![1] * k, s.col![2] * k, 0);
    }
    const { p, s, up } = this.f,
      petals = this.town?.village ? PETALS.map((c) => c.map((v, k) => v * white[k])) : null;
    for (let i = 0; i < FLAKES; i++)
      if (up[i]) {
        // petals in the village: peach from the north, apricot from the south
        const c = petals ? petals[i % 3] : white;
        add(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], s[i] * (petals ? 0.85 : 1), c[0], c[1], c[2], 0.92);
      }
    const room = trs(0, 0, 0, yaw),
      on = this.table.items(room, still);
    clear.push(...on.clear);
    return {
      solid,
      clear,
      outside: [
        { mesh: this.stand.mesh, m: room, tex: this.gfx.plaque },
        { mesh: this.days!.mesh, m: room },
        ...on.solid,
      ],
      light: L,
      time: t,
      snow: this.town?.village ? 0 : this.settled,
      field: this.town?.village ? 1 : 0,
      aurora: this.aurora,
      hue: this.hue,
      fade: this.fade,
      hum: on.hum,
    };
  }

  // Which plot does this ray hit? Tall things count, not only the ground they stand on.
  pick(o: number[], d: number[]) {
    if (!this.town || d[1] >= 0) return -1;
    o = o.map((v) => v / this.k);
    const inside = (g: Plot, x: number, z: number) => {
      let s = 0;
      for (let i = 0; i < 4; i++) {
        const a = g.poly[i],
          b = g.poly[(i + 1) % 4],
          c = Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]));
        if (s && c && c !== s) return false;
        s = c || s;
      }
      return true;
    };
    for (let t = (8 - o[1]) / d[1], end = -o[1] / d[1]; ; t += 0.09) {
      const last = t >= end;
      if (last) t = end;
      const x = o[0] + d[0] * t,
        y = o[1] + d[1] * t,
        z = o[2] + d[2] * t;
      if (x * x + z * z < 103)
        for (let i = 0; i < this.town.grid.length; i++) {
          const g = this.town.grid[i];
          if (
            (last || y < this.plots[i].y + Math.min(this.plots[i].top, 4.6) * 0.85) &&
            Math.hypot(x - g.c[0], z - g.c[1]) < (last ? 2.2 : 0.8) &&
            inside(g, x, z)
          )
            return i;
        }
      if (last) return -1;
    }
  }
}
