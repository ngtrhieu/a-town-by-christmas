// The rules of the second edition, A Village by Midnight. A prototype: see the pull request it came with.
// The same five places in your hand hold other things: a house, a tree, a paddy, a lantern and a road.
import { about } from './about.ts';
import type { Survey, Thing, Town, Cell, Wonder } from '../../shared/town.ts';
import { hypot } from '../../shared/exact.ts';
import { RAIL } from '../../shared/town.ts';
import type { Rules, Sketch } from '../../shared/edition.ts';
import type { Ground } from '../../shared/land.ts';
import { line } from '../../shared/land.ts';
import type { V2 } from '../../shared/grid.ts';
import type { Track } from '../../shared/rail.ts';

// What a plot becomes: what is there, and then each material in turn. A name is what it turns into, and a number the reason why it won't.
// Nothing turns into more of the same: a second house is a courtyard, and a second lantern is somebody who makes them.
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
    vhouse: ['vcourt', 'vgarden', 'vmarket', 'vred', 'station'],
    vcourt: ['vdinh', 'vgarden', 'vmarket', 'vred', 'station'],
    vdinh: [YARD, 'vbanyan', 'vwrestle', 'vstage', 'vchess'],
    vbanyan: [YARD, ROOTS, 'vwrestle', 'vstage', 'vchess'],
    vgarden: ['vwedding', 'vsilk', 'vmarket', 'vred', AROUND],
    vmarket: ['vprints', 'vflowermarket', 'vricepaper', 'vnightmarket', AROUND],
    vred: ['vprints', 'vscholar', 'vmarket', 'vwedding', AROUND],
    vbamboo: ['vteahouse', 'vpeach', 'vbuffalo', 'vneu', 'vavenue'],
    vteahouse: [YARD, 'vgarden', 'vricepaper', 'vbaichoi', 'station'],
    vpeach: ['vgarden', 'vkumquat', 'vflowermarket', 'vbuds', 'vavenue'],
    vkumquat: ['vwedding', ROOTS, 'vflowermarket', 'vbuds', AROUND],
    vbuds: ['vscholar', ROOTS, ROOTS, BRIGHT, AROUND],
    vbuffalo: [ROOTS, ROOTS, 'vplough', ROOTS, 'vavenue'],
    vneu: ['vlion', 'vincense', 'vbanhchung', BRIGHT, AROUND],
    vpaddy: ['vducks', 'vlotus', 'vpond', 'vpuppets', 'vcauseway'],
    vpond: ['vkiln', 'vlotus', 'vwell', 'vwish', SINK],
    vducks: ['vkiln', 'vstorks', 'vwell', 'vpuppets', SINK],
    vlotus: ['vonepillar', 'vstorks', 'vturtle', 'vwish', SINK],
    vpuppets: ['vstage', 'vlotus', 'vturtle', 'vwish', SINK],
    vwish: ['vonepillar', WET, WET, BRIGHT, SINK],
    vwell: ['vteahouse', 'vgarden', WET, 'vwish', AROUND],
    vlantern: ['vpagoda', 'vneu', 'vbanhchung', 'vstars', 'vlightroad'],
    vstars: ['vpagoda', 'vneu', 'vbanhchung', 'vgoat', 'vlightroad'],
    vgoat: ['vlion', 'vcatchgoat', 'vbanhchung', 'vdragon', AROUND],
    vpagoda: ['vtower', YARD, 'vonepillar', 'vbell', AROUND],
    vbanhchung: ['vkiln', BRIGHT, 'vricepaper', BRIGHT, AROUND],
    rail: ['station', 'vavenue', 'vcauseway', 'vlightroad', 'vgate'],
    station: [ROADSIDE, 'vflowerbikes', 'vpho', 'vpho', 'vbus'],
    vavenue: ['station', 'vflowerbikes', 'vcauseway', 'vlightroad', 'vgate'],
    vcauseway: ['vpho', 'vflowerbikes', ROADSIDE, 'vlightroad', SINK],
    vlightroad: ['vpho', 'vflowerbikes', ROADSIDE, BRIGHT, 'vgate'],
    vgate: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
    vpho: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
    vbus: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
    vflowerbikes: [ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE, ROADSIDE],
    vwrestle: [YARD, YARD, YARD, YARD, AROUND],
    vstage: [YARD, YARD, YARD, YARD, AROUND],
    vchess: [YARD, YARD, YARD, YARD, AROUND],
    vprints: [YARD, YARD, YARD, YARD, AROUND],
    vflowermarket: [YARD, YARD, YARD, YARD, AROUND],
    vricepaper: [YARD, YARD, YARD, YARD, AROUND],
    vnightmarket: [YARD, YARD, YARD, YARD, AROUND],
    vscholar: [YARD, YARD, YARD, YARD, AROUND],
    vsilk: [YARD, YARD, YARD, YARD, AROUND],
    vbaichoi: [YARD, YARD, YARD, YARD, AROUND],
    vincense: [YARD, YARD, YARD, YARD, AROUND],
    vkiln: [YARD, YARD, YARD, YARD, AROUND],
    vtower: [YARD, YARD, YARD, YARD, AROUND],
    vbell: [YARD, YARD, YARD, YARD, AROUND],
    vwedding: [YARD, YARD, YARD, YARD, AROUND],
    vcatchgoat: [YARD, YARD, YARD, YARD, AROUND],
    vplough: [ROOTS, ROOTS, ROOTS, ROOTS, AROUND],
    vlion: [BRIGHT, BRIGHT, BRIGHT, BRIGHT, AROUND],
    vdragon: [BRIGHT, BRIGHT, BRIGHT, BRIGHT, AROUND],
    vonepillar: [WET, WET, WET, WET, SINK],
    vstorks: [WET, WET, WET, WET, SINK],
    vturtle: [WET, WET, WET, WET, SINK],
  },
  peak: {
    '': ['vhillhouse', 'vhillwood', 'vterrace', 'vsteps', CLIMB],
    vhillhouse: ['vcloud', 'vtea', 'vstillyard', 'vhilltemple', CLIMB],
    vhillwood: ['vrong', 'vplum', 'vbuckwheat', 'vgongs', CLIMB],
    vterrace: ['vhillmarket', 'vtea', 'vgolden', 'vnemcon', CLIMB],
    vsteps: ['vhilltemple', 'vplum', 'vbuckwheat', 'vskylanterns', CLIMB],
    vgolden: ['vhillmarket', HILL, 'vstillyard', 'vnemcon', CLIMB],
    vtea: ['vcloud', 'vplum', 'vbuckwheat', HILL, CLIMB],
    vbuckwheat: ['vhillmarket', HILL, HILL, 'vnemcon', CLIMB],
    vplum: ['vcloud', HILL, HILL, 'vskylanterns', CLIMB],
    vhillmarket: ['vcloud', HILL, 'vstillyard', 'vgongs', CLIMB],
    vcloud: [HILL, HILL, 'vstillyard', 'vskylanterns', CLIMB],
    vrong: [HILL, HILL, 'vstillyard', 'vgongs', CLIMB],
    vhilltemple: [HILL, 'vplum', HILL, 'vskylanterns', CLIMB],
    vnemcon: [HILL, HILL, HILL, 'vgongs', CLIMB],
    vstillyard: [HILL, HILL, HILL, 'vgongs', CLIMB],
    vgongs: [HILL, HILL, HILL, HILL, CLIMB],
    vskylanterns: [HILL, HILL, HILL, HILL, CLIMB],
  },
  river: {
    '': ['vstilts', 'vbamboobridge', 'vnets', 'vriverlanterns', 'trestle'],
    vstilts: ['vferry', 'vbaskets', 'vfloating', 'vlampfishing', SPAN],
    vbamboobridge: ['vtiledbridge', 'vmonkeybridge', 'vwaterwheel', 'vlanternbridge', SPAN],
    vnets: ['vfloating', 'vbaskets', 'vduckboat', 'vlampfishing', SPAN],
    vriverlanterns: ['vquanho', 'vflowerboat', 'vcarp', 'vdragonboat', SPAN],
    vferry: ['vfloating', 'vflowerboat', 'vduckboat', 'vquanho', SPAN],
    vduckboat: ['vfloating', RIVER, RIVER, 'vlampfishing', SPAN],
    vbaskets: ['vfloating', RIVER, RIVER, 'vlampfishing', SPAN],
    vfloating: [RIVER, 'vflowerboat', RIVER, 'vquanho', SPAN],
    vlampfishing: [RIVER, RIVER, 'vcarp', RIVER, SPAN],
    vmonkeybridge: ['vtiledbridge', RIVER, 'vwaterwheel', 'vlanternbridge', SPAN],
    vwaterwheel: ['vtiledbridge', RIVER, RIVER, RIVER, SPAN],
    vtiledbridge: [RIVER, RIVER, RIVER, 'vlanternbridge', SPAN],
    vflowerboat: [RIVER, RIVER, RIVER, 'vdragonboat', SPAN],
    vquanho: [RIVER, RIVER, RIVER, 'vdragonboat', SPAN],
    vcarp: [RIVER, RIVER, RIVER, 'vdragonboat', SPAN],
    vdragonboat: [RIVER, RIVER, RIVER, 'vrace', SPAN],
    vlanternbridge: [RIVER, RIVER, RIVER, RIVER, SPAN],
    vrace: [RIVER, RIVER, RIVER, RIVER, SPAN],
    trestle: [TRACK, TRACK, TRACK, TRACK, TRACK],
  },
};
export const ROADS = new Set([
  'rail',
  'station',
  'vpho',
  'vbus',
  'vflowerbikes',
  'vavenue',
  'vcauseway',
  'vlightroad',
  'vgate',
  'trestle',
]);
export const VHOMES = [
  'vhouse',
  'vcourt',
  'vdinh',
  'vbanyan',
  'vgarden',
  'vmarket',
  'vred',
  'vteahouse',
  'vpagoda',
  'vhillhouse',
  'vstilts',
  'vprints',
  'vscholar',
  'vsilk',
  'vcloud',
  'vrong',
  'vwedding',
];
// Where somebody gets down who has come home by road.
export const STOPS = new Set(['station', 'vpho', 'vbus']);
export const VWATER = [
  'vpaddy',
  'vpond',
  'vlotus',
  'vducks',
  'vpuppets',
  'vwish',
  'vwell',
  'vonepillar',
  'vstorks',
  'vturtle',
];
export const STEPPED = new Set(['vterrace', 'vgolden']);
// What stands on the hill and has a door to go to. Rice has none, and neither have the woods.
const stands = (c: Cell | null) => !!c && !STEPPED.has(c.kind) && c.kind !== 'vhillwood';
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
export const FIELDS = new Set(['vpaddy', 'vbuffalo', 'vducks', 'vcauseway', 'vterrace', 'vgolden', 'vplough']);

