// Your own town, kept on this device from one visit to the next: the same letters a link would carry, and how many builds
// there are of it, because a link always has room for all of them and fills what is not built yet with nothing. It never leaves the device.
import { Town } from './town.ts';
import { EDITIONS, editionOf } from './edition.ts';
import { trying } from './trying.ts';
import { encode, decode } from './link.ts';
import type { Card } from './link.ts';
import type { Edition } from './edition.ts';

export interface Kept {
  town: Town;
  card: Card;
  written: boolean; // whether there was anything on the card yet, even if it was only what the dice wrote
}
// The edition that a new game begins with.
export const front = (): Edition => EDITIONS.find((e) => e.released !== trying()) ?? EDITIONS[0];
const KEY = (e: Edition) => 'atbc.town' + e.slot; // one of each edition, so that starting another never costs anybody their town
let last = ''; // what this tab saved or read last, so that a tab nobody plays in never saves over another

export function read(text: string): Kept | null {
  try {
    const { link, builds, written } = JSON.parse(text),
      g = decode(link);
    if (!g || !Number.isInteger(builds) || builds < 0 || builds > g.taps.length) return null;
    if (g.taps.slice(builds).some(([cell, mat]) => cell || mat)) return null;
    const town = new Town(g.seed, g.taps.slice(0, builds), g.edition, g.called, g.own);
    if (town.taps.length !== builds) return null; // something in it could not be built
    return {
      town,
      card: written ? { ...g.card, way: g.card.way ?? town.holiday.way } : g.card,
      written: !!written,
    }; // a link leaves out the usual address
  } catch {
    return null;
  }
}
export function save(town: Town, card: Card, written: boolean) {
  const text = JSON.stringify({ link: encode(town, card), builds: town.taps.length, written });
  if (text === last) return;
  last = text;
  try {
    localStorage.setItem(KEY(editionOf(town)), text);
  } catch {
    /* private window, or full: then it cannot be kept */
  }
}
export function recall(e = front()): Kept | null {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY(e));
  } catch {
    /* then nothing was kept */
  }
  const was = text === null ? null : read(text);
  if (was) last = text!;
  else if (text !== null) forget(e); // nobody can do anything about it, so nobody is told
  return was;
}
export function forget(e = front()) {
  last = '';
  try {
    localStorage.removeItem(KEY(e));
  } catch {
    /* then there was nothing */
  }
}
export const keeping = () => !!last; // whether this tab has a town of its own that is worth asking about
