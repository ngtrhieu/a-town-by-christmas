import { Renderer, camera, rayOf, FOV } from './render.ts';
import { Photographer } from './photo.ts';
import { Pinch } from './pinch.ts';
import { World } from './world.ts';
import { Town, WONDERS, DAYS, LATEST, dream, wonder } from './town.ts';
import { Binder } from './binder.ts';
import { play as sound, murmur } from './sounds.ts';
import { encode, openLink, tidyName } from './link.ts';
import { save, recall as comeback, forget, keeping } from './keep.ts';
import { brush, drawFront, drawBack, drawStamp, postmark, hand, pictures } from './card.ts';
import {
  t,
  say,
  put,
  gather,
  speak,
  lang,
  missed,
  fetchFont,
  fetchName,
  canned,
  ideas,
  ways,
  CHEERS,
  LANGS,
  LOGO,
  SIGN,
  CODES,
  OPENING,
  DEFAULT_MSG,
  DEFAULT_WAY,
} from './words.ts';
import { drawWord } from './letters.ts';
import * as song from './song.ts';
import { Coach } from './coach.ts';
import { finished, knows, visit } from './learned.ts';
import { Chatter } from './chatter.ts';
import { cheer, LINGER } from './cheer.ts';
import type { Tap } from './town.ts';
import type { Item, Camera, Eye } from './render.ts';
import type { Shot, Verdict } from './photo.ts';
import type { Actor, Train } from './life.ts';
import type { Prop } from './table.ts';
import type { Card, Gift } from './link.ts';
import type { Kept as Own } from './keep.ts';
import type { Lang } from './words.ts';
import type { CheerMemo } from './cheer.ts';
import type { Step } from './coach.ts';
const { BARS } = song;

// What the page is made of: every id in index.html that is not just an HTMLElement.
interface Ids {
  globe: HTMLCanvasElement;
  logo: HTMLCanvasElement;
  cover: HTMLCanvasElement;
  back: HTMLCanvasElement;
  mark: HTMLCanvasElement;
  front: HTMLImageElement;
  begin: HTMLButtonElement;
  undo: HTMLButtonElement;
  motion: HTMLButtonElement;
  binder: HTMLDialogElement;
  naming: HTMLDialogElement;
  restart: HTMLDialogElement;
  card: HTMLDialogElement;
  called: HTMLInputElement;
  to: HTMLInputElement;
  from: HTMLInputElement;
  way: HTMLTextAreaElement;
  msg: HTMLTextAreaElement;
  write: HTMLFormElement;
}
type State = 'title' | 'shaken' | 'play' | 'moment' | 'finale' | 'replay' | 'card';
type Point = [x: number, y: number];
type Held = 'card' | 'binder';
type Message = Card & { pic: number };
interface Post {
  id: string;
  pic: HTMLCanvasElement;
} // a stamp that lies on the card
interface Kept {
  at: number;
  town?: string;
  by?: string;
  post?: number;
  clear?: number;
} // when a stamp was collected, and where it came from
type Dealt = { name: string; msg: string; way: string }; // what the dice wrote last, and for a town of which name
type Deck = string[] & { set?: string; of?: Town; thrown?: string[] };
type How = 'shared' | 'kept' | 'copied' | 'bar'; // what became of a link
type Asking = { requestPermission?: () => Promise<string> }; // Safari's DeviceMotionEvent, which has to be asked
interface Show {
  at: number;
  bar: number;
  build: Tap[] | null;
  then?: () => void;
}
interface Framed {
  yaw: number;
  pitch: number;
  zoom: number;
  want: number;
  at: number[];
  spin: number;
  sx: number;
  sy: number;
  fit: number;
  jolt: number;
  joltV: number;
  frame: number[];
  to?: number[];
  free?: boolean;
  home?: number[] | null;
  seek?: number[] | null;
}
const $ = <K extends string>(id: K) => document.getElementById(id) as K extends keyof Ids ? Ids[K] : HTMLElement;
const play = (...a: Parameters<typeof sound>) => song.soon(() => sound(...a));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('globe');
gather(document);
speak(lang);
let gfx: Renderer, world: World;
try {
  gfx = new Renderer(canvas);
  world = new World(gfx);
} catch (e) {
  console.error(e);
  put(
    $('lede'),
    'This snow globe needs WebGL2, which this browser does not offer. Try a recent Chrome, Edge, Firefox or Safari.',
  );
  $('begin').hidden = $('how').hidden = true;
  throw e;
}

let state: State = 'title',
  town!: Town,
  mat = 0,
  { gift, lost } = openLink(location.hash),
  show: Show | null = null,
  stamps: Post[] = [],
  face = 'front',
  message: Message = { to: '', from: '', msg: '', pic: 0 },
  pics: Record<string, HTMLCanvasElement> = {},
  fronts: Record<number, HTMLCanvasElement & { src?: string }> = {},
  held: Held | null = null;
const view = {
  yaw: 0.5,
  pitch: 0.3,
  zoom: 1,
  want: 1,
  at: [0, 0],
  spin: 0,
  sx: 0,
  sy: 0,
  fit: 1,
  jolt: 0,
  joltV: 0,
} as Framed;
const store = {
  get<T>(k: string, d: T): T {
    try {
      return JSON.parse(localStorage.getItem('atbc.' + k)!) ?? d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem('atbc.' + k, JSON.stringify(v));
      return true;
    } catch {
      return false; /* private window, or full */
    }
  },
};
const album: Record<string, string> = {},
  dates: Record<string, Kept> = {}; // a picture of every stamp ever collected, and of each { at: when, or 0 if nobody wrote it down, town, by: whoever sent it }
function recall() {
  for (const [k, all] of [
    ['album', album],
    ['dates', dates],
  ] as [string, Record<string, unknown>][])
    for (const [id, v] of Object.entries(store.get(k, {}))) if (wonder(id)) all[id] = v;
}
recall(); // another tab may have added some
function collect(photos: [string, HTMLCanvasElement][], from: Omit<Kept, 'at'>) {
  // photos: [[id, picture]]. Says which of them are new
  recall();
  const fresh = photos.filter(([id]) => !album[id]).map(([id]) => id),
    keep = (photo: HTMLCanvasElement, size: number) => stampImage(photo, size).toDataURL('image/webp', 0.8);
  for (const [id, photo] of photos) {
    // an old one, perhaps with a house in front of it, gets a better picture and keeps its date, if it has one
    if (dates[id]?.clear) continue;
    const small = keep(photo, 148),
      fine = small.startsWith('data:image/webp') ? keep(photo, 300) : small;
    dates[id] = { ...(dates[id] ?? (album[id] ? { at: 0 } : { at: Date.now(), ...from })), clear: 1 };
    album[id] = fine;
    if (!store.set('album', album)) {
      album[id] = small;
      store.set('album', album);
    }
  }
  store.set('dates', dates);
  return fresh;
}

// ---------- the eye ----------
const wide = () => innerWidth > 760 && innerWidth > innerHeight;
function framing(): number[] {
  // where the globe sits on screen in each state: x, y shift and the share of the screen it may fill
  if (state === 'title' && gift && wide()) return [0, 0.16, 0.71, 1]; // room for what came with it
  if (state === 'title')
    return wide() ? [0.4, 0.09, 0.86, 0.6] : gift && low() ? [0, 0.56, 0.5, 0.86] : [0, gift ? 0.43 : 0.36, 0.6, 0.98];
  if (state === 'moment') return wide() ? [0, 0.12, 0.82, 1] : [0, 0.1, 0.8, 1.04]; // nothing but the globe
  if (state === 'play' || state === 'finale')
    return wide() ? [0, 0.22, 0.7, 1] : low() ? [0, 0.24, 0.66, 0.9] : [0, 0.15, 0.8, 1.04]; // keeps the nameplate clear of the words
  return wide() ? [0, 0.22, 0.7, 1] : [0, 0.15, 0.8, 1.04];
}
const low = () => innerHeight < 740; // a short phone: a smaller globe leaves the table free
function eye() {
  // Zooming in moves the eye towards whatever was under the finger, right through the glass.
  const aspect = canvas.width / canvas.height,
    z = Math.min(1, (view.zoom - 1) / 1.6),
    [x, y] = view.at,
    h = Math.max(0, town?.land.at(x / world.k, y / world.k) ?? 0) * world.k;
  return camera({
    yaw: view.yaw + view.jolt * 0.05,
    pitch: Math.max(view.pitch, 0.32 * z),
    dist: far() / view.zoom,
    target: [x * z, 4.9 + (h * 0.8 - 4) * z, y * z],
    shift: [view.frame[0] * (1 - z) + view.jolt * 0.03, view.frame[1] * (1 - z)],
    aspect,
  });
}
const far = () => {
  const [, , fh, fw] = view.frame;
  return Math.max(9.6 / (FOV * fh), 11.7 / (FOV * (canvas.width / canvas.height) * fw));
};
const room = () => far() * FOV * (canvas.width / canvas.height); // half the width of the table you can see
const nearest = () => far() / 13; // the most you can zoom
// Where a point of the room is on the screen, in CSS pixels.
function seen(cam: Camera, [x, y, z]: number[]) {
  const c = Math.cos(cam.yaw),
    s = Math.sin(cam.yaw);
  return shown(cam, [c * x + s * z, y, -s * x + c * z]);
} // on the table, which stays put while the globe turns
function shown(cam: Camera, q: number[]): number[] | null {
  const p = [...q, 1],
    o = [0, 1, 3].map((r) => p.reduce((t, v, k) => t + v * cam.vp[k * 4 + r], 0));
  return o[2] > 0 ? [((o[0] / o[2] + 1) / 2) * innerWidth, ((1 - o[1] / o[2]) / 2) * innerHeight] : null;
}
function touched(px: number, py: number) {
  // something on the table or the stand?
  if (view.zoom > 1.7) return null;
  const cam = eye();
  for (const name of ['switch', 'card', 'binder', 'plate'] as const) {
    const q = world.table.corners(name)?.map((p) => seen(cam, p));
    if (!q || q.includes(null)) continue;
    const c = [0, 1].map((k) => q.reduce((t, p) => t + p![k], 0) / 4),
      pad = name === 'switch' ? 14 : 5;
    const g = q.map((p) => {
      const l = Math.hypot(p![0] - c[0], p![1] - c[1]) || 1;
      return p!.map((v, k) => v + ((v - c[k]) / l) * pad);
    });
    if (
      g.every((a, i) => {
        const b = g[(i + 1) % 4];
        return (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]) <= 0;
      })
    )
      return name;
  }
  return null;
}
view.frame = framing();
let quality = matchMedia('(pointer: coarse)').matches ? 0.8 : 1;
function resize() {
  // this wipes the picture, so always draw straight after it: otherwise the screen blinks black
  const k = Math.min(devicePixelRatio || 1, 2) * quality,
    w = Math.round(innerWidth * k),
    h = Math.round(innerHeight * k);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}
