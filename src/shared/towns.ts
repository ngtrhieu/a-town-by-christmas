// Whose town is on the stand: a new one, or your own as you left it.
import { Town } from './town.ts';
import { save, recall as comeback, forget, keeping } from './keep.ts';
import { address, front, here, home, reopen } from './about.ts';
import { put, canned, ways, LANGS } from './words.ts';
import * as song from './song.ts';
import { $, play, world, game } from './game.ts';
import { view, facing } from './camera.ts';
import { album } from './collection.ts';
import { go, hint, count, tell, sink, snack } from './screen.ts';
import { coach, learn, lessons } from './lessons.ts';
import { softly, finish, shake, perform, skipped } from './show.ts';
import { hints } from './building.ts';
import { print } from './pictures.ts';
import { opened, pressedOn, down } from './hold.ts';
import { lettering } from './naming.ts';
import type { Kept as Own } from './keep.ts';
import type { Lang } from './words.ts';

function lay(next: Town) {
  // a town of your own on the stand, and nothing left on the table of whatever was there before
  world.sealed = false;
  game.town = next;
  game.gift = null;
  count();
  document.body.classList.remove('gift');
  game.film = [];
  game.after = null;
  game.stamps = [];
  game.pics = {};
  game.fronts = {};
  world.table.show('card', false);
  world.table.show('binder');
  game.message = { to: '', from: '', msg: '', pic: 0 };
  game.dealt = null;
  game.posted = '';
  $('tocard').hidden = true;
  put($('fresh'), 'Build another town');
  history.replaceState(null, '', address(here()));
  if (game.held) down();
  (document.activeElement as HTMLElement | null)?.blur?.();
  game.taught = {};
  game.told = '';
  game.cheered = {};
  sink();
  $('told').textContent = '';
  game.show = game.moment = null;
  view.spin = 0;
  [view.yaw, view.pitch] = facing();
  view.home = null;
  view.want = 1;
}
export function start(seed = Math.floor(Math.random() * 65536)) {
  forget();
  lay(new Town(seed, [], here().latest));
  shake(1.8, true);
  go('shaken');
  setTimeout(() => {
    world.show(game.town, { pop: false });
    go('play');
    tell();
    hint(hints()[0]);
    lessons();
  }, 850);
  song.band(song.clock() + 1, softly());
}
// Your own town again, as you left it: after a reload, or after looking at one that somebody sent.
export function resume({ town: mine, card, written }: Own) {
  lay(mine);
  game.message = { ...card, pic: card.pic ?? 0 };
  if (written) {
    // nothing is thrown over what is on the card, not even over what was rubbed out
    const { msg, way = '' } = card,
      thrown = (Object.keys(LANGS) as Lang[]).some((l) => ways(game.town, l).includes(way));
    game.dealt = { name: game.town.name, msg: canned(game.town, msg) ? msg : '', way: thrown ? way : '' };
    learn({ pick: !!(card.to.trim() && card.from.trim()) }); // no arrow to a card that is already written
  }
  world.show(game.town, { pop: false });
  lettering();
  if (game.town.done) {
    if (album[mine.holiday.finale]) {
      perform();
      print();
      finish(true);
    } else finish(); // it was left before the sleigh came
  } else {
    game.told = 'before';
    go('play');
    tell();
    hint(game.town.taps.length ? '' : hints()[0]);
    song.band(song.clock() + 1, softly());
  }
  snack('back');
}
export const keep = () => !game.gift && save(game.town, game.message, !!game.dealt);
export function begin() {
  // building goes on where you left off, if there is anywhere
  song.wake();
  // from a town that was sent, back to your own or on to a new one, whichever edition that is in
  const next = game.gift || game.lost ? (home() ?? front()) : here();
  if (next !== here()) return reopen(next);
  const own = comeback();
  if (own) resume(own);
  else start();
}
function restart() {
  // asked once, and only when there is something to lose
  if (game.held || $('restart').open || !['play', 'finale'].includes(game.state)) return;
  if (!keeping()) {
    start();
    return;
  }
  coach.stop(false);
  world.point(-1);
  play('click', 0.6);
  $('restart').showModal();
  opened();
}

export function setUpTowns() {
  $('begin').onclick = begin;
  $('fresh').onclick = () => {
    if (performance.now() - skipped <= 900) return;
    if (game.gift) begin();
    else restart();
  };
  $('anew').onclick = restart;
  $('restart').onclick = (e) => {
    if (e.target === $('restart') && pressedOn === e.target) $('restart').close();
  };
  $('stay').onclick = () => $('restart').close();
  $('leave').onclick = () => {
    $('restart').close();
    start();
  };
}
