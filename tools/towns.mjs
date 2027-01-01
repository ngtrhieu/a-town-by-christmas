// What the tests of the town share: the materials by their number, and a few ways to look at the ground and lay track.
// It is here and not in test/, because node --test runs every file in there.
import assert from 'node:assert/strict';

export const [H, P, I, L, T] = [0, 1, 2, 3, 4],
  ALL = [H, P, I, L];
export const area = (p) =>
  Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * y, 0)) / 2;
export const plots = (town, kind) => town.grid.map((_, i) => i).filter((i) => town.land.kind[i] === kind);
export const lay = (town, cells) => {
  cells.forEach((c) => assert.ok(town.place(c, T), `track on plot ${c}`));
  return town.look.lines;
};
