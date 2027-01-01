// The sounds of the town, all made up on the spot. From across the room there is only the music;
// lean in and you hear snowballs, skates, the river, somebody laughing.
import { studio } from './song.ts';

type Beds = { ctx: BaseAudioContext } & Record<string, { g: GainNode; vol: number }>; // the sounds that never stop, by name

const R = Math.random,
  some = <T>(l: T[]) => l[Math.floor(R() * l.length)];
let hiss: { ctx: BaseAudioContext; b: AudioBuffer } | undefined,
  beds: Beds | undefined,
  busy = 0;
const noiseOf = (ctx: BaseAudioContext) => {
  if (hiss?.ctx !== ctx) {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    hiss = { ctx, b };
  }
  return hiss.b;
};

// A kit bound to one place in the stereo picture and one distance.
export type Kit = ReturnType<typeof kit>;
export function kit(to: AudioNode, ctx: BaseAudioContext, t0: number) {
  const shape = (g: GainNode, t: number, v: number, a: number, d: number) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  return {
    ping(f: number, t: number, v: number, d: number, type: OscillatorType = 'sine', f2 = f, a = 0.004) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      t += t0;
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
      shape(g, t, v, a, d);
      o.connect(g).connect(to);
      o.start(t);
      o.stop(t + a + d + 0.05);
    },
    puff(
      f: number,
      t: number,
      v: number,
      d: number,
      {
        q = 0.8,
        to: f2 = f,
        a = 0.005,
        type = 'bandpass',
      }: { q?: number; to?: number; a?: number; type?: BiquadFilterType } = {},
    ) {
      const n = ctx.createBufferSource(),
        b = ctx.createBiquadFilter(),
        g = ctx.createGain();
      t += t0;
      n.buffer = noiseOf(ctx);
      b.type = type;
      b.Q.value = q;
      b.frequency.setValueAtTime(f, t);
      b.frequency.exponentialRampToValueAtTime(f2, t + a + d);
      shape(g, t, v, a, d);
      n.connect(b).connect(g).connect(to);
      n.start(t, R() * 1.5);
      n.stop(t + a + d + 0.05);
    },
    // A little throat: a buzz, two resonances, and a tune for the pitch.
    voice(pitch: number[], t: number, v: number, d: number, form = [700, 1500]) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      t += t0;
      o.type = 'sawtooth';
      pitch.forEach((f, i) =>
        i
          ? o.frequency.exponentialRampToValueAtTime(f, t + (d * i) / (pitch.length - 1))
          : o.frequency.setValueAtTime(f, t),
      );
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + Math.min(0.04, d * 0.3));
      g.gain.setValueAtTime(v, t + d * 0.65);
      g.gain.linearRampToValueAtTime(0.0001, t + d);
      for (const f of form) {
        const b = ctx.createBiquadFilter();
        b.type = 'bandpass';
        b.frequency.value = f;
        b.Q.value = 5;
        o.connect(b).connect(g);
      }
      g.connect(to);
      o.start(t);
      o.stop(t + d + 0.05);
    },
  };
}
const kid = () => 330 + R() * 170;
export const SOUNDS: Record<string, (k: Kit) => void> = {
  // people
  giggle(k) {
    const f = kid(),
      n = 3 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++)
      k.voice([f * (1.25 - i * 0.06), f * (0.95 - i * 0.05)], i * 0.12, 0.5, 0.085, [900, 2300]);
  },
  laugh(k) {
    const f = kid() * 0.75;
    for (let i = 0; i < 5; i++)
      k.voice([f * (1.2 - i * 0.05), f * (0.85 - i * 0.04)], i * 0.15, 0.6, 0.11, [800, 1300]);
  },
  hello(k) {
    const f = kid();
    k.voice([f, f * 1.25], 0, 0.45, 0.13, [500, 1900]);
    k.voice([f * 1.35, f * 1.1, f * 0.9], 0.15, 0.6, 0.3, [480, 900]);
  },
  whee(k) {
    const f = kid();
    k.voice([f * 1.2, f * 1.9, f * 1.7, f * 0.9], 0, 0.5, 0.95, [320, 2500]);
  },
  cheer(k) {
    for (let i = 0; i < 6; i++) {
      const f = kid() * (0.6 + R() * 0.6);
      k.voice([f, f * 1.35, f * 1.15], R() * 0.16, 0.22, 0.55 + R() * 0.3, [600, 1100]);
    }
  },
  chatter(k) {
    for (let i = 0; i < 9; i++) {
      const f = 150 + R() * 230;
      k.voice([f, f * (0.85 + R() * 0.3)], i * 0.12 + R() * 0.05, 0.25, 0.1, [400 + R() * 400, 1000 + R() * 1200]);
    }
  },
  yodel(k) {
    [
      [262, 392],
      [392, 659],
      [392, 330],
      [330, 523],
    ].forEach(([a, b], i) => {
      k.voice([a, a], i * 0.32, 0.5, 0.15, [600, 1000]);
      k.voice([b, b], i * 0.32 + 0.15, 0.5, 0.18, [350, 900]);
    });
  },
  hoho(k) {
    for (let i = 0; i < 3; i++) k.voice([150 - i * 9, 118 - i * 7], i * 0.32, 1, 0.24, [420, 800]);
    SOUNDS.jingle(k);
  },
  roar(k) {
    k.voice([95, 150, 120, 70], 0, 1.2, 1, [380, 800]);
    k.puff(300, 0, 0.3, 0.9, { q: 0.6 });
  },
  // animals
  yip(k) {
    for (const t of [0, 0.17]) k.voice([700, 1250, 600], t, 0.4, 0.1, [1200, 2400]);
  },
  woof(k) {
    const f = 250 + R() * 130;
    for (const t of R() < 0.5 ? [0] : [0, 0.2]) {
      k.voice([f, f * 1.5, f * 0.8], t, 0.7, 0.1, [700, 1500]);
      k.puff(900, t, 0.15, 0.06);
    }
  },
  chitter(k) {
    for (let i = 0; i < 7; i++) k.ping(2600 + R() * 900, i * 0.055, 0.1, 0.03, 'triangle', 1900);
  },
  chirp(k) {
    let t = 0;
    for (let i = 0; i < 4 + R() * 3; i++) {
      const f = 2600 + R() * 1700;
      k.ping(f, t, 0.12, 0.08, 'sine', f * (0.7 + R() * 0.8));
      t += 0.09 + R() * 0.07;
    }
  },
  hoot(k) {
    k.ping(392, 0, 0.35, 0.22, 'sine', 370, 0.04);
    k.ping(392, 0.42, 0.35, 0.5, 'sine', 350, 0.06);
  },
  honk(k) {
    for (const t of [0, 0.22]) k.voice([310, 380, 270], t, 0.6, 0.17, [900, 1500]);
  },
  // snow, ice and water
  thup(k) {
    k.puff(900, 0, 0.5, 0.09, { to: 250 });
    k.ping(170, 0, 0.3, 0.07, 'sine', 80);
  },
  swish(k) {
    k.puff(2600, 0, 0.22, 0.4, { a: 0.15, to: 1300 });
  },
  skate(k) {
    k.puff(4200, 0, 0.12, 0.22, { a: 0.08, q: 3, to: 5600 });
  },
  rustle(k) {
    for (let i = 0; i < 6; i++) k.puff(3000 + R() * 2500, i * 0.05 + R() * 0.03, 0.2, 0.08);
    k.puff(500, 0.3, 0.4, 0.25, { to: 200 });
  },
  crack(k) {
    k.ping(1900, 0, 0.35, 0.06, 'triangle', 300);
    k.ping(1300, 0.09, 0.25, 0.3, 'sine', 180);
    k.puff(5000, 0, 0.3, 0.04);
  },
  splash(k) {
    k.puff(1400, 0, 0.5, 0.35, { to: 500 });
    for (let i = 0; i < 5; i++) {
      const f = 500 + R() * 700;
      k.ping(f, 0.1 + i * 0.07 + R() * 0.04, 0.16, 0.06, 'sine', f * 1.9);
    }
  },
  rumble(k) {
    k.puff(110, 0, 1.6, 1.8, { type: 'lowpass', a: 0.25, to: 60 });
    k.puff(700, 0.2, 0.3, 1.4, { a: 0.4, to: 260 });
  },
  // things
  jingle(k) {
    for (let i = 0; i < 7; i++)
      for (const f of [3100, 4270, 5480]) k.ping(f * (0.98 + R() * 0.04), i * 0.1 + R() * 0.02, 0.05, 0.12);
  },
  chime(k) {
    [1568, 2093, 2637].forEach((f, i) => k.ping(f, i * 0.09, 0.16, 0.9));
  },
  glass(k) {
    some([
      [2093, 2637, 3136],
      [1760, 2349, 2960],
    ]).forEach((f, i) => {
      k.ping(f, i * 0.06, 0.14, 1.1);
      k.ping(f * 2.76, i * 0.06, 0.03, 0.4);
    });
  },
  doorbell(k) {
    k.ping(1319, 0, 0.28, 0.8);
    k.ping(1047, 0.28, 0.28, 1);
  },
  bell(k) {
    [
      [1, 0.3, 1.8],
      [2, 0.16, 1.1],
      [2.4, 0.08, 0.7],
      [3, 0.06, 0.5],
    ].forEach(([m, v, d]) => k.ping(523 * m, 0, v, d));
  },
  door(k) {
    k.voice([210, 290, 240], 0, 0.12, 0.2, [900, 1600]);
    k.ping(140, 0.24, 0.4, 0.08, 'sine', 70);
    k.puff(700, 0.24, 0.3, 0.05);
  },
  creak(k) {
    k.voice([170, 230, 190], 0, 0.25, 0.32, [1100, 2100]);
  },
  clank(k) {
    for (const f of [540, 811, 1370]) k.ping(f, 0, 0.16, 0.25, 'triangle');
    k.puff(2500, 0, 0.25, 0.04);
  },
  firework(k) {
    k.puff(190, 0, 1.3, 0.8, { type: 'lowpass', to: 48, a: 0.012 });
    k.puff(800, 0, 0.25, 0.25, { to: 220 });
    for (let i = 0; i < 16; i++) k.puff(2200 + R() * 3200, 0.25 + R() * 0.8, 0.13, 0.02);
  },
  // the village
  drum(k) {
    k.ping(150, 0, 0.8, 0.3, 'sine', 72);
    k.puff(700, 0, 0.3, 0.06, { to: 200 });
  },
  cymbal(k) {
    k.puff(6500, 0, 0.3, 0.5, { q: 0.5 });
    for (const f of [1870, 2510, 3390]) k.ping(f, 0, 0.05, 0.6, 'square');
  },
  gong(k) {
    [
      [98, 0.5, 2.6],
      [145, 0.16, 1.8],
      [201, 0.16, 1.3],
      [268, 0.08, 0.9],
    ].forEach(([f, v, d]) => k.ping(f, 0, v, d, 'sine', f * 0.99, 0.01));
  },
  cluck(k) {
    for (let i = 0; i < 4; i++) k.voice([520, 760, 480], i * 0.14 + R() * 0.04, 0.3, 0.06, [1100, 2100]);
  },
  quack(k) {
    for (let i = 0; i < 3; i++) k.voice([330, 290, 220], i * 0.19, 0.4, 0.13, [900, 1500]);
  },
  moo(k) {
    k.voice([120, 155, 150, 105], 0, 0.9, 1.3, [320, 800]);
  },
  goat(k) {
    k.voice([420, 470, 410, 470, 410, 460, 380], 0, 0.5, 0.75, [700, 1700]);
  },
  firecrackers(k) {
    for (let i = 0; i < 16; i++) k.puff(900 + R() * 2600, i * 0.055 + R() * 0.03, 0.7, 0.035);
  },
  crackle(k) {
    for (let i = 0; i < 9; i++) k.puff(1500 + R() * 3500, R() * 0.6, 0.35, 0.015);
  },
  whoosh(k) {
    k.puff(320, 0, 0.9, 0.8, { a: 0.25, to: 900 });
  },
  horn(k) {
    for (const f of [147, 220, 294]) k.ping(f, 0, 0.16, 1.1, 'sawtooth', f, 0.08);
  },
  organ(k) {
    [784, 659, 784, 1047, 784, 659, 523].forEach((f, i) => {
      k.ping(f, i * 0.16, 0.1, 0.16, 'square', f, 0.02);
      k.ping(f * 2, i * 0.16, 0.05, 0.14, 'triangle', f * 2, 0.02);
    });
  },
  whistle(k) {
    for (const t of [0, 0.4])
      for (const f of [587, 740, 880]) k.ping(f, t, 0.13, t ? 0.9 : 0.22, 'triangle', f * 0.985, 0.05);
    k.puff(2200, 0, 0.12, 1.1, { a: 0.05 });
  },
  chuff(k) {
    k.puff(650, 0, 0.45, 0.13, { to: 320 });
  },
  hiss(k) {
    k.puff(5200, 0, 0.35, 1, { a: 0.06, q: 0.5, to: 3000 });
  },
  page(k) {
    k.puff(2400, 0, 0.35, 0.22, { a: 0.07, to: 4800 });
  },
  click(k) {
    k.ping(1900, 0, 0.3, 0.02, 'square', 900);
    k.ping(240, 0.012, 0.4, 0.05, 'sine', 130);
  },
};

