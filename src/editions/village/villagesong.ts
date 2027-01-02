// What A Village by Midnight plays.
import type { Bar, Kit, Note, Tune } from '../../shared/song.ts';

const C = [48, 55, 60, 64];
const F = [53, 57, 60, 65];
const G = [43, 55, 59, 62];
const G7 = [43, 53, 59, 62];
// The tune is "Xuân Đã Về" (Spring Has Come), written by Minh Kỳ (1930 to 1975) and printed in 1954: a song of Tết that everybody in Vietnam
// can sing. It has two beats to a bar. The notes and chords are from a transcription for bamboo flute, and the rhythm follows its words and chords.
// The refrain is sixteen bars, and half of the middle part is eight, which makes twenty-four: one for each hour. "Xuân đã" comes before the first
// strong beat, so the last bar leads back into it. Each note is pitch, beat, and how long.
const AM = [45, 57, 60, 64],
  DM = [50, 57, 62, 65],
  EM = [52, 55, 59, 64];
const LEAD_IN: Note[] = [
  [64, 1, 0.5],
  [67, 1.5, 0.5],
]; // xuân đã
const SPRING: Bar[] = (
  [
    ['60 0 1 64 1 .5 67 1.5 .5', C], // về, xuân đã
    ['60 0 1 64 1 .5 67 1.5 .5', C], // về, kìa bao
    ['72 0 .5 67 .5 .5 64 1 .5 67 1.5 .5', C], // ánh xuân về tràn
    ['72 0 .25 72 .25 .25 72 .5 .5 69 1 .5 72 1.5 .5', AM], // lan mênh mang, trên cánh
    ['65 0 1 69 1 .5 72 1.5 .5', F], // đồng, chim hót
    ['65 0 1 69 1 .5 72 1.5 .5', F], // mừng, đang thướt
    ['69 0 .5 67 .5 .5 64 1 .5 65 1.5 .5', AM], // tha từng đàn tung
    ['67 0 .25 67 .25 .25 67 .5 .5 64 1 .5 67 1.5 .5', G], // bay vui say, xuân đã
    ['60 0 1 64 1 .5 67 1.5 .5', C], // về, xuân đã
    ['60 0 1 64 1 .5 67 1.5 .5', C], // về, ngàn hoa
    ['71 0 .5 67 .5 .5 64 1 .5 67 1.5 .5', EM], // hé môi cười tươi
    ['71 0 .25 71 .25 .25 71 .5 .5 71 1 .5 74 1.5 .5', EM], // đón gió mới, xuân đã
    ['67 0 1 71 1 .5 74 1.5 .5', G], // về, xuân đã
    ['67 0 1 67 1 .5 69 1.5 .5', G], // về, ta hát
    ['67 0 .5 65 .5 .5 64 1 .5 62 1.5 .5', G7], // vang lên câu ca
    ['60 0 .5 55 .5 .5 60 1 1', C], // mừng chào xuân
    ['67 0 .5 69 .5 .5 71 1 .5 72 1.5 .5', G], // một bài ca đón
    ['67 0 1 67 1 1', C], // chào mừng
    ['65 0 .5 67 .5 .5 69 1 .5 72 1.5 .5', F], // hoà theo tiếng pháo
    ['65 0 1 65 1 1', G], // đì đùng
    ['64 0 .5 65 .5 .5 67 1 .5 69 1.5 .5', C], // về gieo bao thắm
    ['64 0 1 64 1 1', AM], // tươi vui
    ['62 0 .5 64 .5 .5 65 1 .5 62 1.5 .5', DM], // lòng ta thấy yêu
    ['60 0 1 64 1 .5 67 1.5 .5', C], // đời, xuân đã
  ] as [string, number[]][]
).map(([line, chord]) => {
  const v = line.split(' ').map(Number);
  return { notes: v.flatMap((_, i) => (i % 3 ? [] : [[v[i], v[i + 1], v[i + 2]] as Note])), chord };
});
const skin = ({ tone }: Kit, t: number, v: number, to: AudioNode | undefined = undefined, deep = 1) => {
  tone('sine', 92 * deep, t, 0.5 * v, 0.003, 0.34, 0, to);
  tone('triangle', 148 * deep, t, 0.2 * v, 0.002, 0.11, 0, to);
};
const gong = ({ tone }: Kit, t: number, v: number) => {
  for (const [k, a, l] of [
    [1, 0.34, 5],
    [1.48, 0.12, 3.4],
    [2.03, 0.14, 2.6],
    [2.71, 0.07, 1.7],
    [3.6, 0.04, 0.9],
  ])
    tone('sine', 98 * k, t, a * v, 0.012, l, k > 1 ? 0 : 4);
};

export const SPRING_TUNE: Tune = {
  id: 'spring',
  bars: SPRING,
  cuts: [3.5, 7.5, 11.5, 16, 20, 23.5], // before the two notes that lead into the next line
  metre: 2,
  beat: 0.5,
  hands: (kit) => {
    const { hz, tone, pluck, flute } = kit;
    return [
      // houses: a zither
      (n, t, _, v, to) => pluck(hz(n + 12), t, 0.95 * v, 1.5, 1.012, to),
      // trees: a bamboo flute
      flute,
      // paddies: a single string, bent down to its note
      (n, t, d, v, to) => {
        pluck(hz(n + 12), t, 0.7 * v, Math.max(1.4, d + 0.9), 1.06, to);
        tone('sine', hz(n + 12), t, 0.1 * v, 0.05, Math.max(0.6, d), 0, to);
      },
      // lanterns: little gongs
      (n, t, _, v, to) =>
        [
          [1, 0.2, 2.4],
          [1.5, 0.05, 1.1],
          [2.4, 0.06, 0.8],
          [2.76, 0.04, 1.3],
        ].forEach(([k, a, l]) => tone('sine', hz(n + 12) * k, t, a * v, 0.004, l, 0, to)),
      // roads: a lute, with a tap on the drum. A drum alone could not carry the tune
      (n, t, _, v, to) => {
        pluck(hz(n), t, 1.1 * v, 0.8, 1.006, to);
        skin(kit, t, 0.22 * v, to, 1.5);
      },
    ];
  },
  chords: { plain: [0, 2, 1, 2], soft: [0, 2, 3, 2], last: [0, 1, 2, 3] },
  bed: 0.6,
  // The tune itself is always there, softly, and whoever is built joins in with it: a song that people know should never have to be guessed
  // from its accompaniment. A zither and a flute play it.
  led: true,
  before: LEAD_IN,
  // The drums keep time where the carol singers would be singing. "Tùng, cắc cắc": the low skin, then the rim.
  drums(kit, t, last, to) {
    skin(kit, t, 0.4, to);
    skin(kit, t + 0.5, 0.26, to, 1.5);
    if (last) skin(kit, t + 0.75, 0.2, to, 1.5);
  },
  toll: gong,
  // Midnight: the big drum gathers speed, and then the gong, twice.
  peal: {
    strikes: [0, 0.5, 0.95, 1.35, 1.7, 2, 2.25, 2.47, 2.66, 2.82, 2.96, 3.08, 3.2, 3.32, 3.44, 3.56, 3.9, 5.2],
    strike: (kit, i, t) => (i < 16 ? skin(kit, t, 0.6 + i * 0.03) : gong(kit, t, 1)),
  },
};