addEventListener('resize', () => {
  resize();
  view.frame = view.to = framing();
  logo();
  world.table.layout(wide(), room());
  if (held === 'binder') binder.lay();
  if (world.town) {
    cam = eye();
    gfx.draw(world.scene({ yaw: cam.yaw }), cam);
  }
});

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
const HIGH: Record<string, number> = { sleigh: 9.6, aurora: 5, fireworks: 7 };
const ALONG = new Set([
  'viaduct',
  'arcade',
  'icefall',
  'highstation',
  'flyover',
  'treetops',
  'crossing',
  'trestle',
  'tunnel',
  'lightarch',
  'icearch',
  'railway',
  'roundtrip',
  'express',
]); // things that the track is part of
const WHO: Record<string, string[]> = {
  railway: ['train'],
  roundtrip: ['train'],
  express: ['train'],
  sleigh: ['sleigh', 'team'],
  penguins: ['penguin'],
  reindeer: ['deer'],
  skaters: ['skater'],
};
function portrait(id: string, w = 220, h = 280) {
  // a stamp-sized picture of one wonder, all of it, with nothing in front
  const { sleighBorn, sparks, k } = world,
    plain = id === 'viaduct' ? town.look.looks.indexOf(id) : -1,
    cell = plain >= 0 ? plain : (town.look.wonders.get(id) ?? town.found.get(id))!,
    plot = world.plots[cell],
    { born, hop, poke } = plot,
    [x, z] = town.grid[cell].c.map((v) => v * k),
    hill = plot.y > 0;
  Object.assign(world, { sleighBorn: world.time - 3 });
  Object.assign(plot, { born: -9, hop: -9, poke: -9 });
  if (id !== 'fireworks') world.sparks = sparks.filter((s) => s.star); // no half-arrived trains, and no smoke in the way
  let view: Shot = HIGH[id]
      ? { target: [0, 6.4, 0], dist: 27, pitch: 0.1, yaw: Math.atan2(x, z) + 0.3 }
      : {
          target: [x, (plot.y + plot.top * 0.46) * k, z],
          dist: 8.5 * k,
          yaw: plot.halt ? plot.halt.ry + 0.35 : hill ? 0.3 : Math.atan2(x, z) + 0.3,
          pitch: ALONG.has(id) ? 0.42 : hill ? 0.3 : 0.36,
        },
    without: Set<unknown> | null = null,
    moved: (() => void) | null = null;
  if (!HIGH[id] || id === 'sleigh') {
    const who = WHO[id],
      train = (who?.[0] === 'train' && world.life.trains[0]) as Train | undefined,
      was = train?.s;
    moved = () => {
      if (train) train.s = was!;
    };
    let top: (Verdict & Shot & { p: Photographer; score: number; s?: number; born?: number }) | null = null;
    for (const part of train ? [0.5, 0.35, 0.65, 0.22, 0.8] : id === 'sleigh' ? [3, 5, 7, 9, 12, 15, 18] : [0]) {
      // the train is seldom there when the last of the track is laid, so it comes for the picture, to wherever it can be seen; and the sleigh is best when it is neither climbing nor diving
      if (id === 'sleigh') world.sleighBorn = world.time - part;
      if (train) train.s = train.route.L * part + (train.route.loop ? 0 : 1);
      const { solid } = world.scene({ still: true }),
        near = (it: Item) =>
          (id !== 'penguins' && id !== 'reindeer') || Math.hypot(it.m![9] - x, it.m![11] - z) < 3.4 * k,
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
          ...(train
            ? { pitch: 0.55, yaw: out + 0.75 }
            : who[0] === 'sleigh'
              ? {
                  pitch: 0.12,
                  yaw: [1.2, -1.2]
                    .map((s) => Math.atan2(m[6], m[8]) + s)
                    .sort((a, b) => Math.cos(b - out) - Math.cos(a - out))[0],
                }
              : {}),
        };
      }
      const all = new Set(cast),
        home = !cast.length || id === 'penguins',
        p = new Photographer(
          gfx,
          solid,
          (it) => (all.has(it) || (home && it.of === cell) ? 1 : it.rails && home && ALONG.has(id) ? 2 : 0),
          [x, z, 1.05 * k],
          world.time,
        );
      if (train) p.mine.add(240);
      const got = p.compose(from, 7.4 * k),
        score = got
          ? got.clear -
            p.without.size * 0.03 -
            (train
              ? 0.3 * (3 - cast.length)
              : id === 'sleigh' && cast.length
                ? (2 * Math.abs(cast[0].m![7])) / Math.hypot(...cast[0].m!.slice(6, 9))
                : 0)
          : -1;
      if (got && (!top || score > top.score)) top = { ...got, p, score, s: train?.s, born: world.sleighBorn };
      if (score > 0.85) break;
    }
    if (top) {
      view = { yaw: top.yaw, pitch: top.pitch, dist: top.dist, target: top.target };
      without = top.p.without;
      if (train) train.s = top.s!;
      world.sleighBorn = top.born;
      portrait.last = { id, ...top };
    }
  }
  const pic = shot({ w, h, ...view, without, glass: false, bright: 1 });
  moved?.();
  Object.assign(plot, { born, hop, poke });
  Object.assign(world, { sleighBorn, sparks });
  return pic;
}
declare namespace portrait {
  export let last: Verdict & Shot & { id: string };
} // for a look at it from the console
function stampImage(pic: HTMLCanvasElement, size = 124) {
  const cv = Object.assign(document.createElement('canvas'), { width: size, height: Math.round(size * 1.26) });
  drawStamp(cv.getContext('2d')!, pic, 3, 3, size - 6, size * 1.26 - 6, null);
  return cv;
}

// ---------- words on the screen ----------
function go(next: State) {
  state = next;
  document.body.dataset.state = next;
  view.to = framing();
  coach?.stop(false);
  if (dated) setTimeout(reprint, 600);
}
function logo() {
  const cv = $('logo'),
    k = 2,
    w = 560 * k;
  cv.width = w;
  cv.height = 372 * k;
  const c = cv.getContext('2d')!,
    mid = !wide(),
    x = (width: number) => (mid ? w / 2 : width / 2 + 26 * k);
  const line = (text: string, y: number, h: number, fill: string, shade: string) => {
    const probe = drawWord(document.createElement('canvas').getContext('2d')!, text, 0, 0, h * k, {
      snow: false,
      maxWidth: w - 60 * k,
      font: SIGN[lang],
    });
    drawWord(c, text, x(probe.w), y * k, h * k, { fill, shade, maxWidth: w - 60 * k, font: SIGN[lang] });
  };
  [
    ['#c5382c', '#6f1a1c'],
    ['#e2a13f', '#7d4c14'],
    ['#2f7f63', '#123f33'],
  ].forEach((ink, i) => LOGO[lang][i] && line(...LOGO[lang][i]!, ...(ink as [string, string])));
}
const coach = new Coach($('coach'));
const hint = (what: string | ((land: Town['land']) => string)) =>
  put($('hint'), typeof what === 'function' ? what(town.land) : what);
