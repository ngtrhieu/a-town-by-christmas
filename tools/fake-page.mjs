// index.html without a browser, for the unit tests: the real page, read into a small stand-in for the DOM, so that the parts of
// the game that need one can be tried one at a time. It lays nothing out and draws nothing: give an element a `box` where its place matters.
// Import this before anything from src/, then call `open()`.
import { readFileSync } from 'node:fs';

const VOID = new Set(['img', 'input', 'meta', 'link', 'br', 'path', 'use', 'circle', 'rect']);
const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// Whatever is drawn goes nowhere, and every letter is as wide as the next.
const ink = new Proxy(
  {},
  {
    get: (_, k) =>
      k === 'measureText'
        ? (s) => ({ width: s.length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 })
        : k === 'getImageData'
          ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
          : k === 'createImageData'
            ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : /Gradient|Pattern/.test(String(k))
              ? () => ({ addColorStop() {} })
              : () => {},
    set: () => true,
  },
);

// WebGL2 that compiles anything and draws nothing, for the real renderer: enough for src/shared/page.ts to open the page.
const NAMED = ['uModel', 'uId', 'uOwn']; // the uniforms the renderer counts on without asking whether they are there
const gl = new Proxy(
  {},
  {
    get: (_, k) =>
      k === 'getProgramParameter'
        ? (_, what) => (what === 'ACTIVE_UNIFORMS' ? NAMED.length : true)
        : k === 'getInternalformatParameter'
          ? () => [4]
          : k === 'isContextLost'
            ? () => false
            : k === 'getActiveUniform'
              ? (_, i) => ({ name: NAMED[i] })
              : /^[A-Z]/.test(String(k))
                ? k // a constant: its own name will do
                : () => ({}),
  },
);

class Target {
  heard = [];
  addEventListener(type, fn, how) {
    this.heard.push({ type, fn, capture: how === true || !!how?.capture });
  }
}
class Text extends Target {
  nodeType = 3;
  parentNode = null;
  constructor(text) {
    super();
    this.nodeValue = text;
  }
  get textContent() {
    return this.nodeValue;
  }
  set textContent(s) {
    this.nodeValue = s;
  }
}
class El extends Target {
  nodeType = 1;
  parentNode = null;
  childNodes = [];
  attrs = {};
  value = '';
  open = false;
  box = { left: 0, top: 0, width: 100, height: 40 };
  width = 300;
  height = 150;
  constructor(tag) {
    super();
    this.tag = tag;
    this.style = {
      setProperty(k, v) {
        this[k] = v;
      },
    };
    this.dataset = new Proxy(this.attrs, {
      get: (a, k) => a[`data-${kebab(k)}`],
      set: (a, k, v) => ((a[`data-${kebab(k)}`] = String(v)), true),
      deleteProperty: (a, k) => delete a[`data-${kebab(k)}`],
    });
    const names = () => (this.attrs.class ?? '').split(/\s+/).filter(Boolean),
      keep = (list) => (this.attrs.class = [...new Set(list)].join(' '));
    this.classList = {
      contains: (c) => names().includes(c),
      add: (...c) => keep([...names(), ...c]),
      remove: (...c) => keep(names().filter((n) => !c.includes(n))),
      toggle: (c, on = !names().includes(c)) => (keep(on ? [...names(), c] : names().filter((n) => n !== c)), on),
    };
  }
  getAttribute(k) {
    return this.attrs[k] ?? null;
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get lastChild() {
    return this.childNodes.at(-1) ?? null;
  }
  get firstElementChild() {
    return this.children[0] ?? null;
  }
  get isConnected() {
    for (let e = this; e; e = e.parentNode) if (e === document.documentElement) return true;
    return false;
  }
  append(...all) {
    for (const given of all) {
      const n = typeof given === 'string' ? new Text(given) : given;
      n.remove?.();
      n.parentNode = this;
      this.childNodes.push(n);
    }
  }
  remove() {
    if (this.parentNode) this.parentNode.childNodes = this.parentNode.childNodes.filter((n) => n !== this);
    this.parentNode = null;
  }
  replaceChildren(...all) {
    for (const n of this.childNodes) n.parentNode = null;
    this.childNodes = [];
    this.append(...all);
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent).join('');
  }
  set textContent(s) {
    this.replaceChildren(...(s === '' ? [] : [new Text(String(s))]));
  }
  set innerHTML(html) {
    this.replaceChildren();
    grow(this, html);
  }
  *all() {
    for (const e of this.children) {
      yield e;
      yield* e.all();
    }
  }
  matches(selector) {
    const either = selector.match(/^(.*):is\(([^)]+)\)(.*)$/);
    if (either) return either[2].split(',').some((s) => this.matches(either[1] + s.trim() + either[3]));
    return selector.split(',').some((s) => {
      const parts = s.trim().split(/\s+/),
        own = parts.pop();
      if (!fits(this, own)) return false;
      let e = this.parentNode;
      while (parts.length) {
        const want = parts.pop();
        while (e && !fits(e, want)) e = e.parentNode;
        if (!e) return false;
        e = e.parentNode;
      }
      return true;
    });
  }
  closest(selector) {
    for (let e = this; e; e = e.parentNode) if (e.matches(selector)) return e;
    return null;
  }
  querySelectorAll(selector) {
    return [...this.all()].filter((e) => e.matches(selector));
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  getBoundingClientRect() {
    const { left, top, width, height } = this.box;
    return { left, top, width, height, x: left, y: top, right: left + width, bottom: top + height };
  }
  get offsetWidth() {
    return this.box.width;
  }
  get offsetHeight() {
    return this.box.height;
  }
  focus() {
    document.activeElement = this;
  }
  blur() {
    if (document.activeElement === this) document.activeElement = document.body;
  }
  select() {}
  setPointerCapture() {}
  animate() {}
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
    this.onclose?.({});
  }
  click() {
    fire(this, 'click', { detail: 0 });
  }
  getContext(kind) {
    return kind === 'webgl2' ? gl : ink;
  }
  toDataURL(type = 'image/png') {
    return `data:${type};base64,`;
  }
}
for (const k of ['id', 'class', 'placeholder', 'alt', 'src'])
  Object.defineProperty(El.prototype, k === 'class' ? 'className' : k, {
    get() {
      return this.attrs[k] ?? (k === 'src' ? undefined : '');
    },
    set(v) {
      this.attrs[k] = String(v);
    },
  });
