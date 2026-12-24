// A whole town, name and all, is 64 bytes, so it travels inside the link with the message. Nothing is uploaded.
// Links from the first edition start with t= and hold 24 taps of one byte; those with w= (the second),
// v= (the third, where the land differs more) and x= (the fourth, which reaches the glass) hold the seed, the name and 48 taps of ten bits.
import { DEFAULT_WAY } from './words.js';
import { DAYS, RAIL, NAMES } from './town.js';

export const LIMIT = { to: 40, from: 40, msg: 280, way: 60 };
const TAPS = DAYS * 2, SIZE = 4 + (TAPS * 10) / 8;
const tidy = (v, k) => [...(typeof v === 'string' ? v : '').normalize('NFC').trim()].slice(0, LIMIT[k]).join('');
const pack = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function encode(town, card) {
  const way = card.way === DEFAULT_WAY ? '' : tidy(card.way, 'way'); // most cards say the usual, and need not carry it
  const m = pack(new TextEncoder().encode(JSON.stringify([tidy(card.to, 'to'), tidy(card.from, 'from'), tidy(card.msg, 'msg'), ...(way ? [card.pic || 0, way] : card.pic ? [card.pic] : [])])));
  if (town.edition === 1) return `#t=${pack([town.seed >> 8, town.seed & 255, ...town.taps.map(([c, k]) => c * 4 + k)])}&m=${m}`;
  const bytes = new Uint8Array(SIZE); bytes.set([town.seed >> 8, town.seed & 255, town.called >> 8, town.called & 255]);
  town.taps.forEach(([c, k], i) => { const v = c * 8 + k; for (let b = 0; b < 10; b++) if ((v >> b) & 1) { const at = i * 10 + b; bytes[4 + (at >> 3)] |= 1 << (at & 7); } });
  return `#${{ 2: 'w', 3: 'v', 4: 'x' }[town.edition]}=${pack(bytes)}&m=${m}`;
}

export function decode(hash) {
  const t = /[#&]([twvx])=([\w-]+)/.exec(hash), m = /[#&]m=([\w-]+)/.exec(hash);
  if (!t) return null;
  try {
    const bytes = unpack(t[2]), edition = { t: 1, w: 2, v: 3, x: 4 }[t[1]]; let taps;
    if (bytes.length !== (edition === 1 ? DAYS + 2 : SIZE)) return null;
    if (edition === 1) taps = [...bytes.slice(2)].map((b) => [b >> 2, b & 3]);
    else {
      taps = [...Array(TAPS)].map((_, i) => { let v = 0; for (let b = 0; b < 10; b++) { const at = i * 10 + b; v |= ((bytes[4 + (at >> 3)] >> (at & 7)) & 1) << b; } return [v >> 3, v & 7]; });
      if (taps.some(([, k]) => k > RAIL)) return null;
    }
    let card = { to: '', from: '', msg: '', pic: 0 };
    try {
      const [to, from, msg, pic, way] = JSON.parse(new TextDecoder().decode(unpack(m[1])));
      card = { to: tidy(to, 'to'), from: tidy(from, 'from'), msg: tidy(msg, 'msg'), pic: Number.isInteger(pic) && pic > 0 && pic < 64 ? pic : 0, ...(tidy(way, 'way') && { way: tidy(way, 'way') }) };
    } catch { /* a town with an unreadable message is still a town */ }
    return { edition, seed: bytes[0] * 256 + bytes[1], called: edition === 1 ? null : (bytes[2] * 256 + bytes[3]) % NAMES, taps, card };
  } catch { return null; }
}
