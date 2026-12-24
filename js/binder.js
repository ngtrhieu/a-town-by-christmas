// The stamp binder, open in your hands: six stamps to a page. There are no buttons beside it. A page turns
// by its curled corner, or follows your finger; the ribbon, or the last page, closes the cover.
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// list: [{ name, hint, pic: canvas | url | null, old: found, but in another globe }]
export class Binder {
  constructor(root) {
    this.root = root; this.at = 0; this.book = root.querySelector('#book'); this.no = root.querySelector('#leafno'); this.left = root.querySelector('#left'); this.right = root.querySelector('#right'); this.busy = false;
    root.querySelector('#ribbon').onclick = () => this.onclose?.();
    this.book.addEventListener('click', (e) => { const c = e.target.closest('.corner'); if (this.dragged) { this.dragged = false; return; } if (c) this.go(+c.dataset.d, true); else if (e.target.closest('.page') && this.step === 2) this.go(e.target.closest('#left') ? -1 : 1, false); });
    root.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); this.go(d, false); } });
    this.book.addEventListener('pointerdown', (e) => { this.dragged = false; if (e.isPrimary && !e.button && !this.busy && e.target.closest('.page')) this.grip = { x: e.clientX, y: e.clientY, id: e.pointerId, d: 0 }; });
    addEventListener('pointermove', (e) => this.pull(e)); for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => this.release(e));
  }
  get step() { return matchMedia('(max-width: 760px), (max-aspect-ratio: 1)').matches ? 1 : 2; }
  get pages() { return Math.max(1, Math.ceil(this.list.length / 6)); }
  can(d) { const to = this.at + d * this.step; return to >= 0 && to < this.pages; }
  open(list, title) { this.list = list; this.title = title; this.at = Math.min(this.at, this.pages - 1); this.at -= this.at % this.step; this.root.querySelector('#cover b').textContent = title; this.busy = false; this.grip = null; this.lay(); }

  page(i) {
    const p = make('div', 'page'); if (i < 0 || i >= this.pages) return p; p.append(make('h3', '', i % 2 ? '' : this.title)); const ol = make('ol');
    this.list.slice(i * 6, i * 6 + 6).forEach((w, k) => { const li = make('li'), name = make('b'); if (w.pic) { const img = typeof w.pic === 'string' ? Object.assign(new Image(), { src: w.pic, alt: '', draggable: false }) : w.pic; if (img.tagName === 'CANVAS') { const c = make('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); li.append(c); } else li.append(img); li.firstChild.style.rotate = `${Math.sin((i * 6 + k) * 7) * 2.6}deg`; } else li.append(make('i', '', '?')); if (w.old) li.className = 'old'; name.textContent = w.pic ? w.name : ''; li.append(make('p', '', name, w.hint)); ol.append(li); });
    p.append(ol, make('span', 'folio', `${i + 1}`)); return p;
  }
  corner(d) { const b = make('button', `corner ${d > 0 ? 'fore' : 'aft'}`); b.type = 'button'; b.dataset.d = d; b.setAttribute('aria-label', this.can(d) ? (d > 0 ? 'Turn to the next page' : 'Turn back a page') : 'Close the binder'); return b; }
  lay() {
    const two = this.step === 2, last = Math.min(this.pages, this.at + this.step), had = document.activeElement?.dataset?.d; this.leaf = null; this.book.querySelector('.leaf')?.remove(); this.book.classList.toggle('two', two);
    const l = two ? this.page(this.at) : make('div', 'page'), r = this.page(two ? this.at + 1 : this.at); (two ? l : r).append(this.corner(-1)); r.append(this.corner(1));
    this.left.replaceChildren(l); this.right.replaceChildren(r); this.no.textContent = two && last > this.at + 1 ? `Pages ${this.at + 1} and ${last} of ${this.pages}` : `Page ${this.at + 1} of ${this.pages}`;
    if (had) this.book.querySelector(`.corner[data-d="${had}"]`)?.focus({ preventScroll: true });
  }

  // One leaf, printed on both sides, over what will be seen once it has turned.
  lift(d) {
    const two = this.step === 2, from = this.at, to = from + d * this.step, leaf = make('div', 'leaf'), front = this.page(d > 0 ? from + (two ? 1 : 0) : two ? to + 1 : to), back = two ? this.page(d > 0 ? to : from) : make('div', 'page'); back.classList.add('verso'); leaf.append(front, back);
    if (two) this.left.replaceChildren(this.page(d > 0 ? from : to)); this.right.replaceChildren(this.page(two ? (d > 0 ? to + 1 : from + 1) : d > 0 ? to : from));
    this.book.append(leaf); this.leaf = leaf; this.bend(d, 0);
  }
  bend(d, f) { const a = (d > 0 ? f : 1 - f) * -180; this.leaf.style.transform = `rotateY(${a}deg)`; this.leaf.style.setProperty('--shade', Math.sin(Math.abs(a) * Math.PI / 180) * 0.22); }
  settle(d, f, on) { // let go: the leaf falls to whichever side it was going
    this.busy = true; const t0 = performance.now(), ms = 160 + 560 * Math.abs((on ? 1 : 0) - f), leaf = this.leaf;
    const fall = (now) => { if (this.leaf !== leaf) return; const u = Math.min(1, Math.max(0, now - t0) / ms), e = u * u * (3 - 2 * u); this.bend(d, f + ((on ? 1 : 0) - f) * e); if (u < 1) requestAnimationFrame(fall); else { if (on) this.at += d * this.step; this.busy = false; this.lay(); } };
    requestAnimationFrame(fall);
  }
  go(d, shut) {
    if (this.busy || this.leaf) return; if (!this.can(d)) { if (shut) this.onclose?.(); return; } this.onturn?.();
    if (calm()) { this.at += d * this.step; this.lay(); return; } this.lift(d); this.settle(d, 0, true);
  }
  pull(e) {
    const g = this.grip; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x;
    if (!g.d) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.d = dx < 0 ? 1 : -1; this.dragged = true; g.wide = this.right.clientWidth * (this.step === 2 ? 1.7 : 0.95); g.free = this.can(g.d); if (g.free) { this.onturn?.(); this.lift(g.d); } }
    g.f = Math.min(1, Math.max(0, -dx * g.d / g.wide)); g.v = g.f - (g.was ?? 0); g.was = g.f; if (g.free) this.bend(g.d, g.f); else this.book.style.translate = `${-g.d * 40 * g.f}px`;
  }
  release(e) {
    const g = this.grip; if (!g || e.pointerId !== g.id) return; this.grip = null; if (!g.d) return; const on = e.type === 'pointerup' && (g.f > 0.4 || (g.f > 0.06 && g.v > 0.012)); setTimeout(() => (this.dragged = false), 50);
    if (g.free) this.settle(g.d, g.f, on); else { this.book.style.translate = ''; if (on) this.onclose?.(); }
  }
}
