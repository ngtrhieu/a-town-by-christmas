// Where to stand to photograph one thing in a full town. Nothing here is guessed: the thing is drawn very small on its own,
// and again with everything around it, and the pixels are counted.
import { camera, FOV, type Camera, type Item, type Renderer, type View } from './render.ts';
import type { Mat4x3 } from './mesh.ts';

const W = 52,
  H = 64,
  ASPECT = 260 / 320,
  FILL = 0.74;

// solid: what is drawn, with `of`, the plot it belongs to. own(item): 0, 1, or 2 for the part of it within `spot` [x, z, r].
type Seen = Item & { m: Mat4x3; id: number; own: number };
export type Shot = { yaw: number; pitch: number; dist: number; target: number[] }; // where the camera stands
export type Verdict = { clear: number; cut: number; n: number; by: Map<number, number> };
export class Photographer {
  declare gfx: Renderer;
  declare spot: number[];
  declare time: number;
  declare all: Seen[];
  declare alone: Seen[];
  declare without: Set<number>;
  declare mine: Set<number>;
  constructor(gfx: Renderer, solid: Item[], own: (it: Item) => number, spot: number[], time: number) {
    this.gfx = gfx;
    this.spot = spot;
    this.time = time;
    this.all = solid.map((it) => ({ mesh: it.mesh, m: it.m!, id: (it.of ?? -1) + 1, own: own(it) }));
    this.alone = this.all.filter((it) => it.own);
    this.without = new Set();
    this.mine = new Set(this.alone.map((it) => it.id - 1));
  }
  see(views: View[]) {
    return this.gfx.survey(views, W, H, this.spot, this.time);
  }
  // How far away the far side of it is: whatever is behind that hides nothing.
  back(c: Camera) {
    return Math.max(
      ...this.alone.map(({ own, mesh: { mid: q, reach }, m }) =>
        own > 1
          ? Infinity
          : reach * Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[3], m[4], m[5]), Math.hypot(m[6], m[7], m[8])) +
            [0, 1, 2].reduce(
              (s, k) => s + (m[k] * q[0] + m[3 + k] * q[1] + m[6 + k] * q[2] + m[9 + k] - c.pos[k]) * c.F[k],
              0,
            ),
      ),
    );
  }
  // The outline of the thing on its own, from each side: [middle to left, down, right, up], in units at the target. Null if there is nothing to see.
  outline(cams: Camera[]) {
    const px = this.see(cams.map((c) => ({ vp: c.vp, list: this.alone, alone: true })));
    return px.map((d) => {
      let l = W,
        r = -1,
        b = H,
        t = -1,
        n = 0;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (d[(y * W + x) * 4 + 1]) {
            n++;
            l = Math.min(l, x);
            r = Math.max(r, x);
            b = Math.min(b, y);
            t = Math.max(t, y);
          }
      return n ? { l, r: r + 1, b, t: t + 1, n, edge: l === 0 || b === 0 || r === W - 1 || t === H - 1 } : null;
    });
  }
  // The same direction, moved so that all of it is in the picture, with some room to spare.
  frame(ways: number[][], base: { target: number[]; dist: number }, least: number): (Shot | null)[] {
    for (let far = base.dist * 2.2, go = 0; ; far *= 2, go++) {
      const cams = ways.map(([yaw, pitch]) => camera({ aspect: ASPECT, yaw, pitch, dist: far, target: base.target })),
        all = this.outline(cams);
      if (go < 3 && all.some((o) => o?.edge)) continue;
      return all.map((o, i) => {
        const [yaw, pitch] = ways[i];
        if (!o) return null;
        const c = cams[i],
          tall = 2 * FOV * far,
          wide = tall * ASPECT,
          u = ((o.l + o.r) / 2 / W - 0.5) * wide,
          v = ((o.b + o.t) / 2 / H - 0.5) * tall;
        return {
          yaw,
          pitch,
          target: base.target.map((q, k) => q + c.R[k] * u + c.U[k] * v),
          dist: Math.max(least, (((o.t - o.b) / H) * far) / FILL, (((o.r - o.l) / W) * far) / FILL),
        };
      });
    }
  }
  // Of each picture: how much of the thing is not behind something else, how much of its outline runs off the edge, and which plots are in the way.
  judge(shots: Shot[]): Verdict[] {
    const cams = shots.map((s) => camera({ aspect: ASPECT, ...s })),
      rest = this.all.filter((it) => !this.without.has(it.id - 1) || it.own),
      px = this.see([
        ...cams.map((c) => ({ vp: c.vp, list: this.alone, alone: true })),
        ...cams.map((c) => ({ vp: c.vp, list: this.gfx.within(rest, c, this.back(c)) })),
      ]);
    return shots.map((s, i) => {
      const a = px[i],
        b = px[i + shots.length],
        by = new Map<number, number>();
      let n = 0,
        seen = 0,
        cut = 0;
      for (let k = 1; k < a.length; k += 4)
        if (a[k]) {
          const x = (k >> 2) % W,
            y = Math.floor((k >> 2) / W);
          if (!x || !y || x === W - 1 || y === H - 1) cut++;
          n++;
          if (b[k]) seen++;
          else by.set(b[k - 1] - 1, (by.get(b[k - 1] - 1) ?? 0) + 1);
        }
      return { clear: n ? seen / n : 0, cut, n, by };
    });
  }
  // From where it is always taken if it can be seen from there; or else from the side, or from above; and if it is walled in,
  // whatever is still in front of it is left out of the picture.
  compose(base: Shot, least: number) {
    const first = this.frame([[base.yaw, base.pitch]], base, least)[0];
    if (!first) return null;
    const [f] = this.judge([first]);
    let best: Shot & Verdict = { ...first, ...f };
    if (f.clear >= 0.9) return this.closer(best, least);
    const ways = [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.8, -1.8, 2.45, -2.45, Math.PI]
      .flatMap((d) =>
        [base.pitch, 0.58, 0.85].map((p) => [
          base.yaw + d,
          Math.max(base.pitch, p),
          0.015 * Math.abs(d) + 0.15 * Math.max(0, p - base.pitch),
        ]),
      )
      .sort((a, b) => a[2] - b[2]);
    let score = f.clear;
    for (let at = 0; at < ways.length && score < 0.88; at += 6) {
      // the smallest moves first, a few at a time, and no more than it takes: a phone has to do this too
      const some = ways.slice(at, at + 6),
        shots = this.frame(some, base, least),
        seen = this.judge(shots.map((s) => s ?? first));
      shots.forEach((s, i) => {
        const v = seen[i].clear - some[i][2];
        if (s && v > score) {
          score = v;
          best = { ...s, ...seen[i] };
        }
      });
    }
    for (let go = 0; go < 3 && best.clear < 0.82; go++) {
      const most = [...best.by].filter(([i, n]) => i >= 0 && !this.mine.has(i) && n > best.n * 0.04);
      if (!most.length) break;
      most.forEach(([i]) => this.without.add(i));
      Object.assign(best, this.judge([best])[0]);
    }
    return this.closer(best, least);
  }
  closer(best: Shot & Verdict, least: number): Shot & Verdict {
    best = { ...best, ...this.judge([best])[0] };
    const near = this.frame([[best.yaw, best.pitch]], { target: best.target, dist: best.dist * 0.65 }, least)[0];
    const seen = near && this.judge([near])[0];
    return seen && seen.clear > best.clear - 0.04 ? { ...best, ...near, ...seen } : best;
  } // once more from where it is taken, since what is near looks larger; but not from behind a wall
}
