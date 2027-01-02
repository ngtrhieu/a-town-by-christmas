// The light in the globe: a few moments of the day written down, and everything in between worked out.
import { rgb } from './mesh.ts';
import type { Light } from './render.ts';

type Moods = Light & Record<string, number & number[]>; // to go through every colour alike
// Colours are written as [colour, how bright], and `t` is when.
const colours = (m: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(m).map(([k, v]) => [
      k,
      Array.isArray(v) && typeof v[0] === 'string' ? rgb(v[0]).map((x) => x * (v[1] as number)) : v,
    ]),
  ) as unknown as Moods;
export function moods(written: Record<string, unknown>[]): (t: number) => Light {
  const all = written.map(colours);
  return (t) => blend(all, t);
}
function blend(MOODS: Moods[], t: number): Light {
  let i = 0;
  while (i < MOODS.length - 2 && t > MOODS[i + 1].t) i++;
  const a = MOODS[i] as Moods,
    b = MOODS[i + 1] as Moods,
    f = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))),
    out: Moods = {} as Moods;
  for (const k in a)
    out[k] = (Array.isArray(a[k]) ? a[k].map((v, j) => v + (b[k][j] - v) * f) : a[k] + (b[k] - a[k]) * f) as number &
      number[];
  return out;
}
