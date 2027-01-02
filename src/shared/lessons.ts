// The first lessons. Three tutorials: the camera, building, and the postcard. A new game starts with the first two, and a globe that comes by post with the first,
// for whoever has not finished them yet (learned.ts). "Skip" is for those who know: every tutorial it ends counts as finished. Being busy with something else ends them for this town only.
import { rayOf } from './render.ts';
import { Coach } from './coach.ts';
import { finished, knows } from './learned.ts';
import { $, world, game, wide } from './game.ts';
import { view, seen, spot, at } from './camera.ts';
import { hint } from './screen.ts';
import { unpack } from './collection.ts';
import { TWICE, tip, choose } from './building.ts';
import type { Taught, Point } from './game.ts';
import type { Tutorial } from './learned.ts';
import type { Step } from './coach.ts';

export const coach = new Coach($('coach'));
export const learn = (what: Taught) => Object.assign(game.taught, what);
// Building and the postcard are lessons of their own in the village.
export const taught = (what: 'build' | 'postcard'): Tutorial => (game.town.village ? `${what}.village` : what);
const touch = matchMedia('(pointer: coarse)').matches;
export function lessons() {
  const known = { look: game.taught.look || knows('camera'), build: game.taught.build || knows(taught('build')) },
    ball = (): Point => [
      innerWidth / 2,
      Math.max(
        innerHeight * (wide() ? 0.4 : 0.43),
        document.body.classList.contains('leaning') ? $('tag').getBoundingClientRect().bottom + 150 : 0,
      ),
    ];
  if (coach.on || game.held) return;
  const look: Step[] = [
    {
      say: touch ? 'Drag with one finger to turn the globe.' : 'Drag to turn the globe.',
      move: 'drag',
      at: ball,
      done: (s) => s.turn > 0.5,
    },
    {
      say: touch ? 'Spread two fingers to lean in.' : 'Scroll up to lean in.',
      move: touch ? 'pinch' : 'scroll',
      at: ball,
      done: () => view.want > 1.5,
    },
    {
      say: touch
        ? 'Slide two fingers together to look around.'
        : 'Hold the middle button, or Shift, and drag to look around.',
      move: 'along',
      at: ball,
      done: (s) => s.move > 90 || view.want < 1.1,
    },
    {
      say: touch ? 'Pinch to step back again.' : 'Scroll down to step back again.',
      move: touch ? 'unpinch' : 'unscroll',
      at: ball,
      done: () => view.want < 1.15,
      passed: () => finished('camera'),
    },
  ];
  const tray = (): Point => {
      const r = document.querySelector(`#tray [data-m="${wide() ? 0 : 1}"]`)!.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + 4];
    },
    beside = (): Point => {
      const [x, y] = tray();
      return wide() ? [x - 170, y - 62] : [x + 16, y - 92];
    };
  const open = (c: number) => {
    const p = spot(c);
    return p &&
      p[0] > 30 &&
      p[0] < innerWidth - 30 &&
      p[1] > 90 &&
      p[1] < innerHeight - 200 &&
      world.pick(game.cam!.pos, rayOf(game.cam!, ...at({ clientX: p[0], clientY: p[1] }))) === c
      ? p
      : null;
  }; // nothing in front of it, and on the screen
  let snow = -1;
  const free = () => {
    if (snow < 0 || game.town.cells[snow] || !open(snow)) {
      snow = -1;
      const mid = [innerWidth / 2, innerHeight * 0.5];
      let best = 1e9;
      game.town.grid.forEach((g, c) => {
        const p = game.town.land.kind[c] === 'flat' && !game.town.cells[c] && open(c),
          d = p ? Math.hypot(p[0] - mid[0], p[1] - mid[1]) : 1e9;
        if (d < best) {
          best = d;
          snow = c;
        }
      });
    }
    return snow < 0 ? null : (spot(snow) as Point);
  };
  const pick = {
      name: 'pick',
      skip: true,
      say: 'Pick something to build. Anything!',
      move: 'tap',
      at: tray,
      note: beside,
    },
    make: Step[] = [
      // which, and where, and what goes with what, is theirs to find out
      { ...pick, done: () => game.mat >= 0 },
      {
        name: 'place',
        skip: true,
        say: () => (game.mat < 0 ? pick.say : 'Now tap the snow. Anywhere you like!'),
        move: 'tap',
        at: () => (game.mat < 0 ? tray() : free()),
        note: () => (game.mat < 0 ? beside() : null),
        done: () => game.town.taps.length > 0,
        passed: () => finished(taught('build')),
      },
      {
        say: () => {
          game.told = 'coach';
          return TWICE;
        },
        move: 'point',
        at: () => {
          const r = $('togo').getBoundingClientRect();
          return [r.left + r.width / 2, r.top];
        },
        last: 5000,
      },
    ];
  const fresh = game.state === 'play' && !game.town.taps.length,
    steps = [
      ...((fresh || (game.gift && game.state === 'title')) && !known.look ? look : []),
      ...(fresh && !known.build ? make : []),
    ];
  if (!steps.length) {
    if (fresh && game.mat < 0) choose(0); // as the lessons leave it
    return;
  }
  if (fresh && steps.includes(make[0]) && game.mat >= 0) choose(-1); // with nothing in the hand yet
  steps.push({
    say: fresh ? 'The rest is yours to find out. Have fun!' : 'Tap anybody, or anything, and it answers!',
    at: ball,
    last: 5000,
  });
  coach.start(
    steps,
    (learned) => {
      setTimeout(unpack, 400);
      if (learned) learn({ build: known.build || fresh, look: true });
      if (game.mat < 0 && !game.town.taps.length) choose(0);
      if (game.state === 'play') hint(tip());
    },
    {
      skipped: () => {
        if (steps.includes(look[0])) finished('camera');
        if (steps.includes(make[0])) finished(taught('build'));
      },
    },
  );
}
// The town is finished: an arrow to the postcard on the table, and then to each line there is to fill in.
export function offerCard() {
  if (
    coach.on ||
    game.held ||
    game.state !== 'finale' ||
    game.gift ||
    game.taught.pick ||
    game.taught.card ||
    knows(taught('postcard'))
  )
    return;
  coach.start(
    [
      {
        say: 'Tap your postcard to write it!',
        move: 'tap',
        at: () => {
          const q = world.table.corners('card')?.map((p) => seen(game.cam!, p));
          return q && !q.includes(null) ? ([0, 1].map((k) => q.reduce((t, p) => t + p![k], 0) / 4) as Point) : null;
        },
        done: () => false,
      },
    ],
    undefined,
    { skipped: () => finished(taught('postcard')) },
  );
}
let composing = false;
export function cardLessons() {
  if (game.held !== 'card' || game.gift) return;
  learn({ write: true }); // even when there is nothing left to teach, as after a reload
  if (coach.on || game.posted || game.taught.card || knows(taught('postcard'))) return;
  let typed = 0;
  const on = (x: number, y: number): Point => {
      const r = $('flip').getBoundingClientRect();
      return [r.left + (r.width * x) / 100, r.top + (r.width * y) / 100];
    },
    into = (id: string, [x, y]: Point): Point => {
      const r = $(id).getBoundingClientRect();
      return [r.left + r.width * x, r.top + r.height * y];
    }; // in hundredths of the card's width, or within one of its lines
  const BACK = 'Tap the corner to turn it back!',
    fold = (): Point => {
      const r = $('flip').getBoundingClientRect();
      return [r.right - 15, r.bottom - 15];
    },
    scrap = () => on(83, 37); // with the picture up there is nothing to write on: say how to turn it over again
  const line = (id: 'to' | 'msg' | 'from', say: string, to: Point, note: Point): Step => {
    let was = $(id).value;
    const mine = () => document.activeElement === $(id),
      back = () => game.face === 'back';
    return {
      say: () => (back() ? say : BACK),
      move: 'tap',
      at: () => (!back() ? fold() : mine() ? null : into(id, to)),
      note: () => (back() ? on(...note) : scrap()),
      done: () => {
        const v = $(id).value;
        if (v !== was) {
          was = v;
          typed = performance.now();
        }
        return !!v.trim() && (!mine() || (!touch && !composing && performance.now() - typed > 1800));
      },
    };
  };
  const words = (): Step => {
    // the dice have written something already: tap it, and there they are to write something else
    const was = $('msg').value,
      near = () => $('card').dataset.near,
      busy = () => game.face === 'back' && near() === 'msg',
      die = (): Point => {
        const r = $('write').querySelector('.seal:not(.small)')!.getBoundingClientRect();
        return [r.left + r.width * 0.85, r.top + r.height * 0.15];
      };
    let been = false,
      last = was,
      at = 0;
    return {
      say: () =>
        game.face !== 'back' ? BACK : busy() ? 'Roll the dice, or write your own!' : 'Tap the message to change it!',
      move: 'tap',
      at: () => (game.face !== 'back' ? fold() : busy() ? die() : into('msg', [0.2, 0.66])),
      note: () => (game.face !== 'back' ? scrap() : busy() ? on(68, 25) : on(35, 43.5)),
      done: () => {
        const v = $('msg').value;
        if (v !== last) {
          last = v;
          at = performance.now();
        }
        if (busy()) been = true;
        return (
          (been && !busy()) ||
          near() === 'from' ||
          !!$('from').value.trim() ||
          (!touch && !composing && v.trim() && v !== was && performance.now() - at > 1800)
        );
      },
    };
  };
  const steps = [
    line('to', 'Who is it for? Write it here!', [0.4, 0.4], [70, 25]),
    words(),
    line('from', 'And sign it with your name!', [0.28, 0.35], [38, 36]),
  ].filter((s, i) => i === 1 || !$((['to', 'msg', 'from'] as const)[i]).value.trim());
  steps.push({
    say: () => (game.face === 'back' ? 'Stamp it here and share it!' : BACK),
    move: 'tap',
    at: () => (game.face === 'back' ? into('postage', [0.08, 0.6]) : fold()),
    note: () => (game.face === 'back' ? on(67, 29) : scrap()),
    done: () => !!game.posted || $('write').classList.contains('landing'),
  });
  coach.start(steps, (learned) => learned && learn({ card: true }), {
    on: $('card'),
    name: 'card',
    skipped: () => finished(taught('postcard')),
  });
}

export function setUpLessons() {
  for (const how of ['start', 'end'])
    $('write').addEventListener(`composition${how}`, () => {
      composing = how === 'start';
    }); // choosing a character is not a pause
}
