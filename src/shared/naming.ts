// The plate is for writing your own name on, and there is a die beside what you write.
import { Town } from './town.ts';
import { tidyName } from './link.ts';
import { put, fetchName } from './words.ts';
import { $, play, world, game, whose } from './game.ts';
import { tell } from './screen.ts';
import { keep } from './towns.ts';
import { print } from './pictures.ts';
import { opened, pressedOn } from './hold.ts';
import { signs } from './language.ts';
import { post } from './postcard.ts';
import { redeal } from './dice.ts';

const fixed = () => game.gift || !['play', 'finale'].includes(game.state);
export function naming() {
  if (fixed()) {
    play('clank', 0.6);
    return;
  }
  if (game.held || $('naming').open) return;
  const { own, called } = game.town,
    e = $('called');
  world.point(-1);
  const show = () => {
      world.name(game.town.name);
      lettering(false);
    },
    born = () => new Town(game.town.seed, [], game.town.edition, game.town.called).name;
  let keep = true;
  play('clank', 0.6);
  e.value = game.town.name;
  e.placeholder = born();
  $('naming').showModal();
  opened();
  e.select();
  e.oninput = () => {
    const name = tidyName(e.value);
    game.town.own = name === born() ? '' : name;
    show();
  };
  $('roll').onclick = () => {
    game.town.rename();
    e.value = e.placeholder = game.town.name;
    play('chime', 0.4);
    show();
  };
  $('naming').oncancel = () => {
    keep = false;
  };
  $('naming').onclose = () => {
    if (!keep) Object.assign(game.town, { own, called });
    if (game.town.own !== own || game.town.called !== called) renamed();
    else show();
  };
}
export function lettering(all = true) {
  const { name } = whose();
  fetchName(name)?.then(() => {
    if (whose().name !== name) return;
    world.plaqueText = null;
    world.name(name);
    if (all) signs();
  });
} // drawn again once there are letters for it
function renamed() {
  redeal();
  world.name(game.town.name);
  lettering();
  play('clank', 0.8);
  play('chime', 0.4);
  tell();
  if (game.posted) post('');
  if (game.state === 'finale') {
    put($('bye'), 'Merry Christmas from {town}', { town: game.town.name }, 'serif');
    game.fronts = {};
    print();
  }
  keep();
}

export function setUpNaming() {
  $('rename').onclick = naming;
  $('naming').onclick = (e) => {
    if (e.target === $('naming') && pressedOn === e.target) $('naming').close();
  };
  ($('naming').firstElementChild as HTMLFormElement).onsubmit = (e) => {
    e.preventDefault();
    $('naming').close();
  };
}
