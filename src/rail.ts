// Track. Neighbouring stretches join by themselves; a line that reaches the edge of the world runs
// out through a tunnel, and one that stops at the foot of the mountain runs into it. The train needs a
// loop to go round, or a way in and another way out.
import { curve, line, sideMid, sideIn } from './land.ts';
import type { V2 } from './grid.ts';
import type { Line } from './land.ts';
import type { Cell, Town } from './town.ts';

export type High = [y0: number, slope0: number, y1: number, slope1: number]; // how high the rails are at either end of a plot, and how steep
type Pair = [number, number | null]; // two sides that are joined, or one where the line stops
export interface Tile {
  sides: number[];
  exit: number;
  pairs: Pair[];
  over?: number;
  high?: High[];
}
export type Track = Map<number, Tile>;
export interface Span {
  cell: number;
  from: number;
  to: number;
  high?: High;
  flip: boolean;
}
// The line the train runs on, from its first plot to its last.
export interface Route extends Line {
  y: (s: number) => number;
  inside: (s: number) => boolean;
  span: Span[];
  stops: number[];
  room: number;
  express: boolean;
  cells: number[];
}
// Places where plots meet that have to be the same height, or no more than `cap` apart.
interface Group {
  i: number;
  sides: (number | null)[];
  at: string[];
  cap: number;
  top?: boolean;
  foot?: boolean;
  up?: boolean;
}
interface Run {
  steps: Step[];
  loop: boolean;
}
type Step = [cell: number, from: number, to: number];

// How far out, and how far in, the train is lost to sight. Where the plots reach the glass the way out may lie within the last of them.
export const DEEP = 1.1,
  portalAt = (town: Town) => (town.edition < 4 ? 11.3 : 9.6);

// How the rails lie in each plot: which sides they reach, and which sides are joined.
export function tiles(town: Town): Track {
  if (town.edition < 5) return join(town, new Set());
  const cut = apart(town),
    over = new Map<number, number>();
  for (let n = 0; ; n++) {
    const map = join(town, cut);
    if (n > 60 || !levels(town, map, cut, over)) return map;
  }
}
const link = (i: number, j: number) => (i < j ? `${i}-${j}` : `${j}-${i}`);
function join(town: Town, cut: Set<string>): Track {
  const { grid, cells, land } = town,
    out: Track = new Map(),
    hill = (j: number) => j >= 0 && land.kind[j] === 'peak',
    { river } = land;
  const under = cells.some((c, i) => c?.rail && hill(i)); // older links have track laid under the mountain, and keep it
  cells.forEach((cell, i) => {
    if (!cell?.rail) return;
    const near = grid[i].near,
      sides = [0, 1, 2, 3].filter((s) => near[s] >= 0 && cells[near[s]]?.rail && !cut.has(link(i, near[s])));
    let exit = -1;
    if (sides.length < 2) {
      // straight on if it can, and then the edge before the mountain; but never into the waterfall
      const rim = [0, 1, 2, 3].filter((s) => near[s] < 0),
        foot = [0, 1, 2, 3].filter(
          (s) => !under && hill(near[s]) && !(river?.cells[0] === i && river.sides.get(i)![0] === s),
        ),
        on = (s: number) => (s + 2) % 4 === sides[0];
      exit = rim.find(on) ?? foot.find(on) ?? rim[0] ?? foot[0] ?? -1;
      if (exit >= 0) sides.push(exit);
    }
    const n = sides.length,
      thru = sides.filter((s) => sides.includes((s + 2) % 4)),
      arm = sides.find((s) => !sides.includes((s + 2) % 4))!;
    const pairs: Pair[] =
      n === 0
        ? [[0, 2]]
        : n === 1
          ? [[sides[0], null]]
          : n === 2
            ? [sides as V2]
            : n === 3
              ? [thru as V2, [arm, thru[0]], [arm, thru[1]]]
              : [
                  [0, 2],
                  [1, 3],
                ];
    out.set(i, { sides, exit, pairs });
  });
  return out;
}

