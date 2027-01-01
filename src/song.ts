// "Silent Night" (Franz Xaver Gruber, 1818) is twenty-four bars long. So is Advent.
// While you build, the accompaniment plays softly and each new building takes up the tune to the end
// of a phrase. The finished town is the arrangement: each day's bar goes to whatever was built that day.
// The village (A Village by Midnight) does the same with "Xuân Đã Về", further down.
// The lever on the stand sets how loud all of it is, the sounds of the town (sounds.ts) included.

type Note = [pitch: number, at: number, beats: number];
export interface Bar {
  notes: Note[];
  chord: number[];
}
type Cast = number[][] | null; // the voices of each bar, the leader first
interface Run {
  at: number;
  bus: GainNode;
  bed: GainNode;
  cast: Cast;
  loud: number;
  next: number;
  until: number[];
}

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
// The village's tune is "Xuân Đã Về" (Spring Has Come), written by Minh Kỳ (1930 to 1975) and printed in 1954: a song of Tết that everybody in Vietnam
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
export let BARS = CAROL;
let village = false;
export function tune(id: 'christmas' | 'village') {
  if (village === (id === 'village')) return;
  village = id === 'village';
  BARS = village ? SPRING : CAROL;
  CUTS = village ? LINES : VERSES;
  METRE = village ? 2 : 3;
  BEAT = village ? 0.5 : 0.44;
  BAR = BEAT * METRE;
  if (run) band(clock(), run.bed.gain.value); // whoever is playing has lost count: from the top
}

export let METRE = 3, // beats to a bar
  BEAT = 0.44, // in seconds
  BAR = BEAT * METRE;

const LEVELS = [0, 0.3, 0.8]; // off, low, high
let ctx!: BaseAudioContext,
  out!: GainNode,
  wet!: ConvolverNode,
  choir!: GainNode,
  volume = 2,
  off = 0,
  wait: { at: number; level: number; cast: Cast } | null = null; // the first four are empty until there is sound
export const studio = () => ctx && { ctx, out, wet };

// Browsers start sound only from inside a tap, and Safari is strict about it. Until one has really started, `raw` waits
// and `ctx` stays empty: the clock runs on, the band waits, and whatever was meant for this very moment is kept for half a second.
let raw: AudioContext | null = null,
  soonest: [number, () => void][] = [];
