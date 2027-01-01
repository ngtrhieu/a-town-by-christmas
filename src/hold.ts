// Picking the card or the binder up off the table, and putting it down again.
import { $, play, still, world, game, wide } from './game.ts';
import { eye, seen } from './camera.ts';
import { coach, learn, lessons, offerCard, cardLessons } from './lessons.ts';
import { unpack, binder, openBinder, closeBinder } from './collection.ts';
import { serenade } from './show.ts';
import { front } from './pictures.ts';
import { openCard, turn, loupe } from './postcard.ts';
import { naming } from './naming.ts';
import { volume, aloud } from './ears.ts';
import type { Held } from './game.ts';

// Pick something up off the table: it flies from where it lies to the middle of the screen, and back.
export function pick(what: Held) {
  if (game.held) return;
  const q = world.table.corners(what)?.map((p) => seen(eye(), p));
  if (what === 'card' && !game.fronts[game.message.pic]) return;
  game.held = document.body.dataset.held = what;
  const dlg = $(what),
    box = what === 'card' ? $('flip') : $('book');
  play('page', 0.9);
  world.point(-1);
  coach.stop(false);
  if (what === 'card') {
    openCard();
    if (!game.gift) {
      learn({ pick: true });
      setTimeout(cardLessons, 1700);
    }
  } else {
    openBinder();
    $('book').classList.add('shut', 'fresh');
  }
  dlg.classList.remove('down');
  dlg.showModal();
  dlg.append($('lang'));
  $(what === 'card' ? 'picture' : 'book').focus({ preventScroll: true });
  opened();
  box.style.animation = 'none';
  const b = box.getBoundingClientRect();
  box.style.animation = '';
  const two = box.classList.contains('two'),
    r = two ? { left: b.left + b.width / 2, top: b.top, width: b.width / 2, height: b.height } : b,
    c =
      q && !q.includes(null)
        ? [0, 1].map((k) => q.reduce((t, p) => t + p![k], 0) / 4)
        : [innerWidth / 2, innerHeight * 1.3],
    w = q && !q.includes(null) ? Math.hypot(q[1]![0] - q[0]![0], q[1]![1] - q[0]![1]) : r.width * 0.4;
  const ds = w / r.width;
  box.style.setProperty('--dx', `${c[0] - (two ? b.left + b.width / 2 + (ds * r.width) / 2 : r.left + r.width / 2)}px`);
  box.style.setProperty('--dy', `${c[1] - r.top - r.height / 2}px`);
  box.style.setProperty('--ds', ds as unknown as string);
  if (what === 'binder') {
    closeBinder();
    setTimeout(() => game.held === what && $('book').classList.remove('shut'), still ? 0 : 420);
    setTimeout(() => $('book').classList.remove('fresh'), 4200);
  }
  if (world.table.props[what]) world.table.props[what].held = true;
}
// On a phone the tap that picks something up arrives a second time, as a click on whatever has just opened under the finger.
let lifted = -1;
export const opened = () => {
  lifted = performance.now();
};
let pressed = 0,
  leaning = false;
export let pressedOn: EventTarget | null = null;
export function down() {
  const what = game.held;
  if (!what || $(what).classList.contains('down')) return;
  coach.stop(false);
  const dlg = $(what);
  if (what === 'card') {
    loupe.reset(true);
    (document.activeElement as HTMLElement | null)?.blur();
    if (!game.gift) world.table.picture(front(game.message.pic));
    turn('front');
  }
  play('page', 0.9);
  dlg.classList.add('down');
  if (what === 'binder') {
    $('book').classList.add('shut');
    binder.close();
  }
  setTimeout(
    () => {
      document.body.append($('lang'));
      dlg.close();
      dlg.classList.remove('down');
      world.table.props[what].held = false;
      world.table.props[what].nudge = world.time - 0.9;
      game.held = null;
      delete document.body.dataset.held;
      play('thup', 0.8);
      serenade();
      if (what === 'card') lessons();
      else setTimeout(offerCard, 900);
      unpack();
    },
    still ? 0 : what === 'binder' ? 800 : 380,
  );
}
export const use = {
  plate: naming,
  switch: () => {
    aloud();
    volume();
  },
  card: () => pick('card'),
  binder: () => pick('binder'),
};

export function setUpHold() {
  addEventListener(
    'pointerdown',
    (e) => {
      pressed = performance.now();
      pressedOn = e.target;
      leaning = !!$('card').dataset.near && !wide();
    },
    true,
  );
  addEventListener(
    'mousedown',
    (e) => {
      if (pressed < lifted) e.preventDefault();
    },
    true,
  ); // nor take the keyboard away again
  addEventListener(
    'click',
    (e) => {
      if (e.detail && pressed < lifted) {
        e.stopImmediatePropagation();
        e.preventDefault();
        if ($('naming').open) $('called').focus();
      }
    },
    true,
  );
  $('stamps').onclick = () => pick('binder');
  $('tocard').onclick = () => pick('card');
  for (const d of [$('card'), $('binder')]) {
    d.addEventListener('click', (e) => {
      if ((e.target as Element).closest('.down-again') || (e.target === d && pressedOn === d && !leaning)) down();
    });
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      down();
    });
  }
}
