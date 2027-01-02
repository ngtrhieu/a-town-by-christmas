// Everybody who lives here. Every activity belongs to something that was built, so a bigger town is
// a busier one. Whatever happens is also reported to `world.hear`, which turns it into sound.
import { MAT, trs, mul, type Builder, type Mat4x3, type V3 } from './mesh.ts';
import { person, wagon } from './models.ts';
import type { Route } from './rail.ts';
import { chair, gondola, sledger, skier, swan, fish, fishTail, FISH, lantern, LIFT, JUMP } from './outdoors.ts';
import { line, sideMid, sideIn, WATERLINE, type Land, type Line, type River } from './land.ts';
import { HOMES, type Group, type Town } from './town.ts';
import { rng, type Rand, type V2 } from './grid.ts';
import { playground, fetch, porter } from './fun.ts';
import type { Mesh } from './render.ts';
import type { World } from './world.ts';

// Somebody, or something, that moves about: `move` says where it is, or null while it is out of sight.
export interface Actor {
  kind: string;
  mesh: Mesh;
  move: (t: number) => Mat4x3 | null;
  last?: number[] | null; // where it was drawn just now
  folk?: boolean;
  small?: number;
  does?: string;
  s?: number;
  hide?: boolean;
  hopAt?: number;
  fellAt?: number;
  fright?: () => void;
  i?: number;
  train?: Train;
}
// One that `tick` moves about, by its place and its pose.
export interface Soul extends Actor {
  x: number;
  y: number;
  z: number;
  ry: number;
  rx: number;
  rz: number;
  s: number;
  ph: number;
  move: (t?: number) => Mat4x3 | null;
}
export interface Act {
  key?: string;
  cast: Actor[];
  tick?: (dt: number, t: number) => void;
  gone?: () => void;
  lights?: (t: number, add: (x: number, z: number, rad: number, k: number) => void) => void;
  choir?: boolean;
  at?: V2;
}
export interface Train {
  key: string;
  route: Route;
  n: number;
  len: number;
  s: number;
  v: number;
  wait: number;
  chuff: number;
  fresh: boolean;
  cast: Actor[];
  beat?: number;
  stopped?: boolean;
  scare?: number;
}
interface Ball {
  from: number[];
  to: number[];
  t: number;
  time: number;
  hit: Soul | false;
}
interface Swimmer extends Omit<Soul, 'ry'> {
  at: number;
  v: number;
  side: number;
  dash: number;
  up: number;
  ry: number | null;
  rest: number;
  beat: number;
  size: number;
  tail: number;
  leap: () => void;
}
interface Print {
  x: number;
  y: number;
  z: number;
  life: number;
}
type Riverside = Land & { river: River };
type Slope = { c: V2; at: (u: number, sway?: number) => V2 }; // a way down, from 0 at the top to 1

const TAU = Math.PI * 2,
  SIZE = 1.17,
  R = Math.random;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const some = <T>(list: T[]) => list[Math.floor(R() * list.length)];
const toward = (a: V2, b: V2) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const OVER = new Set(['bridge', 'coveredbridge', 'lightbridge', 'ponte']);
const FROZEN = new Set(['canal', 'castle', 'ship', 'hut', 'aurora', 'houseboat', 'igloo', 'spring', 'bonfire']);
const TREES = new Set(['pine', 'fir', 'alpine']);

// ---------- small animals ----------
const DARK = '#33261f',
  TRIM = '#fff0da';
function fox(b: Builder) {
  const c = '#d9682b';
  b.ball(0, 0.2, 0, 0.1, c, MAT.bare, 0, 8, 0.9);
  b.ball(0, 0.2, -0.12, 0.095, c, MAT.bare, 0, 8, 0.9);
  b.ball(0, 0.29, 0.16, 0.085, c, MAT.bare, 0, 8);
  b.bar([0, 0.26, 0.2], [0, 0.25, 0.32], 0.05, TRIM, MAT.bare);
  b.gem(0, 0.262, 0.33, 0.018, DARK, MAT.bare);
  b.bar([0, 0.2, -0.2], [0, 0.26, -0.42], 0.11, c, MAT.bare);
  b.gem(0, 0.27, -0.46, 0.06, TRIM, MAT.bare);
  for (const s of [-1, 1]) {
    b.at(s * 0.05, 0.35, 0.14, () => b.cyl(0, 0, 0, 0.032, 0, 0.09, 4, DARK, MAT.bare));
    b.gem(s * 0.045, 0.31, 0.235, 0.012, DARK, MAT.bare);
    for (const z of [0.07, -0.16]) b.bar([s * 0.05, 0.15, z], [s * 0.05, 0, z], 0.032, DARK, MAT.bare);
  }
}
function squirrel(b: Builder) {
  const c = '#a5562a';
  b.ball(0, 0.07, 0, 0.055, c, MAT.bare, 0, 7, 1.2);
  b.ball(0, 0.155, 0.03, 0.042, c, MAT.bare, 0, 7);
  b.ball(0, 0.13, -0.08, 0.05, '#c0703a', MAT.bare, 0, 7, 1.9);
  for (const s of [-1, 1]) {
    b.gem(s * 0.022, 0.2, 0.02, 0.014, c, MAT.bare);
    b.gem(s * 0.026, 0.165, 0.065, 0.008, DARK, MAT.bare);
  }
  b.gem(0, 0.09, 0.055, 0.022, '#6b432c', MAT.bare);
}
function rabbit(b: Builder) {
  const c = '#e9e2da';
  b.ball(0, 0.085, -0.03, 0.085, c, MAT.bare, 0, 8, 0.95);
  b.ball(0, 0.17, 0.06, 0.055, c, MAT.bare, 0, 7);
  b.gem(0, 0.1, -0.12, 0.035, '#ffffff', MAT.bare);
  for (const s of [-1, 1]) {
    b.bar([s * 0.022, 0.2, 0.05], [s * 0.035, 0.34, 0.02], 0.026, '#d8bfb4', MAT.bare);
    b.gem(s * 0.035, 0.18, 0.1, 0.01, DARK, MAT.bare);
  }
}
function robin(b: Builder) {
  b.ball(0, 0.07, 0, 0.062, '#6e5a48', MAT.bare, 0, 8, 1.05);
  b.ball(0, 0.075, 0.026, 0.05, '#e2582c', MAT.bare, 0, 8);
  b.ball(0, 0.145, 0.025, 0.042, '#6e5a48', MAT.bare, 0, 7);
  b.gem(0, 0.142, 0.075, 0.014, '#e9b44c', MAT.bare);
  b.bar([0, 0.07, -0.05], [0, 0.09, -0.14], 0.03, '#5a4838', MAT.bare);
  for (const s of [-1, 1]) b.gem(s * 0.024, 0.155, 0.055, 0.008, DARK, MAT.bare);
}
const wing = (b: Builder, s: number) => {
  b.tri([0, 0, 0.09], [0, 0, -0.1], [s * 0.42, 0.02, -0.05], '#8a6a4c', MAT.bare);
  b.tri([0, 0, 0.09], [s * 0.42, 0.02, -0.05], [s * 0.3, 0.02, 0.09], '#a58560', MAT.bare);
};
function owl(b: Builder) {
  b.ball(0, 0, 0, 0.11, '#8a6a4c', MAT.bare, 0, 8, 0.8);
  b.ball(0, 0.05, 0.11, 0.08, '#a58560', MAT.bare, 0, 8);
  for (const s of [-1, 1]) {
    b.ball(s * 0.033, 0.065, 0.175, 0.024, '#ffe9a8', MAT.bulb, 0, 6);
  }
  b.tri([-0.07, 0, -0.08], [0.07, 0, -0.08], [0, 0, -0.24], '#6b4f38', MAT.bare);
}
function carriage(b: Builder, r: Rand) {
  // open, so you can see who is on board
  b.box(0, 0.18, 0, 0.42, 0.06, 0.9, DARK, MAT.bare);
  for (const z of [-0.27, 0.27])
    for (const s of [-1, 1])
      b.at(s * 0.2, 0.17, z, () => b.cyl(0, 0, 0, 0.09, 0.09, 0.05, 10, '#e9b44c', MAT.metal), {
        rz: (-s * Math.PI) / 2,
      });
  b.box(0, 0.24, 0, 0.44, 0.16, 0.9, '#5f6fb0', MAT.bare);
  b.box(0, 0.4, 0, 0.48, 0.03, 0.94, TRIM, MAT.bare);
  for (const z of [-0.29, 0, 0.29])
    for (const s of [-0.1, 0.1])
      if (r() < 0.85)
        b.at(s, 0.3, z, () => person(b, r, { arms: r() < 0.5 ? 1.4 : 0 }), { s: 0.88, ry: (r() - 0.5) * 1.4 });
}
function fort(b: Builder) {
  for (let i = 0; i < 5; i++) b.ball((i - 2) * 0.16, 0.05, Math.abs(i - 2) * 0.05, 0.13, '#ffffff', MAT.cap, 0, 8);
  for (let i = 0; i < 4; i++) b.ball((i - 1.5) * 0.16, 0.19, Math.abs(i - 1.5) * 0.04, 0.1, '#ffffff', MAT.cap, 0, 8);
  for (let i = 0; i < 4; i++)
    b.ball(0.42 + (i % 2) * 0.09, 0.04 + ((i > 1) as unknown as number) * 0.07, 0.2, 0.05, '#ffffff', MAT.cap, 0, 6);
}

