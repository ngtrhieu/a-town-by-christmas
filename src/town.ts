// The rules. A town is a seed and a list of taps; everything else is worked out from those.
// Towns of the fourth edition still arrive by link, so where the fifth differs, both rules are kept. The first three are gone.
import { makeGrid, rng } from './grid.ts';
import { makeLand, way, curve } from './land.ts';
import { tiles, routes } from './rail.ts';
import { guest, village, welcome } from './guest.ts';
import { lang } from './words.ts';
import type { Grid } from './grid.ts';
import type { Ground, Land } from './land.ts';
import type { Route, Track } from './rail.ts';

export interface Thing {
  kind: string;
  n: number;
  rail?: number;
} // what stands in a plot, how many storeys of it, and how many layers of track
export interface Cell extends Thing {
  day: number;
  v?: number;
} // when it became that, and in a village how many of the same had been built before it
export type Tap = [cell: number, mat: number];
export type Group = number[]; // plots side by side
export interface Survey {
  looks: string[];
  wonders: Map<string, number>;
  rinks: Group[];
  forests: Group[];
  lamps: Group[];
  homes: number[];
  track: Track;
  lines: Route[];
}
export interface Wonder {
  id: string;
  name: string;
  hint: string;
}

export const DAYS = 24;
export const LATEST = 5; // the edition new towns of Christmas belong to
export const VILLAGE = 6; // and that of A Village by Midnight, whose rules are all in village.ts, which comes only when it is asked for (guest.ts)
export const RAIL = 4;
const HEADS = [
  ['Ginger', 'Chimney', 'Thimble', 'Button', 'Cobble', 'Mitten'],
  ['Pine', 'Holly', 'Spruce', 'Juniper', 'Bramble', 'Fern'],
  ['Frost', 'Silver', 'Winter', 'Icicle', 'Swan', 'Hush'],
  ['Lantern', 'Ember', 'Candle', 'Star', 'Glow', 'Amber'],
  ['Whistle', 'Signal', 'Steam', 'Copper', 'Junction', 'Piston'],
];
const TAILS = [
  ['wick', 'ton', 'bury', 'ham'],
  ['wood', 'holt', 'grove', 'dale'],
  ['mere', 'pool', 'brook', 'ford'],
  ['light', 'gate', 'hearth', 'hill'],
  ['halt', 'cross', 'way', 'bridge'],
];
export const NAMES = 600; // thirty beginnings, twenty endings
const START = ['house', 'pine', 'pond', 'lamp'];
const MIX: Record<string, (string | null)[]> = {
  house: [null, 'glasshouse', 'igloo', 'chapel'],
  pine: ['treehouse', null, 'snowman', 'xmastree'],
  pond: ['hut', 'ship', 'castle', 'aurora'],
  lamp: ['balloon', 'bonfire', 'spring', 'carousel'],
};
// The mountain and the river make something else of each material. '+' is another storey.
const WILD: Partial<Record<Ground, string[]>> = {
  peak: ['lodge', 'alpine', 'toboggan', 'skilift'],
  river: ['watermill', 'bridge', 'canal', 'lanterns'],
};
const WILDMIX: Record<string, string[]> = {
  lodge: ['+', 'glasshouse', 'igloo', 'observatory'],
  alpine: ['treehouse', '+', 'yeti', 'xmastree'],
  toboggan: ['igloo', 'ship', 'skijump', 'aurora'],
  skilift: ['balloon', 'bonfire', 'spring', 'cablecar'],
  watermill: ['+', 'houseboat', 'hut', 'lighthouse'],
  bridge: ['ponte', 'coveredbridge', 'ship', 'lightbridge'],
  canal: ['hut', 'ship', 'castle', 'aurora'],
  lanterns: ['balloon', 'bonfire', 'spring', 'swanboat'],
};
const GROWN: Record<string, string> = { lodge: 'hotel', alpine: 'fir' };
// Track runs beside or under what is already there.
const BESIDE: Record<string, string> = { house: 'station', pine: 'avenue', lamp: 'lightarch' };
const TRACKSIDE = ['station', 'avenue', 'icearch', 'lightarch'];
export const HOMES = new Set(['house', 'clocktower', 'chapel', 'lighthouse', 'glasshouse', 'station', 'watermill']);
export const WATER = new Set(['pond', 'hut', 'ship', 'castle', 'aurora']);
welcome(({ rules }) => {
  for (const kind of rules.VHOMES) HOMES.add(kind);
  for (const kind of rules.VWATER) WATER.add(kind);
});
const TREES = new Set(['pine', 'fir']);
const ALOFT: Record<string, string> = {
  rail: 'viaduct',
  station: 'highstation',
  avenue: 'treetops',
  icearch: 'icefall',
}; // how things beside the track look once the track is carried on arches

