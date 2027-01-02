// A Village by Midnight is not finished. Players must not meet any of it, whatever they type or open, and whoever tests the game reaches it
// through one button on a Vercel preview (src/shared/trying.ts). What the village itself is like: test/village.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { visit, knowing, key, begin } from '../tools/visit.mjs';
import { fire, page, shelf } from '../tools/fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { encode } from '../src/shared/link.ts';
import { dream, LATEST } from '../src/shared/town.ts';
import { VWONDERS } from '../src/editions/village/village.ts';
import { about } from '../src/editions/village/about.ts';
import { invite } from '../src/shared/guest.ts';

await invite(); // for the towns made here; whether a visit asks for it by itself: test/guest.test.mjs

const VILLAGE = about.rules;
const CARD = { to: 'Lan', from: 'Mai', msg: 'Chúc mừng năm mới!' },
  SENT = encode(dream(7, VILLAGE), CARD),
  LATER = SENT.replace('#z=', '#a='); // from an edition that nobody has made yet
const copies = { asked: 0, gone: 0 }; // what the browser keeps for playing offline
const browser = () => {
  Object.assign(copies, { asked: 0, gone: 0 });
  document.readyState = 'complete';
  navigator.serviceWorker = {
    register: async () => (copies.asked++, {}),
    ready: new Promise(() => {}),
    getRegistration: async () => undefined,
    getRegistrations: async () => [{ unregister: async () => copies.gone++ }],
  };
  navigator.onLine = true;
};
const live = browser, // as it is published
  preview = () => {
    browser();
    document.documentElement.dataset.testing = ''; // as tools/build.mjs writes on a Vercel preview, and only there
  };
// The year on a postmark.
async function year(v, town) {
  const said = [],
    c = new Proxy(
      {},
      {
        get: (o, k) => o[k] ?? (k === 'fillText' ? (s) => said.push(s) : () => ({ width: 9 })),
        set: (o, k, x) => ((o[k] = x), true),
      },
    );
  (await v.part('card')).postmark(c, 0, 0, 100, town);
  return said.slice(0, 2);
}
const sections = async (v) => {
  (await v.part('hold')).pick('binder');
  return v.$('sections').hidden ? null : v.$('sections').children.map((b) => b.textContent);
};
async function panel(v) {
  await v.part('preview');
  return [...document.querySelectorAll('#preview button')].find((b) =>
    /A Village by Midnight|A Town by Christmas/.test(b.textContent),
  );
}

test.beforeEach(() => {
  shelf.clear();
  knowing('camera', 'build', 'postcard', 'build.village', 'postcard.village');
});

test('a player never meets the village: not by asking for it, nor with the switch of a preview on', async (t) => {
  shelf.set('atbc.village', 'on');
  const v = await visit(t, {
    before() {
      live();
      location.search = '?lang=en&edition=village';
    },
  });
  assert.equal(v.game.town.edition, LATEST);
  assert.equal(document.body.dataset.edition, 'christmas');
  assert.equal(await sections(v), null, 'no second half of the binder');
  (await v.part('hold')).down();
  await v.wait(0);
  await begin(v);
  assert.equal(v.game.town.edition, LATEST);
  assert.deepEqual(copies, { asked: 0, gone: 0 }, 'nothing is kept for playing offline, and nothing is touched');
  assert.deepEqual(await year(v, v.game.town), ['24 DEC', '2026']);
});

test('a Christmas card is postmarked 2026 whenever it is made or opened, with the village being tried or not', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2027, 11, 24, 12) });
  assert.equal(new Date().getFullYear(), 2027);
  const sent = encode(dream(7, LATEST), CARD);
  for (const on of [false, true]) {
    if (on) shelf.set('atbc.village', 'on');
    const v = await visit(t, { hash: sent, before: on ? preview : live });
    assert.equal(document.body.dataset.edition, 'christmas');
    assert.deepEqual(await year(v, v.game.town), ['24 DEC', '2026'], 'one that was sent');
    assert.deepEqual(await year(v, dream(8, LATEST)), ['24 DEC', '2026'], 'one made today');
    assert.equal((await v.part('trying')).trying(), on);
  }
});

test('for a player the link of a village is a broken one, and so is any from later', async (t) => {
  for (const hash of [SENT, LATER]) {
    const v = await visit(t, { hash, before: live });
    assert.ok(document.body.classList.contains('lost'));
    assert.equal(v.game.gift, null);
    assert.equal(v.game.town.edition, LATEST);
    assert.match(v.$('lede').textContent, /^A town was sent to you, but it did not come through/);
  }
  const v = await visit(t, { before: live });
  await begin(v);
  key('KeyR');
  const { town } = v.game;
  location.hash = SENT;
  fire(page, 'hashchange');
  assert.equal(location.reloads, 0);
  assert.equal(v.game.town, town, 'their own is still there');
});