// What happens when you touch things: how they move, what you hear, what flies off.
export const REACT: Record<string, [how: string, sound: string, fx: string]> = {
  pine: ['lean', 'rustle', 'snow'],
  fir: ['lean', 'hoot', 'snow'],
  alpine: ['lean', 'rustle', 'snow'],
  woods: ['lean', 'rustle', 'snow'],
  xmastree: ['lean', 'jingle', 'stars'],
  treehouse: ['lean', 'laugh', 'snow'],
  avenue: ['lean', 'jingle', 'snow'],
  house: ['hop', 'doorbell', 'smoke'],
  clocktower: ['hop', 'bell', 'stars'],
  chapel: ['hop', 'bell', 'stars'],
  lighthouse: ['shiver', 'horn', 'stars'],
  glasshouse: ['shiver', 'glass', 'stars'],
  igloo: ['hop', 'honk', 'snow'],
  lodge: ['hop', 'yodel', 'smoke'],
  hotel: ['hop', 'doorbell', 'stars'],
  station: ['hop', 'bell', 'smoke'],
  watermill: ['shiver', 'splash', 'splash'],
  ponte: ['wave', 'cheer', 'smoke'],
  observatory: ['shiver', 'chime', 'stars'],
  yeti: ['hop', 'roar', 'snow'],
  skilift: ['wave', 'creak', 'snow'],
  cablecar: ['wave', 'creak', 'snow'],
  toboggan: ['shiver', 'whee', 'snow'],
  skijump: ['wave', 'cheer', 'snow'],
  crag: ['shiver', 'rumble', 'slide'],
  bridge: ['wave', 'creak', 'splash'],
  coveredbridge: ['wave', 'creak', 'splash'],
  lightbridge: ['wave', 'jingle', 'stars'],
  canal: ['none', 'crack', 'splash'],
  stream: ['none', 'splash', 'splash'],
  lanterns: ['shiver', 'chime', 'stars'],
  swanboat: ['shiver', 'honk', 'splash'],
  houseboat: ['wave', 'horn', 'splash'],
  pond: ['none', 'crack', 'snow'],
  hut: ['hop', 'splash', 'splash'],
  ship: ['wave', 'horn', 'snow'],
  castle: ['shiver', 'glass', 'stars'],
  aurora: ['shiver', 'chime', 'stars'],
  snowman: ['hop', 'laugh', 'snow'],
  lamp: ['wave', 'chime', 'spark'],
  balloon: ['wave', 'whoosh', 'spark'],
  bonfire: ['none', 'crackle', 'spark'],
  spring: ['none', 'splash', 'splash'],
  carousel: ['shiver', 'organ', 'stars'],
  fountain: ['shiver', 'chime', 'splash'],
  bandstand: ['hop', 'organ', 'stars'],
  topiary: ['shiver', 'jingle', 'snow'],
  ferris: ['shiver', 'organ', 'stars'],
  helter: ['wave', 'whee', 'stars'],
  stalls: ['hop', 'cheer', 'stars'],
  swings: ['wave', 'whee', 'stars'],
  bauble: ['wave', 'whoosh', 'spark'],
  launch: ['wave', 'whoosh', 'snow'],
  giftballoon: ['wave', 'whoosh', 'stars'],
  tents: ['wave', 'laugh', 'snow'],
  cookout: ['none', 'crackle', 'spark'],
  bathhouse: ['hop', 'bell', 'splash'],
  monkeys: ['none', 'splash', 'splash'],
  gifts: ['hop', 'jingle', 'stars'],
  treelot: ['lean', 'jingle', 'snow'],
  nutcrackers: ['hop', 'clank', 'stars'],
  snowfamily: ['hop', 'laugh', 'snow'],
  snowwip: ['none', 'laugh', 'snow'],
  lookout: ['lean', 'laugh', 'snow'],
  firs: ['lean', 'hoot', 'snow'],
  townhall: ['hop', 'cheer', 'stars'],
  library: ['hop', 'doorbell', 'snow'],
  nativity: ['shiver', 'chime', 'stars'],
  school: ['hop', 'bell', 'snow'],
  keeper: ['hop', 'doorbell', 'smoke'],
  orangery: ['shiver', 'glass', 'stars'],
  garden: ['none', 'rustle', 'snow'],
  huskies: ['none', 'laugh', 'snow'],
  iceslide: ['shiver', 'honk', 'snow'],
  fishers: ['none', 'splash', 'splash'],
  skiff: ['wave', 'splash', 'splash'],
  harbour: ['wave', 'creak', 'splash'],
  sloop: ['wave', 'horn', 'snow'],
  icegate: ['shiver', 'glass', 'stars'],
  icegarden: ['shiver', 'chime', 'stars'],
  trilithon: ['shiver', 'chime', 'stars'],
  spa: ['none', 'splash', 'splash'],
  stargazers: ['none', 'chime', 'stars'],
  yetikids: ['hop', 'laugh', 'snow'],
  rail: ['shiver', 'clank', 'snow'],
  viaduct: ['shiver', 'clank', 'snow'],
  highstation: ['shiver', 'bell', 'snow'],
  treetops: ['lean', 'jingle', 'snow'],
  icefall: ['shiver', 'glass', 'stars'],
  arcade: ['hop', 'doorbell', 'stars'],
  lightarch: ['wave', 'jingle', 'stars'],
  icearch: ['shiver', 'glass', 'stars'],
  market: ['hop', 'cheer', 'stars'],
  street: ['none', 'laugh', 'snow'],
  edge: ['none', 'thup', 'snow'],
  yard: ['none', 'laugh', 'snow'],
  empty: ['none', 'thup', 'snow'],
};
export const ANSWER: Record<string, string> = {
  fox: 'yip',
  squirrel: 'chitter',
  rabbit: 'thup',
  robin: 'chirp',
  owl: 'hoot',
  deer: 'jingle',
  penguin: 'honk',
  dog: 'woof',
  train: 'whistle',
  swan: 'honk',
  fish: 'splash',
  sleigh: 'hoho',
  team: 'jingle',
  lantern: 'chime',
};
export const INDOORS: Record<string, string[]> = {
  home: ['house', 'townhall', 'hotel', 'lodge', 'keeper', 'treehouse', 'igloo', 'hut', 'houseboat', 'watermill'],
  market: ['market', 'stalls', 'treelot', 'arcade'],
  ride: ['carousel', 'ferris', 'helter', 'swings'],
  bath: ['spring', 'spa', 'bathhouse'],
  fire: ['bonfire', 'tents', 'cookout'],
  school: ['school', 'library'],
}; // where to knock

// Where people ski: from as high as they can get, past the door, and out on to the level.
export const RUNS: Record<string, number> = { lodge: 3.4, hotel: 3.4, skilift: 4.4, cablecar: 6.4 };
export function piste(town: Town, i: number, want: number): V2[] {
  const { grid, land, cells } = town,
    c = grid[i].c,
    p = land.valley(i, want),
    T = grid[land.peaks[0]].c,
    up = [T[0] - c[0], T[1] - c[1]],
    far = Math.hypot(...up),
    l = Math.hypot(p[0] - c[0], p[1] - c[1]),
    d = [(p[0] - c[0]) / l, (p[1] - c[1]) / l];
  const busy = (x: number, z: number) =>
    land.peaks.some((j) => j !== i && cells[j] && Math.hypot(grid[j].c[0] - x, grid[j].c[1] - z) < 1.15);
  const k = 1 - 1.3 / far,
    top: V2 = [c[0] + up[0] * k, c[1] + up[1] * k],
    high = far > 1.8 && ![0, 0.35, 0.7, 1].some((f) => busy(c[0] + up[0] * k * f, c[1] + up[1] * k * f));
  const way = Math.sign(up[0] * d[1] - up[1] * d[0]) || 1,
    by: V2 = [c[0] - way * d[1] * 0.98, c[1] + way * d[0] * 0.98];
  const knots: V2[] = high ? [top, by, p] : [[c[0] + d[0] * 0.8, c[1] + d[1] * 0.8], p],
    P = [knots[0], ...knots, knots.at(-1)],
    out: V2[] = [];
  for (let q = 1; q < P.length - 2; q++)
    for (let e = 0; e < 8; e++) {
      const f = e / 8,
        [a, b, g, h] = [-1, 0, 1, 2].map((o) => P[q + o]!);
      out.push(
        [0, 1].map(
          (v) =>
            0.5 *
            (2 * b[v] +
              (g[v] - a[v]) * f +
              (2 * a[v] - 5 * b[v] + 4 * g[v] - h[v]) * f * f +
              (3 * b[v] - a[v] - 3 * g[v] + h[v]) * f ** 3),
        ) as V2,
      );
    }
  return [...out, p];
}

export class Life {
  declare w: World;
  declare acts: Map<string, Act>;
  declare trains: Train[];
  declare balls: Ball[];
  declare prints: Print[];
  declare fell: number;
  declare homes: number[];
  declare odd?: boolean;
  declare called?: { cell?: number; at: number };
  constructor(world: World) {
    this.w = world;
    this.acts = new Map();
    this.trains = [];
    this.balls = [];
    this.prints = [];
    this.fell = -99;
  }
  who(k: number) {
    return this.w.stock(...this.w.town.holiday.scene.folk(k));
  }
  y(x: number, z: number) {
    return this.w.town.land.at(x, z);
  }
  say(kind: string, x: number, z: number, loud = 1) {
    this.w.hear?.(kind, x, z, loud);
  }
  // Something with a place of its own that `tick` moves about.
  soul<T extends object>(kind: string, mesh: Mesh, x: number, z: number, o = {} as T) {
    const a = { kind, mesh, x, z, y: 0, ry: 0, rx: 0, rz: 0, s: 1, ...o } as unknown as Soul & T;
    a.move = () => (a.hide ? null : trs(a.x, a.y, a.z, a.ry, a.rx, a.rz, a.s));
    return a;
  }
  kid<T extends object>(k: number, x: number, z: number, o?: T) {
    return this.soul('kid', this.who(k), x, z, { s: 0.76, folk: true, ph: R() * 9, ...o }) as Soul & T;
  }
  run(a: Soul, x: number, z: number, dt: number, fast = 6) {
    // face the way you go, and bob
    const dx = x - a.x,
      dz = z - a.z;
    if (Math.hypot(dx, dz) > 0.002) {
      const w = Math.atan2(dx, dz);
      a.ry += Math.atan2(Math.sin(w - a.ry), Math.cos(w - a.ry)) * Math.min(1, dt * 9);
    }
    a.x = x;
    a.z = z;
    a.y = this.y(x, z) + Math.abs(Math.sin(this.w.time * fast * 1.7 + a.ph)) * 0.06;
    a.rz = Math.sin(this.w.time * fast * 1.7 + a.ph) * 0.1;
  }

