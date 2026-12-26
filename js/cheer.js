// What floats up after every build: how many are left, now and then something seasonal instead, and two fixed lines at the end.
// It knows nothing of the town but that number, and its dice are its own: neither the town's seed nor the link ever hears of them.

export const READ = 2200, LINGER = 4000; // milliseconds: long enough to read, and longer for the two at the end
const gap = (rand) => 3 + Math.floor(rand() * 3); // builds from one seasonal line to the next

// `left` is how many builds there are after this one, `pool` the seasonal lines of the language of the moment, and `memo` an object to remember things in, a new one for each town.
// Gives { say } for a line that is looked up in js/words.js, or { flair } for one from the pool. Both may hold {n}.
export function cheer(left, memo, pool, rand = Math.random) {
  if (left <= 0) return { say: 'Merry Christmas!', hold: LINGER };
  if (left === 1) return { say: 'Last build, make it count.', hold: LINGER };
  memo.wait = (memo.wait ?? gap(rand)) - 1; if (memo.wait > 0) return { say: '{n} left', hold: READ };
  const fresh = pool.filter((line) => line !== memo.last); memo.wait = gap(rand); memo.last = fresh[Math.floor(rand() * fresh.length)];
  return { flair: memo.last, hold: READ };
}
