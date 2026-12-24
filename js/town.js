// The rules. A town is a seed and up to 24 taps; everything else is worked out from those.
import { makeGrid, rng } from './grid.js';

export const DAYS = 24;
export const MATERIALS = ['house', 'pine', 'ice', 'light'];
const START = ['house', 'pine', 'pond', 'lamp'];
const MIX = {
  house: [null, 'glasshouse', 'igloo', 'chapel'],
  pine: ['treehouse', null, 'snowman', 'xmastree'],
  pond: ['hut', 'ship', 'castle', 'aurora'],
  lamp: ['balloon', 'bonfire', 'spring', 'carousel'],
};
export const HOMES = new Set(['house', 'clocktower', 'chapel', 'lighthouse', 'glasshouse']);
export const WATER = new Set(['pond', 'hut', 'ship', 'castle', 'aurora']);
const TREES = new Set(['pine', 'fir']);

export const WONDERS = [
  ['clocktower', 'The Clock Tower', 'Keep adding storeys until somebody asks the time.'],
  ['fir', 'The Old Fir', 'Pine upon pine upon pine.'],
  ['xmastree', 'The Christmas Tree', 'A pine is only a tree until it is lit.'],
  ['chapel', 'The Chapel', 'Put a light on top of a house.'],
  ['glasshouse', 'The Winter Garden', 'Plant something green in a house.'],
  ['igloo', 'The Igloo', 'What if the house were ice?'],
  ['treehouse', 'The Treehouse', 'A house that prefers a view of the forest.'],
  ['snowman', 'The Snowman', 'He needs twigs for arms, so begin with a tree.'],
  ['hut', 'The Fishing Hut', 'Someone will live on the ice for a good trout.'],
  ['ship', 'The Frozen Ship', 'Timber on the water, then the water froze.'],
  ['castle', 'The Ice Palace', 'Ice is a perfectly good foundation for more ice.'],
  ['aurora', 'The Northern Lights', 'Shine a light on ice and look up.'],
  ['balloon', 'The Flying House', 'Something warm beneath a house makes it restless.'],
  ['bonfire', 'The Bonfire', 'Feed a pine to the flame.'],
  ['spring', 'The Hot Spring', 'Ice, meet fire. Somebody will want a bath.'],
  ['carousel', 'The Carousel', 'So many lights that they start to spin.'],
  ['lighthouse', 'The Lighthouse', 'A chapel changes its calling beside the water.'],
  ['penguins', 'The Penguins', 'An igloo with a pond next door gets visitors.'],
  ['skaters', 'The Skating Rink', 'Three ponds in a row are begging for it.'],
  ['reindeer', 'The Reindeer', 'They only trust a real forest: three plots of pine.'],
  ['market', 'The Christmas Market', 'Leave an empty plot with houses on three sides.'],
  ['railway', 'The Railway', 'Six buildings, and the town deserves a station.'],
  ['fireworks', 'The Fireworks', 'Three lamps side by side. Stand back.'],
  ['sleigh', 'The Sleigh', 'Finish the twenty-fourth day.'],
].map(([id, name, hint]) => ({ id, name, hint }));
export const wonder = (id) => WONDERS.find((w) => w.id === id);

export class Town {
  constructor(seed, taps = []) {
    this.seed = seed & 0xffff;
    this.grid = makeGrid(this.seed);
    this.reset();
    for (const [cell, mat] of taps) this.place(cell, mat);
  }

  reset() {
    this.cells = this.grid.map(() => null);
    this.taps = [];
    this.found = new Map(); // wonder id -> the plot it belongs to
    this.look = this.survey();
  }

  get day() { return this.taps.length; }
  get done() { return this.day >= DAYS; }

  // What a plot would become, or null if it cannot take any more.
  after(cell, mat) {
    const now = this.cells[cell];
    if (now === undefined || !(mat >= 0 && mat < 4)) return null;
    if (!now) return { kind: START[mat], n: 1 };
    if (now.kind === 'house' && mat === 0) return now.n < 3 ? { kind: 'house', n: now.n + 1 } : { kind: 'clocktower', n: 4 };
    if (now.kind === 'pine' && mat === 1) return now.n < 2 ? { kind: 'pine', n: now.n + 1 } : { kind: 'fir', n: 3 };
    const kind = MIX[now.kind]?.[mat];
    return kind ? { kind, n: now.n } : null;
  }

