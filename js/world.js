// Turns a town into something alive: meshes, light, weather, people, a train.
import { Builder, MAT, rgb, trs, mul } from './mesh.js';
import { MODELS, conifer, person, penguin, deer, rails, wagon, sleigh, RAIL } from './models.js';
import { HOMES, WATER } from './town.js';
import { rng } from './grid.js';
import { BALL } from './render.js';
import { drawWord } from './letters.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const scale = (hex, k) => rgb(hex).map((v) => v * k);

// The light over twenty-four days: a pale first morning, a gold week, a red one, then the night.
const MOODS = [
  { t: 0.0, skyT: ['#5f9fcb', 0.85], skyB: ['#f3dccb', 0.72], sun: [-0.62, 0.62, 0.62], sunCol: ['#ffe6c4', 0.92], ambS: ['#a3c4ea', 0.44], ambG: ['#b9b4c0', 0.32], roomT: ['#a9cfc3', 0.62], roomB: ['#f1dcc2', 0.7], night: 0 },
  { t: 0.36, skyT: ['#4f98cc', 0.85], skyB: ['#ffdfae', 0.75], sun: [-0.7, 0.55, 0.55], sunCol: ['#ffcf88', 1.05], ambS: ['#9fc0e8', 0.42], ambG: ['#c4ab98', 0.32], roomT: ['#e9cf9f', 0.7], roomB: ['#f6dcb4', 0.78], night: 0.04 },
  { t: 0.62, skyT: ['#5d6fae', 0.9], skyB: ['#ff9566', 0.8], sun: [-0.86, 0.34, 0.38], sunCol: ['#ff8a4a', 1.25], ambS: ['#8f8ccb', 0.42], ambG: ['#b57f80', 0.32], roomT: ['#8d4a4f', 0.6], roomB: ['#c4705a', 0.62], night: 0.42 },
  { t: 0.82, skyT: ['#27336f', 0.8], skyB: ['#c07a98', 0.7], sun: [-0.7, 0.5, 0.5], sunCol: ['#9a86d8', 0.75], ambS: ['#6f78c0', 0.42], ambG: ['#6f5a80', 0.3], roomT: ['#2c4f4a', 0.62], roomB: ['#5a4340', 0.5], night: 0.8 },
  { t: 1.0, skyT: ['#0a1440', 0.8], skyB: ['#33589c', 0.62], sun: [-0.55, 0.62, 0.55], sunCol: ['#a6c4ff', 0.62], ambS: ['#5f80c8', 0.36], ambG: ['#3a4470', 0.26], roomT: ['#17493f', 0.75], roomB: ['#123a33', 0.62], night: 1 },
].map((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Array.isArray(v) && typeof v[0] === 'string' ? scale(...v) : v])));

export function mood(t) {
  let i = 0; while (i < MOODS.length - 2 && t > MOODS[i + 1].t) i++;
  const a = MOODS[i], b = MOODS[i + 1], f = clamp((t - a.t) / (b.t - a.t)), out = {};
  for (const k in a) out[k] = Array.isArray(a[k]) ? a[k].map((v, j) => v + (b[k][j] - v) * f) : a[k] + (b[k] - a[k]) * f;
  return out;
}

const SIZE = 1.17; // models are drawn for a slightly smaller plot
const FLAKES = 3400, DRIFT = 420;

export class World {
  constructor(gfx) {
    this.gfx = gfx; this.time = 0; this.plots = []; this.actors = []; this.sparks = []; this.day = 0; this.dusk = 0; this.aurora = 0; this.fade = 0; this.hover = -1;
    this.land(); this.weather(); this.base(); this.lit = -1;
    this.meshes = {};
    this.plaqueText = null;
  }
  make(fn) { const b = new Builder(); fn(b); return this.gfx.mesh(b.data); }