export const WONDERS: Wonder[] = [
  ['clocktower', 'The Clock Tower', 'Keep adding storeys until somebody asks the time.'],
  ['fir', 'The Old Fir', 'Pine upon pine upon pine.'],
  ['xmastree', 'The Christmas Tree', 'A pine is only a tree until it is lit.'],
  ['chapel', 'The Chapel', 'Put a light on top of a house.'],
  ['glasshouse', 'The Winter Garden', 'Plant something green in a house.'],
  ['igloo', 'The Igloo', 'What if the house were ice?'],
  ['treehouse', 'The Treehouse', 'A house that would rather live up a pine.'],
  ['snowman', 'The Snowman', 'He needs twigs for arms, so begin with a tree.'],
  ['hut', 'The Fishing Hut', 'Someone will live on the ice for a good trout.'],
  ['ship', 'The Frozen Ship', 'Timber on the water, then the water froze.'],
  ['castle', 'The Ice Palace', 'Ice is a perfectly good foundation for more ice.'],
  ['aurora', 'The Northern Lights', 'Shine a light on ice and look up.'],
  ['balloon', 'The Flying House', 'Something warm beneath a house makes it restless.'],
  ['bonfire', 'The Bonfire', 'Feed a pine to the flame.'],
  ['spring', 'The Hot Spring', 'Ice, meet fire. Somebody will want a bath.'],
  ['carousel', 'The Carousel', 'So many lights that they start to spin.'],
  ['lighthouse', 'The Lighthouse', 'A chapel next to a pond changes its calling.'],
  ['penguins', 'The Penguins', 'An igloo with a pond next door gets visitors.'],
  ['skaters', 'The Skating Rink', 'Three ponds together are begging for it.'],
  ['reindeer', 'The Reindeer', 'They only trust a real forest: three plots of pine.'],
  ['market', 'The Christmas Market', 'Leave an empty plot with houses on three sides.'],
  ['railway', 'The Railway', 'Lay track in a loop, or from one way out of the world to another.'],
  ['fireworks', 'The Fireworks', 'Three lamps side by side. Stand back.'],
  ['sleigh', 'The Sleigh', 'Finish the twenty-fourth day.'],
  ['lodge', 'The Ski Lodge', 'A house with its feet in the mountain.'],
  ['hotel', 'The Grand Hotel', 'The lodge is full. Add a floor. It is full again.'],
  ['observatory', 'The Observatory', 'Up there, a light in the house is for looking at stars.'],
  ['yeti', 'The Yeti', 'Make a snowman where the air is thin.'],
  ['skilift', 'The Ski Lift', 'A light on the mountain, so people can find the way up.'],
  ['cablecar', 'The Cable Car', 'More light, bigger cabins, warmer knees.'],
  ['toboggan', 'The Toboggan Run', 'Ice, on a slope. You can see where this is going.'],
  ['skijump', 'The Ski Jump', 'If the run is not frightening enough, ice it twice.'],
  ['ark', 'The Ark', 'A ship, on a mountain? Somebody trusted the wrong forecast.'],
  ['watermill', 'The Watermill', 'A house that lets the river do the work.'],
  ['coveredbridge', 'The Covered Bridge', 'Timber across the river, and more timber over that.'],
  ['ponte', 'The Bridge of Houses', 'Rents are lower in the middle of a bridge.'],
  ['houseboat', 'The Houseboat', 'Give the mill a garden and it drifts away.'],
  ['canal', 'The Skating Canal', 'Freeze the river.'],
  ['lanterns', 'The River of Lanterns', 'Set a light on the water and let it go.'],
  ['swanboat', 'The Swan Boat', 'A second light on the river, for two.'],
  ['station', 'The Station', 'Run the track through a house. The train will stop.'],
  ['lightarch', 'The Tunnel of Lights', 'Light the line.'],
  ['icearch', 'The Ice Arch', 'Track first, then ice. Mind your hat.'],
  ['tunnel', 'The Mountain Tunnel', 'Bring the railway to the foot of the mountain.'],
  ['trestle', 'The Railway Bridge', 'The railway does not get its feet wet.'],
  ['crossing', 'The Crossing', 'Two lines, one plot, four ways out.'],
  ['roundtrip', 'The Round Trip', 'Bring the railway back to where it began.'],
  ['viaduct', 'The Viaduct', 'Lay track on track, and up it goes.'],
  ['arcade', 'The Shops Under the Arches', 'Raise the track, then tuck a house underneath.'],
  ['highstation', 'The Station in the Sky', 'Raise the track, and the platform goes with it.'],
  ['treetops', 'The Treetop Line', 'Raise the track among the trees.'],
  ['icefall', 'The Frozen Falls', 'Pour ice from the raised railway.'],
  ['flyover', 'The Flyover', 'Where two lines cross, lift one over the other.'],
  ['express', 'The Christmas Express', 'Three layers of track. The last one is gold.'],
].map(([id, name, hint]) => ({ id, name, hint }));
export const wondersOf = (edition: number) => (edition === VILLAGE ? village().rules.VWONDERS : WONDERS);
export const wonder = (id: string) =>
  WONDERS.find((w) => w.id === id) ?? guest?.rules.VWONDERS.find((w) => w.id === id);

