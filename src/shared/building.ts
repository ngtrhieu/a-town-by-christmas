// Building: what is in your hand, where it goes, and what is said about it.
import { DAYS } from './town.ts';
import { t, cheers } from './words.ts';
import * as song from './song.ts';
import { cheer } from './cheer.ts';
import { $, world, game, left } from './game.ts';
import { view, eye, shown, spot } from './camera.ts';
import { coach } from './lessons.ts';
import { hint, tell, float, sink } from './screen.ts';
import { found } from './collection.ts';
import { softly, ring } from './show.ts';
import { keep } from './towns.ts';
import type { Point } from './game.ts';

export let cursor = -1;
export const hints = () => game.town.holiday.hints;
// Two builds a day, said once in every town: by the coach, or as the hint of the first build when there is no lesson. That build's own hint then waits for the second.
export const TWICE = 'Every day you get two builds, morning and evening. Christmas Eve is the last.';
export function tip() {
  const n = game.town.taps.length;
  if (n && !game.told && !coach.on) {
    game.told = 'hint';
    return TWICE;
  }
  return hints()[n === 2 && game.told === 'hint' ? 1 : n] ?? '';
}
function rejoice(cell: number, from: Point | null) {
  // how many are left, or something merrier
  const n = left(),
    { say: key, flair, hold } = cheer(n, game.cheered, cheers()),
    p = from ?? spot(cell),
    text =
      key === '{n} left'
        ? t(...game.town.holiday.clock.brief(n))
        : key
          ? t(key, { n })
          : flair!.replace('{n}', n as unknown as string);
  float(
    text,
    p && p[0] >= 0 && p[0] <= innerWidth && p[1] >= 0 && p[1] <= innerHeight ? p : [innerWidth / 2, innerHeight],
    hold,
  );
  if (n === 1 && !$('told').textContent) $('told').textContent = text;
}
export function build(cell: number, what = game.mat, from: Point | null = null) {
  // `from`: where on the screen somebody tapped, if they did
  if (game.state !== 'play' || cell < 0 || game.town.done) return;
  const why = game.town.why(cell, what),
    res = why ? null : game.town.place(cell, what);
  if (!res) {
    song.no();
    world.poke(cell);
    (coach.on ? (t: string) => coach.note(t) : hint)(
      why ?? 'It does not want one of those. Try another spot, or another material.',
    );
    return;
  }
  world.show(game.town);
  world.puff(cell);
  song.thud();
  tell();
  keep();
  hint(tip());
  if (game.town.taps.length > 7) coach.stop(true); // somebody busy building does not want to be stopped
  rejoice(cell, from);
  song.join(what);
  song.swell(softly());
  if (game.town.day === DAYS - 1) song.toll();
  world.point(-1);
  found(res.fresh.filter((id) => id !== game.town.holiday.finale));
  if (game.town.done) ring();
}
export const reach = (cell: number) => {
  aim(cell);
  const g = game.town.grid[cell].c,
    p = shown(eye(), [g[0] * world.k, 0, g[1] * world.k]);
  if (
    view.want > 1.05 &&
    (!p || Math.abs(p[0] / innerWidth - 0.5) > 0.3 || p[1] < innerHeight * 0.22 || p[1] > innerHeight * 0.72)
  )
    view.seek = g.map((v) => v * world.k);
};
export function aim(cell: number) {
  cursor = cell;
  world.point(cell, cell >= 0 && (game.mat < 0 || !!game.town.after(cell, game.mat)));
}
export function choose(m: number) {
  if (m === game.mat && game.state === 'play') {
    m = -1;
    hint('Nothing in your hand. Touch anything.');
  }
  game.mat = m;
  document.querySelectorAll<HTMLElement>('#tray [data-m]').forEach((b) => {
    const on = +b.dataset.m! === m;
    b.setAttribute('aria-checked', on as unknown as string);
    b.tabIndex = on || (m < 0 && b.dataset.m === '0') ? 0 : -1;
  });
  if (world.hover >= 0) aim(world.hover);
}
export function anything() {
  if (!game.town.taps.length) coach.stop(true);
  const open = [0, 1, 2, 3, 4]
    .map((m): [number, number[]] => [m, game.town.grid.map((_, c) => c).filter((c) => game.town.after(c, m))])
    .filter(([, cells]) => cells.length);
  if (!open.length) return;
  const any = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)],
    [m, cells] = any(open);
  build(any(cells), m);
  coach.stop(true); // after it, or its hint would take the place of what the coach leaves behind
}

export function setUpBuilding() {
  document
    .querySelectorAll<HTMLElement>('#tray [data-m]')
    .forEach((b) => b.addEventListener('click', () => choose(+b.dataset.m!)));
  $('undo').onclick = () => {
    if (game.state !== 'play' || !game.town.taps.length || game.town.done) return;
    game.town.undo();
    world.show(game.town);
    tell();
    keep();
    sink();
    hint(game.town.taps.length ? '' : hints()[0]);
  };
}
