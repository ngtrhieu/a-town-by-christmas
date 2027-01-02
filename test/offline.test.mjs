// Playing with no connection: tools/sw.js, run here on a made-up site that is put online twice. Which page asks for it: test/trying.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const BASE = 'https://example.test/town/',
  ONE = 'js/editions/one/main.js',
  TWO = 'js/editions/two/main.js',
  MORE = 'js/editions/two/more.js';
const site = (version) =>
  Object.fromEntries(['./', 'style.css', 'js/boot.js', ONE, TWO, MORE].map((f) => [f, `${f} of ${version}`]));
const sums = (files, names) =>
  JSON.stringify(
    Object.fromEntries(names.map((f) => [f, createHash('sha256').update(files[f]).digest('hex').slice(0, 12)])),
  );

// A browser that keeps things, and a site: `online` is what is there now, or null without a connection.
function device() {
  const stores = new Map(),
    full = (r) => new URL(r.url ?? r, BASE).href,
    it = { online: site('old'), updates: 0, stores };
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const all = stores.get(name);
    return {
      add: async (r) => void all.set(full(r), await fetch(r)),
      match: async (r) => all.get(full(r))?.clone(),
      put: async (r, x) => void all.set(full(r), x),
    };
  };
  const fetch = async (r) => {
    if (!full(r).startsWith(BASE)) return new Promise(() => {}); // a line that takes every call and says nothing
    if (!it.online) throw new TypeError('no connection');
    const body = it.online[full(r).slice(BASE.length) || './'];
    return new Response(body ?? 'nothing here', { status: body ? 200 : 404 });
  };
  it.kept = () =>
    [...stores]
      .filter(([name]) => name !== 'atbc-fonts')
      .map(([name, all]) => [name, [...all.keys()].map((u) => u.slice(BASE.length) || './').sort()]);
  // the worker of a version, as tools/build.mjs writes it
  it.worker = (version) => {
    const heard = {},
      files = site(version);
    vm.runInNewContext(
      readFileSync('tools/sw.js', 'utf8')
        .replace('{{version}}', version)
        .replace("'{{shared}}'", sums(files, ['style.css', 'js/boot.js']))
        .replace("'{{editions}}'", `{ "one": ${sums(files, [ONE])}, "two": ${sums(files, [TWO, MORE])} }`),
      {
        addEventListener: (k, fn) => (heard[k] = fn),
        caches: {
          open,
          keys: async () => [...stores.keys()],
          delete: async (name) => stores.delete(name),
          match: async (r) => [...stores.values()].map((s) => s.get(full(r))).find(Boolean),
        },
        clients: { claim: async () => {} },
        skipWaiting: async () => {},
        registration: { scope: BASE, update: async () => void it.updates++ },
        fetch,
        Request: class {
          constructor(url) {
            this.url = url;
          }
        },
        Response,
        URL,
        Uint8Array,
        crypto: webcrypto,
        setTimeout,
      },
    );
    const tell = (k, data) => {
      const all = [];
      heard[k]({ data, waitUntil: (x) => all.push(x) });
      return Promise.all(all);
    };
    return {
      tell,
      async start() {
        await tell('install');
        await tell('activate');
      },
      ask(url, mode = 'cors') {
        let answer;
        heard.fetch({
          request: { url, mode, method: 'GET' },
          respondWith: (x) => (answer = x),
          waitUntil() {},
        });
        return answer;
      },
      async read(name, mode) {
        const r = await this.ask(BASE + name, mode);
        return r.type === 'error' ? null : r.text();
      },
    };
  };
  return it;
}

test('an edition is kept once it has been opened, and another needs a connection', async () => {
  const it = device(),
    sw = it.worker('old');
  await sw.start();
  assert.deepEqual(
    it.kept(),
    [['atbc-old', ['./', 'js/boot.js', 'style.css']]],
    'what every page needs, and no edition',
  );
  await sw.tell('message', { edition: 'one', keep: [] }); // the page that was open when it came
  it.online = null;
  assert.equal(await sw.read('?lang=vi', 'navigate'), './ of old');
  assert.equal(await sw.read('js/boot.js'), 'js/boot.js of old');
  assert.equal(await sw.read(ONE), `${ONE} of old`);
  await assert.rejects(sw.read(TWO), /no connection/); // and shared/late.ts says so

  it.online = site('old');
  assert.equal(await sw.read(TWO), `${TWO} of old`);
  it.online = null;
  assert.equal(await sw.read(TWO), `${TWO} of old`, 'opened once, and here for good');
});

test('a new version takes over the editions that were opened, and only those', async () => {
  const it = device(),
    sw = it.worker('old');
  await sw.start();
  await sw.tell('message', { edition: 'two' });
  it.online = site('new');
  const next = it.worker('new');
  await next.start();
  assert.deepEqual(it.kept(), [['atbc-new', ['./', 'js/boot.js', TWO, MORE, 'style.css']]], 'one version at a time');
  it.online = null;
  assert.equal(await next.read(MORE), `${MORE} of new`);
});

test('two versions are never mixed', async () => {
  const it = device(),
    sw = it.worker('old');
  await sw.start();
  it.online = site('new'); // put online while the old copy is still in use
  assert.equal(await sw.read(TWO), null, 'the file of another version does not go to a page of this one');
  assert.equal(it.updates, 1, 'and the new version is asked for');
  await sw.tell('message', { edition: 'two' });
  assert.equal(it.updates, 2);
  assert.deepEqual(it.kept(), [['atbc-old', ['./', 'js/boot.js', 'style.css']]]);

  const late = device();
  late.online = site('new');
  await assert.rejects(late.worker('old').start(), /another version/);
});

test('it does not wait for a font that never comes, and leaves other pages alone', async (t) => {
  const it = device();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sw = it.worker('old');
  await sw.start();
  assert.equal(sw.ask('https://example.test/elsewhere'), undefined);
  const font = sw.ask('https://fonts.googleapis.com/css2?family=Mynerve');
  await new Promise((r) => setImmediate(r));
  t.mock.timers.tick(4000);
  assert.equal((await font).type, 'error');
});