  // ---------- who is about ----------
  populate(town: Town, roads: boolean[]) {
    const { grid, cells, land } = town,
      { looks, lines } = town.look,
      want = new Map<string, Act>(),
      kind = (i: number) => cells[i]?.kind as string,
      near = (i: number) => grid[i].near.filter((j) => j >= 0);
    const add = (key: string, make: () => Act) => {
      if (want.has(key)) return;
      const act = this.acts.get(key) ?? { key, ...make() };
      for (const a of act.cast)
        if (a.folk || a.kind === 'dog') a.does ??= a.kind === 'dog' ? 'dog' : key.match(/^[a-z]+/)![0];
      want.set(key, act);
    };
    const all = grid.map((_, i) => i),
      where = (...kinds: string[]) => all.filter((i) => kinds.includes(kind(i))),
      open = all.filter((i) => looks[i] === 'edge' || looks[i] === 'street');
    const { populate } = town.holiday;
    if (populate) {
      populate(this, town, add);
      this.arrivals(town, lines, add);
      for (const [key, act] of this.acts) if (!want.has(key)) act.gone?.();
      this.acts = want;
      this.homes = all.filter((i) => HOMES.has(kind(i)));
      return;
    }
    const home = (i: number) => near(i).filter((j) => HOMES.has(kind(j))).length,
      glow = (i: number) => near(i).filter((j) => ['lamp', 'xmastree', 'lightarch'].includes(kind(j))).length,
      homes = all.filter((i) => HOMES.has(kind(i)));
    const taken = new Set<number>();
    // Swings and a slide, and somebody with a dog.
    this.w.grounds.play.forEach(([i, s]) => {
      taken.add(i);
      roads[i] = false;
      add(`play${i}`, () => playground(this, i, Math.atan2(...sideIn(grid[i].poly, s))));
    });
    this.w.grounds.fetch.forEach(([i, j]) => {
      taken.add(i);
      taken.add(j);
      const [a, b] = [grid[i].c, grid[j].c];
      add(`fetch${i}:${j}`, () =>
        fetch(
          this,
          i,
          [a[0] + (a[0] - b[0]) * 0.18, a[1] + (a[1] - b[1]) * 0.18],
          [b[0] + (b[0] - a[0]) * 0.12, b[1] + (b[1] - a[1]) * 0.12],
        ),
      );
    });
    // Presents, on their way from door to door.
    if (homes.length > 1 && open.length)
      for (let k = 0; k < Math.min(4, 1 + Math.floor(homes.length / 3)); k++)
        add(`porter${(k + town.seed) % 4}`, () => porter(this, (k + town.seed) % 4));
    // Snowball fights gather under a lamp, or outside somebody's house.
    open
      .filter((i) => !taken.has(i) && home(i) + glow(i) >= 1 && !near(i).some((j) => cells[j]?.rail))
      .sort((a, b) => glow(b) * 3 + home(b) - glow(a) * 3 - home(a) || a - b)
      .slice(0, Math.min(5, Math.ceil((homes.length + where('lamp').length) / 4)))
      .forEach((i) => {
        taken.add(i);
        add(`fight${i}`, () => this.fight(i));
      });
    // In at one door and out at another.
    open
      .filter((i) => home(i) >= 2 && !taken.has(i))
      .slice(0, 5)
      .forEach((i) => {
        taken.add(i);
        const s = [0, 1, 2, 3].filter((k) => HOMES.has(kind(grid[i].near[k])));
        add(`doors${i}:${s}`, () => this.doors(i, s));
      });
    // Round and round the tree.
    if (homes.length)
      where('pine', 'snowman', 'treehouse')
        .filter((i) => land.kind[i] === 'flat' && looks[i] === kind(i))
        .slice(0, 4)
        .forEach((i) => add(`chase${i}`, () => this.chase(i)));
    where('xmastree')
      .filter((i) => looks[i] === 'xmastree')
      .slice(0, 3)
      .forEach((i) => add(`dance${i}`, () => this.dance(i)));
    where('chapel', 'clocktower', 'hotel')
      .concat(all.filter((i) => looks[i] === 'market'))
      .slice(0, 3)
      .forEach((i) => {
        const s = [0, 1, 2, 3].find((k) => grid[i].near[k] >= 0 && open.includes(grid[i].near[k]));
        if (s !== undefined) add(`carol${i}`, () => this.carols(i, s));
      });
    if (town.dayOf('lamp') && open.length) add('lighter', () => this.lighter());
    // The wild ones want trees, and the thicker the better.
    const clumps = town.groups((c) => TREES.has(c?.kind as string), 2);
    clumps.slice(0, 3).forEach((g) => add(`fox${g[0]}`, () => this.fox(g)));
    clumps
      .filter((g) => g.length > 2)
      .slice(0, 2)
      .forEach((g) => add(`owl${g[0]}`, () => this.owl(g)));
    where('pine', 'fir', 'treehouse', 'alpine')
      .filter((i) => kind(i) !== 'pine' || cells[i]!.n > 1 || near(i).some((j) => TREES.has(kind(j))))
      .slice(0, 7)
      .forEach((i) => add(`squirrel${i}`, () => this.squirrel(i)));
    const wild = all.filter((i) => land.kind[i] === 'flat' && !cells[i]);
    if (wild.length)
      for (let k = 0; k < Math.min(6, where('pine', 'fir', 'alpine').length); k++)
        add(`rabbit${k}`, () => this.rabbit());
    if (town.taps.length) add('robin', () => this.robin());
    // The mountain.
    const up = grid.filter((_, i) => land.kind[i] === 'peak' && cells[i]).length; // whatever is built up there moves the snow about
    const to = (i: number, ...far: number[]) =>
      `${i}:${up}:${far.map((d) => land.valley(i, d).map((v) => v.toFixed(1)))}`; // and whatever is built below moves the end of the run
    where('skilift').forEach((i) => add(`lift${to(i, 3.6, RUNS.skilift)}`, () => this.lift(i, 3.6, 8, false)));
    where('cablecar').forEach((i) => add(`cable${to(i, 5.6, RUNS.cablecar)}`, () => this.lift(i, 5.6, 4, true)));
    where('lodge', 'hotel')
      .filter((i) => land.kind[i] === 'peak')
      .slice(0, 3)
      .forEach((i) => add(`ski${to(i, RUNS.lodge)}`, () => this.skiers(i, RUNS.lodge, 3)));
    where('toboggan').forEach((i) => add(`sled${to(i, 3.4)}`, () => this.sleds(i)));
    where('skijump').forEach((i) => add(`jump${to(i, 3.4)}`, () => this.jumpers(i)));
    // The river, between one frozen stretch and the next.
    if (land.river) {
      const { cells: path, span } = land.river,
        ice = path.filter((i) => FROZEN.has(kind(i))),
        after = (s: number) => Math.min(land.river!.L - 0.9, ...ice.map((i) => span.get(i)![0]).filter((v) => v > s)),
        before = (s: number) => Math.max(0.7, ...ice.map((i) => span.get(i)![1]).filter((v) => v < s));
      const low = path
          .filter(
            (i) =>
              (cells[i]?.rail && !town.look.track.get(i)!.high?.every((h) => Math.min(h[0], h[2]) > 0.8)) ||
              OVER.has(kind(i)),
          )
          .map((i) => span.get(i)!),
        up_ = (s: number, a: number) => Math.max(a, ...low.map((v) => v[1]).filter((v) => v <= s)),
        down = (s: number, b: number) => Math.min(b, ...low.map((v) => v[0]).filter((v) => v >= s)); // a swan holds its head too high for a bridge
      path.forEach((i) => {
        const s = (span.get(i)![0] + span.get(i)![1]) / 2,
          a = before(s),
          b = after(s);
        if (kind(i) === 'lanterns' || kind(i) === 'swanboat') add(`float${i}:${b.toFixed(1)}`, () => this.floats(s, b));
        if (kind(i) === 'swanboat') {
          const c = up_(s, a),
            d = down(s, b);
          add(`swan${i}:${c.toFixed(1)}:${d.toFixed(1)}`, () => this.swans(c + 0.4, d - 0.4));
        }
      });
      {
        let a = 0.9,
          open: V2 = [0, 0];
        for (const i of [...ice, -1]) {
          const [from, to] = i < 0 ? [land.river.L - 0.7, 0] : span.get(i)!;
          if (from - a > 1) {
            const s = a,
              e = from;
            add(`floes${s.toFixed(1)}:${e.toFixed(1)}`, () => this.floes(s, e));
            if (e - s > open[1] - open[0]) open = [s, e];
          }
          a = Math.max(a, to);
        }
        if (open[1]) add(`fish${open.map((v) => v.toFixed(1))}`, () => this.fishes(...open));
      }
      for (let k = 0; k < path.length; k++)
        if (kind(path[k]) === 'canal' && kind(path[k - 1]) !== 'canal') {
          let e = k;
          while (kind(path[e + 1]) === 'canal') e++;
          add(`skate${k}:${e}`, () =>
            this.skaters(span.get(path[k])![0] + 0.15, span.get(path[e])![1] - 0.15, 3 + (e - k) * 2),
          );
        }
    }
    this.arrivals(town, lines, add);
    for (const [key, act] of this.acts) if (!want.has(key)) act.gone?.();
    this.acts = want;
    this.homes = homes;
  }
  *[Symbol.iterator](): Generator<Actor> {
    for (const act of this.acts.values()) yield* act.cast;
    for (const t of this.trains) yield* t.cast;
  }

