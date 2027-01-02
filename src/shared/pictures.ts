// The photographs: a stamp-sized picture of every wonder, and the front of the postcard. All of them are taken of the live globe.
import { camera } from './render.ts';
import { Photographer } from './photo.ts';
import { drawFront } from './card.ts';
import { canvas, gfx, world, game, whose } from './game.ts';
import { stampImage } from './collection.ts';
import { backside } from './postcard.ts';
import type { Pose } from './edition.ts';
import type { Eye, Item } from './render.ts';
import type { Shot, Verdict } from './photo.ts';
import type { Train, Actor } from './life.ts';

// Render the live globe at any size, off to one side of the visible frame.
function shot({
  w,
  h,
  glass = true,
  bright = 0,
  without = null,
  ...cam
}: Omit<Eye, 'aspect'> & { w: number; h: number; glass?: boolean; bright?: number; without?: Set<unknown> | null }) {
  const out = Object.assign(document.createElement('canvas'), { width: w, height: h }),
    cw = canvas.width,
    ch = canvas.height;
  if (cw < w || ch < h) {
    canvas.width = Math.max(cw, w);
    canvas.height = Math.max(ch, h);
  }
  const s = world.scene({ still: true, yaw: cam.yaw });
  if (without?.size) for (const k of ['solid', 'clear'] as const) s[k] = s[k].filter((it) => !without.has(it.of));
  if (bright) {
    s.light = {
      ...s.light,
      ambS: s.light.ambS.map((v) => v * 1.7 + 0.05),
      sunCol: s.light.sunCol.map((v) => v * 1.35),
    };
  }
  gfx.draw(s, camera({ aspect: w / h, ...cam }), { w, h, slot: 'shot', glass, vignette: glass ? 0.5 : 0.25 });
  out.getContext('2d')!.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  return out;
}
export function portrait(id: string, w = 220, h = 280) {
  // a stamp-sized picture of one wonder, all of it, with nothing in front
  const { sparks, k } = world,
    { photos } = game.town.holiday,
    pose: Pose = photos?.poses[id] ?? {},
    plain = pose.plain ? game.town.look.looks.indexOf(id) : -1,
    cell = plain >= 0 ? plain : (game.town.look.wonders.get(id) ?? game.town.found.get(id))!,
    plot = world.plots[cell],
    { born, hop, poke } = plot,
    [x, z] = game.town.grid[cell].c.map((v) => v * k),
    hill = plot.y > 0;
  const back = photos?.hold?.(world);
  Object.assign(plot, { born: -9, hop: -9, poke: -9 });
  if (!pose.sparks) world.sparks = sparks.filter((s) => s.star); // no half-arrived trains, and no smoke in the way
  let view: Shot = pose.sky
      ? { target: [0, 6.4, 0], dist: 27, pitch: 0.1, yaw: Math.atan2(x, z) + 0.3 }
      : {
          target: [x, (plot.y + plot.top * 0.46) * k, z],
          dist: 8.5 * k,
          yaw: plot.halt ? plot.halt.ry + 0.35 : hill ? 0.3 : Math.atan2(x, z) + 0.3,
          pitch: pose.rails ? 0.42 : hill ? 0.3 : 0.36,
        },
    without: Set<unknown> | null = null,
    moved: (() => void) | null = null;
  const { who, times } = pose;
  if (!pose.sky || who) {
    const train = (who?.[0] === 'train' && world.life.trains[0]) as Train | undefined,
      was = train?.s;
    moved = () => {
      if (train) train.s = was!;
    };
    let top: (Verdict & Shot & { p: Photographer; score: number; s?: number; part: number }) | null = null;
    for (const part of train ? [0.5, 0.35, 0.65, 0.22, 0.8] : (times ?? [0])) {
      // the train is seldom there when the last of the track is laid, so it comes for the picture, to wherever it can be seen
      if (times) pose.at!(world, part);
      if (train) train.s = train.route.L * part + (train.route.loop ? 0 : 1);
      const { solid } = world.scene({ still: true }),
        near = (it: Item) => !pose.near || Math.hypot(it.m![9] - x, it.m![11] - z) < 3.4 * k,
        cast = who
          ? solid.filter(
              (it) => who.includes((it.who as Actor)?.kind) && near(it) && (!train || (it.who as Actor).i! < 3),
            )
          : [];
      let from = view;
      if (cast.length) {
        const m = cast[0].m!,
          out = Math.atan2(m[9], m[11]);
        from = {
          ...view,
          target: [9, 10, 11].map((n) => cast.reduce((s, it) => s + it.m![n], 0) / cast.length),
          ...(train ? { pitch: 0.55, yaw: out + 0.75 } : pose.from?.(m, out)),
        };
      }
      const all = new Set(cast),
        home = !cast.length || pose.home,
        p = new Photographer(
          gfx,
          solid,
          (it) => (all.has(it) || (home && it.of === cell) ? 1 : it.rails && home && pose.rails ? 2 : 0),
          [x, z, 1.05 * k],
          world.time,
        );
      if (train) p.mine.add(240);
      const got = p.compose(from, 7.4 * k),
        score = got
          ? got.clear -
            p.without.size * 0.03 -
            (train ? 0.3 * (3 - cast.length) : cast.length && pose.worse ? pose.worse(cast[0].m!) : 0)
          : -1;
      if (got && (!top || score > top.score)) top = { ...got, p, score, s: train?.s, part };
      if (score > 0.85) break;
    }
    if (top) {
      view = { yaw: top.yaw, pitch: top.pitch, dist: top.dist, target: top.target };
      without = top.p.without;
      if (train) train.s = top.s!;
      if (times) pose.at!(world, top.part);
      portrait.last = { id, ...top };
    }
  }
  const pic = shot({ w, h, ...view, without, glass: false, bright: 1 });
  moved?.();
  Object.assign(plot, { born, hop, poke });
  back?.();
  world.sparks = sparks;
  return pic;
}
export declare namespace portrait {
  export let last: Verdict & Shot & { id: string };
} // for a look at it from the console
// Photograph the finished town: the front of the card, and a stamp of every wonder. Always at night,
// with the snow settled, whatever the weather is doing in there right now.
export function atNight<T>(take: () => T): T {
  const { dusk, light, wind, sparks, settled, aurora, hue } = world;
  Object.assign(world, { dusk: 1, wind: 0, sparks: sparks.filter((s) => !s.a && !s.star), settled: 1 });
  world.update(0.0001, 1);
  Object.assign(world, { aurora: world.wantAurora, hue: 0 });
  const got = take();
  Object.assign(world, { dusk, light, wind, sparks, settled, aurora, hue });
  return got;
}
export const develop = (all?: boolean) => {
  if (!game.film.length) return;
  atNight(() => {
    do {
      const id = game.film.shift()!,
        pic = portrait(id, 260, 320);
      game.stamps.push({ id, pic });
      game.pics[id] = stampImage(pic, 300);
    } while (all && game.film.length);
  });
  if (!game.film.length) {
    const then = game.after as (() => void) | null;
    game.after = null;
    then?.();
    if (game.held === 'card') backside();
  }
};
export const print = (then?: () => void) => {
  game.fronts = {};
  game.pics = {};
  game.stamps = [];
  game.after = then!;
  const order = game.town.holiday.photos?.first ?? [];
  game.film = [...game.town.found.keys()]
    .filter((id) => game.town.look.wonders.has(id))
    .sort(
      (a, b) =>
        ((order.indexOf(b) >= 0) as unknown as number) - ((order.indexOf(a) >= 0) as unknown as number) ||
        order.indexOf(a) - order.indexOf(b),
    );
  atNight(() => world.table.picture(front(game.message.pic)));
  world.table.cover(`${game.town.found.size}`);
  develop();
};
export function front(n: number) {
  if (!game.fronts[n]) {
    game.fronts[n] = document.createElement('canvas');
    drawFront(game.fronts[n], whose(), shot, n);
  }
  return game.fronts[n];
}
