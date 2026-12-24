// A whole town is 26 bytes, so it travels inside the link with the message. Nothing is uploaded.
import { DAYS } from './town.js';

export const LIMIT = { to: 40, from: 40, msg: 280 };
const tidy = (v, k) => [...(typeof v === 'string' ? v : '').trim()].slice(0, LIMIT[k]).join('');
const pack = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function encode(town, card) {
  const t = pack([town.seed >> 8, town.seed & 255, ...town.taps.map(([c, m]) => c * 4 + m)]);
  const m = pack(new TextEncoder().encode(JSON.stringify([tidy(card.to, 'to'), tidy(card.from, 'from'), tidy(card.msg, 'msg')])));
  return `#t=${t}&m=${m}`;
}

export function decode(hash) {
  const t = /[#&]t=([\w-]+)/.exec(hash), m = /[#&]m=([\w-]+)/.exec(hash);
  if (!t) return null;
  try {
    const bytes = unpack(t[1]);
    if (bytes.length !== DAYS + 2) return null;
    const taps = [...bytes.slice(2)].map((b) => [b >> 2, b & 3]);
    let card = { to: '', from: '', msg: '' };
    try {
      const [to, from, msg] = JSON.parse(new TextDecoder().decode(unpack(m[1])));
      card = { to: tidy(to, 'to'), from: tidy(from, 'from'), msg: tidy(msg, 'msg') };
    } catch { /* a town with an unreadable message is still a town */ }
    return { seed: bytes[0] * 256 + bytes[1], taps, card };
  } catch { return null; }
}
