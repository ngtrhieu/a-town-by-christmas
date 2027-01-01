// The rules of the second edition, A Village by Midnight. A prototype: see the pull request it came with.
// The same five places in your hand hold other things: a house, a tree, a paddy, a lantern and a road.
import type { Survey, Thing, Town, Cell, Wonder } from './town.ts';
import type { Ground } from './land.ts';
import { line } from './land.ts';
import type { V2 } from './grid.ts';
import type { Track } from './rail.ts';

export const VILLAGE = 6; // the number of its rules, next to the fourth and fifth of Christmas

// What a plot becomes: what is there, and then each material in turn. A name is what it turns into, and a number the reason why it won't.
// 'kind+' is another of the same, up to what STACK says, and then it turns into something else.
const YARD = 1,
  ROOTS = 2,
  WET = 3,
  BRIGHT = 4,
  ROADSIDE = 5,
  HILL = 6,
  RIVER = 7,
  AROUND = 8,
  SINK = 9,
  CLIMB = 10,
  SPAN = 11,
  TRACK = 12;
export const WHY: Record<number, string> = {
  [YARD]: 'This yard is full. Start another one next door.',
  [ROOTS]: 'It has put down its roots and wants nothing else. Plant another one next door.',
  [WET]: 'There is no room left on the water. Try the next plot.',
  [BRIGHT]: 'It is bright enough here already. Take it next door.',
  [ROADSIDE]: 'There is no more room beside the road here.',
  [HILL]: 'The hill cannot hold any more just here.',
  [RIVER]: 'The river is busy here. Try another stretch of it.',
  [AROUND]: 'The road goes around this one. Lay the road first, then build beside it.',
  [SINK]: 'The road would sink. Lay it on dry ground.',
  [CLIMB]: 'The road stops at the foot of the hill. Nobody wants to push a cart up there.',
  [SPAN]: 'A bridge for the road needs an empty stretch of river.',
  [TRACK]: 'The bridge needs the river to itself.',
};
type Row = [
  house: string | number,
  tree: string | number,
  paddy: string | number,
  lantern: string | number,
  road: string | number,
];
export const MIXES: Record<Ground, Record<string, Row>> = {
  flat: {
    '': ['vhouse', 'vbamboo', 'vpaddy', 'vlantern', 'rail'],
    vhouse: ['+', 'vgarden', 'vmarket', 'vred', 'station'],
    vdinh: [YARD, 'vbanyan', YARD, YARD, AROUND],
    vbanyan: [YARD, ROOTS, YARD, YARD, AROUND],
    vgarden: [YARD, ROOTS, YARD, 'vred', AROUND],
    vmarket: [YARD, YARD, YARD, YARD, AROUND],
    vred: [YARD, 'vgarden', 'vmarket', BRIGHT, AROUND],
    vbamboo: ['vteahouse', 'vpeach', 'vbuffalo', 'vneu', 'vavenue'],
    vteahouse: [YARD, YARD, YARD, YARD, AROUND],
    vpeach: ['vgarden', 'vkumquat', ROOTS, 'vbuds', 'vavenue'],
    vkumquat: ['vgarden', ROOTS, ROOTS, 'vbuds', AROUND],
    vbuds: [ROOTS, ROOTS, ROOTS, BRIGHT, AROUND],
    vbuffalo: [ROOTS, ROOTS, ROOTS, ROOTS, AROUND],
    vneu: [BRIGHT, BRIGHT, BRIGHT, BRIGHT, AROUND],
    vpaddy: ['vducks', 'vlotus', 'vpond', 'vpuppets', 'vcauseway'],
    vpond: ['vpuppets', 'vlotus', 'vwell', 'vwish', SINK],
    vducks: [WET, WET, WET, WET, SINK],
    vlotus: [WET, WET, WET, 'vwish', SINK],
    vpuppets: [WET, WET, WET, WET, SINK],
    vwish: [WET, WET, WET, BRIGHT, SINK],
    vwell: [WET, WET, WET, WET, AROUND],
    vlantern: ['vpagoda', 'vneu', 'vbanhchung', '+', 'vlightroad'],
    vgoat: [BRIGHT, BRIGHT, BRIGHT, BRIGHT, AROUND],
    vpagoda: [YARD, YARD, YARD, YARD, AROUND],
    vbanhchung: [BRIGHT, BRIGHT, BRIGHT, BRIGHT, AROUND],
    rail: ['station', 'vavenue', 'vcauseway', 'vlightroad', 'vgate'],
    station: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
    vavenue: [ROADSIDE, ROADSIDE, ROADSIDE, 'vlightroad', ROADSIDE],
    vcauseway: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
    vlightroad: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
    vgate: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
  },
  peak: {
    '': ['vhillhouse', 'vhillwood', 'vterrace', 'vsteps', CLIMB],
    vhillhouse: [HILL, 'vtea', 'vtea', 'vhilltemple', CLIMB],
    vhillwood: ['vtea', HILL, 'vterrace', 'vsteps', CLIMB],
    vterrace: ['vtea', 'vtea', 'vgolden', HILL, CLIMB],
    vsteps: ['vhilltemple', HILL, HILL, 'vhilltemple', CLIMB],
    vgolden: [HILL, HILL, HILL, HILL, CLIMB],
    vtea: [HILL, HILL, HILL, HILL, CLIMB],
    vhilltemple: [HILL, HILL, HILL, HILL, CLIMB],
  },
  river: {
    '': ['vstilts', 'vbamboobridge', 'vnets', 'vriverlanterns', 'trestle'],
    vstilts: ['vfloating', RIVER, 'vfloating', 'vdragonboat', SPAN],
    vbamboobridge: ['vtiledbridge', 'vtiledbridge', RIVER, 'vtiledbridge', SPAN],
    vnets: ['vfloating', RIVER, 'vfloating', 'vriverlanterns', SPAN],
    vriverlanterns: ['vdragonboat', RIVER, RIVER, 'vdragonboat', SPAN],
    vfloating: [RIVER, RIVER, RIVER, RIVER, SPAN],
    vtiledbridge: [RIVER, RIVER, RIVER, RIVER, SPAN],
    vdragonboat: [RIVER, RIVER, RIVER, RIVER, SPAN],
    trestle: [TRACK, TRACK, TRACK, TRACK, TRACK],
  },
};
const STACK: Record<string, [most: number, then: string]> = { vhouse: [2, 'vdinh'], vlantern: [2, 'vgoat'] };
export const ROADS = new Set(['rail', 'station', 'vavenue', 'vcauseway', 'vlightroad', 'vgate', 'trestle']);
export const VHOMES = [
  'vhouse',
  'vdinh',
  'vbanyan',
  'vgarden',
  'vmarket',
  'vred',
  'vteahouse',
  'vpagoda',
  'vhillhouse',
  'vstilts',
];
export const VWATER = ['vpaddy', 'vpond', 'vlotus', 'vducks', 'vpuppets', 'vwish', 'vwell'];
export const STEPPED = new Set(['vterrace', 'vgolden']);
// Rice on the hill is cut into it, a patch here and a patch there. This says how far inside its patch a place is, and 0 is anywhere else: on the outside the hill is as
// it always was. Plots of the same rice next door to each other are one patch.
export function patches({ grid, cells, land }: Town) {
  const kind = (i: number) =>
      land.kind[i] === 'peak' && STEPPED.has(cells[i]?.kind as string) ? cells[i]!.kind : null,
    plots = land.peaks.filter(kind).map((i) => ({
      poly: grid[i].poly,
      kind: kind(i),
      edges: grid[i].near.flatMap((j, s) => (j >= 0 && kind(j) === kind(i) ? [] : [s])),
    })),
    inside = (poly: V2[], x: number, z: number) => {
      const turn = poly.map((p, s) => {
        const q = poly[(s + 1) % 4];
        return (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
      });
      return turn.every((v) => v >= 0) || turn.every((v) => v <= 0);
    };
  return (x: number, z: number) => {
    const here = plots.find((p) => inside(p.poly, x, z));
    if (!here) return 0;
    let d = 9;
    for (const { poly, kind, edges } of plots)
      if (kind === here.kind)
        for (const s of edges) {
          const p = poly[s],
            q = poly[(s + 1) % 4],
            [u, v] = [q[0] - p[0], q[1] - p[1]],
            f = Math.max(0, Math.min(1, ((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v)));
          d = Math.min(d, Math.hypot(x - p[0] - u * f, z - p[1] - v * f));
        }
    return d;
  };
}
export const FIELDS = new Set(['vpaddy', 'vbuffalo', 'vducks', 'vcauseway', 'vterrace', 'vgolden']);

const cellAfter = (now: Thing | null | undefined, mat: number, land: Ground) =>
  now === undefined ? undefined : MIXES[land][now?.kind ?? '']?.[mat];
export function after(town: Town, cell: number, mat: number): Thing | null {
  const now = town.cells[cell],
    next = cellAfter(now, mat, town.land.kind[cell]);
  if (typeof next !== 'string') return null;
  if (next === '+') {
    const [most, then] = STACK[now!.kind];
    return now!.n < most ? { ...now!, n: now!.n + 1 } : { kind: then, n: now!.n + 1 };
  }
  return { kind: next, n: 1, ...(ROADS.has(next) && { rail: 1 }) };
}
export function why(town: Town, cell: number, mat: number) {
  const next = cellAfter(town.cells[cell], mat, town.land.kind[cell]);
  return typeof next === 'number' ? WHY[next] : null;
}

export const VWONDERS: Wonder[] = [
  ['vdinh', 'The Communal House', 'House upon house upon house, and the whole village has somewhere to meet.'],
  ['vwater', 'Banyan, Water and Yard', 'Plant a tree at the communal house, with water next door.'],
  ['vmarket', 'The Tết Market', 'Bring a field of rice to somebody’s house, and everybody comes to buy.'],
  ['vpagoda', 'The Pagoda', 'Begin with a light, and build the house around it.'],
  ['vred', 'Red Doors', 'Hang a lantern on a house, and the couplets go up beside it.'],
  ['vhedge', 'Village in Bamboo', 'Three plots of bamboo side by side, along the edge of the world.'],
  ['vrice', 'Rice Bowl', 'Three paddies side by side will feed everybody.'],
  ['vbuffalo', 'The Buffalo Boy', 'Put a paddy under the bamboo. Somebody comes to graze.'],
  ['vbuds', 'Lucky Buds', 'Tree upon tree makes a peach. Now hang something bright on it.'],
  ['vkumquat', 'The Kumquat Tree', 'Tree upon tree upon tree, and the last one is full of gold.'],
  ['vneu', 'The Tết Pole', 'A lantern at the top of a bamboo keeps the spirits out.'],
  ['vbanhchung', 'The Bánh Chưng Fire', 'Put rice on the fire, and sit up with it all night.'],
  ['vfeast', 'Year-End Meal', 'Keep the bánh chưng fire between two houses, and call everybody in.'],
  ['vgoat', 'Year of the Goat Lantern', 'Lantern upon lantern upon lantern, until it grows horns.'],
  ['vlotus', 'The Lotus Pond', 'Plant something green in the water.'],
  ['vpuppets', 'The Water Puppets', 'Light up a paddy, and the water becomes a stage.'],
  ['vwish', 'Wishing Lights', 'Dig the paddy deeper, then set a light on the pond.'],
  ['vhome', 'Coming Home', 'Build beside the road, next door to somebody’s house. That is where they get down.'],
  ['vgate', 'The Village Gate', 'Road upon road. Everybody comes in this way.'],
  ['vgolden', 'The Golden Steps', 'A paddy on the hill, and another one above it.'],
  ['vhilltemple', 'The Temple on the Hill', 'Put a light in a house on the hill, and climb up to it.'],
  ['vtiledbridge', 'The Tiled Bridge', 'Bamboo across the river, and then a roof over it.'],
  ['vfloating', 'The Floating Market', 'A house on the river, with something to sell from the field.'],
  ['vmidnight', 'Midnight', 'Be there when the last hour is over.'],
].map(([id, name, hint]) => ({ id, name, hint }));
const IDS = new Set(VWONDERS.map((w) => w.id));
// What grows beside a second of the same kind: the oldest stays what it is.
export const PAIRS: Record<string, string> = { vlantern: 'vdrums', vpeach: 'vflowers', vneu: 'vswing' };

// How the road lies in each plot. It never has to lead anywhere: it joins the road next door if there is one, turns in at somebody's gate, a market or a
// field if there is one of those, and otherwise just goes across and peters out in the grass.
const GATES = new Set([...VHOMES, 'vpagoda', 'vwell', 'vbanhchung', 'vgoat', 'vbuffalo', 'vpaddy', 'vducks']);
export function roads(town: Town): Track {
  const { grid, cells, land } = town,
    out: Track = new Map(),
    banks = (i: number) => [0, 1, 2, 3].filter((s) => !land.river?.sides.get(i)?.includes(s)),
    open = (i: number, s: number) => land.kind[i] !== 'river' || banks(i).includes(s);
  cells.forEach((c, i) => {
    if (!c?.rail) return;
    const near = grid[i].near,
      of = (test: (j: number, s: number) => unknown) => [0, 1, 2, 3].filter((s) => near[s] >= 0 && test(near[s], s));
    let sides = of((j, s) => cells[j]?.rail && open(i, s) && open(j, grid[j].near.indexOf(i)));
    if (land.kind[i] === 'river') sides = banks(i).slice(0, 2);
    else {
      const gates = of((j) => GATES.has(cells[j]?.kind ?? '')),
        level = of((j) => !cells[j] && land.kind[j] === 'flat'),
        like = (s: number) =>
          (gates.includes(s) ? 2 : 0) +
          (level.includes(s) ? 1 : 0) +
          (sides.length && (s - sides[0]) % 2 === 0 ? 1.5 : 0);
      while (sides.length < 2)
        sides.push([0, 1, 2, 3].filter((s) => !sides.includes(s)).sort((a, b) => like(b) - like(a) || a - b)[0]);
      sides.sort((a, b) => a - b);
    }
    const [a, b, d, e] = sides,
      across = sides.find((s) => sides.includes((s + 2) % 4)) ?? a;
    out.set(i, {
      sides,
      exit: -1,
      pairs:
        sides.length === 2
          ? [[a, b]]
          : e === undefined
            ? [
                [across, (across + 2) % 4],
                [sides.find((s) => (s - across) % 2 !== 0) ?? d, null],
              ]
            : [
                [0, 2],
                [1, 3],
              ],
    });
  });
  return out;
}
// The longest walk there is along each stretch of road, for whoever is out on it.
export function walks(town: Town): { cells: number[]; pts: V2[] }[] {
  const { grid } = town,
    { track } = town.look,
    next = (i: number) =>
      track.get(i)!.sides.flatMap((s) => {
        const j = grid[i].near[s];
        return track.get(j)?.sides.includes(grid[j].near.indexOf(i)) ? [j] : [];
      }),
    far = (from: number) => {
      const prev = new Map([[from, -1]]),
        todo = [from];
      for (const i of todo) for (const j of next(i)) if (!prev.has(j) && prev.set(j, i)) todo.push(j);
      const way = [todo.at(-1)!];
      while (prev.get(way.at(-1)!)! >= 0) way.push(prev.get(way.at(-1)!)!);
      return { all: todo, way };
    },
    seen = new Set<number>();
  return [...track.keys()].flatMap((i) => {
    if (seen.has(i)) return [];
    const { all, way } = far(i);
    for (const j of all) seen.add(j);
    const cells = far(way[0]).way,
      pts = cells.flatMap((c, k) => {
        const to = (j: number | undefined) => (j === undefined ? undefined : grid[c].near.indexOf(j)),
          other = (not: number | undefined) =>
            track.get(c)!.sides.find((s) => s !== not && (not === undefined || (s - not) % 2 === 0)) ??
            track.get(c)!.sides.find((s) => s !== not)!;
        let a = to(cells[k - 1]),
          b = to(cells[k + 1]);
        a ??= other(b);
        b ??= other(a);
        return town.curveOf(c, a, b);
      });
    return [{ cells, pts }];
  });
}
// Where somebody is who has gone `s` along a stretch of road and back again on the other side of it, and which way they face.
export function stroll(pts: V2[]) {
  const L = line(pts),
    W = 0.2,
    A = 0.1,
    run = Math.max(0.2, L.L - A * 2),
    round = Math.PI * W,
    at = (s: number): [x: number, z: number, ry: number] => {
      const all = 2 * (run + round);
      s = ((s % all) + all) % all;
      const back = s >= run + round;
      if (back) s -= run + round;
      const gone = Math.min(s, run),
        p = L.at(back ? L.L - A - gone : A + gone),
        q = back ? L.L - A - gone : A + gone,
        d = L.dir(Math.max(0.05, Math.min(L.L - 0.05, q)), 0.05).map((v) => (back ? -v : v)),
        r = [-d[1], d[0]], // on the right
        a = Math.max(0, s - run) / W,
        [sin, cos] = [Math.sin(a), Math.cos(a)];
      return [
        p[0] + (d[0] * sin + r[0] * cos) * W,
        p[1] + (d[1] * sin + r[1] * cos) * W,
        Math.atan2(d[0] * cos - r[0] * sin, d[1] * cos - r[1] * sin),
      ];
    };
  return { at, length: 2 * (run + round), run: L.L };
}

export function survey(town: Town): Survey {
  const { cells, grid, land } = town,
    kind = (i: number) => (i < 0 ? '' : (cells[i]?.kind ?? '')),
    homes_ = new Set(VHOMES),
    wet = new Set(VWATER),
    wonders = new Map<string, number>();
  const looks = cells.map((cell, i) => {
    const near = grid[i].near,
      homes = near.filter((j) => homes_.has(kind(j))).length;
    if (!cell && land.kind[i] !== 'flat') return land.kind[i] === 'peak' ? 'vcrag' : 'vstream';
    if (!cell) return homes >= 2 ? 'vstreet' : homes || near.some((j) => kind(j)) ? 'vedge' : 'vempty';
    return (
      ({ rail: 'vroad', station: 'vstation', trestle: 'vstream' } as Record<string, string>)[cell.kind] ?? cell.kind
    );
  });
  for (const [kind, then] of Object.entries(PAIRS)) {
    const alone = [...looks];
    for (const group of town.groups((_, i) => alone[i] === kind, 2))
      group.sort((a, b) => town.since[a] - town.since[b]).forEach((i, k) => k % 2 && (looks[i] = then));
  }
  const first = (id: string, test: (c: Cell, i: number) => unknown) => {
    const i = cells.findIndex((c, k) => c && test(c, k));
    if (i >= 0) wonders.set(id, i);
  };
  looks.forEach((look, i) => IDS.has(look) && !wonders.has(look) && wonders.set(look, i));
  first(
    'vwater',
    (c, i) =>
      c.kind === 'vbanyan' && grid[i].near.some((j) => j >= 0 && (wet.has(kind(j)) || land.kind[j] === 'river')),
  );
  first('vfeast', (c, i) => c.kind === 'vbanhchung' && grid[i].near.filter((j) => homes_.has(kind(j))).length >= 2);
  const fields = town.groups((c) => c?.kind === 'vpaddy'),
    hedges = town.groups((c, i) => c?.kind === 'vbamboo' && grid[i].near.includes(-1)),
    lamps = town.groups((c) => c?.kind === 'vlantern');
  if (fields[0]) wonders.set('vrice', fields[0][0]);
  if (hedges[0]) wonders.set('vhedge', hedges[0][0]);
  first('vhome', (c, i) => c.kind === 'station' && grid[i].near.some((j) => homes_.has(kind(j))));
  if (town.done) wonders.set('vmidnight', 0);
  return {
    looks,
    wonders,
    rinks: [],
    forests: hedges,
    lamps,
    homes: cells.flatMap((c, i) => (homes_.has(c?.kind ?? '') ? [i] : [])),
    track: roads(town),
    lines: [], // nothing runs on rails here
  };
}
const SOULS: Record<string, number> = {
  vhouse: 4,
  vdinh: 2,
  vbanyan: 2,
  vgarden: 5,
  vmarket: 6,
  vred: 5,
  vteahouse: 2,
  vpagoda: 2,
  vhillhouse: 3,
  vstilts: 4,
  station: 2,
  vfloating: 5,
  vbuffalo: 1,
  vducks: 1,
};
export const population = (town: Town) =>
  town.cells.reduce((s, c) => s + (c ? (SOULS[c.kind] ?? 0) * (c.kind === 'vhouse' ? c.n : 1) : 0), 0);

// The hour it is in the village: 1 before anything is built, and 24 once everything is.
export const hourOf = (town: Town) => (town.done ? 24 : Math.min(23.9, 1 + town.day));
// What goes on at which hour, and for how long. Each needs something to have been built.
export type Doing =
  'fire' | 'setup' | 'busy' | 'couplets' | 'sweep' | 'hang' | 'meal' | 'lion' | 'families' | 'incense' | 'crackers';
const DAY: [Doing, from: number, before: number, needs: string[]][] = [
  ['fire', 1, 4, ['vbanhchung']],
  ['setup', 4, 7, ['vmarket']],
  ['busy', 7, 13, ['vmarket']],
  ['couplets', 7, 10, ['vmarket']],
  ['sweep', 10, 13, ['vhouse', 'vgarden', 'vred']],
  ['hang', 10, 13, ['vred', 'vlantern']],
  ['meal', 13, 16, ['vhouse', 'vgarden', 'vred']],
  ['lion', 16, 19, ['vdinh', 'vbanyan']],
  ['families', 19, 22, ['vdinh', 'vbanyan', 'vpagoda']],
  ['incense', 22, 25, ['vpagoda', 'vdinh', 'vbanyan', 'vhouse', 'vgarden', 'vred']],
  ['crackers', 22, 25, ['vhouse', 'vgarden', 'vred', 'vgate']],
];
// Each thing that is going on, and the plots where it does.
export function doings(hour: number, kinds: (string | null | undefined)[]): Map<Doing, number[]> {
  const out = new Map<Doing, number[]>();
  for (const [what, from, before, needs] of DAY) {
    if (hour < from || hour >= before) continue;
    const where = kinds.flatMap((k, i) => (k && needs.includes(k) ? [i] : []));
    if (where.length)
      out.set(
        what,
        where.sort((a, b) => needs.indexOf(kinds[a]!) - needs.indexOf(kinds[b]!) || a - b),
      );
  }
  return out;
}
export const fieldsOf = (town: Town) => town.cells.flatMap((c, i) => (FIELDS.has(c?.kind ?? '') ? [i] : []));

// Names. The link holds only a number, so these lists are never to be reordered or resized once a village has been sent.
// The thousands say which language it was rolled in, because a name is kept as it was written.
const NAMES: [string[], string[], join: string][] = [
  [
    ['Bamboo', 'Lotus', 'Heron', 'Kumquat', 'Banyan', 'Peach', 'Paddy', 'Lantern', 'Buffalo', 'Jasmine'],
    ['Lane', 'Hamlet', 'Bend', 'Landing', 'Green', 'Gate', 'Corner', 'Bank', 'Well', 'Row'],
    ' ',
  ],
  [
    ['柳', '桃', '荷', '竹', '梅', '杏', '云', '石', '金', '福'],
    ['溪村', '林村', '湾村', '塘村', '桥村', '坪村', '家庄', '水寨', '岭村', '园村'],
    '',
  ],
  [
    ['Làng', 'Xóm', 'Thôn', 'Ấp'],
    [
      'Sen',
      'Tre',
      'Đào',
      'Mai',
      'Đa',
      'Gạo',
      'Nếp',
      'Trầu',
      'Bưởi',
      'Vạn Phúc',
      'An Lạc',
      'Yên Bình',
      'Đông Hồ',
      'Hạ Mây',
      'Thượng Cát',
      'Mỹ Lộc',
      'Phú Quý',
      'Tân Xuân',
      'Giếng Ngọc',
      'Bến Nước',
    ],
    ' ',
  ],
];
export function call(x: number, tongue: number) {
  const [a, b] = NAMES[tongue];
  return tongue * 1000 + Math.floor(x * a.length * b.length);
}
export function syllables(called: number): string[] {
  const [a, b] = NAMES[Math.floor(called / 1000)] ?? NAMES[0],
    n = (called % 1000) % (a.length * b.length);
  return [a[n % a.length], b[Math.floor(n / a.length)]];
}
export const nameOf = (called: number) => syllables(called).join((NAMES[Math.floor(called / 1000)] ?? NAMES[0])[2]);
