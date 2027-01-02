// Who lives in A Village by Midnight, and what they do at which hour. A prototype: see the pull request it came with.
// The hours are in village.ts. Here each of the things that go on gets its people, its moves and its sounds.
import { MAT, trs, mul } from '../../shared/mesh.ts';
import { rng } from '../../shared/grid.ts';
import { line, sideMid } from '../../shared/land.ts';
import { arrivals, doings, fieldsOf, hourOf, stroll, walks, FIELDS, STOPS, VHOMES } from './village.ts';
import {
  buffalo,
  stork,
  bird,
  chicken,
  duck,
  dog,
  kite,
  lionHead,
  lionBack,
  table,
  envelope,
  traveller,
} from './villagemodels.ts';
import './villagescenes.ts';
import './villagevaried.ts';
import './villagemore.ts';
import './villagebeside.ts';
import type { Goer } from './villagemodels.ts';
import type { Act, Life, Soul } from '../../shared/life.ts';
import type { Town } from '../../shared/town.ts';
import type { V2 } from '../../shared/grid.ts';

const TAU = Math.PI * 2,
  SIZE = 1.17,
  R = Math.random;
const some = <T>(list: T[]) => list[Math.floor(R() * list.length)];

// What happens when you touch things, and who is behind the door.
export const VREACT: Record<string, [how: string, sound: string, fx: string]> = {
  vempty: ['none', 'rustle', 'snow'],
  vedge: ['none', 'rustle', 'snow'],
  vstreet: ['none', 'laugh', 'snow'],
  vhouse: ['hop', 'door', 'smoke'],
  vred: ['hop', 'door', 'stars'],
  vgarden: ['hop', 'cluck', 'snow'],
  vdinh: ['hop', 'drum', 'stars'],
  vbanyan: ['lean', 'drum', 'stars'],
  vmarket: ['hop', 'chatter', 'stars'],
  vbamboo: ['lean', 'rustle', 'snow'],
  vteahouse: ['hop', 'glass', 'smoke'],
  vpeach: ['lean', 'rustle', 'snow'],
  vflowers: ['lean', 'rustle', 'snow'],
  vkumquat: ['lean', 'rustle', 'stars'],
  vbuds: ['lean', 'jingle', 'stars'],
  vbuffalo: ['none', 'moo', 'splash'],
  vneu: ['lean', 'jingle', 'stars'],
  vswing: ['wave', 'whee', 'stars'],
  vpaddy: ['none', 'splash', 'splash'],
  vpond: ['none', 'splash', 'splash'],
  vwell: ['none', 'splash', 'splash'],
  vducks: ['none', 'quack', 'splash'],
  vlotus: ['lean', 'splash', 'splash'],
  vpuppets: ['none', 'drum', 'splash'],
  vwish: ['none', 'chime', 'stars'],
  vlantern: ['wave', 'chime', 'spark'],
  vdrums: ['hop', 'drum', 'stars'],
  vgoat: ['hop', 'goat', 'stars'],
  vpagoda: ['hop', 'gong', 'stars'],
  vbanhchung: ['none', 'crackle', 'spark'],
  vroad: ['none', 'thup', 'snow'],
  vavenue: ['lean', 'rustle', 'snow'],
  vcauseway: ['none', 'splash', 'splash'],
  vlightroad: ['wave', 'chime', 'stars'],
  vgate: ['hop', 'drum', 'stars'],
  vstation: ['hop', 'glass', 'smoke'],
  vcrag: ['none', 'rustle', 'snow'],
  vhillhouse: ['hop', 'door', 'smoke'],
  vhillwood: ['lean', 'rustle', 'snow'],
  vterrace: ['none', 'splash', 'splash'],
  vgolden: ['lean', 'rustle', 'stars'],
  vsteps: ['wave', 'chime', 'stars'],
  vhilltemple: ['hop', 'gong', 'stars'],
  vtea: ['lean', 'rustle', 'snow'],
  vstream: ['none', 'splash', 'splash'],
  vstilts: ['hop', 'door', 'splash'],
  vbamboobridge: ['wave', 'creak', 'splash'],
  vtiledbridge: ['wave', 'creak', 'splash'],
  vnets: ['wave', 'creak', 'splash'],
  vriverlanterns: ['shiver', 'chime', 'stars'],
  vdragonboat: ['wave', 'drum', 'splash'],
  vfloating: ['wave', 'chatter', 'splash'],
  vstage: ['hop', 'drum', 'stars'],
  vwrestle: ['none', 'drum', 'snow'],
  vchess: ['none', 'drum', 'stars'],
  vscholar: ['hop', 'swish', 'stars'],
  vprints: ['hop', 'door', 'stars'],
  vsilk: ['wave', 'swish', 'stars'],
  vflowermarket: ['lean', 'chatter', 'stars'],
  vnightmarket: ['hop', 'chatter', 'smoke'],
  vricepaper: ['none', 'crackle', 'smoke'],
  vbaichoi: ['hop', 'laugh', 'stars'],
  vincense: ['shiver', 'rustle', 'stars'],
  vplough: ['none', 'moo', 'splash'],
  vkiln: ['hop', 'crackle', 'smoke'],
  vonepillar: ['hop', 'gong', 'splash'],
  vstorks: ['lean', 'swish', 'splash'],
  vtower: ['hop', 'gong', 'stars'],
  vbell: ['hop', 'gong', 'stars'],
  vlion: ['none', 'drum', 'stars'],
  vdragon: ['none', 'drum', 'stars'],
  vpho: ['hop', 'glass', 'smoke'],
  vbus: ['hop', 'laugh', 'smoke'],
  vcloud: ['hop', 'door', 'smoke'],
  vrong: ['hop', 'drum', 'smoke'],
  vnemcon: ['lean', 'laugh', 'stars'],
  vwaterwheel: ['wave', 'creak', 'splash'],
  vmonkeybridge: ['wave', 'creak', 'splash'],
  vbaskets: ['wave', 'creak', 'splash'],
  vcarp: ['none', 'splash', 'splash'],
  vrace: ['wave', 'drum', 'splash'],
  vwedding: ['hop', 'laugh', 'stars'],
  vcatchgoat: ['none', 'goat', 'stars'],
  vturtle: ['hop', 'splash', 'splash'],
  vflowerbikes: ['lean', 'jingle', 'stars'],
  vplum: ['lean', 'rustle', 'stars'],
  vbuckwheat: ['lean', 'rustle', 'snow'],
  vhillmarket: ['hop', 'chatter', 'stars'],
  vgongs: ['none', 'gong', 'spark'],
  vstillyard: ['hop', 'glass', 'smoke'],
  vskylanterns: ['none', 'chime', 'stars'],
  vferry: ['wave', 'creak', 'splash'],
  vduckboat: ['none', 'quack', 'splash'],
  vlampfishing: ['wave', 'creak', 'splash'],
  vlanternbridge: ['wave', 'chime', 'stars'],
  vflowerboat: ['wave', 'chatter', 'splash'],
  vquanho: ['wave', 'laugh', 'splash'],
  vcourt: ['hop', 'door', 'smoke'],
  vstars: ['wave', 'chime', 'stars'],
  vscarecrow: ['wave', 'rustle', 'splash'],
  vharvest: ['lean', 'rustle', 'stars'],
  vhammock: ['lean', 'whee', 'snow'],
  vbasketry: ['lean', 'rustle', 'snow'],
  vkeoquan: ['hop', 'chime', 'stars'],
  vcarplantern: ['wave', 'chime', 'stars'],
  vmai: ['lean', 'rustle', 'stars'],
  vpots: ['wave', 'laugh', 'stars'],
  vfishing: ['wave', 'creak', 'splash'],
  vhyacinth: ['lean', 'splash', 'splash'],
  vlotusboat: ['lean', 'splash', 'splash'],
  vgourds: ['lean', 'rustle', 'snow'],
  vbees: ['lean', 'rustle', 'stars'],
  vbirdcages: ['wave', 'laugh', 'stars'],
  vwares: ['hop', 'chatter', 'stars'],
  vwrapping: ['none', 'laugh', 'spark'],
  vweaving: ['wave', 'swish', 'stars'],
  vban: ['lean', 'rustle', 'snow'],
  vpickers: ['lean', 'laugh', 'snow'],
  vfishfarm: ['wave', 'creak', 'splash'],
};
export const VINDOORS: Record<string, string[]> = {
  home: [
    'house',
    'townhall',
    'hotel',
    'lodge',
    'keeper',
    'treehouse',
    'igloo',
    'hut',
    'houseboat',
    'watermill',
    'vhouse',
    'vcourt',
    'vred',
    'vgarden',
    'vhillhouse',
    'vstilts',
    'vteahouse',
    'vcloud',
    'vrong',
    'vwedding',
  ],
  market: [
    'market',
    'stalls',
    'treelot',
    'arcade',
    'vmarket',
    'vfloating',
    'vflowermarket',
    'vnightmarket',
    'vpho',
    'vhillmarket',
    'vflowerboat',
    'vflowerbikes',
  ],
  fire: ['bonfire', 'tents', 'cookout', 'vbanhchung', 'vgongs'],
  swing: ['vswing', 'vpots'],
  show: ['vpuppets'],
  temple: ['vpagoda', 'vhilltemple', 'vtower', 'vbell', 'vonepillar'],
  games: ['vstage', 'vwrestle', 'vchess', 'vbaichoi', 'vnemcon', 'vcatchgoat'],
  craft: [
    'vprints',
    'vscholar',
    'vsilk',
    'vricepaper',
    'vincense',
    'vkiln',
    'vstars',
    'vbasketry',
    'vweaving',
    'vwrapping',
    'vstillyard',
  ],
};
export const VANSWER: Record<string, string> = {
  buffalo: 'moo',
  chicken: 'cluck',
  duck: 'quack',
  stork: 'swish',
  lion: 'drum',
  goatherd: 'hello',
  oxcart: 'moo',
  bicycle: 'jingle',
  goer: 'hello',
  dog: 'woof',
  lantern: 'chime',
};

