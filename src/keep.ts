// Your own town, kept on this device from one visit to the next: the same letters a link would carry, and how many builds
// there are of it, because a link always has room for all of them and fills what is not built yet with nothing. It never leaves the device.
import { DEFAULT_WAY } from './words.ts';
import { Town } from './town.ts';
import { encode, decode } from './link.ts';
import type { Card } from './link.ts';

export interface Kept {
  town: Town;
  card: Card;
  written: boolean; // whether there was anything on the card yet, even if it was only what the dice wrote
}
const KEY = 'atbc.town',
  OLDEST = 4; // the first edition that is still picked up again
let last = ''; // what this tab saved or read last, so that a tab nobody plays in never saves over another

export function read(text: string): Kept | null {
  try {
    const { link, builds, written } = JSON.parse(text),
      g = decode(link);
    if (!g || g.edition < OLDEST || !Number.isInteger(builds) || builds < 0 || builds > g.taps.length) return null;
    if (g.taps.slice(builds).some(([cell, mat]) => cell || mat)) return null;
    const town = new Town(g.seed, g.taps.slice(0, builds), g.edition, g.called, g.own);
    if (town.taps.length !== builds) return null; // something in it could not be built
    return { town, card: written ? { ...g.card, way: g.card.way ?? DEFAULT_WAY } : g.card, written: !!written }; // a link leaves out the usual address
  } catch {
    return null;
  }
}
export function save(town: Town, card: Card, written: boolean) {
  const text = JSON.stringify({ link: encode(town, card), builds: town.taps.length, written });
  if (text === last) return;
  last = text;
  try {
    localStorage.setItem(KEY, text);
  } catch {
    /* private window, or full: then it cannot be kept */
  }
}
export function recall(): Kept | null {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    /* then nothing was kept */
  }
  const was = text === null ? null : read(text);
  if (was) last = text!;
  else if (text !== null) forget(); // nobody can do anything about it, so nobody is told
  return was;
}
export function forget() {
  last = '';
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* then there was nothing */
  }
}
export const keeping = () => !!last; // whether this tab has a town of its own that is worth asking about