  update(dt: number) {
    const t = this.w.time;
    for (const act of this.acts.values()) act.tick?.(dt, t);
    for (const train of this.trains) this.drive(train, dt);
    this.balls = this.balls.filter((b) => {
      b.t += dt / b.time;
      if (b.t < 1) return true;
      this.w.dust(b.to[0], b.to[1] + 0.25, b.to[2], 7);
      this.say('thup', b.to[0], b.to[2], 0.7);
      if (b.hit) {
        b.hit.hopAt = t;
        if (R() < 0.3) b.hit.fellAt = t;
        if (R() < 0.6) this.say('giggle', b.to[0], b.to[2], 0.6);
      }
      return false;
    });
    this.prints = this.prints.filter((p) => (p.life -= dt) > 0);
  }

  // ---------- in the streets ----------
  fight(i: number): Act {
    const g = this.w.town.grid[i],
      c = g.c,
      a = R() * TAU,
      d = [Math.sin(a), Math.cos(a)],
      off = [d[1], -d[0]],
      cast = [];
    const kids = [0, 1, 2, 3].map((k) => {
      const s = k < 2 ? -1 : 1,
        w = k % 2 ? 0.2 : -0.2,
        h = [c[0] + d[0] * 0.68 * s + off[0] * w, c[1] + d[1] * 0.68 * s + off[1] * w];
      return this.kid(k + i, h[0], h[1], { ry: a + (s < 0 ? 0 : Math.PI), base: h, side: s, wait: R() * 3 });
    });
    for (const s of [-1, 1]) {
      const x = c[0] + d[0] * 0.44 * s,
        z = c[1] + d[1] * 0.44 * s,
        m = trs(x, 0, z, a + (s < 0 ? 0 : Math.PI), 0, 0, 0.8);
      cast.push({ kind: 'fort', mesh: this.w.stock('fort', fort), move: () => m });
    }
    return {
      cast: [...cast, ...kids],
      tick: (dt, t) =>
        kids.forEach((k) => {
          const w = Math.sin(t * 1.3 + k.ph) * 0.13;
          k.x = k.base[0] + off[0] * w;
          k.z = k.base[1] + off[1] * w;
          k.y = Math.abs(Math.sin(t * 5 + k.ph)) * 0.04;
          if ((k.wait -= dt) > 0 || this.balls.length > 24) return;
          k.wait = 1 + R() * 2.6;
          const foe = some(kids.filter((o) => o.side !== k.side)),
            hit = R() < 0.6,
            miss = hit ? 0 : 0.35;
          k.rx = 0;
          this.balls.push({
            from: [k.x, 0.36, k.z],
            to: [foe.x + (R() - 0.5) * miss, 0, foe.z + (R() - 0.5) * miss],
            t: 0,
            time: 0.55,
            hit: hit && foe,
          });
          k.hopAt = t;
        }),
    };
  }
  doors(i: number, sides: number[]): Act {
    const g = this.w.town.grid[i],
      stops = sides.map((s): Record<'in' | 'out', V2> => {
        const m = sideMid(g.poly, s),
          n = sideIn(g.poly, s);
        return { in: [m[0] - n[0] * 0.25, m[1] - n[1] * 0.25], out: [m[0] + n[0] * 0.2, m[1] + n[1] * 0.2] };
      });
    let at = 0,
      to = 1,
      path: Line = null!,
      s = 0,
      inside = 1;
    const kids = [0, 1, 2].map((k) => this.kid(k * 2 + i + 1, g.c[0], g.c[1], { hide: true }));
    return {
      cast: kids,
      tick: (dt) => {
        if (inside > 0) {
          if ((inside -= dt) > 0) return;
          const a = stops[at],
            b = stops[to],
            w: V2 = [g.c[0] + (R() - 0.5) * 0.5, g.c[1] + (R() - 0.5) * 0.5];
          path = line([a.in, a.out, w, b.out, b.in]);
          s = 0;
          this.say('door', a.out[0], a.out[1], 0.6);
          this.say('giggle', a.out[0], a.out[1], 0.5);
        }
        s += dt * 1.25;
        kids.forEach((k, n) => {
          const q = s - n * 0.42;
          k.hide = q < 0.15 || q > path.L - 0.15;
          if (!k.hide) this.run(k, ...path.at(q), dt);
        });
        if (s > path.L + 0.9) {
          this.say('door', ...stops[to].out, 0.5);
          at = to;
          to = (to + 1 + Math.floor(R() * (stops.length - 1))) % stops.length;
          if (to === at) to = (to + 1) % stops.length;
          inside = 0.8 + R() * 2;
        }
      },
    };
  }
  chase(i: number): Act {
    const c = this.w.town.grid[i].c,
      kids = [0, 1, 2].map((k) => this.kid(k + i * 2, c[0], c[1]));
    let a = R() * TAU,
      way = 1,
      turn = 5;
    return {
      cast: kids,
      tick: (dt, t) => {
        if ((turn -= dt) < 0) {
          turn = 3 + R() * 6;
          way = -way;
          this.say('giggle', c[0], c[1], 0.7);
        }
        a += dt * way * 1.35;
        kids.forEach((k, n) => {
          const q = a - n * 0.62 * way,
            d = 0.93 + Math.sin(t * 1.1 + n) * 0.07;
          this.run(k, c[0] + Math.cos(q) * d, c[1] + Math.sin(q) * d, dt, 7);
        });
      },
    };
  }
  dance(i: number): Act {
    // hand in hand round the Christmas tree
    const c = this.w.town.grid[i].c,
      n = 7,
      ring = [...Array(n)].map((_, k) => this.kid(k + i, 0, 0, { s: k % 2 ? 0.76 : 0.95 }));
    let say = 2;
    return {
      cast: ring,
      tick: (dt, t) => {
        ring.forEach((p, k) => {
          const a = (k / n) * TAU + t * 0.4;
          p.x = c[0] + Math.cos(a) * 1.02;
          p.z = c[1] + Math.sin(a) * 1.02;
          p.ry = Math.atan2(-Math.cos(a), -Math.sin(a));
          p.y = Math.abs(Math.sin(t * 3.6 + (k % 2) * 0.4)) * 0.07;
        });
        if ((say -= dt) < 0) {
          say = 2 + R() * 3;
          this.say(R() < 0.5 ? 'cheer' : 'giggle', c[0], c[1], 0.5);
        }
      },
    };
  }
  carols(i: number, s: number): Act {
    // they sing whatever the town is playing
    const g = this.w.town.grid[i],
      m = sideMid(g.poly, s),
      n = sideIn(g.poly, s),
      o: V2 = [m[0] - n[0] * 0.38, m[1] - n[1] * 0.38],
      ry = Math.atan2(-n[0], -n[1]),
      side = [n[1], -n[0]];
    const book = this.w.stock('book', (b) => {
        b.box(-0.05, 0, 0, 0.1, 0.012, 0.12, TRIM, MAT.bare);
        b.box(0.05, 0, 0, 0.1, 0.012, 0.12, TRIM, MAT.bare);
      }),
      four = [0, 1, 2, 3].map((k) => {
        const w = (k - 1.5) * 0.24,
          d = Math.abs(k - 1.5) * 0.07;
        return this.kid(k * 2 + i, o[0] + side[0] * w - n[0] * d, o[1] + side[1] * w - n[1] * d, { ry, s: 0.92 });
      });
    const lamp = this.w.stock('lantern', (b) => lantern(b));
    return {
      choir: true,
      at: o,
      cast: [
        ...four,
        ...four.map((p) => ({ kind: 'book', mesh: book, move: () => mul(p.move()!, trs(0, 0.24, 0.13, 0, 0.5)) })),
        { kind: 'lamp', mesh: lamp, move: () => trs(o[0] - n[0] * 0.35, 0, o[1] - n[1] * 0.35) },
      ],
      tick: (dt, t) =>
        four.forEach((p, k) => {
          p.rz = Math.sin(t * 1.5 + k * 0.2) * 0.07;
          p.y = Math.max(0, Math.sin(t * 3 + k)) * 0.015;
        }),
    };
  }
  lighter(): Act {
    // out at dusk, from lamp to lamp
    const pole = this.w.stock('lighter', (b) => {
      person(b, rng(77), { coat: '#33405a' });
      b.bar([0.15, 0.1, 0.08], [0.2, 0.95, 0.12], 0.02, '#6b432c', MAT.bare);
      b.gem(0.2, 0.98, 0.12, 0.05, '#ffd48a', MAT.bulb);
    });
    let a: number | null = null,
      to: number | null = null;
    const p = this.soul('kid', pole, 0, 0, { folk: true, ph: 1, hide: true });
    return {
      cast: [p],
      tick: (dt) => {
        const w = this.w;
        p.hide = w.dusk < 0.3 || w.dusk > 0.97;
        if (p.hide) {
          to = null;
          return;
        }
        const g = w.town.grid,
          open = g.map((_, i) => i).filter((i) => w.roads[i]);
        if (!open.length) {
          p.hide = true;
          return;
        }
        if (to === null || !w.roads[to]) {
          const lit = open.filter((i) => g[i].near.some((j) => w.town.cells[j]?.kind === 'lamp'));
          to = some(lit.length ? lit : open);
          [p.x, p.z] = g[to].c;
        }
        const [tx, tz] = g[to].c,
          d = Math.hypot(tx - p.x, tz - p.z);
        if (d < 0.08) {
          const lamp = g[to].near.find((j) => w.town.cells[j]?.kind === 'lamp');
          if (lamp !== undefined && lamp !== a) {
            a = lamp;
            const c = g[lamp].c;
            w.burst(c[0], 1.9, c[1], 14, [4, 2.4, 0.9], 0.8);
            this.say('chime', c[0], c[1], 0.5);
          }
          const next = g[to].near.filter((j) => j >= 0 && w.roads[j]);
          if (next.length) to = some(next);
          return;
        }
        const v = Math.min(d, dt * 0.62);
        this.run(p, p.x + ((tx - p.x) / d) * v, p.z + ((tz - p.z) / d) * v, dt, 4);
      },
    };
  }

