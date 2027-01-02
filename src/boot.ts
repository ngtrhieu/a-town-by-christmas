// The only script in index.html. It decides which edition this page is for, by the link that was opened or else by what a new game begins with, and
// puts that edition's main.ts on the page. Of an edition it may import about.ts and nothing else, so that deciding costs next to nothing.
import { about as christmas } from './editions/christmas/about.ts';
import { about as village } from './editions/village/about.ts';
import { trying } from './shared/trying.ts';

const EDITIONS = [christmas, village];
// Every file that each edition begins with, filled in by tools/build.mjs: asked for all at once, or they would come one after another as they import each other.
const FILES: Record<string, string[]> = JSON.parse('{}');

// As decode in shared/link.ts finds it. Without the switch there is only Christmas, which says that a village's link did not come through.
const letter = new RegExp(`[#&]([${EDITIONS.map((e) => e.letters).join('')}])=`).exec(location.hash)?.[1],
  { id } = trying() ? (EDITIONS.find((e) => letter && e.letters.includes(letter)) ?? village) : christmas;

// While the village is being tried, every page asks for it (shared/guest.ts).
for (const href of new Set([...(FILES[id] ?? []), ...((trying() && FILES.village) || [])])) {
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = href;
  document.head.append(link);
}
const entry = document.createElement('script');
entry.type = 'module';
entry.src = `js/editions/${id}/main.js`;
document.head.append(entry);