// `near` is 0 (across the room) to 1 (nose against the glass); `pan` is left to right.
export function play(kind: string, near: number, pan = 0) {
  const s = studio();
  if (!s || near < 0.02 || !SOUNDS[kind] || s.ctx.state !== 'running' || busy > 22) return;
  const { ctx, out, wet } = s,
    g = ctx.createGain(),
    p = ctx.createStereoPanner(),
    w = ctx.createGain(),
    t = ctx.currentTime + 0.01;
  g.gain.value = Math.min(1, near) * 0.5;
  p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
  w.gain.value = 0.35;
  g.connect(p);
  p.connect(out);
  p.connect(w).connect(wet);
  busy++;
  setTimeout(() => {
    busy--;
    g.disconnect();
    p.disconnect();
    w.disconnect();
  }, 2600);
  SOUNDS[kind](kit(g, ctx, t));
}

// Things that never stop: the river, a fire, a crowd, the wind on the mountain. Levels are 0 to 1.
export function murmur(levels: Record<string, number>) {
  const s = studio();
  if (!s) return;
  const { ctx, out } = s;
  if (beds?.ctx !== ctx) {
    beds = { ctx } as Beds;
    const bed = (name: string, f: number, q: number, vol: number, wob: number, rate: number) => {
      const n = ctx.createBufferSource(),
        b = ctx.createBiquadFilter(),
        g = ctx.createGain(),
        l = ctx.createOscillator(),
        lg = ctx.createGain();
      n.buffer = noiseOf(ctx);
      n.loop = true;
      b.type = 'bandpass';
      b.frequency.value = f;
      b.Q.value = q;
      l.frequency.value = rate;
      lg.gain.value = wob;
      l.connect(lg).connect(b.frequency);
      g.gain.value = 0;
      n.connect(b).connect(g).connect(out);
      n.start(0, R());
      l.start();
      beds![name] = { g, vol };
    };
    bed('river', 900, 0.7, 0.1, 260, 0.7);
    bed('fire', 420, 0.5, 0.09, 150, 3.1);
    bed('crowd', 520, 2.2, 0.16, 170, 2.3);
    bed('wind', 380, 3, 0.14, 180, 0.13);
  }
  for (const k in levels) beds[k].g.gain.setTargetAtTime(levels[k] * beds[k].vol, ctx.currentTime, 0.4);
}