export function villageLife(life: Life, town: Town, add: (key: string, make: () => Act) => void) {
  const { grid, cells } = town,
    { looks } = town.look,
    w = life.w,
    hour = hourOf(town),
    kind = (i: number) => cells[i]?.kind ?? '',
    all = grid.map((_, i) => i),
    near = (i: number) => grid[i].near.filter((j) => j >= 0),
    open = all.filter((i) => looks[i] === 'vedge' || looks[i] === 'vstreet'),
    is = (...kinds: string[]) => all.filter((i) => kinds.includes(kind(i))),
    at = (i: number, x = 0, z = 0): V2 => [grid[i].c[0] + x * SIZE, grid[i].c[1] + z * SIZE],
    front = (i: number) => ({ ry: w.plots[i].facing });
  const taken = new Set<number>(),
    free = () => open.find((i) => !taken.has(i));

  // ---------- lanterns in the bamboo ----------
  // They hang all round the edge before anything is built, so that somebody who starts at 00:00 can see where. By day they are out.
  add(`edge${town.seed}`, () => {
    const { river, fall } = town.land,
      mouths = river ? [river.at(river.L), ...(fall ? [] : [river.at(0)])] : [],
      spots = [...Array(11)].flatMap((_, k) => {
        const a = (k / 11) * TAU + 0.3,
          r = 8.5 / town.scale,
          [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        return mouths.some((m) => Math.hypot(x - m[0], z - m[1]) < 1.3)
          ? []
          : [{ x, z, y: town.land.at(x, z) + 1.25 + (k % 3) * 0.16, k }];
      }),
      lamp = w.stock('edgelamp', (b) => {
        b.bar([0, 0, 0], [0, 0.24, 0], 0.01, '#6b432c', MAT.bare);
        b.cyl(0, -0.02, 0, 0.06, 0.06, 0.04, 8, '#d9a441', MAT.metal);
        b.ball(0, -0.13, 0, 0.15, '#ff5a34', MAT.bulb, 0, 10, 0.84);
        b.cyl(0, -0.36, 0, 0.012, 0.03, 0.12, 6, '#d9a441', MAT.bare);
      });
    return {
      cast: spots.map(({ x, y, z, k }) => ({
        kind: 'lantern',
        mesh: lamp,
        move: (t) => trs(x, y, z, k, Math.sin(t * 1.3 + k * 2) * 0.13, Math.sin(t * 1.7 + k) * 0.16), // in the wind
      })),
      lights: (_, glow) => spots.forEach(({ x, z }) => glow(x * 0.95, z * 0.95, 1.5, 0.75)),
    };
  });
  // ---------- animals ----------
  if (hour > 5 && hour < 19)
    is('vhouse', 'vcourt', 'vred')
      .slice(0, 7)
      .forEach((i) =>
        add(`hens${i}:${w.plots[i].facing.toFixed(2)}`, () => {
          // out in front, each in a patch of its own, so that none of them ever walks through the house
          const spots = [-0.48, 0, 0.5].map((x, k) =>
              at(i, ...turn(w.plots[i].facing, x, (kind(i) === 'vcourt' ? 1 : 0.86) + (k % 2) * 0.1)),
            ),
            hens = spots.map((c, k) =>
              life.soul(
                'chicken',
                w.stock('hen' + ((i + k) % 5), (b) => chicken(b, rng(((i + k) % 5) * 7 + 2))),
                ...c,
                {
                  a: k * 2 + i,
                  rest: k,
                  r: 0.17,
                },
              ),
            );
          return { cast: hens, tick: (dt, t) => hens.forEach((h, k) => wander(life, h, spots[k], dt, t, 0.35)) };
        }),
      );
  if (is('vhouse', 'vcourt', 'vred').length > 1 && open.length)
    add('dogs', () => {
      const i = some(open),
        d = life.soul('dog', w.stock('vdog', dog), ...at(i), { a: 0, rest: 1, r: 0.6, s: 1.05 });
      return { cast: [d], tick: (dt, t) => wander(life, d, at(i), dt, t, 0.9) };
    });
  is('vpond', 'vducks', 'vlotus')
    .slice(0, 5)
    .forEach((i) =>
      add(`ducks${i}`, () => {
        const n = kind(i) === 'vducks' ? 6 : 3,
          cast = [...Array(n)].map((_, k) =>
            life.soul(
              'duck',
              w.stock('duck' + (k % 3 ? 1 : 0), (b) => duck(b, k % 3 > 0)),
              ...at(i),
              { ph: k },
            ),
          );
        let wait = 3;
        return {
          cast,
          tick: (dt, t) => {
            cast.forEach((d, k) => {
              const a = t * 0.35 - k * 0.42,
                r = 0.42 + Math.sin(t * 0.2 + k) * 0.08;
              [d.x, d.z] = at(i, Math.cos(a) * r, Math.sin(a) * r);
              d.y = 0.05 + Math.sin(t * 2 + k) * 0.008;
              d.ry = -a;
            });
            if ((wait -= dt) < 0) {
              wait = 5 + R() * 9;
              life.say('quack', ...at(i), 0.6);
            }
          },
        };
      }),
    );
  is('vbuffalo').forEach((i) =>
    add(`herd${i}`, () => {
      const b = life.soul('buffalo', w.stock('buffalo', buffalo), ...at(i), { s: 1.05 }),
        boy = life.kid(i, 0, 0, { s: 0.8 });
      return {
        cast: [b, boy],
        tick: (_, t) => {
          b.ry = i + Math.sin(t * 0.14) * 0.9;
          b.y = 0.1;
          b.rx = Math.max(0, Math.sin(t * 0.3)) * 0.14;
          boy.x = b.x - Math.sin(b.ry) * 0.1;
          boy.z = b.z - Math.cos(b.ry) * 0.1;
          boy.y = 0.66 + Math.sin(t * 1.3) * 0.01;
          boy.ry = b.ry;
        },
      };
    }),
  );
  // ---------- the fields ----------
  const fields = fieldsOf(town);
  if (hour > 5 && hour < 19)
    is('vpaddy')
      .slice(0, 6)
      .forEach((i, n) =>
        add(`farm${i}`, () => {
          const f = life.kid(i + 3, ...at(i, -0.4, 0), { s: 0.95 }),
            s = life.soul('stork', w.stock('stork', stork), ...at(i, 0.5, 0.3), { a: 0, rest: 2, r: 0.5, s: 1.05 });
          return {
            cast: n % 2 ? [f] : [f, s],
            tick: (dt, t) => {
              const k = (t * 0.05 + i * 0.3) % 1,
                u = Math.abs(k * 2 - 1);
              [f.x, f.z] = at(i, -0.55 + u * 1.1, Math.round(((t * 0.05 + i) % 4) - 1.5) * 0.3);
              f.y = 0.02;
              f.ry = k > 0.5 ? 1.57 : -1.57;
              f.rx = 0.5 + Math.sin(t * 2.4 + i) * 0.28; // bent over the seedlings
              wander(life, s, at(i), dt, t, 0.12);
            },
          };
        }),
      );
  if (fields.length > 1 && hour > 5 && hour < 19)
    add('flock', () => {
      // storks, across the whole village and back
      const body = w.stock('storkbody', (b) => {
          b.ball(0, 0, 0, 0.06, '#ffffff', MAT.bare, 0, 7, 0.7);
          b.bar([0, 0.01, 0.05], [0, 0.03, 0.2], 0.022, '#ffffff', MAT.bare);
          b.bar([0, 0.03, 0.2], [0, 0.02, 0.28], 0.012, '#e9a22e', MAT.bare);
          b.bar([0, 0, -0.05], [0, -0.02, -0.25], 0.01, '#4a4340', MAT.bare);
        }),
        place = (t: number, k: number) => {
          const a = t * 0.16 - Math.abs(k - 2) * 0.07,
            r = (4.6 + (k - 2) * 0.34) * w.tuck * 1.25;
          return trs(Math.cos(a) * r, (4.3 + Math.sin(t * 0.3) * 0.5) * w.tuck * 1.2, Math.sin(a) * r, -a, 0, 0.1, 1.5);
        };
      return {
        cast: [0, 1, 2, 3, 4].flatMap((k) => [
          { kind: 'stork', mesh: body, move: (t: number) => place(t, k) },
          ...[-1, 1].map((s) => ({
            kind: 'wing',
            mesh: w.stock('storkwing' + s, (b) => bird(b, s)),
            move: (t: number) => mul(place(t, k), trs(0, 0.02, 0, 0, 0, s * (0.25 + Math.sin(t * 5 + k) * 0.45))),
          })),
        ]),
      };
    });
  // Enough rice, and there is time to fly a kite. After dark there is only one up, with a lantern on its string.
  const day = hour > 6 && hour < 19;
  if (fields.length > 1)
    for (let k = 0; k < (day ? Math.min(5, Math.floor(fields.length / 2)) : 1); k++) {
      const i = free();
      if (i === undefined) break;
      taken.add(i);
      add(`kite${i}${day ? '' : ':lit'}`, () => {
        const c = at(i),
          kid = life.kid(k + i, ...c, { s: 0.78 }),
          up = (t: number): [number, number, number] => [
            c[0] * 0.75 + 0.9 + Math.sin(t * 0.5 + k) * 0.7,
            3.1 + k * 0.35 + Math.sin(t * 0.8 + k * 2) * 0.3,
            c[1] * 0.75 - 0.6 + Math.cos(t * 0.4 + k) * 0.5,
          ],
          line = w.stock('string', (b) => b.bar([0, 0, 0], [0, 0, 1], 0.007, '#f6ecd4', MAT.bare));
        return {
          cast: [
            kid,
            {
              kind: 'kite',
              mesh: w.stock('kite' + (k % 4), (b) => kite(b, k)),
              move: (t) => trs(...up(t), 0.4 + Math.sin(t * 0.7 + k) * 0.5, -0.35, Math.sin(t * 1.6 + k) * 0.22, 1.35),
            },
            {
              kind: 'string',
              mesh: line,
              move: (t) => {
                const p = up(t),
                  d = [p[0] - kid.x, p[1] - 0.3, p[2] - kid.z],
                  l = Math.hypot(...d);
                return trs(kid.x, 0.3, kid.z, Math.atan2(d[0], d[2]), -Math.asin(d[1] / l), 0, [1, 1, l]);
              },
            },
            ...(day
              ? []
              : [
                  {
                    kind: 'lantern',
                    mesh: w.stock('kitelamp', (b) => b.ball(0, 0, 0, 0.11, '#ffb04a', MAT.bulb, 0, 8, 1.15)),
                    move: (t: number) => {
                      const [x, y, z] = up(t);
                      return trs(x + (kid.x - x) * 0.14, y + (0.3 - y) * 0.14 - 0.1, z + (kid.z - z) * 0.14);
                    },
                  },
                ]),
          ],
          tick: (dt, t) => life.run(kid, c[0] + Math.sin(t * 0.5) * 0.5, c[1] + Math.cos(t * 0.4) * 0.35, dt, 5),
        };
      });
    }
  // ---------- children ----------
  is('vpeach', 'vkumquat', 'vbuds', 'vneu', 'vwell', 'vgoat', 'vlantern', 'vstars')
    .filter((i) => near(i).some((j) => VHOMES.includes(kind(j))))
    .slice(0, 5)
    .forEach((i) => add(`kid${i}`, () => life.chase(i)));
  open
    .filter((i) => !taken.has(i) && near(i).filter((j) => VHOMES.includes(kind(j))).length >= 2)
    .slice(0, 4)
    .forEach((i) => {
      taken.add(i);
      const s = [0, 1, 2, 3].filter((k) => VHOMES.includes(kind(grid[i].near[k])));
      add(`kid${i}:${s}`, () => life.doors(i, s));
    });
  is('vpuppets').forEach((i) =>
    add(`show${i}`, () => {
      const { ry } = front(i);
      return crowd(
        life,
        i,
        [-0.5, -0.25, 0, 0.25, 0.5].map((x, k) => [x, 1.0 + (k % 2) * 0.14]),
        ry,
        Math.PI,
      );
    }),
  );

  // ---------- on the road ----------
  // Who is out on a stretch of road depends on what is next door to it: rice comes home from a field, flowers and fruit go to a market, and somebody with a
  // house there is coming home to it. They go to the end of the road and back, so one plot of it is enough.
  // nobody walks through the well at the end of it, or into the steps
  const { ends, climbs } = arrivals(town),
    stops = [...ends, ...climbs].map(({ road, side }) => sideMid(grid[road].poly, side)),
    short = (pts: V2[]) => {
      const L = line(pts),
        stop = (p: V2) => (stops.some((s) => Math.hypot(s[0] - p[0], s[1] - p[1]) < 0.05) ? 0.62 : 0),
        [from, to] = [stop(pts[0]), L.L - stop(pts.at(-1)!)];
      return [...Array(21)].map((_, k) => L.at(from + ((to - from) * k) / 20));
    };
  for (const { cells: way, pts: whole } of walks(town)) {
    const pts = short(whole);

    const { at: where, length, run } = stroll(pts),
      beside = new Set(way.flatMap((i) => near(i).map(kind))),
      some_ = (kinds: Iterable<string>) => [...kinds].some((k) => beside.has(k)),
      long = run > 3.4, // enough for a buffalo and its cart to turn round
      goers: Goer[] = [];
    if (some_(FIELDS)) goers.push(long ? 'harvest' : 'sheaves');
    if (some_(['vmarket', 'vfloating', 'vflowermarket', 'vnightmarket'])) goers.push('bicycle', 'fruit');
    if (some_(VHOMES) || way.some((i) => STOPS.has(kind(i))))
      goers.push(long && !goers.includes('harvest') ? 'family' : 'handcart');
    if (!goers.length) goers.push('fruit');
    if (long && goers.length < 2) goers.push('bicycle');
    const out = goers.slice(0, Math.max(1, Math.floor(length / 2)));
    add(`road${way}:${out}:${town.look.track.get(way[0])!.sides}:${town.look.track.get(way.at(-1)!)!.sides}`, () => {
      let wait = 2;
      const cast = out.map((who) => {
        const cart = who === 'family' || who === 'harvest';
        return life.soul(
          cart ? 'oxcart' : who === 'bicycle' ? 'bicycle' : 'goer',
          w.stock('goer-' + who, (b) => traveller(b, rng(who.length * 17 + 3), who)),
          ...pts[0],
          { s: 0.9, does: 'train' },
        );
      });
      return {
        cast,
        tick: (dt, t) => {
          cast.forEach((p, k) => {
            const s = t * 0.34 + (k * length) / cast.length,
              [x, z, ry] = where(s);
            p.x = x;
            p.z = z;
            p.ry = ry;
            p.y = 0.05 + (p.kind === 'goer' ? Math.abs(Math.sin(s * 9)) * 0.022 : 0);
            p.rz = Math.sin(s * 9 + k) * (p.kind === 'oxcart' ? 0.012 : 0.03);
          });
          if ((wait -= dt) < 0) {
            wait = 4 + R() * 6;
            const p = some(cast);
            life.say(p.kind === 'oxcart' ? 'creak' : p.kind === 'bicycle' ? 'jingle' : 'chatter', p.x, p.z, 0.3);
          }
        },
      };
    });
  }
  is('station').forEach((i) =>
    add(`stall-tea${i}:${w.plots[i].facing}`, () => {
      const c = at(i),
        t = town.look.track.get(i)!,
        // the corner furthest from the road
        k = [0, 1, 2, 3].sort(
          (a, b) =>
            +t.sides.includes(a) +
            +t.sides.includes((a + 3) % 4) -
            +t.sides.includes(b) -
            +t.sides.includes((b + 3) % 4),
        )[0],
        p = grid[i].poly[k],
        cast = [0.3, 0.44].map((f, n) =>
          life.kid(i + n, c[0] + (p[0] - c[0]) * f + n * 0.16, c[1] + (p[1] - c[1]) * f - n * 0.1, {
            s: n ? 0.76 : 0.94,
            does: 'wait',
          }),
        );
      return {
        cast,
        tick: (_, t) =>
          cast.forEach((a, n) => ((a.ry = n * 2.4 + Math.sin(t * 0.4 + n)), (a.rz = Math.sin(t * 1.2 + n) * 0.03))),
      };
    }),
  );

  // ---------- by the clock ----------
  const now = doings(
    hour,
    cells.map((c) => c?.kind),
  );
  for (const i of now.get('fire') ?? []) {
    add(`fire${i}`, () => {
      const cast = [0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * TAU + 0.4,
          [x, z] = at(i, Math.cos(a) * 0.68, Math.sin(a) * 0.68);
        return life.kid(k + i, x, z, { ry: Math.atan2(-Math.cos(a), -Math.sin(a)), s: k % 2 ? 0.72 : 0.94 });
      });
      return {
        cast,
        tick: (_, t) =>
          cast.forEach((p, k) => (p.rx = k === 2 ? 0.25 + Math.sin(t * 0.8) * 0.18 : Math.sin(t * 1.1 + k) * 0.05)),
      }; // one of them nods off
    });
  }
  for (const i of [...(now.get('setup') ?? []), ...(now.get('busy') ?? [])].slice(0, 4)) {
    const busy = now.has('busy');
    add(`stall${busy ? 's' : ''}${i}`, () => {
      const c = at(i),
        cast = [...Array(busy ? 8 : 3)].map((_, k) =>
          life.kid(k + i, c[0], c[1], { a: k * 1.3, rest: k * 0.4, r: 0.72, s: k % 3 ? 0.95 : 0.74 }),
        );
      let wait = 1;
      return {
        cast,
        tick: (dt, t) => {
          cast.forEach((p) => wander(life, p, c, dt, t, busy ? 0.4 : 0.6));
          if ((wait -= dt) < 0) {
            wait = busy ? 1.5 + R() * 3 : 5 + R() * 5;
            life.say('chatter', c[0], c[1], busy ? 0.8 : 0.4);
          }
        },
      };
    });
  }
  for (const i of (now.get('couplets') ?? []).slice(0, 2))
    add(`ink${i}`, () => {
      // the old man who writes them, and whoever is waiting for theirs
      const { ry } = front(i),
        q = turn(ry, 0, 0.98);
      const desk = w.stock('desk', (b) => {
        b.box(0, 0.14, 0, 0.5, 0.04, 0.3, '#8a5a34', MAT.bare);
        for (const s of [-1, 1]) b.box(s * 0.2, 0, 0, 0.04, 0.15, 0.26, '#6b432c', MAT.bare);
        for (const s of [-1, 1]) b.box(s * 0.1, 0.18, 0, 0.13, 0.008, 0.36, '#e0261b', MAT.bare);
        for (let k = 0; k < 6; k++)
          b.box((k % 2 ? 1 : -1) * 0.1, 0.19, -0.12 + (k >> 1) * 0.11, 0.06, 0.006, 0.06, '#2b211d', MAT.bare);
      });
      const [x, z] = at(i, ...q),
        line = crowd(
          life,
          i,
          [
            [-0.26, 1.3],
            [0.06, 1.34],
            [0.34, 1.26],
          ],
          ry,
          Math.PI,
        ),
        old = life.kid(3, ...at(i, ...turn(ry, 0, 0.72)), { ry, s: 0.98 });
      return {
        cast: [old, ...line.cast, { kind: 'desk', mesh: desk, move: () => trs(x, 0.02, z, ry) }],
        tick: (dt, t) => {
          old.rx = 0.3 + Math.sin(t * 2) * 0.06;
          line.tick?.(dt, t);
        },
      };
    });
  for (const i of (now.get('sweep') ?? []).slice(0, 6))
    add(`sweep${i}`, () => {
      const { ry } = front(i),
        p = life.kid(i + 1, 0, 0, { s: 0.94 }),
        broom = w.stock('broom', (b) => {
          b.bar([0, 0.05, 0.05], [0, 0.55, -0.1], 0.018, '#b9a04e', MAT.bare);
          b.cyl(0, 0, 0.06, 0.09, 0.03, 0.13, 7, '#d9b04c', MAT.bare);
        });
      let wait = 1;
      return {
        cast: [
          p,
          {
            kind: 'broom',
            mesh: broom,
            move: (t) =>
              mul(trs(p.x, 0.02, p.z, p.ry), trs(0.12 + Math.sin(t * 4) * 0.1, 0, 0.15, 0, 0, Math.sin(t * 4) * 0.25)),
          },
        ],
        tick: (dt, t) => {
          [p.x, p.z] = at(i, ...turn(ry, Math.sin(t * 0.25 + i) * 0.55, 0.72));
          p.ry = ry + Math.sin(t * 0.25 + i) * 0.5;
          p.rz = Math.sin(t * 4) * 0.06;
          if ((wait -= dt) < 0) {
            wait = 0.8 + R();
            life.say('swish', p.x, p.z, 0.3);
            w.dust(p.x, 0.05, p.z, 2);
          }
        },
      };
    });
  for (const i of (now.get('hang') ?? []).slice(0, 4))
    add(`hang${i}`, () => {
      const { ry } = front(i),
        up = life.kid(i, ...at(i, ...turn(ry, 0.3, 0.66)), { ry: ry + Math.PI, s: 0.9, y: 0.45 }),
        under = life.kid(i + 4, ...at(i, ...turn(ry, 0.3, 1.0)), { ry: ry + Math.PI, s: 0.94 }),
        ladder = w.stock('ladder', (b) => {
          for (const s of [-1, 1]) b.bar([s * 0.1, 0, 0.16], [s * 0.1, 0.95, -0.1], 0.025, '#b9a04e', MAT.bare);
          for (let k = 1; k < 6; k++)
            b.bar([-0.1, k * 0.155, 0.16 - k * 0.043], [0.1, k * 0.155, 0.16 - k * 0.043], 0.02, '#8a6a34', MAT.bare);
        }),
        [x, z] = at(i, ...turn(ry, 0.3, 0.72));
      return {
        cast: [up, under, { kind: 'ladder', mesh: ladder, move: () => trs(x, 0, z, ry) }],
        tick: (_, t) => {
          up.rz = Math.sin(t * 2.2) * 0.08;
          under.rx = -0.16 + Math.sin(t * 1.1) * 0.05;
        },
      };
    });
  for (const i of (now.get('meal') ?? []).slice(0, 7))
    add(`meal${i}`, () => {
      const { ry } = front(i),
        c = at(i, ...turn(ry, 0, 0.84)),
        cast = [0, 1, 2, 3, 4].map((k) => {
          const a = (k / 5) * TAU;
          return life.kid(k + i, c[0] + Math.cos(a) * 0.43, c[1] + Math.sin(a) * 0.43, {
            ry: Math.atan2(-Math.cos(a), -Math.sin(a)),
            s: k % 2 ? 0.7 : 0.86,
            y: -0.05,
          });
        });
      let wait = R() * 4;
      return {
        cast: [...cast, { kind: 'table', mesh: w.stock('table', table), move: () => trs(c[0], 0.02, c[1], ry) }],
        tick: (dt, t) => {
          cast.forEach((p, k) => (p.rx = Math.max(0, Math.sin(t * 1.3 + k * 1.7)) * 0.3));
          if ((wait -= dt) < 0) {
            wait = 3 + R() * 6;
            life.say(some(['chatter', 'laugh', 'glass']), c[0], c[1], 0.5);
          }
        },
      };
    });
  const lane = open.length ? open : all.filter((i) => looks[i] === 'vempty');
  for (const i of (now.get('lion') ?? []).slice(0, 1))
    add(`lion${i}:${lane.length}`, () => lionDance(life, route(town, i, lane), i));
  for (const i of (now.get('families') ?? []).slice(0, 3))
    add(`visit${i}:${lane.length}`, () => {
      const path = route(town, i, lane),
        cast = [0, 1, 2, 3].map((k) => life.kid(k + i * 2, ...path[0], { s: [1, 0.96, 0.72, 0.62][k] }));
      const light = (t: number): V2 => follow(path, t * 0.35);
      return {
        cast: [
          ...cast,
          {
            kind: 'lantern',
            mesh: w.stock('handlamp', (b) => b.ball(0, 0, 0, 0.075, '#ff6a3a', MAT.bulb, 0, 8, 0.9)),
            move: (t) => trs(light(t)[0] + 0.1, 0.34, light(t)[1]),
          },
        ],
        tick: (dt, t) => cast.forEach((p, k) => life.run(p, ...follow(path, t * 0.35 - k * 0.24), dt, 3.4)),
        lights: (t, glow) => glow(...light(t), 1.1, 0.7),
      };
    });
  for (const i of (now.get('incense') ?? []).slice(0, 5))
    add(`incense${i}`, () => {
      const { ry } = front(i),
        act = crowd(
          life,
          i,
          [
            [-0.24, 1.0],
            [0, 1.08],
            [0.24, 1.0],
          ],
          ry,
          Math.PI,
        ),
        c = at(i, ...turn(ry, 0, 0.8)),
        sticks = w.stock('incense', (b) => {
          b.cyl(0, 0, 0, 0.06, 0.08, 0.11, 8, '#9c7a34', MAT.metal);
          for (let k = -1; k < 2; k++) {
            b.bar([k * 0.02, 0.11, 0], [k * 0.05, 0.27, 0], 0.009, '#c8281e', MAT.bare);
            b.gem(k * 0.05, 0.275, 0, 0.014, '#ff8a3c', MAT.bulb);
          }
        });
      let wait = 0;
      return {
        cast: [...act.cast, { kind: 'incense', mesh: sticks, move: () => trs(c[0], 0.02, c[1], ry) }],
        tick: (dt, t) => {
          act.cast.forEach((p, k) => ((p as Soul).rx = Math.max(0, Math.sin(t * 0.9 - k * 0.3)) * 0.42)); // three bows
          if ((wait -= dt) < 0) {
            wait = 0.5;
            w.steam(c[0], 0.3, c[1]);
          }
        },
        lights: (_, glow) => glow(c[0], c[1], 0.9, 0.5),
      };
    });
  for (const i of (now.get('crackers') ?? []).slice(town.done ? 0 : 3, town.done ? 6 : 5))
    add(`bang${i}`, () => {
      // a red string of them on a pole, going off from the bottom up
      const { ry } = front(i),
        c = at(i, ...turn(ry, 0.66, 0.78)),
        act = crowd(
          life,
          i,
          [
            [0.2, 1.05],
            [0.95, 1.15],
          ],
          ry,
          Math.PI,
        ),
        mesh = w.stock('crackers', (b) => {
          b.bar([0, 0, 0], [0, 1.1, 0], 0.03, '#b9a04e', MAT.bare);
          b.bar([0, 1.08, 0], [0.22, 1.12, 0], 0.022, '#b9a04e', MAT.bare);
          for (let k = 0; k < 11; k++)
            for (const s of [-1, 1])
              b.bar(
                [0.2, 1.0 - k * 0.075, 0],
                [0.2 + s * 0.05, 0.96 - k * 0.075, 0.02],
                0.026,
                k % 4 ? '#e0261b' : '#ffd257',
                MAT.bare,
              );
        });
      let wait = 1 + R() * 3,
        left = 0;
      return {
        cast: [...act.cast, { kind: 'crackers', mesh, move: () => trs(c[0], 0, c[1], ry) }],
        tick: (dt, t) => {
          act.tick?.(dt, t);
          if ((wait -= dt) > 0) return;
          if (!left) {
            left = 9;
            life.say('firecrackers', c[0], c[1], 1);
          }
          left--;
          wait = left ? 0.09 : 5 + R() * 6;
          w.burst(c[0] + 0.2, 0.3 + (9 - left) * 0.07, c[1], 7, [5, 2.6, 0.9], 1);
        },
      };
    });
  if (town.done)
    is('vhouse', 'vred', 'vgarden')
      .slice(0, 5)
      .forEach((i) =>
        add(`any${i}`, () => {
          // and an envelope for everybody small
          const { ry } = front(i),
            kids = crowd(
              life,
              i,
              [
                [-0.5, 1.0],
                [-0.72, 0.86],
              ],
              ry,
              0.8,
            ),
            c = at(i, ...turn(ry, -0.58, 0.96));
          return {
            ...kids,
            cast: [
              ...kids.cast,
              {
                kind: 'envelope',
                mesh: w.stock('envelope', envelope),
                move: (t) => trs(c[0], 0.42 + Math.sin(t * 2.2 + i) * 0.05, c[1], t * 1.4),
              },
            ],
          };
        }),
      );
}

