// A third edition, put beside the others with one line in src/boot.ts, opens as they do: tools/third.mjs makes the copy of the game that this looks at, and
// npm run check builds it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { third } from '../tools/third.mjs';

const dir = third();
test.after(() => rmSync(dir, { recursive: true, force: true }));
const from = (path) => import(pathToFileURL(join(dir, path)).href);

test('nothing else is changed for it', () => {
  const files = (at) => readdirSync(at, { recursive: true }).filter((f) => f.endsWith('.ts'));
  const others = files('src').filter((f) => f !== 'boot.ts');
  for (const f of others)
    assert.equal(readFileSync(join(dir, 'src', f), 'utf8'), readFileSync(join('src', f), 'utf8'), f);
  assert.equal(files(join(dir, 'src')).length, others.length + 1 + 3);
});

test('a third edition opens, is built in, kept, sent and opened again, and Christmas is still there', async (t) => {
  const { visit, begin, key, knowing } = await from('tools/visit.mjs'),
    { shelf } = await from('tools/fake-page.mjs'),
    { encode } = await from('src/shared/link.ts'),
    { dream } = await from('src/shared/town.ts');
  knowing('camera', 'build', 'postcard');

  let v = await visit(t);
  assert.equal(v.entry, 'js/editions/third/main.js', 'the newest is what a new game begins with');
  assert.equal(v.game.town.name, 'Third');
  await begin(v);
  key('KeyR');
  assert.equal(v.game.town.taps.length, 1);
  assert.ok(shelf.has('atbc.town.third'));
  (await v.part('hold')).pick('binder');
  assert.deepEqual(
    v.$('sections').children.map((b) => b.textContent),
    ['Christmas 0/54', 'Third 0/1'],
  );

  v = await visit(t, { hash: encode(dream(7, 90), { to: 'Lan', from: 'Mai', msg: 'Hello!' }) });
  assert.equal(v.game.gift.edition, 90);
  assert.equal(document.body.dataset.edition, 'third');

  v = await visit(t, { hash: encode(dream(7, 5), { to: 'Lan', from: 'Mai', msg: 'Hello!' }) });
  assert.equal(v.entry, 'js/editions/christmas/main.js');
  assert.ok(v.game.gift);
});
