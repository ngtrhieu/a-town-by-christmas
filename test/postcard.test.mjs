// The card, the dice that write it, and the link: src/shared/postcard.ts, src/shared/dice.ts and src/shared/share.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { open, play, fire } from '../tools/fake-page.mjs';
import '../src/editions/christmas/index.ts'; // the rules, and what its towns are built of
import { LATEST, Town, dream } from '../src/shared/town.ts';
import { decode } from '../src/shared/link.ts';
import { pictures } from '../src/shared/card.ts';
import { ideas, speak, ways } from '../src/shared/words.ts';

const { $ } = open(),
  { game, world } = await play();
const { openCard, ink, turn, post, setUpPostcard } = await import('../src/shared/postcard.ts'),
  { deal, redeal, readdress, reshuffle } = await import('../src/shared/dice.ts'),
  { offerShare, setUpShare } = await import('../src/shared/share.ts'),
  { finished } = await import('../src/shared/learned.ts');
setUpPostcard();
setUpShare();
for (const t of ['camera', 'build', 'postcard']) finished(t); // no lessons here

const whole = dream(4242, LATEST).taps,
  beats = () => new Promise((r) => setTimeout(r, 30)), // every beat is 0 long: the page asks for less motion
  posted = async (note) => {
    for (let i = 0; i < 500 && game.posted !== note; i++) await beats();
    assert.equal(game.posted, note);
  };
let copied;
test.beforeEach(() => {
  copied = null;
  navigator.clipboard = { writeText: async (url) => void (copied = url) };
  delete navigator.share;
  Object.assign(game, { town: new Town(4242, whole, LATEST), state: 'finale', gift: null, sent: null, held: 'card' });
  Object.assign(game, {
    message: { to: '', from: '', msg: '', pic: 0 },
    dealt: null,
    posted: '',
    stamps: [],
    fronts: {},
  });
  Object.assign(game, { face: 'front', turned: false, taught: {} });
  world.show(game.town, { pop: false });
  openCard();
});
const write = (id, text) => {
  $(id).value = text;
  fire($(id), 'input');
};

test('the card is never empty: the dice go first, once', () => {
  assert.ok(ideas(game.town).includes($('msg').value));
  assert.ok(ways(game.town).includes($('way').value));
  const { msg } = game.message;
  deal();
  assert.equal(game.message.msg, msg);
});

test('what is written is on the card, and takes back the stamp', () => {
  post('Posted! The link is copied.');
  assert.ok($('write').classList.contains('posted'));
  write('to', '  Mai ');
  assert.equal(game.message.to, 'Mai');
  assert.equal(game.posted, '');
  assert.equal($('write').classList.contains('posted'), false);
});

test('only the side that is up can be used', () => {
  turn('back');
  assert.deepEqual([$('picture').inert, $('write').inert], [true, false]);
  fire($('write').querySelector('.corner'), 'click');
  assert.equal(game.face, 'front');
  assert.deepEqual([$('picture').inert, $('write').inert], [false, true]);
  assert.equal($('front').alt || $('front').getAttribute('alt'), `Greetings from ${game.town.name}`);
});

test('a card that came by post can only be read', () => {
  game.gift = {};
  game.sent = game.town;
  game.message = { to: 'Mai', from: 'Hieu', msg: 'Hello!', pic: 0 };
  openCard();
  for (const id of ['to', 'from', 'msg', 'way']) assert.ok($(id).disabled, id);
  assert.match($('back').getAttribute('aria-label'), /^To Mai, .*Hello! Hieu$/s);
});

test('a line comes closer while somebody writes on it', () => {
  fire($('msg'), 'focusin');
  assert.equal($('card').dataset.near, 'msg');
  fire($('msg'), 'focusout', { relatedTarget: $('write').querySelector('.tools') }); // the die belongs to it
  assert.equal($('card').dataset.near, 'msg');
  fire($('msg'), 'focusout', { relatedTarget: null });
  assert.equal($('card').dataset.near, undefined);
});

