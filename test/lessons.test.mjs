// The tutorials and "Share it", from one visit to the next: each is taught until it is finished, and then not again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { visit, knowing, key, begin, finished, putDown } from '../tools/visit.mjs';
import { fire, shelf } from '../tools/fake-page.mjs';
import { encode, decode } from '../src/link.ts';
import { dream, LATEST } from '../src/town.ts';
import { AWAY } from '../src/learned.ts';

const TURN = 'Drag to turn the globe.',
  PICK = 'Pick something to build. Anything!',
  WRITE = 'Tap your postcard to write it!',
  WHO = 'Who is it for? Write it here!';
const lesson = async (v) => {
    const { steps, i } = (await v.part('lessons')).coach,
      say = steps?.[i].say ?? '';
    return typeof say === 'function' ? say() : say;
  },
  learned = () => Object.keys(JSON.parse(shelf.get('atbc.learned'))).sort();

test.beforeEach(() => shelf.clear());

test('a tutorial left half-way starts again from its first lesson, and after a month away so does a finished one', async (t) => {
  knowing();
  let v = await visit(t);
  await begin(v);
  assert.equal(await lesson(v), TURN);
  const { coach } = await v.part('lessons');
  coach.next(); // the camera, left half-way
  assert.notEqual(await lesson(v), TURN);
  v = await visit(t);
  await begin(v);
  assert.equal(await lesson(v), TURN);

  knowing('camera'); // building, left half-way
  v = await visit(t);
  await begin(v);
  assert.equal(await lesson(v), PICK);

  knowing('camera', 'build');
  v = await visit(t);
  await begin(v);
  assert.equal(await lesson(v), '');
  assert.equal(v.$('hint').textContent, 'Tap the snow to build.');
  const held = () => document.querySelectorAll('#tray [aria-checked="true"]').length;
  assert.equal(held(), 1);
  key('Digit1'); // put down again, and still there is something in it for the next town
  assert.equal(held(), 0);
  v.$('anew').click();
  await begin(v, 'leave');
  assert.equal(held(), 1);

  shelf.set('atbc.learned', JSON.stringify({ at: Date.now() - AWAY, camera: 1, build: 1 }));
  v = await visit(t);
  await begin(v);
  assert.equal(await lesson(v), TURN);
});

test('a town that was sent teaches the camera only, and building is still to come', async (t) => {
  knowing();
  const v = await visit(t, { hash: encode(dream(7, LATEST), { to: 'Mum', from: 'Sam' }) });
  await v.wait(300);
  await putDown(v);
  assert.equal(await lesson(v), TURN);
  assert.ok((await v.part('lessons')).coach.steps.every((s) => s.say !== PICK));
  v.$('coach').querySelector('button').onclick(); // Skip
  assert.deepEqual(learned(), ['at', 'camera']);
  await begin(v);
  assert.equal(await lesson(v), PICK);
});

test('the postcard is taught until one is written, signed and stamped', async (t) => {
  knowing('camera', 'build');
  finished();
  const up = async () => {
    const v = await visit(t);
    await v.wait(1800);
    assert.equal(await lesson(v), WRITE);
    (await v.part('hold')).pick('card');
    (await v.part('postcard')).turn('back');
    await v.wait(1700);
    assert.equal(await lesson(v), WHO);
    return v;
  };
  await up();
  let v = await up(); // left half-way
  for (const [id, name] of [
    ['to', 'Mum'],
    ['from', 'Mai'],
  ]) {
    v.$(id).value = name;
    fire(v.$(id), 'input');
  }
  assert.ok(!learned().includes('postcard'));
  v.$('postage').click();
  assert.ok(learned().includes('postcard'));

  finished();
  v = await visit(t);
  await v.wait(1800);
  assert.equal(await lesson(v), ''); // no arrow,
  (await v.part('hold')).pick('card');
  await v.wait(1700);
  assert.equal(await lesson(v), ''); // and no lessons on the card
});

test('"Share it" brings up an unsigned card once, for as long as its lessons take to begin, and then shares', async (t) => {
  knowing('camera', 'build');
  finished({ to: 'Mum', from: '', msg: 'Hello' }); // as after a reload
  const v = await visit(t);
  let given;
  navigator.clipboard = { writeText: async (url) => void (given = url) };
  v.$('again').click();
  assert.equal(v.game.held, 'card');
  await putDown(v); // before the lessons: it comes up again
  await v.wait(1700);
  v.$('again').click();
  assert.equal(v.game.held, 'card');
  await v.wait(1700);
  await putDown(v);
  assert.equal(given, undefined, 'nothing is sent yet');
  v.$('again').click();
  assert.equal(v.game.held, null);
  assert.ok(given, 'in the same moment as the tap');
  const sent = decode(new URL(given).hash);
  assert.deepEqual([sent.seed, sent.card.to, sent.card.from], [4242, 'Mum', '']);
});
