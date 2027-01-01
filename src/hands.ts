// Fingers and the mouse, and shaking the phone.
import { rayOf } from './render.ts';
import { put } from './words.ts';
import * as song from './song.ts';
import { $, still, canvas, world, game } from './game.ts';
import { view, eye, touched, at, plotAt, zoom, slide, PITCH } from './camera.ts';
import { coach } from './lessons.ts';
import { build, aim } from './building.ts';
import { shake, serenade } from './show.ts';
import { use } from './hold.ts';
import { begin } from './towns.ts';
import type { Point } from './game.ts';
import type { Prop } from './table.ts';

type Asking = { requestPermission?: () => Promise<string> }; // Safari's DeviceMotionEvent, which has to be asked
// One finger or the left button turns the globe; two fingers or the middle button move along the ground.
export const fingers = new Map<number, Point>();
let moved = 0,
  pair: number[] | null = null,
  along = false;
const both = () => {
  const [a, b] = [...fingers.values()];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1];
};
function together() {
  // both fingers at once, once a frame: taken one by one, each would look like a small pinch
  if (fingers.size < 2 || !pair) return;
  const [x, y, d] = pair,
    now = (pair = both());
  if (Math.abs(now[2] / d - 1) > 0.001) {
    zoom(now[2] / d, now[0], now[1]);
    view.zoom = view.want;
  }
  slide(now[0] - x, now[1] - y);
  coach.did('move', Math.hypot(now[0] - x, now[1] - y));
}
declare namespace together {
  export let due: number;
}
let under: string | null = null; // the card and the binder hop when the mouse comes to them: once, even if they hop out from under it
function greet(on: string | null) {
  if (on !== under) {
    under = on;
    const p = world.table.props[on as Prop];
    if (p && !still && !game.held && world.time - p.nudge > 0.9) p.nudge = world.time;
  }
}
// Grab it and drag hard, back and forth, three times: that is a shake.
const swing = { way: 0, run: 0, t0: 0, turns: [] as number[] };
function rattle(dx: number, dy: number) {
  const d = Math.abs(dx) > Math.abs(dy) ? dx : dy,
    now = performance.now(),
    way = Math.sign(d);
  if (!way) return swing.turns.length > 1;
  if (way !== swing.way) {
    if (swing.run > Math.min(80, innerWidth * 0.14) && now - swing.t0 < 420) {
      swing.turns.push(now);
      if (swing.turns.length > 1) world.stir(0.12 * swing.turns.length);
    }
    swing.way = way;
    swing.run = 0;
    swing.t0 = now;
  }
  swing.run += Math.abs(d);
  swing.turns = swing.turns.filter((t) => now - t < 2200);
  if (swing.turns.length >= 5) {
    swing.turns = [];
    moved = 99;
    view.free = false;
    shaken(1.3);
  }
  return swing.turns.length > 1;
}
export function shaken(power: number) {
  if (game.state === 'title' && !game.gift && !game.lost) begin();
  else if (game.state !== 'shaken') {
    shake(power);
    serenade();
  }
}
const lift = (e: PointerEvent) => {
  const tap = fingers.size === 1 && !along && moved < 9 && e.type === 'pointerup';
  fingers.delete(e.pointerId);
  pair = fingers.size > 1 ? both() : null;
  canvas.classList.remove('turning');
  if (e.type === 'pointerup') song.wake();
  if (tap) press(e);
};
// A tap: something on the table, or something to build, or somebody to say hello to.
export function press(e: PointerEvent) {
  const thing = touched(e.clientX, e.clientY);
  if (thing) {
    use[thing]();
    return;
  }
  if (game.state === 'shaken') return;
  const cell = plotAt(e);
  if (
    game.state === 'play' &&
    game.mat >= 0 &&
    cell >= 0 &&
    (game.town.after(cell, game.mat) || game.town.why(cell, game.mat) || !game.town.cells[cell])
  ) {
    build(cell, game.mat, [e.clientX, e.clientY]);
    return;
  }
  const cam = eye(),
    who = world.meet(cam.pos, rayOf(cam, ...at(e)));
  if (who) {
    world.life.touch(who);
    return;
  }
  if (cell < 0) return;
  if (game.state === 'play' && game.mat >= 0) build(cell, game.mat, [e.clientX, e.clientY]);
  else world.poke(cell);
}
const how = document.querySelector('#how .coarse')!.firstChild!;
let jolts: number[] = [],
  shook = 0,
  feels = false;

