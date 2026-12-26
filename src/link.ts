// A whole town, name and all, is 64 bytes, so it travels inside the link with the message. Nothing is uploaded.
// Links from the first edition start with t= and hold 24 taps of one byte; those with w= (the second),
// v= (the third, where the land differs more) x= (the fourth, which reaches the glass) and y= (the fifth, where track on track goes up on arches) hold the seed, the name and 48 taps of ten bits.
// A name somebody wrote themselves comes after it, as n=.
import { DEFAULT_WAY } from './words.ts';
import { DAYS, RAIL, NAMES, Town } from './town.ts';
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
  called: number | null;
  own: string;
  taps: Tap[];
  card: Card;
}

export const LIMIT = { to: 40, from: 40, msg: 280, way: 60, name: 20 };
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
  const way = card.way === DEFAULT_WAY ? '' : tidy(card.way, 'way'); // most cards say the usual, and need not carry it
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
  if (town.edition === 1)
    return `#t=${pack([town.seed >> 8, town.seed & 255, ...town.taps.map(([c, k]) => c * 4 + k)])}&m=${m}`;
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
  return `#${({ 2: 'w', 3: 'v', 4: 'x', 5: 'y' } as Record<number, string>)[town.edition]}=${pack(bytes)}${town.own ? `&n=${pack(new TextEncoder().encode(tidyName(town.own)))}` : ''}&m=${m}`;
}

export function decode(hash: string): Gift | null {
  const t = /[#&]([twvxy])=([\w-]+)/.exec(hash),
    m = /[#&]m=([\w-]+)/.exec(hash),
    n = /[#&]n=([\w-]+)/.exec(hash);
  if (!t) return null;
  try {
    const bytes = unpack(t[2]),
      edition = ({ t: 1, w: 2, v: 3, x: 4, y: 5 } as Record<string, number>)[t[1]];
    let taps: Tap[];
    if (bytes.length !== (edition === 1 ? DAYS + 2 : SIZE)) return null;
    if (edition === 1) taps = [...bytes.slice(2)].map((b): Tap => [b >> 2, b & 3]);
    else {
      taps = [...Array(TAPS)].map((_, i): Tap => {
        let v = 0;
        for (let b = 0; b < 10; b++) {
          const at = i * 10 + b;
          v |= ((bytes[4 + (at >> 3)] >> (at & 7)) & 1) << b;
        }
        return [v >> 3, v & 7];
      });
      if (taps.some(([, k]) => k > RAIL)) return null;
    }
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
      if (n && edition > 1) own = tidyName(new TextDecoder('utf-8', { fatal: true }).decode(unpack(n[1])));
    } catch {
      /* then it goes by the name it was born with */
    }
    return {
      edition,
      seed: bytes[0] * 256 + bytes[1],
      called: edition === 1 ? null : (bytes[2] * 256 + bytes[3]) % NAMES,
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
export function openLink(hash: string): { gift: Gift | null; lost: boolean } {
  const g = decode(hash);
  if (g && new Town(g.seed, g.taps, g.edition, g.called, g.own).done) return { gift: g, lost: false };
  return { gift: null, lost: hash.length > 1 };
}
