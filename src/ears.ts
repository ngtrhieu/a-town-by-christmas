// What there is to hear, and how loud; and what the people in the town say.
import { murmur } from './sounds.ts';
import { say, put } from './words.ts';
import * as song from './song.ts';
import { Chatter } from './chatter.ts';
import { $, play, world, game, store } from './game.ts';
import { shown } from './camera.ts';
import { serenade } from './show.ts';

export function volume(v = (world.table.level + 2) % 3) {
  world.table.level = v;
  play('click', 0.9);
  song.setVolume(v);
  store.set('volume', v);
  put($('sound'), 'Sound: {v}', { v: say(['off', 'low', 'high'][v]) });
  song.events.wake?.();
} // high, low, off, and round again
// Any touch at all may start the sound. An iPhone with its silent switch on still plays nothing, and does not say so,
// so there is a button (and the lever on the stand) for asking out loud: that counts as media, which the switch leaves alone.
const phone = matchMedia('(pointer: coarse)').matches,
  session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
let loud = store.get('loud', false);
export function aloud() {
  loud = true;
  store.set('loud', true);
  if (session)
    try {
      session.type = 'playback';
    } catch {
      /* an older Safari */
    }
  setTimeout(ask, 350);
} // not while the tap is still on it
function ask() {
  $('listen').hidden = !phone || !world.table.level || (song.awake() && (!session || loud));
  put($('listen').lastChild!, song.awake() ? 'No sound? Tap here' : 'Turn on the sound');
}
let listen = 0;
const near = (x: number, z: number) => {
  const k = world.k,
    d = Math.hypot(x * k - game.cam!.pos[0], 0.8 - game.cam!.pos[1], z * k - game.cam!.pos[2]);
  return Math.min(1, Math.max(0, (36 - d) / 22)) ** 1.4;
};
// Somebody has something to say. In plain sight means that the first thing a line from the eye comes to is where they are standing.
export const chatter = new Chatter(
  $('chatter'),
  (p) =>
    game.cam &&
    shown(
      game.cam,
      p.map((v) => v * world.k),
    ),
  (p) => {
    const q = p.map((v, i) => (v + (i === 1 ? 0.25 : 0)) * world.k - game.cam!.pos[i]),
      l = Math.hypot(...q),
      c = world.pick(
        game.cam!.pos,
        q.map((v) => v / l),
      );
    return c < 0 || Math.hypot(game.town.grid[c].c[0] - p[0], game.town.grid[c].c[1] - p[2]) < 1.4;
  },
  () =>
    Math.max(
      0,
      ...(document.body.classList.contains('leaning')
        ? ['tag']
        : ['play', 'replay', 'finale'].includes(game.state)
          ? [
              'place',
              ...(game.state === 'finale' ? ['bye'] : game.state === 'play' && $('hint').textContent ? ['hint'] : []),
            ]
          : []
      ).map((id) => {
        const r = $(id).getBoundingClientRect();
        return r.top < innerHeight / 2 ? r.bottom : 0;
      }),
    ),
);
export function ears(dt: number) {
  // what never stops: water, fire, voices, wind, and the carol singers
  if ((listen -= dt) > 0 || !game.cam) return;
  listen = 0.25;
  const { grid, cells, land } = game.town,
    close = (list: number[]) => Math.max(0, ...list.map((i) => near(...grid[i].c))),
    kinds = (...k: string[]) => grid.map((_, i) => i).filter((i) => k.includes(cells[i]?.kind as string));
  let crowd = 0;
  for (const a of world.everyone()) if (a.folk && a.last) crowd += near(a.last[0], a.last[2]) ** 2;
  const quiet = document.hidden ? 0 : 1;
  murmur({
    river: quiet * close((land.river?.cells ?? []).filter((i) => cells[i]?.kind !== 'canal')),
    fire: quiet * close(kinds('bonfire', 'balloon', 'lanterns')),
    crowd: quiet * Math.min(1, crowd / 14),
    wind: quiet * close(land.peaks.slice(0, 3)),
  });
  song.nearChoir(Math.max(0, ...[...world.life.acts.values()].filter((a) => a.choir).map((a) => near(...a.at!))) * 0.9);
}

export function setUpEars() {
  $('sound').onclick = () => {
    aloud();
    volume();
  };
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(
      k,
      (e) => {
        if ((e.target as Element).closest?.('#listen') && k !== 'pointerdown') aloud();
        if (!song.awake()) song.wake();
      },
      { capture: true, passive: true },
    );
  $('listen').onclick = () => {
    play('jingle', 0.5);
    serenade(true);
  };
  song.events.wake = () => {
    if (song.awake()) serenade();
    setTimeout(ask, 350);
  };
  if (loud) aloud();
  ask();
  world.boom = () => play('firework', 0.45);
  world.hear = (kind, x, z, loud = 1) => {
    if (!game.cam) return;
    const k = world.k,
      v = [x * k - game.cam.pos[0], 0.8 - game.cam.pos[1], z * k - game.cam.pos[2]],
      pan = (v.reduce((t, n, i) => t + n * game.cam!.R[i], 0) / Math.hypot(...v)) * 2.4;
    play(kind, Math.max(near(x, z) * Math.min(1, loud), loud > 1.1 ? 0.3 * loud : 0), pan);
  };
  world.speak = (who, does, asked) => chatter.say(who, does, asked);
}
