// Shows somebody the ropes, once: a few handwritten words, and an arrow drawn from them to the thing they are about.
// Each lesson ends when it has been done rather than when it has been read.

import { t as tr } from './words.ts';
type Point = [x: number, y: number];
type Or<T> = T | (() => T);
export type Did = Record<string, number>; // how much of what, since the lesson began
export interface Step {
  say: Or<string>;
  at: Or<Point | null | undefined>;
  move?: Or<string | null | undefined>;
  also?: Or<Point | null | undefined>;
  note?: Or<Point | null | undefined>;
  done?: (did: Did) => unknown;
  name?: string;
  skip?: boolean;
  last?: number;
  passed?: () => void; // called the moment it is done, even if whatever comes after it never is
} // `done`, or how long it stays up: `last`

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)),
  pt = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
function arrow(a: Point, c: Point, b: Point, s = 1) {
  // from a, bending towards c, to a head at b
  const t = Math.atan2(b[1] - c[1], b[0] - c[0]),
    barb = (o: number) => pt(b[0] - Math.cos(t + o) * 15 * s, b[1] - Math.sin(t + o) * 15 * s);
  return `M${pt(...a)}Q${pt(...c)} ${pt(...b)}M${barb(0.55)}L${pt(...b)}L${barb(-0.6)}`;
}
// A mouse, its wheel rolling away from you (-1) or towards you (1): an arrow up or down would say to drag.
function mouse([x, y]: Point, way: number, t: number) {
  const o = (cy: number, a: number, b: number, r: number) =>
    `M${pt(x, cy - b)}C${pt(x + a * r, cy - b)} ${pt(x + a, cy - b * 0.72)} ${pt(x + a, cy)}C${pt(x + a, cy + b * 0.76)} ${pt(x + a * 0.7, cy + b)} ${pt(x - 1, cy + b)}C${pt(x - a * 0.72, cy + b)} ${pt(x - a, cy + b * 0.72)} ${pt(x - a, cy - 1)}C${pt(x - a, cy - b * 0.74)} ${pt(x - a * r, cy - b)} ${pt(x + 2, cy - b)}`; // an oval, by hand
  let d = o(y, 43, 68, 0.78) + o(y - 4, 11, 22, 0.8); // the notches come round the wheel, and arrowheads stream off it the way it rolls
  for (let i = 0; i < 3; i++) {
    const a = (((i + t * 1.6) % 3) / 3) * Math.PI,
      v = y - 4 - way * Math.cos(a) * 16,
      l = 7 * Math.sin(a);
    if (l > 2) d += `M${pt(x - l, v)}L${pt(x + l, v)}`;
  }
  for (let i = 0; i < 2; i++) {
    const u = (i / 2 + t * 0.8) % 1,
      v = y - 4 + way * (30 + u * 28),
      l = 13 * Math.min(1, Math.sin(u * Math.PI) * 1.6);
    if (l > 2) d += `M${pt(x - l, v - way * l * 0.7)}L${pt(x, v)}L${pt(x + l, v - way * l * 0.7)}`;
  }
  return d;
}
// What the hands should do, drawn around a point.
const MOVES: Record<string, (p: Point, t: number) => string> = {
  drag: ([x, y]) => arrow([x - 105, y - 8], [x, y + 48], [x + 105, y - 8]), // one, bending like the front of the globe: two would look like two fingers, and so like zooming
  pinch: ([x, y]) =>
    arrow([x + 14, y - 8], [x + 30, y - 32], [x + 74, y - 44]) +
    arrow([x - 14, y + 8], [x - 30, y + 32], [x - 74, y + 44]),
  unpinch: ([x, y]) =>
    arrow([x + 80, y - 46], [x + 34, y - 38], [x + 14, y - 8]) +
    arrow([x - 80, y + 46], [x - 34, y + 38], [x - 14, y + 8]),
  scroll: (p, t) => mouse(p, -1, t),
  unscroll: (p, t) => mouse(p, 1, t),
  along: ([x, y]) =>
    arrow([x - 80, y + 20], [x - 10, y - 14], [x + 80, y - 6]) + arrow([x - 70, y + 48], [x, y + 14], [x + 90, y + 22]),
};

