// The stamp binder, open in your hands: six stamps to a page. There are no buttons beside it. A page turns
// by its curled corner, or follows your finger, and bends as paper does. A tap on the table puts it down.
import { t, typeface } from './words.js';
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const STRIPS = 12, swing = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) * 180; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// list: [{ name, hint, pic: canvas | url | null, old: found, but in another globe }]
export class Binder {
  constructor(root) {
    this.root = root; this.at = 0; this.book = root.querySelector('#book'); this.no = root.querySelector('#leafno'); this.left = root.querySelector('#left'); this.right = root.querySelector('#right'); this.busy = false;
    this.book.addEventListener('click', (e) => { const c = e.target.closest('.corner'); if (this.dragged) { this.dragged = false; return; } if (c) this.go(+c.dataset.d); else if (e.target.closest('.page') && this.step === 2) this.go(e.target.closest('#left') ? -1 : 1); });
    this.key = (e) => { const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); this.go(d); } };
    this.book.addEventListener('pointerdown', (e) => { this.dragged = false; if (e.isPrimary && !e.button && !this.busy && !this.closed && e.target.closest('.page')) this.grip = { x: e.clientX, y: e.clientY, id: e.pointerId, d: 0 }; });
    addEventListener('pointermove', (e) => this.pull(e)); for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => this.release(e));
  }
  get step() { return matchMedia('(max-width: 760px), (max-aspect-ratio: 1)').matches ? 1 : 2; }
  get pages() { return Math.max(1, Math.ceil(this.list.length / 6)); }
  can(d) { const to = this.at + d * this.step; return to >= 0 && to < this.pages; }
  open(list, title) { this.list = list; this.title = title; this.at = Math.min(this.at, this.pages - 1); this.at -= this.at % this.step; this.busy = this.closed = false; this.grip = null; this.lay(); }
  close() { // put down in the middle of turning a page: the page drops back where it came from
    this.closed = true; this.grip = null; if (!this.leaf) return; if (calm()) { this.busy = false; this.lay(); } else this.settle(this.d, this.f, false, 160);
  }

  page(i) {
    const p = make('div', 'page'); if (i < 0 || i >= this.pages) return p; const top = make('h3', '', i % 2 ? '' : this.title); top.style.fontFamily = typeface(this.title); p.append(top); const ol = make('ol');
    this.list.slice(i * 6, i * 6 + 6).forEach((w, k) => { const li = make('li'), name = make('b'); if (w.pic) { const img = typeof w.pic === 'string' ? Object.assign(new Image(), { src: w.pic, alt: '', draggable: false }) : w.pic; if (img.tagName === 'CANVAS') { const c = make('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); li.append(c); } else li.append(img); li.firstChild.style.rotate = `${Math.sin((i * 6 + k) * 7) * 2.6}deg`; } else li.append(make('i', '', '?')); if (w.old) li.className = 'old'; name.textContent = w.pic ? w.name : ''; li.append(make('p', '', name, w.hint)); ol.append(li); });
    p.append(ol, make('span', 'folio', `${i + 1}`)); return p;
  }
  // A page as it lies in the open book: with a corner to turn it by, if there is somewhere to turn to. `at` is the first page of the spread.
  leafed(i, at) {
    const p = this.page(i), two = this.step === 2; if (at > 0 && (!two || i === at)) p.append(this.corner(-1)); if (at + this.step < this.pages && (!two || i > at)) p.append(this.corner(1)); return p;
  }
  corner(d) { const b = make('button', `corner ${d > 0 ? 'fore' : 'aft'}`); b.type = 'button'; b.dataset.d = d; b.setAttribute('aria-label', t(d > 0 ? 'Turn to the next page' : 'Turn back a page')); return b; }
  lay() {
    const two = this.step === 2, last = Math.min(this.pages, this.at + this.step), had = document.activeElement?.dataset?.d ?? this.had; this.had = null; this.leaf = null; this.book.querySelector('.leaf')?.remove(); this.book.classList.toggle('two', two);
    const l = two ? this.leafed(this.at, this.at) : make('div', 'page'), r = this.leafed(two ? this.at + 1 : this.at, this.at);
    this.left.replaceChildren(l); this.right.replaceChildren(r); this.no.textContent = two && last > this.at + 1 ? t('Pages {a} and {b} of {n}', { a: this.at + 1, b: last, n: this.pages }) : t('Page {a} of {n}', { a: this.at + 1, n: this.pages });
    if (had) this.book.querySelector(`.corner[data-d="${had}"]`)?.focus({ preventScroll: true });
  }

  // One leaf, printed on both sides, over what will be seen once it has turned. It is cut into upright
  // strips, each hinged on the one before, so that the whole sheet can curve.
  lift(d) {
    const two = this.step === 2, from = this.at, to = from + d * this.step, leaf = make('div', 'leaf'), low = Math.min(from, to), high = Math.max(from, to), front = this.leafed(two ? low + 1 : low, low), back = two ? this.leafed(high, high) : make('div', 'page'); back.classList.add('verso'); this.had = document.activeElement?.dataset?.d;
    const copy = (p) => { const q = p.cloneNode(true), was = p.querySelectorAll('canvas'); q.querySelectorAll('canvas').forEach((c, i) => c.getContext('2d').drawImage(was[i], 0, 0)); return q; };
    this.strips = []; let on = leaf; for (let k = 0; k < STRIPS; k++) { const faces = [front, back].map((p, side) => { const f = make('div', side ? 'slice under' : 'slice', copy(p)); f.style.setProperty('--k', side ? STRIPS - 1 - k : k); return f; }), strip = make('div', 'strip', ...faces); on.append(strip); this.strips.push(strip); on = strip; }
    if (two) this.left.replaceChildren(this.leafed(low, low)); this.right.replaceChildren(this.leafed(two ? high + 1 : high, high));
    this.book.append(leaf); this.leaf = leaf; this.bend(d, 0);
  }
  bend(d, f) { this.d = d; this.f = f; // the outer edge is what you hold, so it goes first, and the spine comes after
    const tip = swing(f / 0.78), base = swing((f - 0.22) / 0.78), at = (u) => { const a = base + (tip - base) * u; return d > 0 ? a : 180 - a; }, dim = (u) => (1 - Math.abs(Math.cos(at(u) * Math.PI / 180))) * 0.34; let was = 0;
    this.strips.forEach((s, k) => { const a = at((k + 0.5) / STRIPS); s.style.transform = `rotateY(${was - a}deg)`; was = a; s.style.setProperty('--a', dim(k / STRIPS)); s.style.setProperty('--b', dim((k + 1) / STRIPS)); });
  }
  settle(d, f, on, quick) { // let go: the leaf falls to whichever side it was going
    this.busy = true; const t0 = performance.now(), ms = quick ?? 150 + 750 * Math.abs((on ? 1 : 0) - f), mine = this.falling = {};
    const fall = (now) => { if (this.falling !== mine || !this.leaf) return; const u = Math.min(1, Math.max(0, now - t0) / ms); this.bend(d, f + ((on ? 1 : 0) - f) * u); if (u < 1) requestAnimationFrame(fall); else { if (on) this.at += d * this.step; this.busy = false; this.lay(); } };
    requestAnimationFrame(fall);
  }
  go(d) {
    if (this.closed || this.busy || this.leaf || !this.can(d)) return; this.onturn?.();
    if (calm()) { this.at += d * this.step; this.lay(); return; } this.lift(d); this.settle(d, 0, true);
  }
  pull(e) {
    const g = this.grip; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x;
    if (!g.d) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.d = dx < 0 ? 1 : -1; this.dragged = true; g.wide = this.right.clientWidth * (this.step === 2 ? 1.7 : 0.95); g.free = this.can(g.d); if (g.free) { this.onturn?.(); this.lift(g.d); } }
    g.f = Math.min(1, Math.max(0, -dx * g.d / g.wide)); g.v = g.f - (g.was ?? 0); g.was = g.f; if (g.free) this.bend(g.d, g.f);
  }
  release(e) {
    const g = this.grip; if (!g || e.pointerId !== g.id) return; this.grip = null; if (!g.d) return; const on = e.type === 'pointerup' && (g.f > 0.4 || (g.f > 0.06 && g.v > 0.012)); setTimeout(() => (this.dragged = false), 50);
    if (g.free) this.settle(g.d, g.f, on);
  }
}
