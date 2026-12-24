// Everything on the table that is not the globe: the switch on its stand, the postcard, the stamp binder.
// Positions are in the room, which stays put while the globe turns.
import { MAT, trs, mul } from './mesh.js';
import { drawWord } from './letters.js';

const TOP = -3.78, ease = (t) => 1 - (1 - t) ** 3;
export const PLATE = { a: 0.44, y: -1.26, r: 10.12 }, KNOB = { a: 0.67, y: -1.3, r: 10.14 }, GROWN = 1.2;
const SIZES = { card: [7.8, 5.2, 0.05], binder: [6.1, 8.84, 1.05] };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class Table {
  constructor(world) {
    this.w = world; this.level = 2; this.lever = 1; this.props = {}; // level: 0 off, 1 low, 2 high
    const { gfx } = world, sheet = (b, w, d, y) => { const v = [[-w / 2, d / 2, 0, 0], [w / 2, d / 2, 1, 0], [w / 2, -d / 2, 1, 1], [-w / 2, -d / 2, 0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [x, z, u, t] = v[i]; b.d.push(x, y, z, 0, 1, 0, u, t, 0, MAT.paper, 0); } };
    const shade = (w, d) => world.make((b) => { const o = 1.5, ring = [[1, 1], [1, -1], [-1, -1], [-1, 1]], P = (k, e) => [ring[k % 4][0] * (w / 2 + e) + 0.25, 0, ring[k % 4][1] * (d / 2 + e) + 0.3], put = (p, a) => b.d.push(...p, 0, 1, 0, 0, 0, 0, MAT.shade, a); for (let k = 0; k < 4; k++) { const [i, j, m, n] = [P(k, -0.3), P(k + 1, -0.3), P(k + 1, o), P(k, o)]; put(i, 0.55); put(j, 0.55); put(m, 0); put(i, 0.55); put(m, 0); put(n, 0); put(i, 0.55); put(j, 0.55); put([0.25, 0, 0.3], 0.55); } });
    const body = { card: (b) => { const [w, d] = SIZES.card; b.box(0, 0, 0, w, 0.05, d, '#fbf5e9', MAT.bare); sheet(b, w, d, 0.056); },
      binder: (b) => { const [w, d, h] = SIZES.binder; b.box(0, 0, 0, w, 0.14, d, '#1f5a50', MAT.bare); b.box(0.1, 0.14, 0, w - 0.45, h - 0.28, d - 0.35, '#efe4cb', MAT.bare); for (let i = 1; i < 6; i++) b.box(0.1, 0.14 + i * 0.13, 0, w - 0.43, 0.012, d - 0.33, '#c9b78f', MAT.bare); b.box(0, h - 0.14, 0, w, 0.14, d, '#1f5a50', MAT.bare); b.box(-w / 2 + 0.06, 0, 0, 0.22, h, d, '#17463e', MAT.bare); for (const z of [-2.4, 2.4]) b.box(-w / 2 - 0.02, 0.12, z, 0.16, h - 0.24, 0.3, '#d9a441', MAT.metal); sheet(b, w - 0.02, d - 0.02, h + 0.006); } };
    for (const k in SIZES) this.props[k] = { mesh: world.make(body[k]), shade: shade(...SIZES[k]), tex: gfx.paint(null, canvas(2, 2)), t: 0, want: 0, x: 0, z: 0, ry: 0, s: 1, nudge: -9, held: false };
    this.plate = world.make((b) => { b.box(0, -0.72, -0.06, 1.25, 1.55, 0.12, '#d9a441', MAT.metal); b.box(0.3, -0.38, 0.05, 0.2, 0.74, 0.05, '#3a1512', MAT.bare); for (const [x, y] of [[-0.5, 0.72], [0.5, 0.72], [-0.5, -0.6], [0.5, -0.6]]) b.gem(x, y, 0.08, 0.05, '#7a4a1c', MAT.metal); });
    this.arm = world.make((b) => { b.bar([0, 0, 0], [0, 0.42, 0.42], 0.13, '#f3e2b8', MAT.metal); b.ball(0, 0.46, 0.46, 0.17, '#b8362b', MAT.bare, 0, 12); });
// A crotchet painted on the plate, crossed out when there is nothing to hear; and either side of it waves of sound, one for low and three for high.
    const note = (b, c, m, [x, y, z], s, two, aux = 0) => b.at(x, y, z, () => { for (const o of two ? [-0.17, 0.17] : [0]) { b.ball(o - 0.07, 0, 0, 0.11, c, m, aux, 9, 0.8); b.bar([o + 0.015, 0.01, 0.01], [o + 0.015, 0.4, 0.01], 0.06, c, m, aux); } if (two) b.bar([-0.18, 0.4, 0.01], [0.21, 0.4, 0.01], 0.1, c, m, aux); else b.bar([0.015, 0.4, 0.01], [0.19, 0.25, 0.01], 0.08, c, m, aux); }, { s });
    this.mark = [0, 1].map((on) => world.make((b) => { note(b, on ? '#8f1d1e' : '#6b4a26', MAT.bare, [-0.3, -0.18, 0.08], 1.45); if (!on) b.bar([-0.56, 0.42, 0.2], [0, -0.26, 0.2], 0.08, '#b8362b', MAT.bare); }));
    this.waves = [0, 1, 2].map((k) => world.make((b) => { // breath on the air: clear, soft at the edges, fainter at the tips and further out
      const n = 14, up = Array(4).fill([0, 0, 1]), P = (side, j, o) => { const a = (j / n * 2 - 1) * 0.62, R = 0.94 + k * 0.29 + o; return [side * Math.cos(a) * R, Math.sin(a) * R, 0]; }, dim = (j) => (0.62 - k * 0.14) * Math.sin(Math.PI * j / n) ** 0.7;
      for (const side of [-1, 1]) for (let i = 0; i < n; i++) for (const o of [-0.085, 0.085]) b.quad(P(side, i, 0), P(side, i + 1, 0), P(side, i + 1, o), P(side, i, o), '#ffe9bd', MAT.glass, [dim(i), dim(i + 1), 0, 0], up);
    }));
    this.tunes = [0, 1].map((two) => world.make((b) => note(b, two ? '#c92a20' : '#f07a1e', MAT.bulb, [0, -0.2, 0], 1, two, -2))); this.air = []; this.next = 0;
    this.layout(true); this.cover('');
  }
  layout(wide, half = 24) { // either side of the globe if there is room, otherwise in front of it
    const { card, binder } = this.props, x = Math.max(14.6, Math.min(17.4, half * 0.9 - 4.3));
    Object.assign(card, wide ? { x: -x, z: 6.5, ry: 0.26, s: 1.08 } : { x: -5.6, z: 17.6, ry: 0.1, s: 0.98 }); Object.assign(binder, wide ? { x, z: 6, ry: -0.24, s: 1.02 } : { x: 6, z: 17.4, ry: -0.14, s: 0.74 });
  }
  show(name, yes = true) { this.props[name].want = yes ? 1 : 0; }
  picture(cv) { const c = canvas(1024, 683); c.getContext('2d').drawImage(cv, 0, 0, 1024, 683); this.w.gfx.paint(this.props.card.tex, c); }
  cover(line) { // the same drawing lies on the table and is on the binder in your hands
    if (line === this.line) return; this.line = line; const W = 690, H = 1000, cv = canvas(W, H), c = cv.getContext('2d'), mid = W / 2, [x0, y0, sw, sh] = [mid - 130, 500, 260, 310]; c.fillStyle = '#fbf5e9'; c.fillRect(x0, y0, sw, sh); c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= 8; i++) for (const y of [y0, y0 + sh]) { c.beginPath(); c.arc(x0 + i * sw / 8, y, 9.5, 0, 7); c.fill(); } for (let i = 1; i < 10; i++) for (const x of [x0, x0 + sw]) { c.beginPath(); c.arc(x, y0 + i * sh / 10, 9.5, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#1f5a50'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#e2b65a'; c.lineWidth = 7; c.strokeRect(40, 40, W - 80, H - 80); c.lineWidth = 2; c.strokeRect(57, 57, W - 114, H - 114);
    drawWord(c, 'Stamps', mid, 230, 124, { fill: '#fff3df', shade: '#103a33', edge: '#e2b65a', snow: false, maxWidth: 490 }); c.fillStyle = '#b8362b'; c.textAlign = 'center'; c.font = '700 140px "Averia Serif Libre", Georgia, serif'; c.fillText(line || '0', mid, y0 + sh / 2 + 47); this.front = cv; this.w.gfx.paint(this.props.binder.tex, cv);
  }
  update(dt) {
    this.lever += (this.level - 1 - this.lever) * (1 - Math.exp(-dt * 16));
    if (this.level !== this.was) { if (this.was !== undefined && this.level && !calm) for (let i = 0; i < this.level * 2; i++) this.sing(-i * 0.13); this.was = this.level; } // turned up: a handful at once
    this.air = this.air.filter((n) => (n.t += dt / 3.4) < 1); if (this.level && !calm && (this.next -= dt) < 0) { this.next = this.level > 1 ? 1.1 : 2.4; this.sing(); }
    for (const p of Object.values(this.props)) p.t = Math.max(0, Math.min(1, p.t + (p.want ? dt * 1.4 : -dt * 2)));
  }
  sing(t = 0) { this.air.push({ t, two: Math.random() < 0.4 ? 1 : 0, ph: Math.random() * 6, out: 0.3 + Math.random() * 1.7, s: (this.level > 1 ? 2.7 : 2) * (0.85 + Math.random() * 0.3) }); } // a note floats up off the switch
  place(p) { const e = ease(p.t), n = this.w.time - p.nudge, k = n >= 0 && n < 1.6 ? Math.exp(-2.4 * n) : 0; return trs(p.x * (2 - e), TOP + Math.abs(Math.sin(n * 9)) * k * 1.1, p.z + (1 - e) * 16, p.ry + (1 - e) * 1.2 + Math.sin(n * 14) * k * 0.12, 0, 0, p.s); }
  items(room, still) {
    const solid = [], clear = [], R = (m) => mul(room, m), { a, y, r } = KNOB, at = mul(trs(Math.sin(a) * r, y, Math.cos(a) * r, a), trs(0, 0, 0, 0, -0.34, 0, GROWN)), t = this.w.time;
    solid.push({ mesh: this.plate, m: R(at) }, { mesh: this.arm, m: R(mul(at, trs(0.3, -0.02, 0.02, 0, 0.78 - this.lever * 0.78))) }, { mesh: this.mark[this.level ? 1 : 0], m: R(at) });
    if (this.level) this.waves.slice(0, this.level > 1 ? 3 : 1).forEach((mesh, k) => clear.push({ mesh, m: R(mul(at, trs(0, 0.02, 0.06 + k * 0.02, 0, 0, 0, still || calm ? 1 : 1 + 0.05 * Math.sin(t * 2.6 - k * 0.9)))) }));
    if (!still) for (const n of this.air) if (n.t > 0) { const u = n.t, size = n.s * Math.min(1, u * 6) * Math.min(1, (1 - u) * 4); solid.push({ mesh: this.tunes[n.two], m: R(trs(Math.sin(a) * (r + 0.8) + n.out * u + Math.sin(u * 7 + n.ph) * 0.3, y + 1.7 + u * 5, Math.cos(a) * (r + 0.8), 0.2, 0, Math.sin(u * 8 + n.ph) * 0.22, size)) }); }
    if (!still) for (const p of Object.values(this.props)) if (p.t > 0.01 && !p.held) { const m = this.place(p); solid.push({ mesh: p.mesh, m: R(m), tex: p.tex }); m[10] = TOP - 0.01; clear.push({ mesh: p.shade, m: R(m) }); }
    return { solid, clear };
  }
  // The corners of a thing, in the room, for finding it under a finger.
  corners(name) {
    if (name === 'plate') { const { a, r } = PLATE; return [[-a, -1.95], [a, -1.95], [a, -0.55], [-a, -0.55]].map(([q, y]) => [Math.sin(q) * r, y, Math.cos(q) * r]); }
    if (name === 'switch') { const { a, r } = KNOB; return [[-0.18, -2.45], [0.18, -2.45], [0.18, -0.1], [-0.18, -0.1]].map(([q, y]) => [Math.sin(a + q) * r, y, Math.cos(a + q) * r]); }
    const p = this.props[name]; if (p.t < 0.6 || p.held) return null; const [w, d, h] = SIZES[name], m = this.place(p);
    return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => [0, 1, 2].map((k) => m[k] * x * w / 2 + m[3 + k] * h + m[6 + k] * z * d / 2 + m[9 + k]));
  }
}
