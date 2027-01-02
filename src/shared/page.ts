// Opens the page, for the main.ts of whichever edition it is: puts the globe on its stand, and a town in it, and starts the clock. Each part of the game has a file of its own.
import { Renderer } from './render.ts';
import { Photographer } from './photo.ts';
import { World } from './world.ts';
import { Town, dream } from './town.ts';
import { trying } from './trying.ts';
import { address, front as opens, here, home, sent } from './about.ts';
import { openLink, newer } from './link.ts';
import { setUpOffline, renew } from './offline.ts';
import { recall as comeback } from './keep.ts';
import { brush } from './card.ts';
import { say, put, gather, speak, lang, missed, fetchFont } from './words.ts';
import * as song from './song.ts';
import { visit } from './learned.ts';
import { $, still, canvas, gfx, world, stand, game, store, wide } from './game.ts';
import { view, framing, eye, room, seen, touched, plotAt } from './camera.ts';
import { album, dates, receive, binder } from './collection.ts';
import { coarser, resize, step, mark, note, frame, setUpLoop } from './loop.ts';
import { portrait, develop, print, front } from './pictures.ts';
import { go, count, tell, float, snack } from './screen.ts';
import { logo, tongue, signs, setUpLanguage } from './language.ts';
import { coach, setUpLessons } from './lessons.ts';
import { build, choose, setUpBuilding } from './building.ts';
import { start, resume, setUpTowns } from './towns.ts';
import { finish, setUpShow } from './show.ts';
import { pick, down, setUpHold } from './hold.ts';
import { openCard, turn, setUpPostcard } from './postcard.ts';
import { lettering, setUpNaming } from './naming.ts';
import { volume, chatter, setUpEars } from './ears.ts';
import { reshuffle } from './dice.ts';
import { fingers, shaken, press, setUpHands } from './hands.ts';
import { setUpKeys } from './keys.ts';
import { setUpShare } from './share.ts';
import type { Gift } from './link.ts';
import type { Message } from './game.ts';

gather(document);
speak(lang);
try {
  const renderer = new Renderer(canvas);
  stand(renderer, new World(renderer));
} catch (e) {
  console.error(e);
  put(
    $('lede'),
    'This snow globe needs WebGL2, which this browser does not offer. Try a recent Chrome, Edge, Firefox or Safari.',
  );
  $('begin').hidden = $('how').hidden = true;
  throw e;
}
Object.assign(game, openLink(location.hash));
const revive = (g: Omit<Gift, 'card'>) => new Town(g.seed, g.taps, g.edition, g.called, g.own);

// Everything that listens, in this order: what stops a second tap from landing (hold.ts) has to hear it before the rest.
setUpLoop();
setUpHold();
setUpLanguage();
setUpHands();
setUpLessons();
setUpKeys();
setUpBuilding();
setUpTowns();
setUpNaming();
setUpShow();
setUpEars();
setUpPostcard();
setUpShare();

visit();
volume(store.get('volume', store.get('mute', false) ? 0 : 2));
choose(0);
resize();
view.frame = view.to = framing();
logo();
world.table.layout(wide(), room());
const tag = $('tag').children,
  // only the town of this edition can be read here; going back to any other opens the page again with that one (towns.ts)
  back = game.gift || game.lost ? home() : here(),
  own = back === here() ? comeback() : null;
