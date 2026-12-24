// Track. Neighbouring stretches join by themselves; a line that reaches the edge of the world runs
// out through a tunnel. A train needs a loop to go round, or a way in from outside.
import { curve, line, sideMid, sideIn } from './land.js';

export const PORTAL = 11.3;

// How the rails lie in each plot: which sides they reach, and which sides are joined.
export function tiles(town) {
  const { grid, cells } = town, out = new Map();
  cells.forEach((cell, i) => {
    if (!cell?.rail) return;
    const near = grid[i].near, sides = [0, 1, 2, 3].filter((s) => near[s] >= 0 && cells[near[s]]?.rail); let exit = -1;
    if (sides.length < 2 && near.includes(-1)) {
      const rim = [0, 1, 2, 3].filter((s) => near[s] < 0); exit = rim.find((s) => (s + 2) % 4 === sides[0]) ?? rim[0]; sides.push(exit);
    }
    const n = sides.length, thru = sides.filter((s) => sides.includes((s + 2) % 4)), arm = sides.find((s) => !sides.includes((s + 2) % 4));
    const pairs = n === 0 ? [[0, 2]] : n === 1 ? [[sides[0], null]] : n === 2 ? [sides] : n === 3 ? [thru, [arm, thru[0]], [arm, thru[1]]] : [[0, 2], [1, 3]];
    out.set(i, { sides, exit, pairs });
  });
  return out;
}

// Every run a train can make, longest first. Two lines may cross, but no two trains share a plot otherwise.
export function routes(town, map = tiles(town)) {
  const { grid } = town, used = new Set(), found = [];
  const key = (cell, side) => (map.get(cell).sides.length === 4 ? `${cell}:${side % 2}` : `${cell}`);
  let budget = 0;
  const search = (cell, side, loop) => { // the longest way on from here
    let best = null; const here = new Set(), steps = [];
    const go = (c, s) => {
      const k = key(c, s); if (budget-- < 0) return;
      here.add(k);
      for (const pair of map.get(c).pairs) {
        if (!pair.includes(s)) continue;
        const to = pair[0] === s ? pair[1] : pair[0], t = map.get(c); steps.push([c, s, to]);
        const end = (kind) => { if (!best || steps.length > best.steps.length) best = { steps: [...steps], end: kind }; };
        if (to === null) loop || end('stop');
        else if (to === t.exit) loop || end('exit');
        else {
          const j = grid[c].near[to], back = grid[j].near.indexOf(c), q = key(j, back);
          if (loop && j === cell && back === side) { if (steps.length > 2) end('loop'); } else if (!here.has(q) && !used.has(q)) go(j, back); else if (!loop) end('stop');
        }
        steps.pop();
      }
      here.delete(k);
    };
    budget = 2500; go(cell, side); return best;
  };
  for (const loop of [true, false]) for (;;) {
    let best = null;
    for (const [i, t] of map) for (const s of loop ? t.sides : [t.exit]) {
      if (s < 0 || s === t.exit === loop || used.has(key(i, s))) continue;
      const got = search(i, s, loop); if (got && (!best || got.steps.length > best.steps.length)) best = got;
    }
    if (!best) break;
    best.steps.forEach(([c, s]) => used.add(key(c, s))); found.push(survey(town, map, best, loop));
  }
  return found;
}

function survey(town, map, { steps, end }, loop) {
  const { grid, cells } = town, pts = [], span = [];
  const beyond = (c, s) => { const m = sideMid(grid[c].poly, s), n = sideIn(grid[c].poly, s), k = PORTAL - Math.hypot(...m); return [m[0] - n[0] * k, m[1] - n[1] * k]; };
  if (!loop) pts.push(beyond(steps[0][0], steps[0][1]));
  for (const [c, s, to] of steps) { const at = pts.length > 1 ? line(pts).L : pts.length ? Math.hypot(...[0, 1].map((k) => pts[0][k] - sideMid(grid[c].poly, s)[k])) : 0; pts.push(...curve(grid[c].poly, s, to)); span.push({ cell: c, from: at, to: line(pts).L }); }
  if (end === 'exit') pts.push(beyond(steps.at(-1)[0], steps.at(-1)[2]));
  const path = line(pts, loop), stops = span.filter((v) => cells[v.cell].kind === 'station').map((v) => (v.from + v.to) / 2 + 1);
  // A train must not be so long that it runs into itself where its own line crosses.
  let room = loop ? path.L - 1 : 99; span.forEach((a, i) => span.forEach((b, j) => { if (j > i && a.cell === b.cell) room = Math.min(room, b.from - a.to, loop ? path.L - b.to + a.from : 99); }));
  return { ...path, end, span, stops, room, crossings: span.filter((v) => map.get(v.cell).sides.length === 4), express: span.some((v) => cells[v.cell].rail === 2), cells: [...new Set(span.map((v) => v.cell))] };
}