  // ---------- in the trees ----------
  fox(group: Group): Act {
    const { grid } = this.w.town,
      c = [0, 1].map((k) => group.reduce((s, i) => s + grid[i].c[k], 0) / group.length),
      far = Math.max(...group.map((i) => Math.hypot(grid[i].c[0] - c[0], grid[i].c[1] - c[1]))) + 1.05;
    const f = this.soul('fox', this.w.stock('fox', fox), c[0] + far, c[1], { ph: R() * 9, s: 1.05 });
    let a = R() * TAU,
      rest = 0,
      step = 0,
      dash = 0;
    f.fright = () => {
      dash = 2.2;
      rest = 0;
    };
    return {
      cast: [f],
      tick: (dt, t) => {
        if (rest > 0) {
          rest -= dt;
          f.y = this.y(f.x, f.z);
          f.rz = 0;
          f.rx = -0.05 + Math.sin(t * 2) * 0.05;
          return;
        }
        dash -= dt;
        const v = dash > 0 ? 2.4 : 0.75;
        a += (dt * v) / far;
        const d = Math.min(far + Math.sin(a * 3) * 0.12, 9.6),
          x = c[0] + Math.cos(a) * d,
          z = c[1] + Math.sin(a) * d;
        f.rx = 0;
        this.run(f, x, z, dt, 8);
        if ((step -= dt * v) < 0) {
          step = 0.16;
          this.odd = !this.odd;
          const s = this.odd ? 0.05 : -0.05;
          if (this.prints.length < 160)
            this.prints.push({ x: x + Math.cos(a) * s, y: this.y(x, z) + 0.03, z: z + Math.sin(a) * s, life: 9 });
        }
        if (dash < 0 && R() < dt * 0.12) {
          rest = 1.5 + R() * 3;
          if (R() < 0.4) this.say('yip', x, z, 0.6);
        }
      },
    };
  }
  owl(group: Group): Act {
    const { grid } = this.w.town,
      c = [0, 1].map((k) => group.reduce((s, i) => s + grid[i].c[k], 0) / group.length),
      body = this.soul('owl', this.w.stock('owl', owl), ...(c as V2), { hide: true, s: 1.4 });
    let hoot = 3;
    const wings = [-1, 1].map((s) => ({
      kind: 'wing',
      mesh: this.w.stock('wing' + s, (b) => wing(b, s)),
      move: (t: number) =>
        body.hide
          ? null
          : mul(
              body.move()!,
              trs(s * 0.07, 0.03, 0, 0, 0, s * Math.sin(t * 7) * 0.5 * (Math.sin(t * 0.8) > -0.2 ? 1 : 0.15)),
            ),
    }));
    return {
      cast: [body, ...wings],
      tick: (dt, t) => {
        body.hide = this.w.dusk < 0.5;
        const a = t * 0.35 + group[0],
          d = 1.8 + Math.sin(t * 0.21) * 0.8;
        body.x = c[0] + Math.cos(a) * d;
        body.z = c[1] + Math.sin(a) * d;
        body.y = this.y(...(c as V2)) + 4.2 + Math.sin(t * 0.5) * 0.5;
        body.ry = Math.atan2(-Math.sin(a), Math.cos(a));
        body.rz = -0.25;
        if (!body.hide && (hoot -= dt) < 0) {
          hoot = 6 + R() * 9;
          this.say('hoot', body.x, body.z, 0.9);
        }
      },
    };
  }
  squirrel(i: number): Act {
    const c = this.w.town.grid[i].c,
      base = this.w.town.land.h[i],
      top = this.w.plots[i].perch[1],
      h = this.w.town.cells[i]!.kind === 'treehouse' ? 1.4 : Math.max(0.4, top - 0.5),
      q = this.soul('squirrel', this.w.stock('squirrel', squirrel), ...c, { s: 1.25 });
    let a = R() * TAU,
      y = 0,
      go = 0.5,
      rest = R() * 3;
    q.fright = () => {
      rest = 0;
      go = 1.6;
    };
    return {
      cast: [q],
      tick: (dt) => {
        if (rest > 0) {
          rest -= dt;
          return;
        }
        y += go * dt;
        a += dt * 2.4 * Math.sign(go);
        const top = h * 0.62;
        if (y > top || y < 0) {
          y = clamp(y, 0, top);
          go = -Math.sign(go) * (0.5 + R() * 0.5);
          rest = R() * 4;
          if (R() < 0.4) this.say('chitter', ...c, 0.5);
        }
        if (R() < dt * 0.5) rest = R() * 1.6;
        const d = (h > 1.5 && h < 5) || h > 5 ? 0.3 * h * (1 - y / h) ** 0.9 * 0.86 + 0.08 : 0.28;
        q.x = c[0] + Math.cos(a) * d;
        q.z = c[1] + Math.sin(a) * d;
        q.y = base + y + 0.12;
        q.ry = Math.atan2(-Math.sin(a), Math.cos(a));
        q.rx = go > 0 ? -0.6 : 0.6;
      },
    };
  }
  rabbit(): Act {
    const b = this.soul('rabbit', this.w.stock('rabbit', rabbit), 0, 0, { hide: true, s: 1.1 });
    let from: V2 = null!,
      to: V2,
      u = 1,
      rest = 0,
      cell = -1,
      dash = 0;
    b.fright = () => {
      dash = 2;
      rest = 0;
    };
    return {
      cast: [b],
      tick: (dt) => {
        const { town } = this.w,
          ok = (i: number) => i >= 0 && town.land.kind[i] === 'flat' && !town.cells[i];
        if (!ok(cell)) {
          const f = town.grid.map((_, i) => i).filter(ok);
          if (!f.length) {
            b.hide = true;
            return;
          }
          cell = some(f);
          [b.x, b.z] = town.grid[cell].c;
          b.hide = false;
        }
        dash -= dt;
        if (rest > 0) {
          rest -= dt;
          b.y = 0;
          return;
        }
        if (u >= 1) {
          if (R() < 0.3 && dash < 0) {
            rest = 0.6 + R() * 3;
          }
          if (R() < 0.25) {
            const n = town.grid[cell].near.filter(ok);
            if (n.length) cell = some(n);
          }
          const c = town.grid[cell].c,
            w = [c[0] + (R() - 0.5) * 1.3, c[1] + (R() - 0.5) * 1.3],
            l = Math.hypot(w[0] - b.x, w[1] - b.z) || 1,
            k = Math.min(1, 0.36 / l);
          from = [b.x, b.z];
          to = [b.x + (w[0] - b.x) * k, b.z + (w[1] - b.z) * k];
          b.ry = toward(from, to);
          u = 0;
        }
        u = Math.min(1, u + dt * (dash > 0 ? 6 : 3));
        b.x = from[0] + (to[0] - from[0]) * u;
        b.z = from[1] + (to[1] - from[1]) * u;
        b.y = Math.sin(u * Math.PI) * 0.13;
        b.rx = Math.cos(u * Math.PI) * -0.3;
      },
    };
  }
  robin(): Act {
    // always inspecting the newest thing in town
    const b = this.soul('robin', this.w.stock('robin', robin), 0, 0, { hide: true, s: 1.5 });
    let cell = -1,
      from: number[] = null!,
      u = 1,
      sing = 2;
    return {
      cast: [b],
      tick: (dt, t) => {
        const { town, plots } = this.w,
          now = (town.taps.findLast(([c]) => !plots[c].hot) ?? town.taps.at(-1))?.[0];
        if (now === undefined) {
          b.hide = true;
          return;
        }
        const p = plots[now],
          goal = [p.c[0] + p.perch[0], p.y + p.perch[1] + (p.perch[3] ?? 0) * this.w.settled, p.c[1] + p.perch[2]];
        if (now !== cell) {
          from = b.hide ? [goal[0] + 4, 7, goal[2] + 3] : [b.x, b.y, b.z];
          cell = now;
          u = 0;
          b.hide = false;
        }
        if (b.hopAt === t) u = 0;
        u = Math.min(1, u + dt * 0.7);
        const e = u * u * (3 - 2 * u);
        [b.x, b.y, b.z] = [0, 1, 2].map((k) => from[k] + (goal[k] - from[k]) * e);
        b.y += Math.sin(e * Math.PI) * 1.2;
        if (u < 1) {
          b.ry = Math.atan2(goal[0] - from[0], goal[2] - from[2]);
          b.rz = Math.sin(t * 40) * 0.25;
        } else {
          b.rz = 0;
          b.ry += Math.sin(t * 0.9) > 0.97 ? dt * 6 : 0;
          b.rx = Math.max(0, Math.sin(t * 3)) * 0.25;
          if ((sing -= dt) < 0) {
            sing = 3 + R() * 6;
            this.say('chirp', b.x, b.z, 0.7);
          }
        }
      },
    };
  }

