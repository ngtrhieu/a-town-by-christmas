// "Silent Night" (Franz Xaver Gruber, 1818) is twenty-four bars long. So is Advent.
import type { Bar, Kit, Note, Tune } from '../../shared/song.ts';

const C4 = 60,
  D4 = 62,
  E4 = 64,
  F4 = 65,
  G4 = 67,
  A4 = 69,
  B4 = 71,
  C5 = 72,
  D5 = 74,
  E5 = 76,
  F5 = 77;
const C = [48, 55, 60, 64],
  F = [53, 57, 60, 65],
  G = [43, 55, 59, 62],
  G7 = [43, 53, 59, 62];
const night: Note[] = [
    [G4, 0, 1.5],
    [A4, 1.5, 0.5],
    [G4, 2, 1],
  ],
  hold: Note[] = [[E4, 0, 3]];
const round: Note[] = [
    [A4, 0, 2],
    [A4, 2, 1],
  ],
  tender: Note[] = [
    [C5, 0, 1.5],
    [B4, 1.5, 0.5],
    [A4, 2, 1],
  ];
const CAROL: Bar[] = (
  [
    [night, C],
    [hold, C],
    [night, C],
    [hold, C],
    [
      [
        [D5, 0, 2],
        [D5, 2, 1],
      ],
      G,
    ],
    [[[B4, 0, 3]], G7],
    [
      [
        [C5, 0, 2],
        [C5, 2, 1],
      ],
      C,
    ],
    [[[G4, 0, 3]], C],
    [round, F],
    [tender, F],
    [night, C],
    [hold, C],
    [round, F],
    [tender, F],
    [night, C],
    [hold, C],
    [
      [
        [D5, 0, 2],
        [D5, 2, 1],
      ],
      G,
    ],
    [
      [
        [F5, 0, 1.5],
        [D5, 1.5, 0.5],
        [B4, 2, 1],
      ],
      G7,
    ],
    [[[C5, 0, 3]], C],
    [[[E5, 0, 3]], C],
    [
      [
        [C5, 0, 1],
        [G4, 1, 1],
        [E4, 2, 1],
      ],
      C,
    ],
    [
      [
        [G4, 0, 1.5],
        [F4, 1.5, 0.5],
        [D4, 2, 1],
      ],
      G7,
    ],
    [[[C4, 0, 3]], C],
    [[[C5, 0, 3]], C],
  ] as [Note[], number[]][]
).map(([notes, chord]) => ({ notes, chord }));
function bell({ hz, tone }: Kit, n: number, t: number, v: number, ring: number) {
  const f = hz(n);
  [
    [0.5, 0.16, 1.2],
    [1, 0.2, 1],
    [1.2, 0.05, 0.7],
    [1.5, 0.05, 0.6],
    [2, 0.13, 0.6],
    [3, 0.05, 0.35],
    [4.1, 0.03, 0.2],
  ].forEach(([k, a, l]) => tone('sine', f * k, t, a * v, 0.003, ring * l));
}

// Christmas Eve: eight bells run down the scale twice, then the big one tolls.
const SCALE = [84, 83, 81, 79, 77, 76, 74, 72];
export const CAROL_TUNE: Tune = {
  id: 'carol',
  bars: CAROL,
  // The end of a line that has come home to C. "All is calm" has not (it wants "all is bright"), so those lines are sung in pairs.
  cuts: [0, 2, 4, 8, 12, 16, 20],
  metre: 3,
  beat: 0.44,
  hands: ({ hz, tone, flute }) => [
    // houses: a wooden music box
    (n, t, d, v, to) => {
      const f = hz(n + 12);
      tone('sine', f, t, 0.3 * v, 0.003, 1.3, 0, to);
      tone('triangle', f * 2, t, 0.05 * v, 0.002, 0.5, 0, to);
      tone('sine', f * 5.4, t, 0.05 * v, 0.001, 0.08, 0, to);
    },
    // pines: a breathy recorder
    flute,
    // ice: wet fingers on wine glasses
    (n, t, d, v, to) => {
      const f = hz(n + 24);
      tone('sine', f, t, 0.12 * v, 0.03, 2.2, -4, to);
      tone('sine', f, t, 0.12 * v, 0.05, 2.4, 4, to);
      tone('sine', f * 2.76, t, 0.025 * v, 0.004, 0.9, 0, to);
    },
    // lights: handbells
    (n, t, d, v, to) => {
      const f = hz(n + 12);
      [
        [1, 0.2, 2.2],
        [2, 0.12, 1.5],
        [3, 0.05, 0.9],
        [4.2, 0.035, 0.6],
      ].forEach(([k, a, l]) => tone('sine', f * k, t, a * v, 0.002, l, 0, to));
    },
    // rails: a harmonica, for the journey
    (n, t, d, v, to) => {
      const f = hz(n + 12),
        l = Math.max(0.35, d * 0.9);
      tone('square', f, t, 0.045 * v, 0.04, l + 0.25, -5, to);
      tone('sawtooth', f, t, 0.04 * v, 0.05, l + 0.25, 6, to);
      tone('sine', f, t, 0.12 * v, 0.04, l + 0.3, 0, to);
    },
  ],
  chords: { plain: [0, 2, 1, 3, 2, 1], soft: [0, 2, 3, 2, 1, 2], last: [0, 1, 2, 3, 2, 3] },
  bed: 1,
  led: false,
  before: [],
  toll: (kit, t, v) => bell(kit, 60, t, v, 4),
  peal: {
    strikes: [...[...Array(16).keys()].map((i) => i * 0.2 + (i > 7 ? 0.2 : 0)), 3.7, 5.1],
    strike: (kit, i, t) => (i < 16 ? bell(kit, SCALE[i % 8], t, 0.55, 1.3) : bell(kit, 60, t, 1, 4.5)),
  },
};
