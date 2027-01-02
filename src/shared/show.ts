// Christmas Eve and after: the bells, the turn under the fireworks, the arrangement, and a town that builds itself again.
import { Town, DAYS } from './town.ts';
import { editionOf } from './edition.ts';
import { put } from './words.ts';
import * as song from './song.ts';
import { $, play, still, world, game } from './game.ts';
import { view } from './camera.ts';
import { go, tell } from './screen.ts';
import { found } from './collection.ts';
import { keep } from './towns.ts';
import { print } from './pictures.ts';
import { WRITE } from './postcard.ts';
import { offerShare } from './share.ts';
import { deal } from './dice.ts';
import { fingers } from './hands.ts';
import { offerCard } from './lessons.ts';
import type { Gift } from './link.ts';

export const softly = () => 0.4 + 0.25 * (game.town.day / DAYS); // the music comes a little nearer as the town grows
// Christmas Eve is over: the bells ring, and every building jumps to one of them. The globe steps back, turns once all the way round under the fireworks,
// and only then is it yours to hold again.
export function ring() {
  go('moment');
  view.want = 1;
  view.spin = 0;
  fingers.clear();
  song.hush(1.6);
  const { strikes, end } = song.peal(),
    t = song.clock();
  if (!still)
    strikes.forEach((s, i) =>
      setTimeout(
        () => (i < 16 ? [game.town.taps[i * 3][0]] : game.town.taps.map(([c]) => c)).forEach((c) => world.hop(c)),
        (s - t) * 1000,
      ),
    );
  const ours = game.town;
  setTimeout(() => {
    if (game.town !== ours) return;
    wrap(end);
    game.moment = { t: 0, next: 0.5, yaw: view.yaw, pitch: view.pitch };
  }, 1500);
}
export function marvel(dt: number) {
  const m = game.moment!,
    u = Math.min(1, (m.t += dt) / (still ? 4 : 10));
  if (!still) {
    view.yaw = m.yaw + Math.PI * 2 * u * u * (3 - 2 * u);
    view.pitch = m.pitch + (0.2 - m.pitch) * Math.sin(Math.PI * u) ** 2;
    if ((m.next -= dt) < 0 && u < 0.9) {
      m.next = 0.3 + Math.random() * 0.6;
      world.rocket();
      if (Math.random() < 0.4) world.rocket();
    }
  }
  if (u >= 1) {
    game.moment = null;
    finish(true);
  }
}
function wrap(at?: number) {
  perform(at);
  found([editionOf(game.town).finale]);
  print();
}
export function finish(wrapped?: boolean) {
  if (!wrapped) wrap();
  deal();
  put($('tocard'), 'Write the postcard');
  $('tocard').hidden = false;
  put($('again'), 'Share it');
  put($('cue'), WRITE);
  go('finale');
  tell();
  put($('bye'), 'Merry Christmas from {town}', { town: game.town.name }, 'serif');
  world.table.show('card');
  world.table.props.card.nudge = world.time + 1;
  keep();
  setTimeout(offerCard, 1800);
}
export function shake(power = 1, hush = false) {
  world.stir(power, hush);
  song.soon(() => song.whoosh(power));
  play('jingle', 0.5 * power);
  if (!still) view.joltV += 26 * power;
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40);
}
// The town plays its own arrangement; each plot hops on the bar it was built.
const cast = (t: Town) => song.BARS.map((_, bar) => t.taps.slice(bar * t.per, (bar + 1) * t.per).map(([, m]) => m)); // whoever was built that day sings that bar
const LOUD = 1.15; // the accompaniment once the building is done
export function perform(at?: number) {
  song.wake();
  game.show = { at: at ?? song.clock() + 0.6, bar: 0, build: null };
  song.band(game.show.at, LOUD, cast(game.town));
}
// A globe that came by post is there to be looked at: shaking it only stirs the snow. Its song starts at once if the browser lets it, and otherwise with the first touch, whatever that lands on: the card is still up.
let sung = false;
export function serenade(asked?: boolean) {
  if ((game.gift || asked) && game.state === 'title' && !sung) {
    sung = true;
    perform();
  }
}
function replay(g: Gift) {
  // a town that arrived by post builds itself in time with the music
  const taps = g.taps,
    whole = game.sent!;
  game.town = new Town(g.seed, [], g.edition, g.called, g.own);
  shake(2, true);
  go('replay');
  view.want = 1;
  setTimeout(() => {
    world.show(game.town, { pop: false });
    tell();
  }, 850);
  game.show = {
    at: song.clock() + 3,
    bar: 0,
    build: taps,
    then: () => {
      go('finale');
      world.table.props.card.nudge = world.time + 0.5;
      tell();
      put(
        $('bye'),
        game.message.from ? '{town}, with love from {from}' : 'Merry Christmas from {town}',
        { town: game.town.name, from: game.message.from },
        'serif',
      );
      put($('cue'), 'The postcard and the stamps are yours to keep.');
      put($('again'), 'Watch it go up again');
    },
  };
  song.band(game.show.at, 0.9, cast(whole));
}
export let skipped = -1e4; // a second tap on Skip lands on whatever takes its place
function skip() {
  // the rest of the days at once; the music carries on from where it was
  if (game.state !== 'replay' || !game.show?.build) return;
  const { build: taps, bar, then } = game.show;
  game.show = null;
  skipped = performance.now();
  taps.slice(bar).forEach((t) => game.town.place(...t));
  world.show(game.town);
  song.swell(LOUD, 0.45);
  then!();
}
export function conduct() {
  if (!game.show) return;
  const t = song.clock(),
    taps = game.show.build || game.town.taps,
    n = DAYS * game.town.per;
  while (game.show && game.show.bar < n && t >= game.show.at + (game.show.bar * song.BAR) / game.town.per) {
    const tap = taps[game.show.bar++];
    if (!tap) continue;
    if (game.show.build) {
      game.town.place(...tap);
      world.show(game.town);
      world.puff(tap[0], 20);
      tell();
    } else if (!still) world.hop(tap[0]);
  }
  if (game.show.bar >= n && t > game.show.at + DAYS * song.BAR + 0.4) {
    const f = game.show.then;
    game.show = null;
    song.swell(LOUD, 0.45);
    f?.();
  } // then round again, more quietly
}

export function setUpShow() {
  $('again').onclick = () => (game.gift ? replay(game.gift) : offerShare());
  $('watch').onclick = () => {
    song.wake();
    replay(game.gift!);
  };
  $('skip').onclick = skip;
}