const count = () => world.table.cover(`${(gift && stamps.length) || whose().found.size}`); // on the front of the binder: a gift comes with its own
const left = () => DAYS * town.per - town.taps.length; // builds
function tell() {
  const d = town.day,
    n = Math.min(DAYS, state === 'play' ? Math.floor(d) + 1 : Math.max(1, Math.ceil(d))),
    late = state === 'play' && d % 1;
  put($('date'), n === 24 ? 'Christmas Eve' : late ? 'December {n}, evening' : 'December {n}', { n });
  put(
    $('place'),
    d ? '{town}, population {n}' : 'Nobody lives in {town} yet',
    { town: town.name, n: town.population },
    'serif',
  );
  count();
  $('undo').disabled = !d || state !== 'play';
  const more = state === 'play' ? left() : 0;
  put($('togo'), more > 1 ? '{n} builds left' : more ? 'Last build' : '', { n: more });
  $('togo').classList.toggle('last', more === 1);
  document.body.dataset.tone = d / DAYS > 0.5 || state === 'finale' ? 'dark' : 'light';
}
const tally = () => ({ n: Object.keys(album).length, of: WONDERS.length });
function toast(src: string, name: string, text: string) {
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
function float(text: string, [x, y]: number[], hold: number) {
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
function sink() {
  clearTimeout(floating);
  $('cheer').replaceChildren();
}
let arrived: string[] | null = null; // stamps that came by post and were not in the binder yet: said once there is nothing in front of the globe
function receive() {
  const fresh = collect(
    stamps.map((s) => [s.id, s.pic]),
    { town: sent!.name, by: message.from, post: 1 },
  );
  if (fresh.length) arrived = fresh;
}
function unpack() {
  if (!arrived || held || (coach.on && !wide())) return; // a phone has no room for it during a lesson: it comes right after
  toast(album[arrived[0]], t('New stamps: {n}', { n: arrived.length }), t('Your binder has {n} of {of}', tally()));
  song.chime();
  world.table.props.binder.nudge = world.time;
  arrived = null;
}
function found(ids: string[]) {
  const photos = ids.length ? atNight(() => ids.map((id) => portrait(id, 260, 320))) : [];
  ids.forEach((id, i) => {
    const photo = photos[i],
      first = collect([[id, photo]], { town: town.name }).length > 0;
    setTimeout(
      () =>
        toast(
          stampImage(photo, 148).toDataURL(),
          t(wonder(id)!.name),
          first ? t('New in your binder: {n} of {of}', tally()) : t('You have built this before'),
        ),
      i * 500,
    );
  });
  if (ids.length) {
    song.chime();
    world.table.props.binder.nudge = world.time;
  }
}

// ---------- building ----------
let cursor = -1;
const softly = () => 0.4 + 0.25 * (town.day / DAYS); // the music comes a little nearer as the town grows
const HINTS: Record<number, string | ((land: Town['land']) => string)> = {
  0: 'Tap the snow to build.',
  1: 'Five things to build with, and nobody has tried all of it. Go on.',
  3: ({ peaks, river }) =>
    peaks.length
      ? `The mountain ${river ? 'and the river turn' : 'turns'} everything into something else.`
      : river
        ? 'The river turns everything into something else.'
        : 'Level ground from side to side. Plenty of room for a railway.',
  5: ({ peaks }) => `A loop of track brings a train. So does track from edge to ${peaks.length ? 'mountain' : 'edge'}.`,
  8: 'Pinch or scroll to lean in. You can hear them.',
  11: 'Tap your material again to empty your hand, then touch things.',
  15: 'The binder on the table has a riddle for every stamp.',
  20: 'Want your own name for the town? Tap the plate on the stand.',
  14: 'Put two lamps side by side, and the second becomes something to go with the first. Most wonders do the same.',
  26: 'Neighbours matter too. The busier the town, the more they get up to.',
  34: 'One week left.',
  44: 'Two days left.',
  46: 'Christmas Eve. Two more. Make them good ones.',
};
// Two builds a day, said once in every town: by the coach, or as the hint of the first build when there is no lesson. That build's own hint then waits for the second.
const TWICE = 'Every day you get two builds, morning and evening. Christmas Eve is the last.';
let told = '',
  cheered: CheerMemo = {};
function tip() {
  const n = town.taps.length;
  if (n && !told && !coach.on) {
    told = 'hint';
    return TWICE;
  }
  return HINTS[n === 2 && told === 'hint' ? 1 : n] ?? '';
}
const spot = (cell: number) => {
  const g = town.grid[cell].c;
  return shown(cam!, [g[0] * world.k, (0.1 + town.land.at(...g)) * world.k, g[1] * world.k]);
}; // where a plot is on the screen
function rejoice(cell: number, from: Point | null) {
  // how many are left, or something merrier
  const n = left(),
    { say: key, flair, hold } = cheer(n, cheered, CHEERS[lang]),
    p = from ?? spot(cell),
    text = key ? t(key, { n }) : flair!.replace('{n}', n as unknown as string);
  float(
    text,
    p && p[0] >= 0 && p[0] <= innerWidth && p[1] >= 0 && p[1] <= innerHeight ? p : [innerWidth / 2, innerHeight],
    hold,
  );
  if (n === 1 && !$('told').textContent) $('told').textContent = text;
}
function build(cell: number, what = mat, from: Point | null = null) {
  // `from`: where on the screen somebody tapped, if they did
  if (state !== 'play' || cell < 0 || town.done) return;
  const why = town.why(cell, what),
    res = why ? null : town.place(cell, what);
  if (!res) {
    song.no();
    world.poke(cell);
    (coach.on ? (t: string) => coach.note(t) : hint)(
      why ?? 'It does not want one of those. Try another spot, or another material.',
    );
    return;
  }
  world.show(town);
  world.puff(cell);
  song.thud();
  tell();
  keep();
  hint(tip());
  if (town.taps.length > 7) coach.stop(true); // somebody busy building does not want to be stopped
  rejoice(cell, from);
  song.join(what);
  song.swell(softly());
  if (town.day === DAYS - 1) song.toll();
  world.point(-1);
  found(res.fresh.filter((id) => id !== 'sleigh'));
  if (town.done) ring();
}
function lay(next: Town) {
  // a town of your own on the stand, and nothing left on the table of whatever was there before
  world.sealed = false;
  town = next;
  gift = null;
  count();
  document.body.classList.remove('gift');
  film = [];
  after = null;
  stamps = [];
  pics = {};
  fronts = {};
  world.table.show('card', false);
  world.table.show('binder');
  message = { to: '', from: '', msg: '', pic: 0 };
  dealt = null;
  posted = '';
  $('tocard').hidden = true;
  put($('fresh'), 'Build another town');
  history.replaceState(null, '', location.pathname + location.search);
  if (held) down();
  (document.activeElement as HTMLElement | null)?.blur?.();
  taught = {};
  told = '';
  cheered = {};
  sink();
  $('told').textContent = '';
  show = moment = null;
  view.spin = 0;
  [view.yaw, view.pitch] = facing();
  view.home = null;
  view.want = 1;
}
function start(seed = Math.floor(Math.random() * 65536)) {
  forget();
  lay(new Town(seed, [], LATEST));
  shake(1.8, true);
  go('shaken');
  setTimeout(() => {
    world.show(town, { pop: false });
    go('play');
    tell();
    hint(HINTS[0]);
    lessons();
  }, 850);
  song.band(song.clock() + 1, softly());
}
// Your own town again, as you left it: after a reload, or after looking at one that somebody sent.
function resume({ town: mine, card, written }: Own) {
  lay(mine);
  message = { ...card, pic: card.pic ?? 0 };
  if (written) {
    // nothing is thrown over what is on the card, not even over what was rubbed out
    const { msg, way = '' } = card,
      thrown = (Object.keys(LANGS) as Lang[]).some((l) => ways(town, l).includes(way));
    dealt = { name: town.name, msg: canned(town, msg) ? msg : '', way: thrown ? way : '' };
    learn({ pick: !!(card.to.trim() && card.from.trim()) }); // no arrow to a card that is already written
  }
  world.show(town, { pop: false });
  lettering();
  if (town.done) {
    if (album.sleigh) {
      perform();
      print();
      finish(true);
    } else finish(); // it was left before the sleigh came
  } else {
    told = 'before';
    go('play');
    tell();
    hint(town.taps.length ? '' : HINTS[0]);
    song.band(song.clock() + 1, softly());
  }
  snack('back');
}
const keep = () => !gift && save(town, message, !!dealt);
// Christmas Eve is over: the bells ring, and every building jumps to one of them. The globe steps back, turns once all the way round under the fireworks,
// and only then is it yours to hold again.
let moment: { t: number; next: number; yaw: number; pitch: number } | null = null;
function ring() {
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
        () => (i < 16 ? [town.taps[i * 3][0]] : town.taps.map(([c]) => c)).forEach((c) => world.hop(c)),
        (s - t) * 1000,
      ),
    );
  const ours = town;
  setTimeout(() => {
    if (town !== ours) return;
    wrap(end);
    moment = { t: 0, next: 0.5, yaw: view.yaw, pitch: view.pitch };
  }, 1500);
}
function marvel(dt: number) {
  const m = moment!,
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
    moment = null;
    finish(true);
  }
}
function wrap(at?: number) {
  perform(at);
  found(['sleigh']);
  print();
}
function finish(wrapped?: boolean) {
  if (!wrapped) wrap();
  deal();
  put($('tocard'), 'Write the postcard');
  $('tocard').hidden = false;
  put($('again'), 'Share it');
  put($('cue'), WRITE);
  go('finale');
  tell();
  put($('bye'), 'Merry Christmas from {town}', { town: town.name }, 'serif');
  world.table.show('card');
  world.table.props.card.nudge = world.time + 1;
  keep();
  setTimeout(offerCard, 1800);
}
function shake(power = 1, hush = false) {
  world.stir(power, hush);
  song.soon(() => song.whoosh(power));
  play('jingle', 0.5 * power);
  if (!still) view.joltV += 26 * power;
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40);
}

// The town plays its own arrangement; each plot hops on the bar it was built.
const cast = (t: Town) => BARS.map((_, bar) => t.taps.slice(bar * t.per, (bar + 1) * t.per).map(([, m]) => m)); // whoever was built that day sings that bar
const LOUD = 1.15; // the accompaniment once the building is done
function perform(at?: number) {
  song.wake();
  show = { at: at ?? song.clock() + 0.6, bar: 0, build: null };
  song.band(show.at, LOUD, cast(town));
}
// A globe that came by post is there to be looked at: shaking it only stirs the snow. Its song starts at once if the browser lets it, and otherwise with the first touch, whatever that lands on: the card is still up.
let sung = false;
function serenade(asked?: boolean) {
  if ((gift || asked) && state === 'title' && !sung) {
    sung = true;
    perform();
  }
}
function replay(g: Gift) {
  // a town that arrived by post builds itself in time with the music
  const taps = g.taps,
    whole = sent!;
  town = new Town(g.seed, [], g.edition, g.called, g.own);
  shake(2, true);
  go('replay');
  view.want = 1;
  setTimeout(() => {
    world.show(town, { pop: false });
    tell();
  }, 850);
  show = {
    at: song.clock() + 3,
    bar: 0,
    build: taps,
    then: () => {
      go('finale');
      world.table.props.card.nudge = world.time + 0.5;
      tell();
      put(
        $('bye'),
        message.from ? '{town}, with love from {from}' : 'Merry Christmas from {town}',
        { town: town.name, from: message.from },
        'serif',
      );
      put($('cue'), 'The postcard and the stamps are yours to keep.');
      put($('again'), 'Watch it go up again');
    },
  };
  song.band(show.at, 0.9, cast(whole));
}
let skipped = -1e4; // a second tap on Skip lands on whatever takes its place
function skip() {
  // the rest of the days at once; the music carries on from where it was
  if (state !== 'replay' || !show?.build) return;
  const { build: taps, bar, then } = show;
  show = null;
  skipped = performance.now();
  taps.slice(bar).forEach((t) => town.place(...t));
  world.show(town);
  song.swell(LOUD, 0.45);
  then!();
}
function conduct() {
  if (!show) return;
  const t = song.clock(),
    taps = show.build || town.taps,
    n = DAYS * town.per;
  while (show && show.bar < n && t >= show.at + (show.bar * song.BAR) / town.per) {
    const tap = taps[show.bar++];
    if (!tap) continue;
    if (show.build) {
      town.place(...tap);
      world.show(town);
      world.puff(tap[0], 20);
      tell();
    } else if (!still) world.hop(tap[0]);
  }
  if (show.bar >= n && t > show.at + DAYS * song.BAR + 0.4) {
    const f = show.then;
    show = null;
    song.swell(LOUD, 0.45);
    f?.();
  } // then round again, more quietly
}

// ---------- on the table ----------
let sent: Town | null = null; // the whole town that came by post, whatever stage of rebuilding this one is at
const whose = () => (gift ? sent! : town);
const revive = (g: Omit<Gift, 'card'>) => new Town(g.seed, g.taps, g.edition, g.called, g.own);
// Photograph the finished town: the front of the card, and a stamp of every wonder. Always at night,
// with the snow settled, whatever the weather is doing in there right now.
function atNight<T>(take: () => T): T {
  const { dusk, light, wind, sparks, settled, aurora, hue } = world;
  Object.assign(world, { dusk: 1, wind: 0, sparks: sparks.filter((s) => !s.a && !s.star), settled: 1 });
  world.update(0.0001, 1);
  Object.assign(world, { aurora: world.wantAurora, hue: 0 });
  const got = take();
  Object.assign(world, { dusk, light, wind, sparks, settled, aurora, hue });
  return got;
}
let film: string[] = [],
  after: (() => void) | null = null; // one picture at a time, between two frames: a whole town of them at once is more than a phone can take