  // ---------- fixed scenery ----------
  land() {
    const r = rng(12);
    const y = (d, a) => (d > 8.45 ? (d - 8.45) * (0.42 + 0.16 * Math.sin(a * 5) + 0.1 * Math.sin(a * 11)) : 0);
    this.ground = { mesh: this.make((b) => {
      const R = [0, 1.5, 3, 4.5, 6, 7, 7.6, 8.45, 8.8, 9.2], seg = 72, up = [0, 1, 0];
      for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < seg; i++) {
        const a = (i / seg) * TAU, c = ((i + 1) / seg) * TAU, p = (d, q) => [Math.cos(q) * d, y(d, q), Math.sin(q) * d];
        b.quad(p(R[k], a), p(R[k], c), p(R[k + 1], c), p(R[k + 1], a), '#ffffff', MAT.ground, 0, [up, up, up, up]);
      }
      for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + r() * 0.1, d = 8.72 + r() * 0.12; conifer(b, r, Math.cos(a) * d, Math.sin(a) * d, 0.42 + r() * r() * 0.8, { y: y(d, a) - 0.04, tint: 0.3 }); }
    }) };
  }
  base() {
    this.stand = { mesh: this.make((b) => {
      b.lathe([[9.15, 0.1], [9.3, 0.32], [9.62, 0.34], [9.86, 0.16], [9.86, -0.12], [9.7, -0.26]], 96, '#d9a441', MAT.metal);
      b.lathe([[9.7, -0.26], [9.62, -0.42], [9.86, -1.1], [10.2, -1.9], [10.62, -2.5]], 96, '#8f1d1e', MAT.metal);
      b.lathe([[10.62, -2.5], [10.8, -2.56], [10.86, -2.72], [10.78, -2.88]], 96, '#d9a441', MAT.metal);
      b.lathe([[10.78, -2.88], [11.0, -3.0], [11.25, -3.3], [11.3, -3.8]], 96, '#6d1517', MAT.metal);
      const n = 24, A = 0.44, at = (a, y, d) => [Math.sin(a) * d, y, Math.cos(a) * d], rad = (y) => 9.72 + (-0.45 - y) * 0.36;
      for (let i = 0; i < n; i++) {
        const a = -A + (2 * A * i) / n, c = -A + (2 * A * (i + 1)) / n, u0 = i / n, u1 = (i + 1) / n, t = -0.62, l = -1.9;
        const v = [[at(a, l, rad(l) + 0.1), [u0, 0, 0]], [at(c, l, rad(l) + 0.1), [u1, 0, 0]], [at(c, t, rad(t) + 0.1), [u1, 1, 0]], [at(a, t, rad(t) + 0.1), [u0, 1, 0]]];
        const nn = (q) => [Math.sin(q), 0.3, Math.cos(q)];
        for (const [x, y, z] of [[0, 1, 2], [0, 2, 3]]) [x, y, z].forEach((k) => { const q = k === 0 || k === 3 ? a : c, N = nn(q); b.d.push(...v[k][0], ...N, ...v[k][1], MAT.plaque, 0); });
      }
    }) };
  }
  // Twenty-four little lamps around the stand, one for each day used.
  lamps(day) {
    if (day === this.lit) return; this.lit = day;
    this.gfx.free(this.days?.mesh);
    this.days = { mesh: this.make((b) => { for (let i = 0; i < 24; i++) {
      const a = (-82 + (i * 164) / 23) * Math.PI / 180, x = Math.sin(a), z = Math.cos(a);
      b.at(x * 10.36, -2.2, z * 10.36, () => { b.at(0, 0, 0, () => b.lathe([[0.25, 0], [0.27, 0.07], [0.19, 0.09]], 14, '#d9a441', MAT.metal), { rx: Math.PI / 2 - 0.35 }); b.ball(0, 0, 0.07, 0.19, i < day ? (i % 2 ? '#ffc766' : '#ff7a4a') : '#4a2024', i < day ? MAT.bulb : MAT.bare, 0, 12); }, { ry: a });
    } }) };
  }
  name(text) {
    if (text === this.plaqueText) return; this.plaqueText = text;
    const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 160 }), c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#f0cf86'); g.addColorStop(0.5, '#d8a64c'); g.addColorStop(1, '#b98232');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 160); c.strokeStyle = '#7a4a1c'; c.lineWidth = 5; c.strokeRect(14, 14, 996, 132);
    for (const x of [38, 986]) { c.fillStyle = '#7a4a1c'; c.beginPath(); c.arc(x, 80, 9, 0, 7); c.fill(); }
    if (text) drawWord(c, text, 512, 46, 68, { fill: '#5a2410', shade: '#f7dfa6', edge: '#d8a64c', snow: false, maxWidth: 860, weight: 1.9 });
    this.gfx.setPlaque(cv);
  }

  // ---------- the town ----------
  show(town, { pop = true } = {}) {
    const fresh = this.town !== town; this.town = town;
    if (fresh) { this.plots.forEach((p) => this.drop(p)); this.plots = []; this.outline(); }
    const { looks } = town.look;
    town.grid.forEach((g, i) => {
      const cell = town.cells[i], sides = g.near.map((j) => {
        const k = j < 0 ? null : town.cells[j]?.kind ?? null;
        return { kind: k, home: HOMES.has(k), wall: cell?.kind === 'house' && k === 'house' ? town.cells[j].n : 0, water: WATER.has(k) && WATER.has(cell?.kind), road: j >= 0 && !k };
      });
      const look = looks[i] === 'empty' && town.day > 5 + ((i * 7 + town.seed) % 15) ? 'woods' : looks[i]; // the forest creeps in
      const sig = JSON.stringify([look, cell?.n, sides]);
      if (this.plots[i]?.sig === sig) return;
      const old = this.plots[i], same = old && old.look === look && old.n === cell?.n;
      if (old) this.drop(old);
      this.plots[i] = this.build(i, g, look, cell, sides, sig);
      this.plots[i].born = !pop ? -9 : same ? old.born : this.time;
    });
    this.populate(town);
    this.lamps(town.day); this.name(town.day ? town.name : '');
    this.wantAurora = looks.includes('aurora') ? 1 : 0;
  }
  drop(p) { this.gfx.free(p.mesh); p.parts.forEach((q) => this.gfx.free(q.mesh)); }
  build(i, g, look, cell, sides, sig) {
    const r = rng(this.town.seed * 131 + i * 977 + (cell ? 7 : 3)), b = new Builder();
    const open = [0, 1, 2, 3].filter((k) => sides[k].road), wet = [0, 1, 2, 3].filter((k) => sides[k].water || (look === 'lighthouse' && WATER.has(sides[k].kind)));
    const plot = { look, n: cell?.n, sig, parts: [], lights: [], smokes: [], c: g.c, top: 1, hop: -9 };
    const ctx = {
      r, n: cell?.n ?? 0, sides, poly: g.poly.map((p) => [(p[0] - g.c[0]) / SIZE, (p[1] - g.c[1]) / SIZE]), front: wet[0] ?? open[Math.floor(r() * open.length)] ?? 0, now: () => new Date(), top: 1,
      light: (x, z, col, rad, k, fire = false) => plot.lights.push({ x: x * SIZE, z: z * SIZE, col: rgb(col), rad: rad * SIZE, k, fire, ph: r() * 9 }),
      smoke: (x, y, z, kind) => plot.smokes.push({ x: x * SIZE, y: y * SIZE, z: z * SIZE, kind, wait: r() }),
      part: (fn, move, o = {}) => plot.parts.push({ mesh: this.make(fn), move, ...o }),
    };
    MODELS[look](b, ctx);
    plot.top = ctx.top * SIZE; plot.mesh = b.d.length ? this.gfx.mesh(b.data) : null;
    return plot;
  }
  outline() { // the plots, drawn as faint seams in the snow
    this.gfx.free(this.seams?.mesh);
    this.seams = { mesh: this.make((b) => { for (const g of this.town.grid) g.poly.forEach((p, i) => { const q = g.poly[(i + 1) % 4], k = 0.955, f = (v) => [g.c[0] + (v[0] - g.c[0]) * k, 0.03, g.c[1] + (v[1] - g.c[1]) * k], w = (v) => [g.c[0] + (v[0] - g.c[0]) * (k - 0.045), 0.03, g.c[1] + (v[1] - g.c[1]) * (k - 0.045)]; b.quad(f(p), f(q), w(q), w(p), '#5f7fae', MAT.line, 0.5); }); }) };
  }
  point(cell, ok = true) { // the plot under the finger
    const key = cell < 0 ? -1 : `${cell}${ok}${this.plots[cell]?.sig}`; if (key === this.pointKey) return; this.pointKey = key; this.hover = cell;
    this.gfx.free(this.cursor?.mesh); this.cursor = null; if (cell < 0) return;
    const g = this.town.grid[cell], col = ok ? '#ff5a3c' : '#6f7480';
    this.cursor = { mesh: this.make((b) => g.poly.forEach((p, i) => { const q = g.poly[(i + 1) % 4], f = (v, k) => [g.c[0] + (v[0] - g.c[0]) * k, 0.06, g.c[1] + (v[1] - g.c[1]) * k]; b.quad(f(p, 0.98), f(q, 0.98), f(q, 0.88), f(p, 0.88), col, MAT.line, 1); b.quad(f(p, 0.88), f(q, 0.88), f(q, 0), f(p, 0), col, MAT.line, 0.13); })) };
  }

  // ---------- inhabitants ----------
  stock(key, fn) { return (this.meshes[key] ??= this.make(fn)); }
  populate(town) {
    const { looks, rinks, forests, homes, wonders } = town.look, grid = town.grid, keep = (kind) => this.actors.filter((a) => a.kind === kind);
    const list = [], r = rng(town.seed + 77);
    const roads = grid.map((_, i) => ['street', 'market', 'edge'].includes(looks[i]));
    const walkers = keep('walker').filter((a) => roads[a.at] || roads[a.to]);
    const want = Math.min(16, Math.round(homes.length * 1.7));
    while (walkers.length < want) {
      const h = homes[walkers.length % homes.length], doors = grid[h].near.filter((j) => j >= 0 && roads[j]); if (!doors.length) { if (walkers.length % homes.length === homes.length - 1 || homes.length === 1) break; homes.push(homes.shift()); if (this.tries++ > 20) break; continue; }
      const k = walkers.length, at = doors[Math.floor(Math.random() * doors.length)];
      walkers.push({ kind: 'walker', mesh: this.stock('p' + (k % 9), (b) => person(b, rng(k * 31 + 5))), at, to: at, f: 1, x: grid[at].c[0], z: grid[at].c[1], ry: 0, ph: k, off: [Math.random() - 0.5, Math.random() - 0.5], pause: Math.random() * 2 });
    }
    this.tries = 0; list.push(...walkers); this.roads = roads;
    rinks.forEach((g, gi) => {
      const pts = g.map((i) => grid[i].c), c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]), path = g.length > 2 ? [...pts].sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0])) : pts;
      for (let k = 0; k < g.length + 1; k++) list.push({ kind: 'skater', mesh: this.stock('p' + ((k * 2 + gi) % 9), (b) => person(b, rng(((k * 2 + gi) % 9) * 31 + 5))), move: (t) => {
        const q = (u) => { const n = path.length, x = ((u % n) + n) % n, i = Math.floor(x), f = x - i, [a, b, d, e] = [-1, 0, 1, 2].map((o) => path[(i + o + n) % n]); return [0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * f * f + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * f ** 3)); };
        const u = t * 0.32 + (k / (g.length + 1)) * path.length, a = q(u), b = q(u + 0.02), w = Math.sin(t * 2.4 + k) * 0.16, ry = Math.atan2(b[0] - a[0], b[1] - a[1]) + (k === 1 ? t * 5 : Math.cos(t * 2.4 + k) * 0.35);
        return trs(c[0] + (a[0] - c[0]) * 0.9 + w * 0.6, 0.03, c[1] + (a[1] - c[1]) * 0.9 + w * 0.4, ry, 0.13, Math.cos(t * 2.4 + k) * 0.12);
      } });
    });
    forests.forEach((g) => { let n = 0; g.forEach((i) => grid[i].near.forEach((j, e) => { if (n > 3 || j < i || !g.includes(j)) return; const a = grid[i].poly[e], b = grid[i].poly[(e + 1) % 4], ry = r() * TAU, k = n++; list.push({ kind: 'deer', mesh: this.stock('d' + (k % 3), (q) => deer(q, rng(k + 3))), move: (t) => trs((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, ry + Math.sin(t * 0.23 + k) * 0.5, Math.max(0, Math.sin(t * 0.4 + k * 2)) * 0.09, 0, 1.1) }); })); });
    if (wonders.has('penguins')) { const at = wonders.get('penguins'), j = grid[at].near.find((q) => q >= 0 && WATER.has(town.cells[q]?.kind)), [x, z] = grid[j].c, [hx, hz] = grid[at].c; for (let k = 0; k < 5; k++) list.push({ kind: 'penguin', mesh: this.stock('pen', penguin), move: (t) => { const f = 0.35 + 0.3 * Math.sin(t * 0.35 + k * 1.3), s = (k - 2) * 0.17, dx = x - hx, dz = z - hz, l = Math.hypot(dx, dz), slide = k === 2; return trs(hx + dx * (0.45 + f * 0.55) - (dz / l) * s * 1.8, slide ? 0.13 : Math.abs(Math.sin(t * 5 + k)) * 0.03, hz + dz * (0.45 + f * 0.55) + (dx / l) * s * 1.8, Math.atan2(dx, dz) + (Math.cos(t * 0.35 + k * 1.3) < 0 ? Math.PI : 0), slide ? 1.45 : 0, slide ? 0 : Math.sin(t * 5 + k) * 0.13, 0.92); } }); }
    if (wonders.has('railway')) {
      this.railBorn ??= this.time;
      list.push({ kind: 'rail', mesh: this.stock('rail', rails), move: () => trs(0, -0.12 * (1 - clamp((this.time - this.railBorn) * 1.4)), 0) });
      for (let i = 0; i < 4; i++) list.push({ kind: 'train', i, mesh: this.stock('w' + i, (b) => wagon(b, rng(i + 9), i)), move: (t) => { const a = t * 0.16 - i * 0.142; return trs(Math.cos(a) * RAIL, 0.06, Math.sin(a) * RAIL, -a, 0, 0, clamp((this.time - this.railBorn - i * 0.15) * 2)); } });
    } else this.railBorn = undefined;
    if (wonders.has('sleigh')) {
      this.sleighBorn ??= this.time;
      const fly = (t, lag) => { const a = -(t - this.sleighBorn) * 0.42 + lag, y = 9.4 + Math.sin(a * 2) * 0.7, R = 5.6; return trs(Math.cos(a) * R, y, Math.sin(a) * R, Math.PI - a, -Math.cos(a * 2) * 0.22, 0.16, 1.05 * clamp((this.time - this.sleighBorn) * 0.8)); };
      list.push({ kind: 'sleigh', mesh: this.stock('sleigh', (b) => sleigh(b, rng(4))), move: (t) => fly(t, 0) });
      for (let k = 0; k < 3; k++) for (const s of k === 2 ? [0] : [-0.17, 0.17]) list.push({ kind: 'team', mesh: this.stock(k === 2 ? 'rudolph' : 'd1', (b) => deer(b, rng(4), { glow: k === 2 })), move: (t) => mul(fly(t, -0.2 - k * 0.125), trs(s, Math.sin(t * 7 + k * 2 + s * 9) * 0.05, 0, 0, Math.sin(t * 7 + k * 2 + s * 9) * 0.12, 0, 0.62)) });
    } else this.sleighBorn = undefined;
    this.actors = list; this.fireAt = wonders.has('fireworks') ? town.grid[wonders.get('fireworks')].c : null;
  }
  walk(a, dt) {
    if (a.pause > 0) { a.pause -= dt; return; }
    const g = this.town.grid, p = g[a.to].c, tx = p[0] + a.off[0] * 0.5, tz = p[1] + a.off[1] * 0.5, dx = tx - a.x, dz = tz - a.z, l = Math.hypot(dx, dz);
    if (l < 0.06) {
      a.at = a.to; const next = g[a.at].near.filter((j) => j >= 0 && this.roads[j]);
      if (next.length) a.to = next[Math.floor(Math.random() * next.length)];
      a.off = [Math.random() - 0.5, Math.random() - 0.5]; a.pause = Math.random() < 0.4 ? Math.random() * 3 : 0; a.still = !next.length; return;
    }
    const v = Math.min(l, 0.5 * dt); a.x += (dx / l) * v; a.z += (dz / l) * v;
    const want = Math.atan2(dx, dz); a.ry += Math.atan2(Math.sin(want - a.ry), Math.cos(want - a.ry)) * Math.min(1, dt * 6);
  }

  // ---------- weather ----------
  weather() {
    const n = FLAKES; this.f = { p: new Float32Array(n * 3), v: new Float32Array(n * 3), s: new Float32Array(n), up: new Uint8Array(n), q: new Float32Array(n) };
    for (let i = 0; i < n; i++) { this.f.s[i] = 0.05 + Math.random() ** 3 * 0.09; this.f.q[i] = Math.random() * TAU; if (i < DRIFT) this.release(i, Math.random()); }
    this.clouds = [...Array(130)].map(() => ({ a: Math.random() * TAU, d: Math.sqrt(Math.random()) * 8, y: Math.random() * 11, s: 4 + Math.random() * 3.4, w: 0.6 + Math.random() }));
    this.wind = 0; this.air = DRIFT; this.settled = 1;
  }
  release(i, high = 1) { const a = Math.random() * TAU, y = high * 12.6 + 0.3, R = Math.sqrt(Math.max(0, 92 - (y - BALL.y) ** 2)) * Math.sqrt(Math.random()), f = this.f; f.p.set([Math.cos(a) * R, y, Math.sin(a) * R], i * 3); f.v.set([0, -0.8, 0], i * 3); f.up[i] = 1; }
  stir(power) {
    this.wind = Math.min(3.2, this.wind + power); const f = this.f;
    for (let i = 0; i < FLAKES; i++) if (!f.up[i] && Math.random() < power * 0.75) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 8.4; f.p.set([Math.cos(a) * d, 0.1 + Math.random() * 1.5, Math.sin(a) * d], i * 3); f.v.set([Math.random() * 2 - 1, 2 + Math.random() * 7 * Math.min(1.6, power), Math.random() * 2 - 1], i * 3); f.up[i] = 1; }
  }
  blow(dt) {
    const { p, v, up, q } = this.f, t = this.time, E = this.wind; let air = 0;
    const k = 1 - Math.exp(-dt * (1.1 + E)), rest = [];
    for (let i = 0; i < FLAKES; i++) {
      if (!up[i]) { if (rest.length < 6) rest.push(i); continue; } air++;
      const o = i * 3, x = p[o], y = p[o + 1], z = p[o + 2], w = E * (0.75 + 0.35 * Math.sin(y * 0.5 + q[i]));
      const gx = -z * w * 0.55 + Math.sin(y * 0.8 + t * 1.1 + q[i]) * (0.35 + E * 1.4), gz = x * w * 0.55 + Math.cos(y * 0.7 - t * 0.9 + q[i]) * (0.35 + E * 1.4), gy = -0.95 - (q[i] % 1) * 0.6 + Math.sin(x * 0.45 + t * 1.7 + q[i]) * E * 3.1 + E * 0.5;
      v[o] += (gx - v[o]) * k; v[o + 1] += (gy - v[o + 1]) * k; v[o + 2] += (gz - v[o + 2]) * k;
      p[o] += v[o] * dt; p[o + 1] += v[o + 1] * dt; p[o + 2] += v[o + 2] * dt;
      const d = Math.hypot(p[o], p[o + 1] - BALL.y, p[o + 2]);
      if (d > 9.6) { const s = 9.6 / d; p[o] *= s; p[o + 1] = BALL.y + (p[o + 1] - BALL.y) * s; p[o + 2] *= s; }
      if (p[o + 1] < 0.08) { if (E < 0.5) up[i] = 0; else { p[o + 1] = 0.1; v[o + 1] = 2 + E * 2; } }
    }
    this.wind *= Math.exp(-dt / 1.9); if (air < DRIFT) rest.forEach((i) => this.release(i, 0.75 + Math.random() * 0.25));
    this.air = air; const want = 1 - clamp((air - DRIFT) / (FLAKES - DRIFT) * 1.15); this.settled += (want - this.settled) * (1 - Math.exp(-dt * (want < this.settled ? 5 : 1.2)));
  }
  puff(cell, n = 34) { const [x, z] = this.town.grid[cell].c; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 1.2 + Math.random() * 1.8; this.sparks.push({ x: x + Math.cos(a) * 0.7, y: 0.1, z: z + Math.sin(a) * 0.7, vx: Math.cos(a) * s, vy: 0.8 + Math.random() * 2.2, vz: Math.sin(a) * s, g: -4, life: 0.9, max: 0.9, size: 0.2 + Math.random() * 0.3, col: [0.9, 0.93, 1], a: 0.65, drag: 1.5 }); } }
  burst(x, y, z, n, col, speed) { for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * TAU, q = Math.sqrt(1 - u * u), s = speed * (0.8 + Math.random() * 0.3), l = 0.9 + Math.random() * 0.8; this.sparks.push({ x, y, z, vx: Math.cos(a) * q * s, vy: u * s, vz: Math.sin(a) * q * s, g: -0.9, life: l, max: l, size: 0.13, col, a: 0, drag: 1.5 }); } }

  // ---------- time passes ----------
  update(dt, light) {
    this.time += dt; this.dusk += (light - this.dusk) * (1 - Math.exp(-dt * 1.6)); this.aurora += ((this.wantAurora || 0) - this.aurora) * (1 - Math.exp(-dt)); this.light = mood(this.dusk);
    this.blow(dt);
    for (const a of this.actors) if (a.kind === 'walker') this.walk(a, dt);
    for (const p of this.plots) for (const s of p.smokes) {
      s.wait -= dt; if (s.wait > 0 || this.sparks.length > 2400) continue; const x = p.c[0] + s.x, z = p.c[1] + s.z, R = Math.random;
      if (s.kind === 'spark') { s.wait = 0.07; this.sparks.push({ x: x + (R() - 0.5) * 0.2, y: s.y, z: z + (R() - 0.5) * 0.2, vx: (R() - 0.5) * 0.5, vy: 1 + R(), vz: (R() - 0.5) * 0.5, g: 0.3, life: 1.2, max: 1.2, size: 0.06, col: [5, 1.7, 0.4], a: 0, drag: 0.2 }); }
      else { const steam = s.kind === 'steam'; s.wait = steam ? 0.16 : 0.34; const l = steam ? 2 : 3.4; this.sparks.push({ x: x + (R() - 0.5) * (steam ? 0.7 : 0.05), y: s.y, z: z + (R() - 0.5) * (steam ? 0.7 : 0.05), vx: 0.1 + R() * 0.08, vy: steam ? 0.4 : 0.55, vz: 0.05, g: 0, life: l, max: l, size: steam ? 0.35 : 0.16, grow: steam ? 0.5 : 0.28, col: null, a: steam ? 0.3 : 0.42, drag: 0.1 }); }
    }
    const engine = this.actors.find((a) => a.kind === 'train');
    if (engine && Math.random() < dt * 9) { const m = engine.move(this.time), l = 2.2; this.sparks.push({ x: m[9] + m[6] * 0.38, y: 0.98, z: m[11] + m[8] * 0.38, vx: 0, vy: 0.8, vz: 0, g: 0, life: l, max: l, size: 0.2, grow: 0.4, col: null, a: 0.5, drag: 0.3 }); }
    const sl = this.actors.find((a) => a.kind === 'sleigh');
    if (sl) for (let i = 0; i < 3; i++) { const m = sl.move(this.time), l = 1 + Math.random(); this.sparks.push({ x: m[9] + (Math.random() - 0.5) * 0.3, y: m[10] + (Math.random() - 0.5) * 0.2, z: m[11] + (Math.random() - 0.5) * 0.3, vx: 0, vy: -0.2, vz: 0, g: -0.35, life: l, max: l, size: 0.075, col: [3.2, 2, 0.7], a: 0, drag: 0.5 }); }
    if (this.fireAt && (this.nextFire = (this.nextFire ?? 0.8) - dt) < 0) { this.nextFire = 0.9 + Math.random() * 1.6; const c = [[5, 1.2, 0.6], [4.5, 3, 0.9], [0.8, 3.6, 1.9], [1.2, 2.2, 5], [4.5, 1.2, 3.4]][Math.floor(Math.random() * 5)]; this.burst(this.fireAt[0] * 0.6 + (Math.random() - 0.5) * 5, 7.6 + Math.random() * 3, this.fireAt[1] * 0.6 + (Math.random() - 0.5) * 5, 90, c, 2.6 + Math.random()); }
    this.sparks = this.sparks.filter((s) => { s.life -= dt; if (s.life <= 0) return false; const d = Math.exp(-dt * s.drag); s.vx *= d; s.vz *= d; s.vy = s.vy * d + s.g * dt; s.x += s.vx * dt; s.y = Math.max(0.03, s.y + s.vy * dt); s.z += s.vz * dt; if (s.grow) s.size += s.grow * dt; return true; });
  }

  // How a plot is standing right now: springing up, or hopping to its bar of the song.
  pose(p) {
    const a = this.time - p.born, h = this.time - p.hop; let sy = 1, sx = 1, y = 0;
    if (a < 1.4) { const e = 1 - Math.exp(-5.5 * a) * Math.cos(13 * a); sy = Math.max(0.01, e); sx = Math.max(0.01, 1 - Math.exp(-9 * a) * (1 + 0) + (1 - e) * -0.18 * Math.exp(-2 * a)); }
    if (h >= 0 && h < 1.1) { const e = Math.exp(-3.4 * h); sy *= 1 + 0.2 * e * Math.sin(h * 15 + 0.3); sx *= 1 - 0.1 * e * Math.sin(h * 15 + 0.3); y = Math.max(0, Math.sin(Math.min(Math.PI, h * 9))) * 0.32; }
    return trs(p.c[0], y, p.c[1], 0, 0, 0, [sx * SIZE, sy * SIZE, sx * SIZE]);
  }
  hop(cell) { if (this.plots[cell]) this.plots[cell].hop = this.time; }

  // Hand the renderer everything it needs.
  scene({ still = false } = {}) {
    const t = this.time, solid = [this.ground], clear = [], L = this.light, lamps = this.gfx.lamps, pts = this.gfx.points; lamps.n = 0; pts.n = 0;
    for (const p of this.plots) {
      const m = this.pose(p); if (p.mesh) solid.push({ mesh: p.mesh, m });
      for (const q of p.parts) { let a = q.move(t); if (a.in) a = mul(a.in, a.m); (q.glass ? clear : solid).push({ mesh: q.mesh, m: mul(m, a) }); }
      for (const l of p.lights) if (lamps.n < lamps.max) { const f = l.fire ? 0.8 + 0.2 * Math.sin(t * 11 + l.ph) * Math.sin(t * 7.3) : 0.95 + 0.05 * Math.sin(t * 2 + l.ph), k = l.k * f * (m[4] / SIZE) * 1.5; lamps.data.set([p.c[0] + l.x, 0, p.c[1] + l.z, l.rad * 3.1, l.col[0] * k, l.col[1] * k, l.col[2] * k, 1], lamps.n++ * 8); }
    }
    for (const a of this.actors) solid.push({ mesh: a.mesh, m: a.kind === 'walker' ? trs(a.x, a.pause > 0 || a.still ? 0 : Math.abs(Math.sin(t * 7 + a.ph)) * 0.035, a.z, a.ry, 0, a.pause > 0 || a.still ? 0 : Math.sin(t * 7 + a.ph) * 0.07) : a.move(t) });
    if (this.fade > 0.01 && !still) { clear.push(this.seams); if (this.cursor) clear.push(this.cursor); }
    const white = [0, 1, 2].map((i) => (L.ambS[i] + L.sunCol[i] * 0.42) * 0.95 + L.night * 0.16), add = (x, y, z, s, r, g, b, a) => { if (pts.n < pts.max) pts.data.set([x, y, z, s, r, g, b, a], pts.n++ * 8); };
    if (this.wind > 0.06) for (const c of this.clouds) { const a = c.a + t * c.w * 0.9, k = 0.27 * clamp(this.wind * 0.85), y = 0.6 + ((c.y + t * c.w) % 11), R = Math.min(c.d, Math.sqrt(Math.max(0, 50 - (y - 4) ** 2))); add(Math.cos(a) * R, y, Math.sin(a) * R, c.s, white[0] * k, white[1] * k, white[2] * k, k); }
    for (const s of this.sparks) { const k = clamp(s.life / s.max * (s.col ? 1.6 : 1.1)) * (s.col ? 1 : clamp((s.max - s.life) * 4)); if (s.a) { const c = s.col ? white : white.map((v) => v * 0.85), a = s.a * k; add(s.x, s.y, s.z, s.size, c[0] * a, c[1] * a, c[2] * a, a); } else add(s.x, s.y, s.z, s.size, s.col[0] * k, s.col[1] * k, s.col[2] * k, 0); }
    const { p, s, up } = this.f; for (let i = 0; i < FLAKES; i++) if (up[i]) add(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], s[i], white[0], white[1], white[2], 0.92);
    return { solid, clear, outside: [this.stand, this.days], light: L, time: t, snow: this.settled, aurora: this.aurora, fade: this.fade };
  }

  // Which plot does this ray hit? Tall things count, not only the ground they stand on.
  pick(o, d) {
    if (!this.town || d[1] >= 0) return -1;
    const inside = (g, x, z) => { let s = 0; for (let i = 0; i < 4; i++) { const a = g.poly[i], b = g.poly[(i + 1) % 4], c = Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])); if (s && c && c !== s) return false; s = c || s; } return true; };
    for (let t = (6.5 - o[1]) / d[1], end = -o[1] / d[1]; ; t += 0.09) {
      const last = t >= end; if (last) t = end; const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t;
      if (x * x + z * z < 52) for (let i = 0; i < this.town.grid.length; i++) { const g = this.town.grid[i]; if ((last || y < Math.min(this.plots[i].top, 4.6) * 0.85) && Math.hypot(x - g.c[0], z - g.c[1]) < (last ? 2.2 : 0.8) && inside(g, x, z)) return i; }
      if (last) return -1;
    }
  }
}