const cellAfter = (now: Thing | null | undefined, mat: number, land: Ground) =>
  now === undefined ? undefined : MIXES[land][now?.kind ?? '']?.[mat];
export function after(town: Town, cell: number, mat: number): Thing | null {
  const now = town.cells[cell],
    next = cellAfter(now, mat, town.land.kind[cell]);
  if (typeof next !== 'string') return null;
  return { kind: next, n: 1, ...(ROADS.has(next) && { rail: 1 }) };
}
export function why(town: Town, cell: number, mat: number) {
  const next = cellAfter(town.cells[cell], mat, town.land.kind[cell]);
  return typeof next === 'number' ? WHY[next] : null;
}

const RIDDLES: Record<string, string> = {
  vdinh: 'House upon house upon house, and the whole village has somewhere to meet.',
  vwater: 'Plant a tree at the communal house, with water next door.',
  vmarket: 'Bring a field of rice to somebody’s house, and everybody comes to buy.',
  vpagoda: 'Begin with a light, and build the house around it.',
  vred: 'Hang a lantern on a house, and the couplets go up beside it.',
  vhedge: 'Three plots of bamboo side by side, along the edge of the world.',
  vrice: 'Three paddies side by side will feed everybody.',
  vbuffalo: 'Put a paddy under the bamboo. Somebody comes to graze.',
  vbuds: 'Tree upon tree makes a peach. Now hang something bright on it.',
  vkumquat: 'Tree upon tree upon tree, and the last one is full of gold.',
  vneu: 'A lantern at the top of a bamboo keeps the spirits out.',
  vbanhchung: 'Put rice on the fire, and sit up with it all night.',
  vfeast: 'Keep the bánh chưng fire between two houses, and call everybody in.',
  vgoat: 'Lantern upon lantern upon lantern, until it grows horns.',
  vlotus: 'Plant something green in the water.',
  vpuppets: 'Light up a paddy, and the water becomes a stage.',
  vwish: 'Dig the paddy deeper, then set a light on the pond.',
  vhome: 'Build beside the road, next door to somebody’s house. That is where they get down.',
  vgate: 'Road upon road. Everybody comes in this way.',
  vgolden: 'A paddy on the hill, and another one above it.',
  vhilltemple: 'Put a light in a house on the hill, and climb up to it.',
  vtiledbridge: 'Bamboo across the river, and then a roof over it.',
  vfloating: 'A house on the river, with something to sell from the field.',
  vstage: 'The communal house has a yard. Light it, and somebody starts to sing.',
  vwrestle: 'Once the rice is in, the strong ones meet at the communal house.',
  vchess: 'Lay a road through the yard of the communal house, and the people become the pieces.',
  vscholar: 'Red doors, and a tree to sit under. He writes whatever you wish for.',
  vprints: 'Another house behind the red doors, full of pigs and roosters on paper.',
  vsilk: 'Give the garden one more tree. The silkworms will do the rest.',
  vflowermarket: 'Carry a tree to the market. Everybody else had the same idea.',
  vnightmarket: 'The market does not want to go home. Hang up a light.',
  vricepaper: 'More rice than the market can sell? Roll it thin and dry it in the sun.',
  vbaichoi: 'A teahouse in the bamboo, and a lantern for a late game of cards.',
  vincense: 'Put up a Tết pole, then split more bamboo, dip it in red and dry it.',
  vplough: 'The buffalo is under the bamboo already. Give it another paddy to plough.',
  vkiln: 'Dig a pond for the clay, then build a house for the fire.',
  vonepillar: 'Build a house among the lotus. It will stand on one leg.',
  vstorks: 'Plant a tree among the lotus, and wait for the white birds.',
  vtower: 'The pagoda wants to see further. Build on it.',
  vbell: 'Hang one more light at the pagoda, and wake everybody gently.',
  vlion: 'Build on the goat lantern, and somebody brings out a lion that can jump.',
  vdragon: 'Three lanterns make a goat. A fourth needs twelve people to carry it.',
  vpho: 'A house by the road sells tea. Bring it some rice, and it sells breakfast.',
  vbus: 'A house by the road, and then more road. Mind the peach tree on the roof.',
  vcross: 'Four roads meet, and nobody is in a hurry.',
  vbanks: 'A bridge for the road, with somebody’s house at both ends of it.',
  vcloud: 'A house on the hill, and another house. In the morning they float.',
  vrong: 'Build a house among the trees on the hill. Its roof wants to be taller than they are.',
  vnemcon: 'Light up the rice on the hill, and everybody throws a ball through the hoop.',
  vwaterwheel: 'Bamboo across the river, then a paddy that is thirsty.',
  vmonkeybridge: 'One bamboo across the river, one more to hold on to. Good luck.',
  vbaskets: 'Nets in the river, and bamboo to weave. The boats come out round.',
  vcarp: 'Lights on the river, then something from the paddy to let go.',
  vrace: 'Light upon light upon light on the river, until the boats start to race.',
  vwedding: 'Red doors, and one more lantern. Tonight somebody is getting married.',
  vcatchgoat: 'Three lanterns make a goat. Give it a tree to hide behind, and try to catch it with your eyes shut.',
  vflowerbikes: 'Trees beside the road, then more trees, until somebody has to take the flowers home by bicycle.',
  vplum: 'Tree upon tree on the hill, until the whole slope turns white.',
  vhillmarket: 'Give the rice on the hill a house, and people walk half the night to come and buy.',
  vgongs: 'Take a light into the trees on the hill, and wait for the gongs.',
  vflowerboat: 'Lights on the river, then a tree. The flowers for the New Year come by water.',
  vquanho: 'Lights on the river, then somebody’s house, and a song goes back and forth across the water.',
  vmidnight: 'Be there when the last hour is over.',
};
export const VWONDERS: Wonder[] = about.stamps.map(([id, name]) => ({ id, name, hint: RIDDLES[id] }));
const IDS = new Set(VWONDERS.map((w) => w.id));
// What a second, third or fourth of the same kind becomes beside the first. The oldest stays what it is. Drawn in villagebeside.ts.
export const TOGETHER: Record<string, string[]> = {
  vlantern: ['vdrums', 'vkeoquan'],
  vstars: ['vcarplantern'],
  vpeach: ['vflowers', 'vmai'],
  vneu: ['vswing', 'vpots'],
  vpaddy: ['vscarecrow', 'vharvest'],
  vbamboo: ['vhammock', 'vbasketry'],
  vpond: ['vfishing', 'vhyacinth'],
  vlotus: ['vlotusboat'],
  vgarden: ['vgourds', 'vbees'],
  vteahouse: ['vbirdcages'],
  vmarket: ['vwares'],
  vbanhchung: ['vwrapping'],
  vhillhouse: ['vweaving'],
  vhillwood: ['vban'],
  vtea: ['vpickers'],
  vstilts: ['vfishfarm'],
};