// Track on track is carried on arches, since the fifth edition. A raised plot is level, and plain track beside it carries
// the slope, two plots of it from top to bottom. Stations and junctions never tilt: they stand at whatever height the line has there.
// Where lines cross at a raised plot, one goes over and the other under.
export const RISE = 1,
  isUp = (town: Town, cell: Cell | null | undefined) => town.edition > 4 && cell?.rail! > 1;
const CLIMB = RISE / 2;
// A raised line and one on the ground, side by side, are two lines, unless one of them has nowhere else to go.
function apart(town: Town) {
  const { grid, cells } = town,
    cut = new Set<string>(),
    rail = (j: number) => j >= 0 && cells[j]?.rail,
    own = (i: number) => isUp(town, cells[i]),
    ways = (i: number) => grid[i].near.filter((j) => rail(j) && !cut.has(link(i, j)));
  const through = (i: number, j: number) => {
    const { near } = grid[i],
      k = near.indexOf(j);
    return near.every(rail) && (own(i) || own(near[(k + 2) % 4]));
  };
  cells.forEach((c, i) => {
    if (own(i))
      for (const j of grid[i].near)
        if (rail(j) && !own(j) && ways(i).length > 2 && ways(j).length > 2 && !through(i, j) && !through(j, i))
          cut.add(link(i, j));
  });
  return cut;
}
// Finds a height for every place where two plots meet. True if something had to give, and it should be tried again.
function levels(town: Town, map: Track, cut: Set<string>, over: Map<number, number>) {
  const { grid, cells } = town,
    own = (i: number) => isUp(town, cells[i]),
    joint = (i: number, s: number | null) =>
      map.get(i)!.exit !== s && map.get(i)!.sides.includes(s!) ? link(i, grid[i].near[s!]) : `${i}:${s}`,
    groups: Group[] = [];
  for (const [i, t] of map) {
    const { near } = grid[i],
      add = (sides: (number | null)[], o: Partial<Group>) =>
        groups.push({ i, sides, at: sides.map((s) => joint(i, s)), cap: 0, ...o });
    if (t.sides.length === 4) {
      const high = [0, 1].map((k) => [k, k + 2].filter((s) => own(near[s])).length);
      if (own(i) || high.includes(2)) {
        t.over = (high[1] > high[0] ? 1 : 0) ^ (over.get(i) ?? 0);
        add([t.over, t.over + 2], { top: true });
        add([1 - t.over, 3 - t.over], { foot: true });
        continue;
      }
    }
    const plain = t.pairs.length === 1 && t.sides.length > 0 && cells[i]!.kind !== 'station',
      L = plain ? line(town.curveOf(i, ...t.pairs[0])).L : 0;
    add(t.sides.length > 1 ? t.sides : t.sides.length ? [t.sides[0], null] : [0, 2], {
      up: own(i),
      cap: plain ? CLIMB * Math.min(1, L / 1.7) : 0,
    }); // a short way round a corner climbs less, and a line that ends comes down if it can
  }
  const solve = (k: number) => {
    const low = new Map<string, number>(),
      high = new Map<string, number>(),
      from = new Map<string, string>();
    for (const g of groups)
      for (const e of g.at) {
        if (g.foot) low.set(e, 0);
        if (g.top || g.up) high.set(e, RISE);
      }
    for (let more = true; more;) {
      more = false;
      for (const g of groups)
        for (const e of g.at)
          for (const f of g.at)
            if (e !== f) {
              if (low.has(f) && low.get(f)! + g.cap * k < (low.get(e) ?? 9) - 1e-9) {
                low.set(e, low.get(f)! + g.cap * k);
                from.set(e, f);
                more = true;
              }
              if ((high.get(f) ?? 0) - g.cap * k > (high.get(e) ?? 0) + 1e-9) {
                high.set(e, high.get(f)! - g.cap * k);
                more = true;
              }
            }
    }
    return {
      at: (e: string) => Math.round(Math.min(low.get(e) ?? 9, high.get(e) ?? 0) * 1e6) / 1e6,
      from,
      bad: groups
        .filter((g) => g.top)
        .flatMap((g) => g.at.filter((e) => (low.get(e) ?? 9) < RISE - 1e-9).map((e): [Group, string] => [g, e])),
    };
  };
  let got!: ReturnType<typeof solve>;
  for (const k of [1, 1.25, 1.5, 1.75]) if (!(got = solve(k)).bad.length) break; // steeper only where there is no other way
  if (got.bad.length) {
    // no room to get from the one height to the other: swap over and under, and failing that, do not join them
    const [g, e] = got.bad[0];
    if (!over.has(g.i)) {
      over.set(g.i, 1);
      return true;
    }
    const path = [e];
    while (got.from.has(path.at(-1)!) && path.length < 200) path.push(got.from.get(path.at(-1)!)!);
    const ties = path.filter((p) => p.includes('-'));
    const spare = ties.find((p) => p.split('-').every((i) => map.get(+i)!.sides.length === 3));
    if (ties.length) {
      cut.add(spare ?? ties[ties.length >> 1]);
      return true;
    } // best where both ends have another way to go
  }
  const y = got.at,
    owners = new Map<string, Group[]>();
  for (const g of groups) for (const e of g.at) owners.set(e, [...(owners.get(e) ?? []), g]);
  const tilt = (g: Group, e: string, d: number) => {
    const o = owners.get(e)!.find((q) => q !== g);
    if (!o || o.at.length !== 2) return 0;
    const f = o.at.find((q) => q !== e)!,
      n = y(e) - y(f);
    return d * n > 0 ? Math.sign(d) * Math.min(Math.abs(d), Math.abs(n)) : 0;
  }; // one slope runs on into the next
  for (const [i, t] of map)
    t.high = t.pairs.map(([p, q]): High => {
      const g = groups.find((o) => o.i === i && o.sides.includes(p))!,
        a = joint(i, p),
        b = joint(i, q),
        d = y(b) - y(a);
      return Math.abs(d) < 1e-9 ? [y(a), 0, y(a), 0] : [y(a), tilt(g, a, d), y(b), -tilt(g, b, -d)];
    });
  return false;
}
export function rise(high: High | null | undefined, f: number) {
  // how high the rails are, some of the way through a plot
  if (!high) return 0;
  const [y0, m0, y1, m1] = high,
    g = 1 - f;
  return y0 * g * g * (1 + 2 * f) + m0 * f * g * g + y1 * f * f * (1 + 2 * g) - m1 * f * f * g;
}

