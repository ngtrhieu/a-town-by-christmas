// A town is a seed and a list of taps; everything else is worked out from those, by the rules of its edition (edition.ts).
import { atan2, cos, hypot, sin } from './exact.ts';
import { makeGrid, rng } from './grid.ts';
import { makeLand, way, curve } from './land.ts';
import { editionOf, tongue, wonder } from './edition.ts';
import { lang } from './words.ts';
import type { Grid } from './grid.ts';
import type { Land } from './land.ts';
import type { Route, Track } from './rail.ts';

export interface Thing {
  kind: string;
  n: number;
  rail?: number;
} // what stands in a plot, how many storeys of it, and how many layers of track
export interface Cell extends Thing {
  day: number;
  v?: number;
} // when it became that, and for some editions how many of the same had been built before it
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
export const RAIL = 4;
// Where people live, and what is wet: each edition adds its own.
export const HOMES = new Set<string>();
export const WATER = new Set<string>();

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
    this.called = called ?? this.holiday.rules.call(x, tongue(lang)); // which of the names it goes by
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
    this.built = new Map(); // how many of each thing there have been so far, for an edition that counts them
    this.found = new Map(); // wonder id -> the plot it belongs to
    this.look = this.survey();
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

  // The edition it belongs to, and so its rules.
  get holiday() {
    return editionOf(this);
  }
  // What a plot would become, or null if it cannot take any more.
  after(cell: number, mat: number) {
    return this.holiday.rules.after(this, cell, mat);
  }

  // Why something may not be built here, in words for the builder, or null.
  why(cell: number, mat: number) {
    return this.holiday.rules.why(this, cell, mat);
  }

  place(cell: number, mat: number) {
    const next = (this.done ? null : this.after(cell, mat)) as Cell | null;
    if (!next) return null;
    next.day = this.taps.length + 1;
    if (next.kind !== this.cells[cell]?.kind) this.since[cell] = next.day;
    if (this.holiday.rules.numbered) {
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
  survey() {
    return this.holiday.rules.survey(this);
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
    return this.holiday.rules.population(this);
  }

  // Every town has a name before it has a house. Somebody else can always think of a better one.
  rename(x = Math.random()) {
    this.own = '';
    this.called = this.holiday.rules.recall(x, this.called, tongue(lang));
    return this.name;
  }
  get name() {
    return this.own || this.holiday.rules.nameOf(this.called);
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
    return this.holiday.rules.syllables(this.called);
  }
}

// A town nobody planned: a railway from one side of the world to the other or into the mountain, and plausible taps
// around it that lean towards making wonders.
export function dream(seed: number, edition = LATEST) {
  const town = new Town(seed, [], edition),
    r = rng(seed + 5),
    { grid, land } = town,
    luck = grid.map(() => r());
  const angle = (i: number) => atan2(grid[i].c[1], grid[i].c[0]),
    up = land.peaks.length ? angle(land.peaks[0]) : r() * 6.28,
    turn = (a: number, b: number) => Math.abs(atan2(sin(a - b), cos(a - b)));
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
  const halt = line.filter((i) => land.kind[i] === 'flat').sort((p, q) => hypot(...grid[p].c) - hypot(...grid[q].c))[0],
    todo: Tap[] = [...line.map((i): Tap => [i, RAIL]), [halt, 0]];
  const { start, every } = town.holiday.rules.plan(town, { r, grid, line, halt, todo });
  while (!town.done) {
    if (todo.length && town.taps.length >= start && town.taps.length % every === 0) {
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
          hypot(...grid[i].c) * 0.05 +
          ([0.42, 0.21, 0.2, 0.17][m] * (built + 2) - used[m]) * 1.1;
        if ((now || wild) && wonder(next.kind)) score += town.found.has(next.kind) ? -3 : wild ? 0.5 : 0.75;
        if (town.look.looks[i] === 'market' || town.look.looks[i] === 'street') score -= 1.5;
        if (!best || score > best[0]) best = [score, i, m];
      }
    town.place(best![1], best![2]);
  }
  return town;
}
