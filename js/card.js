// The postcard: two fronts and a back, all made from the town that was actually built.
import { drawWord, layout, strokeWord, snowOn } from './letters.js';
import { WONDERS } from './town.js';

export const W = 1800, H = 1200;
export const DEFAULT_MSG = 'I built you a town for Christmas. Come and visit whenever you like. Bring a scarf.';
const HAND = '"Mynerve", "Segoe Print", "Bradley Hand", cursive', TEXT = '"Averia Serif Libre", Georgia, serif';
const PAPER = '#fbf5e9', INK = '#29423f', RED = '#b8362b';
const blank = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

function paper(c) {
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
}
function grain(c, amount = 0.05) {
  const t = blank(256, 256), g = t.getContext('2d'), d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); c.save(); c.globalAlpha = amount; c.globalCompositeOperation = 'multiply'; c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, W, H); c.restore();
}
const words = (c, text, x, y, size, col, { align = 'center', font = TEXT, weight = 700, max = 1e4, tilt = 0 } = {}) => {
  c.save(); c.translate(x, y); c.rotate(tilt); c.textAlign = align; c.fillStyle = col;
  do { c.font = `${weight} ${size}px ${font}`; size -= 2; } while (c.measureText(text).width > max && size > 14);
  c.fillText(text, 0, 0); c.restore();
};

