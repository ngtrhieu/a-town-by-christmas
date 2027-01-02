// What the screen says, in which language, and whose name is on the plate: src/shared/screen.ts, src/shared/language.ts and src/shared/naming.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open, play, fire, page, nextFrame, shelf } from '../tools/fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { dream, LATEST, Town } from '../src/shared/town.ts';

const { $ } = open(),
  { game, world, view } = await play();
const { go, tell, hint, float, sink, toast, snack } = await import('../src/shared/screen.ts'),
  { tongue, setUpLanguage } = await import('../src/shared/language.ts'),
  { naming, setUpNaming } = await import('../src/shared/naming.ts'),
  { setUpHold } = await import('../src/shared/hold.ts'),
  words = await import('../src/shared/words.ts');
setUpHold();
setUpLanguage();
setUpNaming();

const whole = dream(4242, LATEST).taps,
  stand = (n) => {
    game.town = new Town(4242, whole.slice(0, n), LATEST);
    game.state = 'play';
    world.show(game.town, { pop: false });
  };
test.beforeEach((t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  stand(0);
});

test('the date, the people and the builds that are left follow the town', () => {
  tell();
  assert.equal($('date').textContent, 'December 1');
  assert.equal($('place').textContent, `Nobody lives in ${game.town.name} yet`);
  assert.equal($('togo').textContent, '48 builds left');
  assert.equal($('undo').disabled, true);
  stand(1);
  tell();
  assert.equal($('date').textContent, 'December 1, evening');
  assert.equal($('undo').disabled, false);
  assert.equal(document.body.dataset.tone, 'light');
  stand(47);
  tell();
  assert.equal($('date').textContent, 'Christmas Eve');
  assert.equal($('togo').textContent, 'Last build');
  assert.ok($('togo').classList.contains('last'));
  assert.equal(document.body.dataset.tone, 'dark');
});

test('a hint may depend on the land', () => {
  hint('Tap the snow to build.');
  assert.equal($('hint').textContent, 'Tap the snow to build.');
  hint((land) => (land === game.town.land ? 'One week left.' : ''));
  assert.equal($('hint').textContent, 'One week left.');
});

test('each state has its own framing, and the page knows which it is', () => {
  go('title');
  const title = view.to;
  go('finale');
  assert.equal(document.body.dataset.state, 'finale');
  assert.notDeepEqual(view.to, title);
});

test('what floats up stays on the screen, one line at a time, and goes', (t) => {
  $('togo').box = { left: 0, top: 600, width: 100, height: 20 };
  float('46 left', [5, 650], 1000);
  float('45 left', [5, 650], 1000);
  const [line, ...rest] = $('cheer').children;
  assert.equal(rest.length, 0);
  assert.equal(line.textContent, '45 left');
  const [x, y] = line.style.translate.match(/-?[\d.]+(?=px)/g).map(Number);
  assert.ok(x >= line.offsetWidth / 2 && y + line.offsetHeight <= 600, line.style.translate);
  nextFrame();
  t.mock.timers.tick(1000);
  assert.ok(line.classList.contains('gone'));
  t.mock.timers.tick(500);
  assert.equal($('cheer').children.length, 0);
  float('44 left', [5, 650], 1000);
  sink();
  assert.equal($('cheer').children.length, 0);
});

test('no more than two new stamps are announced at once', (t) => {
  for (const name of ['one', 'two', 'three']) toast('', name, '');
  assert.deepEqual(
    $('toast').children.map((e) => e.textContent),
    ['two', 'three'],
  );
  t.mock.timers.tick(4800);
  assert.equal($('toast').children.length, 0);
});

test('a word at the top says what became of the link, and nothing when there is nothing to say', (t) => {
  snack('shared');
  assert.equal($('snack').textContent, '');
  game.message.to = 'Mai';
  snack('copied');
  assert.equal($('snack').textContent, 'Link copied. Share it to Mai.');
  t.mock.timers.tick(3000);
  assert.ok($('snack').classList.contains('going'));
  t.mock.timers.tick(300);
  assert.equal($('snack').hidden, true);
  game.message.to = '';
});

test('another language changes what is printed, is remembered, and is in the address', () => {
  tell();
  const [en, zh, vi] = $('lang').children;
  fire(zh, 'click');
  assert.equal(words.lang, 'zh');
  assert.equal($('togo').textContent, words.WORDS.zh['{n} builds left'].replace('{n}', 48));
  assert.equal(shelf.get('atbc.lang'), '"zh"');
  assert.match(history.url, /^\?lang=zh/);
  assert.equal(zh.getAttribute('aria-checked'), 'true');
  fire(zh, 'keydown', { key: 'ArrowRight' });
  assert.equal(words.lang, 'vi');
  assert.equal(document.activeElement, vi);
  assert.match(history.url, /^\?lang=vn/);
  fire(vi, 'keydown', { key: 'ArrowRight' });
  assert.equal(words.lang, 'en');
  assert.equal(en.tabIndex, 0);
});

test('a name may be written on the plate, or taken back', () => {
  tongue('en');
  const born = game.town.name;
  naming();
  assert.ok($('naming').open);
  $('called').value = '  Mai   Town ';
  $('called').oninput();
  assert.equal(game.town.name, 'Mai Town');
  $('naming').oncancel(); // the Escape key
  $('naming').close();
  assert.equal(game.town.name, born);

  naming();
  $('called').value = 'Mai Town';
  $('called').oninput();
  fire($('naming').firstElementChild, 'submit');
  assert.equal($('naming').open, false);
  assert.match($('place').textContent, /Mai Town/);
});

test('the die gives the town another name of its own', () => {
  const { called } = game.town;
  naming();
  $('roll').onclick();
  assert.notEqual(game.town.called, called);
  assert.equal($('called').value, game.town.name);
  assert.equal(game.town.own, '');
  fire(page, 'pointerdown', { target: $('naming') });
  fire($('naming'), 'click'); // beside the plate
  assert.equal($('naming').open, false);
});

test('nobody else may name a town that came by post', () => {
  game.gift = {};
  game.sent = game.town;
  naming();
  assert.equal($('naming').open, false);
  game.gift = game.sent = null;
  go('moment');
  naming();
  assert.equal($('naming').open, false);
});