if (game.gift) {
  game.message = game.gift.card as Message;
  for (const e of [$('lede'), tag[0]])
    put(
      e,
      game.message.to ? '{from} built this town for {to}.' : '{from} built this town, and sent it to you.',
      { from: game.message.from || say('Somebody'), to: game.message.to },
      'serif',
    );
  game.sent = revive(game.gift); // first: putting it on the stand counts its stamps
  game.town = game.sent;
  document.body.classList.add('gift');
} else if (game.lost) {
  // bare snow and an empty plate: any town at all would look like the one that was sent
  game.town = new Town(Math.floor(Math.random() * 65536), [], here().latest);
  document.body.classList.add('lost');
  const broken = 'A town was sent to you, but it did not come through. The link is damaged, or part of it is missing.';
  if (trying() && newer(location.hash)) {
    put($('lede'), 'This one comes from a newer edition. It needs a connection the first time.');
    renew().then((newest) => newest && game.lost && put($('lede'), broken));
  } else put($('lede'), broken);
  put($('begin'), 'Build your own town');
  $('begin').className = 'primary';
} else if (own) game.town = own.town;
else game.town = dream(Math.floor(Math.random() * 65536), here().latest); // never the same one twice
world.show(game.town, { pop: false });
if (game.lost) world.name('');
world.dusk = 1;
world.aurora = world.wantAurora;
world.calm = still;
world.update(0.0001, 1); // lit before the first frame: a finished town is photographed for its card at once
view.frame = view.to = framing();
world.table.layout(wide(), room());
if (game.gift) {
  put($('begin'), 'Build another town');
  $('watch').className = 'primary';
  $('watch').hidden = false;
  (tag[1] as HTMLElement).onclick = () => $('watch').click();
  (tag[2] as HTMLElement).onclick = () => $('begin').click();
}
if (back && (own || back !== here()) && (game.gift || game.lost))
  for (const e of [$('begin'), $('fresh'), tag[2]]) put(e, 'Back to your town');
tongue(lang);
const fonts = Promise.all([
  fetchFont(),
  document.fonts?.load('20px Mynerve'),
  document.fonts?.load('700 20px "Averia Serif Libre"'),
  game.gift && brush(game.message),
]).catch(() => {});
if (game.gift) {
  // the card and the stamps came with it, and can be read before anything else
  lettering();
  Promise.race([fonts, new Promise((r) => setTimeout(r, 1800))]).then(() => {
    if (game.state !== 'title') return;
    print(() => {
      receive();
      count();
    });
    for (const k of ['card', 'binder'] as const) world.table.show(k);
    put($('tocard'), 'Read the postcard');
    $('tocard').hidden = false;
    setTimeout(bring, still ? 300 : 1500);
  });
} else
  fonts.then(() => {
    world.table.line = null;
    world.table.cover(`${game.town.found.size}`);
  });
function bring() {
  if (game.state !== 'title' || game.held || !game.gift) return;
  if (fingers.size) setTimeout(bring, 500);
  else pick('card');
} // a moment to see the globe, then the card comes up by itself
requestAnimationFrame(frame);
if (game.gift) song.wake(null, true);
if (!game.gift && mark()) coarser(0.75);
if (own && !game.gift && !game.lost) {
  game.cam = eye();
  resume(own);
  fonts.then(() => game.town === own.town && game.town.done && signs()); // what was printed on the card before its letters came
}
setInterval(note, 2000);
setUpOffline();
addEventListener('hashchange', () => {
  // a link opened over a globe that is already on the table. One that cannot be read is not worth a town somebody is building
  const next = openLink(location.hash),
    whose = location.hash.length > 1 ? sent(location.hash) : opens();
  if (whose && whose !== here()) location.reload();
  else if (!next.gift && !next.lost && (game.gift || (game.lost && game.state === 'title')))
    location.reload(); // back from a link, to your own town
  else if (next.gift || (next.lost && (game.gift || game.state === 'title'))) location.reload();
  else if (next.lost) {
    history.replaceState(null, '', address(here()));
    snack('lost');
  }
});
declare const rename: HTMLElement; // the button: a browser gives every id on the page to its scripts
if (location.hostname === 'localhost')
  (globalThis as unknown as { dbg: unknown }).dbg = {
    step,
    float,
    plotAt,
    missed,
    tongue,
    get lang() {
      return lang;
    },
    view,
    world,
    chatter,
    gfx,
    start,
    openCard,
    turn,
    song,
    get town() {
      return game.town;
    },
    set town(t: Town) {
      game.town = t;
      world.show(t, { pop: false });
    },
    go,
    tell,
    finish,
    build,
    choose,
    draw: () => gfx.draw(world.scene({ yaw: eye().yaw }), eye()),
    eye,
    touched,
    seen,
    coach,
    binder,
    pick,
    down,
    print,
    develop,
    front,
    reshuffle,
    get stamps() {
      return game.stamps;
    },
    get message() {
      return game.message;
    },
    get posted() {
      return game.posted;
    },
    rename,
    volume,
    shaken,
    press,
    get held() {
      return game.held;
    },
    portrait,
    Photographer,
    album,
    dates,
    get pics() {
      return game.pics;
    },
    get show() {
      return game.show;
    },
    resize,
  };
