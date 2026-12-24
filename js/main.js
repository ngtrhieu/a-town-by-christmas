import { Renderer, camera, rayOf, FOV } from './render.js';
import { World } from './world.js';
import { Town, WONDERS, DAYS, dream, wonder } from './town.js';
import { encode, decode } from './link.js';
import { drawFront, drawBack, drawStamp, DEFAULT_MSG } from './card.js';
import { drawWord } from './letters.js';
import * as song from './song.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('globe');
let gfx, world;
try { gfx = new Renderer(canvas); world = new World(gfx); } catch (e) {
  console.error(e); $('lede').textContent = 'This snow globe needs WebGL2, which this browser does not offer. Try a recent Chrome, Edge, Firefox or Safari.'; $('begin').hidden = true; throw e;
}

let state = 'title', town, mat = 0, gift = decode(location.hash), show = null, stamps = [], face = 'globe', message = { to: '', from: '', msg: '' };
const view = { yaw: 0.5, pitch: 0.3, zoom: 1, spin: 0, sx: 0, sy: 0, fit: 1, jolt: 0, joltV: 0 };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('atbc.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('atbc.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const album = store.get('album', {});

// ---------- the eye ----------
const wide = () => innerWidth > 760 && innerWidth > innerHeight;
function framing() { // where the globe sits on screen in each state: x, y shift and the share of the screen it may fill
  if (state === 'title') return wide() ? [0.4, 0.09, 0.86, 0.6] : [0, 0.36, 0.6, 0.98];
  if (state === 'play' || state === 'finale') return wide() ? [0, 0.22, 0.7, 1] : [0, 0.05, 0.8, 1.04]; // keeps the nameplate clear of the words
  return wide() ? [0, 0.1, 0.84, 1] : [0, 0.06, 0.8, 1.04];
}
function eye() {
  const aspect = canvas.width / canvas.height, [, , fh, fw] = view.frame, dist = Math.max(9.6 / (FOV * fh), 11.7 / (FOV * aspect * fw)) / view.zoom, z = Math.min(1, (view.zoom - 1) / 1.2);
  return camera({ yaw: view.yaw + view.jolt * 0.05, pitch: view.pitch, dist, target: [0, 4.9 - z * 3.6, 0], shift: [view.frame[0] + view.jolt * 0.03, view.frame[1]], aspect });
}
view.frame = framing();
let quality = matchMedia('(pointer: coarse)').matches ? 0.8 : 1;
function resize() {
  const k = Math.min(devicePixelRatio || 1, 2) * quality, w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
addEventListener('resize', () => { resize(); view.frame = framing(); logo(); });

// Render the live globe at any size, off to one side of the visible frame.
function shot({ w, h, glass = true, bright = 0, ...cam }) {
  const out = Object.assign(document.createElement('canvas'), { width: w, height: h }), cw = canvas.width, ch = canvas.height;
  if (cw < w || ch < h) { canvas.width = Math.max(cw, w); canvas.height = Math.max(ch, h); }
  const s = world.scene({ still: true });
  if (bright) { s.light = { ...s.light, ambS: s.light.ambS.map((v) => v * 1.7 + 0.05), sunCol: s.light.sunCol.map((v) => v * 1.35) }; }
  gfx.draw(s, camera({ aspect: w / h, ...cam }), { w, h, slot: 'shot', glass, vignette: glass ? 0.5 : 0.25 });
  out.getContext('2d').drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  return out;
}
const HIGH = { sleigh: 9.6, aurora: 5, fireworks: 7 };
function portrait(id, w = 220, h = 280) { // a stamp-sized picture of one wonder
  const { sleighBorn, railBorn } = world; world.sleighBorn = world.railBorn = world.time - 3; // no half-arrived trains
  const cell = town.found.get(id), [x, z] = town.grid[cell].c, plot = world.plots[cell]; let target = [x, plot.top * 0.46, z], dist = Math.max(8.5, (plot.top + 1.5) / (2 * FOV)), yaw = Math.atan2(x, z) + 0.3, pitch = 0.36;
  if (id === 'market' || id === 'skaters' || id === 'penguins' || id === 'reindeer') dist = 11;
  if (HIGH[id]) { target = [0, 6.4, 0]; dist = 27; pitch = 0.1; }
  if (id === 'railway') { const t = world.actors.find((a) => a.kind === 'train' && a.i === 1); if (t) { const m = t.move(world.time); target = [m[9] * 0.94, 0.7, m[11] * 0.94]; dist = 8.5; pitch = 0.62; yaw = Math.atan2(m[9], m[11]) + 0.75; } }
  if (id === 'sleigh') { const t = world.actors.find((a) => a.kind === 'sleigh'); if (t) { const m = t.move(world.time); target = [m[9], m[10] + 0.3, m[11]]; dist = 9; yaw = Math.atan2(m[9], m[11]); } }
  const born = plot.born; plot.born = -9;
  const pic = shot({ w, h, yaw, pitch, dist, target, glass: false, bright: 1 }); plot.born = born; Object.assign(world, { sleighBorn, railBorn });
  return pic;
}
function stampImage(pic, size = 124) { const cv = Object.assign(document.createElement('canvas'), { width: size, height: Math.round(size * 1.26) }); drawStamp(cv.getContext('2d'), pic, 3, 3, size - 6, size * 1.26 - 6, null); return cv; }

// ---------- words on the screen ----------
function go(next) {
  state = next; document.body.dataset.state = next; view.to = framing();
}
function logo() {
  const cv = $('logo'), k = 2, w = 560 * k; cv.width = w; cv.height = 372 * k; const c = cv.getContext('2d'), mid = !wide(), x = (width) => (mid ? w / 2 : width / 2 + 26 * k);
  const line = (text, y, h, fill, shade) => { const probe = drawWord(document.createElement('canvas').getContext('2d'), text, 0, 0, h * k, { snow: false, maxWidth: w - 60 * k }); drawWord(c, text, x(probe.w), y * k, h * k, { fill, shade, maxWidth: w - 60 * k }); };
  line('A Town', 34, 92, '#c5382c', '#6f1a1c'); line('by', 160, 50, '#e2a13f', '#7d4c14'); line('Christmas', 244, 88, '#2f7f63', '#123f33');
}
const hint = (t) => { $('hint').textContent = t; };
function tell() {
  const d = town.day, n = Math.min(DAYS, state === 'play' ? d + 1 : Math.max(1, d));
  $('date').textContent = n === 24 ? 'Christmas Eve' : `December ${n}`;
  $('place').textContent = d ? `${town.name}, population ${town.population}` : 'Nobody lives here yet';
  $('count').textContent = `${town.found.size}`; $('undo').disabled = !d || state !== 'play';
  document.body.dataset.tone = d / DAYS > 0.5 || state === 'finale' ? 'dark' : 'light';
}
function found(ids) {
  ids.forEach((id, i) => {
    const pic = stampImage(portrait(id), 148), first = !album[id], w = wonder(id);
    if (first) { album[id] = pic.toDataURL('image/webp', 0.8); store.set('album', album); }
    setTimeout(() => {
      const el = document.createElement('div'), img = new Image(), txt = document.createElement('p'); el.className = 'found'; img.src = pic.toDataURL(); img.alt = '';
      txt.innerHTML = '<b></b><span></span>'; txt.firstChild.textContent = w.name; txt.lastChild.textContent = first ? `New in your album: ${Object.keys(album).length} of 24` : 'Already in your album';
      el.append(img, txt); $('toast').append(el); while ($('toast').children.length > 2) $('toast').firstChild.remove();
      setTimeout(() => el.classList.add('gone'), 4200); setTimeout(() => el.remove(), 4800);
    }, i * 500);
  });
  if (ids.length) song.chime();
}

// ---------- building ----------
let cursor = -1;
const softly = () => 0.4 + 0.25 * (town.day / DAYS); // the music comes a little nearer as the town grows
const HINTS = { 0: 'Tap the snow to build.', 1: 'Try building on top of something.', 2: 'Every material does something different to every other.', 4: 'Drag to turn the globe. Pinch or scroll to come closer.', 9: 'Neighbours matter too.', 17: 'One week left.', 22: 'Two days left.', 23: 'Christmas Eve. Make it a good one.' };
function build(cell) {
  if (state !== 'play' || cell < 0 || town.done) return;
  const res = town.place(cell, mat);
  if (!res) { song.no(); world.hop(cell); hint('That one is finished. Try another spot, or another material.'); return; }
  world.show(town); world.puff(cell); song.thud(); tell(); hint(HINTS[town.day] ?? '');
  song.join(mat); song.swell(softly()); if (town.day === DAYS - 1) song.toll();
  world.point(-1); found(res.fresh.filter((id) => id !== 'sleigh'));
  if (town.done) ring();
}
function start(seed = Math.floor(Math.random() * 65536)) {
  town = new Town(seed); gift = null; stamps = []; message = { to: '', from: '', msg: '' }; history.replaceState(null, '', location.pathname); if ($('card').open) $('card').close();
  shake(1.8); show = null; view.spin = 0; view.yaw = Math.round(view.yaw / (Math.PI * 2)) * Math.PI * 2 + 0.12; view.zoom = 1; view.pitch = wide() ? 0.4 : 0.56;
  setTimeout(() => { world.show(town, { pop: false }); go('play'); tell(); hint(HINTS[0]); }, 850); song.band(song.clock() + 1, softly());
}
// Christmas Eve is over: the bells ring, and every building jumps to one of them.
function ring() {
  song.hush(1.6); const { strikes, end } = song.peal(), t = song.clock();
  if (!still) strikes.forEach((s, i) => setTimeout(() => (i < 16 ? [town.taps[i][0]] : town.taps.map(([c]) => c)).forEach((c) => world.hop(c)), (s - t) * 1000));
  const ours = town; setTimeout(() => town === ours && finish(end), 1500);
}
function finish(at) {
  $('tocard').textContent = 'Make the postcard';
  go('finale'); tell(); $('bye').textContent = `Merry Christmas from ${town.name}`; perform(at); found(['sleigh']);
}
function shake(power = 1) { world.stir(power); song.whoosh(power); if (!still) view.joltV += 26 * power; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(40); }

// The town plays its own arrangement; each plot hops on the bar it was built.
const LOUD = 1.15; // the accompaniment once the building is done
function perform(at) { song.wake(); show = { at: at ?? song.clock() + 0.6, bar: 0, build: null }; song.band(show.at, LOUD, town.taps.map(([, m]) => m)); }
function replay(g) { // a town that arrived by post builds itself in time with the music
  const taps = g.taps; town = new Town(g.seed); shake(2); go('replay');
  setTimeout(() => { world.show(town, { pop: false }); tell(); }, 850);
  show = { at: song.clock() + 3, bar: 0, build: taps, then: () => { go('finale'); tell(); $('bye').textContent = message.from ? `${town.name}, with love from ${message.from}` : `Merry Christmas from ${town.name}`; $('tocard').textContent = 'Read the postcard'; setTimeout(() => state === 'finale' && openCard(), 1600); } };
  song.band(show.at, 0.9, taps.map(([, m]) => m));
}
function conduct() {
  if (!show) return; const t = song.clock(), taps = show.build || town.taps;
  while (show && show.bar < DAYS && t >= show.at + show.bar * song.BAR) {
    const tap = taps[show.bar++]; if (!tap) continue;
    if (show.build) { town.place(...tap); world.show(town); world.puff(tap[0], 20); tell(); } else if (!still) world.hop(tap[0]);
  }
  if (show.bar >= DAYS && t > show.at + DAYS * song.BAR + 0.4) { const f = show.then; show = null; song.swell(LOUD, 0.45); f?.(); } // then round again, more quietly
}

// ---------- the postcard ----------
function openCard() {
  if ($('card').open) return; if (show && !show.build) { show = null; song.swell(LOUD, 0.45); }
  const sent = !!gift; $('card').classList.toggle('received', sent);
  world.dusk = 1; world.light = undefined; world.update(0.0001, 1); world.wind = 0; world.sparks = world.sparks.filter((s) => !s.a); world.settled = 1;
  const order = ['carousel', 'balloon', 'xmastree', 'market', 'lighthouse', 'ship', 'castle', 'chapel', 'railway'];
  stamps = [...town.found.keys()].filter((id) => town.look.wonders.has(id)).sort((a, b) => (order.indexOf(b) >= 0) - (order.indexOf(a) >= 0) || order.indexOf(a) - order.indexOf(b)).map((id) => ({ id, pic: portrait(id, 260, 320) }));
  $('to').value = message.to; $('from').value = message.from; $('msg').value = message.msg; $('msg').placeholder = DEFAULT_MSG;
  $('send').textContent = sent ? 'Build one of your own' : 'Copy link to send'; $('fresh').hidden = sent; $('note').hidden = sent;
  fronts = {}; ink(); turn('globe'); $('card').showModal(); if (sent) setTimeout(() => $('card').open && turn('back'), 2600);
}
let fronts = {};
function ink() {
  message = { to: $('to').value.trim(), from: $('from').value.trim(), msg: $('msg').value.trim() };
  drawBack($('back'), town, message, stamps); $('back').setAttribute('aria-label', `To ${message.to || 'you'}. ${message.msg || DEFAULT_MSG} ${message.from}`);
}
function turn(next) {
  face = next; if (next !== 'back') { if (!fronts[next]) { fronts[next] = document.createElement('canvas'); drawFront(fronts[next], town, shot, next); } const f = $('front'); f.width = fronts[next].width; f.height = fronts[next].height; f.getContext('2d').drawImage(fronts[next], 0, 0); f.setAttribute('aria-label', `Greetings from ${town.name}`); }
  gfx.draw(world.scene(), eye()); // the pictures were taken on the visible canvas, so put the view back
  $('leaf').classList.toggle('over', next === 'back'); document.querySelectorAll('#styles button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.face === next));
}
async function send() {
  if (gift) { start(); return; }
  ink(); const url = location.origin + location.pathname + encode(town, message);
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'A town for you', text: `Somebody built you a town: ${town.name}`, url }); else { await navigator.clipboard.writeText(url); $('send').textContent = 'Link copied'; setTimeout(() => { if (!gift) $('send').textContent = 'Copy link to send'; }, 2200); } }
  catch (e) { if (e.name !== 'AbortError') { history.replaceState(null, '', url); $('note').textContent = 'The browser would not copy the link, so it is in the address bar now. Copy it from there.'; } }
}
function save() { const cv = face === 'back' ? $('back') : fronts[face]; cv.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${town.name.toLowerCase()}-${face}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); }
function openAlbum() {
  $('wonders').replaceChildren(...WONDERS.map((w) => { const li = document.createElement('li'), has = album[w.id], pic = document.createElement(has ? 'img' : 'i'), p = document.createElement('p'); if (has) { pic.src = has; pic.alt = ''; const b = document.createElement('b'); b.textContent = w.name; p.append(b); } else pic.textContent = '?'; p.append(w.hint); li.append(pic, p); return li; }));
  $('album').showModal();
}