export const awake = () => raw?.state === 'running';
export const soon = (fn: () => void) => {
  if (ctx) fn();
  else if (raw) soonest.push([performance.now(), fn]);
};
export const events: { wake: (() => void) | null } = { wake: null };
export function wake(own?: BaseAudioContext | null, eager?: boolean) {
  // `own` lets a test bring an offline context; `eager` asks before anybody has touched anything, which some browsers allow
  if (own) {
    build(own, true);
    return;
  }
  if (!raw) {
    if (!eager && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    raw = new AudioContext();
    raw.onstatechange = up;
  }
  if (raw.state !== 'running' && !document.hidden) raw.resume().then(up, () => {}); // an iPhone also calls it 'interrupted', after a phone call
  up();
}
function up() {
  if (awake() && !ctx) {
    build(raw!);
    const now = performance.now();
    for (const [t, fn] of soonest.splice(0)) if (now - t < 500) fn();
  }
  events.wake?.();
}
function build(c: BaseAudioContext, own?: boolean) {
  ctx = c;
  out = ctx.createGain();
  out.gain.value = LEVELS[volume];
  const press = ctx.createDynamicsCompressor();
  out.connect(press).connect(ctx.destination);
  // The inside of a glass ball: a short, bright, synthetic reverb.
  const len = ctx.sampleRate * 2.6,
    ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  wet = ctx.createConvolver();
  wet.buffer = ir;
  const g = ctx.createGain();
  g.gain.value = 0.32;
  wet.connect(g).connect(out);
  choir = ctx.createGain();
  choir.gain.value = 0;
  choir.connect(out);
  choir.connect(wet);
  off = own ? 0 : performance.now() / 1000 - ctx.currentTime;
  if (wait) {
    const w = wait;
    band(w.at, w.level, w.cast);
  }
}
export const setVolume = (v: number) => {
  volume = v;
  if (ctx) out.gain.setTargetAtTime(LEVELS[v], ctx.currentTime + 0.05, 0.05);
};
export const sleep = (away: boolean) => {
  if (raw) (away ? raw.suspend() : raw.resume()).catch(() => {});
}; // no music from a hidden tab
export const clock = () => (ctx ? ctx.currentTime + off : performance.now() / 1000); // does not jump when the sound wakes up

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

function tone(
  type: OscillatorType,
  freq: number,
  t: number,
  peak: number,
  attack: number,
  decay: number,
  detune = 0,
  to: AudioNode | null = null,
) {
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  o.connect(g);
  if (to) g.connect(to);
  else {
    g.connect(out);
    g.connect(wet);
  }
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

type Play = (n: number, t: number, d: number, v: number, to?: AudioNode) => void;
const CAROLLERS: Play[] = [
  // houses: a wooden music box
  (n, t, d, v, to) => {
    const f = hz(n + 12);
    tone('sine', f, t, 0.3 * v, 0.003, 1.3, 0, to);
    tone('triangle', f * 2, t, 0.05 * v, 0.002, 0.5, 0, to);
    tone('sine', f * 5.4, t, 0.05 * v, 0.001, 0.08, 0, to);
  },
  // pines: a breathy recorder
  (n, t, d, v, to) => {
    const f = hz(n + 12),
      l = Math.max(0.5, d);
    tone('triangle', f, t, 0.17 * v, 0.07, l + 0.4, 0, to);
    tone('sine', f, t, 0.13 * v, 0.1, l + 0.5, 5, to);
    tone('sine', f * 2, t, 0.03 * v, 0.06, l, 0, to);
  },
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
];

// A string: it starts a little sharp of its note and slides home.
function pluck(f: number, t: number, v: number, ring: number, bend: number, to: AudioNode | null = null) {
  for (const [k, a, l] of [
    [1, 0.24, 1],
    [2, 0.1, 0.6],
    [3, 0.05, 0.35],
  ]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = k > 1 ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(f * k * bend, t);
    o.frequency.exponentialRampToValueAtTime(f * k, t + 0.09);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(a * v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ring * l);
    o.connect(g);
    if (to) g.connect(to);
    else {
      g.connect(out);
      g.connect(wet);
    }
    o.start(t);
    o.stop(t + ring * l + 0.05);
  }
}
const skin = (t: number, v: number, to: AudioNode | null = null, deep = 1) => {
  tone('sine', 92 * deep, t, 0.5 * v, 0.003, 0.34, 0, to);
  tone('triangle', 148 * deep, t, 0.2 * v, 0.002, 0.11, 0, to);
};
const VILLAGERS: Play[] = [
  // houses: a zither
  (n, t, _, v, to) => pluck(hz(n + 12), t, 0.95 * v, 1.5, 1.012, to),
  // trees: a bamboo flute
  CAROLLERS[1],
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
    skin(t, 0.22 * v, to, 1.5);
  },
];
const VOICES: Play[] = CAROLLERS.map((play, i) => (n, t, d, v, to) => (village ? VILLAGERS[i] : play)(n, t, d, v, to));

// ---------- the band ----------
// An accompaniment goes round and round for as long as the page is open. Positions are counted in
// bars since it began, so bar 25 is bar 1 again.
const LOOP = CAROL.length;
// Where a singer can stop and sound finished: the end of a line that has come home to C. "All is calm"
// has not (it wants "all is bright"), so those lines are sung in pairs.
const VERSES = [0, 2, 4, 8, 12, 16, 20],
  LINES = [3.5, 7.5, 11.5, 16, 20, 23.5]; // of "Xuân Đã Về": before the two notes that lead into the next line
export let CUTS = VERSES;
export function cutAfter(pos: number) {
  const lap = Math.floor(pos / LOOP) * LOOP,
    next = CUTS.find((c) => c > pos - lap + 1e-6);
  return lap + (next ?? LOOP + CUTS[0]);
}
// Somebody joins in at `pos`, already having notes up to `until`. From where to where do they sing?
export function plan(pos: number, until = 0): [from: number, to: number] | null {
  const from = Math.max(pos, until);
  if (from >= cutAfter(cutAfter(pos))) return null; // plenty to sing already
  let to = cutAfter(from);
  if (to - from < 1) to = cutAfter(to);
  return [from, to];
}

let run: Run | null = null,
  timer: ReturnType<typeof setInterval> | undefined;
// Begin at bar one at `at`. `cast` is who sings each bar (first the leader, then anyone joining in), or null to leave the tune to the player.
export function band(at: number, level: number, cast: Cast = null) {
  if (!ctx) {
    wait = { at, level, cast };
    return;
  }
  hush(0.5);
  at -= off;
  const bus = ctx.createGain(),
    bed = ctx.createGain();
  bus.connect(out);
  bus.connect(wet);
  bed.connect(bus);
  bed.gain.value = level;
  run = { at, bus, bed, cast, loud: 1, next: 0, until: [0, 0, 0, 0, 0] };
  if (village) for (const note of LEAD_IN) lead(note, at - BAR, cast?.[0]?.[0]);
  clearInterval(timer);
  timer = setInterval(pump, 150);
  pump();
}
// In the village the tune itself is always there, softly, and whoever is built joins in with it: a song that people know should never have to be guessed
// from its accompaniment. A zither and a flute play it. For a finished village `voice` plays too, in the two notes before the first bar.
function lead([n, at, d]: Note, bar: number, voice?: number) {
  const t = bar + at * BEAT;
  if (t <= ctx.currentTime) return;
  VILLAGERS[0](n, t, d * BEAT, 0.75, run!.bed);
  VILLAGERS[1](n, t, d * BEAT * 0.8, 0.6, run!.bed);
  if (voice !== undefined) VILLAGERS[voice](n, t, d * BEAT, run!.loud, run!.bus);
}
export function hush(fade = 1) {
  wait = null;
  if (!run) return;
  const { bus } = run,
    t = ctx.currentTime;
  bus.gain.setValueAtTime(1, t);
  bus.gain.linearRampToValueAtTime(0, t + fade);
  setTimeout(() => bus.disconnect(), (fade + 4) * 1000);
  run = null;
  clearInterval(timer);
}
// How loud the accompaniment is, and how loud the cast is on later rounds.
export function swell(level: number, loud = 1) {
  if (wait) wait.level = level;
  if (run) {
    run.bed.gain.setTargetAtTime(level, ctx.currentTime, 0.8);
    run.loud = loud;
  }
}

// Write out every bar that starts soon. The margin is wide because drawing a postcard holds up the page.
export function pump(ahead = 1.6) {
  while (run && run.at + run.next * BAR < ctx.currentTime + ahead) {
    const i = run.next++,
      bar = i % LOOP,
      t = run.at + i * BAR;
    if (t < ctx.currentTime - 0.02) continue;
    const { chord } = BARS[bar],
      soft = Math.floor(bar / 4) % 2,
      end = bar === LOOP - 1;
    const broken = village
      ? end
        ? [0, 1, 2, 3]
        : soft
          ? [0, 2, 3, 2]
          : [0, 2, 1, 2]
      : end
        ? [0, 1, 2, 3, 2, 3]
        : soft
          ? [0, 2, 3, 2, 1, 2]
          : [0, 2, 1, 3, 2, 1];
    broken.forEach((k, s) =>
      VOICES[0](
        chord[k] + (end && s > 3 ? 12 : 0) - 12,
        t + s * BEAT * 0.5,
        BEAT,
        (s ? 0.3 : 0.42) * (village ? 0.6 : 1),
        run!.bed,
      ),
    );
    for (const k of [0, 2, 3]) hum(chord[k], t, BAR, k ? 0.035 : 0.06, run.bed);
    if (village) {
      for (const note of BARS[bar].notes) lead(note, t);
      // the drums keep time where the carol singers would be singing
      // "tùng, cắc cắc": the low skin, then the rim
      skin(t, 0.4, run.bed);
      skin(t + BEAT, 0.26, run.bed, 1.5);
      if (soft || end) skin(t + BEAT * 1.5, 0.2, run.bed, 1.5);
    }
    for (const [n, at, d] of village ? [] : BARS[bar].notes)
      for (const [f, v] of [
        [0, 0.5],
        [-12, 0.6],
        [0.06, 0.4],
      ])
        ah(n + f, t + at * BEAT, d * BEAT, v);
    if (run.cast) {
      (run.cast[bar] ?? [0]).forEach((voice, k) => sing(voice, i, i + 1, run!.loud * (k ? 0.45 : 1)));
      VOICES[1](chord[0] - 12, t, BAR, 0.5 * run.loud, run.bus);
    }
  }
}
// The carol singers know the same song. You hear them if you come close enough.
function ah(n: number, t: number, d: number, v: number) {
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    f = ctx.createBiquadFilter(),
    w = ctx.createOscillator(),
    wg = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.value = hz(n);
  w.frequency.value = 5.2;
  wg.gain.value = 5;
  w.connect(wg).connect(o.detune);
  f.type = 'bandpass';
  f.frequency.value = 850;
  f.Q.value = 1.3;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v * 0.3, t + 0.09);
  g.gain.setValueAtTime(v * 0.3, t + d * 0.8);
  g.gain.linearRampToValueAtTime(0, t + d + 0.12);
  o.connect(f).connect(g).connect(choir);
  for (const s of [o, w]) {
    s.start(t);
    s.stop(t + d + 0.2);
  }
}
export const nearChoir = (v: number) => {
  if (ctx) choir.gain.setTargetAtTime(v, ctx.currentTime, 0.3);
};
function hum(n: number, t: number, d: number, v: number, to: AudioNode) {
  // a warm chord underneath, each one melting into the next
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = hz(n);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + d * 0.4);
  g.gain.setValueAtTime(v, t + d * 0.75);
  g.gain.linearRampToValueAtTime(0, t + d * 1.35);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + d * 1.4);
}
function sing(voice: number, from: number, to: number, v = 1) {
  for (let i = Math.floor(from); i < to; i++)
    for (const [n, at, d] of BARS[i % LOOP].notes) {
      const t = run!.at + i * BAR + at * BEAT;
      if (i + at / METRE >= from - 1e-6 && i + at / METRE < to - 1e-6 && t > ctx.currentTime)
        VOICES[voice](n, t, d * BEAT, v, run!.bus);
    }
}
// Something was built: its instrument answers on the next half beat, then carries the tune to the end of a phrase.
export function join(voice: number) {
  if (!run) return null;
  const step = 1 / (2 * METRE),
    now = Math.max(0, (ctx.currentTime + 0.03 - run.at) / BAR),
    pos = Math.ceil(now / step) * step;
  const busy = run.until[voice] > pos,
    { notes, chord } = BARS[Math.floor(pos + 1e-6) % LOOP],
    beat = ((pos + 1e-6) % 1) * METRE;
  const held = notes.findLast(([, at]) => at <= beat)!;
  if (busy || beat - held[1] > 0.01)
    VOICES[voice](busy ? chord[3] : held[0], run.at + pos * BAR, BEAT, busy ? 0.5 : 0.8, run.bus);
  const part = plan(pos, run.until[voice]);
  if (part) {
    sing(voice, ...part);
    run.until[voice] = part[1];
  }
  return part;
}