// How the road lies in each plot. It never has to lead anywhere: it joins the road next door if there is one, turns in at somebody's gate, a market or a
// field if there is one of those, and otherwise just goes across and peters out in the grass.
// It never leaves the village: on the edge it bends round instead. At the foot of the hill it turns in, and steps go on up from there, above all to
// whatever has been built; a road that only passes by gets a turning to it.
const DOORS = new Set([
  ...[
    'vhouse',
    'vcourt',
    'vred',
    'vgarden',
    'vteahouse',
    'vmarket',
    'vdinh',
    'vbanyan',
    'vpagoda',
    'vwell',
    'vbanhchung',
  ],
  ...[
    'vpuppets',
    'vgoat',
    'vcatchgoat',
    'vstars',
    'vwedding',
    'vbaichoi',
    'vbell',
    'vchess',
    'vflowermarket',
    'vincense',
  ],
  ...['vkiln', 'vlion', 'vnightmarket', 'vonepillar', 'vprints', 'vricepaper', 'vscholar', 'vsilk', 'vstage', 'vtower'],
  ...['vwrestle', 'vducks'],
]);
const GATES = new Set([...DOORS, 'vbuffalo', 'vpaddy', 'vplough']); // Road with nothing beside it but trees or lanterns, and so with room for a turning.
const PLAIN = new Set(['rail', 'vavenue', 'vlightroad']);
export function roads(town: Town): Track {
  const { grid, cells, land } = town,
    out: Track = new Map(),
    all = new Map<number, number[]>(),
    climbed = new Set<number>(), // one way up to each plot of the hill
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
        // one way up the hill from here is enough, and rather to something than to nothing
        hill = (s: number) => {
          const j = near[s];
          if (j < 0 || land.kind[j] !== 'peak') return 0;
          if (climbed.has(j) || (j === land.source && !cells[j]) || sides.some((t) => land.kind[near[t]] === 'peak'))
            return -5;
          return stands(cells[j]) ? 4 : 3;
        },
        like = (s: number) =>
          hill(s) +
          (gates.includes(s) ? 2 : 0) +
          (level.includes(s) ? 1 : 0) +
          (sides.length && (s - sides[0]) % 2 === 0 ? 1.5 : 0) -
          (near[s] < 0 ? 9 : 0);
      while (sides.length < 2)
        sides.push([0, 1, 2, 3].filter((s) => !sides.includes(s)).sort((a, b) => like(b) - like(a) || a - b)[0]);
      sides.sort((a, b) => a - b);
    }
    for (const s of sides) if (land.kind[near[s]] === 'peak') climbed.add(near[s]);
    all.set(i, sides);
  });
  for (const j of land.peaks) {
    if (!stands(cells[j])) continue;
    const by = grid[j].near.flatMap((i) => (all.has(i) && land.kind[i] === 'flat' ? [i] : [])).sort((a, b) => a - b),
      to = (i: number) => grid[i].near.indexOf(j);
    if (by.some((i) => all.get(i)!.includes(to(i)))) continue;
    const i = by.find((i) => all.get(i)!.length === 2 && PLAIN.has(cells[i]!.kind));
    if (i !== undefined)
      all.set(
        i,
        [...all.get(i)!, to(i)].sort((a, b) => a - b),
      );
  }
  all.forEach((sides, i) => {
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
// Where the roads go. Every end of one arrives at something: more road, somebody's door, the top of a path up the hill, or else a small place of its own.
export type Place =
  | 'altar'
  | 'well'
  | 'rest'
  | 'banyan' // wherever there is nothing else
  | 'landing' // at the river
  | 'washing' // at a pond
  | 'hut'
  | 'drying' // at a field
  | 'shrine'
  | 'lookout'
  | 'spring'; // up on the hill
export interface Arrivals {
  doors: Map<number, { road: number; side: number }>; // which side of a building its door is on, and the road that it looks out on
  climbs: { road: number; side: number; way: number[]; goal: number; top: Place | null }[]; // over which plots, to which one
  ends: { road: number; side: number; place: Place }[];
}
const known = new WeakMap<Survey, Arrivals>();
export function arrivals(town: Town): Arrivals {
  const was = known.get(town.look);
  if (was) return was;
  const { grid, cells, land } = town,
    { track } = town.look,
    kind = (i: number) => (i < 0 ? '' : (cells[i]?.kind ?? '')),
    back = (i: number, j: number) => grid[j].near.indexOf(i),
    banks = (i: number, s: number) => land.kind[i] !== 'river' || track.get(i)!.sides.includes(s),
    out: Arrivals = { doors: new Map(), climbs: [], ends: [] },
    water = new Set(VWATER);
  cells.forEach((c, j) => {
    if (!c || land.kind[j] !== 'flat' || !DOORS.has(c.kind)) return;
    const { near } = grid[j];
    if (water.has(c.kind) && near.some((k) => water.has(kind(k)))) return; // it looks out over the water
    const by = [0, 1, 2, 3].filter((s) => near[s] >= 0 && track.has(near[s]) && banks(near[s], back(j, near[s]))),
      side = by.find((s) => track.get(near[s])!.sides.includes(back(j, near[s]))) ?? by[0];
    if (side !== undefined) out.doors.set(j, { road: near[side], side });
  });
  const left: { road: number; side: number; n: number }[] = [],
    up: typeof left = [],
    used = new Set<number>();
  for (const [road, { sides }] of track)
    sides.forEach((side, n) => {
      const j = grid[road].near[side];
      if (j >= 0 && track.get(j)?.sides.includes(back(road, j))) return;
      if (out.doors.get(j)?.road === road) return;
      if (j < 0 || land.kind[j] !== 'peak') left.push({ road, side, n });
      else if (stands(cells[j]) && !used.has(j)) {
        used.add(j);
        out.climbs.push({ road, side, way: [], goal: j, top: null });
      } else up.push({ road, side, n });
    });
  for (const { road, side, n } of up) {
    const j = grid[road].near[side];
    if (cells[j] || used.has(j) || j === land.source) {
      left.push({ road, side, n });
      continue;
    }
    // over empty plots to the nearest thing that no other path goes to, but not over the crag or through the spring
    const from = new Map([[j, -1]]);
    let goal = -1;
    for (const [p] of from) {
      if (goal >= 0) break;
      if (p === land.peaks[0]) continue;
      for (const q of grid[p].near) {
        if (q < 0 || land.kind[q] !== 'peak' || from.has(q) || used.has(q)) continue;
        if (!stands(cells[q]) && (cells[q] || q === land.source || q === land.peaks[0])) continue;
        from.set(q, p);
        if (stands(cells[q])) {
          goal = q;
          break;
        }
      }
    }
    const way: number[] = [];
    for (let p = goal < 0 ? j : from.get(goal)!; p >= 0; p = from.get(p)!) way.unshift(p);
    for (const p of [...way, goal]) used.add(p);
    const tops: Place[] = ['shrine', 'lookout', 'spring'];
    out.climbs.push({ road, side, way, goal, top: goal < 0 ? tops[(cells[road]!.v ?? 0) % 3] : null });
  }
  for (const { road, side, n } of left) {
    const j = grid[road].near[side],
      k = (cells[road]!.v ?? 0) * 2 + n;
    // on the far side of a bridge there is only room where nothing stands
    if (land.kind[road] === 'river' && j >= 0 && (cells[j] || land.kind[j] !== 'flat')) continue;
    const some: Place[] = FIELDS.has(kind(j))
      ? ['hut', 'drying']
      : water.has(kind(j))
        ? ['washing']
        : j >= 0 && land.kind[j] === 'river'
          ? ['landing']
          : ['altar', 'well', 'rest', 'banyan'];
    out.ends.push({ road, side, place: some[k % some.length] });
  }
  known.set(town.look, out);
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
  for (const [kind, then] of Object.entries(TOGETHER)) {
    const set = [kind, ...then],
      alone = [...looks];
    for (const group of town.groups((_, i) => alone[i] === kind, 2))
      group.sort((a, b) => town.since[a] - town.since[b]).forEach((i, k) => (looks[i] = set[k % set.length]));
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
  first('vhome', (c, i) => STOPS.has(c.kind) && grid[i].near.some((j) => homes_.has(kind(j))));
  if (town.done) wonders.set('vmidnight', 0);
  const track = roads(town),
    road = (i: number) => i >= 0 && !!cells[i]?.rail;
  first('vcross', (c, i) => c.kind === 'rail' && grid[i].near.every(road));
  first(
    'vbanks',
    (c, i) => c.kind === 'trestle' && track.get(i)!.sides.every((s) => homes_.has(kind(grid[i].near[s]))),
  );
  return {
    looks,
    wonders,
    rinks: [],
    forests: hedges,
    lamps,
    homes: cells.flatMap((c, i) => (homes_.has(c?.kind ?? '') ? [i] : [])),
    track,
    lines: [], // nothing runs on rails here
  };
}
const SOULS: Record<string, number> = {
  vhouse: 4,
  vcourt: 9,
  vstars: 1,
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
  vstage: 5,
  vwrestle: 3,
  vchess: 8,
  vscholar: 3,
  vprints: 3,
  vsilk: 3,
  vflowermarket: 5,
  vnightmarket: 7,
  vricepaper: 2,
  vbaichoi: 5,
  vincense: 2,
  vplough: 1,
  vkiln: 2,
  vlion: 2,
  vdragon: 7,
  vpho: 4,
  vbus: 4,
  vcloud: 6,
  vrong: 5,
  vnemcon: 3,
  vbaskets: 3,
  vrace: 8,
  vwedding: 8,
  vcatchgoat: 5,
  vflowerbikes: 2,
  vhillmarket: 6,
  vgongs: 6,
  vstillyard: 2,
  vskylanterns: 3,
  vferry: 3,
  vduckboat: 1,
  vlampfishing: 2,
  vflowerboat: 3,
  vquanho: 5,
};
export const population = (town: Town) => town.cells.reduce((s, c) => s + (c ? (SOULS[c.kind] ?? 0) : 0), 0);

// The hour it is in the village: 0 before anything is built, half an hour later after every build, and 24 once everything is there.
export const hourOf = (town: Town) => town.day;
// What goes on at which hour, and for how long: eight bands of three hours, and the last one is still going on at midnight. Each needs something to have been built.
export type Doing =
  'fire' | 'setup' | 'busy' | 'couplets' | 'sweep' | 'hang' | 'meal' | 'lion' | 'families' | 'incense' | 'crackers';
const DAY: [Doing, from: number, before: number, needs: string[]][] = [
  ['fire', 0, 3, ['vbanhchung']],
  ['setup', 3, 6, ['vmarket', 'vflowermarket']],
  ['busy', 6, 12, ['vmarket', 'vflowermarket']],
  ['couplets', 6, 9, ['vmarket']],
  ['sweep', 9, 12, ['vhouse', 'vcourt', 'vred']],
  ['hang', 9, 12, ['vred', 'vlantern', 'vstars']],
  ['meal', 12, 15, ['vhouse', 'vcourt', 'vred']],
  ['lion', 15, 18, ['vdinh', 'vbanyan', 'vstage', 'vwrestle', 'vchess']],
  ['families', 18, 21, ['vdinh', 'vbanyan', 'vpagoda', 'vtower', 'vbell', 'vnightmarket']],
  [
    'incense',
    21,
    25,
    ['vpagoda', 'vtower', 'vbell', 'vonepillar', 'vdinh', 'vbanyan', 'vhouse', 'vcourt', 'vgarden', 'vred'],
  ],
  ['crackers', 21, 25, ['vhouse', 'vcourt', 'vgarden', 'vred', 'vgate']],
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

// For a village nobody planned.
function plan({ land }: Town, { grid, line, halt, todo }: Sketch) {
  // a communal house with its banyan and its water in the middle, and a fire next to somebody's house
  const spare = grid
      .map((_, i) => i)
      .filter((i) => land.kind[i] === 'flat' && !line.includes(i))
      .sort((p, q) => hypot(...grid[p].c) - hypot(...grid[q].c)),
    beside = (i: number, not: number[] = []) => grid[i].near.find((j) => spare.includes(j) && !not.includes(j)),
    a = spare.find((i) => grid[i].near.filter((j) => spare.includes(j)).length > 1) ?? spare[0],
    b = beside(a) ?? spare[1],
    c = beside(a, [b]) ?? spare[2],
    gate = line.find((i) => i !== halt && land.kind[i] === 'flat'),
    home = beside(halt, [a, b, c]); // somebody to come home to, next door to where the cart stops
  line.push(a, b, c);
  todo.unshift([a, 0], [a, 0], [a, 0], [a, 1], [b, 2], [c, 3], [c, 2]);
  if (gate !== undefined) todo.push([gate, RAIL]);
  if (home !== undefined) {
    line.push(home);
    todo.push([home, 0]);
  }
  return { start: 2, every: 2 };
}
export const RULES: Rules = {
  wonders: VWONDERS,
  after,
  why,
  survey,
  population,
  numbered: true, // the next house never looks like the last
  names: 65536, // the number says the language too
  call,
  recall(x, was, lang) {
    const next = call(x % 1, lang);
    return next === was ? call((x + 0.3) % 1, lang) : next;
  },
  syllables,
  nameOf,
  plan,
};