// ---------- hands ----------
const fingers = new Map(); let moved = 0, pinch = 0;
const at = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
const plotAt = (e) => { const cam = eye(); return world.pick(cam.pos, rayOf(cam, ...at(e))); };
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; else { moved = 99; const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
canvas.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId);
  if (!was) { if (state === 'play' && e.pointerType === 'mouse') aim(plotAt(e)); return; }
  const dx = e.clientX - was[0], dy = e.clientY - was[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(d / (pinch || d)); pinch = d; return; }
  moved += Math.abs(dx) + Math.abs(dy); if (moved < 9) return; canvas.classList.add('turning'); world.point(-1);
  const turnBy = -(dx / Math.min(innerWidth, 900)) * 4.2; view.yaw += turnBy; view.pitch = Math.min(0.95, Math.max(0.08, view.pitch + (dy / innerHeight) * 1.6));
  const v = turnBy * 60, jerk = Math.abs(v - view.spin); view.spin += (v - view.spin) * 0.4; if (jerk > 9) { world.stir(Math.min(0.5, jerk * 0.012)); }
});
const lift = (e) => { const tap = fingers.size === 1 && moved < 9 && e.type === 'pointerup'; fingers.delete(e.pointerId); canvas.classList.remove('turning'); if (tap) build(plotAt(e)); };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => world.point(-1));
const zoom = (k) => { view.zoom = Math.min(2.4, Math.max(1, view.zoom * k)); };
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
function aim(cell) { cursor = cell; world.point(cell, cell >= 0 && !!town.after(cell, mat)); }
function choose(m) { mat = m; document.querySelectorAll('#tray [data-m]').forEach((b) => { const on = +b.dataset.m === m; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }); if (world.hover >= 0) aim(world.hover); }
addEventListener('keydown', (e) => {
  if (state !== 'play' || document.querySelector('dialog[open]') || e.ctrlKey && e.key !== 'z' || e.metaKey && e.key !== 'z') return;
  if ('1234'.includes(e.key)) { choose(+e.key - 1); return; } if (e.key === 'z') { $('undo').click(); return; }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (document.activeElement?.closest('#tray') && dir) { choose((mat + (dir[0] + dir[1] + 4)) % 4); document.querySelector(`[data-m="${mat}"]`).focus(); e.preventDefault(); return; }
  if (dir) {
    e.preventDefault(); if (cursor < 0) { aim(town.grid.reduce((b, g, i) => (Math.hypot(...g.c) < Math.hypot(...town.grid[b].c) ? i : b), 0)); return; }
    const c = Math.cos(view.yaw), s = Math.sin(view.yaw), wx = dir[0] * c + dir[1] * s, wz = -dir[0] * s + dir[1] * c, from = town.grid[cursor].c; let best = [-1, 1e9];
    town.grid.forEach((g, i) => { const dx = g.c[0] - from[0], dz = g.c[1] - from[1], f = dx * wx + dz * wz, o = Math.abs(dx * wz - dz * wx); if (i !== cursor && f > 0.4 && o < f * 1.3 && f + o * 1.6 < best[1]) best = [i, f + o * 1.6]; }); if (best[0] >= 0) aim(best[0]);
  } else if ((e.key === 'Enter' || e.key === ' ') && !document.activeElement?.closest('button')) { e.preventDefault(); build(cursor); aim(cursor); }
});
document.querySelectorAll('#tray [data-m]').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.m)));
$('undo').onclick = () => { if (state !== 'play' || !town.day || town.done) return; town.undo(); world.show(town); tell(); hint(town.day ? '' : HINTS[0]); };
$('begin').onclick = () => { song.wake(); if (gift) { message = gift.card; replay(gift); } else start(); };
$('shake').onclick = () => { song.wake(); shake(1.1); }; $('stamps').onclick = openAlbum; $('tocard').onclick = openCard; $('again').onclick = () => perform(); addEventListener('visibilitychange', () => song.sleep(document.hidden));
$('sound').onclick = (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); song.setMuted(!on); store.set('mute', !on); };
$('leaf').onclick = () => turn(face === 'back' ? 'globe' : 'back'); document.querySelectorAll('#styles button').forEach((b) => (b.onclick = () => turn(b.dataset.face)));
$('write').oninput = () => { ink(); if (face !== 'back') turn('back'); }; $('write').onsubmit = (e) => e.preventDefault(); $('send').onclick = send; $('save').onclick = save; $('fresh').onclick = () => start();
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
let shook = 0; addEventListener('devicemotion', (e) => { const a = e.acceleration; if (!a || state === 'title') return; const f = Math.hypot(a.x || 0, a.y || 0, a.z || 0); if (f > 17 && performance.now() - shook > 500) { shook = performance.now(); shake(0.8); } });