  // ---------- on the mountain ----------
  slope(i: number, want: number) {
    // from a plot on the mountain down to level ground
    const { town } = this.w,
      c = town.grid[i].c,
      p = town.land.valley(i, want),
      d = Math.hypot(p[0] - c[0], p[1] - c[1]),
      n = [(p[1] - c[1]) / d, -(p[0] - c[0]) / d];
    return {
      c,
      p,
      d,
      h: town.land.h[i],
      ry: toward(c, p),
      at: (u: number, sway = 0.4): V2 => {
        const s = Math.sin(u * Math.PI * 3) * sway * Math.sin(Math.min(1, u) * Math.PI);
        return [c[0] + (p[0] - c[0]) * u + n[0] * s, c[1] + (p[1] - c[1]) * u + n[1] * s];
      },
    };
  }
  ride(a: Soul, L: Slope, u: number, sway: number, dt = 0.02) {
    const [x, z] = L.at(u, sway),
      [x2, z2] = L.at(u + 0.03, sway),
      y = this.y(x, z),
      y2 = this.y(x2, z2),
      l = Math.hypot(x2 - x, z2 - z) || 1;
    a.x = x;
    a.z = z;
    a.y += (y - a.y) * (a.hide ? 1 : 0.35);
    a.ry = Math.atan2(x2 - x, z2 - z);
    a.rx += (clamp(Math.atan2(y - y2, l), -0.3, 0.8) - a.rx) * 0.2;
  }
  skiers(i: number, want: number, n: number): Required<Pick<Act, 'cast' | 'tick' | 'gone'>> {
    const { town } = this.w,
      path = line(piste(town, i, want)),
      L = {
        c: path.pts[0],
        at: (u: number, sway?: number): V2 => {
          const s = clamp(u) * path.L,
            p = path.at(s),
            d = path.dir(clamp(s, 0.1, path.L - 0.1)),
            o = Math.sin(u * Math.PI * 5) * sway! * Math.sin(clamp(u) * Math.PI);
          return [p[0] + d[1] * o, p[1] - d[0] * o];
        },
      };
    const mesh = this.w.make((b) => {
      for (let k = 0; k < 7; k++) {
        const u = 0.12 + k * 0.125,
          s = u * path.L,
          p = path.at(s),
          d = path.dir(clamp(s, 0.1, path.L - 0.1)),
          o = k % 2 ? 0.42 : -0.42,
          x = p[0] + d[1] * o,
          z = p[1] - d[0] * o,
          y = this.y(x, z),
          col = k % 2 ? '#c23a2e' : '#2f6fb0';
        b.bar([x, y - 0.1, z], [x, y + 0.4, z], 0.025, TRIM, MAT.bare);
        b.quad(
          [x, y + 0.4, z],
          [x, y + 0.24, z],
          [x - d[1] * o * 0.45, y + 0.26, z + d[0] * o * 0.45],
          [x - d[1] * o * 0.45, y + 0.38, z + d[0] * o * 0.45],
          col,
          MAT.bare,
        );
      }
    }); // the gates
    const who = [...Array(n)].map((_, k) =>
      this.soul(
        'kid',
        this.w.stock('ski' + (k % 5), (b) => skier(b, rng(k * 13 + 2))),
        ...L.c,
        { folk: true, s: 0.85, u: (k / n) * 1.4, v: 0.09 + R() * 0.03, hide: true },
      ),
    );
    return {
      gone: () => this.w.gfx.free(mesh),
      cast: [{ kind: 'gates', mesh, move: () => trs(0, 0, 0) }, ...who],
      tick: (dt) =>
        who.forEach((a, k) => {
          const was = a.u;
          a.u += dt * a.v;
          if (a.u > 1.4) {
            a.u = 0;
            a.v = 0.08 + R() * 0.05;
            a.hide = true;
          }
          if (a.u < 1) {
            this.ride(a, L, a.u, 0.3 + k * 0.05);
            a.hide = false;
            a.rz = Math.cos(a.u * Math.PI * 5) * 0.28;
            if (R() < dt * 5) this.w.dust(a.x, a.y, a.z, 1);
            if (was < 0.3 && a.u >= 0.3) this.say(R() < 0.4 ? 'whee' : 'swish', a.x, a.z, 0.7);
          } else a.hide = a.u > 1.15;
        }),
    };
  }
  lift(i: number, want: number, n: number, big: boolean): Act {
    const L = this.slope(i, want),
      top = [L.c[0] + Math.sin(L.ry) * 0.2 * SIZE, L.h + (LIFT - 0.08) * SIZE, L.c[1] + Math.cos(L.ry) * 0.2 * SIZE],
      foot = [L.p[0], 1.45, L.p[1]],
      side = [Math.cos(L.ry), -Math.sin(L.ry)];
    const at = (f: number, s: number) =>
      [0, 1, 2].map(
        (k) => top[k] + (foot[k] - top[k]) * f + (k === 1 ? -Math.sin(f * Math.PI) * 0.22 : side[k / 2] * s * 0.24),
      ) as V3;
    const mesh = this.w.make((b) => {
      for (const s of [-1, 1])
        for (let k = 0; k < 14; k++) b.bar(at(k / 14, s), at((k + 1) / 14, s), 0.022, DARK, MAT.metal);
      b.at(
        L.p[0],
        0,
        L.p[1],
        () => {
          b.cyl(0, -0.05, 0, 0.13, 0.1, 0.12, 8, '#9a9690');
          b.cyl(0, 0, 0, 0.055, 0.045, 1.45, 8, '#46505c', MAT.metal);
          b.bar([-0.34, 1.45, 0], [0.34, 1.45, 0], 0.07, '#46505c', MAT.metal);
          b.cyl(0, 1.36, 0, 0.24, 0.24, 0.045, 16, '#e9b44c', MAT.metal);
          b.gem(0, 1.58, 0, 0.055, '#ff4b38', MAT.bulb);
        },
        { ry: L.ry },
      );
    });
    const seats = [...Array(n)].map((_, k) => ({
      kind: 'seat',
      mesh: this.w.stock((big ? 'gondola' : 'chair') + (k % 3), (b) => (big ? gondola : chair)(b, rng(k * 7 + 3))),
      move: (t: number) => {
        const u = (((t * (big ? 0.035 : 0.045) + k / n) % 1) + 1) % 1,
          down = u < 0.5,
          f = down ? u * 2 : 2 - u * 2,
          p = at(f, down ? 1 : -1);
        return trs(p[0], p[1], p[2], L.ry + (down ? 0 : Math.PI), 0, Math.sin(t * 1.3 + k) * 0.05, big ? 0.85 : 0.8);
      },
    }));
    const runs = this.skiers(i, big ? RUNS.cablecar : RUNS.skilift, big ? 4 : 3);
    let hum = 0;
    return {
      cast: [{ kind: 'cable', mesh, move: () => trs(0, 0, 0) }, ...seats, ...runs.cast],
      gone: () => {
        this.w.gfx.free(mesh);
        runs.gone();
      },
      tick: (dt, t) => {
        runs.tick(dt, t);
        if ((hum -= dt) < 0) {
          hum = 1.4;
          this.say('creak', ...L.c, 0.22);
        }
      },
    };
  }
  sleds(i: number): Act {
    const L = this.slope(i, 3.4),
      mesh = this.w.make((b) => {
        // a chute with banks of ice
        const n = 26,
          pt = (k: number, o: number): V3 => {
            const u = 0.14 + (k / n) * 0.86,
              [x, z] = L.at(u, 0.5),
              [x2, z2] = L.at(u + 0.02, 0.5),
              l = Math.hypot(x2 - x, z2 - z),
              y = Math.max(this.y(x, z), this.y(...L.at(u - 0.03, 0.5)) * 0.6) + 0.05;
            return [x + ((z2 - z) / l) * o, y + Math.abs(o) ** 2 * 2.2, z - ((x2 - x) / l) * o];
          },
          O = [-0.32, -0.2, 0, 0.2, 0.32];
        for (let k = 0; k < n; k++)
          for (let j = 0; j < 4; j++)
            b.quad(
              pt(k, O[j]),
              pt(k, O[j + 1]),
              pt(k + 1, O[j + 1]),
              pt(k + 1, O[j]),
              j % 3 ? '#a9d8f2' : '#eef8ff',
              MAT.ice,
              0.25,
            );
        b.at(
          ...([0, 1, 2].map((k) => pt(n, 0)[k]) as V3),
          () => {
            for (const s of [-1, 1]) {
              b.bar([s * 0.38, 0, 0], [s * 0.38, 0.8, 0], 0.045, '#6b432c', MAT.bare);
            }
            for (let k = 0; k < 8; k++)
              b.box(-0.33 + k * 0.095, 0.62, 0, 0.095, 0.16, 0.03, k % 2 ? TRIM : '#c23a2e', MAT.bare);
          },
          { ry: L.ry },
        );
      });
    const who = [0, 1, 2].map((k) =>
      this.soul(
        'kid',
        this.w.stock('sled' + k, (b) => sledger(b, rng(k * 5 + 1))),
        ...L.c,
        { folk: true, s: 0.85, u: -k * 0.5, hide: true },
      ),
    );
    return {
      cast: [{ kind: 'chute', mesh, move: () => trs(0, 0, 0) }, ...who],
      gone: () => this.w.gfx.free(mesh),
      tick: (dt) =>
        who.forEach((a) => {
          const was = a.u;
          a.u += dt * (0.16 + 0.22 * clamp(a.u));
          if (a.u > 1.5) {
            a.u = -R() * 0.4;
            a.hide = true;
          }
          if (a.u > 0.14 && a.u < 1.12) {
            this.ride(a, L, a.u, 0.5);
            a.y += 0.02;
            a.hide = false;
            if (was < 0.2 && a.u >= 0.2) this.say('whee', a.x, a.z, 0.8);
          } else a.hide = true;
        }),
    };
  }
  jumpers(i: number): Act {
    const L = this.slope(i, 3.4),
      who = [0, 1].map((k) =>
        this.soul(
          'kid',
          this.w.stock('ski' + k, (b) => skier(b, rng(k * 13 + 2))),
          ...L.c,
          { folk: true, s: 0.85, u: -k * 0.8, hide: true },
        ),
      ),
      dir = [Math.sin(L.ry), Math.cos(L.ry)];
    const ramp = (f: number) => {
        const q = f * (JUMP.length - 1),
          k = Math.min(JUMP.length - 2, Math.floor(q)),
          e = q - k;
        return [0, 1].map((j) => (JUMP[k][j] + (JUMP[k + 1][j] - JUMP[k][j]) * e) * SIZE);
      },
      lip = ramp(1);
    return {
      cast: who,
      tick: (dt) =>
        who.forEach((a) => {
          const was = a.u;
          a.u += dt * (a.u < 0.4 ? 0.22 : 0.42);
          if (a.u > 1.5) a.u = -0.2 - R();
          a.hide = a.u < 0 || a.u > 1.2;
          if (a.hide) return;
          a.ry = L.ry;
          let z, y;
          if (a.u < 0.4) {
            [z, y] = ramp((a.u / 0.4) ** 1.6);
            y += L.h;
            a.rx = 0.5;
          } else {
            const f = Math.min(1, (a.u - 0.4) / 0.5);
            z = lip[0] + (L.d - lip[0]) * f;
            y = (L.h + lip[1]) * (1 - f) + 4 * 0.85 * f * (1 - f);
            a.rx = f < 1 ? 0.35 : 0;
          }
          a.x = L.c[0] + dir[0] * z;
          a.z = L.c[1] + dir[1] * z;
          a.y = y;
          if (was < 0.4 && a.u >= 0.4) this.say('whee', a.x, a.z, 0.9);
          if (was < 0.9 && a.u >= 0.9) {
            this.w.dust(a.x, 0.1, a.z, 12);
            this.say('cheer', a.x, a.z, 0.8);
          }
        }),
    };
  }

