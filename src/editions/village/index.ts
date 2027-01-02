// What A Village by Midnight brings to the game. This is the only file of the village that anything outside its folder may ask for.
import './villagescenes.ts';
import './villagevaried.ts';
import './villagemore.ts';
import { register } from '../../shared/edition.ts';
import { rng } from '../../shared/grid.ts';
import { ANSWER, INDOORS, REACT } from '../../shared/life.ts';
import { MAT, rgb } from '../../shared/mesh.ts';
import { DAYS, HOMES, WATER } from '../../shared/town.ts';
import { about } from './about.ts';
import { arrivals, hourOf, patches, RULES, STEPPED, VHOMES, VWATER } from './village.ts';
import { borders } from './villagebeside.ts';
import { VANSWER, villageLife, VINDOORS, VREACT } from './villagelife.ts';
import { hourMood } from './villagelight.ts';
import { clump, lanes, villager } from './villagemodels.ts';
import { lookout, paths, ways } from './villageroads.ts';
import { SPRING_TUNE } from './villagesong.ts';
import { VHINTS, VILLAGE_VOICE } from './villagewords.ts';
import type { Clock, Edition, Scene } from '../../shared/edition.ts';
import type { Town } from '../../shared/town.ts';

for (const kind of VHOMES) HOMES.add(kind);
for (const kind of VWATER) WATER.add(kind);
Object.assign(REACT, VREACT);
Object.assign(ANSWER, VANSWER);
Object.assign(INDOORS, VINDOORS);

const clock: Clock = {
  // what the clock says: the first build is at 00:00, and the last one makes it midnight
  date(town) {
    const h = hourOf(town);
    if (town.done) return ["00:00, New Year's Day", {}];
    return ["{h}, New Year's Eve", { h: `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}` }];
  },
  // the village counts the hours to midnight
  left(more) {
    const n = Math.floor(more / 2); // two builds an hour
    if (!n) return [more ? 'Half an hour to midnight' : '', { n }];
    return [more % 2 ? '{n}½ hours to midnight' : n === 1 ? 'One hour to midnight' : '{n} hours to midnight', { n }];
  },
  brief: (more) => clock.left(more),
  light: (town) => hourOf(town) / DAYS,
  dark: (town) => hourMood(hourOf(town)).night > 0.3,
  lamps: (town) => Math.floor(hourOf(town)),
};
// What an open plot leaves lying about goes to one of its neighbours only.
const spare = ({ grid, cells, land, since }: Town, j: number) => {
  const free = grid[j].near.filter((n) => n >= 0 && !cells[n] && land.kind[n] === 'flat');
  return free[since[j] % free.length];
};
const scene: Scene = {
  light: (dusk) => hourMood(dusk * 24),
  starry: (light) => !!light && light.night > 0.6,
  moon: false, // the last night of the lunar month has none
  flurries: false, // so far south
  petals: ['#ffb3c6', '#ffd257', '#ff8fae', '#ffb3c6', '#ffd257', '#a9bf55'].map(rgb), // peach from the north, apricot from the south, and now and then a leaf of bamboo
  field: true,
  dust: [1, 0.72, 0.5],
  fireworks: (town) => (town.done ? [0, 0] : null), // at midnight the whole sky goes off, whatever the village has built
  rim: (b, r, x, z, y, full, size) => clump(b, r, x, z, y, full ? 0.42 + size * 0.3 : 0.62 + size * 0.5),
  bulb(b, lit) {
    // a little lantern for every hour
    b.cyl(0, -0.03, 0.1, 0.09, 0.09, 0.06, 10, '#d9a441', MAT.metal);
    b.ball(0, 0.0, 0.1, 0.2, lit ? '#ff5a34' : '#5a1f1c', lit ? MAT.bulb : MAT.bare, 0, 12, 0.86);
    b.cyl(0, -0.3, 0.1, 0.02, 0.045, 0.12, 6, '#d9a441');
  },
  tracks(b, town) {
    lanes(b, town);
    ways(b, town);
  },
  // whatever a door, a path or the end of a road depends on
  beside: ({ grid, cells, land }, i) => [
    grid[i].near.map((j) => cells[j]?.kind),
    grid[i].near.some((j) => land.kind[j] === 'peak') && land.peaks.map((j) => cells[j]?.kind),
  ],
  aim: lookout,
  runs: paths,
  grounds: () => ({ play: [], fetch: [], clear: new Set() }),
  woods: false,
  crowd: 2,
  folk: (k) => [`v${k % 14}`, (b) => villager(b, rng((k % 14) * 31 + 5))],
  patches, // steps of rice, on a hill
  cut: (kind) => STEPPED.has(kind!),
  side(town, i, s) {
    const j = town.grid[i].near[s],
      k = j < 0 ? null : (town.cells[j]?.kind ?? null);
    const door = arrivals(town).doors.get(i);
    return {
      ...(door && { road: door.side === s }), // the door is on the side of the road
      beside: j < 0 ? null : (k ?? (town.land.kind[j] === 'river' ? '~' : '')),
      ground: town.land.kind[i],
      mine: town.cells[i] || !k ? i < j : spare(town, j) === i, // open ground stays mostly open
      turn: i + j + (s % 2),
    };
  },
  borders,
};

export const VILLAGE: Edition = {
  ...about,
  finale: 'vmidnight',
  way: '',
  rules: RULES,
  voice: VILLAGE_VOICE,
  hints: VHINTS,
  lessons: { build: 'build.village', postcard: 'postcard.village' },
  clock,
  tune: SPRING_TUNE,
  card: { snow: false, back: '#a3211f', rays: '#b8322a', flecks: '255,205,105', edge: '#6d1517', word: '#e2a13f' },
  scene,
  populate: villageLife,
};
register(VILLAGE);
