// What it brings: boxes, one line of everything there is to say, and two bars of a tune. See about.ts.
import { register } from '../../shared/edition.ts';
import { MODELS } from '../../shared/models.ts';
import { moods } from '../../shared/moods.ts';
import { about } from './about.ts';
import type { Edition } from '../../shared/edition.ts';
import type { Builder } from '../../shared/mesh.ts';
import type { Three } from '../../shared/about.ts';
import type { Lang } from '../../shared/words.ts';

const all = <T>(x: T): Record<Lang, T> => ({ en: x, zh: x, vi: x }),
  box = (b: Builder) => void b.box(0, 0.3, 0, 0.5, 0.6, 0.5, '#c5382c'),
  name: Three = ['The Moon', '月亮', 'Mặt trăng'];
MODELS.box = box;
MODELS.bare = () => {};
const day = {
  skyT: ['#5f9fcb', 0.85],
  skyB: ['#f3dccb', 0.72],
  sun: [-0.62, 0.62, 0.62],
  sunCol: ['#ffe6c4', 0.92],
  ambS: ['#a3c4ea', 0.44],
  ambG: ['#b9b4c0', 0.32],
  roomT: ['#a9cfc3', 0.62],
  roomB: ['#f1dcc2', 0.7],
  night: 0,
};

export const THIRD: Edition = {
  ...about,
  finale: 'moon',
  way: 'Somewhere',
  rules: {
    wonders: [{ id: 'moon', name: 'The Moon', hint: 'Finish.' }],
    after: (town, cell) => ({ kind: 'box', n: (town.cells[cell]?.n ?? 0) + 1 }),
    why: () => null,
    survey: (town) => ({
      looks: town.cells.map((c) => (c ? 'box' : 'bare')),
      wonders: new Map(town.done ? [['moon', 0]] : []),
      rinks: [],
      forests: [],
      lamps: [],
      homes: [],
      track: new Map(),
      lines: [],
    }),
    population: () => 1,
    numbered: false,
    names: 1,
    call: () => 0,
    recall: () => 0,
    syllables: () => ['Third'],
    nameOf: () => 'Third',
    plan: () => ({ start: 0, every: 1 }),
  },
  voice: {
    lines: { 'The Moon': [...name] },
    tally: all({ front: () => '', made: () => '', found: () => '' }),
    ways: all(() => ['Somewhere']),
    ideas: all(() => [['Hello.'], {}]),
    holds: {},
    cheers: all(['One more.']),
    quips: all({ any: ['Hm.'] }),
    opening: all('Hello.'),
  },
  hints: { 0: 'Finish.' },
  lessons: { build: 'build', postcard: 'postcard' },
  clock: {
    date: () => ['Third', {}],
    left: (n) => ['{n} left', { n }],
    brief: (n) => ['{n} left', { n }],
    light: () => 0,
    dark: () => false,
    lamps: () => 0,
  },
  tune: {
    id: 'third',
    bars: [0, 1].map(() => ({ notes: [[60, 0, 2]], chord: [48, 52, 55] })),
    cuts: [1],
    metre: 2,
    beat: 0.5,
    hands: () => [0, 1, 2, 3, 4].map(() => () => {}),
    chords: { plain: [0, 1, 2, 1], soft: [0, 1, 2, 1], last: [0, 1, 2, 2] },
    bed: 0.5,
    led: false,
    before: [],
    toll: () => {},
    peal: { strikes: [0], strike: () => {} },
  },
  card: { snow: false, back: '#123', rays: '#234', flecks: '255,255,255', edge: '#345', word: '#456' },
  scene: {
    light: moods([
      { t: 0, ...day },
      { t: 1, ...day },
    ]),
    starry: () => false,
    moon: true,
    flurries: false,
    petals: null,
    field: true,
    dust: [1, 1, 1],
    rim: () => {},
    bulb: box,
    tracks: () => {},
    beside: () => null,
    grounds: () => ({ play: [], fetch: [], clear: new Set() }),
    woods: false,
    crowd: 0,
    folk: () => ['box', box],
  },
  populate: () => {},
};
register(THIRD);