test('nothing the dice say comes twice until all of it has been said, and your own words come round again', () => {
  turn('back');
  game.town.rename(); // what was said before was about another town
  $('msg').value = '';
  const all = new Set(ideas(game.town)),
    seen = [];
  while (seen.length < all.size) {
    reshuffle();
    seen.push($('msg').value);
  }
  assert.deepEqual(new Set(seen), all);

  write('msg', 'Words of my own');
  reshuffle();
  const next = [];
  for (let i = 0; i < 4; i++) {
    next.push($('msg').value);
    reshuffle();
  }
  assert.ok(next.includes('Words of my own'), next.join(' | '));
});

test('on the front the dice change the picture, never to the same one', () => {
  for (let i = 0; i < 20; i++) {
    const { pic } = game.message;
    reshuffle();
    assert.notEqual(game.message.pic, pic);
    assert.ok(game.message.pic < pictures(game.town));
  }
});

test('the small die always finds another way there', () => {
  for (let i = 0; i < 20; i++) {
    const { way } = game.message;
    readdress();
    assert.notEqual(game.message.way, way);
  }
});

test('a town with another name has it in what the dice wrote, but not in what somebody else did', () => {
  const was = game.town.name;
  Object.assign(game.dealt, { msg: `Greetings from ${was}`, way: 'Mine' });
  Object.assign(game.message, { msg: `Greetings from ${was}`, way: `Next to ${was}` });
  game.town.own = 'Mai Town';
  redeal();
  assert.equal(game.message.msg, 'Greetings from Mai Town');
  assert.equal(game.message.way, `Next to ${was}`);
});

test('the stamp posts the card: the link that is copied opens the same town and the same words', async () => {
  turn('back');
  write('to', 'Mai');
  write('msg', 'Hello!');
  write('from', 'Hieu');
  $('postage').click();
  assert.ok($('write').classList.contains('landing'));
  await posted('Posted! The link is copied.');
  assert.match(copied, /^https:\/\/example\.test\/town\/\?lang=en#y=/);
  const sent = decode(new URL(copied).hash);
  assert.deepEqual(sent.taps, whole);
  assert.deepEqual([sent.card.to, sent.card.msg, sent.card.from], ['Mai', 'Hello!', 'Hieu']);
  assert.equal($('snack').textContent, 'Link copied. Share it to Mai.');
});

test('writing while the stamp comes down calls it off', async () => {
  turn('back');
  $('postage').click();
  write('to', 'Somebody else');
  for (let i = 0; i < 5; i++) await beats();
  assert.equal(game.posted, '');
});

test('without a clipboard the link is in the address bar', async () => {
  delete navigator.clipboard;
  $('postage').click();
  await posted('Posted! Copy the link from the address bar.');
  assert.match(history.url, /#y=/);
});

test('a phone has its own way to share, and may be told not to', async () => {
  const { matchMedia } = globalThis;
  globalThis.matchMedia = () => ({ matches: true });
  let given;
  navigator.share = async (what) => void (given = what);
  write('from', 'Hieu');
  $('postage').click();
  await posted('Posted! Tap the stamp to share it again.');
  assert.equal(given.text, `Hieu built you a town: ${game.town.name}`);
  navigator.share = async () => {
    throw Object.assign(new Error(), { name: 'AbortError' });
  };
  $('postage').click();
  await posted('Stamped! Tap the stamp again to share it.');
  globalThis.matchMedia = matchMedia;
  assert.equal(copied, null);
});

test('what a phone shares names whoever signed the card, in every language', async () => {
  const { matchMedia } = globalThis,
    { name } = game.town;
  globalThis.matchMedia = () => ({ matches: true });
  for (const [lang, from, says] of [
    ['zh', '小梅', `小梅 为你建了一座小镇：${name}`],
    ['vi', 'Hiền', `Hiền đã xây tặng bạn thị trấn ${name}`],
    ['en', '', `Somebody built you a town: ${name}`],
    ['en', 'Mai', `Mai built you a town: ${name}`],
  ]) {
    speak(lang);
    let given;
    navigator.share = async (what) => void (given = what);
    game.posted = '';
    write('from', from);
    $('postage').click();
    for (let i = 0; i < 500 && !game.posted; i++) await beats();
    assert.equal(given.text, says);
  }
  globalThis.matchMedia = matchMedia;
});

test('"Share it" sends a signed card at once', async () => {
  write('from', 'Hieu');
  ink();
  offerShare();
  await posted('Posted! The link is copied.');
  assert.equal(decode(new URL(copied).hash).card.from, 'Hieu');
});