export class Coach {
  declare box: HTMLElement;
  declare text: HTMLElement;
  declare count: HTMLElement;
  declare ink: SVGElement;
  declare paths: SVGPathElement[];
  declare spots: HTMLElement[];
  declare calm: boolean;
  declare steps: Step[] | null;
  declare then?: (learned: boolean) => void;
  declare skipped?: () => void;
  declare i: number;
  declare sum: Did;
  declare since: number;
  declare passed: number;
  declare key: string | null;
  declare aside: string;
  declare until: number;
  declare size: [number, number];
  constructor(box: HTMLElement) {
    this.box = box;
    this.text = box.querySelector('p')!;
    this.count = box.querySelector('small')!;
    this.ink = box.querySelector('svg')!;
    this.paths = [...box.querySelectorAll('path')];
    this.spots = [...box.querySelectorAll<HTMLElement>('.spot')];
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.steps = null;
    box.querySelector('button')!.onclick = () => {
      this.skipped?.();
      this.stop(true);
    };
  }
  get on() {
    return !!this.steps;
  }
  // Each step: { say, move, at, note, done }. To 'point' is to 'tap' without the rings that ask for a finger. All but `done` may be functions, so that a step can follow what the player does.
  // `at` is what it is about, or null for nothing just now; `also` a second thing to point at; `note` is where to write, if not simply next to it.
  start(
    steps: Step[],
    then?: (learned: boolean) => void,
    { on = document.body, name = '', skipped }: { on?: HTMLElement; name?: string; skipped?: () => void } = {},
  ) {
    on.append(this.box);
    this.steps = steps;
    this.then = then;
    this.skipped = skipped;
    this.i = -1;
    document.body.dataset.coach = name;
    this.next();
  } // `on`: an open dialog covers everything outside it. `skipped`: somebody pressed "Skip", before `then`
  next() {
    for (this.i++; this.steps![this.i]?.skip && this.steps![this.i].done!({}); this.i++) this.steps![this.i].passed?.();
    this.sum = {};
    this.since = performance.now();
    this.passed = 0;
    this.key = null;
    this.box.classList.remove('well');
    document.body.dataset.lesson = this.steps![this.i]?.name ?? '';
    if (this.i >= this.steps!.length) this.stop(true);
    else this.update();
  }
  stop(learned: boolean) {
    if (!this.steps) return;
    const { then } = this;
    this.steps = null;
    this.box.hidden = true;
    delete document.body.dataset.coach;
    delete document.body.dataset.lesson;
    document.body.append(this.box);
    then?.(learned);
  }
  did(what: string, n = 1) {
    if (this.steps) this.sum[what] = (this.sum[what] || 0) + n;
  }
  note(t: string) {
    this.aside = t;
    this.until = performance.now() + 3200;
  } // something went wrong: say so, then go back to the lesson
  update() {
    if (!this.steps) return;
    const s = this.steps[this.i],
      now = performance.now(),
      of = <T>(v: Or<T>): T => (typeof v === 'function' ? (v as () => T)() : v);
    if (this.passed) {
      if (now > this.passed) this.next();
      return;
    }
    if (s.last ? now - this.since > s.last : s.done!(this.sum)) {
      if (s.last) {
        this.next();
        return;
      }
      this.passed = now + 650;
      s.passed?.();
      document.body.dataset.lesson = '';
      this.box.classList.add('well');
      return;
    }
    const p = of(s.at),
      move = of(s.move),
      t = tr(now < this.until ? this.aside : of(s.say)),
      n = this.steps.filter((x) => !x.last).length;
    this.box.hidden = false;
    this.text.hidden = !p;
    this.ink.style.display = p && move ? '' : 'none';
    const all = !p ? [] : ([p, of(s.also)].filter(Boolean) as Point[]);
    this.spots.forEach((e, i) => {
      const q = all[i];
      e.hidden = !q || move !== 'tap';
      if (q) e.style.translate = `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`;
    });
    this.box.classList.toggle('tap', move === 'tap' || move === 'point');
    this.box.classList.toggle('once', /scroll/.test(move!));
    this.count.textContent = s.last || n < 2 ? '' : tr('{i} of {n}', { i: this.i + 1, n });
    if (!p) {
      this.key = null;
      return;
    }
    const key = `${t}|${move}`;
    if (key !== this.key) {
      this.key = key;
      this.text.textContent = t;
      this.size = [this.text.offsetWidth, this.text.offsetHeight];
      for (const e of [this.text, ...this.paths]) {
        e.style.animation = 'none';
        void e.getBoundingClientRect();
        e.style.animation = '';
      }
    }
    const [w, h] = this.size,
      W = innerWidth,
      side = p[0] > W / 2 ? -1 : 1,
      tap = move === 'tap' || move === 'point';
    let [x, y] =
      of(s.note) ??
      (tap ? [p[0] + side * Math.min(80, W * 0.16), p[1] - 74 - h / 2] : [p[0], p[1] - (move ? 78 : 0) - h / 2]);
    if (!s.note) {
      x = clamp(x, w / 2 + 14, W - w / 2 - 14);
      if (y - h / 2 < 64) y = tap ? p[1] + 74 + h / 2 : 64 + h / 2;
    }
    this.text.style.translate = pt(x - w / 2, y - h / 2).replace(' ', 'px ') + 'px';
    if (!move) return;
    let d;
    if (tap)
      d = all
        .map((p) => {
          // it draws back and jabs at the thing
          const k = s.note ? 0.8 : 1,
            f = Math.hypot(p[0] - x, p[1] - y) || 1,
            back = this.calm ? 0 : (0.5 + 0.5 * Math.cos((now - this.since) / 175)) * 11 * k,
            down = p[1] > y ? 1 : -1,
            go = [((p[0] - x) / f) * -back, ((p[1] - y) / f) * -back];
          const a: Point = [x + clamp(p[0] - x, -w * 0.3, w * 0.3), y + down * (h / 2 + 5)],
            side = p[0] > W / 2 ? -1 : 1,
            bow = Math.abs(p[0] - a[0]) < 24 ? side * Math.abs(p[1] - a[1]) * 0.3 : 0,
            c: Point = [a[0] + bow, a[1] + (p[1] - a[1]) * (bow ? 0.5 : 0.75)],
            l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
          return arrow(
            ...([a, c, [p[0] - ((p[0] - c[0]) / l) * 9 * k, p[1] - ((p[1] - c[1]) / l) * 9 * k]].map((q) => [
              q[0] + go[0],
              q[1] + go[1],
            ]) as [Point, Point, Point]),
            k,
          );
        })
        .join('');
    else d = MOVES[move](p, this.calm ? 0.2 : (now - this.since) / 1000);
    for (const q of this.paths) q.setAttribute('d', d);
  }
}