export function setUpHands() {
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) e.preventDefault();
  }); // no scrolling compass under the middle button
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 1 || game.state === 'moment') return;
    canvas.setPointerCapture(e.pointerId);
    if (!fingers.size) along = e.button === 1 || e.shiftKey;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 1) {
      moved = 0;
      view.free = true;
    } else {
      moved = 99;
      along = true;
      pair = both();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) {
      if (e.pointerType === 'mouse') {
        const on = touched(e.clientX, e.clientY);
        canvas.classList.toggle('over', !!on);
        greet(on);
        if (game.state === 'play') aim(on ? -1 : plotAt(e));
      }
      return;
    }
    const dx = e.clientX - was[0],
      dy = e.clientY - was[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size > 1) {
      if (!together.due)
        together.due = requestAnimationFrame(() => {
          together.due = 0;
          together();
        });
      return;
    }
    if (along) {
      canvas.classList.add('turning');
      world.point(-1);
      if (e.pointerType === 'mouse') {
        slide(dx, dy);
        coach.did('move', Math.hypot(dx, dy));
      }
      return;
    } // the finger left over from two does nothing
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 9) return;
    canvas.classList.add('turning');
    world.point(-1);
    if (!view.free) return;
    const rough = rattle(dx, dy),
      turnBy = -(dx / Math.min(innerWidth, 900)) * (view.zoom > 2 ? 2.4 : 4.2) * (rough ? 0.25 : 1);
    view.yaw += turnBy;
    coach.did('turn', Math.abs(turnBy));
    view.pitch = Math.min(PITCH[1], Math.max(PITCH[0], view.pitch + (dy / innerHeight) * (rough ? 0.2 : 1.6)));
    if (rough) view.joltV += dx * 0.25;
    view.spin += (turnBy * 60 - view.spin) * 0.4;
  });
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('pointerleave', () => {
    under = null;
    world.point(-1);
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
    },
    { passive: false },
  );
  $('shake').onclick = () => {
    song.wake();
    shaken(1.1);
  };
  addEventListener('devicemotion', (e) => {
    // a real shake is several jolts in a row
    const a = e.acceleration,
      now = performance.now();
    if (!feels && a?.x != null) {
      feels = true;
      put(how, 'Shake your phone, or drag hard back and forth, three times.');
    }
    if (!a || game.held || Math.hypot(a.x || 0, a.y || 0, a.z || 0) < 14 || now - shook < 900) return;
    if (!jolts.length || now - jolts.at(-1)! > 90) jolts.push(now);
    jolts = jolts.filter((t) => now - t < 1200);
    if (jolts.length >= 3) {
      jolts = [];
      shook = now;
      shaken(1.2);
    }
  });
  if (
    matchMedia('(pointer: coarse)').matches &&
    (globalThis.DeviceMotionEvent as Asking | undefined)?.requestPermission &&
    !game.lost
  ) {
    // iPhones feel no shaking until somebody has tapped and said yes, and nothing on the screen shows whether they have, so the tap shakes the globe itself and asks for the next time
    $('motion').hidden = false;
    if (!game.gift) {
      $('begin').hidden = true;
      put(how, 'Tap the button, or drag hard back and forth, three times.');
    }
    $('motion').onclick = async () => {
      song.wake();
      $('motion').disabled = true;
      try {
        await Promise.race([
          (DeviceMotionEvent as Asking).requestPermission!(),
          new Promise((r) => setTimeout(r, 1500)),
        ]);
      } catch {
        /* then by hand only */
      }
      $('motion').disabled = false;
      if (game.state === 'title') shaken(1.2);
    };
  }
}
