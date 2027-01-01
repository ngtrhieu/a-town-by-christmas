// Keeps the game playable with no connection. tools/build.mjs fills in the two lines below and puts this in _site/sw.js.
// Every version has a store of its own, filled completely before the version is used, so that one page is never made of two versions.
const VERSION = '{{version}}';
const FILES = [/* {{files}} */];
const STORE = `atbc-${VERSION}`,
  FONTS = 'atbc-fonts',
  PATIENCE = 4000;
const font = (url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);

addEventListener('install', (e) => {
  // past the browser's own cache, which may still hold the version before
  e.waitUntil(
    caches
      .open(STORE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => skipWaiting()),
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
      .then((kept) => kept ?? fetch(request)),
  );
});