// ---------- the bells ----------
function bell(n: number, t: number, v: number, ring: number) {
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
const gong = (t: number, v: number) => {
  for (const [k, a, l] of [
    [1, 0.34, 5],
    [1.48, 0.12, 3.4],
    [2.03, 0.14, 2.6],
    [2.71, 0.07, 1.7],
    [3.6, 0.04, 0.9],
  ])
    tone('sine', 98 * k, t, a * v, 0.012, l, k > 1 ? 0 : 4);
};
export function toll(v = 0.5) {
  if (ctx && village) return gong(ctx.currentTime + 0.35, v);
  if (ctx) bell(60, ctx.currentTime + 0.35, v, 4);
}
// Christmas Eve: eight bells run down the scale twice, then the big one tolls. Returns when each
// strikes, and when the last has died away enough for the carol to begin.
export function peal(delay = 0.9) {
  if (village) {
    // midnight: the big drum gathers speed, and then the gong, twice
    const t = clock() + delay,
      strikes = [0, 0.5, 0.95, 1.35, 1.7, 2, 2.25, 2.47, 2.66, 2.82, 2.96, 3.08, 3.2, 3.32, 3.44, 3.56].map(
        (s) => t + s,
      ),
      gongs = [3.9, 5.2].map((s) => t + s);
    if (ctx) {
      strikes.forEach((s, i) => skin(s - off, 0.6 + i * 0.03));
      gongs.forEach((s) => gong(s - off, 1));
    }
    return { strikes: [...strikes, ...gongs], end: t + 6.6 };
  }
  const t = clock() + delay,
    strikes = [...Array(16).keys()].map((i) => t + i * 0.2 + (i > 7 ? 0.2 : 0)),
    tolls = [3.7, 5.1].map((s) => t + s);
  if (ctx) {
    strikes.forEach((s, i) => bell([84, 83, 81, 79, 77, 76, 74, 72][i % 8], s - off, 0.55, 1.3));
    tolls.forEach((s) => bell(60, s - off, 1, 4.5));
  }
  return { strikes: [...strikes, ...tolls], end: t + 6.6 };
}

export function chime() {
  if (ctx) [79, 84, 88, 91].forEach((n, i) => VOICES[3](n - 12, ctx.currentTime + 0.12 + i * 0.07, 0.3, 0.35));
}
export function thud() {
  if (ctx) {
    tone('sine', 150, ctx.currentTime, 0.25, 0.004, 0.14);
    tone('sine', 95, ctx.currentTime + 0.02, 0.2, 0.004, 0.2);
  }
}
export function no() {
  if (ctx) {
    tone('triangle', 196, ctx.currentTime, 0.12, 0.005, 0.14);
    tone('triangle', 185, ctx.currentTime + 0.1, 0.12, 0.005, 0.18);
  }
}
export function whoosh(power = 1) {
  if (!ctx) return;
  const n = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = b;
  f.type = 'bandpass';
  f.Q.value = 0.8;
  f.frequency.setValueAtTime(300, t);
  f.frequency.linearRampToValueAtTime(1500, t + 0.4);
  f.frequency.linearRampToValueAtTime(260, t + 1.9);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.16 * Math.min(1, power), t + 0.3);
  g.gain.linearRampToValueAtTime(0, t + 1.9);
  n.connect(f).connect(g).connect(out);
  n.start(t);
}
