// Two fingers bring a thing closer, one finger then moves it about, and a tap puts it back as it was.
// thing(): what is brought closer, or null if there is nothing to zoom just now. show(thing, z, x, y): z times as large, moved by x and y.
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Options {
  thing: () => HTMLElement | null | undefined;
  show: (thing: HTMLElement, z: number, x: number, y: number, box: Box, now?: boolean) => void;
  most?: number;
}
export class Pinch {
  declare thing: Options['thing'];
  declare show: Options['show'];
  declare most: number;
  declare z: number;
  declare x: number;
  declare y: number;
  declare it: HTMLElement | null;
  declare box: Box;
  declare down: Map<number, [x: number, y: number]>;
  declare far: number;
  declare used: boolean;

  constructor(area: HTMLElement, { thing, show, most = 4 }: Options) {
    Object.assign(this, { thing, show, most, z: 1, x: 0, y: 0, down: new Map(), far: 0, used: false, it: null });
    area.addEventListener('pointerdown', (e) => this.touch(e), true);
    area.addEventListener('pointermove', (e) => this.move(e), true);
    for (const end of ['pointerup', 'pointercancel'] as const)
      addEventListener(
        end,
        (e) => {
          if (this.down.delete(e.pointerId) && !this.down.size && this.z > 1 && this.z < 1.06) this.reset();
        },
        true,
      );
    area.addEventListener(
      'click',
      (e) => {
        if (!this.used && this.z === 1) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (!this.used) this.reset();
        this.used = false;
      },
      true,
    ); // the end of a pinch is not a tap
  }
  touch(e: PointerEvent) {
    if (e.isPrimary) {
      this.down.clear();
      this.far = 0;
      this.used = false;
    }
    if (e.pointerType !== 'touch') return;
    const it = this.thing();
    if (!it) return;
    if (this.z === 1) {
      const b = it.getBoundingClientRect();
      this.it = it;
      this.box = { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height };
    }
    this.down.set(e.pointerId, [e.clientX, e.clientY]);
  }
  hands() {
    const [a, b = a] = [...this.down.values()];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))];
  }
  move(e: PointerEvent) {
    if (!this.down.has(e.pointerId) || !this.it) return;
    const [x0, y0, d0] = this.hands();
    this.down.set(e.pointerId, [e.clientX, e.clientY]);
    const [x1, y1, d1] = this.hands(),
      two = this.down.size > 1;
    if (!two && this.z === 1) return;
    e.stopImmediatePropagation();
    this.far += Math.hypot(x1 - x0, y1 - y0);
    if (two || this.far > 9) this.used = true;
    else return;
    const { box: b } = this,
      z = two ? Math.min(this.most, Math.max(1, (this.z * d1) / d0)) : this.z,
      k = z / this.z,
      hold = (v: number, size: number) =>
        (Math.max(-1, Math.min(1, v / ((size * (z - 1)) / 2 || 1))) * (size * (z - 1))) / 2;
    this.x = hold(x1 - b.x - (x0 - b.x - this.x) * k, b.w);
    this.y = hold(y1 - b.y - (y0 - b.y - this.y) * k, b.h);
    this.z = z;
    this.show(this.it, z, this.x, this.y, b); // what is between the fingers stays between them
  }
  reset(now?: boolean) {
    const { it, z } = this;
    Object.assign(this, { z: 1, x: 0, y: 0 });
    if (it && z !== 1) this.show(it, 1, 0, 0, this.box, now);
  }
}
