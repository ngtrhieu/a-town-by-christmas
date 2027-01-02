// The stamps somebody has ever collected, on this device, and the binder they are kept in.
import { editionOf, wonder } from './edition.ts';
import { editions } from './about.ts';
import { Binder } from './binder.ts';
import { drawStamp } from './card.ts';
import { t, inTongue, lang, LANGS } from './words.ts';
import type { About } from './about.ts';
import * as song from './song.ts';
import { $, play, gfx, world, game, store, wide, whose } from './game.ts';
import { eye } from './camera.ts';
import { portrait, atNight, develop } from './pictures.ts';
import { coach } from './lessons.ts';
import { toast } from './screen.ts';

interface Kept {
  at: number;
  town?: string;
  by?: string;
  post?: number;
  clear?: number;
} // when a stamp was collected, and where it came from
export const album: Record<string, string> = {},
  dates: Record<string, Kept> = {}; // a picture of every stamp ever collected, and of each { at: when, or 0 if nobody wrote it down, town, by: whoever sent it }
export function recall() {
  for (const e of editions()) {
    const mine = belongs(e);
    for (const [k, all] of [
      ['album', album],
      ['dates', dates],
    ] as [string, Record<string, unknown>][])
      for (const [id, v] of Object.entries(store.get(k + e.slot, {}))) if (mine.has(id)) all[id] = v;
  }
}
// Each edition's stamps are kept under a name of their own. An older copy of the game drops every stamp it doesn't know at its next
// save, and offline play leaves such copies about: it must never find a later edition's among its own.
function belongs(e: About) {
  return new Set(e.stamps.map(([id]) => id));
}
function put_(k: 'album' | 'dates', e: About) {
  const mine = belongs(e);
  return store.set(k + e.slot, Object.fromEntries(Object.entries({ album, dates }[k]).filter(([id]) => mine.has(id))));
}
recall();
function collect(photos: [string, HTMLCanvasElement][], from: Omit<Kept, 'at'>) {
  // photos: [[id, picture]]. Says which of them are new
  recall(); // another tab may have added some
  const e = editionOf(whose());
  const fresh = photos.filter(([id]) => !album[id]).map(([id]) => id),
    keep = (photo: HTMLCanvasElement, size: number) => stampImage(photo, size).toDataURL('image/webp', 0.8);
  for (const [id, photo] of photos) {
    // an old one, perhaps with a house in front of it, gets a better picture and keeps its date, if it has one
    if (dates[id]?.clear) continue;
    const small = keep(photo, 148),
      fine = small.startsWith('data:image/webp') ? keep(photo, 300) : small;
    dates[id] = { ...(dates[id] ?? (album[id] ? { at: 0 } : { at: Date.now(), ...from })), clear: 1 };
    album[id] = fine;
    if (!put_('album', e)) {
      album[id] = small;
      put_('album', e);
    }
  }
  put_('dates', e);
  return fresh;
}
export function stampImage(pic: HTMLCanvasElement, size = 124) {
  const cv = Object.assign(document.createElement('canvas'), { width: size, height: Math.round(size * 1.26) });
  drawStamp(cv.getContext('2d')!, pic, 3, 3, size - 6, size * 1.26 - 6, null);
  return cv;
}
const tally = (e: About = editionOf(whose())) => {
  const mine = belongs(e);
  return { n: Object.keys(album).filter((id) => mine.has(id)).length, of: mine.size };
};
let arrived: string[] | null = null; // stamps that came by post and were not in the binder yet: said once there is nothing in front of the globe
export function receive() {
  const fresh = collect(
    game.stamps.map((s) => [s.id, s.pic]),
    { town: game.sent!.name, by: game.message.from, post: 1 },
  );
  if (fresh.length) arrived = fresh;
}
export function unpack() {
  if (!arrived || game.held || (coach.on && !wide())) return; // a phone has no room for it during a lesson: it comes right after
  toast(album[arrived[0]], t('New stamps: {n}', { n: arrived.length }), t('Your binder has {n} of {of}', tally()));
  song.chime();
  world.table.props.binder.nudge = world.time;
  arrived = null;
}
export function found(ids: string[]) {
  const photos = ids.length ? atNight(() => ids.map((id) => portrait(id, 260, 320))) : [];
  ids.forEach((id, i) => {
    const photo = photos[i],
      first = collect([[id, photo]], { town: game.town.name }).length > 0;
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
export const binder = new Binder($('binder'));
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
// Which edition's stamps the binder is open at: that of the town on the stand, until somebody turns to the other.
let section: About | null = null;
export const closeBinder = () => (section = null);
function tabs() {
  const on = editionOf(whose()),
    bar = $('sections');
  bar.hidden = !!game.gift || editions().length < 2;
  if (bar.hidden) return void bar.replaceChildren();
  bar.replaceChildren(
    ...editions().map((e) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.section = e.id;
      b.setAttribute('aria-pressed', `${e.id === (section ?? on).id}`);
      b.textContent = `${inTongue(e.title)} ${tally(e).n}/${tally(e).of}`;
      b.onclick = () => {
        section = e;
        play('page', 0.9);
        openBinder();
      };
      return b;
    }),
  );
}
export function openBinder() {
  // yours has a riddle for every empty space; one that came by post holds what was sent
  develop(true);
  recall();
  if (!game.gift) {
    const more = [...game.town.look.wonders.keys()].filter((id) => !game.pics[id]);
    if (more.length)
      atNight(() =>
        more.forEach((id) => {
          game.pics[id] = stampImage(portrait(id, 260, 320), 300);
        }),
      );
  }
  const here = editionOf(whose()),
    e = game.gift ? here : (section ?? here),
    ours = e.id === here.id;
  // the riddles of another edition are not on this page, so an empty space of its is only that
  const all = ours
    ? here.rules.wonders.map(({ id, name, hint }) => ({ id, name: t(name), hint: t(hint) }))
    : e.stamps.map(([id, ...name]) => ({ id, name: inTongue(name), hint: '' }));
  const list = all
    .map((w) => ({
      ...w,
      ...provenance(w.id),
      pic:
        ((game.gift || game.town.look.wonders.has(w.id)) && game.pics[w.id]) ||
        (game.gift ? null : album[w.id]) ||
        null,
      old: !whose().found.has(w.id),
    }))
    .filter((w) => !game.gift || w.pic);
  if (!game.gift) gfx.draw(world.scene({ yaw: eye().yaw }), eye());
  const f = world.table.front,
    c = $('cover');
  c.width = f.width;
  c.height = f.height;
  c.getContext('2d')!.drawImage(f, 0, 0);
  tabs();
  binder.open(
    list,
    game.gift
      ? t('Stamps from {town}', { town: game.sent!.name })
      : ours
        ? t('Stamps of {town}', { town: game.town.name })
        : t('Stamps'),
  );
}
