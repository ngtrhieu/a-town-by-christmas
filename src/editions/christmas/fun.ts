// More to do about town: a playground, a dog that brings the ball back, and presents on their way
// from door to door. Each is an activity for life.ts: a cast, and a `tick` that moves it.
import { present, person } from './models.ts';
import { rng } from '../../shared/grid.ts';
import { line, sideMid, sideIn } from '../../shared/land.ts';
import { MAT, trs, mul } from '../../shared/mesh.ts';
import { RED, GREEN, TRIM, WOOD, DARK, GOLD } from '../../shared/models.ts';
import type { Grounds } from '../../shared/edition.ts';
import type { V2, Grid } from '../../shared/grid.ts';
import type { Line } from '../../shared/land.ts';
import type { Actor, Life, Act, Soul } from '../../shared/life.ts';
import type { Builder, Mat4x3, V3 } from '../../shared/mesh.ts';
import type { Town } from '../../shared/town.ts';

const TAU = Math.PI * 2,
  R = Math.random,
  some = <T>(list: T[]) => list[Math.floor(R() * list.length)],
  clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Where there is room for them, going by nothing but the town, so that the plots can be cleared to suit:
// playgrounds up against the houses, out of the way of whoever is walking by, and two empty plots side by side to throw across.
export function grounds(town: Town, was: Grounds | null = null, lanes: V2[] = []): Grounds {
  // `was`: where they are now, and stay as long as they can; `lanes`: where people come skiing by
  const {
      grid,
      cells,
      land,
      look: { looks, homes },
    } = town,
    all = grid.map((_, i) => i),
    near = (i: number) => grid[i].near.filter((j) => j >= 0),
    lived = new Set(homes),
    open = new Set(all.filter((i) => looks[i] === 'edge' || looks[i] === 'street')),
    taken = new Set<number>();
  const skied = (i: number) => lanes.some((p) => Math.hypot(p[0] - grid[i].c[0], p[1] - grid[i].c[1]) < 1),
    stay = (i: number) => (was?.play.some((p) => p[0] === i) ? 1 : 0),
    run = (i: number) => (was?.fetch.some((p) => p[0] === i) ? 1 : 0),
    flat = (i: number) => !cells[i] && !skied(i) && land.kind[i] === 'flat' && !near(i).some((j) => cells[j]?.rail),
    home = (i: number) => near(i).filter((j) => lived.has(j)).length,
    by = (i: number) => near(i).filter((j) => open.has(j)).length;
  const play: V2[] =
    homes.length < 3
      ? []
      : [...open]
          .filter((i) => looks[i] === 'edge' && home(i) && flat(i))
          .sort((a, b) => stay(b) - stay(a) || by(a) - by(b) || home(a) - home(b) || a - b)
          .slice(0, Math.min(2, Math.ceil(homes.length / 8), Math.floor(open.size / 4)))
          .map((i) => {
            taken.add(i);
            return [i, [0, 1, 2, 3].find((k) => lived.has(grid[i].near[k]))!];
          });
  const free = (i: number) => flat(i) && !taken.has(i) && looks[i] !== 'market',
    fetch: V2[] = [],
    want = homes.length > 1 ? Math.min(3, Math.ceil(homes.length / 5)) : 0;
  for (const i of all
    .filter((i) => free(i) && near(i).some((j) => cells[j]))
    .sort((a, b) => run(b) - run(a) || ((a * 37) % 41) - ((b * 37) % 41) || a - b)) {
    if (fetch.length >= want) break;
    if (!free(i)) continue;
    const old = was?.fetch.find((p) => p[0] === i)?.[1],
      j = old !== undefined && free(old) ? old : near(i).find(free);
    if (j === undefined) continue;
    taken.add(i);
    taken.add(j);
    fetch.push([i, j]);
  }
  return {
    play,
    fetch,
    clear: new Set([...play.map((p) => p[0]), ...fetch.flat().filter((i) => looks[i] === 'empty')]),
  };
}

// ---------- the playground ----------
const PAINT: Paint[] = [
    [RED, '#ffd35c', '#2f7f7b'],
    ['#5f6fb0', '#e2a13f', RED],
    [GREEN, '#dc8a80', '#5f8bb0'],
  ],
  TOP = 0.86,
  ROPE = 0.62,
  SEATS = [-0.52, -0.2],
  SLIDE = 0.45,
  DECK = 0.62;
