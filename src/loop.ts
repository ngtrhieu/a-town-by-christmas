// The loop: one frame after another, and a town that is saved before the page goes away.
import { DAYS } from './town.ts';
import { village } from './guest.ts';
import { keeping } from './keep.ts';
import * as song from './song.ts';
import { visit } from './learned.ts';
import { $, still, canvas, gfx, world, game, wide } from './game.ts';
import { view, framing, eye, room } from './camera.ts';
import { logo } from './language.ts';
import { coach } from './lessons.ts';
import { keep } from './towns.ts';
import { marvel, conduct } from './show.ts';
import { develop } from './pictures.ts';
import { binder } from './collection.ts';
import { fingers } from './hands.ts';
import { lean } from './keys.ts';
import { chatter, ears } from './ears.ts';

let quality = matchMedia('(pointer: coarse)').matches ? 0.8 : 1;
export function resize() {
  // this wipes the picture, so always draw straight after it: otherwise the screen blinks black
  const k = Math.min(devicePixelRatio || 1, 2) * quality,
    w = Math.round(innerWidth * k),
    h = Math.round(innerHeight * k);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}
export function coarser(k: number) {
  quality *= k;
  resize();
}
let last = performance.now(),
  slow = 0,
  frames = 0;
export function step(dt: number) {
  conduct();
  lean(dt);
  if (game.moment) marvel(dt);
  const light =
    game.state === 'title'
      ? 1
      : game.state === 'finale' || game.state === 'card'
        ? 1
        : game.town.village
          ? village().rules.hourOf(game.town) / 24
          : (game.town.day / DAYS) ** 0.9;
  if (game.state === 'title' && !still && !fingers.size) view.yaw += dt * 0.07;
  if (game.state === 'finale' && !still && !fingers.size) view.yaw += dt * 0.09;
  if (game.state === 'replay' && !fingers.size) view.yaw += dt * 0.12;
  if (!fingers.size) {
    view.yaw += view.spin * dt;
    view.spin *= Math.exp(-dt * 3.5);
  }
  view.joltV += (-view.jolt * 420 - view.joltV * 7) * dt;
  view.jolt += view.joltV * dt;
  const to = view.to || view.frame,
    k = 1 - Math.exp(-dt * 2.6);
  view.frame = view.frame.map((v, i) => v + (to[i] - v) * k);
  view.zoom += (view.want - view.zoom) * (1 - Math.exp(-dt * 9));
  if (view.want <= 1.001) view.at = view.at.map((v) => v * Math.exp(-dt * 4));
  world.fade += ((game.state === 'play' && game.mat >= 0 ? 1 : 0) - world.fade) * k;
  world.table.update(dt);
  world.update(dt, light);
  game.cam = eye();
  world.from = game.cam.pos;
  ears(dt);
}
// Your own town is saved with every build, and what is written on the card a moment after it is written.
// Phones sometimes take the graphics away, or the whole page. That leaves a mark, which leaving the page on purpose does not, and the next time the picture is a little coarser.
let cut = false;
export const mark = (on?: boolean) => {
  try {
    if (on === undefined) return !!sessionStorage.getItem('atbc.now');
    if (on) sessionStorage.setItem('atbc.now', '1');
    else sessionStorage.removeItem('atbc.now');
  } catch {
    /* then nobody will know */
  }
  return false;
};
export const note = () => {
  if (cut) return;
  const mine = !game.gift && ['play', 'moment', 'finale', 'card'].includes(game.state);
  mark(mine);
  if (mine && keeping() && !$('naming').open) keep(); // not a name that may yet be taken back
};
export function frame(now: number) {
  requestAnimationFrame(frame);
  if (cut) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames++;
  if (dt > 0.03) slow++;
  if (frames >= 60) {
    if (slow > 35 && quality > 0.5) coarser(0.8);
    frames = slow = 0;
  } // ease off on slower machines
  if (game.film.length && frames % 2) develop();
  step(dt);
  coach.update();
  chatter.update(
    dt,
    world.everyone(),
    !!game.held ||
      coach.on ||
      !game.town ||
      game.state === 'shaken' ||
      (game.state === 'title' && !game.gift) ||
      !!game.moment ||
      $('naming').open,
  );
  document.body.classList.toggle('leaning', !!game.gift && game.state === 'title' && view.want > 1.04);
  gfx.draw(world.scene({ yaw: game.cam!.yaw }), game.cam!);
}

export function setUpLoop() {
  view.frame = framing();
  addEventListener('resize', () => {
    resize();
    view.frame = view.to = framing();
    logo();
    world.table.layout(wide(), room());
    if (game.held === 'binder') binder.lay();
    if (world.town) {
      game.cam = eye();
      gfx.draw(world.scene({ yaw: game.cam.yaw }), game.cam);
    }
  });
  addEventListener('visibilitychange', () => {
    song.sleep(document.hidden);
    if (document.hidden)
      note(); // a phone may never come back to it
    else visit();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    note();
    cut = true;
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  addEventListener('pagehide', () => {
    note();
    if (!cut) mark(false);
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) note();
  });
}
