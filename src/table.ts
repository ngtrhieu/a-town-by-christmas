// Everything on the table that is not the globe: the switch on its stand, the postcard, the stamp binder.
// Positions are in the room, which stays put while the globe turns.
import { MAT, trs, mul, type Builder, type Colour, type Mat4x3, type V3 } from './mesh.ts';
import { drawWord } from './letters.ts';
import { t, lang, SIGN } from './words.ts';
import type { Item, Mesh, Uniforms } from './render.ts';
import type { World } from './world.ts';

const TOP = -3.78,
  ease = (t: number) => 1 - (1 - t) ** 3;
export const PLATE = { a: 0.44, y: -1.26, r: 10.12 },
  KNOB = { a: 0.67, y: -1.3, r: 10.14 },
  GROWN = 1.2;
export type Prop = 'card' | 'binder'; // what can be picked up
export interface Lying {
  mesh: Mesh;
  shade: Mesh;
  tex: WebGLTexture;
  t: number;
  want: number;
  x: number;
  z: number;
  ry: number;
  s: number;
  nudge: number;
  held: boolean;
}
interface Note {
  t: number;
  two: number;
  ph: number;
  out: number;
  s: number;
}
const SIZES: Record<Prop, V3> = { card: [7.8, 5.2, 0.05], binder: [6.1, 8.84, 1.05] };
const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class Table {
  declare w: World;
  declare level: number;
  declare was?: number;
  declare lever: number;
  declare props: Record<Prop, Lying>;
  declare plate: Mesh;
  declare arm: Mesh;
  declare mark: Mesh[];
  declare tunes: Mesh[];
  declare air: Note[];
  declare next: number;
  declare line?: string | null;
  declare front: HTMLCanvasElement;
  constructor(world: World) {
    this.w = world;
    this.level = 2;
    this.lever = 1;
    this.props = {} as Record<Prop, Lying>; // level: 0 off, 1 low, 2 high
    const { gfx } = world,
      sheet = (b: Builder, w: number, d: number, y: number) => {
        const v = [
          [-w / 2, d / 2, 0, 0],
          [w / 2, d / 2, 1, 0],
          [w / 2, -d / 2, 1, 1],
          [-w / 2, -d / 2, 0, 1],
        ];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          const [x, z, u, t] = v[i];
          b.d.push(x, y, z, 0, 1, 0, u, t, 0, MAT.paper, 0);
        }
      };
    const shade = (w: number, d: number) =>
      world.make((b) => {
        const o = 1.5,
          ring = [
            [1, 1],
            [1, -1],
            [-1, -1],
            [-1, 1],
          ],
          P = (k: number, e: number): V3 => [
            ring[k % 4][0] * (w / 2 + e) + 0.25,
            0,
            ring[k % 4][1] * (d / 2 + e) + 0.3,
          ],
          put = (p: V3, a: number) => b.d.push(...p, 0, 1, 0, 0, 0, 0, MAT.shade, a);
        for (let k = 0; k < 4; k++) {
          const [i, j, m, n] = [P(k, -0.3), P(k + 1, -0.3), P(k + 1, o), P(k, o)];
          put(i, 0.55);
          put(j, 0.55);
          put(m, 0);
          put(i, 0.55);
          put(m, 0);
          put(n, 0);
          put(i, 0.55);
          put(j, 0.55);
          put([0.25, 0, 0.3], 0.55);
        }
      });
    const body: Record<Prop, (b: Builder) => void> = {
      card: (b) => {
        const [w, d] = SIZES.card;
        b.box(0, 0, 0, w, 0.05, d, '#fbf5e9', MAT.bare);
        sheet(b, w, d, 0.056);
      },
      binder: (b) => {
        const [w, d, h] = SIZES.binder;
        b.box(0, 0, 0, w, 0.14, d, '#1f5a50', MAT.bare);
        b.box(0.1, 0.14, 0, w - 0.45, h - 0.28, d - 0.35, '#efe4cb', MAT.bare);
        for (let i = 1; i < 6; i++) b.box(0.1, 0.14 + i * 0.13, 0, w - 0.43, 0.012, d - 0.33, '#c9b78f', MAT.bare);
        b.box(0, h - 0.14, 0, w, 0.14, d, '#1f5a50', MAT.bare);
        b.box(-w / 2 + 0.06, 0, 0, 0.22, h, d, '#17463e', MAT.bare);
        for (const z of [-2.4, 2.4]) b.box(-w / 2 - 0.02, 0.12, z, 0.16, h - 0.24, 0.3, '#d9a441', MAT.metal);
        sheet(b, w - 0.02, d - 0.02, h + 0.006);
      },
    };
    for (const k in SIZES)
      this.props[k as Prop] = {
        mesh: world.make(body[k as Prop]),
        shade: shade(...(SIZES[k as Prop] as unknown as [number, number])),
        tex: gfx.paint(null, canvas(2, 2)),
        t: 0,
        want: 0,
        x: 0,
        z: 0,
        ry: 0,
        s: 1,
        nudge: -9,
        held: false,
      };
    this.plate = world.make((b) => {
      b.box(0, -0.72, -0.06, 1.25, 1.55, 0.12, '#d9a441', MAT.metal);
      b.box(0.3, -0.38, 0.05, 0.2, 0.74, 0.05, '#3a1512', MAT.bare);
      for (const [x, y] of [
        [-0.5, 0.72],
        [0.5, 0.72],
        [-0.5, -0.6],
        [0.5, -0.6],
      ])
        b.gem(x, y, 0.08, 0.05, '#7a4a1c', MAT.metal);
    });
    this.arm = world.make((b) => {
      b.bar([0, 0, 0], [0, 0.42, 0.42], 0.13, '#f3e2b8', MAT.metal);
      b.ball(0, 0.46, 0.46, 0.17, '#b8362b', MAT.bare, 0, 12);
    });
    // A crotchet painted on the plate, crossed out when there is nothing to hear.
    const note = (b: Builder, c: Colour, m: number, [x, y, z]: V3, s: number, two?: number, aux = 0) =>
      b.at(
        x,
        y,
        z,
        () => {
          for (const o of two ? [-0.17, 0.17] : [0]) {
            b.ball(o - 0.07, 0, 0, 0.11, c, m, aux, 9, 0.8);
            b.bar([o + 0.015, 0.01, 0.01], [o + 0.015, 0.4, 0.01], 0.06, c, m, aux);
          }
          if (two) b.bar([-0.18, 0.4, 0.01], [0.21, 0.4, 0.01], 0.1, c, m, aux);
          else b.bar([0.015, 0.4, 0.01], [0.19, 0.25, 0.01], 0.08, c, m, aux);
        },
        { s },
      );
    this.mark = [0, 1].map((on) =>
      world.make((b) => {
        note(b, on ? '#8f1d1e' : '#6b4a26', MAT.bare, [-0.3, -0.18, 0.08], 1.45);
        if (!on) b.bar([-0.56, 0.42, 0.2], [0, -0.26, 0.2], 0.08, '#b8362b', MAT.bare);
      }),
    );
    this.tunes = [0, 1].map((two) =>
      world.make((b) => note(b, two ? '#c92a20' : '#f07a1e', MAT.bulb, [0, -0.2, 0], 1, two, -2)),
    );
    this.air = [];
    this.next = 0;
    this.layout(true);
    this.cover('');
  }
  layout(wide: boolean, half = 24) {
    // either side of the globe if there is room, otherwise in front of it
    const { card, binder } = this.props,
      x = Math.max(14.6, Math.min(17.4, half * 0.9 - 4.3));
    Object.assign(card, wide ? { x: -x, z: 6.5, ry: 0.26, s: 1.08 } : { x: -5.6, z: 17.6, ry: 0.1, s: 0.98 });
    Object.assign(binder, wide ? { x, z: 6, ry: -0.24, s: 1.02 } : { x: 6, z: 17.4, ry: -0.14, s: 0.74 });
  }
  show(name: Prop, yes = true) {
    this.props[name].want = yes ? 1 : 0;
  }
  picture(cv: HTMLCanvasElement) {
    const c = canvas(1024, 683);
    c.getContext('2d')!.drawImage(cv, 0, 0, 1024, 683);
    this.w.gfx.paint(this.props.card.tex, c);
  }
  cover(line: string) {
    // the same drawing lies on the table and is on the binder in your hands
    if (line === this.line) return;
    this.line = line;
    const W = 690,
      H = 1000,
      cv = canvas(W, H),
      c = cv.getContext('2d')!,
      mid = W / 2,
      [x0, y0, sw, sh] = [mid - 130, 500, 260, 310];
    c.fillStyle = '#fbf5e9';
    c.fillRect(x0, y0, sw, sh);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= 8; i++)
      for (const y of [y0, y0 + sh]) {
        c.beginPath();
        c.arc(x0 + (i * sw) / 8, y, 9.5, 0, 7);
        c.fill();
      }
    for (let i = 1; i < 10; i++)
      for (const x of [x0, x0 + sw]) {
        c.beginPath();
        c.arc(x, y0 + (i * sh) / 10, 9.5, 0, 7);
        c.fill();
      }
    c.globalCompositeOperation = 'destination-over';
    c.fillStyle = '#1f5a50';
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = '#e2b65a';
    c.lineWidth = 7;
    c.strokeRect(40, 40, W - 80, H - 80);
    c.lineWidth = 2;
    c.strokeRect(57, 57, W - 114, H - 114);
    const han = lang === 'zh';
    drawWord(c, t('Stamps'), mid, han ? 190 : 230, han ? 178 : 124, {
      fill: '#fff3df',
      shade: '#103a33',
      edge: han ? '#103a33' : '#e2b65a',
      weight: han ? 2.35 : 2.7,
      snow: false,
      maxWidth: 490,
      font: SIGN[lang],
    });
    c.fillStyle = '#b8362b';
    c.textAlign = 'center';
    c.font = '700 140px "Averia Serif Libre", Georgia, serif';
    c.fillText(line || '0', mid, y0 + sh / 2 + 47);
    this.front = cv;
    this.w.gfx.paint(this.props.binder.tex, cv);
  }
  update(dt: number) {
    this.lever += (this.level - 1 - this.lever) * (1 - Math.exp(-dt * 16));
    if (this.level !== this.was) {
      if (this.was !== undefined && this.level && !calm) {
        this.air = [];
        this.next = 0;
      }
      this.was = this.level;
    } // turned up: one straight away
    this.air = this.air.filter((n) => (n.t += dt / 3.4) < 1);
    if (this.level && !calm && (this.next -= dt) < 0) {
      this.next = this.level > 1 ? 5 : 9;
      this.sing();
    }
    for (const p of Object.values(this.props)) p.t = Math.max(0, Math.min(1, p.t + (p.want ? dt * 1.4 : -dt * 2)));
  }
  sing(t = 0) {
    this.air.push({
      t,
      two: Math.random() < 0.4 ? 1 : 0,
      ph: Math.random() * 6,
      out: 0.3 + Math.random() * 1.7,
      s: (this.level > 1 ? 2.3 : 1.9) * (0.85 + Math.random() * 0.3),
    });
  } // a note floats up off the switch
  place(p: Lying) {
    const e = ease(p.t),
      n = this.w.time - p.nudge,
      k = n >= 0 && n < 1.6 ? Math.exp(-2.4 * n) : 0;
    return trs(
      p.x * (2 - e),
      TOP + Math.abs(Math.sin(n * 9)) * k * 1.1,
      p.z + (1 - e) * 16,
      p.ry + (1 - e) * 1.2 + Math.sin(n * 14) * k * 0.12,
      0,
      0,
      p.s,
    );
  }
  items(room: Mat4x3, still?: boolean): { solid: Item[]; clear: Item[]; hum: Uniforms | null } {
    const solid: Item[] = [],
      clear: Item[] = [],
      R = (m: Mat4x3) => mul(room, m),
      { a, y, r } = KNOB,
      at = mul(trs(Math.sin(a) * r, y, Math.cos(a) * r, a), trs(0, 0, 0, 0, -0.34, 0, GROWN)),
      t = this.w.time;
    solid.push(
      { mesh: this.plate, m: R(at) },
      { mesh: this.arm, m: R(mul(at, trs(0.3, -0.02, 0.02, 0, 0.78 - this.lever * 0.78))) },
      { mesh: this.mark[this.level ? 1 : 0], m: R(at) },
    );
    if (!still)
      for (const n of this.air)
        if (n.t > 0) {
          const u = n.t,
            size = n.s * Math.min(1, u * 6) * Math.min(1, (1 - u) * 4);
          solid.push({
            mesh: this.tunes[n.two],
            m: R(
              trs(
                Math.sin(a) * (r + 0.8) + n.out * u + Math.sin(u * 7 + n.ph) * 0.3,
                y + 1.7 + u * 5,
                Math.cos(a) * (r + 0.8),
                0.2,
                0,
                Math.sin(u * 8 + n.ph) * 0.22,
                size,
              ),
            ),
          });
        }
    if (!still)
      for (const p of Object.values(this.props))
        if (p.t > 0.01 && !p.held) {
          const m = this.place(p);
          solid.push({ mesh: p.mesh, m: R(m), tex: p.tex });
          m[10] = TOP - 0.01;
          clear.push({ mesh: p.shade, m: R(m) });
        }
    const m = R(at),
      unit = (i: number) => [0, 1, 2].map((k) => m[i + k] / GROWN); // the air around it trembles with the sound (GLASS_FS in render.ts)
    return {
      solid,
      clear,
      hum:
        this.level && !still
          ? {
              uHumX: unit(0),
              uHumY: unit(3),
              uHumAt: [m[9], m[10], m[11]],
              uHum: [this.level > 1 ? 1 : 0.6, this.level > 1 ? 1.8 : 1.2, calm ? 0 : t % 1000],
            }
          : null,
    };
  }
  // The corners of a thing, in the room, for finding it under a finger.
  corners(name: Prop | 'plate' | 'switch'): number[][] | null {
    if (name === 'plate') {
      const { a, r } = PLATE;
      return [
        [-a, -1.95],
        [a, -1.95],
        [a, -0.55],
        [-a, -0.55],
      ].map(([q, y]) => [Math.sin(q) * r, y, Math.cos(q) * r]);
    }
    if (name === 'switch') {
      const { a, r } = KNOB;
      return [
        [-0.18, -2.45],
        [0.18, -2.45],
        [0.18, -0.1],
        [-0.18, -0.1],
      ].map(([q, y]) => [Math.sin(a + q) * r, y, Math.cos(a + q) * r]);
    }
    const p = this.props[name];
    if (p.t < 0.6 || p.held) return null;
    const [w, d, h] = SIZES[name],
      m = this.place(p);
    return [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([x, z]) => [0, 1, 2].map((k) => (m[k] * x * w) / 2 + m[3 + k] * h + (m[6 + k] * z * d) / 2 + m[9 + k]));
  }
}