for (const k of ['hidden', 'disabled', 'inert'])
  Object.defineProperty(El.prototype, k, {
    get() {
      return k in this.attrs;
    },
    set(v) {
      if (v) this.attrs[k] = '';
      else delete this.attrs[k];
    },
  });

// One part of a selector: a tag, and any of #id, .class, [name], [name="value"] and :not(...).
function fits(e, selector) {
  const not = selector.match(/:not\(([^)]+)\)/);
  if (not && fits(e, not[1])) return false;
  const s = selector.replace(/:not\([^)]+\)/, ''),
    tag = s.match(/^[a-z]\w*/i)?.[0];
  return (
    (!tag || e.tag === tag) &&
    [...s.matchAll(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)].every(([, id, cls, name, value]) =>
      id
        ? e.id === id
        : cls
          ? e.classList.contains(cls)
          : name in e.attrs && (value === undefined || e.attrs[name] === value),
    )
  );
}
function grow(root, html) {
  let at = root;
  for (const [, shut, tag, attrs, own, text] of html
    .replace(/<!--[\s\S]*?-->|<!doctype[^>]*>/gi, '')
    .matchAll(/<(\/?)([a-z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/gi)) {
    if (text !== undefined) at.append(new Text(text));
    else if (shut) {
      while (at !== root && at.tag !== tag) at = at.parentNode;
      if (at !== root) at = at.parentNode;
    } else {
      const e = new El(tag);
      for (const [, k, v = ''] of attrs.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) e.attrs[k] = v;
      at.append(e);
      if (!own && !VOID.has(tag)) at = e;
    }
  }
}

// What happens when somebody does something: first whoever listens from above, then the thing itself and everything around it.
export function fire(target, type, more = {}) {
  let stopped = false;
  const e = {
      type,
      target,
      detail: 1,
      button: 0,
      clientX: 0,
      clientY: 0,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      stopPropagation: () => (stopped = true),
      stopImmediatePropagation: () => (stopped = true),
      ...more,
    },
    path = [];
  for (let n = target; n && n !== page; n = n.parentNode) path.push(n);
  path.push(page);
  const tell = (who, capture) => {
    for (const l of who.heard) if (!stopped && l.type === type && l.capture === capture) l.fn.call(who, e);
    if (!capture && !stopped) who[`on${type}`]?.(e);
  };
  for (const who of [...path].reverse()) tell(who, true);
  for (const who of path) tell(who, false);
  return e;
}

export const page = new Target(); // the window
export const shelf = new Map(); // localStorage
export const sights = []; // requestAnimationFrame: what waits for the next frame
export const nextFrame = () => sights.splice(0).forEach((fn) => fn(performance.now()));

export function open({ hash = '', width = 1000, height = 700, touch = false } = {}) {
  const html = new El('html'),
    source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  grow(html, source.slice(source.indexOf('<body'), source.indexOf('<script type="module"')));
  const body = html.querySelector('body') ?? html,
    set = (all) => {
      for (const [k, value] of Object.entries(all))
        Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
    };
  const document = Object.assign(new Target(), {
    documentElement: html,
    body,
    head: new El('head'),
    activeElement: body,
    hidden: false,
    fonts: { load: () => Promise.resolve([]) },
    createElement: (tag) => new El(tag),
    getElementById(id) {
      const e = html.querySelector(`#${id}`);
      if (!e) throw new Error(`there is no #${id} in index.html`);
      return e;
    },
    querySelector: (s) => html.querySelector(s),
    querySelectorAll: (s) => html.querySelectorAll(s),
    createTreeWalker() {
      // every text there is, in order: all the game asks for
      const texts = (e) => e.childNodes.flatMap((n) => (n.nodeType === 3 ? [n] : texts(n))),
        all = texts(html);
      return { nextNode: () => all.shift() ?? null };
    },
  });
  set({
    document,
    location: {
      hash,
      search: '?lang=en',
      origin: 'https://example.test',
      pathname: '/town/',
      hostname: 'example.test',
    },
    history: {
      replaceState(_, __, url) {
        this.url = url;
      },
    },
    navigator: { languages: ['en-GB'], language: 'en-GB' },
    localStorage: {
      getItem: (k) => shelf.get(k) ?? null,
      setItem: (k, v) => void shelf.set(k, String(v)),
      removeItem: (k) => void shelf.delete(k),
    },
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: 1,
    matchMedia: (q) => ({ matches: /reduced-motion/.test(q) || (touch && /coarse/.test(q)) }),
    addEventListener: page.addEventListener.bind(page),
    requestAnimationFrame: (fn) => sights.push(fn),
    Image: class extends El {
      constructor() {
        super('img');
      }
    },
    Path2D: class {},
    // no sound: it is never let in, as before anybody has touched the page
    AudioContext: class {
      state = 'suspended';
      resume() {
        return new Promise(() => {});
      }
    },
  });
  const globe = html.querySelector('#globe');
  Object.assign(globe, { width, height });
  return { $: (id) => document.getElementById(id) };
}

// A renderer that draws nothing, and counts how often it is asked to.
export const renderer = () => ({
  drawn: 0,
  draw() {
    this.drawn++;
  },
  mesh: (d) => ({ n: d.length / 11, mid: [0, 0, 0], reach: 1 }),
  free() {},
  setPlaque() {},
  paint: () => ({}),
  within: (list) => list,
  survey: (views, w, h) => views.map(() => new Uint8Array(w * h * 4)), // nothing to be seen
  lamps: { data: new Float32Array(4800), n: 0, max: 600 },
  points: { data: new Float32Array(72000), n: 0, max: 9000 },
});

// The globe on its stand, with a town in it that somebody has just begun, and everything listening, as src/shared/page.ts leaves it.
// `id`: the one edition that it brings with it.
export async function play(seed = 4242, builds = 0, id = 'christmas') {
  await import(`../src/editions/${id}/index.ts`);
  const { stand, game } = await import('../src/shared/game.ts'),
    { World } = await import('../src/shared/world.ts'),
    { Town, dream } = await import('../src/shared/town.ts'),
    { EDITIONS } = await import('../src/shared/edition.ts'),
    { view, framing } = await import('../src/shared/camera.ts'),
    { latest } = EDITIONS.find((e) => e.id === id),
    gfx = renderer(),
    world = new World(gfx);
  stand(gfx, world);
  game.town = new Town(seed, dream(seed, latest).taps.slice(0, builds), latest);
  game.state = 'play';
  view.frame = framing();
  world.show(game.town, { pop: false });
  world.table.layout(true, 20);
  world.update(0.0001, 1);
  return { game, world, gfx, view };
}