// shot({ w, h, ...camera }) renders the live globe and returns a canvas.
export function drawFront(cv, town, shot, style) {
  const c = cv.getContext('2d'), B = 46; cv.width = W; cv.height = H; paper(c);
  const w = W - B * 2, h = H - B * 2;
  c.save(); c.beginPath(); c.roundRect(B, B, w, h, 10); c.clip();
  if (style === 'letters') bigLetters(c, town, shot, B, w, h);
  else {
    c.drawImage(shot({ w, h, yaw: 0, pitch: 0.36, dist: 53, target: [0, 3.9, 0], shift: [0, 0.13] }), B, B);
    const g = c.createLinearGradient(0, H * 0.62, 0, H); g.addColorStop(0, '#0000'); g.addColorStop(1, '#04100fcc'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    words(c, 'Greetings from', B + 56, B + 122, 80, '#fff3df', { align: 'left', font: HAND, weight: 400, tilt: -0.05 });
    drawWord(c, town.name, W / 2, H - B - 258, 180, { maxWidth: w - 180 });
  }
  c.restore();
  words(c, `${plural(town.found.size, 'wonder')}, ${plural(town.population, 'soul')}, 24 days`, W / 2, H - 15, 25, '#6b7a74', { weight: 400 });
  grain(c);
}

// The big-letter postcard of the 1930s, with a window into the town in every letter.
function bigLetters(c, town, shot, B, w, h) {
  const cx = W / 2, cy = H * 0.56, rays = 28;
  c.fillStyle = '#1f5a50'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a6d5f';
  for (let i = 0; i < rays; i += 2) { const a = (i / rays) * Math.PI * 2, b = ((i + 1) / rays) * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 2000, cy + Math.sin(a) * 2000); c.lineTo(cx + Math.cos(b) * 2000, cy + Math.sin(b) * 2000); c.fill(); }
  let seed = town.seed; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.5})`; c.beginPath(); c.arc(rnd() * W, rnd() * H, 2 + rnd() * 6, 0, 7); c.fill(); }
  const spots = [...town.found].filter(([id]) => id !== 'sleigh').map(([, cell]) => cell), all = [...new Set([...spots, ...town.look.homes])];
  const weight = 3.9, top = B + 196, room = h - 196 - 110; let n = 0;
  town.syllables.forEach((text, line) => { // the names are two short words, so they stack
    const word = layout(text), cap = Math.min(room / 2 - 96, ((w - 150) / (word.width + weight + 1.6)) * 10), k = cap / 10;
    const pad = k * 4, ow = word.width * k + pad * 2, oh = cap + pad * 2, x0 = cx - ow / 2, y0 = top + (room / 2) * (line + 0.5) - oh / 2;
    const shell = blank(ow, oh), s = shell.getContext('2d');
    for (let i = 14; i >= 0; i--) strokeWord(s, word, pad + i * k * 0.07, pad + i * k * 0.07, cap, weight + 1.3, i ? '#7d1f1e' : '#fff3df');
    strokeWord(s, word, pad, pad, cap, weight + 0.5, RED); snowOn(s, ow, oh, k * 0.8);
    c.drawImage(shell, x0, y0);
    for (const g of word.glyphs) {
      const gw = Math.ceil((g.w + weight + 0.4) * k), gh = Math.ceil(cap + (weight + 0.4) * k), cell = all[n % all.length], K = town.scale, [x, z] = town.grid[cell].c.map((v) => v * K), up = town.land.kind[cell] === 'peak' ? town.land.h[cell] * K : 0, tall = (town.look.looks[cell] === 'balloon' ? 3.2 : 1.7) * K;
      const pic = shot({ w: gw, h: gh, yaw: (up ? 0 : Math.atan2(x, z)) + (n++ % 2 ? 0.25 : -0.25), pitch: 0.34, dist: 13 * K, target: [x * 0.92, up + tall * 0.78, z * 0.92], glass: false, bright: 1 });
      const m = blank(gw, gh), q = m.getContext('2d'), half = (weight / 2 + 0.2) * k;
      strokeWord(q, { glyphs: [{ ...g, x: 0 }] }, half, half, cap, weight, '#fff'); q.globalCompositeOperation = 'source-in'; q.drawImage(pic, 0, 0, gw, gh);
      c.drawImage(m, x0 + pad + g.x * k - half, y0 + pad - half);
    }
  });
  words(c, 'Greetings from', cx, B + 138, 112, '#fff3df', { font: HAND, weight: 400, tilt: -0.03 });
  words(c, 'where every day of Advent built something', cx, H - B - 48, 42, '#d9ebdf', { font: TEXT, weight: 400 });
}

function wrap(c, text, width) {
  const out = [];
  for (const para of text.split('\n')) {
    let cur = '';
    for (const word of para.split(/\s+/)) {
      const next = cur ? `${cur} ${word}` : word;
      if (c.measureText(next).width <= width) { cur = next; continue; }
      if (cur) out.push(cur);
      cur = '';
      for (const ch of word) { if (c.measureText(cur + ch).width > width) { out.push(cur); cur = ''; } cur += ch; }
    }
    out.push(cur);
  }
  return out;
}

export function drawStamp(c, pic, x, y, w, h, label, tilt = 0) {
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(tilt); c.translate(-w / 2, -h / 2);
  const n = 9, m = Math.round((n * h) / w), r = w / n / 3.4, sheet = blank(w, h), q = sheet.getContext('2d');
  q.fillStyle = '#fffdf7'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out';
  const hole = (a, b) => { q.beginPath(); q.arc(a, b, r, 0, 7); q.fill(); };
  for (let i = 0; i <= n; i++) { hole((w * i) / n, 0); hole((w * i) / n, h); }
  for (let i = 1; i < m; i++) { hole(0, (h * i) / m); hole(w, (h * i) / m); }
  c.shadowColor = '#0004'; c.shadowBlur = w * 0.05; c.shadowOffsetY = w * 0.015; c.drawImage(sheet, 0, 0); c.shadowColor = 'transparent';
  const b = w * 0.085, foot = label ? w * 0.17 : 0; c.drawImage(pic, b, b, w - b * 2, h - b * 2 - foot);
  if (label) words(c, label, w / 2, h - b * 0.95, w * 0.105, INK, { max: w - b * 2 });
  c.restore();
}
function postmark(c, x, y, r, name) {
  c.save(); c.translate(x, y); c.rotate(-0.16); c.globalAlpha = 0.74; c.strokeStyle = c.fillStyle = INK; c.lineWidth = 4;
  for (const q of [r, r * 0.64]) { c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${r * 0.33}px ${TEXT}`; c.fillText('24 DEC', 0, -r * 0.14); c.fillText(String(new Date().getFullYear()), 0, r * 0.22);
  c.font = `700 ${r * 0.21}px ${TEXT}`; const s = [...name.toUpperCase()], step = Math.min(0.27, 5 / s.length);
  s.forEach((ch, i) => { c.save(); c.rotate((i - (s.length - 1) / 2) * step); c.fillText(ch, 0, -r * 0.82); c.restore(); });
  for (let k = 0; k < 5; k++) { c.beginPath(); for (let i = 0; i <= 230; i += 6) c.lineTo(-r - 8 - i, -r * 0.62 + k * r * 0.31 + Math.sin(i / 17) * 8); c.stroke(); }
  c.restore();
}

