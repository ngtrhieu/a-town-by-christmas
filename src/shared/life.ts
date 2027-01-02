// Everybody who lives here, whatever the edition: how they stand, walk, ride the train and answer a tap. Who they are, and what they get up to, each edition says
// in its `populate`. Whatever happens is also reported to `world.hear`, which turns it into sound.
import { sideMid, sideIn, line } from './land.ts';
import { trs } from './mesh.ts';
import { HOMES } from './town.ts';
import type { V2 } from './grid.ts';
import type { Line } from './land.ts';
import type { Mat4x3 } from './mesh.ts';
import type { Route } from './rail.ts';
import type { Mesh } from './render.ts';
import type { Town } from './town.ts';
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
interface Print {
  x: number;
  y: number;
  z: number;
  life: number;
}

const TAU = Math.PI * 2,
  R = Math.random;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const some = <T>(list: T[]) => list[Math.floor(R() * list.length)];

// What happens when you touch things: how they move, what you hear, what flies off.
export const REACT: Record<string, [how: string, sound: string, fx: string]> = { empty: ['none', 'thup', 'snow'] };
export const ANSWER: Record<string, string> = {};
export const INDOORS: Record<string, string[]> = {}; // where to knock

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
    const { grid, cells } = town,
      want = new Map<string, Act>();
    const add = (key: string, make: () => Act) => {
      if (want.has(key)) return;
      const act = this.acts.get(key) ?? { key, ...make() };
      for (const a of act.cast)
        if (a.folk || a.kind === 'dog') a.does ??= a.kind === 'dog' ? 'dog' : key.match(/^[a-z]+/)![0];
      want.set(key, act);
    };
    town.holiday.populate(this, town, add, roads);
    this.arrivals(town, town.look.lines, add);
    for (const [key, act] of this.acts) if (!want.has(key)) act.gone?.();
    this.acts = want;
    this.homes = grid.flatMap((_, i) => (HOMES.has(cells[i]?.kind!) ? [i] : []));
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
        mesh: this.w.stock(...this.w.town.holiday.scene.car!(i, route.express)),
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