const develop = (all?: boolean) => {
  if (!film.length) return;
  atNight(() => {
    do {
      const id = film.shift()!,
        pic = portrait(id, 260, 320);
      stamps.push({ id, pic });
      pics[id] = stampImage(pic, 300);
    } while (all && film.length);
  });
  if (!film.length) {
    const then = after as (() => void) | null;
    after = null;
    then?.();
    if (held === 'card') backside();
  }
};
const print = (then?: () => void) => {
  fronts = {};
  pics = {};
  stamps = [];
  after = then!;
  const order = [
    'hotel',
    'carousel',
    'balloon',
    'cablecar',
    'xmastree',
    'market',
    'lighthouse',
    'ponte',
    'ship',
    'castle',
    'chapel',
    'railway',
  ];
  film = [...town.found.keys()]
    .filter((id) => town.look.wonders.has(id))
    .sort(
      (a, b) =>
        ((order.indexOf(b) >= 0) as unknown as number) - ((order.indexOf(a) >= 0) as unknown as number) ||
        order.indexOf(a) - order.indexOf(b),
    );
  atNight(() => world.table.picture(front(message.pic)));
  world.table.cover(`${town.found.size}`);
  develop();
};
function front(n: number) {
  if (!fronts[n]) {
    fronts[n] = document.createElement('canvas');
    drawFront(fronts[n], whose(), shot, n);
  }
  return fronts[n];
}
// Pick something up off the table: it flies from where it lies to the middle of the screen, and back.
function pick(what: Held) {
  if (held) return;
  const q = world.table.corners(what)?.map((p) => seen(eye(), p));
  if (what === 'card' && !fronts[message.pic]) return;
  held = document.body.dataset.held = what;
  const dlg = $(what),
    box = what === 'card' ? $('flip') : $('book');
  play('page', 0.9);
  world.point(-1);
  coach.stop(false);
  if (what === 'card') {
    openCard();
    if (!gift) {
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
  lifted = performance.now();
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
    setTimeout(() => held === what && $('book').classList.remove('shut'), still ? 0 : 420);
    setTimeout(() => $('book').classList.remove('fresh'), 4200);
  }
  if (world.table.props[what]) world.table.props[what].held = true;
}
// On a phone the tap that picks something up arrives a second time, as a click on whatever has just opened under the finger.
let lifted = -1,
  pressed = 0,
  leaning = false,
  pressedOn: EventTarget | null = null;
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
function down() {
  const what = held;
  if (!what || $(what).classList.contains('down')) return;
  coach.stop(false);
  const dlg = $(what);
  if (what === 'card') {
    loupe.reset(true);
    (document.activeElement as HTMLElement | null)?.blur();
    if (!gift) world.table.picture(front(message.pic));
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
      held = null;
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
function openCard() {
  // yours lands ready to be written on; one that came by post can only be read
  const came = !!gift;
  deal();
  $('card').classList.toggle('received', came);
  view.want = 1;
  for (const k of ['to', 'from', 'msg', 'way'] as const) {
    $(k).value = message[k] ?? DEFAULT_WAY;
    $(k).disabled = came;
  }
  backside();
  if (!came) {
    ink();
    post(posted);
  }
  if (came)
    brush(message)?.then((more) => more && gift && held === 'card' && drawBack($('back'), whose(), message, stamps)); // still on its way when the card was picked up
  turn('front');
  setTimeout(() => held === 'card' && face === 'front' && !turned && turn('back'), came ? 1900 : 900);
  turned = false;
}
function backside() {
  // everything on it that is printed, which goes with the language, and not what is written
  const came = !!gift;
  $('way').placeholder = ways(town)[0];
  $('msg').placeholder = OPENING[lang];
  drawBack($('back'), whose(), message, stamps, !came);
  if (!came) postage();
  if (came)
    put(
      $('back'),
      'To {to}, {way}. {msg} {from}',
      {
        to: message.to || say('you'),
        way: (message.way || DEFAULT_WAY).replace('\n', ', '),
        msg: message.msg || DEFAULT_MSG,
        from: message.from,
      },
      'aria-label',
    );
  else put($('back'), 'The back of the card', null, 'aria-label');
}
const binder = new Binder($('binder'));
binder.onturn = () => play('page', 0.9);
binder.onpick = (up: unknown) => play(up ? 'page' : 'click', 0.5);
const when = (at: number) =>
  new Intl.DateTimeFormat(navigator.languages?.find((l) => l.toLowerCase().startsWith(lang)) ?? LANGS[lang], {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(at);
function provenance(id: string) {
  // what is written under a stamp, and what there is to read once it is in your hand
  const d = dates[id];
  if (!d?.at) return { when: '', notes: [t('Collected before the binder kept dates')] };
  return {
    when: when(d.at),
    notes: [
      t('Collected {when}', { when: when(d.at) }),
      d.post
        ? d.by
          ? t('Sent by {from}, from {town}', { from: d.by, town: d.town! })
          : t('Came by post from {town}', { town: d.town! })
        : t('Built in {town}', { town: d.town! }),
    ],
  };
}
function openBinder() {
  // yours has a riddle for every empty space; one that came by post holds what was sent
  develop(true);
  recall();
  if (!gift) {
    const more = [...town.look.wonders.keys()].filter((id) => !pics[id]);
    if (more.length)
      atNight(() =>
        more.forEach((id) => {
          pics[id] = stampImage(portrait(id, 260, 320), 300);
        }),
      );
  }
  const list = WONDERS.map((w) => ({
    ...w,
    ...provenance(w.id),
    name: t(w.name),
    hint: t(w.hint),
    pic: ((gift || town.look.wonders.has(w.id)) && pics[w.id]) || (gift ? null : album[w.id]) || null,
    old: !whose().found.has(w.id),
  })).filter((w) => !gift || w.pic);
  if (!gift) gfx.draw(world.scene({ yaw: eye().yaw }), eye());
  const f = world.table.front,
    c = $('cover');
  c.width = f.width;
  c.height = f.height;
  c.getContext('2d')!.drawImage(f, 0, 0);
  binder.open(list, gift ? t('Stamps from {town}', { town: sent!.name }) : t('Stamps of {town}', { town: town.name }));
}
// The plate is for writing your own name on, and there is a die beside what you write.
const fixed = () => gift || !['play', 'finale'].includes(state);
function naming() {
  if (fixed()) {
    play('clank', 0.6);
    return;
  }
  if (held || $('naming').open) return;
  const { own, called } = town,
    e = $('called');
  world.point(-1);
  const show = () => {
      world.name(town.name);
      lettering(false);
    },
    born = () => new Town(town.seed, [], town.edition, town.called).name;
  let keep = true;
  play('clank', 0.6);
  e.value = town.name;
  e.placeholder = born();
  $('naming').showModal();
  lifted = performance.now();
  e.select();
  e.oninput = () => {
    const name = tidyName(e.value);
    town.own = name === born() ? '' : name;
    show();
  };
  $('roll').onclick = () => {
    town.rename();
    e.value = e.placeholder = town.name;
    play('chime', 0.4);
    show();
  };
  $('naming').oncancel = () => {
    keep = false;
  };
  $('naming').onclose = () => {
    if (!keep) Object.assign(town, { own, called });
    if (town.own !== own || town.called !== called) renamed();
    else show();
  };
}
function lettering(all = true) {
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
  world.name(town.name);
  lettering();
  play('clank', 0.8);
  play('chime', 0.4);
  tell();
  if (posted) post('');
  if (state === 'finale') {
    put($('bye'), 'Merry Christmas from {town}', { town: town.name }, 'serif');
    fronts = {};
    print();
  }
  keep();
}
function volume(v = (world.table.level + 2) % 3) {
  world.table.level = v;
  play('click', 0.9);
  song.setVolume(v);
  store.set('volume', v);
  put($('sound'), 'Sound: {v}', { v: say(['off', 'low', 'high'][v]) });
  song.events.wake?.();
} // high, low, off, and round again
const use = {
  plate: naming,
  switch: () => {
    aloud();
    volume();
  },
  card: () => pick('card'),
  binder: () => pick('binder'),
};

// ---------- in other words ----------
// Everything printed changes with the language. What is written on the card does not, whether by hand or by the dice.
let dated = false; // the pictures on the card are in another language than they should be
function tongue(l: Lang) {
  if (l !== lang) {
    speak(l);
    store.set('lang', l);
    history.replaceState(null, '', `?lang=${CODES[l]}${location.hash}`);
    play('click', 0.6);
  }
  for (const b of $('lang').children as unknown as Iterable<HTMLElement>) {
    const on = b.dataset.lang === l;
    b.setAttribute('aria-checked', on as unknown as string);
    b.tabIndex = on ? 0 : -1;
  }
  signs();
  fetchFont().then(() => l === lang && signs());
}
function signs() {
  // the words that are drawn: once at once, and once more when the letters for them have come
  logo();
  world.table.line = null;
  count();
  dated = true;
  reprint();
  if (held === 'binder') openBinder();
  if (held === 'card') {
    backside();
    if (!gift) ink();
    turn(face);
  }
}
function reprint() {
  if (!dated || !['title', 'finale'].includes(state)) return;
  dated = false;
  if (!Object.keys(fronts).length) return;
  fronts = {};
  world.table.picture(front(message.pic));
  gfx.draw(world.scene({ yaw: eye().yaw }), eye());
} // not while the town is only half there
$('lang').onclick = (e) => {
  const b = (e.target as Element).closest('button');
  if (b) tongue(b.dataset.lang as Lang);
};
$('lang').onkeydown = (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  e.stopPropagation();
  const all = Object.keys(LANGS) as Lang[];
  tongue(all[(all.indexOf(lang) + d + all.length) % all.length]);
  $('lang').querySelector<HTMLElement>('[aria-checked="true"]')!.focus();
};

// ---------- the postcard ----------
let posted = '',
  turned = false;
const WRITE = 'Your postcard is on the table. Tap it to write it and share it.';
function ink() {
  // what is written, and how small it has to be to fit
  message = {
    ...message,
    to: $('to').value.trim(),
    from: $('from').value.trim(),
    msg: $('msg').value.trim(),
    way: $('way').value.trim() || ways(town)[0],
  };
  const size: Record<string, unknown> = hand({ ...message, msg: message.msg || OPENING[lang] });
  for (const k of ['to', 'from', 'msg', 'way'])
    $('write').style.setProperty(`--${k}`, ((size[k] as number) / 18) as unknown as string);
  brush(message)?.then((more) => more && held === 'card' && !gift && ink());
}
function turn(next: string) {
  const over = next !== face;
  if (over) {
    play('page', 0.6);
    loupe.reset();
  }
  const was = document.activeElement?.closest?.('.side');
  face = next;
  const f = front(message.pic);
  f.src ??= f.toDataURL('image/jpeg', 0.92);
  $('front').src = f.src;
  put($('front'), 'Greetings from {town}', { town: whose().name }, 'alt');
  gfx.draw(world.scene({ yaw: eye().yaw }), eye()); // the pictures were taken on the visible canvas, so put the view back
  const back = next === 'back';
  $('leaf').classList.toggle('over', back);
  $('picture').inert = back;
  $('write').inert = !back;
  if (was && over && held === 'card') $(back ? 'write' : 'picture').focus({ preventScroll: true }); // Tab goes on from the top of this side
}
function postage() {
  // the stamp and its postmark lie on the card, so that one can be tapped and the other can land
  const s = $('postage').firstChild as HTMLCanvasElement,
    m = $('mark');
  s.width = 300;
  s.height = 372;
  if (stamps[0]) drawStamp(s.getContext('2d')!, stamps[0].pic, 16, 16, 268, 340, t('NOËL 24'));
  m.width = 560;
  m.height = 260;
  postmark(m.getContext('2d')!, 420, 130, 104, town.name);
}
// Before it is posted the corner is empty. A tap sticks the stamp on, the postmark comes down on it, and only then is there a link to send.
let posting = 0;
const beat = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms));
function post(note: string) {
  posted = note;
  posting++;
  for (const k of ['stuck', 'posted']) $('write').classList.toggle(k, !!note);
  $('write').classList.remove('landing');
  put($('pencil'), note);
  if (!gift) put($('cue'), note ? 'Your postcard is stamped and ready to go.' : WRITE);
  put($('postage'), note ? 'Share the link again' : 'Stamp it and post it: makes a link to send', null, 'aria-label');
}
// The link: into the phone's own share sheet, or onto the clipboard. Browsers only allow either in the same moment as a tap.
function link(): () => Promise<How> {
  const url =
      `${location.origin}${location.pathname}?lang=${CODES[lang]}` +
      encode(town, {
        ...message,
        way: message.way || ways(town)[0],
        msg: message.msg || (lang === 'en' ? '' : OPENING[lang]),
      }),
    bar = (): How => {
      history.replaceState(null, '', url);
      return 'bar';
    };
  if (navigator.share && matchMedia('(pointer: coarse)').matches)
    return () =>
      navigator
        .share({
          title: t('A town for you'),
          text: t(message.from ? '{from} built you a town: {town}' : 'Somebody built you a town: {town}', {
            from: message.from,
            town: town.name,
          }),
          url,
        })
        .then(
          (): How => 'shared',
          (e): How => (e.name === 'AbortError' ? 'kept' : e.name === 'NotAllowedError' && !posted ? 'kept' : bar()),
        );
  const copied = Promise.resolve(navigator.clipboard?.writeText(url)).then(
    () => !!navigator.clipboard,
    () => false,
  );
  return () => copied.then((ok) => (ok ? 'copied' : bar()));
}
const NOTES = {
  shared: 'Posted! Tap the stamp to share it again.',
  kept: 'Stamped! Tap the stamp again to share it.',
  copied: 'Posted! The link is copied.',
  bar: 'Posted! Copy the link from the address bar.',
};
function snack(how: string) {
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
  put(e, word, { to: message.to || say('your loved ones'), town: town.name }, 'serif');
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
declare namespace snack {
  export let due: number;
}
function offerShare() {
  // the first time, the card comes up with its lessons, so that there is a chance to sign it; after that it simply goes
  if (taught.write || message.from) share();
  else pick('card');
}
async function share() {
  // from the last screen: the card as it is now, and stamped if it was not
  const ours = town,
    hand = (deal(), link());
  if (!posted) play('thup', 1);
  const how = await hand();
  if (town !== ours) return;
  post(NOTES[how]);
  snack(how);
}
async function send() {
  const w = $('write').classList,
    ours = town;
  if (w.contains('landing')) return;
  if (coach.on && $('to').value.trim() && $('from').value.trim()) finished('postcard'); // the stamp is its last lesson, and may be there before the others are ticked off
  coach.stop(true);
  ink();
  const hand = link();
  if (!posted) {
    const mine = ++posting;
    w.add('stuck', 'landing');
    play('page', 0.7);
    await beat(430);
    if (mine !== posting) return;
    play('clank', 0.35);
    await beat(170);
    if (mine !== posting) return;
    w.add('posted');
    await beat(200);
    play('thup', 1);
    if (!still) navigator.vibrate?.(30);
    await beat(300);
    if (mine !== posting) return;
  }
  const how = await hand();
  if (town !== ours) return;
  post(NOTES[how]);
  snack(how);
}
let deck: Deck = [],
  dealt: Dealt | null = null; // what the dice wrote last, and for a town of which name
function another(own: string): string {
  // something else to say, and nothing twice until all of it has been said
  const all = ideas(town),
    set = `${town.name} ${lang}`;
  if (!deck.length || deck.set !== set) {
    deck = [
      ...deck.filter((x) => deck.of === town && !deck.thrown!.includes(x)),
      ...ideas(town).sort(() => Math.random() - 0.5),
    ];
    Object.assign(deck, { set, of: town, thrown: all });
  }
  if (own && !canned(town, own) && !deck.includes(own)) deck.splice(-2, 0, own); // what you wrote yourself comes round again
  const next = deck.pop()!;
  return next === own ? (deck.pop() ?? all.find((x) => x !== own)!) : next;
}
function deal() {
  // nobody has to start from an empty card: the dice go first
  if (dealt || gift) return;
  const all = ways(town);
  dealt = { name: town.name, msg: another(''), way: all[Math.floor(Math.random() * all.length)] };
  message.msg ||= dealt.msg;
  message.way ||= dealt.way;
}
function redeal() {
  // the town has another name now, and so it has in what the dice wrote
  if (!dealt) return;
  for (const k of ['msg', 'way'] as const)
    if (message[k] === dealt[k]) message[k] = dealt[k] = dealt[k].replaceAll(dealt.name, town.name);
  dealt.name = town.name;
}
function readdress() {
  deal();
  play('page', 0.5);
  const all = ways(town),
    next = all[(all.indexOf($('way').value.trim()) + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length];
  $('way').value = dealt!.way = next;
  ink();
  post('');
} // the small seal: another way to get there
function reshuffle() {
  // the seal: another picture on the front, other words on the back
  play('page', 0.6);
  if (face === 'front') {
    const n = pictures(town);
    let k = message.pic;
    while (k === message.pic) k = Math.floor(Math.random() * n);
    message.pic = k;
    turned = true;
    post('');
    turn('front');
    return;
  }
  deal();
  $('msg').value = dealt!.msg = another($('msg').value.trim());
  ink();
  post('');
}
// ---------- hands ----------
// One finger or the left button turns the globe; two fingers or the middle button move along the ground.
const fingers = new Map<number, Point>();
let moved = 0,
  pair: number[] | null = null,
  along = false;
const both = () => {
  const [a, b] = [...fingers.values()];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1];
};
declare namespace together {
  export let due: number;
}
function together() {
  // both fingers at once, once a frame: taken one by one, each would look like a small pinch
  if (fingers.size < 2 || !pair) return;
  const [x, y, d] = pair,
    now = (pair = both());
  if (Math.abs(now[2] / d - 1) > 0.001) {
    zoom(now[2] / d, now[0], now[1]);
    view.zoom = view.want;
  }
  slide(now[0] - x, now[1] - y);
  coach.did('move', Math.hypot(now[0] - x, now[1] - y));
}
const at = (e: { clientX: number; clientY: number }): Point => [
  (e.clientX / innerWidth) * 2 - 1,
  1 - (e.clientY / innerHeight) * 2,
];
const plotAt = (e: PointerEvent) => {
  const cam = eye();
  return world.pick(cam.pos, rayOf(cam, ...at(e)));
};
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 1) e.preventDefault();
}); // no scrolling compass under the middle button
canvas.addEventListener('pointerdown', (e) => {
  if (e.button > 1 || state === 'moment') return;
  canvas.setPointerCapture(e.pointerId);
  if (!fingers.size) along = e.button === 1 || e.shiftKey;
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 1) {
    moved = 0;
    view.free = true;
  } else {
    moved = 99;
    along = true;
    pair = both();
  }
});
let under: string | null = null; // the card and the binder hop when the mouse comes to them: once, even if they hop out from under it
function greet(on: string | null) {
  if (on !== under) {
    under = on;
    const p = world.table.props[on as Prop];
    if (p && !still && !held && world.time - p.nudge > 0.9) p.nudge = world.time;
  }
}
canvas.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId);
  if (!was) {
    if (e.pointerType === 'mouse') {
      const on = touched(e.clientX, e.clientY);
      canvas.classList.toggle('over', !!on);
      greet(on);
      if (state === 'play') aim(on ? -1 : plotAt(e));
    }
    return;
  }
  const dx = e.clientX - was[0],
    dy = e.clientY - was[1];
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size > 1) {
    if (!together.due)
      together.due = requestAnimationFrame(() => {
        together.due = 0;
        together();
      });
    return;
  }
  if (along) {
    canvas.classList.add('turning');
    world.point(-1);
    if (e.pointerType === 'mouse') {
      slide(dx, dy);
      coach.did('move', Math.hypot(dx, dy));
    }
    return;
  } // the finger left over from two does nothing
  moved += Math.abs(dx) + Math.abs(dy);
  if (moved < 9) return;
  canvas.classList.add('turning');
  world.point(-1);
  if (!view.free) return;
  const rough = rattle(dx, dy),
    turnBy = -(dx / Math.min(innerWidth, 900)) * (view.zoom > 2 ? 2.4 : 4.2) * (rough ? 0.25 : 1);
  view.yaw += turnBy;
  coach.did('turn', Math.abs(turnBy));
  view.pitch = Math.min(PITCH[1], Math.max(PITCH[0], view.pitch + (dy / innerHeight) * (rough ? 0.2 : 1.6)));
  if (rough) view.joltV += dx * 0.25;
  view.spin += (turnBy * 60 - view.spin) * 0.4;
});
// Grab it and drag hard, back and forth, three times: that is a shake.
const swing = { way: 0, run: 0, t0: 0, turns: [] as number[] };
const facing = () => [Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2 + 0.12, wide() ? 0.4 : 0.56]; // as a new globe is first seen, by the shortest way round
function rattle(dx: number, dy: number) {
  const d = Math.abs(dx) > Math.abs(dy) ? dx : dy,
    now = performance.now(),
    way = Math.sign(d);
  if (!way) return swing.turns.length > 1;
  if (way !== swing.way) {
    if (swing.run > Math.min(80, innerWidth * 0.14) && now - swing.t0 < 420) {
      swing.turns.push(now);
      if (swing.turns.length > 1) world.stir(0.12 * swing.turns.length);
    }
    swing.way = way;
    swing.run = 0;
    swing.t0 = now;
  }
  swing.run += Math.abs(d);
  swing.turns = swing.turns.filter((t) => now - t < 2200);
  if (swing.turns.length >= 5) {
    swing.turns = [];
    moved = 99;
    view.free = false;
    shaken(1.3);
  }
  return swing.turns.length > 1;
}
function shaken(power: number) {
  if (state === 'title' && !gift && !lost) begin();
  else if (state !== 'shaken') {
    shake(power);
    serenade();
  }
}
const lift = (e: PointerEvent) => {
  const tap = fingers.size === 1 && !along && moved < 9 && e.type === 'pointerup';
  fingers.delete(e.pointerId);
  pair = fingers.size > 1 ? both() : null;
  canvas.classList.remove('turning');
  if (e.type === 'pointerup') song.wake();
  if (tap) press(e);
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('pointerleave', () => {
  under = null;
  world.point(-1);
});
// A tap: something on the table, or something to build, or somebody to say hello to.
function press(e: PointerEvent) {
  const thing = touched(e.clientX, e.clientY);
  if (thing) {
    use[thing]();
    return;
  }
  if (state === 'shaken') return;
  const cell = plotAt(e);
  if (
    state === 'play' &&
    mat >= 0 &&
    cell >= 0 &&
    (town.after(cell, mat) || town.why(cell, mat) || !town.cells[cell])
  ) {
    build(cell, mat, [e.clientX, e.clientY]);
    return;
  }
  const cam = eye(),
    who = world.meet(cam.pos, rayOf(cam, ...at(e)));
  if (who) {
    world.life.touch(who);
    return;
  }
  if (cell < 0) return;
  if (state === 'play' && mat >= 0) build(cell, mat, [e.clientX, e.clientY]);
  else world.poke(cell);
}
const zoom = (k: number, px = innerWidth / 2, py = innerHeight / 2) => {
  if (state === 'moment') return;
  const was = view.want;
  view.want = Math.min(nearest(), Math.max(1, was * k));
  if (view.want <= was) return;
  const cam = eye(),
    d = rayOf(cam, (px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2);
  if (d[1] >= -0.02) return;
  const t = (0.5 - cam.pos[1]) / d[1],
    p = [cam.pos[0] + d[0] * t, cam.pos[2] + d[2] * t],
    f = Math.min(1, (1 - was / view.want) * 1.5);
  aimAt(view.at.map((v, i) => v + (p[i] - v) * f));
};
const aimAt = (p: number[]) => {
  const l = Math.hypot(...p),
    k = l > 8.2 ? 8.2 / l : 1;
  view.at = p.map((v) => v * k);
};
function slide(dx: number, dy: number) {
  const z = Math.min(1, (view.zoom - 1) / 1.6);
  if (z < 0.03) return;
  const u = (2 * FOV * far()) / view.zoom / innerHeight / Math.max(0.3, z),
    c = Math.cos(view.yaw),
    s = Math.sin(view.yaw),
    v = dy / Math.max(0.4, Math.sin(Math.max(0.32, view.pitch)));
  aimAt([view.at[0] - (dx * c + v * s) * u, view.at[1] - (-dx * s + v * c) * u]);
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
  },
  { passive: false },
);
const reach = (cell: number) => {
  aim(cell);
  const g = town.grid[cell].c,
    p = shown(eye(), [g[0] * world.k, 0, g[1] * world.k]);
  if (
    view.want > 1.05 &&
    (!p || Math.abs(p[0] / innerWidth - 0.5) > 0.3 || p[1] < innerHeight * 0.22 || p[1] > innerHeight * 0.72)
  )
    view.seek = g.map((v) => v * world.k);
};
function aim(cell: number) {
  cursor = cell;
  world.point(cell, cell >= 0 && (mat < 0 || !!town.after(cell, mat)));
}
// ---------- first lessons ----------
// Three tutorials: the camera, building, and the postcard. A new game starts with the first two, and a globe that comes by post with the first,
// for whoever has not finished them yet (learned.ts). "Skip" is for those who know: every tutorial it ends counts as finished. Being busy with something else ends them for this town only.
interface Taught {
  look?: boolean;
  build?: boolean;
  pick?: boolean;
  write?: boolean; // the card has been up for as long as its lessons take to begin
  card?: boolean;
}
let taught: Taught = {}; // in this town
const learn = (what: Taught) => Object.assign(taught, what),
  touch = matchMedia('(pointer: coarse)').matches;
function lessons() {
  const known = { look: taught.look || knows('camera'), build: taught.build || knows('build') },
    ball = (): Point => [
      innerWidth / 2,
      Math.max(
        innerHeight * (wide() ? 0.4 : 0.43),
        document.body.classList.contains('leaning') ? $('tag').getBoundingClientRect().bottom + 150 : 0,
      ),
    ];
  if (coach.on || held) return;
  const look: Step[] = [
    {
      say: touch ? 'Drag with one finger to turn the globe.' : 'Drag to turn the globe.',
      move: touch ? 'swipe' : 'drag',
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
      world.pick(cam!.pos, rayOf(cam!, ...at({ clientX: p[0], clientY: p[1] }))) === c
      ? p
      : null;
  }; // nothing in front of it, and on the screen
  let snow = -1;
  const free = () => {
    if (snow < 0 || town.cells[snow] || !open(snow)) {
      snow = -1;
      const mid = [innerWidth / 2, innerHeight * 0.5];
      let best = 1e9;
      town.grid.forEach((g, c) => {
        const p = town.land.kind[c] === 'flat' && !town.cells[c] && open(c),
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
      { ...pick, done: () => mat >= 0 },
      {
        name: 'place',
        skip: true,
        say: () => (mat < 0 ? pick.say : 'Now tap the snow. Anywhere you like!'),
        move: 'tap',
        at: () => (mat < 0 ? tray() : free()),
        note: () => (mat < 0 ? beside() : null),
        done: () => town.taps.length > 0,
        passed: () => finished('build'),
      },
      {
        say: () => {
          told = 'coach';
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
  const game = state === 'play' && !town.taps.length,
    steps = [
      ...((game || (gift && state === 'title')) && !known.look ? look : []),
      ...(game && !known.build ? make : []),
    ];
  if (!steps.length) {
    if (game && mat < 0) choose(0); // as the lessons leave it
    return;
  }
  if (game && steps.includes(make[0]) && mat >= 0) choose(-1); // with nothing in the hand yet
  steps.push({
    say: game ? 'The rest is yours to find out. Have fun!' : 'Tap anybody, or anything, and it answers!',
    at: ball,
    last: 5000,
  });
  coach.start(
    steps,
    (learned) => {
      setTimeout(unpack, 400);
      if (learned) learn({ build: known.build || game, look: true });
      if (mat < 0 && !town.taps.length) choose(0);
      if (state === 'play') hint(tip());
    },
    {
      skipped: () => {
        if (steps.includes(look[0])) finished('camera');
        if (steps.includes(make[0])) finished('build');
      },
    },
  );
}
// The town is finished: an arrow to the postcard on the table, and then to each line there is to fill in.
function offerCard() {
  if (coach.on || held || state !== 'finale' || gift || taught.pick || taught.card || knows('postcard')) return;
  coach.start(
    [
      {
        say: 'Tap your postcard to write it!',
        move: 'tap',
        at: () => {
          const q = world.table.corners('card')?.map((p) => seen(cam!, p));
          return q && !q.includes(null) ? ([0, 1].map((k) => q.reduce((t, p) => t + p![k], 0) / 4) as Point) : null;
        },
        done: () => false,
      },
    ],
    undefined,
    { skipped: () => finished('postcard') },
  );
}
let composing = false;
for (const how of ['start', 'end'])
  $('write').addEventListener(`composition${how}`, () => {
    composing = how === 'start';
  }); // choosing a character is not a pause
function cardLessons() {
  if (held !== 'card' || gift) return;
  learn({ write: true }); // even when there is nothing left to teach, as after a reload
  if (coach.on || posted || taught.card || knows('postcard')) return;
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
      back = () => face === 'back';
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
      busy = () => face === 'back' && near() === 'msg',
      die = (): Point => {
        const r = $('write').querySelector('.seal:not(.small)')!.getBoundingClientRect();
        return [r.left + r.width * 0.85, r.top + r.height * 0.15];
      };
    let been = false,
      last = was,
      at = 0;
    return {
      say: () =>
        face !== 'back' ? BACK : busy() ? 'Roll the dice, or write your own!' : 'Tap the message to change it!',
      move: 'tap',
      at: () => (face !== 'back' ? fold() : busy() ? die() : into('msg', [0.2, 0.66])),
      note: () => (face !== 'back' ? scrap() : busy() ? on(68, 25) : on(35, 43.5)),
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
    say: () => (face === 'back' ? 'Stamp it here and share it!' : BACK),
    move: 'tap',
    at: () => (face === 'back' ? into('postage', [0.08, 0.6]) : fold()),
    note: () => (face === 'back' ? on(67, 29) : scrap()),
    done: () => !!posted || $('write').classList.contains('landing'),
  });
  coach.start(steps, (learned) => learned && learn({ card: true }), {
    on: $('card'),
    name: 'card',
    skipped: () => finished('postcard'),
  });
}
function choose(m: number) {
  if (m === mat && state === 'play') {
    m = -1;
    hint('Nothing in your hand. Touch anything.');
  }
  mat = m;
  document.querySelectorAll<HTMLElement>('#tray [data-m]').forEach((b) => {
    const on = +b.dataset.m! === m;
    b.setAttribute('aria-checked', on as unknown as string);
    b.tabIndex = on || (m < 0 && b.dataset.m === '0') ? 0 : -1;
  });
  if (world.hover >= 0) aim(world.hover);
}
for (const how of ['keydown', 'pointerdown'])
  addEventListener(how, () => document.body.classList.toggle('keys', how === 'keydown'), true);
// A and D turn the globe, W and S tip it, Q and E step out and in, and with Shift, as with the mouse, W A S D go along the ground: for as long
// as they are held. By where they are on the keyboard, whatever is printed on them. F is the full view again.
const PITCH = [0.08, 0.95],
  LEAN: Record<string, number[]> = {
    KeyW: [0, 1, 0],
    KeyS: [0, -1, 0],
    KeyA: [-1, 0, 0],
    KeyD: [1, 0, 0],
    KeyE: [0, 0, 1],
    KeyQ: [0, 0, -1],
  },
  pushed = new Set<string>();
let sideways = false;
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
// R: anything, anywhere it will go. Held down, the whole town goes up in a few seconds.
let hurry = 0;
function anything() {
  if (!town.taps.length) coach.stop(true);
  const open = [0, 1, 2, 3, 4]
    .map((m): [number, number[]] => [m, town.grid.map((_, c) => c).filter((c) => town.after(c, m))])
    .filter(([, cells]) => cells.length);
  if (!open.length) return;
  const any = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)],
    [m, cells] = any(open);
  build(any(cells), m);
  coach.stop(true); // after it, or its hint would take the place of what the coach leaves behind
}
function lean(dt: number) {
  if (hurry) {
    if (state !== 'play' || held) hurry = 0;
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
      !['play', 'finale', 'title'].includes(state) ||
      Math.abs(yaw - view.yaw) + Math.abs(pitch - view.pitch) < 0.03
    )
      view.home = null;
  }
  if (!pushed.size) return;
  if (held || ['shaken', 'moment'].includes(state)) {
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
addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229 || $('naming').open || $('restart').open) return; // these keys are choosing a Chinese character
  if (e.key === 'Escape' && held) {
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
    if (held === 'binder') down();
    else if (!held && (state === 'play' || state === 'finale' || (gift && state === 'title'))) pick('binder');
    return;
  }
  if (e.key.toLowerCase() === 'p' && !combo && !e.repeat) {
    if (held === 'card') down();
    else if (!held && (state === 'finale' || (gift && state === 'title'))) pick('card');
    return;
  }
  if (held === 'card' && [' ', 'Enter'].includes(e.key) && !e.repeat && !(e.target as Element).closest('button')) {
    e.preventDefault();
    turned = true;
    turn(face === 'back' ? 'front' : 'back');
    return;
  }
  if (held === 'binder' && !e.defaultPrevented) binder.key(e);
  if (held) return;
  if (!combo && LEAN[e.code]) {
    pushed.add(e.code);
    return;
  }
  if (e.code === 'KeyF' && !combo && ['play', 'finale', 'title'].includes(state)) {
    view.want = 1;
    view.spin = 0;
    view.seek = null;
    view.home = facing();
    return;
  }
  if (state !== 'play' || (combo && e.key !== 'z')) return;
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
    choose((mat + (dir[0] + dir[1] + 5)) % 5);
    document.querySelector<HTMLElement>(`[data-m="${mat}"]`)!.focus();
    e.preventDefault();
    return;
  }
  if (dir) {
    e.preventDefault();
    if (cursor < 0) {
      aim(town.grid.reduce((b, g, i) => (Math.hypot(...g.c) < Math.hypot(...town.grid[b].c) ? i : b), 0));
      reach(cursor);
      return;
    }
    const c = Math.cos(view.yaw),
      s = Math.sin(view.yaw),
      wx = dir[0] * c + dir[1] * s,
      wz = -dir[0] * s + dir[1] * c,
      from = town.grid[cursor].c;
    let best = [-1, 1e9];
    town.grid.forEach((g, i) => {
      const dx = g.c[0] - from[0],
        dz = g.c[1] - from[1],
        f = dx * wx + dz * wz,
        o = Math.abs(dx * wz - dz * wx);
      if (i !== cursor && f > 0.4 && o < f * 1.3 && f + o * 1.6 < best[1]) best = [i, f + o * 1.6];
    });
    if (best[0] >= 0) reach(best[0]);
  } else if ((e.key === 'Enter' || e.key === ' ') && !document.activeElement?.closest('button')) {
    e.preventDefault();
    if (mat < 0) world.poke(Math.max(0, cursor));
    else build(cursor);
    aim(cursor);
  }
});
addEventListener('click', (e) => {
  const b = (e.target as Element).closest?.('button');
  if (b && e.detail && !b.closest('dialog')) b.blur();
}); // or the space bar would press it again
document
  .querySelectorAll<HTMLElement>('#tray [data-m]')
  .forEach((b) => b.addEventListener('click', () => choose(+b.dataset.m!)));
$('undo').onclick = () => {
  if (state !== 'play' || !town.taps.length || town.done) return;
  town.undo();
  world.show(town);
  tell();
  keep();
  sink();
  hint(town.taps.length ? '' : HINTS[0]);
};
function begin() {
  // building goes on where you left off, if there is anywhere
  song.wake();
  const own = comeback();
  if (own) resume(own);
  else start();
}
function restart() {
  // asked once, and only when there is something to lose
  if (held || $('restart').open || !['play', 'finale'].includes(state)) return;
  if (!keeping()) {
    start();
    return;
  }
  coach.stop(false);
  world.point(-1);
  play('click', 0.6);
  $('restart').showModal();
  lifted = performance.now();
}
$('begin').onclick = begin;
$('shake').onclick = () => {
  song.wake();
  shaken(1.1);
};
$('stamps').onclick = () => pick('binder');
$('rename').onclick = naming;
$('tocard').onclick = () => pick('card');
$('again').onclick = () => (gift ? replay(gift) : offerShare());
$('watch').onclick = () => {
  song.wake();
  replay(gift!);
};
addEventListener('visibilitychange', () => {
  song.sleep(document.hidden);
  if (document.hidden)
    note(); // a phone may never come back to it
  else visit();
});
$('skip').onclick = skip;
$('sound').onclick = () => {
  aloud();
  volume();
};
// Any touch at all may start the sound. An iPhone with its silent switch on still plays nothing, and does not say so,
// so there is a button (and the lever on the stand) for asking out loud: that counts as media, which the switch leaves alone.
const phone = matchMedia('(pointer: coarse)').matches,
  session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
let loud = store.get('loud', false);
function aloud() {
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
$('leaf').onclick = (e) => {
  if ((e.target as Element).closest('.tick')) {
    (document.activeElement as HTMLElement | null)?.blur();
    delete $('card').dataset.near;
  } else if ((e.target as Element).closest('.seal')) {
    if (!still)
      (e.target as Element)
        .closest('.seal')!
        .animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 450, easing: 'ease-out' });
    if ((e.target as Element).closest('.small')) readdress();
    else reshuffle();
  } else if ((e.target as Element).closest('.corner') || (e.target as Element).closest('#picture') || gift) {
    turned = true;
    turn(face === 'back' ? 'front' : 'back');
  }
};
// Two fingers bring the card closer, by making it larger rather than stretching it, so that the writing stays sharp. Not while somebody is writing: it is close already.
const loupe = new Pinch($('card'), {
  thing: () => ($('card').dataset.near || $('card').classList.contains('down') ? null : $('flip')),
  show: (el, z, x, y, b, now) => {
    const s = el.style,
      whole = z === 1;
    if (whole && !now && !still) {
      const was = el.getBoundingClientRect();
      el.animate(
        [
          { translate: `${was.x + was.width / 2 - b.x}px ${was.y + was.height / 2 - b.y}px`, scale: was.width / b.w },
          { translate: '0 0', scale: 1 },
        ],
        { duration: 280, easing: 'ease-out' },
      );
    }
    s.transition = whole ? '' : 'none';
    s.width = whole ? '' : `${b.w * z}px`;
    s.margin = whole ? '' : `${(-b.h * (z - 1)) / 2}px ${(-b.w * (z - 1)) / 2}px`;
    s.translate = whole ? '' : `${x}px ${y}px`;
    $('card').classList.toggle('close', !whole);
  },
});
for (const k of ['gesturestart', 'touchmove'])
  document.addEventListener(
    k,
    (e) => {
      if (held && (k !== 'touchmove' || (e as TouchEvent).touches.length > 1) && e.cancelable) e.preventDefault();
    },
    { passive: false },
  ); // or else Safari zooms the whole page
// The keyboard may push the page up without telling the page so: what is left to see begins `seen` from the top.
const peep = () => {
  const v = globalThis.visualViewport;
  if (v && v.scale < 1.01) $('card').style.setProperty('--seen', `${v.offsetTop}px`);
};
for (const k of ['resize', 'scroll']) globalThis.visualViewport?.addEventListener(k, peep);
$('card').addEventListener('mousedown', (e) => {
  if ((e.target as Element).closest('.tools')) e.preventDefault();
}); // the die and the tick leave the keyboard where it is
$('write').addEventListener('focusin', (e) => {
  if ((e.target as Element).matches('input, textarea')) {
    loupe.reset(true);
    $('card').dataset.near = (e.target as Element).id;
  }
});
$('write').addEventListener('focusout', (e) => {
  if (!(e.relatedTarget as Element | null)?.closest('#write input, #write textarea, .tools'))
    delete $('card').dataset.near;
});
$('write').oninput = () => {
  ink();
  if (posted || $('write').classList.contains('landing')) post('');
};
$('write').onsubmit = (e) => e.preventDefault();
$('postage').onclick = send;
$('fresh').onclick = () => {
  if (performance.now() - skipped <= 900) return;
  if (gift) begin();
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
$('naming').onclick = (e) => {
  if (e.target === $('naming') && pressedOn === e.target) $('naming').close();
};
($('naming').firstElementChild as HTMLFormElement).onsubmit = (e) => {
  e.preventDefault();
  $('naming').close();
};
for (const d of [$('card'), $('binder')]) {
  d.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.down-again') || (e.target === d && pressedOn === d && !leaning)) down();
  });
  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    down();
  });
}
const how = document.querySelector('#how .coarse')!.firstChild!;
let jolts: number[] = [],
  shook = 0,
  feels = false;