// The one run the train makes: the longest loop, or the longest way in at one end and out at another,
// be it the edge of the world or the mountain. Track that leads nowhere waits until it leads somewhere.
export function routes(town: Town, map = tiles(town)): Route[] {
  const { grid } = town,
    key = (cell: number, side: number) => (map.get(cell)!.sides.length === 4 ? `${cell}:${side % 2}` : `${cell}`);
  let top: Run | null = null;
  const search = (cell: number, side: number, loop: boolean) => {
    // the longest way round, or through, from here
    let best = null as Run | null,
      budget = 2500;
    const here = new Set<string>(),
      steps: Step[] = [];
    const go = (c: number, s: number) => {
      const k = key(c, s),
        t = map.get(c)!;
      if (budget-- < 0) return;
      here.add(k);
      for (const pair of t.pairs) {
        if (!pair.includes(s)) continue;
        const to = pair[0] === s ? pair[1] : pair[0];
        if (to === null) continue;
        steps.push([c, s, to]);
        const done = () => {
          if (!best || steps.length > best.steps.length) best = { steps: [...steps], loop };
        };
        if (to === t.exit) {
          if (!loop) done();
        } else {
          const j = grid[c].near[to],
            back = grid[j].near.indexOf(c);
          if (loop && j === cell && back === side) {
            if (steps.length > 2) done();
          } else if (!here.has(key(j, back))) go(j, back);
        }
        steps.pop();
      }
      here.delete(k);
    };
    go(cell, side);
    return best;
  };
  for (const loop of [true, false])
    for (const [i, t] of map)
      for (const s of loop ? t.sides : [t.exit]) {
        if (s < 0 || (s === t.exit) === loop) continue;
        const got = search(i, s, loop);
        if (got && (!top || got.steps.length > top.steps.length)) top = got;
      }
  return top ? [survey(town, map, top)] : [];
}