test('a preview opens Christmas as well, until somebody presses the button in its panel', async (t) => {
  let v = await visit(t, { before: preview });
  assert.equal(v.game.town.edition, LATEST);
  assert.equal(copies.asked, 0);
  await begin(v);
  key('KeyR');
  const mine = shelf.get('atbc.town');
  assert.ok(mine);
  let button = await panel(v);
  assert.equal(button.textContent, 'Try A Village by Midnight');
  button.click();
  assert.equal(location.href, '/town/?lang=en', 'the page opens again');

  v = await visit(t, { before: preview });
  assert.equal(v.game.town.edition, VILLAGE);
  assert.equal(document.body.dataset.edition, 'village');
  assert.equal(copies.asked, 1);
  await begin(v);
  key('KeyR');
  assert.equal(v.game.town.edition, VILLAGE);
  assert.equal(v.$('date').textContent, "01:30, New Year's Eve");
  assert.ok(shelf.has('atbc.town.village'));
  assert.equal(shelf.get('atbc.town'), mine, 'a town somebody was building is not lost');
  assert.deepEqual(await year(v, v.game.town), ['00:00', '6 FEB 2027']);
  assert.equal((await sections(v)).length, 2);
  button = await panel(v);
  assert.equal(button.textContent, 'Back to A Town by Christmas');
  button.click();

  v = await visit(t, { before: preview });
  assert.equal(v.game.town.edition, LATEST);
  assert.equal(v.game.town.taps.length, 1, 'and there it is again');
  assert.equal(await sections(v), null);
  assert.deepEqual(copies, { asked: 0, gone: 1 }, 'the page comes from the network again');
});

test('a village that was sent opens once it is being tried, and its stamps are kept apart', async (t) => {
  let v = await visit(t, { hash: SENT, before: preview });
  assert.equal(v.game.gift, null);
  (await panel(v)).click();
  assert.equal(location.reloads, 1, 'the link is opened again');
  assert.equal(location.hash, SENT);

  v = await visit(t, { hash: SENT, before: preview });
  assert.equal(v.game.town.edition, VILLAGE);
  assert.equal(v.game.town.name, dream(7, VILLAGE).name);
  assert.equal(v.game.message.to, 'Lan');
  for (let i = 0; i < 40 && !shelf.has('atbc.album.village'); i++) await v.wait(100);
  const ids = new Set(VWONDERS.map((w) => w.id)),
    kept = Object.keys(JSON.parse(shelf.get('atbc.album.village')));
  assert.ok(kept.includes('vmidnight'));
  assert.ok(kept.every((id) => ids.has(id)));
  assert.ok(Object.keys(JSON.parse(shelf.get('atbc.album') ?? '{}')).every((id) => !ids.has(id)));

  v = await visit(t, { hash: encode(dream(7, LATEST), CARD), before: preview });
  assert.equal(v.game.town.edition, LATEST, 'and a town of Christmas is still one');
  assert.deepEqual(await year(v, v.game.town), ['24 DEC', '2026']);

  v = await visit(t, { hash: LATER, before: preview });
  assert.match(
    v.$('lede').textContent,
    /^A village was sent to you, but it did not come through/,
    'with a connection, this is the newest there is',
  );
  v = await visit(t, { hash: LATER, before: () => (preview(), (navigator.onLine = false)) });
  assert.match(v.$('lede').textContent, /^This one comes from a newer edition/);
});

test('where storage is blocked the village can not be tried, and the game opens all the same', async (t) => {
  const v = await visit(t, {
    before() {
      preview();
      localStorage.getItem = () => {
        throw new Error('blocked');
      };
    },
  });
  assert.equal(v.game.town.edition, LATEST);
});

test('the kept copy answers with no connection, and does not wait for a font that never comes', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const heard = {},
    stores = new Map(),
    base = 'https://example.test/town/',
    full = (r) => new URL(r.url ?? r, base).href,
    store = (name) => {
      const all = stores.get(name) ?? new Map();
      stores.set(name, all);
      return {
        addAll: async (list) => list.forEach((r) => all.set(full(r), `kept ${full(r)}`)),
        match: async (r) => all.get(full(r)),
        put: async (r, x) => void all.set(full(r), x),
      };
    };
  vm.runInNewContext(
    readFileSync('tools/sw.js', 'utf8').replace('{{version}}', 'new').replace('/* {{files}} */', "'./', 'js/main.js'"),
    {
      addEventListener: (k, fn) => (heard[k] = fn),
      caches: {
        open: async (name) => store(name),
        keys: async () => [...stores.keys()],
        delete: async (name) => stores.delete(name),
        match: async (r) => [...stores.values()].map((s) => s.get(full(r))).find(Boolean),
      },
      clients: { claim: async () => {} },
      skipWaiting: async () => {},
      registration: { scope: base },
      fetch: () => new Promise(() => {}), // a line that takes every call and says nothing
      Request: class {
        constructor(url) {
          this.url = url;
        }
      },
      Response: { error: () => 'no font' },
      URL,
      setTimeout,
    },
  );
  const ask = (url, mode = 'cors') => {
    let answer;
    heard.fetch({ request: { url, mode, method: 'GET' }, respondWith: (x) => (answer = x), waitUntil() {} });
    return answer;
  };
  store('atbc-old');
  for (const k of ['install', 'activate']) await new Promise((done) => heard[k]({ waitUntil: (x) => done(x) }));
  assert.deepEqual([...stores.keys()], ['atbc-new'], 'one version at a time');
  assert.equal(await ask(`${base}?lang=vi`, 'navigate'), `kept ${base}`);
  assert.equal(await ask(`${base}js/main.js`), `kept ${base}js/main.js`);
  assert.equal(ask('https://example.test/elsewhere'), undefined);
  const font = ask('https://fonts.googleapis.com/css2?family=Mynerve');
  await new Promise((r) => setImmediate(r));
  t.mock.timers.tick(4000);
  assert.equal(await font, 'no font');
});