// What grows beside a second, third or fourth of the same kind. Drawn in districts.ts.
export const TOGETHER: Record<string, string[]> = {
  lamp: ['fountain', 'bandstand', 'topiary'],
  carousel: ['ferris', 'helter', 'stalls', 'swings'],
  balloon: ['bauble', 'launch', 'giftballoon'],
  bonfire: ['tents', 'cookout'],
  spring: ['bathhouse', 'monkeys'],
  xmastree: ['gifts', 'treelot', 'nutcrackers'],
  snowman: ['snowfamily', 'snowwip'],
  treehouse: ['lookout'],
  fir: ['firs'],
  clocktower: ['townhall', 'library'],
  chapel: ['nativity', 'school'],
  lighthouse: ['keeper'],
  glasshouse: ['orangery', 'garden'],
  igloo: ['huskies', 'iceslide'],
  hut: ['fishers', 'skiff'],
  ship: ['harbour', 'sloop'],
  castle: ['icegate', 'icegarden'],
  aurora: ['trilithon'],
  hotel: ['spa'],
  observatory: ['stargazers'],
  yeti: ['yetikids'],
};

const ONE = new Set(['clocktower', 'chapel', 'lighthouse', 'castle', 'aurora', 'hotel', 'observatory', 'yeti']); // a group has only one of these

const TONGUES = ['en', 'zh', 'vi']; // which language a village was named in

export class Town {
  declare seed: number;
  declare edition: number;
  declare called: number;
  declare own: string;
  declare per: number;
  declare scale: number;
  declare grid: Grid;
  declare land: Land;
  declare cells: (Cell | null)[];
  declare since: number[];
  declare taps: Tap[];
  declare built: Map<string, number>;
  declare found: Map<string, number>;
  declare look: Survey;