  // ---------- on the river ----------
  floats(a: number, b: number): Act {
    const { river } = this.w.town.land as Riverside,
      span = Math.max(0.5, b - a),
      n = Math.max(2, Math.round(span / 0.62)),
      mesh = this.w.stock('lantern', (q) => lantern(q));
    return {
      lights: (t, add) => {
        for (let k = 0; k < n; k += 2) {
          const p = river.at(a + ((t * 0.2 + (k * span) / n) % span));
          add(p[0], p[1], 1.1, 0.5);
        }
      },
      cast: [...Array(n)].map((_, k) => ({
        kind: 'lantern',
        mesh,
        move: (t) => {
          const u = (t * 0.2 + (k * span) / n) % span,
            p = river.at(a + u),
            d = river.dir(a + u),
            o = Math.sin(k * 2.4 + t * 0.3) * 0.22;
          return trs(
            p[0] + d[1] * o,
            WATERLINE + 0.01,
            p[1] - d[0] * o,
            t * 0.3 + k,
            0,
            Math.sin(t * 1.7 + k) * 0.06,
            1.15 * clamp(u * 3) * clamp((span - u) * 3),
          );
        },
      })),
    };
  }
  floes(a: number, b: number): Act {
    const { river } = this.w.town.land as Riverside,
      span = b - a,
      n = Math.max(1, Math.round(span / 1.9));
    return {
      cast: [...Array(n)].map((_, k) => ({
        kind: 'floe',
        mesh: this.w.stock('floe' + (k % 3), (q) =>
          q.cyl(0, 0, 0, 0.11 + (k % 3) * 0.045, 0.1 + (k % 3) * 0.04, 0.045, 6 + (k % 3), '#dff1ff', MAT.ice, 0.1),
        ),
        move: (t) => {
          const u = (t * 0.34 + (k * span) / n) % span,
            p = river.at(a + u),
            d = river.dir(a + u),
            o = Math.sin(k * 3.1 + u * 0.7) * 0.3;
          return trs(
            p[0] + d[1] * o,
            WATERLINE + 0.005 + Math.sin(t * 1.9 + k) * 0.008,
            p[1] - d[0] * o,
            t * 0.25 + k * 2,
            0,
            0,
            clamp(u * 3) * clamp((span - u) * 3),
          );
        },
      })),
    };
  }
  fishes(a: number, b: number): Act {
    // one or two, down the longest open stretch with the current; quicker for a fright, and now and then right out of the water
    const w = this.w,
      { river } = w.town.land as Riverside,
      open = (s: number) =>
        !river.cells.some((i) => {
          const [from, to] = river.span.get(i)!;
          return w.town.cells[i] && s > from - 0.35 && s < to + 0.35;
        }); // nothing overhead to bump into
    const plop = (p: Swimmer, n: number, loud: number) => {
      for (let i = 0; i < n; i++) {
        const q = R() * TAU,
          v = 0.15 + R() * 0.45;
        w.sparks.push({
          x: p.x,
          y: WATERLINE + 0.04,
          z: p.z,
          vx: Math.cos(q) * v,
          vy: 0.9 + R() * 0.9,
          vz: Math.sin(q) * v,
          g: -5,
          life: 0.6,
          max: 0.6,
          size: 0.04 + R() * 0.04,
          col: [0.75, 0.9, 1],
          a: 0.7,
          drag: 0.4,
        });
      }
      this.say('splash', p.x, p.z, loud);
    };
    const first = Math.floor(R() * FISH.length),
      all = [...Array(b - a > 4 ? 2 : 1)].map((_, k, { length: n }) => {
        const c = (k + first) % FISH.length,
          p = this.soul(
            'fish',
            w.stock('fish' + c, (q) => fish(q, FISH[c])),
            0,
            0,
            {
              at: a + ((b - a) * (k + 0.5)) / n,
              v: 0.36 + R() * 0.1,
              side: (k ? 1 : -1) * (0.08 + R() * 0.2),
              ph: R() * 9,
              dash: 0,
              up: 9,
              ry: null,
              rest: 4 + R() * 16,
              beat: 0,
              size: 1.1 + R() * 0.3,
            },
          ) as unknown as Swimmer;
        p.leap = () => {
          if (p.up < 1 || !open(p.at)) return;
          p.up = 0;
          plop(p, 7, 0.3);
        };
        p.fright = () => {
          p.hopAt = -9;
          p.dash = 1;
          if (R() < 0.6) p.leap();
        };
        p.tail = c;
        return p;
      });
    const tails = all.map((p) => ({
      kind: 'fin',
      mesh: w.stock('fishtail' + p.tail, (q) => fishTail(q, FISH[p.tail])),
      move: () => (p.hide ? null : mul(p.move()!, trs(0, 0, -0.21, Math.sin(p.beat) * 0.55))),
    }));
    return {
      cast: [...all, ...tails],
      tick: (dt, t) => {
        for (const p of all) {
          p.dash = Math.max(0, p.dash - dt * 0.6);
          p.beat += dt * (6 + p.dash * 22);
          if ((p.rest -= dt) < 0) {
            p.rest = 12 + R() * 22;
            p.leap();
          }
          p.at += (p.v + p.dash * 1.3 + (p.up < 1 ? 0.5 : 0)) * dt;
          if (p.at > b) {
            p.at = a;
            p.up = 9;
            p.ry = null;
          }
          p.s = p.size * clamp((p.at - a) * 3) * clamp((b - p.at) * 3);
          p.hide = p.s < 0.03; // gone under the glass, or the ice, and in again at the top
          const c = river.at(p.at),
            d = river.dir(p.at),
            o = p.side + Math.sin(t * 0.45 + p.ph) * 0.1,
            h = Math.atan2(d[0], d[1]) + Math.sin(p.beat - 1) * 0.13;
          p.x = c[0] + d[1] * o;
          p.z = c[1] - d[0] * o;
          p.ry ??= h;
          p.ry += Math.atan2(Math.sin(h - p.ry), Math.cos(h - p.ry)) * Math.min(1, dt * 4);
          p.y = WATERLINE - 0.012 + Math.sin(t * 0.7 + p.ph) * 0.028;
          p.rx = 0;
          if (p.up < 1) {
            p.up += dt / 0.8;
            if (p.up >= 1) plop(p, 10, 0.4);
            else {
              p.y = WATERLINE + Math.sin(p.up * Math.PI) * 0.46;
              p.rx = -Math.cos(p.up * Math.PI) * 0.95;
            }
          }
        }
      },
    };
  }
  swans(a: number, b: number): Act {
    const { river } = this.w.town.land as Riverside,
      s = this.soul(
        'swan',
        this.w.stock('swan', (q) => swan(q, rng(8))),
        0,
        0,
        { s: 1.05 },
      );
    let at = (a + b) / 2,
      way = 1,
      honk = 5;
    return {
      cast: [s],
      tick: (dt, t) => {
        if (b - a < 0.4) {
          at = (a + b) / 2;
        } else {
          at += dt * 0.3 * way;
          if (at > b) way = -1;
          if (at < a) way = 1;
          at = clamp(at, a - 0.1, b + 0.1);
        }
        const p = river.at(at),
          d = river.dir(at),
          w = Math.atan2(d[0] * way, d[1] * way);
        s.x = p[0];
        s.z = p[1];
        s.y = WATERLINE + Math.sin(t * 1.4) * 0.015;
        s.ry += Math.atan2(Math.sin(w - s.ry), Math.cos(w - s.ry)) * Math.min(1, dt * 2);
        if ((honk -= dt) < 0) {
          honk = 8 + R() * 9;
          this.say('honk', s.x, s.z, 0.4);
        }
      },
    };
  }
  skaters(a: number, b: number, n: number): Act {
    const { river } = this.w.town.land as Riverside,
      who = [...Array(n)].map((_, k) =>
        this.kid(k + 3, 0, 0, { s: 0.9, at: a + ((b - a) * (k + 0.5)) / n, way: k % 2 ? 1 : -1, v: 0.5 + R() * 0.35 }),
      );
    let scrape = 1;
    return {
      cast: who,
      tick: (dt, t) => {
        who.forEach((p, k) => {
          p.at += p.way * p.v * dt;
          if (p.at > b) p.way = -1;
          if (p.at < a) p.way = 1;
          const c = river.at(clamp(p.at, a, b)),
            d = river.dir(clamp(p.at, a, b)),
            o = p.way * 0.2 + Math.sin(t * 2.2 + k) * 0.08,
            w =
              Math.atan2(d[0] * p.way, d[1] * p.way) +
              Math.cos(t * 2.2 + k) * 0.35 +
              (k === 1 && Math.sin(t * 0.4) > 0.6 ? t * 7 : 0);
          p.x = c[0] + d[1] * o;
          p.z = c[1] - d[0] * o;
          p.y = WATERLINE + 0.06;
          p.ry += Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)) * Math.min(1, dt * 5);
          p.rz = Math.cos(t * 2.2 + k) * 0.13;
          p.rx = 0.12;
        });
        if ((scrape -= dt) < 0) {
          scrape = 0.5 + R();
          const p = some(who);
          this.say(R() < 0.15 ? 'giggle' : 'skate', p.x, p.z, 0.7);
        }
      },
    };
  }

  // ---------- on the rails ----------
  railway(town: Town, lines: Route[]) {
    const old = this.trains;
    this.trains = lines.map((route) => {
      const was = old.find((t) => t.route.cells.some((c) => route.cells.includes(c))),
        n = clamp(Math.floor(Math.min(route.room - 0.7, route.L * 0.5 + 1) / 1.02), 0, 5),
        key = `${route.cells}|${route.loop}|${route.L.toFixed(2)}|${route.express}|${route.stops}|${JSON.stringify(route.span.map((v) => v.high))}`;
      if (was?.key === key) return was;
      const t = {
        key,
        route,
        n,
        len: n * 1.02 + 0.6,
        s: route.loop ? 0 : -0.5,
        v: 0,
        wait: 0,
        chuff: 0,
        fresh: !was,
      } as Train;
      if (was) {
        const p = was.route.at(clamp(was.s, 0, was.route.L));
        let best: [number, number | null] = [2, null];
        for (let s = 0; s < route.L; s += 0.2) {
          const q = route.at(s),
            d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (d < best[0]) best = [d, s];
        }
        if (best[1] !== null) t.s = best[1];
      }
      t.cast = [...Array(n + 1)].map((_, i) => ({
        kind: 'train',
        i,
        train: t,
        mesh:
          i === 0
            ? this.w.stock(route.express ? 'gold' : 'engine', (b) => {
                wagon(b, rng(9), 0);
                if (route.express) {
                  b.at(
                    0,
                    0.44,
                    0.02,
                    () =>
                      b.lathe(
                        [
                          [0.205, -0.12],
                          [0.205, 0.3],
                        ],
                        14,
                        '#ffcf5a',
                        MAT.metal,
                      ),
                    { rx: Math.PI / 2 },
                  );
                  b.star(0, 0.46, 0.66, 0.13, '#ffd35c', MAT.bulb);
                }
              })
            : i % 3 === 2
              ? this.w.stock('open' + (i % 2), (b) => carriage(b, rng(i + 40)))
              : this.w.stock('car' + (i % 3 ? (i > 3 ? 3 : 1) : 2), (b) =>
                  wagon(b, rng(i + 9), i % 3 ? (i > 3 ? 3 : 1) : 2),
                ),
        move: () => this.car(t, i),
      }));
      return t;
    });
  }
  car(t: Train, i: number) {
    // the engine always leads; out of sight beyond the glass and inside the mountain
    const { route: r } = t,
      s = t.s - i * 1.02,
      k = r.loop ? 1 : clamp((s - 0.35) * 3) * clamp((r.L - 0.35 - s) * 3);
    if (k < 0.02) return null;
    const p = r.at(r.loop ? s : clamp(s, 0, r.L)),
      d = r.dir(r.loop ? s : clamp(s, 0.32, r.L - 0.32));
    const q = r.loop ? s : clamp(s, 0, r.L),
      a = r.y(q - 0.3),
      z = r.y(q + 0.3),
      up = Math.max(...[-0.4, -0.2, 0, 0.2, 0.4].map((o) => r.y(q + o) - (o * (z - a)) / 0.6));
    return trs(p[0], 0.06 + up, p[1], Math.atan2(d[0], d[1]), -Math.atan2(z - a, 0.6), 0, 0.9 * k);
  }
  drive(t: Train, dt: number) {
    const { route: r } = t,
      m = this.car(t, 0);
    if (t.fresh) {
      t.fresh = false;
      const p = r.at(r.loop ? 0 : 1);
      this.say('whistle', p[0], p[1], 1.2);
    }
    if (m) this.w.plume(m, dt, t.v, (t.beat = (t.beat ?? 0) + dt * t.v));
    if (t.wait > 0) {
      t.wait -= dt;
      if (t.wait <= 0) {
        if (m) this.w.jets(m);
        this.say('whistle', ...r.at(clamp(t.s, 0, r.L)), t.stopped ? 0.6 : 0.9);
        t.stopped = false;
      }
      return;
    }
    t.v += ((r.express ? 2 : 1.25) * (t.scare! > 0 ? 1.8 : 1) - t.v) * (1 - Math.exp(-dt * 1.4));
    t.scare = (t.scare ?? 0) - dt;
    const was = t.s;
    t.s += t.v * dt;
    for (const s of r.stops) {
      const a = r.loop ? (((was - s) % r.L) + r.L) % r.L : 0,
        b = r.loop ? (((t.s - s) % r.L) + r.L) % r.L : 0;
      if (r.loop ? a > r.L * 0.5 && b < r.L * 0.5 : was < s && t.s >= s) {
        t.wait = 3.4;
        t.v = 0;
        t.stopped = true;
        if (m) this.w.jets(m);
        this.say('hiss', ...r.at(s), 0.9);
        this.called = { cell: r.span.find((v) => s - 1 >= v.from && s - 1 <= v.to)?.cell, at: this.w.time };
        this.say('bell', ...r.at(s), 0.35);
      }
    }
    if (!r.loop && t.s > r.L + t.len) {
      t.s = -0.5;
      t.v = 0;
      t.wait = 2.5;
    } // round the outside of the world, and in again where it first came from
    if ((t.chuff -= dt * t.v) < 0) {
      t.chuff = 0.42;
      if (m) this.say('chuff', m[9], m[11], 0.8);
    }
  }
  passengers(i: number): Act {
    // they wait, they board, others take their place
    const { y, ry, spots } = this.w.plots[i].halt!,
      on = spots[1][0],
      who = spots.map(([base, door], k) =>
        this.kid(k + i + 2, ...base, { s: 0.92, y, base, door, ry, state: 0, f: 0 }),
      );
    let seen = 0;
    return {
      cast: who,
      tick: (dt, t) => {
        const c = this.called;
        if (c && c.cell === i && c.at > seen) {
          seen = c.at;
          who.forEach((a) => {
            if (R() < 0.75) {
              a.state = 1;
              a.f = -R() * 0.8;
            }
          });
          this.say('chatter', ...on, 0.8);
        }
        who.forEach((a) => {
          if (!a.state) {
            a.rz = Math.sin(t * 1.2 + a.ph) * 0.03;
            return;
          }
          a.f += dt * (a.state === 1 ? 0.7 : 0.4);
          const f = clamp(a.f),
            g = a.state === 1 ? f : 1 - f;
          a.hide = a.state === 1 ? f >= 1 : a.f < 0;
          a.x = a.base[0] + (a.door[0] - a.base[0]) * g;
          a.z = a.base[1] + (a.door[1] - a.base[1]) * g;
          a.y = y + Math.abs(Math.sin(a.f * 20)) * 0.04;
          if (a.f >= 1) {
            if (a.state === 1) {
              a.state = 2;
              a.f = -2 - R() * 7;
            } else {
              a.state = 0;
            }
          }
        });
      },
    };
  }

  // The trains, and whoever is waiting for one.
  arrivals(town: Town, lines: Route[], add: (key: string, make: () => Act) => void) {
    this.railway(town, lines);
    lines.forEach((l) =>
      l.span.forEach((v) => {
        if (town.cells[v.cell]?.kind === 'station')
          add(`wait${v.cell}:${JSON.stringify(this.w.plots[v.cell].halt)}`, () => this.passengers(v.cell));
      }),
    );
  }

  // ---------- being touched ----------
  startle(x: number, z: number, reach: number, skip?: Actor) {
    // everyone near enough to notice
    const t = this.w.time;
    let n = 0;
    for (const a of this.w.everyone()) {
      const p = a.last;
      if (!p || a === skip) continue;
      const d = Math.hypot(p[0] - x, p[2] - z);
      if (d < reach && (a.folk || ANSWER[a.kind])) {
        if (a.kind === 'train') continue;
        a.hopAt = t + d * 0.12;
        a.fright?.();
        n++;
      }
    }
    return n;
  }
  touch(a: Actor) {
    const t = this.w.time,
      p = a.last ?? [0, 0, 0];
    a.hopAt = t;
    a.fright?.();
    if (a.kind === 'train') {
      const T = a.train;
      for (const c of T?.cast ?? []) c.hopAt = t + c.i! * 0.09;
      if (T) {
        T.wait = Math.min(T.wait, 0.1);
        T.scare = 3;
      }
      this.w.steam(p[0], p[1] + 0.8, p[2]);
    }
    this.say(ANSWER[a.kind] ?? some(['giggle', 'hello', 'laugh']), p[0], p[2], 2);
    if (a.does || a.kind === 'train' || a.kind === 'sleigh') this.w.speak?.(a, a.does ?? a.kind, true);
    this.startle(p[0], p[2], 1.1, a);
  }
  tumble(power: number, hush?: boolean) {
    // the globe was shaken, and nobody was holding on
    const t = this.w.time;
    if (t - this.fell < 1.2) return;
    this.fell = t;
    let n = 0;
    for (const a of this.w.everyone()) {
      if (a.folk || ['deer', 'penguin', 'fox', 'rabbit', 'dog'].includes(a.kind)) {
        a.fellAt = t + R() * 0.35;
        if (!hush && a.folk && a.last && R() < 0.12) this.w.speak?.(a, 'shake');
        if (!hush && n++ < 3 && a.last) this.say(some(['giggle', 'laugh']), a.last[0], a.last[2], Math.min(1, power));
      }
      a.fright?.();
      if (a.kind === 'train') a.hopAt = t + (a.i ?? 0) * 0.07;
    }
  }
}
