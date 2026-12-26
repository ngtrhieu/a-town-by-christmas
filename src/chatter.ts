// What people say, in bubbles over their heads: when somebody taps them, and now and then without being asked.
import { quip, kai, lang } from './words.ts';

// Somebody who can be spoken to, or a place that does not move.
export interface Speaker {
  last?: number[] | null;
  does?: string;
  spot?: unknown;
  small?: number;
  s?: number;
  hat?: number;
}
interface Bubble {
  who: Speaker;
  e: HTMLElement;
  life: number;
  high: number;
  w?: number;
}
type Shown = (at: number[]) => number[] | null;
export class Chatter {
  declare root: HTMLElement;
  declare shown: Shown;
  declare clear: (at: number[]) => boolean;
  declare roof: () => number;
  declare all: Bubble[];
  declare wait: number;
  declare still: number;
  declare quiet?: boolean;

  // `shown` puts a place in the town on the screen, or gives null; `clear` says whether anything stands in front of it.
  // `roof` is how far down the words at the top of the screen come: nobody starts talking behind them, and a bubble that gets there fades.
  constructor(root: HTMLElement, shown: Shown, clear: (at: number[]) => boolean, roof: () => number) {
    this.roof = roof;
    this.root = root;
    this.shown = shown;
    this.clear = clear;
    this.all = [];
    this.wait = 5;
    this.still = 0;
  }
  // `who` is somebody with a `last` place, or a place that does not move: { last: [x, y, z], does }.
  say(who: Speaker, does = who.does, asked = false) {
    const text = quip(does!);
    if (
      !text ||
      (!asked &&
        (this.quiet || this.still > 0 || this.all.length > 1 || this.all.some((b) => b.who === who) || !this.seen(who)))
    )
      return;
    this.still = 2.5;
    if (lang === 'zh') kai().catch(() => {});
    for (const b of this.all) if (b.who === who || (who.spot && b.who.spot)) b.life = 0;
    while (this.all.filter((b) => b.life > 0).length > 3) this.all.find((b) => b.life > 0)!.life = 0;
    const e = document.createElement('p');
    e.textContent = text;
    this.root.append(e);
    this.all.push({
      who,
      e,
      life: 1.9 + text.length * 0.05,
      high: (who.small ?? who.s ?? 0.92) * 0.56 + (who.hat ?? 0.06),
    });
    this.update(0, [], this.quiet);
  }
  seen({ last }: Speaker) {
    const p = last && this.shown([last[0], last[1] + 0.5, last[2]]);
    return (
      !!p &&
      p[0] > 40 &&
      p[0] < innerWidth - 40 &&
      p[1] > Math.max(110, this.roof() + 46) &&
      p[1] < innerHeight * 0.8 &&
      this.clear(last!)
    );
  }
  hush() {
    for (const b of this.all) b.e.remove();
    this.all = [];
  }
  update(dt: number, people: Iterable<Speaker>, quiet?: boolean) {
    this.quiet = quiet;
    this.still -= dt;
    if (quiet && this.all.length) this.hush();
    const top = this.all.length ? this.roof() + 30 : 0;
    this.all = this.all.filter((b) => {
      b.life -= dt;
      const p = b.who.last && this.shown([b.who.last[0], b.who.last[1] + b.high, b.who.last[2]]);
      if (!p || b.life < -0.25 || p[0] < -20 || p[0] > innerWidth + 20 || p[1] < 0 || p[1] > innerHeight + 60) {
        b.e.remove();
        return false;
      }
      b.w ??= b.e.offsetWidth / 2 + 8;
      const x = Math.min(innerWidth - b.w, Math.max(b.w, p[0]));
      b.e.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${Math.max(56, p[1]).toFixed(1)}px - 100%)`;
      b.e.style.setProperty('--tail', `${Math.max(16 - b.w, Math.min(b.w - 16, p[0] - x)).toFixed(1)}px`);
      b.e.classList.toggle('gone', b.life <= 0 || p[1] < top);
      return true;
    });
    if (quiet || (this.wait -= dt) > 0) return;
    this.wait = 4 + Math.random() * 6; // somebody in plain sight
    const near = [...people].filter((a) => a.does && a.last);
    for (let n = 0; n < 12 && near.length; n++) {
      const a = near.splice(Math.floor(Math.random() * near.length), 1)[0];
      if (this.seen(a)) {
        this.say(a);
        return;
      }
    }
  }
}