  constructor(seed: number, taps: Tap[] = [], edition = LATEST, called: number | null = null, own = '') {
    this.seed = seed & 0xffff;
    this.edition = edition;
    const x = rng(this.seed + 101)();
    this.called = called ?? (this.village ? village().rules.call(x, TONGUES.indexOf(lang)) : Math.floor(x * NAMES)); // which of the names it goes by
    this.own = own; // unless somebody has written it one
    this.per = 2; // builds in a day
    this.scale = 0.87; // so that the plots reach the glass
    this.grid = makeGrid(this.seed);
    this.land = makeLand(this.seed, this.grid);
    this.reset();
    for (const [cell, mat] of taps) this.place(cell, mat);
  }

  reset() {
    this.cells = this.grid.map(() => null);
    this.since = this.grid.map(() => 0); // when each plot became what it is
    this.taps = [];
    this.built = new Map(); // in a village, how many of each thing there have been so far
    this.found = new Map(); // wonder id -> the plot it belongs to
    this.look = this.survey();
  }

  get village() {
    return this.edition === VILLAGE;
  }
  get day() {
    return this.taps.length / this.per;
  } // half days are evenings
  get done() {
    return this.day >= DAYS;
  }

  dayOf(kind: string) {
    return this.cells.find((c) => c?.kind === kind)?.day ?? 0;
  }
  curveOf(cell: number, from: number, to: number | null) {
    return curve(this.grid[cell].poly, from, to);
  }

  // What a plot would become, or null if it cannot take any more.
  after(cell: number, mat: number): Thing | null {
    if (this.village) return village().rules.after(this, cell, mat);
    const now = this.cells[cell];
    if (now === undefined || !(mat >= 0 && mat <= RAIL)) return null;
    const land = this.land.kind[cell];
    if (mat === RAIL) return this.track(now, land);
    if (land !== 'flat') return this.wild(now, mat, land);
    if (now?.rail) {
      if (now.kind === 'rail')
        return { ...now, kind: mat === 0 && this.edition > 4 && now.rail! > 1 ? 'arcade' : TRACKSIDE[mat] };
      if (now.kind === 'station' && mat === 0 && now.n < 3) return { ...now, n: now.n + 1 };
      return now.kind === 'avenue' && mat === 3 ? { ...now, kind: 'lightarch' } : null;
    }
    if (!now) return { kind: START[mat], n: 1 };
    if (now.kind === 'house' && mat === 0)
      return now.n < 3 ? { kind: 'house', n: now.n + 1 } : { kind: 'clocktower', n: 4 };
    if (now.kind === 'pine' && mat === 1) return now.n < 2 ? { kind: 'pine', n: now.n + 1 } : { kind: 'fir', n: 3 };
    const kind = MIX[now.kind]?.[mat];
    return kind ? { kind, n: now.n } : null;
  }

  // Why something may not be built here, in words for the builder, or null.
  why(cell: number, mat: number) {
    if (this.village) return village().rules.why(this, cell, mat);
    const now = this.cells[cell],
      land = this.land.kind[cell];
    if (land === 'river' && now?.rail && mat !== RAIL) return 'The railway bridge needs the river to itself.';
    if (mat !== RAIL || now?.rail) return null;
    if (land === 'peak') return 'No digging. Track goes up to the mountain, not under it.';
    if (land === 'river' && now) return 'A railway bridge needs an empty stretch of river.';
    return now?.kind === 'pond' ? 'Not across the ice. Lay the track first, then the ice.' : null;
  }

  track(now: Thing | null, land: Ground): Thing | null {
    if (now?.rail) return now.rail < (this.edition > 4 ? 3 : 2) ? { ...now, rail: now.rail + 1 } : null; // up on arches, and then in gold; until the fifth edition, only the gold
    if (land === 'peak') return null;
    if (land === 'river') return now ? null : { kind: 'trestle', n: 1, rail: 1 };
    if (!now) return { kind: 'rail', n: 1, rail: 1 };
    return BESIDE[now.kind] ? { ...now, kind: BESIDE[now.kind], rail: 1 } : null;
  }
  wild(now: Thing | null, mat: number, land: Ground): Thing | null {
    if (!now) return { kind: WILD[land]![mat], n: 1 };
    const kind = WILDMIX[now.kind]?.[mat];
    if (!kind) return null;
    if (kind !== '+') return { ...now, kind };
    return now.n < 2 ? { ...now, n: now.n + 1 } : GROWN[now.kind] ? { ...now, kind: GROWN[now.kind], n: 3 } : null;
  }

