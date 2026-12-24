// The stamp binder, open in your hands: six stamps to a page, and leaves that turn.
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };

// list: [{ name, hint, pic: canvas | url | null, old: found, but in another globe }]
export class Binder {
  constructor(root) { this.root = root; this.at = 0; this.book = root.querySelector('#book'); this.prev = root.querySelector('#prev'); this.next = root.querySelector('#next'); this.no = root.querySelector('#leafno'); this.prev.onclick = () => this.turn(-1); this.next.onclick = () => this.turn(1); }
  get step() { return matchMedia('(max-width: 760px), (max-aspect-ratio: 1)').matches ? 1 : 2; }
  open(list, title) { this.list = list; this.title = title; this.at = Math.min(this.at, this.pages - 1); this.at -= this.at % this.step; this.lay(); }
  get pages() { return Math.max(1, Math.ceil(this.list.length / 6)); }
  page(i) {
    const p = make('div', 'page'); if (i < 0 || i >= this.pages) return p; p.append(make('h3', '', i % 2 ? `Page ${i + 1}` : this.title)); const ol = make('ol');
    this.list.slice(i * 6, i * 6 + 6).forEach((w, k) => { const li = make('li'), name = make('b'); if (w.pic) { const img = typeof w.pic === 'string' ? Object.assign(new Image(), { src: w.pic, alt: '' }) : w.pic; if (img.parentNode && img.tagName === 'CANVAS') { const c = make('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); li.append(c); } else li.append(img); li.firstChild.style.rotate = `${Math.sin((i * 6 + k) * 7) * 2.6}deg`; } else li.append(make('i', '', '?')); if (w.old) li.className = 'old'; name.textContent = w.pic ? w.name : ''; li.append(make('p', '', name, w.hint)); ol.append(li); });
    p.append(ol); return p;
  }
  lay() { const two = this.step === 2; this.book.replaceChildren(...(two ? [this.page(this.at), this.page(this.at + 1)] : [this.page(this.at)])); this.book.classList.toggle('two', two); this.label(); }
  label() { const last = Math.min(this.pages, this.at + this.step); this.prev.disabled = this.at <= 0; this.next.disabled = last >= this.pages; this.no.textContent = this.step === 2 && last > this.at + 1 ? `Pages ${this.at + 1} and ${last} of ${this.pages}` : `Page ${this.at + 1} of ${this.pages}`; }
  turn(d) {
    const to = this.at + d * this.step; if (this.busy || to < 0 || to >= this.pages) return; this.onturn?.(); const two = this.step === 2, from = this.at; this.at = to; this.label();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.lay(); return; }
    // Underneath lies what will be seen afterwards; over it one leaf swings, printed on both sides.
    const leaf = make('div', `leaf ${d > 0 ? 'on' : 'off'}`), front = this.page(d > 0 ? from + (two ? 1 : 0) : two ? to + 1 : to), back = two ? this.page(d > 0 ? to : from) : make('div', 'page'); back.classList.add('verso'); leaf.append(front, back);
    this.book.replaceChildren(...(two ? [this.page(d > 0 ? from : to), this.page(d > 0 ? to + 1 : from + 1)] : [this.page(d > 0 ? to : from)]), leaf); this.busy = true;
    const done = () => { if (!this.busy) return; this.busy = false; this.lay(); }; leaf.addEventListener('animationend', done); setTimeout(done, 900);
  }
}