type Paint = [string, string, string];
function frame(b: Builder, [a, c, d]: Paint) {
  // what stands still
  for (const x of [-0.74, 0.02])
    for (const s of [-1, 1]) b.bar([x, 0, -0.42 + s * 0.24], [x, TOP, -0.42], 0.045, a, MAT.bare);
  b.bar([-0.78, TOP, -0.42], [0.06, TOP, -0.42], 0.05, c, MAT.bare);
  for (const s of [-1, 1]) {
    // the ladder, the deck and the slide
    const x = SLIDE + s * 0.13;
    b.bar([x, 0, -0.62], [x, DECK + 0.26, -0.44], 0.035, d, MAT.bare);
    b.bar([x, 0, -0.18], [x, DECK + 0.26, -0.18], 0.035, d, MAT.bare);
    b.bar([x, DECK + 0.25, -0.45], [x, DECK + 0.25, -0.17], 0.03, d, MAT.bare);
    b.bar([x, DECK + 0.03, -0.18], [x, 0.1, 0.5], 0.05, a, MAT.bare);
    b.bar([x, 0.1, 0.5], [x, 0.08, 0.66], 0.05, a, MAT.bare);
  }
  for (let i = 1; i < 5; i++) {
    const y = i * 0.135;
    b.bar([SLIDE - 0.13, y, -0.62 + y * 0.21], [SLIDE + 0.13, y, -0.62 + y * 0.21], 0.028, TRIM, MAT.bare);
  }
  b.box(SLIDE, DECK - 0.03, -0.32, 0.3, 0.04, 0.3, WOOD, MAT.bare);
  b.quad(
    [SLIDE - 0.13, 0.07, 0.5],
    [SLIDE + 0.13, 0.07, 0.5],
    [SLIDE + 0.13, DECK, -0.18],
    [SLIDE - 0.13, DECK, -0.18],
    c,
    MAT.metal,
  );
  b.quad(
    [SLIDE - 0.13, 0.05, 0.66],
    [SLIDE + 0.13, 0.05, 0.66],
    [SLIDE + 0.13, 0.07, 0.5],
    [SLIDE - 0.13, 0.07, 0.5],
    c,
    MAT.metal,
  );
  b.ball(SLIDE, -0.05, 0.8, 0.2, '#ffffff', MAT.cap, 0, 9, 0.5); // something soft to land in
}
const SPOT = [-0.36, 0.42];
interface Slider extends Actor {
  u: number;
  x: number;
  y: number;
  z: number;
  ry: number;
  rx: number;
  rz: number;
} // `u`: how far round
export function playground(life: Life, i: number, turn: number): Act {
  const { w } = life,
    c = w.town.grid[i].c,
    look = i % 3,
    paint = PAINT[look],
    base = trs(c[0], 0, c[1], turn, 0, 0, 0.98),
    on = (m: Mat4x3) => mul(base, m),
    folk = (k: number, s: number, move: Actor['move']) => {
      const a: Actor = { kind: 'kid', folk: true, small: s, mesh: life.who(k + i * 3), move: (t) => move(t) };
      return a;
    };
  const cast: Actor[] = [
      { kind: 'swingset', mesh: w.stock('playground' + look, (b) => frame(b, paint)), move: () => base },
    ],
    seat = w.stock('swingseat', (b) => {
      for (const s of [-1, 1]) b.bar([s * 0.07, 0, 0], [s * 0.07, -ROPE, 0], 0.014, DARK, MAT.metal);
      b.box(0, -ROPE - 0.02, 0, 0.18, 0.03, 0.11, WOOD, MAT.bare);
    });
  let clock = R() * 9;
  const wind = [1, 1];
  SEATS.forEach((x, k) => {
    // up, and up, and then a rest
    const at = () => on(trs(x, TOP, -0.42, 0, Math.sin(clock * 2.9 + k * 1.9) * 0.72 * wind[k]));
    cast.push({ kind: 'swing', mesh: seat, move: at });
    cast.push(folk(k, 0.62, () => mul(at(), trs(0, -ROPE, 0, 0, -0.1, 0, 0.62))));
  });
  // Up the ladder, down the slide, round to the back again.
  const lap = line([
      [SLIDE, 0.8],
      [0.78, 0.6],
      [0.8, -0.3],
      [0.66, -0.78],
      [SLIDE, -0.66],
    ]),
    sliders = [0, 1, 2].map((k) => {
      const a: Slider = folk(k + 3, 0.62, () => on(trs(a.x, a.y, a.z, a.ry, a.rx, a.rz, 0.62))) as Slider;
      return Object.assign(a, { u: k * 1.55, x: SLIDE, y: 0, z: 0.8, ry: 0, rx: 0, rz: 0 });
    });
  cast.push(...sliders);
  const slide = (a: Slider, dt: number) => {
    const was = a.u,
      wait = sliders.some((o) => o !== a && o.u > a.u && o.u < 2.15 && o.u - a.u < 0.42) && a.u > 0.9 && a.u < 2;
    if (!wait) a.u += dt * (a.u < 1 ? 0.42 : a.u < 2 ? 0.75 : a.u < 2.3 ? 0.5 : a.u < 3.3 ? 1.5 : 0.8);
    a.rx = a.rz = 0;
    const u = a.u;
    if (u < 1) {
      const p = lap.at(u * lap.L),
        d = lap.dir(clamp(u * lap.L, 0.05, lap.L - 0.05));
      a.x = p[0];
      a.z = p[1];
      a.y = Math.abs(Math.sin(clock * 9 + a.x)) * 0.05;
      a.ry = Math.atan2(d[0], d[1]);
      a.rz = Math.sin(clock * 9) * 0.1;
    } else if (u < 2) {
      const f = u - 1;
      a.x = SLIDE;
      a.ry = 0;
      a.y = f * DECK;
      a.z = -0.68 + f * 0.24;
      a.rz = wait ? 0 : Math.sin(f * 25) * 0.09;
    } else if (u < 2.3) {
      const f = (u - 2) / 0.3;
      a.y = DECK;
      a.z = -0.44 + f * 0.24;
      a.ry = 0;
    } // a look down first
    else if (u < 3.3) {
      const f = (u - 2.3) ** 1.5;
      a.y = DECK + 0.02 - f * (DECK - 0.08);
      a.z = -0.2 + f * 0.92;
      a.rx = -0.35;
      if (was < 2.3) {
        const p = a.last;
        if (p) {
          life.say('whee', p[0], p[2], 0.6);
          if (R() < 0.25) w.speak?.(a);
        }
      }
    } else if (u < 4) {
      a.y = Math.abs(Math.sin((u - 3.3) * 9)) * 0.06;
      a.z = 0.75;
      if (was < 3.3 && a.last) w.dust(a.last[0], a.last[1], a.last[2], 6);
    } else a.u = 0;
  };
  // And one thing more: a seesaw, a roundabout, or something to ride.
  if (look === 0) {
    const tip = () => on(trs(SPOT[0], 0.17, SPOT[1], 0.25, 0, Math.sin(clock * 2.1) * 0.24));
    cast.push(
      {
        kind: 'seesaw',
        mesh: w.stock('seesawfoot', (b) => b.cyl(0, 0, 0, 0.1, 0.03, 0.17, 8, paint[2], MAT.bare)),
        move: () => on(trs(SPOT[0], 0, SPOT[1])),
      },
      {
        kind: 'seesaw',
        mesh: w.stock('seesaw', (b) => {
          b.box(0, 0, 0, 0.92, 0.035, 0.12, paint[1], MAT.bare);
          for (const s of [-1, 1]) b.bar([s * 0.28, 0.03, 0], [s * 0.28, 0.15, 0], 0.025, DARK, MAT.metal);
        }),
        move: tip,
      },
    );
    for (const s of [-1, 1])
      cast.push(folk(6 + s, 0.62, () => mul(tip(), trs(s * 0.4, 0.03, 0, (-s * Math.PI) / 2, 0, 0, 0.62))));
  } else if (look === 1) {
    const go = () => on(trs(SPOT[0], 0.05, SPOT[1], clock * 1.5));
    cast.push({
      kind: 'roundabout',
      mesh: w.stock('roundabout', (b) => {
        b.cyl(0, 0, 0, 0.34, 0.34, 0.04, 18, null!, MAT.bare, 0, { stripes: [paint[1], paint[0]] });
        b.cyl(0, 0.04, 0, 0.03, 0.03, 0.26, 8, DARK, MAT.metal);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * TAU;
          b.bar([0, 0.28, 0], [Math.cos(a) * 0.29, 0.28, Math.sin(a) * 0.29], 0.025, GOLD, MAT.metal);
          b.bar(
            [Math.cos(a) * 0.29, 0.28, Math.sin(a) * 0.29],
            [Math.cos(a) * 0.29, 0.04, Math.sin(a) * 0.29],
            0.025,
            GOLD,
            MAT.metal,
          );
        }
      }),
      move: go,
    });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + 1;
      cast.push(
        folk(k + 6, 0.6, () =>
          mul(go(), trs(Math.cos(a) * 0.23, 0.04, Math.sin(a) * 0.23, -a - Math.PI / 2, 0, 0, 0.6)),
        ),
      );
    }
  } else
    [-1, 1].forEach((s) => {
      // ducks on springs
      const rock = () => on(trs(SPOT[0] + s * 0.2, 0.13, SPOT[1] + s * 0.05, 0.5, Math.sin(clock * 4.4 + s) * 0.24));
      cast.push({
        kind: 'springer',
        mesh: w.stock('springer' + s, (b) => {
          const col = paint[s > 0 ? 0 : 1];
          b.cyl(0, -0.13, 0, 0.04, 0.04, 0.15, 7, null!, MAT.metal, 0, { stripes: [DARK, '#9aa0a8'] });
          b.ball(0, 0.07, 0, 0.12, col, MAT.bare, 0, 9, 0.8);
          b.ball(0, 0.2, 0.13, 0.07, col, MAT.bare, 0, 8);
          b.at(0, 0.2, 0.19, () => b.cyl(0, 0, 0, 0.03, 0.01, 0.07, 6, '#f0932b', MAT.bare), { rx: Math.PI / 2 });
          for (const e of [-1, 1]) b.gem(e * 0.045, 0.23, 0.175, 0.012, DARK, MAT.bare);
        }),
        move: rock,
      });
      cast.push(folk(6 + s, 0.58, () => mul(rock(), trs(0, 0.13, -0.03, 0, 0, 0, 0.58))));
    });
  let say = 1;
  return {
    cast,
    tick: (dt, t) => {
      clock += dt;
      wind[0] = 0.55 + 0.45 * Math.sin(t * 0.23 + i);
      wind[1] = 0.55 + 0.45 * Math.sin(t * 0.31 + i * 2);
      sliders.forEach((a) => slide(a, dt));
      if ((say -= dt) < 0) {
        say = 2 + R() * 4;
        life.say(some(['giggle', 'laugh', 'creak']), ...c, 0.45);
      }
    },
  };
}

