// Track. Neighbouring stretches join by themselves; a line that reaches the edge of the world runs
// out through a tunnel, and one that stops at the foot of the mountain runs into it. The train needs a
// loop to go round, or a way in and another way out.
import { curve, line, sideMid, sideIn } from './land.js';

// How far out, and how far in, the train is lost to sight. Where the plots reach the glass the way out may lie within the last of them.
export const DEEP = 1.1, portalAt = (town) => (town.edition < 4 ? 11.3 : 9.6);

// How the rails lie in each plot: which sides they reach, and which sides are joined.
export function tiles(town) {
  const { grid, cells, land } = town, out = new Map(), hill = (j) => j >= 0 && land.kind[j] === 'peak', { river } = land;
  const under = cells.some((c, i) => c?.rail && hill(i)); // older links have track laid under the mountain, and keep it
  cells.forEach((cell, i) => {
    if (!cell?.rail) return;
    const near = grid[i].near, sides = [0, 1, 2, 3].filter((s) => near[s] >= 0 && cells[near[s]]?.rail); let exit = -1;
    if (sides.length < 2) { // straight on if it can, and then the edge before the mountain; but never into the waterfall
      const rim = [0, 1, 2, 3].filter((s) => near[s] < 0), foot = [0, 1, 2, 3].filter((s) => !under && hill(near[s]) && !(river?.cells[0] === i && river.sides.get(i)[0] === s)), on = (s) => (s + 2) % 4 === sides[0];
      exit = rim.find(on) ?? foot.find(on) ?? rim[0] ?? foot[0] ?? -1; if (exit >= 0) sides.push(exit);
    }
    const n = sides.length, thru = sides.filter((s) => sides.includes((s + 2) % 4)), arm = sides.find((s) => !sides.includes((s + 2) % 4));
    const pairs = n === 0 ? [[0, 2]] : n === 1 ? [[sides[0], null]] : n === 2 ? [sides] : n === 3 ? [thru, [arm, thru[0]], [arm, thru[1]]] : [[0, 2], [1, 3]];
    out.set(i, { sides, exit, pairs });
  });
  return out;
}

// The one run the train makes: the longest loop, or the longest way in at one end and out at another,
// be it the edge of the world or the mountain. Track that leads nowhere waits until it leads somewhere.
export function routes(town, map = tiles(town)) {
  const { grid } = town, key = (cell, side) => (map.get(cell).sides.length === 4 ? `${cell}:${side % 2}` : `${cell}`); let top = null;
  const search = (cell, side, loop) => { // the longest way round, or through, from here
    let best = null, budget = 2500; const here = new Set(), steps = [];
    const go = (c, s) => {
      const k = key(c, s), t = map.get(c); if (budget-- < 0) return;
      here.add(k);
      for (const pair of t.pairs) {
        if (!pair.includes(s)) continue;
        const to = pair[0] === s ? pair[1] : pair[0]; if (to === null) continue; steps.push([c, s, to]);
        const done = () => { if (!best || steps.length > best.steps.length) best = { steps: [...steps], loop }; };
        if (to === t.exit) loop || done();
        else {
          const j = grid[c].near[to], back = grid[j].near.indexOf(c);
          if (loop && j === cell && back === side) { if (steps.length > 2) done(); } else if (!here.has(key(j, back))) go(j, back);
        }
        steps.pop();
      }
      here.delete(k);
    };
    go(cell, side); return best;
  };
  for (const loop of [true, false]) for (const [i, t] of map) for (const s of loop ? t.sides : [t.exit]) {
    if (s < 0 || (s === t.exit) === loop) continue;
    const got = search(i, s, loop); if (got && (!top || got.steps.length > top.steps.length)) top = got;
  }
  return top ? [survey(town, map, top)] : [];
}

function survey(town, map, { steps, loop }) {
  const { grid, cells, land } = town, pts = [], span = [];
  const beyond = (c, s) => { const m = sideMid(grid[c].poly, s), n = sideIn(grid[c].poly, s), k = grid[c].near[s] < 0 ? portalAt(town) - Math.hypot(...m) : DEEP; return [m[0] - n[0] * k, m[1] - n[1] * k]; };
  if (!loop) pts.push(beyond(steps[0][0], steps[0][1]));
  for (const [c, s, to] of steps) { const at = pts.length > 1 ? line(pts).L : pts.length ? Math.hypot(...[0, 1].map((k) => pts[0][k] - sideMid(grid[c].poly, s)[k])) : 0; pts.push(...curve(grid[c].poly, s, to)); span.push({ cell: c, from: at, to: line(pts).L }); }
  if (!loop) pts.push(beyond(steps.at(-1)[0], steps.at(-1)[2]));
  if (!loop) for (const [c, s, last] of [[steps[0][0], steps[0][1], false], [steps.at(-1)[0], steps.at(-1)[2], true]]) { // no track past the mouth of the tunnel
    if (grid[c].near[s] >= 0) continue; const e = last ? pts.pop() : pts.shift(), n = sideIn(grid[c].poly, s), past = (p) => (e[0] - p[0]) * n[0] + (e[1] - p[1]) * n[1] > -0.05;
    let cut = 0; while (pts.length > 2 && past(last ? pts.at(-1) : pts[0])) { cut++; if (last) pts.pop(); else pts.shift(); } if (last) pts.push(e); else pts.unshift(e);
    if (cut && last) span.at(-1).to = line(pts).L; else if (cut) { const was = span[0].to, now = line(pts.slice(0, 12 - cut)).L; span.forEach((v, i) => { v.from = i ? v.from + now - was : 0; v.to += now - was; }); }
  }
  const path = line(pts, loop), stops = span.filter((v) => cells[v.cell].kind === 'station').map((v) => (v.from + v.to) / 2 + 1);
  // A train must not be so long that it runs into itself where its own line crosses.
  let room = loop ? path.L - 1 : 99; span.forEach((a, i) => span.forEach((b, j) => { if (j > i && a.cell === b.cell) room = Math.min(room, b.from - a.to, loop ? path.L - b.to + a.from : 99); }));
  const dark = []; // the stretches inside the mountain, in older links
  for (const v of span) if (land.kind[v.cell] === 'peak') { if (dark.length && dark.at(-1)[1] > v.from - 0.01) dark.at(-1)[1] = v.to; else dark.push([v.from, v.to]); }
  if (loop && dark.length > 1 && dark[0][0] < 0.01 && dark.at(-1)[1] > path.L - 0.01) dark.at(-1)[1] += dark.shift()[1];
  const inside = (s) => dark.some(([a, b]) => (s > a + 0.4 && s < b - 0.4) || (loop && s + path.L > a + 0.4 && s + path.L < b - 0.4));
  return { ...path, inside, span, stops, room, express: span.some((v) => cells[v.cell].rail === 2), cells: [...new Set(span.map((v) => v.cell))] };
}
