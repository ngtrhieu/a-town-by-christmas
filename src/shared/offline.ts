// Playing with no connection (#44). The build writes sw.js, which keeps a copy of everything the page loads; this file asks the browser to use it.
// It is tried together with the village (trying.ts): no build but a Vercel preview has an sw.js, and there is none while working on the game.
import { here } from './about.ts';
import { trying } from './trying.ts';

const copies = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

export function setUpOffline() {
  if (!copies || document.documentElement.dataset.testing === undefined) return;
  if (!trying()) return void clear();
  const go = () =>
    navigator.serviceWorker
      .register('sw.js', { updateViaCache: 'none' })
      .then((r) => {
        r.active?.postMessage(opened());
        navigator.serviceWorker.ready.then((r) => r.active?.postMessage(opened()));
      })
      .catch(() => {});
  if (document.readyState === 'complete') go();
  else addEventListener('load', go);
}
// Somebody who has stopped trying it gets the page from the network again.
async function clear() {
  try {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const k of await caches.keys()) if (k.startsWith('atbc-')) await caches.delete(k);
  } catch {
    /* then there was none */
  }
}
// What the page has already loaded, so that the first visit is enough: its edition, which is not kept until somebody opens it, and its fonts.
const opened = () => ({
  edition: here().id,
  keep: performance
    .getEntriesByType('resource')
    .map((e) => e.name)
    .filter((n) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(n)),
});

// A link from a later edition, opened by an older copy of the game: fetch the new one and open the link again, once.
// The answer is whether this is the newest there is: then the link is a broken one after all.
export async function renew(): Promise<boolean> {
  if (!copies || !trying()) return true;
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
