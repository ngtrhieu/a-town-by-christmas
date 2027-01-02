// What Christmas brings to the game. Part of it is still in shared/, mixed with what every edition needs: its words in words.ts, who is about in life.ts,
// and most of what its towns are built of. They come here in the next step of #57.
import './districts.ts';
import { DEFAULT_WAY } from '../../shared/words.ts';
import { register } from '../../shared/edition.ts';
import { grounds } from '../../shared/fun.ts';
import { rng } from '../../shared/grid.ts';
import { MAT } from '../../shared/mesh.ts';
import { conifer, person } from '../../shared/models.ts';
import { tracks } from '../../shared/outdoors.ts';
import { DAYS, LATEST } from '../../shared/town.ts';
import { about } from './about.ts';
import { CAROL_TUNE } from './carol.ts';
import { HINTS } from './hints.ts';
import { mood } from './light.ts';
import { RULES } from './rules.ts';
import type { Clock, Edition, Scene } from '../../shared/edition.ts';

const clock: Clock = {
  date(town, playing) {
    const d = town.day,
      n = Math.min(DAYS, playing ? Math.floor(d) + 1 : Math.max(1, Math.ceil(d)));
    return [n === DAYS ? 'Christmas Eve' : playing && d % 1 ? 'December {n}, evening' : 'December {n}', { n }];
  },
  left: (n) => [n > 1 ? '{n} builds left' : n ? 'Last build' : '', { n }],
  brief: (n) => ['{n} left', { n }],
  light: (town) => (town.day / DAYS) ** 0.9,
  dark: (town) => town.day / DAYS > 0.5,
  lamps: (town) => Math.floor(town.day),
};
const scene: Scene = {
  light: mood,
  starry: (_, dusk) => dusk > 0.5,
  flurries: true,
  petals: null,
  field: false,
  dust: [0.9, 0.93, 1],
  rim: (b, r, x, z, y, full, size) =>
    conifer(b, r, x, z, full ? 0.24 + size * 0.3 : 0.42 + size * 0.8, { y, tint: 0.3 }),
  bulb(b, lit, i) {
    b.ball(0, 0, 0.07, 0.19, lit ? (i % 2 ? '#ffc766' : '#ff7a4a') : '#4a2024', lit ? MAT.bulb : MAT.bare, 0, 12);
  },
  tracks,
  joined: false,
  grounds,
  woods: true,
  deer: true,
  crowd: 1.7,
  folk: (k) => [`p${k % 9}`, (b) => person(b, rng((k % 9) * 31 + 5))],
};

export const CHRISTMAS: Edition = {
  id: about.id,
  title: 'Christmas',
  letters: { x: 4, y: LATEST },
  latest: LATEST,
  released: true,
  slot: '',
  finale: 'sleigh',
  postmark: { year: '2026', hour: '' },
  way: DEFAULT_WAY,
  rules: RULES,
  voice: null,
  hints: HINTS,
  lessons: { build: 'build', postcard: 'postcard' },
  clock,
  tune: CAROL_TUNE,
  card: { snow: true, back: '#1f5a50', rays: '#2a6d5f', flecks: '255,255,255', edge: '#7d1f1e', word: '#b8362b' },
  scene,
};
register(CHRISTMAS);
