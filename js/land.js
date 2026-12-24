// The lie of the land: a mountain at the back, and a river running from its foot to the glass.
import { rng } from './grid.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const RIM = 12.4, WATERLINE = -0.2;

export const sideMid = (poly, i) => [(poly[i][0] + poly[(i + 1) % 4][0]) / 2, (poly[i][1] + poly[(i + 1) % 4][1]) / 2];
export const centre = (poly) => [0, 1].map((k) => poly.reduce((s, p) => s + p[k], 0) / 4);
export function sideIn(poly, i) { // straight into the plot from one of its sides
  const a = poly[i], b = poly[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], c = centre(poly), m = sideMid(poly, i);
  return n[0] * (c[0] - m[0]) + n[1] * (c[1] - m[1]) < 0 ? [-n[0], -n[1]] : n;
}
// A smooth way through a plot from side to side, or to a stop in the middle. Water and rails both use it.
export function curve(poly, a, b = null, n = 10) {
  const P = sideMid(poly, a), u = sideIn(poly, a), c = centre(poly);
  const Q = b === null ? [c[0] + (c[0] - P[0]) * 0.3, c[1] + (c[1] - P[1]) * 0.3] : sideMid(poly, b), L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
  const w = b === null ? [(P[0] - Q[0]) / L, (P[1] - Q[1]) / L] : sideIn(poly, b), k = L * 0.42;
  return [...Array(n + 1)].map((_, i) => {
    const t = i / n, s = 1 - t, [e, f, g, h] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    return [0, 1].map((j) => e * P[j] + f * (P[j] + u[j] * k) + g * (Q[j] + w[j] * k) + h * Q[j]);
  });
}
// A path you can ask for the point `s` along it.
export function line(pts, loop = false) {
  const p = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1e-5), cum = [0];
  if (loop && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) > 1e-5) p.push(p[0]);
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = cum.at(-1);
  const at = (s) => {
    if (loop) s = ((s % L) + L) % L;
    let i = 1; while (i < p.length - 1 && cum[i] < s) i++;
    const f = (s - cum[i - 1]) / (cum[i] - cum[i - 1]);
    return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f];
  };
  const dir = (s, e = 0.3) => { const a = at(s - e), b = at(s + e), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return { pts: p, cum, L, loop, at, dir };
}

// The cheapest way from plot to plot.
export function way(grid, from, to, cost) {
  const best = new Map([[from, 0]]), prev = new Map(), open = new Set([from]);
  while (open.size) {
    let i = -1; for (const j of open) if (i < 0 || best.get(j) < best.get(i)) i = j;
    if (i === to) { const path = [i]; while (prev.has(path[0])) path.unshift(prev.get(path[0])); return path; }
    open.delete(i);
    for (const j of grid[i].near) if (j >= 0) { const c = best.get(i) + cost(j); if (c < (best.get(j) ?? Infinity)) { best.set(j, c); prev.set(j, i); open.add(j); } }
  }
  return null;
}

export const flat = (grid) => ({ kind: grid.map(() => 'flat'), h: grid.map(() => 0), river: null, peaks: [], at: () => 0, valley: () => [0, 0] });

