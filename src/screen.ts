// The words on the screen: the date, the hint, how many builds are left, and whatever comes up for a moment.
import { DAYS } from './town.ts';
import { village } from './guest.ts';
import { say, put } from './words.ts';
import { LINGER } from './cheer.ts';
import { $, world, game, left, whose } from './game.ts';
import { view, framing } from './camera.ts';
import { coach } from './lessons.ts';
import { dated, reprint } from './language.ts';
import { chatter } from './ears.ts';
import type { State } from './game.ts';
import type { Town } from './town.ts';

export function go(next: State) {
  game.state = next;
  document.body.dataset.state = next;
  view.to = framing();
  coach?.stop(false);
  if (dated) setTimeout(reprint, 600);
}
export const hint = (what: string | ((land: Town['land']) => string)) =>
  put($('hint'), typeof what === 'function' ? what(game.town.land) : what);
export const count = () => world.table.cover(`${(game.gift && game.stamps.length) || whose().found.size}`); // on the front of the binder: a gift comes with its own
// How many builds are left, in the words of the edition: Christmas counts builds, and the village counts the hours to midnight.
export function togo(more: number): [key: string, vars: { n: number }] {
  if (!game.town.village || more < 2) return [more > 1 ? '{n} builds left' : more ? 'Last build' : '', { n: more }];
  const n = Math.floor(more / 2) - 1; // two builds an hour, from one in the morning
  if (!n) return [more === 2 ? 'Two builds to midnight' : 'Half an hour to midnight', { n }];
  return [more % 2 ? '{n}½ hours to midnight' : n === 1 ? 'One hour to midnight' : '{n} hours to midnight', { n }];
}
function clock() {
  // in the village: the hour that is being built, two builds to each
  const n = game.town.taps.length,
    h = Math.min(23, 1 + Math.floor(n / 2));
  if (game.town.done) return put($('date'), "00:00, New Year's Day");
  if (n > 45) return put($('date'), "The last hour of New Year's Eve");
  put($('date'), "{h}, New Year's Eve", { h: `${String(h).padStart(2, '0')}:${n % 2 ? '30' : '00'}` });
}
export function tell() {
  const d = game.town.day,
    n = Math.min(DAYS, game.state === 'play' ? Math.floor(d) + 1 : Math.max(1, Math.ceil(d))),
    late = game.state === 'play' && d % 1;
  if (game.town.village) clock();
  else put($('date'), n === 24 ? 'Christmas Eve' : late ? 'December {n}, evening' : 'December {n}', { n });
  put(
    $('place'),
    d ? '{town}, population {n}' : 'Nobody lives in {town} yet',
    { town: game.town.name, n: game.town.population },
    'serif',
  );
  count();
  $('undo').disabled = !d || game.state !== 'play';
  const more = game.state === 'play' ? left() : 0;
  put($('togo'), ...togo(more));
  $('togo').classList.toggle('last', more === 1);
  const dark = game.town.village ? world.darkAt(village().rules.hourOf(game.town)) : d / DAYS > 0.5;
  document.body.dataset.tone = dark || game.state === 'finale' ? 'dark' : 'light';
}
// Nothing can be shown before the village's files are here, and nothing on the page answers yet. So it says what it is waiting for, and never stays like
// that: when they can't be had, or take too long, there is a button that opens the page again. (A browser may not ask twice for a file that failed.)
const PATIENCE = 10000;
export async function attend(files: Promise<void>) {
  const [lede, how, begin] = [$('lede'), $('how'), $('begin')],
    again = () => {
      put(begin, 'Try again');
      begin.className = 'primary';
      begin.onclick = () => location.reload();
      begin.hidden = false;
    };
  how.hidden = begin.hidden = true;
  put(lede, 'The village is on its way.');
  const late = setTimeout(again, PATIENCE);
  try {
    await files;
  } catch (e) {
    put(lede, 'The village did not get here. Check your connection, and try again.');
    again();
    throw e;
  } finally {
    clearTimeout(late);
  }
  // what index.html says there
  put(
    lede,
    'Somebody finished this town by Christmas. Shake it away, and you have twenty-four days to build your own.',
  );
  put(begin, 'or start without shaking');
  begin.className = 'quiet';
  begin.onclick = null;
  how.hidden = begin.hidden = false;
}
export function toast(src: string, name: string, text: string) {
  const el = document.createElement('div'),
    img = new Image(),
    txt = document.createElement('p');
  el.className = 'found';
  img.src = src;
  img.alt = '';
  txt.innerHTML = '<b></b><span></span>';
  txt.firstChild!.textContent = name;
  txt.lastChild!.textContent = text;
  el.append(img, txt);
  $('toast').append(el);
  while ($('toast').children.length > 2) $('toast').firstChild!.remove();
  setTimeout(() => el.classList.add('gone'), 4200);
  setTimeout(() => el.remove(), 4800);
}
// One line at a time, rising from where somebody tapped: clear of the words at the top of the screen, and of the tray. The two at the end stay clear of new stamps as well.
let floating = 0;
const RISE = 40; // as in style.css
export function float(text: string, [x, y]: number[], hold: number) {
  clearTimeout(floating);
  const e = document.createElement('p');
  e.textContent = text;
  $('cheer').replaceChildren(e);
  const w = e.offsetWidth / 2 + 10,
    h = e.offsetHeight + 16,
    top = hold < LINGER ? chatter.roof() : $('toast').getBoundingClientRect().top + 2 * 122; // above the finger, not under it
  x = Math.min(innerWidth - w, Math.max(w, x));
  y = Math.min($('togo').getBoundingClientRect().top, Math.max(top + RISE + h, y));
  e.style.translate = `calc(${x.toFixed(1)}px - 50%) ${(y - h).toFixed(1)}px`;
  requestAnimationFrame(() => {
    if (e.isConnected)
      floating = setTimeout(() => {
        e.classList.add('gone');
        floating = setTimeout(() => e.remove(), 500);
      }, hold);
  }); // from when it can be seen: a new stamp is photographed first, which takes a slow phone a while
}
export function sink() {
  clearTimeout(floating);
  $('cheer').replaceChildren();
}
export function snack(how: string) {
  // a word at the top of the screen, over whatever is being held
  const e = $('snack'),
    word = {
      copied: 'Link copied. Share it to {to}.',
      bar: 'Copy the link from the address bar.',
      back: 'Welcome back! {town} is just as you left it.',
      lost: 'That town did not come through.',
    }[how];
  if (!word) return;
  clearTimeout(snack.due);
  put(e, word, { to: game.message.to || say('your loved ones'), town: game.town.name }, 'serif');
  e.classList.remove('going');
  if (e.showPopover) {
    if (e.matches(':popover-open')) e.hidePopover();
    e.showPopover();
  } else {
    (document.querySelector('dialog[open]') ?? document.body).append(e);
    e.hidden = false;
  }
  snack.due = setTimeout(
    () => {
      e.classList.add('going');
      snack.due = setTimeout(() => (e.hidePopover ? e.hidePopover() : (e.hidden = true)), 300);
    },
    how === 'lost' ? 6000 : 3000,
  );
}
export declare namespace snack {
  export let due: number;
}
