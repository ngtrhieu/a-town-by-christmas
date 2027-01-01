// Playing with no connection (#44). The build writes sw.js, which keeps a copy of everything the page loads; this file asks the browser to use it.
// There is no sw.js while working on the game (`npm start`), so an old copy never gets in the way there.
const copies = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
const built = () => document.documentElement.dataset.offline !== undefined; // tools/build.mjs says so on the page

export function setUpOffline() {
  if (!copies || !built()) return;
  const go = () =>
    navigator.serviceWorker
      .register('sw.js', { updateViaCache: 'none' })
      .then((r) => {
        r.active?.postMessage(fonts());
        navigator.serviceWorker.ready.then((r) => r.active?.postMessage(fonts()));
      })
      .catch(() => {});
  if (document.readyState === 'complete') go();
  else addEventListener('load', go);
}
// The fonts the page has already loaded, so that the first visit is enough.
const fonts = () => ({
  keep: performance
    .getEntriesByType('resource')
    .map((e) => e.name)
    .filter((n) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(n)),
});

// A link from a later edition, opened by an older copy of the game: fetch the new one and open the link again, once.
// The answer is whether this is the newest there is: then the link is a broken one after all.
export async function renew(): Promise<boolean> {
  if (!copies || !built()) return true;
  if (!navigator.onLine) return false;
  try {
    const r = await navigator.serviceWorker.getRegistration();
    if (!r?.active) return true; // the page itself came over the network just now
    await r.update();
    const next = r.installing ?? r.waiting;
    if (!next || sessionStorage.getItem('atbc.renewed') === location.hash) return !next;
    const open = () => {
      if (next.state !== 'activated') return;
      sessionStorage.setItem('atbc.renewed', location.hash);
      location.reload();
    };
    next.addEventListener('statechange', open);
    open();
    return false;
  } catch {
    return false; // no connection, or nowhere to note that it was tried: the page already says what is the matter
  }
}
