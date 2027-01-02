// The keyboard.
import { $, world, game } from './game.ts';
import { view, nearest, facing, aimAt, PITCH } from './camera.ts';
import { coach } from './lessons.ts';
import { cursor, build, reach, aim, choose, anything } from './building.ts';
import { pick, down } from './hold.ts';
import { binder } from './collection.ts';
import { turn } from './postcard.ts';
import { fingers } from './hands.ts';

// A and D turn the globe, W and S tip it, Q and E step out and in, and with Shift, as with the mouse, W A S D go along the ground: for as long
// as they are held. By where they are on the keyboard, whatever is printed on them. F is the full view again.
const LEAN: Record<string, number[]> = {
    KeyW: [0, 1, 0],
    KeyS: [0, -1, 0],
    KeyA: [-1, 0, 0],
    KeyD: [1, 0, 0],
    KeyE: [0, 0, 1],
    KeyQ: [0, 0, -1],
  },
  pushed = new Set<string>();
let sideways = false;
// R: anything, anywhere it will go. Held down, the whole town goes up in a few seconds.
let hurry = 0;
export function lean(dt: number) {
  if (hurry) {
    if (game.state !== 'play' || game.held) hurry = 0;
    else if (performance.now() > hurry) {
      hurry = performance.now() + 110;
      anything();
    }
  }
  if (view.seek) {
    const k = 1 - Math.exp(-dt * 6);
    if (fingers.size || pushed.size || view.want < 1.05) view.seek = null;
    else aimAt(view.at.map((v, i) => v + (view.seek![i] - v) * k));
  } // keeping up with the plot the arrows have moved to
  if (view.home) {
    const k = 1 - Math.exp(-dt * 5),
      [yaw, pitch] = view.home;
    view.yaw += (yaw - view.yaw) * k;
    view.pitch += (pitch - view.pitch) * k;
    if (
      fingers.size ||
      pushed.size ||
      !['play', 'finale', 'title'].includes(game.state) ||
      Math.abs(yaw - view.yaw) + Math.abs(pitch - view.pitch) < 0.03
    )
      view.home = null;
  }
  if (!pushed.size) return;
  if (game.held || ['shaken', 'moment'].includes(game.state)) {
    pushed.clear();
    return;
  }
  const [x, y, near] = [0, 1, 2].map((i) => [...pushed].reduce((t, k) => t + LEAN[k][i], 0));
  view.free = true;
  if (sideways) {
    if ((x || y) && view.want > 1.05) {
      const c = Math.cos(view.yaw),
        s = Math.sin(view.yaw),
        v = (dt * 9) / Math.sqrt(view.zoom) / (x && y ? 1.4 : 1);
      aimAt([view.at[0] + (x * c - y * s) * v, view.at[1] - (x * s + y * c) * v]);
      coach.did('move', dt * 200);
    }
  } // all the way out there is nowhere to go
  else {
    const by = dt * (view.zoom > 2 ? 0.9 : 1.5);
    view.yaw -= x * by;
    if (x) {
      view.spin = 0;
      coach.did('turn', by);
    }
    view.pitch = Math.min(PITCH[1], Math.max(PITCH[0], view.pitch + y * dt * 0.8));
  }
  if (near) view.want = Math.min(nearest(), Math.max(1, view.want * Math.exp(near * dt * 1.3)));
}