function survey(town: Town, map: Track, { steps, loop }: Run): Route {
  const { grid, cells, land } = town,
    pts: V2[] = [],
    span: Span[] = [];
  const beyond = (c: number, s: number): V2 => {
    const m = sideMid(grid[c].poly, s),
      n = sideIn(grid[c].poly, s),
      k = grid[c].near[s] < 0 ? portalAt(town) - Math.hypot(...m) : DEEP;
    return [m[0] - n[0] * k, m[1] - n[1] * k];
  };
  if (!loop) pts.push(beyond(steps[0][0], steps[0][1]));
  for (const [c, s, to] of steps) {
    const at =
      pts.length > 1
        ? line(pts).L
        : pts.length
          ? Math.hypot(...[0, 1].map((k) => pts[0][k] - sideMid(grid[c].poly, s)[k]))
          : 0;
    pts.push(...curve(grid[c].poly, s, to));
    const pairs = map.get(c)!.pairs,
      k = pairs.findIndex((p) => p.includes(s) && p.includes(to));
    span.push({ cell: c, from: at, to: line(pts).L, high: map.get(c)!.high?.[k], flip: pairs[k][0] !== s });
  }
  if (!loop) pts.push(beyond(steps.at(-1)![0], steps.at(-1)![2]));
  if (!loop)
    for (const [c, s, last] of [
      [steps[0][0], steps[0][1], false],
      [steps.at(-1)![0], steps.at(-1)![2], true],
    ] as [number, number, boolean][]) {
      // no track past the mouth of the tunnel
      if (grid[c].near[s] >= 0) continue;
      const e = (last ? pts.pop() : pts.shift())!,
        n = sideIn(grid[c].poly, s),
        past = (p: V2) => (e[0] - p[0]) * n[0] + (e[1] - p[1]) * n[1] > -0.05;
      let cut = 0;
      while (pts.length > 2 && past(last ? pts.at(-1)! : pts[0])) {
        cut++;
        if (last) pts.pop();
        else pts.shift();
      }
      if (last) pts.push(e);
      else pts.unshift(e);
      if (cut && last) span.at(-1)!.to = line(pts).L;
      else if (cut) {
        const was = span[0].to,
          now = line(pts.slice(0, 12 - cut)).L;
        span.forEach((v, i) => {
          v.from = i ? v.from + now - was : 0;
          v.to += now - was;
        });
      }
    }
  const path = line(pts, loop),
    stops = span.filter((v) => cells[v.cell]!.kind === 'station').map((v) => (v.from + v.to) / 2 + 1);
  // A train must not be so long that it runs into itself where its own line crosses.
  let room = loop ? path.L - 1 : 99;
  span.forEach((a, i) =>
    span.forEach((b, j) => {
      if (j > i && a.cell === b.cell) room = Math.min(room, b.from - a.to, loop ? path.L - b.to + a.from : 99);
    }),
  );
  const dark: V2[] = []; // the stretches inside the mountain, in older links
  for (const v of span)
    if (land.kind[v.cell] === 'peak') {
      if (dark.length && dark.at(-1)![1] > v.from - 0.01) dark.at(-1)![1] = v.to;
      else dark.push([v.from, v.to]);
    }
  if (loop && dark.length > 1 && dark[0][0] < 0.01 && dark.at(-1)![1] > path.L - 0.01)
    dark.at(-1)![1] += dark.shift()![1];
  const inside = (s: number) =>
    dark.some(([a, b]) => (s > a + 0.4 && s < b - 0.4) || (loop && s + path.L > a + 0.4 && s + path.L < b - 0.4));
  const y = (s: number) => {
    if (loop) s = ((s % path.L) + path.L) % path.L;
    const v = span.find((q) => s <= q.to) ?? span.at(-1)!,
      f = Math.min(1, Math.max(0, (s - v.from) / (v.to - v.from)));
    return rise(v.high, v.flip ? 1 - f : f);
  };
  return {
    ...path,
    y,
    inside,
    span,
    stops,
    room,
    express: span.some((v) => cells[v.cell]!.rail === (town.edition > 4 ? 3 : 2)),
    cells: [...new Set(span.map((v) => v.cell))],
  };
}