// ---------- the loop ----------
let last = performance.now(), slow = 0, frames = 0;
function step(dt) {
  conduct();
  const light = state === 'title' ? 1 : state === 'finale' || state === 'card' ? 1 : (town.day / DAYS) ** 0.9;
  if (state === 'title' && !still && !fingers.size) view.yaw += dt * 0.07; if (state === 'finale' && !still && !fingers.size) view.yaw += dt * 0.09; if (state === 'replay' && !fingers.size) view.yaw += dt * 0.12;
  if (!fingers.size) { view.yaw += view.spin * dt; view.spin *= Math.exp(-dt * 3.5); }
  view.joltV += (-view.jolt * 420 - view.joltV * 7) * dt; view.jolt += view.joltV * dt;
  const to = view.to || view.frame, k = 1 - Math.exp(-dt * 2.6); view.frame = view.frame.map((v, i) => v + (to[i] - v) * k);
  world.fade += ((state === 'play' ? 1 : 0) - world.fade) * k; world.update(dt, light);
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if ($('card').open) { conduct(); return; }
  step(dt); gfx.draw(world.scene(), eye());
  frames++; if (dt > 0.03) slow++; if (frames === 60) { if (slow > 35 && quality > 0.5) { quality *= 0.8; resize(); } frames = slow = 0; } // ease off on slower machines
}
if (store.get('mute', false)) $('sound').click();
choose(0); resize(); view.frame = view.to = framing(); logo();
if (gift) { message = gift.card; $('lede').textContent = `${message.from || 'Somebody'} built a town in this snow globe${message.to ? ` for ${message.to}` : ''}. It arrived a little snowed under.`; town = new Town(gift.seed, gift.taps); if (town.day !== DAYS) { gift = null; town = dream(697); } } else town = dream([697, 119, 458, 868, 1282][Math.floor(Math.random() * 5)]);
world.show(town, { pop: false }); world.dusk = 1; world.aurora = world.wantAurora;
if (gift) { town = new Town(gift.seed); world.show(town, { pop: false }); }
document.fonts?.load('20px Mynerve'); document.fonts?.load('700 20px "Averia Serif Libre"');
requestAnimationFrame(frame);
if (location.hostname === 'localhost') globalThis.dbg = { step, view, world, gfx, start, openCard, turn, song, get town() { return town; }, set town(t) { town = t; world.show(t, { pop: false }); }, go, tell, finish, build, choose, draw: () => gfx.draw(world.scene(), eye()), get show() { return show; }, resize };
