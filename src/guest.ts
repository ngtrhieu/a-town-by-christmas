// A Village by Midnight comes only when it is asked for: whoever plays Christmas never downloads its files. main.ts asks, and waits, before it
// puts anything on the stand, so every other part may take for granted that whoever shows a village has it.
// Nothing else may import a village file, except for its types; the village's own files may.
export interface Guest {
  rules: typeof import('./village.ts');
  words: typeof import('./villagewords.ts');
  models: typeof import('./villagemodels.ts');
  life: typeof import('./villagelife.ts');
  beside: typeof import('./villagebeside.ts');
}
export let guest: Guest | undefined; // not here yet, or never asked for
const waiting: ((guest: Guest) => void)[] = [];

// For a part that keeps a table with something of the village in it: now if the village is here, or else as it arrives.
export function welcome(fn: (guest: Guest) => void) {
  if (guest) fn(guest);
  else waiting.push(fn);
}
export const village = (): Guest => {
  if (!guest) throw new Error('a village, and nobody asked for its files: see src/guest.ts');
  return guest;
};
// All seven at once: they import each other, and would otherwise come one after another.
export async function invite() {
  if (guest) return;
  const [rules, words, models, life, beside] = await Promise.all([
    import('./village.ts'),
    import('./villagewords.ts'),
    import('./villagemodels.ts'),
    import('./villagelife.ts'),
    import('./villagebeside.ts'),
    import('./villagescenes.ts'),
    import('./villagevaried.ts'),
  ]);
  if (guest) return; // asked for twice
  guest = { rules, words, models, life, beside };
  for (const fn of waiting.splice(0)) fn(guest);
}