export function drawBack(cv, town, card, stamps) {
  const c = cv.getContext('2d'); cv.width = W; cv.height = H; paper(c);
  const M = 96, split = 1040;
  c.strokeStyle = '#b9b09b'; c.lineWidth = 3; c.beginPath(); c.moveTo(split, 250); c.lineTo(split, H - 250); c.stroke();
  words(c, town.name.toUpperCase(), M, 136, 40, RED, { align: 'left' });
  c.fillStyle = INK; c.textAlign = 'left';
  let size = 74, lines; const box = { w: split - M - 70, h: 680 };
  do { size -= 2; c.font = `400 ${size}px ${HAND}`; lines = wrap(c, card.msg || DEFAULT_MSG, box.w); } while (lines.length * size * 1.42 > box.h && size > 26);
  lines.forEach((l, i) => c.fillText(l, M, 170 + size * 1.25 + i * size * 1.42));
  if (card.from) words(c, card.from, M + 10, 968, 82, RED, { align: 'left', font: HAND, weight: 400, max: box.w });
  const x = split + 70, ww = W - M - x;
  words(c, card.to || 'You', x + 8, 726, 78, INK, { align: 'left', font: HAND, weight: 400, max: ww });
  words(c, 'wherever you are tonight', x + 8, 838, 50, INK, { align: 'left', font: HAND, weight: 400, max: ww });
  words(c, 'by sleigh', x + 8, 950, 50, INK, { align: 'left', font: HAND, weight: 400, max: ww });
  c.strokeStyle = '#b9b09b'; for (const y of [750, 862, 974]) { c.beginPath(); c.moveTo(x, y); c.lineTo(W - M, y); c.stroke(); }
  if (stamps[0]) drawStamp(c, stamps[0].pic, W - M - 268, 84, 268, 340, 'NOËL 24', 0.02);
  postmark(c, W - M - 372, 330, 104, town.name);
  // every other wonder in the town, as a little sheet of stamps
  const rest = stamps.slice(1, 9), sw = Math.min(112, (split - M - 60) / Math.max(rest.length, 1) - 10);
  rest.forEach((s, i) => drawStamp(c, s.pic, M + i * (sw + 10), H - 62 - sw * 1.27, sw, sw * 1.27, null, Math.sin(i * 7) * 0.03));
  const n = [0, 0, 0, 0, 0]; town.taps.forEach(([, m]) => n[m]++);
  words(c, `Made of ${plural(n[0], 'house')}, ${plural(n[1], 'pine')}, ${plural(n[2], 'piece')} of ice${town.edition === 1 ? ' and' : ','} ${plural(n[3], 'light')}${n[4] ? ` and ${plural(n[4], 'length')} of track` : ''}.`, W - M, 1080, 30, '#6b7a74', { align: 'right', weight: 400, max: 700 });
  words(c, `${town.found.size} of ${WONDERS.length} wonders found. Silent Night arranged by the town.`, W - M, 1122, 30, '#6b7a74', { align: 'right', weight: 400, max: 700 });
  grain(c, 0.07);
}