  place(cell: number, mat: number) {
    const next = (this.done ? null : this.after(cell, mat)) as Cell | null;
    if (!next) return null;
    next.day = this.taps.length + 1;
    if (next.kind !== this.cells[cell]?.kind) this.since[cell] = next.day;
    if (this.village) {
      next.v = this.built.get(next.kind) ?? 0;
      this.built.set(next.kind, next.v + 1);
    }
    this.cells[cell] = next;
    this.taps.push([cell, mat]);
    this.look = this.survey();
    const fresh: string[] = [];
    for (const [id, where] of this.look.wonders) {
      if (!this.found.has(id)) fresh.push(id);
      this.found.set(id, where);
    }
    return { cell, mat, fresh };
  }

  undo() {
    const taps = this.taps.slice(0, -1);
    this.reset();
    for (const [c, m] of taps) this.place(c, m);
  }

  // Read the town as a whole: what each plot looks like next to its neighbours.
  survey(): Survey {
    if (this.village) return village().rules.survey(this);
    const { cells, grid, land } = this;
    const kind = (i: number) => (i < 0 ? null : (cells[i]?.kind ?? null));
    const wonders = new Map<string, number>();
    const looks = cells.map((cell, i) => {
      const near = grid[i].near;
      const homes = near.filter((j) => HOMES.has(kind(j)!)).length;
      if (!cell && land.kind[i] !== 'flat') return land.kind[i] === 'peak' ? 'crag' : 'stream';
      if (!cell) {
        if (homes >= 3) return 'market';
        if (homes >= 2) return 'street';
        return homes || near.some((j) => kind(j)) ? 'edge' : 'empty';
      }
      if (cell.kind === 'chapel' && near.some((j) => WATER.has(kind(j)!))) return 'lighthouse';
      if (this.edition > 4 && cell.rail! > 1 && ALOFT[cell.kind]) return ALOFT[cell.kind];
      return cell.kind === 'trestle' ? 'stream' : cell.kind;
    });
    // Several of one thing side by side: the oldest stays what it is, the others become what goes with it.
    for (const kind in TOGETHER) {
      const set = [kind, ...TOGETHER[kind]],
        alone = [...looks];
      for (const peak of [false, true])
        for (const group of this.groups((_, i) => alone[i] === kind && land.kind[i] === (peak ? 'peak' : 'flat'), 2))
          group
            .sort((a, b) => this.since[a] - this.since[b])
            .forEach((i, k) => {
              looks[i] = k && ONE.has(kind) ? set[1 + ((k - 1) % (set.length - 1))] : set[k % set.length];
            });
    }
    looks.forEach((look, i) => wonder(look) && !wonders.has(look) && wonders.set(look, i));
    const penguins = looks.findIndex((_, i) => kind(i) === 'igloo' && grid[i].near.some((j) => WATER.has(kind(j)!)));
    if (penguins >= 0) wonders.set('penguins', penguins);
    const rinks = this.groups((c) => c?.kind === 'pond');
    const forests = this.groups((c) => TREES.has(c?.kind!));
    const lamps = this.groups((c) => c?.kind === 'lamp');
    if (rinks[0]) wonders.set('skaters', rinks[0][0]);
    if (forests[0]) wonders.set('reindeer', forests[0][0]);
    if (lamps[0]) wonders.set('fireworks', lamps[0][0]);
    const homes = cells.flatMap((c, i) => (HOMES.has(c?.kind!) ? [i] : []));
    let track: Track = new Map(),
      lines: Route[] = [];
    if (cells.some((c) => c?.rail)) {
      track = tiles(this);
      lines = routes(this, track);
      const first = (id: string, test: (c: Cell, k: number) => unknown) => {
        const i = cells.findIndex((c, k) => c && test(c, k));
        if (i >= 0) wonders.set(id, i);
      };
      first('tunnel', (c, k) => c.rail && land.kind[grid[k].near[track.get(k)!.exit]] === 'peak');
      first('trestle', (c, k) => c.rail && land.kind[k] === 'river');
      first('express', (c) => c.rail === (this.edition > 4 ? 3 : 2));
      if (this.edition > 4) {
        first('viaduct', (c) => c.rail! > 1);
        first('flyover', (_, k) => {
          return track.get(k)?.over !== undefined;
        });
      }
      first('crossing', (_, k) => track.get(k)?.sides.length === 4);
      if (lines[0]) wonders.set('railway', lines[0].cells[0]);
      if (lines[0]?.loop) wonders.set('roundtrip', lines[0].cells[0]);
    }
    const ark = cells.findIndex((c, i) => c?.kind === 'ship' && land.kind[i] === 'peak');
    if (ark >= 0) wonders.set('ark', ark);
    if (this.done) wonders.set('sleigh', 0);
    return { looks, wonders, rinks, forests, lamps, homes, track, lines };
  }

