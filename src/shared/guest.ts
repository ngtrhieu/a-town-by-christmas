// A Village by Midnight comes only when it is asked for: whoever plays Christmas never downloads its files. page.ts asks, and waits, before it
// puts anything on the stand, so every other part may take for granted that whoever shows a village has it.
// Nothing else may import anything of the village; the village's own files may. This is the one place where shared/ still reaches into an edition, until each
// page fetches only the edition it opens (the last step of #57): then this file goes, and so do the two exceptions to the rule.
// oxlint-disable-next-line editions/apart
export type Guest = typeof import('../editions/village/index.ts');
export let guest: Guest | undefined; // not here yet, or never asked for
const waiting: ((guest: Guest) => void)[] = [];

// For a part that keeps a table with something of the village in it: now if the village is here, or else as it arrives.
export function welcome(fn: (guest: Guest) => void) {
  if (guest) fn(guest);
  else waiting.push(fn);
}
export const village = (): Guest => {
  if (!guest) throw new Error('a village, and nobody asked for its files: see src/shared/guest.ts');
  return guest;
};
// Its files import each other, and would come one after another if boot.ts did not ask for all of them at once.
export async function invite() {
  if (guest) return;
  // oxlint-disable-next-line editions/apart
  const files = await import('../editions/village/index.ts');
  if (guest) return; // asked for twice
  guest = files;
  for (const fn of waiting.splice(0)) fn(files);
}
