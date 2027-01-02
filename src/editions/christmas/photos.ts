// How the wonders of Christmas are photographed for their stamps, and which of them come first.
import type { Photos, Pose } from '../../shared/edition.ts';

const rails: Pose = { rails: true },
  train: Pose = { rails: true, who: ['train'] };
export const PHOTOS: Photos = {
  first: [
    'hotel',
    'carousel',
    'balloon',
    'cablecar',
    'xmastree',
    'market',
    'lighthouse',
    'ponte',
    'ship',
    'castle',
    'chapel',
    'railway',
  ],
  poses: {
    viaduct: { rails: true, plain: true },
    arcade: rails,
    icefall: rails,
    highstation: rails,
    flyover: rails,
    treetops: rails,
    crossing: rails,
    trestle: rails,
    tunnel: rails,
    lightarch: rails,
    icearch: rails,
    railway: train,
    roundtrip: train,
    express: train,
    aurora: { sky: true },
    fireworks: { sky: true, sparks: true },
    penguins: { who: ['penguin'], near: true, home: true },
    reindeer: { who: ['deer'], near: true },
    skaters: { who: ['skater'] },
    // at its best when it is neither climbing nor diving
    sleigh: {
      sky: true,
      who: ['sleigh', 'team'],
      times: [3, 5, 7, 9, 12, 15, 18],
      at: (world, time) => void (world.sleighBorn = world.time - time),
      from: (m, out) => ({
        pitch: 0.12,
        yaw: [1.2, -1.2]
          .map((s) => Math.atan2(m[6], m[8]) + s)
          .sort((a, b) => Math.cos(b - out) - Math.cos(a - out))[0],
      }),
      worse: (m) => (2 * Math.abs(m[7])) / Math.hypot(...m.slice(6, 9)),
    },
  },
  // the sleigh is somewhere in its flight, whatever else is photographed
  hold(world) {
    const { sleighBorn } = world;
    world.sleighBorn = world.time - 3;
    return () => void (world.sleighBorn = sleighBorn);
  },
};
