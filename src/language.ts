// In other words: everything printed changes with the language. What is written on the card does not, whether by hand or by the dice.
import { speak, lang, fetchFont, ribbon, LANGS, LOGO, SIGN, CODES } from './words.ts';
import { drawWord } from './letters.ts';
import { $, play, gfx, world, game, store, wide, turned } from './game.ts';
import { eye } from './camera.ts';
import { count } from './screen.ts';
import { front } from './pictures.ts';
import { backside, ink, turn } from './postcard.ts';
import { openBinder } from './collection.ts';
import type { Lang } from './words.ts';

export function logo() {
  const cv = $('logo'),
    k = 2,
    w = 560 * k;
  cv.width = w;
  cv.height = 372 * k;
  const c = cv.getContext('2d')!,
    mid = !wide(),
    x = (width: number) => (mid ? w / 2 : width / 2 + 26 * k);
  const line = (text: string, y: number, h: number, fill: string, shade: string) => {
    const probe = drawWord(document.createElement('canvas').getContext('2d')!, text, 0, 0, h * k, {
      snow: false,
      maxWidth: w - 60 * k,
      font: SIGN[lang],
    });
    drawWord(c, text, x(probe.w), y * k, h * k, { fill, shade, maxWidth: w - 60 * k, font: SIGN[lang] });
  };
  [
    ['#c5382c', '#6f1a1c'],
    ['#e2a13f', '#7d4c14'],
    ['#2f7f63', '#123f33'],
  ].forEach((ink, i) => LOGO[lang][i] && line(...LOGO[lang][i]!, ...(ink as [string, string])));
  const own = ribbon();
  if (own) band(c, own, k, mid);
}
// The name of the edition, on a ribbon under the game's own.
function band(c: CanvasRenderingContext2D, text: string, k: number, mid: boolean) {
  const y = 328 * k,
    h = 52 * k;
  c.save();
  c.font = `800 ${29 * k}px ${SIGN[lang] ?? '"Averia Serif Libre", Georgia, serif'}`;
  const w = Math.min(c.measureText(text).width, 440 * k) + 46 * k,
    x = mid ? c.canvas.width / 2 : w / 2 + 44 * k;
  for (const s of [-1, 1]) {
    c.fillStyle = '#7c1517';
    c.beginPath();
    c.moveTo(x + s * (w / 2 - 14 * k), y - h / 2 + 9 * k);
    c.lineTo(x + s * (w / 2 + 28 * k), y - h / 2 + 9 * k);
    c.lineTo(x + s * (w / 2 + 14 * k), y + 9 * k);
    c.lineTo(x + s * (w / 2 + 28 * k), y + h / 2 + 9 * k);
    c.lineTo(x + s * (w / 2 - 14 * k), y + h / 2 + 9 * k);
    c.fill();
  }
  c.fillStyle = '#c5281f';
  c.fillRect(x - w / 2, y - h / 2, w, h);
  c.strokeStyle = '#f0c25a';
  c.lineWidth = 2 * k;
  c.strokeRect(x - w / 2 + 5 * k, y - h / 2 + 5 * k, w - 10 * k, h - 10 * k);
  c.fillStyle = '#ffe3a0';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + 2 * k, 440 * k);
  c.restore();
}
export let dated = false; // the pictures on the card are in another language than they should be
export function tongue(l: Lang) {
  if (l !== lang) {
    speak(l);
    store.set('lang', l);
    const q = new URLSearchParams(location.search);
    q.set('lang', CODES[l]); // and whatever else was asked for stays
    history.replaceState(null, '', `?${q}${location.hash}`);
    play('click', 0.6);
  }
  for (const b of $('lang').children as unknown as Iterable<HTMLElement>) {
    const on = b.dataset.lang === l;
    b.setAttribute('aria-checked', on as unknown as string);
    b.tabIndex = on ? 0 : -1;
  }
  signs();
  fetchFont().then(() => l === lang && signs());
}
export function signs() {
  // the words that are drawn: once at once, and once more when the letters for them have come
  logo();
  world.table.line = null;
  count();
  dated = true;
  reprint();
  if (game.held === 'binder') openBinder();
  if (game.held === 'card') {
    backside();
    if (!game.gift) ink();
    turn(game.face);
  }
}
export function reprint() {
  if (!dated || !['title', 'finale'].includes(game.state)) return;
  dated = false;
  if (!Object.keys(game.fronts).length) return;
  game.fronts = {};
  world.table.picture(front(game.message.pic));
  gfx.draw(world.scene({ yaw: eye().yaw }), eye());
} // not while the town is only half there

export function setUpLanguage() {
  turned.then = () => {
    signs();
    fetchFont().then(signs);
  };
  $('lang').onclick = (e) => {
    const b = (e.target as Element).closest('button');
    if (b) tongue(b.dataset.lang as Lang);
  };
  $('lang').onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const all = Object.keys(LANGS) as Lang[];
    tongue(all[(all.indexOf(lang) + d + all.length) % all.length]);
    $('lang').querySelector<HTMLElement>('[aria-checked="true"]')!.focus();
  };
}