addEventListener('devicemotion', (e) => {
  // a real shake is several jolts in a row
  const a = e.acceleration,
    now = performance.now();
  if (!feels && a?.x != null) {
    feels = true;
    put(how, 'Shake your phone, or drag hard back and forth, three times.');
  }
  if (!a || held || Math.hypot(a.x || 0, a.y || 0, a.z || 0) < 14 || now - shook < 900) return;
  if (!jolts.length || now - jolts.at(-1)! > 90) jolts.push(now);
  jolts = jolts.filter((t) => now - t < 1200);
  if (jolts.length >= 3) {
    jolts = [];
    shook = now;
    shaken(1.2);
  }
});
if (
  matchMedia('(pointer: coarse)').matches &&
  (globalThis.DeviceMotionEvent as Asking | undefined)?.requestPermission &&
  !lost
) {
  // iPhones feel no shaking until somebody has tapped and said yes, and nothing on the screen shows whether they have, so the tap shakes the globe itself and asks for the next time
  $('motion').hidden = false;
  if (!gift) {
    $('begin').hidden = true;
    put(how, 'Tap the button, or drag hard back and forth, three times.');
  }
  $('motion').onclick = async () => {
    song.wake();
    $('motion').disabled = true;
    try {
      await Promise.race([(DeviceMotionEvent as Asking).requestPermission!(), new Promise((r) => setTimeout(r, 1500))]);
    } catch {
      /* then by hand only */
    }
    $('motion').disabled = false;
    if (state === 'title') shaken(1.2);
  };
}