// ---------- fetch ----------
type Dog = [coat: string, chest: string, ears: number, size: number, scarf: string];
const DOGS: Dog[] = [
  // coat, chest, ears up or down, how big, neckerchief
  ['#d98b3f', '#fff4e2', 1, 0.95, RED],
  ['#e3bd7c', '#f6e3bd', -1, 1.2, '#2f7f7b'],
  ['#59606c', '#f7f3ec', 1, 1.15, '#ffd35c'],
  ['#f4efe6', '#ffffff', -1, 0.9, '#5f6fb0'],
  ['#5a3b28', '#c79a63', -1, 1.05, GREEN],
];
function dog(b: Builder, [coat, chest, ears, , scarf]: Dog) {
  b.ball(0, 0.18, -0.08, 0.082, coat, MAT.bare, 0, 8, 0.95);
  b.ball(0, 0.185, 0.02, 0.084, coat, MAT.bare, 0, 8, 0.95);
  b.ball(0, 0.18, 0.09, 0.076, chest, MAT.bare, 0, 8, 1.05);
  b.ball(0, 0.3, 0.16, 0.07, coat, MAT.bare, 0, 8);
  b.ball(0, 0.28, 0.225, 0.036, chest, MAT.bare, 0, 7);
  b.gem(0, 0.298, 0.26, 0.015, DARK, MAT.bare);
  b.at(
    0,
    0.235,
    0.12,
    () =>
      b.lathe(
        [
          [0.07, 0],
          [0.078, 0.02],
          [0.06, 0.04],
        ],
        9,
        scarf,
        MAT.bare,
      ),
    { rx: 0.5 },
  );
  b.bar([0, 0.22, -0.14], [0, 0.35, -0.21], 0.04, coat, MAT.bare);
  b.gem(0, 0.36, -0.215, 0.026, chest, MAT.bare);
  for (const s of [-1, 1]) {
    if (ears > 0) b.at(s * 0.042, 0.35, 0.15, () => b.cyl(0, 0, 0, 0.026, 0, 0.075, 4, coat, MAT.bare));
    else b.bar([s * 0.058, 0.35, 0.15], [s * 0.088, 0.26, 0.155], 0.034, coat, MAT.bare);
    b.gem(s * 0.03, 0.325, 0.217, 0.011, DARK, MAT.bare);
    for (const z of [0.09, -0.11])
      b.bar([s * 0.045, 0.14, z], [s * 0.045, 0, z], 0.032, z > 0 ? chest : coat, MAT.bare);
  }
}
const TOYS: ((b: Builder) => void)[] = [
  (b) => b.ball(0, 0, 0, 0.045, '#e8432f', MAT.bare, 0, 8),
  (b) => b.bar([-0.11, 0, 0], [0.11, 0.01, 0], 0.028, '#8a5a38', MAT.bare),
  (b) => b.cyl(0, 0, 0, 0.085, 0.07, 0.022, 14, '#ffd35c', MAT.bare),
];
export function fetch(life: Life, i: number, from: V2, to: V2): Act {
  // `to` is where a good throw comes down
  const { w } = life,
    d = [to[0] - from[0], to[1] - from[1]],
    ry = Math.atan2(d[0], d[1]),
    n = i % 4 === 3 ? 2 : 1,
    toy = i % 3,
    home = [from[0] + Math.sin(ry) * 0.3, from[1] + Math.cos(ry) * 0.3];
  const who = life.kid(i + 4, ...from, { ry, s: i % 2 ? 0.95 : 0.78 }),
    dogs = [...Array(n)].map((_, k) => {
      const p = (i + k * 2) % DOGS.length;
      return life.soul(
        'dog',
        w.stock('dog' + p, (b) => dog(b, DOGS[p])),
        home[0] + k * 0.18,
        home[1],
        { ry: ry + Math.PI, s: DOGS[p][3], ph: k * 2, fast: 1.9 - k * 0.25 },
      );
    });
  const thing: Actor = {
    kind: 'toy',
    mesh: w.stock('toy' + toy, TOYS[toy]),
    move: (t) =>
      mouth
        ? mul(mouth.move(t)!, trs(0, 0.265, 0.265))
        : trs(ball[0], ball[1], ball[2], t * (up < 1 ? 14 : 0), up < 1 && toy === 1 ? t * 11 : 0),
  };
  let state = 'ready',
    wait = 1 + R() * 2,
    up = 1,
    mouth: Soul | null = null,
    goal = to,
    ball: V3 = [...from, 0];
  ball = [from[0], 0.42, from[1]];
  const go = (a: Soul, p: V2, dt: number, v: number) => {
      const x = p[0] - a.x,
        z = p[1] - a.z,
        l = Math.hypot(x, z),
        s = Math.min(l, v * dt);
      if (l > 0.001) life.run(a, a.x + (x / l) * s, a.z + (z / l) * s, dt, 9);
      return l - s < 0.03;
    },
    face = (a: Soul, p: V2, dt: number) => {
      const q = Math.atan2(p[0] - a.x, p[1] - a.z);
      a.ry += Math.atan2(Math.sin(q - a.ry), Math.cos(q - a.ry)) * Math.min(1, dt * 8);
    };
  return {
    cast: [who, ...dogs, thing],
    tick: (dt, t) => {
      who.rx = 0;
      if (state === 'ready') {
        // sitting nicely, more or less
        ball = [from[0] + Math.sin(ry + 0.7) * 0.13, 0.36 * who.s + 0.06, from[1] + Math.cos(ry + 0.7) * 0.13];
        dogs.forEach((a) => {
          face(a, from, dt);
          a.y = Math.max(0, Math.sin(t * 7 + a.ph)) * 0.07;
          a.rx = -0.12;
          a.rz = Math.sin(t * 17) * 0.05;
        });
        if ((wait -= dt) < 0) {
          const f = 0.72 + R() * 0.28,
            o = (R() - 0.5) * 0.4;
          goal = [from[0] + d[0] * f + Math.cos(ry) * o, from[1] + d[1] * f - Math.sin(ry) * o];
          state = 'throw';
          up = 0;
          who.hopAt = t;
          life.say('whee', ...from, 0.35);
          if (R() < 0.35) w.speak?.(who);
        }
        return;
      }
      if (up < 1) {
        up = Math.min(1, up + dt * 1.25);
        ball = [
          from[0] + (goal[0] - from[0]) * up,
          0.4 * (1 - up) + 0.05 + Math.sin(up * Math.PI) * 0.75,
          from[1] + (goal[1] - from[1]) * up,
        ];
        if (up === 1) {
          w.dust(goal[0], 0.1, goal[1], 5);
          life.say('thup', ...goal, 0.5);
        }
      }
      if (state === 'throw') {
        if (up > 0.18)
          dogs.forEach((a) => {
            a.rx = 0;
            if (go(a, goal, dt, a.fast) && up === 1 && !mouth) {
              mouth = a;
              state = 'back';
              life.say('woof', a.x, a.z, 0.7);
              if (R() < 0.18) a.fellAt = t;
              else if (R() < 0.3) w.speak?.(a);
            }
          });
        return;
      }
      const all = dogs.map((a, k) =>
        go(a, [home[0] + Math.cos(ry) * k * 0.2, home[1] - Math.sin(ry) * k * 0.2], dt, a.fast * 0.72),
      );
      who.y = Math.abs(Math.sin(t * 6)) * 0.03;
      if (all.every(Boolean)) {
        mouth = null;
        state = 'ready';
        wait = 0.9 + R() * 2.2;
        if (R() < 0.5) life.say(some(['woof', 'giggle']), ...from, 0.6);
      }
    },
  };
}

