// The postcard: two fronts and a back, all made from the town that was actually built.
import { drawWord, layout, strokeWord, snowOn, type Word } from './letters.ts';
import { wondersOf, type Town } from './town.ts';
import { CHRISTMAS, editionOf, trying } from './edition.ts';
import type { Card } from './link.ts';
import type { Eye } from './render.ts';
import { t, typeface, signed, SIGN, kai, KAI, tally, usualMsg, usualWay } from './words.ts';

type Ctx2D = CanvasRenderingContext2D;
export type Shot = (
  view: Omit<Eye, 'aspect'> & { w: number; h: number; glass?: boolean; bright?: number },
) => HTMLCanvasElement;
export interface Stamp {
  pic: HTMLCanvasElement;
}
interface Hand {
  align?: CanvasTextAlign;
  font?: string;
  weight?: number;
  max?: number;
  tilt?: number;
}

export const W = 1800,
  H = 1200;
const HAND = '"Mynerve", "Segoe Print", "Bradley Hand", "LXGW WenKai TC", "Kaiti SC", "KaiTi", cursive';
const PAPER = '#fbf5e9',
  INK = '#29423f',
  RED = '#b8362b';
const blank = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

function paper(c: Ctx2D) {
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
}
function grain(c: Ctx2D, amount = 0.05) {
  const t = blank(256, 256),
    g = t.getContext('2d')!,
    d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.random() * 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  c.save();
  c.globalAlpha = amount;
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = c.createPattern(t, 'repeat')!;
  c.fillRect(0, 0, W, H);
  c.restore();
}
const words = (
  c: Ctx2D,
  text: string,
  x: number,
  y: number,
  size: number,
  col: string,
  { align = 'center', font = typeface(text), weight = 700, max = 1e4, tilt = 0 }: Hand = {},
) => {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.textAlign = align;
  c.fillStyle = col;
  do {
    c.font = `${weight} ${size}px ${font}`;
    size -= 2;
  } while (c.measureText(text).width > max && size > 14);
  c.fillText(text, 0, 0);
  c.restore();
};

// shot({ w, h, ...camera }) renders the live globe and returns a canvas.
// Pictures: 0 the globe, 1 the big letters, and from 2 a look at one of the wonders, up close.
const sights = (town: Town) =>
  [...town.found]
    .filter(([id]) => !['sleigh', 'vmidnight', 'aurora', 'fireworks', 'railway', 'roundtrip', 'express'].includes(id))
    .map(([, cell]) => cell);
export const pictures = (town: Town) => 2 + sights(town).length;
export function drawFront(cv: HTMLCanvasElement, town: Town, shot: Shot, n: number) {
  const c = cv.getContext('2d')!,
    B = 46;
  cv.width = W;
  cv.height = H;
  paper(c);
  const w = W - B * 2,
    h = H - B * 2;
  c.save();
  c.beginPath();
  c.roundRect(B, B, w, h, 10);
  c.clip();
  const near = sights(town),
    cell = n > 1 && near.length ? near[(n - 2) % near.length] : -1;
  if (n === 1) bigLetters(c, town, shot, B, w, h);
  else {
    if (cell >= 0) {
      const K = town.scale,
        [x, z] = town.grid[cell].c.map((v) => v * K),
        up = town.land.kind[cell] === 'peak' ? town.land.h[cell] * K : 0;
      c.drawImage(
        shot({
          w,
          h,
          yaw: (up ? 0 : Math.atan2(x, z)) + (n % 2 ? 0.3 : -0.3),
          pitch: 0.44,
          dist: 16 * K,
          target: [x * 0.94, up - 0.5 * K, z * 0.94],
          glass: false,
          bright: 1,
        }),
        B,
        B,
      );
    } else c.drawImage(shot({ w, h, yaw: 0, pitch: 0.36, dist: 53, target: [0, 3.9, 0], shift: [0, 0.13] }), B, B);
    const g = c.createLinearGradient(0, H * 0.62, 0, H);
    g.addColorStop(0, '#0000');
    g.addColorStop(1, '#04100fcc');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    if (cell >= 0) {
      const s = c.createLinearGradient(0, B, 0, 330);
      s.addColorStop(0, '#06141fd9');
      s.addColorStop(0.5, '#06141f99');
      s.addColorStop(1, '#06141f00');
      c.fillStyle = s;
      c.fillRect(0, 0, W, 330);
    }
    words(c, t('Greetings from'), B + 56, B + 122, 80, '#fff3df', {
      align: 'left',
      font: HAND,
      weight: 400,
      tilt: -0.05,
    });
    drawWord(c, town.name.toUpperCase(), W / 2, H - B - 258, 180, {
      maxWidth: w - 180,
      font: signed(town.name),
      snow: !town.village,
    });
  }
  c.restore();
  words(c, tally().front(town.found.size, town.population), W / 2, H - 15, 25, '#6b7a74', { weight: 400 });
  grain(c);
}

