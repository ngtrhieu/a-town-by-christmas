// The whole page, opened as a player opens it: src/boot.ts itself, and the edition it puts on the page, on the stand-in of tools/fake-page.mjs. Every visit gets a
// fresh copy of the game, and finds what the one before left in `shelf` (localStorage), so a second visit is a reload.
// The clock is the test's own: `wait(ms)` moves it, and then comes a frame; until the first `wait` there has been none. Nothing is really drawn, so this says nothing about how anything looks.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { open, page, shelf, sights, fire, nextFrame } from './fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { encode } from '../src/shared/link.ts';
import { dream, LATEST } from '../src/shared/town.ts';

// The land and everything on it: it remembers nothing of a visit, and is slow to read and warm up again for every one.
const SHARED =
  /\/(grid|land|rail|town|about|edition|mesh|moods|models|outdoors|districts|index|rules|hints|carol|light|fun|wild|life|village\w*)\.ts$/;
registerHooks({
  // whatever a visit's copy of a module imports belongs to the same visit
  resolve(name, context, next) {
    const found = next(name, context),
      visit = context.parentURL && new URL(context.parentURL).searchParams.get('visit');
    return visit && found.url.includes('/src/') && !SHARED.test(found.url)
      ? { ...found, url: `${found.url}?visit=${visit}` }
      : found;
  },
});

let visits = 0;
const settled = async () => {
  for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r));
};

// `before` is for what the browser lacks, or won't allow: it runs when the page is there and the game is not.
export async function visit(t, { hash = '', lang = 'en', before, ...size } = {}) {
  page.heard = [];
  sights.length = 0;
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { $ } = open({ hash, ...size });
  let dice = 1; // thrown the same way in every visit, so that a test does not depend on luck
  Math.random = () => (dice = (dice * 48271) % 2147483647) / 2147483647;
  location.search = `?lang=${lang}`;
  location.reloads = 0;
  location.reload = () => location.reloads++;
  before?.();
  const mine = ++visits,
    load = (path) => import(`../src/${path}.ts?visit=${mine}`),
    part = (name) => load(`shared/${name}`);
  await load('boot');
  const entry = document.head.querySelector('script').src;
  // what a browser does with it
  const script = document.head.querySelector('script');
  await settled();
  await load(entry.replace(/^js\/|\.js$/g, '')).then(
    () => fire(script, 'load'),
    async (e) => {
      fire(script, 'error');
      await settled();
      throw e;
    },
  );
  await settled();
  const { game } = await part('game');
  return {
    $,
    game,
    entry, // which edition it was opened with
    part,
    async wait(ms) {
      t.mock.timers.tick(ms);
      await settled();
      nextFrame();
    },
  };
}

// ---------- what a player does, and leaves behind ----------
export const knowing = (...what) =>
  shelf.set('atbc.learned', JSON.stringify({ at: Date.now(), ...Object.fromEntries(what.map((w) => [w, 1])) })); // these tutorials, and no others
export const key = (code) => {
  for (const how of ['keydown', 'keyup']) fire(document.body, how, { code, key: code.at(-1).toLowerCase() });
};
// A new town, until it can be built in.
export async function begin(v, by = 'begin') {
  v.$(by).click();
  await v.wait(850);
  assert.equal(v.game.state, 'play');
}
// Somebody finished a town, and wrote this on its card, if anything.
export const finished = (card) =>
  shelf.set(
    'atbc.town',
    JSON.stringify({ link: encode(dream(4242, LATEST), card ?? {}), builds: 48, written: !!card }),
  );
export async function putDown(v) {
  (await v.part('hold')).down();
  await v.wait(0);
  assert.equal(v.game.held, null);
}