// ---------- presents ----------
// From one front door to another, along whatever plots are open: the plots on the way, or null.
export interface Door {
  h: number;
  j: number;
  side: number;
} // the house, the plot in front of it, and which side of that plot the house is on
export interface Errand {
  a: Door;
  b: Door;
  cells: number[];
}
export function errand(
  grid: Grid,
  roads: boolean[],
  homes: number[],
  from?: { h: number; j: number } | null,
  way: (i: number, j: number) => boolean = (i, j) => roads[j],
): Errand | null {
  const doors = homes
      .flatMap((h) =>
        grid[h].near.filter((j) => j >= 0 && roads[j]).map((j) => ({ h, j, side: grid[j].near.indexOf(h) })),
      )
      .filter((q) => q.side >= 0),
    a = doors.find((q) => from && q.h === from.h && q.j === from.j) ?? some(doors);
  if (!a) return null;
  const back = new Map([[a.j, -1]]),
    queue = [a.j];
  for (const i of queue)
    for (const j of grid[i].near)
      if (j >= 0 && way(i, j) && !back.has(j)) {
        back.set(j, i);
        queue.push(j);
      }
  const b = some(doors.filter((q) => q.h !== a.h && back.has(q.j)));
  if (!b) return null;
  const cells: number[] = [];
  for (let i = b.j; i !== -1; i = back.get(i)!) cells.unshift(i);
  return { a, b, cells };
}
const heap = (b: Builder, seed: number, all: number[][]) => {
  const r = rng(seed);
  for (const [x, y, z, s] of all) b.at(0, y, 0, () => present(b, r, x, z, s));
};
export function porter(life: Life, k: number): Act {
  const { w } = life,
    kind = k % 4,
    crew = [...Array(kind === 3 ? 2 : 1)].map((_, n) =>
      life.soul(
        'kid',
        w.stock(`porter${k}:${n}`, (b) => person(b, rng(k * 17 + n * 5 + 60), { arms: 0.9 })),
        0,
        0,
        { folk: true, ph: k + n, s: 0.92, hide: true },
      ),
    ),
    [lead] = crew;
  const held = (name: string, all: number[][], at: Actor['move']): Actor => ({
      kind: 'parcel',
      mesh: w.stock(name, (b) => heap(b, k + 3, all)),
      move: (t) => (lead.hide ? null : at(t)),
    }),
    lean = (t: number, n: number) => Math.sin(t * 4.3 + n * 0.9) * 0.028 * n;
  let path: Line | null = null,
    way: Errand | null = null,
    s = 0,
    rest = R() * 5;
  const spot = (q: number) => path!.at(clamp(q, 0, path!.L)),
    out = (q: number) => q < 0.12 || q > path!.L - 0.12;
  const load =
    kind === 0
      ? [held('parcel' + k, [[0, 0, 0, 0.24]], (t) => mul(lead.move(t)!, trs(0, 0.13, 0.2)))]
      : kind === 1
        ? [0, 1, 2].map((n) =>
            held(`tower${n}`, [[0, 0, 0, [0.24, 0.2, 0.15][n]]], (t) =>
              mul(lead.move(t)!, trs(lean(t, n + 1), 0.12 + [0, 0.2, 0.36][n], 0.2, n, 0, lean(t, n + 1) * -2)),
            ),
          ) // can they see where they are going?
        : kind === 2
          ? [
              {
                kind: 'parcel',
                mesh: w.stock('giftsled', (b) => {
                  for (const e of [-0.11, 0.11]) {
                    b.bar([e, 0.03, -0.26], [e, 0.03, 0.22], 0.03, GOLD, MAT.metal);
                    b.bar([e, 0.03, 0.22], [e, 0.17, 0.32], 0.03, GOLD, MAT.metal);
                    b.bar([e, 0.17, 0.32], [e * 0.4, 0.24, 0.6], 0.012, DARK, MAT.bare);
                  }
                  b.box(0, 0.08, -0.02, 0.28, 0.03, 0.5, WOOD, MAT.bare);
                  heap(b, 8, [
                    [-0.05, 0.11, -0.14, 0.18],
                    [0.06, 0.11, 0.08, 0.2],
                    [0, 0.25, -0.1, 0.15],
                    [0.03, 0.27, 0.06, 0.12],
                  ]);
                }),
                move: () => {
                  const q = s - 0.58;
                  if (!path || out(q)) return null;
                  const p = spot(q),
                    d = path.dir(clamp(q, 0.1, path.L - 0.1));
                  return trs(p[0], life.y(...p), p[1], Math.atan2(d[0], d[1]));
                },
              },
            ]
          : [
              held('bigbox', [[0, 0, 0, 0.42]], (t) => {
                const [a, b] = crew;
                return b.hide
                  ? null
                  : trs(
                      (a.x + b.x) / 2,
                      0.13 + Math.abs(Math.sin(t * 7)) * 0.02,
                      (a.z + b.z) / 2,
                      Math.atan2(a.x - b.x, a.z - b.z),
                      0,
                      Math.sin(t * 7) * 0.03,
                    );
              }),
            ];
  const set = () => {
    const { grid } = w.town;
    way = errand(grid, w.roads, life.homes, way && { h: way.b.h, j: way.b.j }, (i, j) => w.way(i, j));
    if (!way) {
      rest = 3;
      return;
    }
    const door = (q: Door): V2[] => {
        const m = sideMid(grid[q.j].poly, q.side),
          n = sideIn(grid[q.j].poly, q.side);
        return [
          [m[0] - n[0] * 0.25, m[1] - n[1] * 0.25],
          [m[0] + n[0] * 0.2, m[1] + n[1] * 0.2],
        ];
      },
      [a0, a1] = door(way.a),
      [b0, b1] = door(way.b);
    path = line([
      a0,
      a1,
      ...way.cells.map((i): V2 => [grid[i].c[0] + (R() - 0.5) * 0.5, grid[i].c[1] + (R() - 0.5) * 0.5]),
      b1,
      b0,
    ]);
    s = 0;
    life.say('door', ...a1, 0.5);
  };
  return {
    cast: [...crew, ...load],
    tick: (dt) => {
      if (path && !way!.cells.every((i) => w.roads[i])) {
        path = way = null;
        rest = 0.5;
        crew.forEach((a) => {
          a.hide = true;
        });
      } // somebody has built on the way there
      if (!path) {
        if ((rest -= dt) < 0) set();
        return;
      }
      s += dt * (kind === 3 ? 0.5 : 0.62);
      crew.forEach((a, n) => {
        const q = s - n * 0.62;
        a.hide = out(q);
        if (!a.hide) {
          life.run(a, ...spot(q), dt, 4);
          if (n) {
            const o = Math.atan2(crew[0].x - a.x, crew[0].z - a.z);
            if (!crew[0].hide) a.ry = o;
          }
        }
      });
      if (s > path.L + 0.7) {
        const p = spot(path.L);
        life.say('doorbell', ...p, 0.5);
        life.say('cheer', ...p, 0.4);
        path = null;
        rest = 1.5 + R() * 4;
      }
    },
  };
}
