// What floats up after every build: how many are left, now and then something seasonal instead, and two fixed lines at the end.
// It knows nothing of the town but that number, and its dice are its own: neither the town's seed nor the link ever hears of them.

export const READ = 2200,
  LINGER = 4000; // milliseconds: long enough to read, and longer for the two at the end
const gap = (rand: () => number) => 3 + Math.floor(rand() * 3); // builds from one seasonal line to the next

// `left` is how many builds there are after this one, `pool` the seasonal lines of the language of the moment, and `memo` an object to remember things in, a new one for each town.
// No seasonal line comes twice in one town: once they have all been, it is the plain count to the end.
// Gives { say } for a line that is looked up in src/shared/words.ts, or { flair } for one from the pool. Both may hold {n}.
export interface CheerMemo {
  said?: Set<string>;
  wait?: number;
}
export interface Cheer {
  say?: string;
  flair?: string;
  hold: number;
}
export function cheer(left: number, memo: CheerMemo, pool: string[], rand = Math.random): Cheer {
  if (left <= 0) return { say: 'Merry Christmas!', hold: LINGER };
  if (left === 1) return { say: 'Last build, make it count.', hold: LINGER };
  const said = (memo.said ??= new Set()),
    fresh = pool.filter((line) => !said.has(line));
  memo.wait = (memo.wait ?? gap(rand)) - 1;
  if (memo.wait > 0 || !fresh.length) return { say: '{n} left', hold: READ };
  const flair = fresh[Math.floor(rand() * fresh.length)];
  memo.wait = gap(rand);
  said.add(flair);
  return { flair, hold: READ };
}
