// The eye: where the globe sits on the screen in each state, how it turns and zooms, and where things in the room are on the screen.
import { camera, rayOf, FOV } from './render.ts';
import { canvas, world, game, wide, low } from './game.ts';
import type { Camera } from './render.ts';
import type { Point } from './game.ts';

interface Framed {
  yaw: number;
  pitch: number;
  zoom: number;
  want: number;
  at: number[];
  spin: number;
  sx: number;
  sy: number;
  fit: number;
  jolt: number;
  joltV: number;
  frame: number[];
  to?: number[];
  free?: boolean;
  home?: number[] | null;
  seek?: number[] | null;
}
export const view = {
  yaw: 0.5,
  pitch: 0.3,
  zoom: 1,
  want: 1,
  at: [0, 0],
  spin: 0,
  sx: 0,
  sy: 0,
  fit: 1,
  jolt: 0,
  joltV: 0,
} as Framed;
export function framing(): number[] {
  // where the globe sits on screen in each state: x, y shift and the share of the screen it may fill
  if (game.state === 'title' && game.gift && wide()) return [0, 0.16, 0.71, 1]; // room for what came with it
  if (game.state === 'title')
    return wide()
      ? [0.4, 0.09, 0.86, 0.6]
      : game.gift && low()
        ? [0, 0.56, 0.5, 0.86]
        : [0, game.gift ? 0.43 : 0.36, 0.6, 0.98];
  if (game.state === 'moment') return wide() ? [0, 0.12, 0.82, 1] : [0, 0.1, 0.8, 1.04]; // nothing but the globe
  if (game.state === 'play' || game.state === 'finale')
    return wide() ? [0, 0.22, 0.7, 1] : low() ? [0, 0.24, 0.66, 0.9] : [0, 0.15, 0.8, 1.04]; // keeps the nameplate clear of the words
  return wide() ? [0, 0.22, 0.7, 1] : [0, 0.15, 0.8, 1.04];
}
export function eye() {
  // Zooming in moves the eye towards whatever was under the finger, right through the glass.
  const aspect = canvas.width / canvas.height,
    z = Math.min(1, (view.zoom - 1) / 1.6),
    [x, y] = view.at,
    h = Math.max(0, game.town?.land.at(x / world.k, y / world.k) ?? 0) * world.k;
  return camera({
    yaw: view.yaw + view.jolt * 0.05,
    pitch: Math.max(view.pitch, 0.32 * z),
    dist: far() / view.zoom,
    target: [x * z, 4.9 + (h * 0.8 - 4) * z, y * z],
    shift: [view.frame[0] * (1 - z) + view.jolt * 0.03, view.frame[1] * (1 - z)],
    aspect,
  });
}
const far = () => {
  const [, , fh, fw] = view.frame;
  return Math.max(9.6 / (FOV * fh), 11.7 / (FOV * (canvas.width / canvas.height) * fw));
};
export const room = () => far() * FOV * (canvas.width / canvas.height); // half the width of the table you can see
export const nearest = () => far() / 13; // the most you can zoom
// Where a point of the room is on the screen, in CSS pixels.
export function seen(cam: Camera, [x, y, z]: number[]) {
  const c = Math.cos(cam.yaw),
    s = Math.sin(cam.yaw);
  return shown(cam, [c * x + s * z, y, -s * x + c * z]);
} // on the table, which stays put while the globe turns
export function shown(cam: Camera, q: number[]): number[] | null {
  const p = [...q, 1],
    o = [0, 1, 3].map((r) => p.reduce((t, v, k) => t + v * cam.vp[k * 4 + r], 0));
  return o[2] > 0 ? [((o[0] / o[2] + 1) / 2) * innerWidth, ((1 - o[1] / o[2]) / 2) * innerHeight] : null;
}
export function touched(px: number, py: number) {
  // something on the table or the stand?
  if (view.zoom > 1.7) return null;
  const cam = eye();
  for (const name of ['switch', 'card', 'binder', 'plate'] as const) {
    const q = world.table.corners(name)?.map((p) => seen(cam, p));
    if (!q || q.includes(null)) continue;
    const c = [0, 1].map((k) => q.reduce((t, p) => t + p![k], 0) / 4),
      pad = name === 'switch' ? 14 : 5;
    const g = q.map((p) => {
      const l = Math.hypot(p![0] - c[0], p![1] - c[1]) || 1;
      return p!.map((v, k) => v + ((v - c[k]) / l) * pad);
    });
    if (
      g.every((a, i) => {
        const b = g[(i + 1) % 4];
        return (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]) <= 0;
      })
    )
      return name;
  }
  return null;
}
export const spot = (cell: number) => {
  const g = game.town.grid[cell].c;
  return shown(game.cam!, [g[0] * world.k, (0.1 + game.town.land.at(...g)) * world.k, g[1] * world.k]);
}; // where a plot is on the screen
export const at = (e: { clientX: number; clientY: number }): Point => [
  (e.clientX / innerWidth) * 2 - 1,
  1 - (e.clientY / innerHeight) * 2,
];
export const plotAt = (e: PointerEvent) => {
  const cam = eye();
  return world.pick(cam.pos, rayOf(cam, ...at(e)));
};
export const facing = () => [Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2 + 0.12, wide() ? 0.4 : 0.56]; // as a new globe is first seen, by the shortest way round
export const zoom = (k: number, px = innerWidth / 2, py = innerHeight / 2) => {
  if (game.state === 'moment') return;
  const was = view.want;
  view.want = Math.min(nearest(), Math.max(1, was * k));
  if (view.want <= was) return;
  const cam = eye(),
    d = rayOf(cam, (px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2);
  if (d[1] >= -0.02) return;
  const t = (0.5 - cam.pos[1]) / d[1],
    p = [cam.pos[0] + d[0] * t, cam.pos[2] + d[2] * t],
    f = Math.min(1, (1 - was / view.want) * 1.5);
  aimAt(view.at.map((v, i) => v + (p[i] - v) * f));
};
export const aimAt = (p: number[]) => {
  const l = Math.hypot(...p),
    k = l > 8.2 ? 8.2 / l : 1;
  view.at = p.map((v) => v * k);
};
export function slide(dx: number, dy: number) {
  const z = Math.min(1, (view.zoom - 1) / 1.6);
  if (z < 0.03) return;
  const u = (2 * FOV * far()) / view.zoom / innerHeight / Math.max(0.3, z),
    c = Math.cos(view.yaw),
    s = Math.sin(view.yaw),
    v = dy / Math.max(0.4, Math.sin(Math.max(0.32, view.pitch)));
  aimAt([view.at[0] - (dx * c + v * s) * u, view.at[1] - (-dx * s + v * c) * u]);
}
export const PITCH = [0.08, 0.95];
