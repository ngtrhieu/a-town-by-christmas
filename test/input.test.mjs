// The eye, fingers, and the keyboard: src/shared/camera.ts, src/shared/hands.ts and src/shared/keys.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open, play, fire, page, nextFrame } from '../tools/fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { LATEST, Town } from '../src/shared/town.ts';

const { $ } = open(),
  { game, world, view } = await play();
const { eye, framing, seen, shown, touched, zoom, slide, aimAt, nearest, spot, plotAt, PITCH } =
    await import('../src/shared/camera.ts'),
  { fingers, press, setUpHands } = await import('../src/shared/hands.ts'),
  { lean, setUpKeys } = await import('../src/shared/keys.ts'),
  { setUpHold } = await import('../src/shared/hold.ts'),
  { setUpBuilding } = await import('../src/shared/building.ts'),
  building = await import('../src/shared/building.ts'),
  { finished } = await import('../src/shared/learned.ts'),
  { forget } = await import('../src/shared/keep.ts'),
  globe = $('globe'),
  body = document.body;
setUpHold();
setUpHands();
setUpKeys();
setUpBuilding();
for (const t of ['camera', 'build', 'postcard']) finished(t); // no lessons here

test.beforeEach((t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  Object.assign(game, { town: new Town(4242, [], LATEST), state: 'play', gift: null, lost: false, held: null, mat: 0 });
  Object.assign(view, { yaw: 0.1, pitch: 0.4, zoom: 1, want: 1, at: [0, 0], spin: 0, home: null, seek: null });
  view.frame = framing();
  forget();
  fingers.clear();
  fire(page, 'blur');
  world.show(game.town, { pop: false });
  game.cam = eye();
});
const near = (a, b, by = 1e-3) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`),
  key = (code, more) => fire(body, 'keydown', { code, key: code.replace('Key', '').toLowerCase(), ...more }),
  drag = (...to) => {
    fire(globe, 'pointerdown', { clientX: 500, clientY: 300 });
    for (const [clientX, clientY] of to) fire(globe, 'pointermove', { clientX, clientY });
  };

test('what is in the middle of the picture is in the middle of the screen', () => {
  view.frame = [0, 0, 0.7, 1];
  const cam = eye(),
    [x, y] = shown(cam, [0, 4.9, 0]);
  near(x, innerWidth / 2, 0.5);
  near(y, innerHeight / 2, 0.5);
  assert.equal(
    shown(
      cam,
      cam.pos.map((v) => v * 2),
    ),
    null,
  ); // behind you
});

test('the table stays put while the globe turns', () => {
  const at = () => seen(eye(), [6, 0, 6]),
    [x, y] = at();
  view.yaw = 2;
  near(at()[0], x);
  near(at()[1], y);
});

test('a tap on a plot finds that plot, and one on the plate finds the plate', () => {
  const open = game.town.grid.map((_, c) => c).filter((c) => game.town.land.kind[c] === 'flat' && spot(c));
  const hit = open.filter((c) => {
    const [clientX, clientY] = spot(c);
    return plotAt({ clientX, clientY }) === c;
  });
  assert.ok(hit.length > open.length / 2, `${hit.length} of ${open.length}`);
  const q = world.table.corners('plate').map((p) => seen(eye(), p)),
    [x, y] = [0, 1].map((k) => q.reduce((t, p) => t + p[k], 0) / 4);
  assert.equal(touched(x, y), 'plate');
  assert.equal(touched(2, 2), null);
  view.zoom = 2; // too close to see the table
  assert.equal(touched(x, y), null);
});

test('zooming stops at both ends, and goes towards the finger', () => {
  zoom(0.5);
  assert.equal(view.want, 1);
  zoom(2, 700, 400);
  assert.equal(view.want, 2);
  assert.ok(Math.hypot(...view.at) > 0);
  zoom(1000);
  near(view.want, nearest());
});

test('nobody can walk out of the globe', () => {
  aimAt([30, 40]);
  near(Math.hypot(...view.at), 8.2);
  view.at = [0, 0];
  slide(50, 50); // nowhere to go from all the way out
  assert.deepEqual(view.at, [0, 0]);
  view.zoom = 3;
  slide(50, 0);
  assert.ok(view.at[0] < 0);
});

test('a drag turns the globe, and is not a tap', () => {
  const { yaw } = view;
  drag([540, 300], [580, 300]);
  assert.ok(view.yaw < yaw);
  assert.ok(globe.classList.contains('turning'));
  fire(globe, 'pointerup', { clientX: 580, clientY: 300 });
  assert.equal(game.town.taps.length, 0);
  assert.equal(fingers.size, 0);
  drag([500, 3000], [500, 9000]);
  assert.equal(view.pitch, PITCH[1]);
});

test('a tap builds where the finger is', () => {
  const cell = game.town.grid.findIndex((_, c) => {
      const p = game.town.land.kind[c] === 'flat' && spot(c);
      return p && plotAt({ clientX: p[0], clientY: p[1] }) === c;
    }),
    [clientX, clientY] = spot(cell);
  fire(globe, 'pointerdown', { clientX, clientY });
  fire(globe, 'pointerup', { clientX, clientY });
  assert.deepEqual(game.town.taps, [[cell, 0]]);
  game.mat = -1; // with an empty hand it is only touched
  press({ clientX, clientY });
  assert.equal(game.town.taps.length, 1);
});

test('two fingers zoom, and building waits until both are gone', () => {
  const touch = { pointerType: 'touch' };
  fire(globe, 'pointerdown', { ...touch, pointerId: 1, clientX: 450, clientY: 300 });
  fire(globe, 'pointerdown', { ...touch, pointerId: 2, clientX: 550, clientY: 300 });
  fire(globe, 'pointermove', { ...touch, pointerId: 1, clientX: 400, clientY: 300 });
  fire(globe, 'pointermove', { ...touch, pointerId: 2, clientX: 600, clientY: 300 });
  assert.equal(view.want, 1); // both at once, with the next frame
  nextFrame();
  near(view.want, 2);
  fire(globe, 'pointerup', { ...touch, pointerId: 1 });
  fire(globe, 'pointerup', { ...touch, pointerId: 2, clientX: 600, clientY: 300 });
  assert.equal(game.town.taps.length, 0);
});

test('dragging hard back and forth shakes the globe', () => {
  game.state = 'title';
  drag(...[...Array(8)].map((_, i) => [i % 2 ? 400 : 650, 300]));
  assert.equal(game.state, 'shaken'); // a new town, as from the button
});

test('a phone is shaken by three jolts in a row, not by one', () => {
  game.state = 'title';
  let now = 5000;
  const clock = performance.now;
  performance.now = () => now;
  try {
    const jolt = () => fire(page, 'devicemotion', { acceleration: { x: 20, y: 0, z: 0 } });
    jolt();
    jolt(); // the same one
    now += 2000;
    jolt();
    now += 200;
    jolt();
    assert.equal(game.state, 'title');
    now += 200;
    jolt();
    assert.equal(game.state, 'shaken');
  } finally {
    performance.now = clock;
  }
});

test('the wheel zooms, and the page does not scroll', () => {
  const e = fire(globe, 'wheel', { deltaY: -400, clientX: 500, clientY: 300 });
  assert.ok(e.defaultPrevented);
  assert.ok(view.want > 1.5);
});

test('A and D turn for as long as they are held, and Shift goes along the ground', () => {
  key('KeyA');
  lean(0.1);
  assert.ok(view.yaw > 0.1);
  fire(body, 'keyup', { code: 'KeyA' });
  const { yaw } = view;
  lean(0.1);
  assert.equal(view.yaw, yaw);
  view.want = view.zoom = 3;
  key('KeyD', { shiftKey: true });
  lean(0.1);
  assert.equal(view.yaw, yaw);
  assert.ok(Math.hypot(...view.at) > 0);
});

test('E leans in, and F is the full view again', () => {
  key('KeyE');
  for (let i = 0; i < 20; i++) lean(0.05);
  assert.ok(view.want > 1.5);
  fire(body, 'keyup', { code: 'KeyE' });
  view.yaw = 1;
  key('KeyF');
  assert.equal(view.want, 1);
  for (let i = 0; i < 100; i++) lean(0.05);
  near(view.yaw, 0.12, 0.04);
  assert.equal(view.home, null);
});

test('a town can be built with nothing but the keyboard', () => {
  key('Digit2', { key: '2' });
  assert.equal(game.mat, 1);
  building.aim(-1);
  key('ArrowRight', { key: 'ArrowRight' }); // the middle plot first
  const middle = building.cursor;
  key('ArrowRight', { key: 'ArrowRight' });
  assert.ok(middle >= 0 && building.cursor !== middle);
  const flat = game.town.land.kind.indexOf('flat');
  building.aim(flat);
  key('Enter', { key: 'Enter' });
  assert.deepEqual(game.town.taps, [[flat, 1]]);
  key('Backspace', { key: 'Backspace' });
  assert.equal(game.town.taps.length, 0);
});

test('R builds anything, and goes on while it is held', () => {
  key('KeyR');
  assert.equal(game.town.taps.length, 1);
  lean(0.1); // not at once
  assert.equal(game.town.taps.length, 1);
  const clock = performance.now,
    later = clock.call(performance) + 500;
  performance.now = () => later;
  lean(0.1);
  performance.now = clock;
  assert.equal(game.town.taps.length, 2);
  fire(body, 'keyup', { code: 'KeyR' });
});

test('keys are letters while somebody is writing', () => {
  fire($('to'), 'keydown', { code: 'KeyR', key: 'r' });
  fire(body, 'keydown', { code: 'KeyR', key: 'r', isComposing: true });
  $('naming').open = true;
  key('KeyR');
  $('naming').open = false;
  assert.equal(game.town.taps.length, 0);
  fire($('to'), 'keydown', { key: 'Enter' });
  assert.equal(document.activeElement, $('msg'));
});
