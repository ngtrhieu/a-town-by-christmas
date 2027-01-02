// A whole town, name and all, is 64 bytes, so it travels inside the link with the message. Nothing is uploaded.
// A link starts with x= (the fourth edition), y= (the fifth, where track on track goes up on arches) or z= (A Village by Midnight), and holds the seed, the name and 48 taps of ten bits.
// Those of the first three editions (t=, w= and v=) are no longer read, so their letters are not to be used again.
// A name somebody wrote themselves comes after it, as n=.
import { EDITIONS, editionOf } from './edition.ts';
import { editions, here, sent } from './about.ts';
import { DAYS, RAIL, Town } from './town.ts';
import type { Tap } from './town.ts';

// What somebody writes on the postcard. `pic`: which picture is on the front. `way`: the address, when it is not the usual one.
export interface Card {
  to: string;
  from: string;
  msg: string;
  pic?: number;
  way?: string;
}
// A town and its card, as they come out of a link.
export interface Gift {
  edition: number;
  seed: number;
  called: number;
  own: string;
  taps: Tap[];
  card: Card;
}

const USED = 'twvnm'; // letters that no edition may have: those of the first three, a town's name and its card
export const LIMIT = { to: 40, from: 40, msg: 280, way: 60, name: 20 };
const letters = () => Object.assign({}, ...EDITIONS.map((e) => e.letters)) as Record<string, number>; // which rules each belongs to
const TAPS = DAYS * 2,
  SIZE = 4 + (TAPS * 10) / 8;
const tidy = (v: unknown, k: keyof typeof LIMIT) =>
  [...(typeof v === 'string' ? v : '').normalize('NFC').trim()].slice(0, LIMIT[k]).join('');
export const tidyName = (v: unknown) =>
  tidy(tidy(typeof v === 'string' ? v.replace(/[\p{Cc}\s\u202a-\u202e\u2066-\u2069]+/gu, ' ') : '', 'name'), 'name'); // one line, and nothing that turns the writing around
const pack = (bytes: Iterable<number>) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const unpack = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function encode(town: Town, card: Card) {
  const way = card.way === editionOf(town).way ? '' : tidy(card.way, 'way'); // most cards say the usual, and need not carry it
  const m = pack(
    new TextEncoder().encode(
      JSON.stringify([
        tidy(card.to, 'to'),
        tidy(card.from, 'from'),
        tidy(card.msg, 'msg'),
        ...(way ? [card.pic || 0, way] : card.pic ? [card.pic] : []),
      ]),
    ),
  );
  const bytes = new Uint8Array(SIZE);
  bytes.set([town.seed >> 8, town.seed & 255, town.called >> 8, town.called & 255]);
  town.taps.forEach(([c, k], i) => {
    const v = c * 8 + k;
    for (let b = 0; b < 10; b++)
      if ((v >> b) & 1) {
        const at = i * 10 + b;
        bytes[4 + (at >> 3)] |= 1 << (at & 7);
      }
  });
  const ours = Object.entries(editionOf(town).letters).find(([, rules]) => rules === town.edition)![0];
  return `#${ours}=${pack(bytes)}${town.own ? `&n=${pack(new TextEncoder().encode(tidyName(town.own)))}` : ''}&m=${m}`;
}

export function decode(hash: string): Gift | null {
  const ruled = letters(),
    t = new RegExp(`[#&]([${Object.keys(ruled).join('')}])=([\\w-]+)`).exec(hash),
    m = /[#&]m=([\w-]+)/.exec(hash),
    n = /[#&]n=([\w-]+)/.exec(hash);
  if (!t) return null;
  try {
    const bytes = unpack(t[2]);
    if (bytes.length !== SIZE) return null;
    const taps = [...Array(TAPS)].map((_, i): Tap => {
      let v = 0;
      for (let b = 0; b < 10; b++) {
        const at = i * 10 + b;
        v |= ((bytes[4 + (at >> 3)] >> (at & 7)) & 1) << b;
      }
      return [v >> 3, v & 7];
    });
    if (taps.some(([, k]) => k > RAIL)) return null;
    let card: Card = { to: '', from: '', msg: '', pic: 0 };
    try {
      const [to, from, msg, pic, way] = JSON.parse(new TextDecoder().decode(unpack(m![1])));
      card = {
        to: tidy(to, 'to'),
        from: tidy(from, 'from'),
        msg: tidy(msg, 'msg'),
        pic: Number.isInteger(pic) && pic > 0 && pic < 64 ? pic : 0,
        ...(tidy(way, 'way') && { way: tidy(way, 'way') }),
      };
    } catch {
      /* a town with an unreadable message is still a town */
    }
    let own = '';
    try {
      if (n) own = tidyName(new TextDecoder('utf-8', { fatal: true }).decode(unpack(n[1])));
    } catch {
      /* then it goes by the name it was born with */
    }
    return {
      edition: ruled[t[1]],
      seed: bytes[0] * 256 + bytes[1],
      called: (bytes[2] * 256 + bytes[3]) % editionOf({ edition: ruled[t[1]] }).rules.names,
      own,
      taps,
      card,
    };
  } catch {
    return null;
  }
}
// What somebody who opens the page with this after the address is to see: { gift } if a whole town came, { lost } if one was sent
// and did not come through (nothing else is ever put there, so whatever cannot be read was a town), and neither if nobody sent anything.
// A letter nobody here has heard of belongs to an edition that came out after this copy of the game did.
export function newer(hash: string) {
  const letter = /^#([a-z])=[\w-]{40,}/.exec(hash)?.[1];
  return !!letter && !USED.includes(letter) && !editions().some((a) => letter in a.letters);
}
// What belongs to another edition is not read here: page.ts opens the page again for that one.
export function openLink(hash: string): { gift: Gift | null; lost: boolean } {
  const whose = sent(hash),
    g = whose?.id === here().id ? decode(hash) : null;
  if (g && new Town(g.seed, g.taps, g.edition, g.called, g.own).done) return { gift: g, lost: false };
  return { gift: null, lost: hash.length > 1 && hash !== `#${whose?.id}` };
}