// The big-letter postcard of the 1930s, with a window into the town in every letter.
function bigLetters(c: Ctx2D, town: Town, shot: Shot, B: number, w: number, h: number) {
  const cx = W / 2,
    cy = H * 0.56,
    rays = 28;
  c.fillStyle = town.village ? '#a3211f' : '#1f5a50';
  c.fillRect(0, 0, W, H);
  c.fillStyle = town.village ? '#b8322a' : '#2a6d5f';
  for (let i = 0; i < rays; i += 2) {
    const a = (i / rays) * Math.PI * 2,
      b = ((i + 1) / rays) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * 2000, cy + Math.sin(a) * 2000);
    c.lineTo(cx + Math.cos(b) * 2000, cy + Math.sin(b) * 2000);
    c.fill();
  }
  let seed = town.seed;
  const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(${town.village ? '255,205,105' : '255,255,255'},${0.25 + rnd() * 0.5})`;
    c.beginPath();
    c.arc(rnd() * W, rnd() * H, 2 + rnd() * 6, 0, 7);
    c.fill();
  }
  const spots = [...town.found].filter(([id]) => id !== 'sleigh' && id !== 'vmidnight').map(([, cell]) => cell),
    all = [...new Set([...spots, ...town.look.homes])];
  const han = signed(town.name) === SIGN.zh,
    half = Math.ceil([...town.name].length / 2),
    rows =
      han && town.syllables.length < 2 && half > 1
        ? [[...town.name].slice(0, half).join(''), [...town.name].slice(half).join('')]
        : town.syllables; // so many strokes want large letters and thin lines
  const weight = han ? 1.9 : 3.9,
    top = B + 196,
    room = h - 196 - 110;
  let n = 0;
  rows.forEach((text, line, { length: lines }) => {
    // the names are two short words, so they stack
    const word = layout(text.toUpperCase(), signed(town.name)),
      cap = Math.min(
        (room / 2 - 96) * (word.rise && word.text! < '\u2e80' ? 0.74 : 1),
        ((w - 150) / (word.width + weight + 1.6)) * 10,
      ),
      k = cap / 10;
    const pad = k * 4,
      rise = cap * (word.rise ?? 0),
      ow = word.width * k + pad * 2,
      oh = cap + pad * 2 + rise,
      x0 = cx - ow / 2,
      y0 = top + (room / lines) * (line + 0.5) - oh / 2 - rise * 0.15;
    const shell = blank(ow, oh),
      s = shell.getContext('2d')!;
    for (let i = 14; i >= 0; i--)
      strokeWord(
        s,
        word,
        pad + i * k * 0.07,
        pad + rise + i * k * 0.07,
        cap,
        weight + 1.3,
        i ? (town.village ? '#6d1517' : '#7d1f1e') : town.village ? '#fff3df' : '#fff3df',
      );
    strokeWord(s, word, pad, pad + rise, cap, weight + 0.5, town.village ? '#e2a13f' : RED);
    if (!town.village) snowOn(s, ow, oh, k * 0.8);
    c.drawImage(shell, x0, y0);
    for (const g of word.cells ?? word.glyphs) {
      const gw = Math.ceil((g.w + weight + 0.4) * k),
        gh = Math.ceil(cap + rise + (word.cells ? 3 : 0) * k + (weight + 0.4) * k),
        cell = all[n % all.length],
        K = town.scale,
        [x, z] = town.grid[cell].c.map((v) => v * K),
        up = town.land.kind[cell] === 'peak' ? town.land.h[cell] * K : 0,
        tall = (town.look.looks[cell] === 'balloon' ? 3.2 : 1.7) * K;
      const pic = shot({
        w: gw,
        h: gh,
        yaw: (up ? 0 : Math.atan2(x, z)) + (n++ % 2 ? 0.25 : -0.25),
        pitch: 0.34,
        dist: 13 * K,
        target: [x * 0.92, up + tall * 0.78, z * 0.92],
        glass: false,
        bright: 1,
      });
      const m = blank(gw, gh),
        q = m.getContext('2d')!,
        half = (weight / 2 + 0.2) * k;
      strokeWord(
        q,
        (word.cells ? { ...word, text: g.ch } : { glyphs: [{ ...g, x: 0 }] }) as Word,
        half,
        half + rise,
        cap,
        weight,
        '#fff',
      );
      q.globalCompositeOperation = 'source-in';
      q.drawImage(pic, 0, 0, gw, gh);
      c.drawImage(m, x0 + pad + g.x * k - half, y0 + pad - half);
    }
  });
  words(c, t('Greetings from'), cx, B + 138, 112, '#fff3df', { font: HAND, weight: 400, tilt: -0.03 });
  words(c, t('where every day of Advent built something'), cx, H - B - 48, 42, '#d9ebdf', { weight: 400, max: w - 80 });
}

// Chinese and Japanese break between any two characters, though never just before a full stop or just after an opening quote. Everybody else breaks at the spaces.
const HAN = '[\\u2e80-\\u2fff\\u3005-\\u3007\\u3040-\\u9fff\\uf900-\\ufaff\\u{20000}-\\u{3ffff}]',
  OPEN = '[（「『《〈【〔“‘]*',
  SHUT = '[，。、！？：；）」』》〉】〕”’…—～,.!?:;)]*';
const PIECES = new RegExp(`\\s+|${OPEN}${HAN}${SHUT}|(?:(?!${OPEN}${HAN})\\S)+`, 'gu');
export function wrap(c: Ctx2D, text: string, width: number) {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let cur = '',
      gap = '';
    for (const piece of para.match(PIECES) ?? []) {
      if (!piece.trim()) {
        gap = cur && ' ';
        continue;
      }
      const next = cur + gap + piece;
      gap = '';
      if (c.measureText(next).width <= width) {
        cur = next;
        continue;
      }
      if (cur) out.push(cur);
      cur = '';
      for (const ch of piece) {
        if (c.measureText(cur + ch).width > width) {
          out.push(cur);
          cur = '';
        }
        cur += ch;
      }
    }
    out.push(cur);
  }
  return out;
}
// Browsers fetch the handwriting for a letter when they first meet it on the page, but not for a picture, so Vietnamese (and Polish, and Greek) has to be asked for.
// It has no Chinese in it: that comes from another hand, and only when somebody writes some.
// Null when there is nothing to fetch, or else a promise of whether there is something new to write with.
const known = new Set<string>();
export function brush(card: Card) {
  const fresh = [...new Set([card.to, card.from, card.msg, card.way].join(''))].filter(
    (ch) => /[\u0100-\u1fff\u2e80-\u9fff\uf900-\uffef\u{20000}-\u{3ffff}]/u.test(ch) && !known.has(ch),
  );
  if (!fresh.length) return null;
  for (const ch of fresh) known.add(ch);
  const han = fresh.filter((ch) => ch >= '\u2e80').join(''),
    rest = fresh.filter((ch) => ch < '\u2e80').join('');
  return Promise.all(
    [
      rest ? document.fonts.load('20px Mynerve', rest) : [],
      han ? kai().then(() => document.fonts.load(`20px "${KAI}"`, han)) : [],
    ].map((p) =>
      Promise.resolve(p).then(
        (got) => got.length > 0,
        () => false,
      ),
    ),
  ).then((got) => got.includes(true)); // without them, whatever the device has
}

export function drawStamp(
  c: Ctx2D,
  pic: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
  label?: string | null,
  tilt = 0,
) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate(tilt);
  c.translate(-w / 2, -h / 2);
  const n = 9,
    m = Math.round((n * h) / w),
    r = w / n / 3.4,
    sheet = blank(w, h),
    q = sheet.getContext('2d')!;
  q.fillStyle = '#fffdf7';
  q.fillRect(0, 0, w, h);
  q.globalCompositeOperation = 'destination-out';
  const hole = (a: number, b: number) => {
    q.beginPath();
    q.arc(a, b, r, 0, 7);
    q.fill();
  };
  for (let i = 0; i <= n; i++) {
    hole((w * i) / n, 0);
    hole((w * i) / n, h);
  }
  for (let i = 1; i < m; i++) {
    hole(0, (h * i) / m);
    hole(w, (h * i) / m);
  }
  c.shadowColor = '#0004';
  c.shadowBlur = w * 0.05;
  c.shadowOffsetY = w * 0.015;
  c.drawImage(sheet, 0, 0);
  c.shadowColor = 'transparent';
  const b = w * 0.085,
    foot = label ? w * 0.17 : 0;
  c.drawImage(pic, b, b, w - b * 2, h - b * 2 - foot);
  if (label) words(c, label, w / 2, h - b * 0.95, w * 0.105, INK, { max: w - b * 2 });
  c.restore();
}
export function postmark(c: Ctx2D, x: number, y: number, r: number, { name, edition }: Pick<Town, 'name' | 'edition'>) {
  const of = editionOf({ edition }),
    { hour } = of,
    year = of === CHRISTMAS && !trying() ? `${new Date().getFullYear()}` : of.year; // #32 has it say when that edition's day was, whenever the card is opened
  c.save();
  c.translate(x, y);
  c.rotate(-0.16);
  c.globalAlpha = 0.74;
  c.strokeStyle = c.fillStyle = INK;
  c.lineWidth = 4;
  for (const q of [r, r * 0.64]) {
    c.beginPath();
    c.arc(0, 0, q, 0, 7);
    c.stroke();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `700 ${r * 0.33}px ${typeface('')}`;
  c.fillText(hour || t('24 DEC'), 0, -r * 0.14);
  if (hour) c.font = `700 ${r * 0.19}px ${typeface('')}`;
  c.fillText(hour ? t('24 DEC') : year, 0, r * 0.22);
  c.font = `700 ${r * 0.21}px ${typeface(name)}`;
  const s = [...name.toUpperCase()],
    step = Math.min(0.27, 5 / s.length);
  s.forEach((ch, i) => {
    c.save();
    c.rotate((i - (s.length - 1) / 2) * step);
    c.fillText(ch, 0, -r * 0.82);
    c.restore();
  });
  for (let k = 0; k < 5; k++) {
    c.beginPath();
    for (let i = 0; i <= 230; i += 6) c.lineTo(-r - 8 - i, -r * 0.62 + k * r * 0.31 + Math.sin(i / 17) * 8);
    c.stroke();
  }
  c.restore();
}

// How large to write, so that it all goes on the card.
const M = 96,
  SPLIT = 1040,
  ROOM = SPLIT - M - 70,
  AWAY = W - M - SPLIT - 70,
  ruler = () => blank(8, 8).getContext('2d')!;
export function hand(card: Card, c = ruler()) {
  let msg = 74,
    lines;
  do {
    msg -= 2;
    c.font = `400 ${msg}px ${HAND}`;
    lines = wrap(c, card.msg || usualMsg(), ROOM);
  } while (lines.length * msg * 1.42 > 590 && msg > 26);
  const one = (text: string, size: number, max: number) => {
    c.font = `400 ${size}px ${HAND}`;
    return Math.min(size, Math.max(16, (size * max) / (c.measureText(text).width || 1)));
  };
  let way = 52,
    place;
  do {
    way -= 2;
    c.font = `400 ${way}px ${HAND}`;
    place = wrap(c, card.way || usualWay(), AWAY - 8);
  } while (place.length > 2 && way > 20);
  return {
    msg,
    lines,
    way,
    place: place.slice(0, 2),
    from: one(card.from || '', 82, ROOM),
    to: one(card.to || '', 78, AWAY - 8),
  };
}
// Blank, for writing on, or as it arrives: written, stamped and postmarked.
export function drawBack(cv: HTMLCanvasElement, town: Town, card: Card, stamps: Stamp[], blankCard = false) {
  const c = cv.getContext('2d')!;
  cv.width = W;
  cv.height = H;
  paper(c);
  const split = SPLIT;
  c.strokeStyle = '#b9b09b';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(split, 250);
  c.lineTo(split, H - 250);
  c.stroke();
  words(c, town.name.toUpperCase(), M, 136, 40, RED, { align: 'left' });
  if (!blankCard) {
    const { msg: size, lines, from, to } = hand(card, c);
    c.font = `400 ${size}px ${HAND}`;
    c.fillStyle = INK;
    c.textAlign = 'left';
    lines.forEach((l, i) => c.fillText(l, M, 170 + size * 1.25 + i * size * 1.42));
    if (card.from) words(c, card.from, M + 10, 968, from, INK, { align: 'left', font: HAND, weight: 400 });
    words(c, card.to || t('You'), split + 78, 726, to, INK, { align: 'left', font: HAND, weight: 400 });
  }
  const x = split + 70,
    ww = W - M - x;
  if (!blankCard) {
    const { way, place } = hand(card, c);
    place.forEach((l, i) =>
      words(c, l, x + 8, 838 + i * 112, way, INK, { align: 'left', font: HAND, weight: 400, max: ww }),
    );
  }
  c.strokeStyle = '#b9b09b';
  for (const y of [750, 862, 974]) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(W - M, y);
    c.stroke();
  }
  if (!blankCard && stamps[0]) drawStamp(c, stamps[0].pic, W - M - 268, 84, 268, 340, t('NOËL 24'), 0.02);
  if (!blankCard) postmark(c, W - M - 312, 350, 104, town);
  // every other wonder in the town, as a little sheet of stamps
  const rest = stamps.slice(1, 9),
    sw = Math.min(112, (split - M - 60) / Math.max(rest.length, 1) - 10);
  rest.forEach((s, i) =>
    drawStamp(c, s.pic, M + i * (sw + 10), H - 62 - sw * 1.27, sw, sw * 1.27, null, Math.sin(i * 7) * 0.03),
  );
  const n = [0, 0, 0, 0, 0];
  town.taps.forEach(([, m]) => n[m]++);
  words(c, tally().made(...(n as [number, number, number, number, number])), W - M, 1080, 30, '#6b7a74', {
    align: 'right',
    weight: 400,
    max: 700,
  });
  words(c, tally().found(town.found.size, wondersOf(town.edition).length), W - M, 1122, 30, '#6b7a74', {
    align: 'right',
    weight: 400,
    max: 700,
  });
  grain(c, 0.07);
}