export function setUpKeys() {
  for (const how of ['keydown', 'pointerdown'])
    addEventListener(how, () => document.body.classList.toggle('keys', how === 'keydown'), true);
  for (const how of ['keydown', 'keyup'] as const)
    addEventListener(
      how,
      (e) => {
        sideways = e.shiftKey;
      },
      true,
    );
  addEventListener('keyup', (e) => {
    pushed.delete(e.code);
    if (e.code === 'KeyR') hurry = 0;
  });
  addEventListener('blur', () => {
    pushed.clear();
    sideways = false;
    hurry = 0;
  });
  addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229 || $('naming').open || $('restart').open) return; // these keys are choosing a Chinese character
    if (e.key === 'Escape' && game.held) {
      e.preventDefault();
      down();
      return;
    } // the browser's own way out would leave it halfway to the table
    const combo = e.ctrlKey || e.metaKey,
      typing = (e.target as Element).closest?.('input, textarea');
    if (e.key === 'Enter' && ['to', 'from'].includes((e.target as Element).id)) {
      e.preventDefault();
      $((e.target as Element).id === 'to' ? 'msg' : 'postage').focus({ preventScroll: true });
      return;
    }
    if (typing || e.altKey) return;
    if (e.key.toLowerCase() === 'b' && !combo && !e.repeat) {
      if (game.held === 'binder') down();
      else if (
        !game.held &&
        (game.state === 'play' || game.state === 'finale' || (game.gift && game.state === 'title'))
      )
        pick('binder');
      return;
    }
    if (e.key.toLowerCase() === 'p' && !combo && !e.repeat) {
      if (game.held === 'card') down();
      else if (!game.held && (game.state === 'finale' || (game.gift && game.state === 'title'))) pick('card');
      return;
    }
    if (
      game.held === 'card' &&
      [' ', 'Enter'].includes(e.key) &&
      !e.repeat &&
      !(e.target as Element).closest('button')
    ) {
      e.preventDefault();
      game.turned = true;
      turn(game.face === 'back' ? 'front' : 'back');
      return;
    }
    if (game.held === 'binder' && !e.defaultPrevented) binder.key(e);
    if (game.held) return;
    if (!combo && LEAN[e.code]) {
      pushed.add(e.code);
      return;
    }
    if (e.code === 'KeyF' && !combo && ['play', 'finale', 'title'].includes(game.state)) {
      view.want = 1;
      view.spin = 0;
      view.seek = null;
      view.home = facing();
      return;
    }
    if (game.state !== 'play' || (combo && e.key !== 'z')) return;
    if (e.code === 'KeyR') {
      if (!e.repeat) {
        hurry = performance.now() + 400;
        anything();
      }
      return;
    }
    if ('12345'.includes(e.key)) {
      choose(+e.key - 1);
      return;
    }
    if (e.key === 'Backspace' || combo) {
      e.preventDefault();
      $('undo').click();
      return;
    }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (document.activeElement?.closest('#tray') && dir) {
      choose((game.mat + (dir[0] + dir[1] + 5)) % 5);
      document.querySelector<HTMLElement>(`[data-m="${game.mat}"]`)!.focus();
      e.preventDefault();
      return;
    }
    if (dir) {
      e.preventDefault();
      if (cursor < 0) {
        aim(game.town.grid.reduce((b, g, i) => (Math.hypot(...g.c) < Math.hypot(...game.town.grid[b].c) ? i : b), 0));
        reach(cursor);
        return;
      }
      const c = Math.cos(view.yaw),
        s = Math.sin(view.yaw),
        wx = dir[0] * c + dir[1] * s,
        wz = -dir[0] * s + dir[1] * c,
        from = game.town.grid[cursor].c;
      let best = [-1, 1e9];
      game.town.grid.forEach((g, i) => {
        const dx = g.c[0] - from[0],
          dz = g.c[1] - from[1],
          f = dx * wx + dz * wz,
          o = Math.abs(dx * wz - dz * wx);
        if (i !== cursor && f > 0.4 && o < f * 1.3 && f + o * 1.6 < best[1]) best = [i, f + o * 1.6];
      });
      if (best[0] >= 0) reach(best[0]);
    } else if ((e.key === 'Enter' || e.key === ' ') && !document.activeElement?.closest('button')) {
      e.preventDefault();
      if (game.mat < 0) world.poke(Math.max(0, cursor));
      else build(cursor);
      aim(cursor);
    }
  });
  addEventListener('click', (e) => {
    const b = (e.target as Element).closest?.('button');
    if (b && e.detail && !b.closest('dialog')) b.blur();
  }); // or the space bar would press it again
}
