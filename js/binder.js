// The stamp binder, open in your hands: six stamps to a page. There are no buttons beside it. A page turns
// by its curled corner, or follows your finger, and bends as paper does. A stamp can be taken out and looked at.
// A tap on the table puts it all down.
import { t, typeface } from './words.js';
import { Pinch } from './pinch.js';
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const STRIPS = 12, swing = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) * 180; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// list: [{ name, hint, pic: canvas | url | null, old: found, but in another globe, when: a short date, notes: [when and where it was collected] }]
export class Binder {
  constructor(root) {
    this.root = root; this.at = 0; this.book = root.querySelector('#book'); this.no = root.querySelector('#leafno'); this.left = root.querySelector('#left'); this.right = root.querySelector('#right'); this.busy = false;
    this.on = null; this.held = null; this.book.addEventListener('focusin', (e) => { const li = e.target.closest('li'); if (li) this.on = +li.dataset.k; });
    this.book.addEventListener('click', (e) => { const c = e.target.closest('.corner'), got = e.target.closest('li.got'); if (this.dragged) { this.dragged = false; return; } if (c) this.go(+c.dataset.d); else if (got) this.hold(+got.dataset.k); else if (e.target.closest('.page') && this.step === 2) this.go(e.target.closest('#left') ? -1 : 1); });
    this.zoom = new Pinch(root, { most: 3, thing: () => (this.held && !this.held.going ? this.held.stamp : null), show: (el, z, x, y, b, now) => { // only a stamp that was taken out comes closer: the book stays as it is
      el.style.transition = z === 1 && !now && !calm() ? 'scale .25s, translate .25s' : 'none'; el.style.scale = z === 1 ? '' : z; el.style.translate = z === 1 ? '' : `${x}px ${y}px`; el.parentNode?.classList.toggle('close', z > 1); } });
    this.key = (e) => { // left and right go from stamp to stamp, and over the page after the last; Space takes one out, and puts it back
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], leaf = { PageDown: 1, PageUp: -1 }[e.key];
      if ([' ', 'Enter'].includes(e.key)) { if (!this.held && e.target.closest?.('button')) return; e.preventDefault(); if (e.repeat) return; if (this.held) this.drop(); else if (this.on !== null) this.hold(this.on); }
      else if (d || leaf) { e.preventDefault(); if (d) this.move(d); else this.go(leaf); }
    };
    this.book.addEventListener('pointerdown', (e) => { if (!e.isPrimary) { const g = this.grip; this.grip = null; if (g?.d && g.free) this.settle(g.d, g.f, false); this.dragged = true; return; } this.dragged = false; // a second finger lets go of the page
      if (e.isPrimary && !e.button && !this.busy && !this.closed && e.target.closest('.page')) this.grip = { x: e.clientX, y: e.clientY, id: e.pointerId, d: 0 }; });
    addEventListener('pointermove', (e) => this.pull(e)); for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => this.release(e));
  }
  get step() { return matchMedia('(max-width: 760px), (max-aspect-ratio: 1)').matches ? 1 : 2; }
  get pages() { return Math.max(1, Math.ceil(this.list.length / 6)); }
  can(d) { const to = this.at + d * this.step; return to >= 0 && to < this.pages; }
  open(list, title) { if (this.closed !== false) this.on = null; this.list = list; this.title = title; this.at = Math.min(this.at, this.pages - 1); this.at -= this.at % this.step; this.busy = this.closed = false; this.grip = null; this.lay(); if (this.held) this.held.words.replaceChildren(...this.words(this.held.k)); }
  close() { // put down in the middle of turning a page: the page drops back where it came from
    this.closed = true; this.grip = null; this.drop(true); if (!this.leaf) return; if (calm()) { this.busy = false; this.lay(); } else this.settle(this.d, this.f, false, 160);
  }

  // ---------- one stamp ----------
  spot(k) { return k === null ? null : this.book.querySelector(`:is(#left, #right) li[data-k="${k}"]`); }
  shake(li) { if (li && !calm()) li.animate([0, -4, 4, -2, 0].map((x) => ({ translate: `${x}px` })), 260); }
  move(d) {
    if (this.closed || this.busy || this.leaf || this.held) return; const first = this.at * 6, end = Math.min(this.list.length, (this.at + this.step) * 6), k = this.on === null ? (d > 0 ? first : end - 1) : this.on + d;
    if (k >= first && k < end) { this.on = k; this.spot(k)?.focus({ preventScroll: true }); } else if (this.can(d)) { this.on = k; this.seek = true; this.go(d); } else this.shake(this.spot(this.on));
  }
  words(k) { const w = this.list[k]; return [make('b', '', w.name), make('span', '', w.hint), ...w.notes.map((n) => make('small', '', n))]; }
  hold(k) { // out of its place and up to the eye, where it turns a little to follow you
    const li = this.spot(k), w = this.list[k]; if (this.held || this.closed || this.busy || this.leaf || !li) return; if (!w.pic) { this.shake(li); return; }
    const pic = this.picture(w.pic, 1), stamp = make('div', 'stamp', pic), words = make('p', 'about', ...this.words(k)), el = make('div', 'loupe', stamp, words); words.setAttribute('role', 'status'); el.tabIndex = -1; this.on = k; this.held = { k, el, stamp, words }; this.onpick?.(true);
    el.onclick = () => this.drop(); el.onpointermove = (e) => { if (calm()) return; const b = stamp.getBoundingClientRect(), lean = (v, m, r) => Math.max(-1, Math.min(1, (v - m) / r)) * 16; pic.style.transform = `rotateY(${lean(e.clientX, b.x + b.width / 2, innerWidth / 2)}deg) rotateX(${-lean(e.clientY, b.y + b.height / 2, innerHeight / 2)}deg)`; };
    this.root.append(el); this.book.inert = true; el.focus({ preventScroll: true }); this.fly(li, 1); this.gap();
  }
  drop(now) { // back where it came from
    const h = this.held; if (!h || (h.going && !now)) return; const li = this.spot(h.k), end = () => { if (this.held !== h) return; this.held = null; h.el.remove(); this.book.inert = false; this.gap(); if (!this.closed) this.spot(h.k)?.focus({ preventScroll: true }); };
    this.zoom.reset(true); h.going = true; if (now || calm() || !li) { end(); return; } this.onpick?.(false); h.el.classList.add('going'); const f = this.fly(li, -1); f.onfinish = f.oncancel = end;
  }
  fly(li, way) {
    const a = li.firstChild.getBoundingClientRect(), { stamp } = this.held, b = stamp.getBoundingClientRect(), there = { transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.height / b.height})` }, here = { transform: 'none' };
    return stamp.animate(way > 0 ? [there, here] : [here, there], { duration: calm() ? 1 : way > 0 ? 420 : 280, easing: way > 0 ? 'cubic-bezier(.2,.9,.3,1.15)' : 'cubic-bezier(.5,0,.7,.6)', fill: way > 0 ? 'none' : 'forwards' });
  }
  gap() { this.book.querySelectorAll('li.out').forEach((e) => e.classList.remove('out')); if (this.held) this.spot(this.held.k)?.classList.add('out'); }
  picture(pic, fine) {
    if (typeof pic === 'string') return Object.assign(new Image(), { src: pic, alt: '', draggable: false }); const c = make('canvas'), k = fine ? 1 : Math.min(1, 168 / pic.width); c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k); c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); return c;
  }

  page(i) {
    const p = make('div', 'page'); if (i < 0 || i >= this.pages) return p; const top = make('h3', '', i % 2 && this.step === 2 ? '' : this.title); top.style.fontFamily = typeface(this.title); p.append(top); const ol = make('ol');
    this.list.slice(i * 6, i * 6 + 6).forEach((w, k) => { const li = make('li'), name = make('b'); li.dataset.k = i * 6 + k; li.tabIndex = w.pic ? 0 : -1; if (w.pic) { li.append(this.picture(w.pic)); li.setAttribute('role', 'button'); li.firstChild.style.rotate = `${Math.sin((i * 6 + k) * 7) * 2.6}deg`; } else li.append(make('i', '', '?')); li.className = `${w.pic ? 'got' : ''}${w.old ? ' old' : ''}`; name.textContent = w.pic ? w.name : ''; li.append(make('p', '', name, make('span', '', w.hint), ...(w.pic && w.when ? [make('time', '', w.when)] : []))); ol.append(li); });
    p.append(ol, make('span', 'folio', `${i + 1}`)); return p;
  }
  // A page as it lies in the open book: with a corner to turn it by, if there is somewhere to turn to. `at` is the first page of the spread.
  leafed(i, at) {
    const p = this.page(i), two = this.step === 2; if (at > 0 && (!two || i === at)) p.append(this.corner(-1)); if (at + this.step < this.pages && (!two || i > at)) p.append(this.corner(1)); return p;
  }
  corner(d) { const b = make('button', `corner ${d > 0 ? 'fore' : 'aft'}`); b.type = 'button'; b.dataset.d = d; b.setAttribute('aria-label', t(d > 0 ? 'Turn to the next page' : 'Turn back a page')); return b; }
  lay() {
    const two = this.step === 2, last = Math.min(this.pages, this.at + this.step), had = document.activeElement?.dataset?.d ?? this.had, on = this.seek || !!document.activeElement?.closest?.('#book li'); this.had = null; this.seek = false; this.leaf = null; this.book.querySelector('.leaf')?.remove(); this.book.classList.toggle('two', two);
    const l = two ? this.leafed(this.at, this.at) : make('div', 'page'), r = this.leafed(two ? this.at + 1 : this.at, this.at);
    this.left.replaceChildren(l); this.right.replaceChildren(r); this.no.textContent = two && last > this.at + 1 ? t('Pages {a} and {b} of {n}', { a: this.at + 1, b: last, n: this.pages }) : t('Page {a} of {n}', { a: this.at + 1, n: this.pages });
    this.gap(); if (!this.spot(this.on)) this.on = null; if (on && !this.held) this.spot(this.on)?.focus({ preventScroll: true });
    else if (had) this.book.querySelector(`.corner[data-d="${had}"]`)?.focus({ preventScroll: true });
  }

  // One leaf, printed on both sides, over what will be seen once it has turned. It is cut into upright
  // strips, each hinged on the one before, so that the whole sheet can curve.
  lift(d) {
    const two = this.step === 2, from = this.at, to = from + d * this.step, leaf = Object.assign(make('div', 'leaf'), { inert: true }), low = Math.min(from, to), high = Math.max(from, to), front = this.leafed(two ? low + 1 : low, low), back = two ? this.leafed(high, high) : make('div', 'page'); back.classList.add('verso'); this.had = document.activeElement?.dataset?.d;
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
    if (this.closed || this.busy || this.leaf || this.held || !this.can(d)) return; this.onturn?.();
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
