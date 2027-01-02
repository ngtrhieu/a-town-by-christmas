// What every page knows about every edition, though it fetches only one of them: each edition's about.ts says it, and boot.ts, which may read those, hands
// over the ones that may be met. Whatever may concern another edition than the one on the page is asked here: whose a link is, which town to go back to,
// and the stamps in the other half of the binder. Everything else is asked of the `Edition` (edition.ts), and there is never more than one of those on a page.

export type Three = readonly [en: string, zh: string, vi: string];
export interface About {
  id: string;
  title: Three; // on its half of the binder
  letters: Readonly<Record<string, number>>; // what its links start with, and the number of the rules each stands for
  latest: number; // the rules that a new one is made with
  released: boolean; // until it is, only whoever is trying it (trying.ts) may meet it
  slot: string; // what comes after the names of what is kept on this device
  postmark: { readonly year: string; readonly hour: string }; // when its day was, whenever the card is opened
  stamps: readonly (readonly [id: string, ...name: Three])[]; // in the order of the binder
}

let all: About[] = [], // the oldest first
  on: About;
// boot.ts: these may be met, and the link says which of them the page is for. With no link it is the newest, which is what a new game begins with.
export function choose(editions: readonly About[], hash: string): About {
  all = [...editions].sort((a, b) => a.latest - b.latest);
  return (on = sent(hash) ?? front());
}
// An edition that arrives where boot.ts has not been, as in the tests.
export function arrive(edition: About) {
  if (all.some((a) => a.id === edition.id)) return;
  all = [...all, edition].sort((a, b) => a.latest - b.latest);
  on ??= edition;
}
export const editions = (): readonly About[] => all;
export const here = () => on; // the one on this page
export const front = () => all.at(-1)!;

// Whose link it is, or the address of whose own town, or null if nobody here has heard of it. The letter may come after the card.
export function sent(hash: string): About | null {
  const letters = all.flatMap((a) => Object.keys(a.letters)).join(''),
    letter = new RegExp(`[#&]([${letters}])=`).exec(hash)?.[1];
  return all.find((a) => (letter ? letter in a.letters : hash === `#${a.id}`)) ?? null;
}
// Where the town you are building in an edition is: a new game begins on the bare page, and any other has its name after it.
export const address = (a: About) => location.pathname + location.search + (a === front() ? '' : `#${a.id}`);
// An edition is never swapped for another on a page that is open: the page opens again with it.
export function reopen(a: About) {
  history.replaceState(null, '', address(a));
  location.reload();
}

export const KEY = (a: About) => 'atbc.town' + a.slot; // one of each edition, so that starting another never costs anybody their town
// The edition of the town to go back to, the newest if there are more of them, or null if there is none.
export const home = (): About | null =>
  all.findLast((a) => {
    try {
      return localStorage.getItem(KEY(a)) !== null;
    } catch {
      return false;
    }
  }) ?? null;
