// The rules of Christmas: what each plot becomes, its 54 wonders, and the names of its towns.
// Towns of the fourth edition still arrive by link, so where the fifth differs, both rules are kept. The first three are gone.
import { tiles, routes } from '../../shared/rail.ts';
import { wonder } from '../../shared/edition.ts';
import { HOMES, RAIL, WATER } from '../../shared/town.ts';
import type { Rules, Sketch } from '../../shared/edition.ts';
import type { Ground } from '../../shared/land.ts';
import type { Route, Track } from '../../shared/rail.ts';
import type { Cell, Survey, Tap, Thing, Town, Wonder } from '../../shared/town.ts';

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
const TREES = new Set(['pine', 'fir']);
const ALOFT: Record<string, string> = {
  rail: 'viaduct',
  station: 'highstation',
  avenue: 'treetops',
  icearch: 'icefall',
}; // how things beside the track look once the track is carried on arches

for (const kind of ['house', 'clocktower', 'chapel', 'lighthouse', 'glasshouse', 'station', 'watermill'])
  HOMES.add(kind);
for (const kind of ['pond', 'hut', 'ship', 'castle', 'aurora']) WATER.add(kind);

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

// What a plot would become, or null if it cannot take any more.
function after(town: Town, cell: number, mat: number): Thing | null {
  const now = town.cells[cell];
  if (now === undefined || !(mat >= 0 && mat <= RAIL)) return null;
  const land = town.land.kind[cell];
  if (mat === RAIL) return track(town, now, land);
  if (land !== 'flat') return wild(now, mat, land);
  if (now?.rail) {
    if (now.kind === 'rail')
      return { ...now, kind: mat === 0 && town.edition > 4 && now.rail! > 1 ? 'arcade' : TRACKSIDE[mat] };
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
function why(town: Town, cell: number, mat: number) {
  const now = town.cells[cell],
    land = town.land.kind[cell];
  if (land === 'river' && now?.rail && mat !== RAIL) return 'The railway bridge needs the river to itself.';
  if (mat !== RAIL || now?.rail) return null;
  if (land === 'peak') return 'No digging. Track goes up to the mountain, not under it.';
  if (land === 'river' && now) return 'A railway bridge needs an empty stretch of river.';
  return now?.kind === 'pond' ? 'Not across the ice. Lay the track first, then the ice.' : null;
}

function track(town: Town, now: Thing | null, land: Ground): Thing | null {
  if (now?.rail) return now.rail < (town.edition > 4 ? 3 : 2) ? { ...now, rail: now.rail + 1 } : null; // up on arches, and then in gold; until the fifth edition, only the gold
  if (land === 'peak') return null;
  if (land === 'river') return now ? null : { kind: 'trestle', n: 1, rail: 1 };
  if (!now) return { kind: 'rail', n: 1, rail: 1 };
  return BESIDE[now.kind] ? { ...now, kind: BESIDE[now.kind], rail: 1 } : null;
}
function wild(now: Thing | null, mat: number, land: Ground): Thing | null {
  if (!now) return { kind: WILD[land]![mat], n: 1 };
  const kind = WILDMIX[now.kind]?.[mat];
  if (!kind) return null;
  if (kind !== '+') return { ...now, kind };
  return now.n < 2 ? { ...now, n: now.n + 1 } : GROWN[now.kind] ? { ...now, kind: GROWN[now.kind], n: 3 } : null;
}

// Read the town as a whole: what each plot looks like next to its neighbours.
function survey(town: Town): Survey {
  const { cells, grid, land } = town;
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
    if (town.edition > 4 && cell.rail! > 1 && ALOFT[cell.kind]) return ALOFT[cell.kind];
    return cell.kind === 'trestle' ? 'stream' : cell.kind;
  });
  // Several of one thing side by side: the oldest stays what it is, the others become what goes with it.
  for (const kind in TOGETHER) {
    const set = [kind, ...TOGETHER[kind]],
      alone = [...looks];
    for (const peak of [false, true])
      for (const group of town.groups((_, i) => alone[i] === kind && land.kind[i] === (peak ? 'peak' : 'flat'), 2))
        group
          .sort((a, b) => town.since[a] - town.since[b])
          .forEach((i, k) => {
            looks[i] = k && ONE.has(kind) ? set[1 + ((k - 1) % (set.length - 1))] : set[k % set.length];
          });
  }
  looks.forEach((look, i) => wonder(look) && !wonders.has(look) && wonders.set(look, i));
  const penguins = looks.findIndex((_, i) => kind(i) === 'igloo' && grid[i].near.some((j) => WATER.has(kind(j)!)));
  if (penguins >= 0) wonders.set('penguins', penguins);
  const rinks = town.groups((c) => c?.kind === 'pond');
  const forests = town.groups((c) => TREES.has(c?.kind!));
  const lamps = town.groups((c) => c?.kind === 'lamp');
  if (rinks[0]) wonders.set('skaters', rinks[0][0]);
  if (forests[0]) wonders.set('reindeer', forests[0][0]);
  if (lamps[0]) wonders.set('fireworks', lamps[0][0]);
  const homes = cells.flatMap((c, i) => (HOMES.has(c?.kind!) ? [i] : []));
  let track: Track = new Map(),
    lines: Route[] = [];
  if (cells.some((c) => c?.rail)) {
    track = tiles(town);
    lines = routes(town, track);
    const first = (id: string, test: (c: Cell, k: number) => unknown) => {
      const i = cells.findIndex((c, k) => c && test(c, k));
      if (i >= 0) wonders.set(id, i);
    };
    first('tunnel', (c, k) => c.rail && land.kind[grid[k].near[track.get(k)!.exit]] === 'peak');
    first('trestle', (c, k) => c.rail && land.kind[k] === 'river');
    first('express', (c) => c.rail === (town.edition > 4 ? 3 : 2));
    if (town.edition > 4) {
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
  if (town.done) wonders.set('sleigh', 0);
  return { looks, wonders, rinks, forests, lamps, homes, track, lines };
}

function population(town: Town) {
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
    town.cells.reduce(
      (s, c) => s + (c ? (souls[c.kind] || 0) * (['house', 'lodge', 'station'].includes(c.kind) ? c.n : 1) : 0),
      0,
    ) + (town.look.wonders.has('market') ? 5 : 0)
  );
}

// On to the railway: part of it goes up on arches, with something underneath.
function plan(town: Town, { r, line, halt, todo }: Sketch) {
  const { land, edition } = town;
  if (edition > 4) {
    const low = line.filter((i) => land.kind[i] === 'river' || i !== halt),
      k = Math.floor(r() * Math.max(1, low.length - 3)),
      up = low.slice(k, k + 3),
      shop = up.find((i) => land.kind[i] === 'flat');
    todo.push(...up.map((i): Tap => [i, RAIL]));
    if (shop !== undefined) todo.push([shop, Math.floor(r() * 4)]);
  }
  return { start: 6, every: edition > 4 ? 2 : 3 };
}
const syllables = (called: number) => [HEADS.flat()[called % 30], TAILS.flat()[Math.floor(called / 30) % 20]];
const call = (x: number) => Math.floor(x * NAMES);

export const RULES: Rules = {
  wonders: WONDERS,
  after,
  why,
  survey,
  population,
  numbered: false,
  names: NAMES,
  call,
  recall: (x, was) => (call(x) === was ? (was + 1) % NAMES : call(x)),
  syllables,
  nameOf: (called) => syllables(called).join(''),
  plan,
};