const turn = (ry: number, x: number, z: number): V2 => [
  x * Math.cos(ry) + z * Math.sin(ry),
  z * Math.cos(ry) - x * Math.sin(ry),
];
// A few people standing about, who shift from foot to foot.
function crowd(life: Life, i: number, spots: V2[], ry: number, face: number): Act & { cast: Soul[] } {
  const c = life.w.town.grid[i].c,
    cast = spots.map(([x, z], k) => {
      const p = turn(ry, x, z);
      return life.kid(k + i, c[0] + p[0], c[1] + p[1], { ry: ry + face, s: k % 2 ? 0.76 : 0.92 }) as Soul;
    });
  return { cast, tick: (_, t) => cast.forEach((p, k) => (p.rz = Math.sin(t * 1.6 + k * 2) * 0.05)) };
}
// To somewhere close by, a look around, and on again.
function wander(life: Life, a: Soul & { a: number; rest: number; r: number }, c: V2, dt: number, t: number, v: number) {
  if ((a.rest -= dt) > 0) {
    a.y = life.y(a.x, a.z);
    a.rx = a.folk ? 0 : Math.max(0, Math.sin(t * 7 + a.a)) * 0.35; // pecking
    a.rz = 0;
    return;
  }
  a.rx = 0;
  const x = c[0] + Math.cos(a.a) * a.r * SIZE,
    z = c[1] + Math.sin(a.a) * a.r * SIZE,
    l = Math.hypot(x - a.x, z - a.z);
  if (l < 0.06) {
    a.rest = 1 + R() * 3;
    a.a += 0.7 + R() * 1.5;
    return;
  }
  const s = Math.min(1, (v * dt) / l);
  life.run(a, a.x + (x - a.x) * s, a.z + (z - a.z) * s, dt, 5);
}
// A way round the open plots that starts and ends at somebody's door.
function route(town: Town, from: number, lane: number[]): V2[] {
  const g = town.grid,
    path: number[] = [],
    seen = new Set<number>();
  let at = g[from].near.find((j) => lane.includes(j)) ?? lane[0] ?? from;
  for (let k = 0; k < 7 && at !== undefined; k++) {
    path.push(at);
    seen.add(at);
    at = g[at].near.find((j) => lane.includes(j) && !seen.has(j))!;
  }
  const pts = path.map((i): V2 => [...g[i].c]);
  if (pts.length < 2) {
    const c = pts[0] ?? g[from].c;
    return [0, 1, 2, 3].map((k): V2 => [c[0] + Math.cos(k * 1.57) * 0.62, c[1] + Math.sin(k * 1.57) * 0.62]);
  }
  return [
    ...pts,
    ...pts
      .slice(1, -1)
      .reverse()
      .map((p): V2 => [p[0] + 0.3, p[1] + 0.25]),
  ];
}
function follow(path: V2[], s: number): V2 {
  const n = path.length,
    u = ((s % n) + n) % n,
    i = Math.floor(u),
    f = u - i,
    [a, b] = [path[i], path[(i + 1) % n]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
function lionDance(life: Life, path: V2[], i: number): Act {
  const w = life.w,
    V = 0.42,
    spot = (t: number, back: number): [number, number, number] => {
      const a = follow(path, (t - back) * V),
        b = follow(path, (t - back) * V + 0.08);
      return [a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])];
    };
  const band = [0, 1, 2, 3].map((k) => life.kid(k + i, ...path[0], { s: k < 2 ? 0.95 : 0.72 })),
    drum = w.stock('drum', (b) => {
      b.lathe(
        [
          [0.1, 0],
          [0.13, 0.07],
          [0.1, 0.14],
        ],
        10,
        '#c8281e',
        MAT.bare,
      );
      b.cyl(0, 0.13, 0, 0.1, 0.1, 0.01, 10, '#f0dcb0', MAT.bare);
    });
  let beat = 0,
    n = 0;
  return {
    cast: [
      {
        kind: 'lion',
        mesh: w.stock('lionhead', lionHead),
        move: (t) => {
          const [x, z, ry] = spot(t, 0),
            up = Math.max(0, Math.sin(t * 1.1)) ** 8;
          return trs(
            x,
            0.34 + up * 0.4 + Math.abs(Math.sin(t * 5)) * 0.06,
            z,
            ry + Math.sin(t * 2.6) * 0.4,
            Math.sin(t * 5) * 0.22 - up * 0.4,
            Math.sin(t * 2.1) * 0.2,
            1.25,
          );
        },
      },
      {
        kind: 'lion',
        mesh: w.stock('lionback', lionBack),
        move: (t) => {
          const [x, z, ry] = spot(t, 0.5);
          return trs(
            x,
            Math.abs(Math.sin(t * 5 + 1)) * 0.05,
            z,
            ry + Math.sin(t * 2.6 - 1) * 0.18,
            0,
            Math.sin(t * 5) * 0.05,
            1.2,
          );
        },
      },
      ...band,
      {
        kind: 'drum',
        mesh: drum,
        move: () =>
          band[0].hide
            ? null
            : trs(band[0].x + Math.sin(band[0].ry) * 0.17, 0.15, band[0].z + Math.cos(band[0].ry) * 0.17),
      },
    ],
    tick: (dt, t) => {
      band.forEach((p, k) => {
        const [x, z, ry] = spot(t, 2.1 + k * 0.55);
        life.run(p, x + Math.cos(ry) * (k % 2 ? 0.14 : -0.1), z - Math.sin(ry) * (k % 2 ? 0.14 : -0.1), dt, 5);
      });
      if ((beat -= dt) < 0) {
        n++;
        beat = n % 4 === 3 ? 0.5 : 0.25;
        life.say(n % 8 === 7 ? 'cymbal' : 'drum', band[0].x, band[0].z, n % 4 ? 0.55 : 0.9);
      }
    },
  };
}
