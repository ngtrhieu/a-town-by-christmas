// A hand-drawn alphabet: one line per stroke on a ten-unit body, drawn fat, and snowed on.
interface Glyph {
  ch: string;
  x: number;
  w: number;
  path: Path2D;
}
// A line of lettering, on a body ten units high. `text`, `font` and `base` are there when it is set in a font.
export interface Word {
  glyphs: Glyph[];
  width: number;
  text?: string;
  font?: (h: number) => string;
  base?: number;
  rise?: number;
  cells?: { ch: string; x: number; w: number }[];
}
export interface WordStyle {
  fill?: string | CanvasGradient;
  shade?: string;
  edge?: string;
  snow?: boolean;
  maxWidth?: number;
  weight?: number;
  font?: string;
}
type Ctx2D = CanvasRenderingContext2D;

const GLYPHS: Record<string, [width: number, path: string]> = {
  A: [8, 'M0 10L4 0L8 10M1.5 6.8H6.5'],
  B: [6.6, 'M0 0V10H3.9A2.7 2.7 0 0 0 3.9 4.6H0M0 0H3.5A2.3 2.3 0 0 1 3.5 4.6'],
  C: [7.6, 'M7.6 2A4.6 5 0 1 0 7.6 8'],
  D: [7.6, 'M0 0V10H2.6A5 5 0 0 0 2.6 0Z'],
  E: [5.8, 'M5.8 0H0V10H5.8M0 4.8H4.8'],
  F: [5.6, 'M5.6 0H0V10M0 4.8H4.6'],
  G: [8.6, 'M6.9 .9A4.7 5 0 1 0 8.600 6.700H5.600'],
  H: [7, 'M0 0V10M7 0V10M0 4.8H7'],
  I: [0, 'M0 0V10'],
  J: [5, 'M5 0V7A2.5 3 0 0 1 0 7'],
  K: [6.8, 'M0 0V10M6.4 0L0 6M2.4 3.9L6.8 10'],
  L: [5.4, 'M0 0V10H5.4'],
  M: [9, 'M0 10V0L4.5 6.5L9 0V10'],
  N: [7, 'M0 10V0L7 10V0'],
  O: [9.2, 'M4.6 0A4.6 5 0 1 0 4.6 10A4.6 5 0 1 0 4.6 0Z'],
  P: [6.5, 'M0 10V0H3.7A2.8 2.8 0 0 1 3.7 5.6H0'],
  Q: [9.2, 'M4.6 0A4.6 5 0 1 0 4.6 10A4.6 5 0 1 0 4.6 0ZM5.6 7L9 10.4'],
  R: [6.7, 'M0 10V0H3.7A2.8 2.8 0 0 1 3.7 5.6H0M3.3 5.6L6.7 10'],
  S: [
    6.6,
    'M6.3 1.7C5.5 .5 4.5 0 3.4 0C1.6 0 .4 1 .4 2.5C.4 5.7 6.6 4.2 6.6 7.4C6.6 9 5.3 10 3.4 10C1.9 10 .7 9.4 0 8.2',
  ],
  T: [7, 'M0 0H7M3.5 0V10'],
  U: [7, 'M0 0V6.5A3.5 3.5 0 0 0 7 6.5V0'],
  V: [8, 'M0 0L4 10L8 0'],
  W: [12, 'M0 0L3 10L6 2L9 10L12 0'],
  X: [7, 'M0 0L7 10M7 0L0 10'],
  Y: [7.6, 'M0 0L3.8 5L7.6 0M3.8 5V10'],
  Z: [6.8, 'M0 0H6.6L0 10H6.8'],
  "'": [0, 'M0 0V2.4'],
  '’': [0, 'M0 0V2.4'],
  '-': [3.2, 'M0 5.4H3.2'],
  '.': [0, 'M0 9.95V10'],
  '!': [0, 'M0 0V6.2M0 9.95V10'],
};
const GAP = 4.1,
  SPACE = 4.6;

// Whatever the alphabet above cannot spell is set in a font, sized to stand as tall as the letters would.
export function layout(text: string, font?: string): Word {
  if (font && [...text.toUpperCase()].some((ch) => ch !== ' ' && !GLYPHS[ch])) {
    const c = canvas(1, 1).getContext('2d')!;
    c.font = `800 100px ${font}`;
    const tall = c.measureText(/[\u2e80-\u9fff]/.test(text) ? text : 'H'),
      up = tall.actualBoundingBoxAscent,
      k = 10 / (up + (text > '\u2e80' ? tall.actualBoundingBoxDescent : 0));
    let sofar = '';
    const cells = [...text]
      .map((ch) => {
        const x = c.measureText(sofar).width * k;
        sofar += ch;
        return { ch, x, w: c.measureText(sofar).width * k - x };
      })
      .filter((q) => q.ch.trim());
    return {
      text,
      font: (h) => `800 ${h * k * 10}px ${font}`,
      base: (up * k) / 10,
      rise: 0.4,
      glyphs: [],
      cells,
      width: c.measureText(text).width * k,
    }; // capitals with accents on them stand taller
  }
  let x = 0;
  const out: Glyph[] = [];
  for (const ch of text.toUpperCase()) {
    if (ch === ' ') {
      x += SPACE;
      continue;
    }
    const g = GLYPHS[ch];
    if (!g) continue;
    out.push({ ch, x, w: g[0], path: new Path2D(g[1]) });
    x += g[0] + GAP;
  }
  return { glyphs: out, width: Math.max(0, x - GAP) };
}
const canvas = (w: number, h: number) =>
  Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });

// The letters alone, as a one-colour mask. h is the cap height in pixels; pad leaves room for the stroke.
export function strokeWord(
  c: Ctx2D,
  word: Word,
  x: number,
  y: number,
  h: number,
  width: number,
  style: string | CanvasGradient,
) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = style;
  const k = h / 10;
  if (word.text) {
    c.font = word.font!(h);
    c.fillStyle = style;
    c.lineWidth = (width - 2.3) * k;
    if (width > 2.3) c.strokeText(word.text, x, y + word.base! * h);
    if (width > 1) c.fillText(word.text, x, y + word.base! * h);
  }
  for (const g of word.glyphs) {
    c.save();
    c.translate(x + g.x * k, y);
    c.scale(k, k);
    c.lineWidth = width;
    c.stroke(g.path);
    c.restore();
  }
  c.restore();
}

export function drawWord(
  c: Ctx2D,
  text: string,
  cx: number,
  y: number,
  h: number,
  {
    fill = '#c5382c',
    shade = '#6f1a1c',
    edge = '#fff3df',
    snow = true,
    maxWidth = Infinity,
    weight = 2.7,
    font,
  }: WordStyle = {},
) {
  const word = layout(text, font);
  h = Math.min(h, (maxWidth / (word.width + 5)) * 10);
  const k = h / 10,
    pad = h * 0.45,
    rise = h * (word.rise ?? 0),
    W = word.width * k + pad * 2,
    H = h + pad * 2.2 + rise,
    off = canvas(W, H),
    o = off.getContext('2d')!;
  for (let i = 8; i >= 0; i--)
    strokeWord(o, word, pad + i * k * 0.075, pad + rise + i * k * 0.13, h, weight + 1.15, i ? shade : edge);
  strokeWord(o, word, pad, pad + rise, h, weight, fill);
  o.save();
  o.globalAlpha = 0.3;
  strokeWord(o, word, pad - k * 0.35, pad + rise - k * 0.4, h, weight * 0.14, '#fff');
  o.restore();
  if (snow) snowOn(o, W, H, k);
  c.drawImage(off, cx - W / 2, y - pad - rise);
  return { w: W - pad * 2, h };
}

// Find every ledge that faces the sky and pile snow on it.
export function snowOn(o: Ctx2D, W: number, H: number, k: number) {
  const w = Math.ceil(W),
    h = Math.ceil(H),
    a = o.getImageData(0, 0, w, h).data,
    step = Math.max(1, Math.round(k * 0.22)),
    need = Math.round(k * 1.6);
  const on = (x: number, y: number) => y >= 0 && y < h && a[(y * w + x) * 4 + 3] > 120,
    runs: [number, number][] = [];
  for (let x = 0; x < w; x += step)
    for (let y = 1; y < h; y++)
      if (on(x, y) && !on(x, y - 1)) {
        let clear = true;
        for (let j = 1; j <= need && clear; j++) clear = !on(x, y - j);
        if (clear) runs.push([x, y]);
      }
  const steep = (x: number, y: number) => {
    const s = step * 3,
      find = (q: number) => {
        for (let j = -4 * s; j < 4 * s; j++)
          if (on(Math.min(w - 1, Math.max(0, q)), y + j) && !on(Math.min(w - 1, Math.max(0, q)), y + j - 1)) return j;
        return 99 * s;
      };
    return Math.min(Math.abs(find(x - s)), Math.abs(find(x + s))) / s;
  };
  const wob = (x: number) => 0.5 + 0.5 * Math.sin((x / k) * 1.7) * Math.sin((x / k) * 0.63 + 2);
  const blobs = runs
    .map(([x, y]): [number, number, number] | null => {
      const s = steep(x, y);
      return s > 1.5 ? null : [x, y, k * (0.62 + 0.42 * wob(x)) * (1 - s * 0.45)];
    })
    .filter(Boolean) as [number, number, number][];
  o.fillStyle = '#b9cfe6';
  for (const [x, y, r] of blobs) {
    o.beginPath();
    o.arc(x, y + r * 0.22, r, 0, 7);
    o.fill();
  }
  o.fillStyle = '#ffffff';
  for (const [x, y, r] of blobs) {
    o.beginPath();
    o.arc(x, y - r * 0.08, r * 0.96, 0, 7);
    o.fill();
  }
}