// ---------- ears ----------
let cam: Camera | null = null,
  listen = 0;
const near = (x: number, z: number) => {
  const k = world.k,
    d = Math.hypot(x * k - cam!.pos[0], 0.8 - cam!.pos[1], z * k - cam!.pos[2]);
  return Math.min(1, Math.max(0, (36 - d) / 22)) ** 1.4;
};
world.boom = () => play('firework', 0.45);
world.hear = (kind, x, z, loud = 1) => {
  if (!cam) return;
  const k = world.k,
    v = [x * k - cam.pos[0], 0.8 - cam.pos[1], z * k - cam.pos[2]],
    pan = (v.reduce((t, n, i) => t + n * cam!.R[i], 0) / Math.hypot(...v)) * 2.4;
  play(kind, Math.max(near(x, z) * Math.min(1, loud), loud > 1.1 ? 0.3 * loud : 0), pan);
};
// Somebody has something to say. In plain sight means that the first thing a line from the eye comes to is where they are standing.
const chatter = new Chatter(
  $('chatter'),
  (p) =>
    cam &&
    shown(
      cam,
      p.map((v) => v * world.k),
    ),
  (p) => {
    const q = p.map((v, i) => (v + (i === 1 ? 0.25 : 0)) * world.k - cam!.pos[i]),
      l = Math.hypot(...q),
      c = world.pick(
        cam!.pos,
        q.map((v) => v / l),
      );
    return c < 0 || Math.hypot(town.grid[c].c[0] - p[0], town.grid[c].c[1] - p[2]) < 1.4;
  },
  () =>
    Math.max(
      0,
      ...(document.body.classList.contains('leaning')
        ? ['tag']
        : ['play', 'replay', 'finale'].includes(state)
          ? ['place', ...(state === 'finale' ? ['bye'] : state === 'play' && $('hint').textContent ? ['hint'] : [])]
          : []
      ).map((id) => {
        const r = $(id).getBoundingClientRect();
        return r.top < innerHeight / 2 ? r.bottom : 0;
      }),
    ),
);
world.speak = (who, does, asked) => chatter.say(who, does, asked);
function ears(dt: number) {
  // what never stops: water, fire, voices, wind, and the carol singers
  if ((listen -= dt) > 0 || !cam) return;
  listen = 0.25;
  const { grid, cells, land } = town,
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

// ---------- the loop ----------
let last = performance.now(),
  slow = 0,
  frames = 0;
function step(dt: number) {
  conduct();
  lean(dt);
  if (moment) marvel(dt);
  const light = state === 'title' ? 1 : state === 'finale' || state === 'card' ? 1 : (town.day / DAYS) ** 0.9;
  if (state === 'title' && !still && !fingers.size) view.yaw += dt * 0.07;
  if (state === 'finale' && !still && !fingers.size) view.yaw += dt * 0.09;
  if (state === 'replay' && !fingers.size) view.yaw += dt * 0.12;
  if (!fingers.size) {
    view.yaw += view.spin * dt;
    view.spin *= Math.exp(-dt * 3.5);
  }
  view.joltV += (-view.jolt * 420 - view.joltV * 7) * dt;
  view.jolt += view.joltV * dt;
  const to = view.to || view.frame,
    k = 1 - Math.exp(-dt * 2.6);
  view.frame = view.frame.map((v, i) => v + (to[i] - v) * k);
  view.zoom += (view.want - view.zoom) * (1 - Math.exp(-dt * 9));
  if (view.want <= 1.001) view.at = view.at.map((v) => v * Math.exp(-dt * 4));
  world.fade += ((state === 'play' && mat >= 0 ? 1 : 0) - world.fade) * k;
  world.table.update(dt);
  world.update(dt, light);
  cam = eye();
  world.from = cam.pos;
  ears(dt);
}
// Your own town is saved with every build, and what is written on the card a moment after it is written.
// Phones sometimes take the graphics away, or the whole page. That leaves a mark, which leaving the page on purpose does not, and the next time the picture is a little coarser.
let cut = false;
const mark = (on?: boolean) => {
  try {
    if (on === undefined) return !!sessionStorage.getItem('atbc.now');
    if (on) sessionStorage.setItem('atbc.now', '1');
    else sessionStorage.removeItem('atbc.now');
  } catch {
    /* then nobody will know */
  }
  return false;
};
const note = () => {
  if (cut) return;
  const mine = !gift && ['play', 'moment', 'finale', 'card'].includes(state);
  mark(mine);
  if (mine && keeping() && !$('naming').open) keep(); // not a name that may yet be taken back
};
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  note();
  cut = true;
});
canvas.addEventListener('webglcontextrestored', () => location.reload());
addEventListener('pagehide', () => {
  note();
  if (!cut) mark(false);
});
addEventListener('pageshow', (e) => {
  if (e.persisted) note();
});
function frame(now: number) {
  requestAnimationFrame(frame);
  if (cut) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames++;
  if (dt > 0.03) slow++;
  if (frames >= 60) {
    if (slow > 35 && quality > 0.5) {
      quality *= 0.8;
      resize();
    }
    frames = slow = 0;
  } // ease off on slower machines
  if (film.length && frames % 2) develop();
  step(dt);
  coach.update();
  chatter.update(
    dt,
    world.everyone(),
    !!held || coach.on || !town || state === 'shaken' || (state === 'title' && !gift) || !!moment || $('naming').open,
  );
  document.body.classList.toggle('leaning', !!gift && state === 'title' && view.want > 1.04);
  gfx.draw(world.scene({ yaw: cam!.yaw }), cam!);
}
visit();
volume(store.get('volume', store.get('mute', false) ? 0 : 2));
choose(0);
resize();
view.frame = view.to = framing();
logo();
world.table.layout(wide(), room());
const tag = $('tag').children,
  own = comeback();
