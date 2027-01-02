// The only script in index.html. It decides which edition this page is for, by the link that was opened or else by what a new game begins with, and
// puts that edition's main.ts on the page. Of an edition it may import about.ts and nothing else, so that deciding costs next to nothing.
import { about as christmas } from './editions/christmas/about.ts';
import { about as village } from './editions/village/about.ts';
import { choose } from './shared/about.ts';
import { trying } from './shared/trying.ts';

const EDITIONS = [christmas, village];
// Every file that each edition begins with, filled in by tools/build.mjs: asked for all at once, or they would come one after another as they import each other.
const FILES: Record<string, string[]> = JSON.parse('{}');

// Without the switch there is only Christmas, which says that a village's link did not come through.
const { id } = choose(
  EDITIONS.filter((e) => e.released || trying()),
  location.hash,
);
for (const href of FILES[id] ?? []) {
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = href;
  document.head.append(link);
}
const entry = document.createElement('script');
entry.type = 'module';
entry.src = `js/editions/${id}/main.js`;
// What index.html says until then is about Christmas, so any other edition has to say that it is on its way.
entry.addEventListener('load', () => (entry.dataset.here = ''));
entry.addEventListener('error', () => import('./shared/late.ts').then(({ missing }) => missing()));
document.head.append(entry);
if (id !== christmas.id) import('./shared/late.ts').then(({ wait }) => wait(entry));