  // Connected plots that pass a test, in groups of three or more, largest first.
  groups(test: (c: Cell | null, i: number) => unknown, least = 3) {
    const seen = new Set<number>(),
      out: Group[] = [];
    this.cells.forEach((c, i) => {
      if (seen.has(i) || !test(c, i)) return;
      const group = [i];
      seen.add(i);
      for (const j of group)
        for (const k of this.grid[j].near) {
          if (k >= 0 && !seen.has(k) && test(this.cells[k], k)) {
            seen.add(k);
            group.push(k);
          }
        }
      if (group.length >= least) out.push(group);
    });
    return out.sort((a, b) => b.length - a.length);
  }

  get population() {
    if (this.village) return village().rules.population(this);
    const souls: Record<string, number> = {
      house: 3,
      clocktower: 1,
      chapel: 2,
      glasshouse: 1,
      igloo: 2,
      treehouse: 2,
      hut: 1,
      ship: 7,
      castle: 1,
      balloon: 2,
      carousel: 1,
      lodge: 4,
      hotel: 18,
      observatory: 1,
      yeti: 1,
      watermill: 2,
      ponte: 6,
      houseboat: 2,
      station: 2,
      arcade: 2,
      skilift: 1,
      cablecar: 2,
    };
    return (
      this.cells.reduce(
        (s, c) => s + (c ? (souls[c.kind] || 0) * (['house', 'lodge', 'station'].includes(c.kind) ? c.n : 1) : 0),
        0,
      ) + (this.look.wonders.has('market') ? 5 : 0)
    );
  }

  // Every town has a name before it has a house. Somebody else can always think of a better one.
  rename(x = Math.random()) {
    this.own = '';
    const was = this.called;
    if (this.village) {
      const next = (x: number) => village().rules.call(x % 1, TONGUES.indexOf(lang));
      this.called = next(x);
      if (this.called === was) this.called = next(x + 0.3);
      return this.name;
    }
    this.called = Math.floor(x * NAMES);
    if (this.called === was) this.called = (was + 1) % NAMES;
    return this.name;
  }
  get name() {
    return this.own || (this.village ? village().rules.nameOf(this.called) : this.syllables.join(''));
  }
  get syllables() {
    // the name in two lines of about the same length, if it will go in two
    if (this.own) {
      const w = this.own.split(' '),
        long = (i: number) => Math.max([...w.slice(0, i).join(' ')].length, [...w.slice(i).join(' ')].length);
      if (w.length < 2) return w;
      const i = w
        .slice(1)
        .map((_, k) => k + 1)
        .reduce((a, b) => (long(b) < long(a) ? b : a));
      return [w.slice(0, i).join(' '), w.slice(i).join(' ')];
    }
    if (this.village) return village().rules.syllables(this.called);
    return [HEADS.flat()[this.called % 30], TAILS.flat()[Math.floor(this.called / 30) % 20]];
  }
}