if (gift) {
  message = gift.card as Message;
  for (const e of [$('lede'), tag[0]])
    put(
      e,
      message.to ? '{from} built this town for {to}.' : '{from} built this town, and sent it to you.',
      { from: message.from || say('Somebody'), to: message.to },
      'serif',
    );
  sent = town = revive(gift);
  document.body.classList.add('gift');
} else if (lost) {
  // bare snow and an empty plate: any town at all would look like the one that was sent
  town = new Town(Math.floor(Math.random() * 65536), [], LATEST);
  document.body.classList.add('lost');
  put($('lede'), 'A town was sent to you, but it did not come through. The link is damaged, or part of it is missing.');
  put($('begin'), 'Build your own town');
  $('begin').className = 'primary';
} else if (own) town = own.town;
else town = dream(Math.floor(Math.random() * 65536), LATEST); // never the same one twice
world.show(town, { pop: false });
if (lost) world.name('');
world.dusk = 1;
world.aurora = world.wantAurora;
world.calm = still;
world.update(0.0001, 1); // lit before the first frame: a finished town is photographed for its card at once
view.frame = view.to = framing();
world.table.layout(wide(), room());
if (gift) {
  put($('begin'), 'Build another town');
  $('watch').className = 'primary';
  $('watch').hidden = false;
  (tag[1] as HTMLElement).onclick = () => $('watch').click();
  (tag[2] as HTMLElement).onclick = () => $('begin').click();
}
if (own && (gift || lost)) for (const e of [$('begin'), $('fresh'), tag[2]]) put(e, 'Back to your town');
tongue(lang);
const fonts = Promise.all([
  fetchFont(),
  document.fonts?.load('20px Mynerve'),
  document.fonts?.load('700 20px "Averia Serif Libre"'),
  gift && brush(message),
]).catch(() => {});
if (gift) {
  // the card and the stamps came with it, and can be read before anything else
  lettering();
  Promise.race([fonts, new Promise((r) => setTimeout(r, 1800))]).then(() => {
    if (state !== 'title') return;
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
    world.table.cover(`${town.found.size}`);
  });
function bring() {
  if (state !== 'title' || held || !gift) return;
  if (fingers.size) setTimeout(bring, 500);
  else pick('card');
} // a moment to see the globe, then the card comes up by itself
requestAnimationFrame(frame);
if (gift) song.wake(null, true);
if (!gift && mark()) {
  quality *= 0.75;
  resize();
}
if (own && !gift && !lost) {
  cam = eye();
  resume(own);
  fonts.then(() => town === own.town && town.done && signs()); // what was printed on the card before its letters came
}
setInterval(note, 2000);
addEventListener('hashchange', () => {
  // a link opened over a globe that is already on the table. One that cannot be read is not worth a town somebody is building
  const next = openLink(location.hash);
  if (!next.gift && !next.lost && (gift || (lost && state === 'title')))
    location.reload(); // back from a link, to your own town
  else if (next.gift || (next.lost && (gift || state === 'title'))) location.reload();
  else if (next.lost) {
    history.replaceState(null, '', location.pathname + location.search);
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
      return town;
    },
    set town(t: Town) {
      town = t;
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
      return stamps;
    },
    get message() {
      return message;
    },
    get posted() {
      return posted;
    },
    rename,
    volume,
    shaken,
    press,
    get held() {
      return held;
    },
    portrait,
    Photographer,
    album,
    dates,
    get pics() {
      return pics;
    },
    get show() {
      return show;
    },
    resize,
  };
