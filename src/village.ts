// The rules of the second edition, A Village by Midnight. A prototype: see the pull request it came with.
// The same five places in your hand hold other things: a house, a tree, a paddy, a lantern and a road.
import { tiles, routes } from './rail.ts';
import type { Survey, Thing, Town, Cell, Wonder } from './town.ts';
import type { Ground } from './land.ts';
import type { Route, Track } from './rail.ts';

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
const ROADS = new Set(['rail', 'station', 'vavenue', 'vcauseway', 'vlightroad', 'vgate', 'trestle']);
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
const FIELDS = new Set(['vpaddy', 'vbuffalo', 'vducks', 'vcauseway', 'vterrace', 'vgolden']);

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
  ['vhome', 'Coming Home', 'Take the road from one end of the world to the other, with a house on the way.'],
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
  let track: Track = new Map(),
    lines: Route[] = [];
  if (cells.some((c) => c?.rail)) {
    track = tiles(town);
    lines = routes(town, track);
    const halt = lines.flatMap((l) => l.cells).find((i) => kind(i) === 'station');
    if (halt !== undefined) wonders.set('vhome', halt);
  }
  if (town.done) wonders.set('vmidnight', 0);
  return {
    looks,
    wonders,
    rinks: [],
    forests: hedges,
    lamps,
    homes: cells.flatMap((c, i) => (homes_.has(c?.kind ?? '') ? [i] : [])),
    track,
    lines,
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
