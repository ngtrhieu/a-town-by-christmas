// "Silent Night" (Franz Xaver Gruber, 1818) is twenty-four bars long. So is Advent.
// Each day's bar is played by whatever was built that day; the finished town is the arrangement.

const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, F5 = 77;
const C = [48, 55, 60, 64], F = [53, 57, 60, 65], G = [43, 55, 59, 62], G7 = [43, 53, 59, 62];
const night = [[G4, 0, 1.5], [A4, 1.5, 0.5], [G4, 2, 1]], hold = [[E4, 0, 3]];
const round = [[A4, 0, 2], [A4, 2, 1]], tender = [[C5, 0, 1.5], [B4, 1.5, 0.5], [A4, 2, 1]];
export const BARS = [
  [night, C], [hold, C], [night, C], [hold, C],
  [[[D5, 0, 2], [D5, 2, 1]], G], [[[B4, 0, 3]], G7], [[[C5, 0, 2], [C5, 2, 1]], C], [[[G4, 0, 3]], C],
  [round, F], [tender, F], [night, C], [hold, C],
  [round, F], [tender, F], [night, C], [hold, C],
  [[[D5, 0, 2], [D5, 2, 1]], G], [[[F5, 0, 1.5], [D5, 1.5, 0.5], [B4, 2, 1]], G7], [[[C5, 0, 3]], C], [[[E5, 0, 3]], C],
  [[[C5, 0, 1], [G4, 1, 1], [E4, 2, 1]], C], [[[G4, 0, 1.5], [F4, 1.5, 0.5], [D4, 2, 1]], G7], [[[C4, 0, 3]], C], [[[C5, 0, 3]], C],
].map(([notes, chord]) => ({ notes, chord }));

export const BEAT = 0.44;
export const BAR = BEAT * 3;

let ctx, out, wet, muted = false;

export function wake() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 0.8;
    const press = ctx.createDynamicsCompressor();
    out.connect(press).connect(ctx.destination);
    // The inside of a glass ball: a short, bright, synthetic reverb.
    const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    wet = ctx.createConvolver();
    wet.buffer = ir;
    const g = ctx.createGain();
    g.gain.value = 0.32;
    wet.connect(g).connect(out);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export const setMuted = (m) => { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05); };
export const clock = () => (ctx ? ctx.currentTime : performance.now() / 1000);

const hz = (n) => 440 * 2 ** ((n - 69) / 12);

function tone(type, freq, t, peak, attack, decay, detune = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; o.detune.value = detune;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  o.connect(g); g.connect(out); g.connect(wet);
  o.start(t); o.stop(t + attack + decay + 0.05);
}

const VOICES = [
  // houses: a wooden music box
  (n, t, d, v) => { const f = hz(n + 12); tone('sine', f, t, 0.3 * v, 0.003, 1.3); tone('triangle', f * 2, t, 0.05 * v, 0.002, 0.5); tone('sine', f * 5.4, t, 0.05 * v, 0.001, 0.08); },
  // pines: a breathy recorder
  (n, t, d, v) => { const f = hz(n + 12), l = Math.max(0.5, d); tone('triangle', f, t, 0.17 * v, 0.07, l + 0.4); tone('sine', f, t, 0.13 * v, 0.1, l + 0.5, 5); tone('sine', f * 2, t, 0.03 * v, 0.06, l); },
  // ice: wet fingers on wine glasses
  (n, t, d, v) => { const f = hz(n + 24); tone('sine', f, t, 0.12 * v, 0.03, 2.2, -4); tone('sine', f, t, 0.12 * v, 0.05, 2.4, 4); tone('sine', f * 2.76, t, 0.025 * v, 0.004, 0.9); },
  // lights: handbells
  (n, t, d, v) => { const f = hz(n + 12); [[1, 0.2, 2.2], [2, 0.12, 1.5], [3, 0.05, 0.9], [4.2, 0.035, 0.6]].forEach(([k, a, l]) => tone('sine', f * k, t, a * v, 0.002, l)); },
];

export function playBar(i, voice, when, full = false) {
  if (!ctx) return;
  const { notes, chord } = BARS[i], t = Math.max(when, ctx.currentTime + 0.01);
  for (const [n, at, d] of notes) VOICES[voice](n, t + at * BEAT, d * BEAT, 1);
  const last = i === BARS.length - 1;
  const steps = last ? [0, 1, 2, 3, 2, 3] : [0, 2, 1, 3, 2, 1];
  steps.forEach((k, s) => VOICES[0](chord[k] + (last && s > 3 ? 12 : 0) - 12, t + s * BEAT * 0.5, BEAT, full ? 0.34 : 0.26));
  if (full) VOICES[1](chord[0] - 12, t, BEAT * 3, 0.5);
}

export function chime() { if (ctx) [79, 84, 88, 91].forEach((n, i) => VOICES[3](n - 12, ctx.currentTime + 0.12 + i * 0.07, 0.3, 0.35)); }
export function thud() { if (ctx) { tone('sine', 150, ctx.currentTime, 0.25, 0.004, 0.14); tone('sine', 95, ctx.currentTime + 0.02, 0.2, 0.004, 0.2); } }
export function no() { if (ctx) { tone('triangle', 196, ctx.currentTime, 0.12, 0.005, 0.14); tone('triangle', 185, ctx.currentTime + 0.1, 0.12, 0.005, 0.18); } }
export function whoosh(power = 1) {
  if (!ctx) return;
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8;
  f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1500, t + 0.4); f.frequency.linearRampToValueAtTime(260, t + 1.9);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16 * Math.min(1, power), t + 0.3); g.gain.linearRampToValueAtTime(0, t + 1.9);
  n.connect(f).connect(g).connect(out); n.start(t);
}
