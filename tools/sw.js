// Keeps the game playable with no connection. tools/build.mjs fills in the three lines below and puts this in _site/sw.js.
// Every version has a store of its own. What every page needs is all in it before the version is used; the files of an edition come once somebody opens it.
// So that one page is never made of two versions, a file is only kept, and only handed over, if it is the one that this version was built with.
const VERSION = '{{version}}';
const SHARED = '{{shared}}'; // { file: what it hashes to }
const EDITIONS = '{{editions}}'; // and the same for each edition
const STORE = `atbc-${VERSION}`,
  FONTS = 'atbc-fonts',
  PATIENCE = 4000;
const font = (url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);
const TOLD = Object.assign({}, SHARED, ...Object.values(EDITIONS));

// Past the browser's own cache, which may still hold the version before. Gives null for a file of another version.
async function get(name) {
  const r = await fetch(new Request(name, { cache: 'reload' }));
  if (!r.ok) return null;
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()));
  return [...sum.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('') === TOLD[name] ? r : null;
}
// All of these files, or none of them. Those that are there already stay.
async function keep(files) {
  const c = await caches.open(STORE),
    missing = [];
  for (const f of files) if (!(await c.match(f))) missing.push(f);
  const got = await Promise.all(missing.map(get));
  if (got.includes(null)) throw new Error('there is another version by now');
  await Promise.all(got.map((r, i) => c.put(missing[i], r)));
}
// The editions that were opened with an earlier version on this device.
async function opened() {
  const ids = new Set();
  for (const k of await caches.keys())
    if (k.startsWith('atbc-') && k !== FONTS)
      for (const id in EDITIONS) if (await (await caches.open(k)).match(`js/editions/${id}/main.js`)) ids.add(id);
  return [...ids];
}

addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(STORE);
      await c.add(new Request('./', { cache: 'reload' })); // not compared: whoever serves the page may add to it
      await keep([...Object.keys(SHARED), ...(await opened()).flatMap((id) => Object.keys(EDITIONS[id]))]);
      await skipWaiting();
    })(),
  );
});
addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((k) => k.startsWith('atbc-') && k !== STORE && k !== FONTS);
      // A page that is open has loaded all of its modules already, so taking the store it came from does it no harm.
      await Promise.all(old.map((k) => caches.delete(k)));
      await clients.claim();
    })(),
  );
});
addEventListener('message', (e) => {
  // the edition that the page was opened with, before any of this was listening
  const files = EDITIONS[e.data?.edition];
  if (files) e.waitUntil(keep(Object.keys(files)).catch(() => registration.update().catch(() => {})));
  const urls = (e.data?.keep ?? []).filter(font);
  e.waitUntil(
    caches.open(FONTS).then((c) =>
      Promise.all(
        urls.map(async (u) => {
          if (!(await c.match(u))) await c.add(new Request(u, { mode: 'cors' })).catch(() => {});
        }),
      ),
    ),
  );
});
// A file that is not kept yet. When there is a newer version by now, this one can't have it any more: the page says that it did not come, and opens with
// the new one when it is asked to try again.
async function first(name) {
  const r = await get(name);
  if (r) await (await caches.open(STORE)).put(name, r.clone());
  else await registration.update().catch(() => {});
  return r ?? Response.error();
}
addEventListener('fetch', (e) => {
  const { request } = e,
    url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (font(request.url)) {
    const fetched = caches.match(request.url).then(
      (kept) =>
        kept ??
        fetch(request).then((r) => {
          if (r.ok) {
            const copy = r.clone();
            caches.open(FONTS).then((c) => c.put(request.url, copy));
          }
          return r;
        }),
    );
    // The page waits for its font sheet before it starts. On a line that neither answers nor fails it would wait for good,
    // so it goes on without one; the sheet is still kept for next time if it does come.
    e.respondWith(Promise.race([fetched, new Promise((r) => setTimeout(() => r(Response.error()), PATIENCE))]));
    e.waitUntil(fetched.catch(() => {}));
    return;
  }
  const scope = new URL(registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const name = request.mode === 'navigate' ? './' : url.pathname.slice(scope.pathname.length); // whatever comes after ? is for the page
  e.respondWith(
    caches
      .open(STORE)
      .then((c) => c.match(new URL(name || './', scope).href))
      .then((kept) => kept ?? (name in TOLD ? first(name) : fetch(request))),
  );
});
