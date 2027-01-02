// Each edition in a folder of its own: which one src/boot.ts puts on the page, and what tools/lint-editions.mjs refuses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { visit } from '../tools/visit.mjs';
import { shelf } from '../tools/fake-page.mjs';
import rules, { wrong } from '../tools/lint-editions.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { about as christmas } from '../src/editions/christmas/about.ts';
import { about as village } from '../src/editions/village/about.ts';
import { encode } from '../src/shared/link.ts';
import { EDITIONS } from '../src/shared/edition.ts';
import { dream, LATEST } from '../src/shared/town.ts';
import '../src/editions/village/index.ts'; // to make the links of villages below

const VILLAGE = village.latest;
const CARD = { to: 'Lan', from: 'Mai', msg: 'Hello!' },
  link = (edition) => encode(dream(7, edition), CARD),
  CHRISTMAS = 'js/editions/christmas/main.js',
  TET = 'js/editions/village/main.js';
const preview = () => (document.documentElement.dataset.testing = '');
test.beforeEach(() => shelf.clear());

test('without the switch every page opens with Christmas, whatever the link', async (t) => {
  shelf.set('atbc.village', 'on'); // left behind by a preview: it means nothing on the page that is published
  for (const hash of ['', link(4), link(LATEST), link(VILLAGE), '#b=nobody-knows'])
    assert.equal((await visit(t, { hash })).entry, CHRISTMAS, hash);
  shelf.clear();
  for (const hash of ['', link(VILLAGE)]) assert.equal((await visit(t, { hash, before: preview })).entry, CHRISTMAS);
});

test('with the switch on, the link says which edition opens, and a page without one opens the village', async (t) => {
  const before = () => (preview(), shelf.set('atbc.village', 'on'));
  const turned = link(LATEST).replace(/^#(y=[^&]+)&(.*)$/, '#$2&$1'); // the card first, which a link may do as well
  for (const hash of [link(4), link(LATEST), turned]) {
    const v = await visit(t, { hash, before });
    assert.equal(v.entry, CHRISTMAS);
    assert.ok(v.game.gift, hash);
  }
  for (const hash of ['', link(VILLAGE), '#b=nobody-knows'])
    assert.equal((await visit(t, { hash, before })).entry, TET, hash);
});

test('boot.ts and link.ts agree on whose letter is whose, and each folder is a whole edition', () => {
  for (const [edition, { id, letters }] of [
    [4, christmas],
    [LATEST, christmas],
    [VILLAGE, village],
  ]) {
    assert.ok(link(edition)[1] in letters, `${edition}`);
    assert.ok(readdirSync(`src/editions/${id}`).includes('index.ts'));
  }
  assert.deepEqual(readdirSync('src/editions').sort(), [christmas.id, village.id]);
  assert.deepEqual(EDITIONS.map((e) => e.id).sort(), [christmas.id, village.id]);
  for (const about of [christmas, village]) {
    const edition = EDITIONS.find((e) => e.id === about.id);
    for (const k in about) assert.equal(edition[k], about[k], k); // said once, in about.ts
    assert.deepEqual(
      edition.rules.wonders.map((w) => [w.id, w.name]),
      about.stamps.map((s) => s.slice(0, 2)),
    );
    for (const w of edition.rules.wonders) assert.ok(w.hint, w.id);
  }
  assert.deepEqual(readdirSync('src').sort(), ['boot.ts', 'editions', 'shared']);
});

test('an edition keeps to its own folder, and what they share knows none of them', () => {
  const A = 'editions/a',
    B = 'editions/b';
  for (const [from, to] of [
    ['shared/town.ts', 'shared/grid.ts'],
    [`${A}/main.ts`, 'shared/page.ts'],
    [`${A}/main.ts`, `${A}/index.ts`],
    ['boot.ts', `${A}/about.ts`],
    ['boot.ts', 'shared/trying.ts'],
  ])
    assert.equal(wrong(from, to), undefined, `${from} may import ${to}`);
  for (const [from, to] of [
    ['shared/town.ts', `${A}/index.ts`],
    ['shared/town.ts', `${A}/about.ts`],
    ['shared/town.ts', 'boot.ts'],
    [`${A}/main.ts`, `${B}/index.ts`],
    [`${A}/main.ts`, `${B}/about.ts`],
    [`${A}/main.ts`, 'boot.ts'],
    ['boot.ts', `${A}/index.ts`],
    ['boot.ts', `${A}/sub/about.ts`],
    ['other.ts', `${A}/about.ts`],
    [`${A}/about.ts`, 'shared/town.ts'],
    [`${A}/about.ts`, `${A}/index.ts`],
    ['shared/town.ts', 'a-library'],
  ])
    assert.ok(wrong(from, to), `${from} may not import ${to}`);
});

test('every way to import is looked at', () => {
  const said = [],
    look = rules.rules.apart.create({ filename: '/game/src/shared/town.ts', report: (r) => said.push(r.message) }),
    to = (value) => ({ source: { value } });
  const ways = [
    'ImportDeclaration',
    'ExportNamedDeclaration',
    'ExportAllDeclaration',
    'ImportExpression',
    'TSImportType',
  ];
  for (const way of ways) {
    look[way](to('./grid.ts'));
    assert.equal(said.length, 0, way);
    look[way](to('../editions/village/index.ts'));
    assert.equal(said.splice(0).length, 1, way);
  }
  look.ExportNamedDeclaration({ source: null });
  assert.equal(said.length, 0);
  look.ImportExpression({ source: { type: 'TemplateLiteral' } });
  assert.equal(said.length, 1, 'a name put together as it runs');
});