// A town nobody planned: a railway from one side of the world to the other or into the mountain, and plausible taps
// around it that lean towards making wonders.
export function dream(seed: number, edition = LATEST) {
  const town = new Town(seed, [], edition),
    r = rng(seed + 5),
    { grid, land } = town,
    luck = grid.map(() => r());
  const angle = (i: number) => Math.atan2(grid[i].c[1], grid[i].c[0]),
    up = land.peaks.length ? angle(land.peaks[0]) : r() * 6.28,
    turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const gate = (a: number) =>
    grid
      .map((_, i) => i)
      .filter((i) => grid[i].near.includes(-1) && land.kind[i] === 'flat')
      .sort((p, q) => turn(angle(p), a) - turn(angle(q), a))[0];
  const into = r() < 0.5 && land.peaks.length > 0,
    cost = (j: number) =>
      land.kind[j] === 'peak' || (into && j === land.river?.cells[0])
        ? 99
        : 1 + luck[j] * 1.5 + (land.kind[j] === 'river' ? 2.5 : 0) + (grid[j].near.includes(-1) ? 1.5 : 0);
  const line = way(grid, gate(up + 1.6 + r() * 0.8), into ? land.peaks[0] : gate(up - 1.6 - r() * 0.8), cost)!.filter(
    (i) => land.kind[i] !== 'peak',
  );
  const halt = line
      .filter((i) => land.kind[i] === 'flat')
      .sort((p, q) => Math.hypot(...grid[p].c) - Math.hypot(...grid[q].c))[0],
    todo: Tap[] = [...line.map((i): Tap => [i, RAIL]), [halt, 0]];
  if (town.village) {
    // a communal house with its banyan and its water in the middle, and a fire next to somebody's house
    const spare = grid
        .map((_, i) => i)
        .filter((i) => land.kind[i] === 'flat' && !line.includes(i))
        .sort((p, q) => Math.hypot(...grid[p].c) - Math.hypot(...grid[q].c)),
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
  } else if (edition > 4) {
    const low = line.filter((i) => land.kind[i] === 'river' || i !== halt),
      k = Math.floor(r() * Math.max(1, low.length - 3)),
      up = low.slice(k, k + 3),
      shop = up.find((i) => land.kind[i] === 'flat');
    todo.push(...up.map((i): Tap => [i, RAIL]));
    if (shop !== undefined) todo.push([shop, Math.floor(r() * 4)]);
  }
  while (!town.done) {
    if (todo.length && town.taps.length >= (town.village ? 2 : 6) && town.taps.length % (edition > 4 ? 2 : 3) === 0) {
      town.place(...todo.shift()!);
      continue;
    }
    let best: [score: number, cell: number, mat: number] | null = null;
    const used = [0, 0, 0, 0],
      built = town.taps.filter(([, m]) => m < RAIL).length;
    town.taps.forEach(([, m]) => m < RAIL && used[m]++);
    for (let i = 0; i < grid.length; i++)
      for (let m = 0; m < 4; m++) {
        if (line.includes(i)) continue;
        const next = town.after(i, m);
        if (!next) continue;
        const near = grid[i].near,
          now = town.cells[i],
          wild = land.kind[i] !== 'flat';
        const alike = near.filter((j) => j >= 0 && town.cells[j]?.kind === next.kind).length;
        const touching = near.filter((j) => j >= 0 && town.cells[j]).length;
        let score =
          r() * 1.6 +
          alike * (wild ? -0.6 : m === 0 ? 0.9 : 0.5) +
          touching * 0.12 -
          Math.hypot(...grid[i].c) * 0.05 +
          ([0.42, 0.21, 0.2, 0.17][m] * (built + 2) - used[m]) * 1.1;
        if ((now || wild) && wonder(next.kind)) score += town.found.has(next.kind) ? -3 : wild ? 0.5 : 0.75;
        if (town.look.looks[i] === 'market' || town.look.looks[i] === 'street') score -= 1.5;
        if (!best || score > best[0]) best = [score, i, m];
      }
    town.place(best![1], best![2]);
  }
  return town;
}