export function makeLand(seed, grid) {
  const r = rng(seed * 613 + 29), kind = grid.map(() => 'flat'), h = grid.map(() => 0);
  const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), angle = (i) => Math.atan2(grid[i].c[1], grid[i].c[0]);
  // The mountain stands on the far side of the globe as it is first held.
  const a = -Math.PI / 2 + (r() - 0.5) * 1.5, top = [Math.cos(a) * 6.4, Math.sin(a) * 6.4], far = (i) => Math.hypot(grid[i].c[0] - top[0], grid[i].c[1] - top[1]);
  const near = grid.map((_, i) => i).sort((p, q) => far(p) - far(q)).slice(0, 10), peaks = [near[0]];
  for (const i of peaks) for (const j of grid[i].near) if (near.includes(j) && !peaks.includes(j)) peaks.push(j);
  const reach = Math.max(...peaks.map(far)) + 0.4;
  peaks.forEach((i) => { kind[i] = 'peak'; h[i] = 1.2 + 2.5 * (1 - far(i) / reach) ** 1.15; });
  peaks.sort((p, q) => h[q] - h[p]);

  // The river: out of the mountain's foot, across the town, away under the glass at the front.
  const foot = grid.map((_, i) => i).filter((i) => kind[i] === 'flat' && !grid[i].near.includes(-1) && grid[i].near.some((j) => kind[j] === 'peak')).sort((p, q) => Math.hypot(...grid[p].c) - Math.hypot(...grid[q].c));
  const out = Math.PI / 2 + (r() - 0.5) * 1.3, mouth = grid.map((_, i) => i).filter((i) => kind[i] === 'flat' && grid[i].near.includes(-1)).sort((p, q) => turn(angle(p), out) - turn(angle(q), out))[0];
  const luck = grid.map(() => r()), cells = way(grid, foot[0], mouth, (j) => (kind[j] === 'peak' ? 99 : 1 + luck[j] * 1.8 + (j !== mouth && grid[j].near.includes(-1) ? 3 : 0) + (grid[j].near.some((k) => kind[k] === 'peak') ? 2 : 0)));
  cells.forEach((i) => { kind[i] = 'river'; });
  const spring = grid[cells[0]].near.findIndex((j) => kind[j] === 'peak'), pts = [], span = new Map(), sides = new Map();
  { const m = sideMid(grid[cells[0]].poly, spring), n = sideIn(grid[cells[0]].poly, spring); pts.push([m[0] - n[0] * 0.3, m[1] - n[1] * 0.3]); }
  let from = spring;
  cells.forEach((i, k) => {
    const to = k < cells.length - 1 ? grid[i].near.indexOf(cells[k + 1]) : grid[i].near.indexOf(-1), at = line([...pts, sideMid(grid[i].poly, from)]).L;
    pts.push(...curve(grid[i].poly, from, to)); span.set(i, [at, line(pts).L]); sides.set(i, [from, to]);
    from = k < cells.length - 1 ? grid[cells[k + 1]].near.indexOf(i) : -1;
  });
  { const p = pts.at(-1), l = Math.hypot(...p); pts.push([p[0] / l * RIM, p[1] / l * RIM]); }
  const river = { cells, span, sides, ...line(pts) }, course = [...Array(91)].map((_, i) => river.at(river.L * i / 90));

  // Every plot is a level terrace; the ground between them slopes from one to the next.
  const pads = grid.map((g) => g.poly.map((p) => [g.c[0] + (p[0] - g.c[0]) * 0.74, g.c[1] + (p[1] - g.c[1]) * 0.74]));
  const off = (pad, x, z) => {
    let s = 0, inside = true, best = 1e9;
    for (let i = 0; i < 4; i++) {
      const [px, pz] = pad[i], [qx, qz] = pad[(i + 1) % 4], dx = qx - px, dz = qz - pz, c = Math.sign(dx * (z - pz) - dz * (x - px)), t = clamp(((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz));
      if (s && c && c !== s) inside = false; s = c || s; best = Math.min(best, Math.hypot(x - px - dx * t, z - pz - dz * t));
    }
    return inside ? 0 : best;
  };
  const hill = (x, z) => {
    if (Math.hypot(x - top[0], z - top[1]) > reach + 4) return 0;
    let sum = 0, w = 0;
    grid.forEach((g, i) => { if (Math.hypot(x - g.c[0], z - g.c[1]) > 4) return; const d = off(pads[i], x, z), k = 1 / (d * d + 0.0006) ** 1.4; sum += k * h[i]; w += k; });
    return w ? (sum / w) * (1 - smooth(10.2, 12, Math.hypot(x, z))) : 0;
  };
  const at = (x, z) => { let d = 9; for (const p of course) d = Math.min(d, Math.hypot(x - p[0], z - p[1])); const up = hill(x, z); return up - 0.55 * (1 - smooth(0.34, 0.86, d)) * (1 - clamp(up * 2.5)); };

  // Corners where only level plots meet: somewhere for a ski run to end.
  const corners = new Map();
  grid.forEach((g, i) => g.poly.forEach((p) => { const k = p.map((v) => v.toFixed(3)).join(); const e = corners.get(k) || { p, ok: true }; e.ok &&= kind[i] === 'flat'; corners.set(k, e); }));
  const landings = [...corners.values()].filter((e) => e.ok && Math.hypot(...e.p) < 9).map((e) => e.p);
  const valley = (i, want = 3.4) => { const c = grid[i].c; return landings.reduce((b, p) => { const s = Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - want) + Math.hypot(...p) * 0.12; return !b || s < b[0] ? [s, p] : b; }, null)[1]; };
  return { kind, h, river, peaks, at, valley };
}
