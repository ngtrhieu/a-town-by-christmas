// The song, and the bells. While you build, the accompaniment plays softly and each new building takes up the tune to the end
// of a phrase. The finished town is the arrangement: each day's bar goes to whatever was built that day.
// Which song it is depends on the edition: `Tune` is what it brings.
// The lever on the stand sets how loud all of it is, the sounds of the town (sounds.ts) included.

export type Note = [pitch: number, at: number, beats: number];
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

// What the town plays: each edition brings its own, twenty-four bars of it.
export interface Tune {
  id: string;
  bars: Bar[];
  cuts: number[]; // where a singer can stop and sound finished
  metre: number; // beats to a bar
  beat: number; // in seconds
  hands(kit: Kit): Play[]; // the instrument of each of the five materials
  chords: Record<'plain' | 'soft' | 'last', number[]>; // how the accompaniment goes through its chord, in half beats
  bed: number; // how loud it is
  led: boolean; // whether the first two instruments play the tune all the time, rather than the carol singers
  before: Note[]; // what comes ahead of the first bar
  drums?(kit: Kit, t: number, last: boolean, to: AudioNode): void; // in every bar
  toll(kit: Kit, t: number, v: number): void; // one stroke, on the last morning
  peal: { strikes: number[]; strike(kit: Kit, i: number, t: number): void }; // and all of them, when everything is built
}
export let BARS: Bar[] = [],
  CUTS: number[] = [],
  METRE = 3,
  BEAT = 0.5,
  BAR = BEAT * METRE;
let playing: Tune | null = null, // whatever the town on the stand wants (game.ts)
  hands: Play[] = [];
export function tune(next: Tune) {
  if (playing?.id === next.id) return;
  playing = next;
  ({ bars: BARS, cuts: CUTS, metre: METRE, beat: BEAT } = next);
  BAR = BEAT * METRE;
  hands = next.hands(KIT);
  if (run) band(clock(), run.bed.gain.value); // whoever is playing has lost count: from the top
}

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

export type Play = (n: number, t: number, d: number, v: number, to?: AudioNode) => void;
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
// A breathy recorder, or a bamboo flute.
const flute: Play = (n, t, d, v, to) => {
  const f = hz(n + 12),
    l = Math.max(0.5, d);
  tone('triangle', f, t, 0.17 * v, 0.07, l + 0.4, 0, to);
  tone('sine', f, t, 0.13 * v, 0.1, l + 0.5, 5, to);
  tone('sine', f * 2, t, 0.03 * v, 0.06, l, 0, to);
};
// What an instrument is made of.
const KIT = { hz, tone, pluck, flute };
export type Kit = typeof KIT;

// ---------- the band ----------
// An accompaniment goes round and round for as long as the page is open. Positions are counted in
// bars since it began, so bar 25 is bar 1 again.
export function cutAfter(pos: number) {
  const lap = Math.floor(pos / BARS.length) * BARS.length,
    next = CUTS.find((c) => c > pos - lap + 1e-6);
  return lap + (next ?? BARS.length + CUTS[0]);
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
  for (const note of playing!.before) lead(note, at - BAR, cast?.[0]?.[0]);
  clearInterval(timer);
  timer = setInterval(pump, 150);
  pump();
}
// The tune itself, softly, for whoever is built to join in with. For a finished town `voice` plays too, in what comes before the first bar.
function lead([n, at, d]: Note, bar: number, voice?: number) {
  const t = bar + at * BEAT;
  if (t <= ctx.currentTime) return;
  hands[0](n, t, d * BEAT, 0.75, run!.bed);
  hands[1](n, t, d * BEAT * 0.8, 0.6, run!.bed);
  if (voice !== undefined) hands[voice](n, t, d * BEAT, run!.loud, run!.bus);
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
      bar = i % BARS.length,
      t = run.at + i * BAR;
    if (t < ctx.currentTime - 0.02) continue;
    const { chord } = BARS[bar],
      soft = Math.floor(bar / 4) % 2,
      end = bar === BARS.length - 1;
    const { chords, bed, led } = playing!;
    chords[end ? 'last' : soft ? 'soft' : 'plain'].forEach((k, s) =>
      hands[0](chord[k] + (end && s > 3 ? 12 : 0) - 12, t + s * BEAT * 0.5, BEAT, (s ? 0.3 : 0.42) * bed, run!.bed),
    );
    for (const k of [0, 2, 3]) hum(chord[k], t, BAR, k ? 0.035 : 0.06, run.bed);
    if (led) for (const note of BARS[bar].notes) lead(note, t);
    playing!.drums?.(KIT, t, !!soft || end, run.bed);
    for (const [n, at, d] of led ? [] : BARS[bar].notes)
      for (const [f, v] of [
        [0, 0.5],
        [-12, 0.6],
        [0.06, 0.4],
      ])
        ah(n + f, t + at * BEAT, d * BEAT, v);
    if (run.cast) {
      (run.cast[bar] ?? [0]).forEach((voice, k) => sing(voice, i, i + 1, run!.loud * (k ? 0.45 : 1)));
      hands[1](chord[0] - 12, t, BAR, 0.5 * run.loud, run.bus);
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
    for (const [n, at, d] of BARS[i % BARS.length].notes) {
      const t = run!.at + i * BAR + at * BEAT;
      if (i + at / METRE >= from - 1e-6 && i + at / METRE < to - 1e-6 && t > ctx.currentTime)
        hands[voice](n, t, d * BEAT, v, run!.bus);
    }
}
// Something was built: its instrument answers on the next half beat, then carries the tune to the end of a phrase.
export function join(voice: number) {
  if (!run) return null;
  const step = 1 / (2 * METRE),
    now = Math.max(0, (ctx.currentTime + 0.03 - run.at) / BAR),
    pos = Math.ceil(now / step) * step;
  const busy = run.until[voice] > pos,
    { notes, chord } = BARS[Math.floor(pos + 1e-6) % BARS.length],
    beat = ((pos + 1e-6) % 1) * METRE;
  const held = notes.findLast(([, at]) => at <= beat)!;
  if (busy || beat - held[1] > 0.01)
    hands[voice](busy ? chord[3] : held[0], run.at + pos * BAR, BEAT, busy ? 0.5 : 0.8, run.bus);
  const part = plan(pos, run.until[voice]);
  if (part) {
    sing(voice, ...part);
    run.until[voice] = part[1];
  }
  return part;
}

// ---------- the bells ----------
export function toll(v = 0.5) {
  if (ctx) playing!.toll(KIT, ctx.currentTime + 0.35, v);
}
// Everything is built. Returns when each of the bells strikes, and when the last has died away enough for the song to begin.
export function peal(delay = 0.9) {
  const t = clock() + delay,
    { strikes, strike } = playing!.peal;
  if (ctx) strikes.forEach((s, i) => strike(KIT, i, t + s - off));
  return { strikes: strikes.map((s) => t + s), end: t + 6.6 };
}

export function chime() {
  if (ctx) [79, 84, 88, 91].forEach((n, i) => hands[3](n - 12, ctx.currentTime + 0.12 + i * 0.07, 0.3, 0.35));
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