  place(cell, mat) {
    const next = this.done ? null : this.after(cell, mat);
    if (!next) return null;
    next.day = this.day + 1;
    this.cells[cell] = next;
    this.taps.push([cell, mat]);
    this.look = this.survey();
    const fresh = [];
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
  survey() {
    const { cells, grid } = this;
    const kind = (i) => (i < 0 ? null : cells[i]?.kind ?? null);
    const wonders = new Map();
    const looks = cells.map((cell, i) => {
      const near = grid[i].near;
      const homes = near.filter((j) => HOMES.has(kind(j))).length;
      if (!cell) {
        if (homes >= 3) return 'market';
        if (homes >= 2) return 'street';
        return homes || near.some((j) => kind(j)) ? 'edge' : 'empty';
      }
      if (cell.kind === 'chapel' && near.some((j) => WATER.has(kind(j)))) return 'lighthouse';
      return cell.kind;
    });
    looks.forEach((look, i) => wonder(look) && !wonders.has(look) && wonders.set(look, i));
    const penguins = looks.findIndex((look, i) => look === 'igloo' && grid[i].near.some((j) => WATER.has(kind(j))));
    if (penguins >= 0) wonders.set('penguins', penguins);
    const rinks = this.groups((c) => c?.kind === 'pond');
    const forests = this.groups((c) => TREES.has(c?.kind));
    const lamps = this.groups((c) => c?.kind === 'lamp');
    if (rinks[0]) wonders.set('skaters', rinks[0][0]);
    if (forests[0]) wonders.set('reindeer', forests[0][0]);
    if (lamps[0]) wonders.set('fireworks', lamps[0][0]);
    const homes = cells.flatMap((c, i) => (HOMES.has(c?.kind) ? [i] : []));
    if (homes.length >= 6) wonders.set('railway', homes[0]);
    if (this.done) wonders.set('sleigh', 0);
    return { looks, wonders, rinks, forests, lamps, homes };
  }

  // Connected plots that pass a test, in groups of three or more, largest first.
  groups(test) {
    const seen = new Set(), out = [];
    this.cells.forEach((c, i) => {
      if (seen.has(i) || !test(c)) return;
      const group = [i];
      seen.add(i);
      for (const j of group) for (const k of this.grid[j].near) {
        if (k >= 0 && !seen.has(k) && test(this.cells[k])) { seen.add(k); group.push(k); }
      }
      if (group.length >= 3) out.push(group);
    });
    return out.sort((a, b) => b.length - a.length);
  }

  get population() {
    const souls = { house: 3, clocktower: 1, chapel: 2, glasshouse: 1, igloo: 2, treehouse: 2, hut: 1, ship: 7, castle: 1, balloon: 2, carousel: 1 };
    return this.cells.reduce((s, c) => s + (c ? (souls[c.kind] || 0) * (c.kind === 'house' ? c.n : 1) : 0), 0) + (this.look.wonders.has('market') ? 5 : 0);
  }

  // The town is named after what you gave it: most-used material first, runner-up second.
  get name() { return this.day ? this.syllables.join('') : 'Nowhere yet'; }
  get syllables() {
    const count = [0, 0, 0, 0];
    this.taps.forEach(([, m]) => count[m]++);
    const [first, second] = [0, 1, 2, 3].sort((a, b) => count[b] - count[a] || a - b);
    const heads = [['Ginger', 'Chimney', 'Thimble', 'Button', 'Cobble', 'Mitten'], ['Pine', 'Holly', 'Spruce', 'Juniper', 'Bramble', 'Fern'], ['Frost', 'Silver', 'Winter', 'Icicle', 'Swan', 'Hush'], ['Lantern', 'Ember', 'Candle', 'Star', 'Glow', 'Amber']];
    const tails = [['wick', 'ton', 'bury', 'ham'], ['wood', 'holt', 'grove', 'dale'], ['mere', 'pool', 'brook', 'ford'], ['light', 'gate', 'hearth', 'hill']];
    const r = rng(this.seed + 101), a = r(), b = r();
    const pick = (list, x) => list[Math.floor(x * list.length)];
    return [pick(heads[first], a), pick(tails[count[second] ? second : first], b)];
  }
}

// A town nobody planned: plausible taps that lean towards making wonders.
export function dream(seed) {
  const town = new Town(seed), r = rng(seed + 5);
  while (!town.done) {
    let best = null;
    const used = [0, 0, 0, 0];
    town.taps.forEach(([, m]) => used[m]++);
    for (let i = 0; i < town.grid.length; i++) for (let m = 0; m < 4; m++) {
      const next = town.after(i, m);
      if (!next) continue;
      const near = town.grid[i].near, now = town.cells[i];
      const alike = near.filter((j) => j >= 0 && town.cells[j]?.kind === next.kind).length;
      const touching = near.filter((j) => j >= 0 && town.cells[j]).length;
      const [x, z] = town.grid[i].c;
      let score = r() * 1.6 + alike * (m === 0 ? 0.9 : 0.5) + touching * 0.12 - Math.hypot(x, z) * 0.05
        + ([0.42, 0.21, 0.2, 0.17][m] * (town.day + 2) - used[m]) * 1.3;
      if (now && wonder(next.kind)) score += town.found.has(next.kind) ? -3 : 0.75;
      if (town.look.looks[i] === 'market' || town.look.looks[i] === 'street') score -= 1.5;
      if (!best || score > best[0]) best = [score, i, m];
    }
    town.place(best[1], best[2]);
  }
  return town;
}
