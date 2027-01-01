// A stamp collection lives only in its owner's browser, so a stamp the game no longer reads is lost for good.
// This one was saved earlier: it must open with every stamp and its date.
import test from 'node:test';
import assert from 'node:assert/strict';
import { visit, knowing, begin } from '../tools/visit.mjs';
import { shelf } from '../tools/fake-page.mjs';

process.env.TZ = 'Asia/Ho_Chi_Minh'; // dates are written the way the reader's own browser writes them: in en-GB, as the page has it

const PIC = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; // then # and a word, to tell one stamp from another

// Exactly as the browser holds it, under atbc.album and atbc.dates.
// Like the links in test/links.test.mjs, neither this nor what it must show is ever edited to make a test pass.
const ALBUM = `{"clocktower":"${PIC}#one","xmastree":"${PIC}#two","aurora":"${PIC}#three","railway":"${PIC}#four","lodge":"${PIC}#five","express":"${PIC}#six"}`;
const DATES =
  '{"clocktower":{"at":1766577900000,"town":"Pinemere","clear":1},"xmastree":{"at":1766621100000,"town":"Phố của Mẹ","by":"Hiền","post":1,"clear":1},"aurora":{"at":0,"clear":1},"railway":{"at":1767225540000,"town":"圣诞小镇","by":"","post":1,"clear":1},"express":{"at":1798088400000,"town":"Emberpool"}}';
const UNDATED = ['', 'Collected before the binder kept dates']; // at: 0, or collected before dates were kept at all
const SHOWS = {
  'The Clock Tower': ['one', '24 Dec 2025, 19:05', 'Collected 24 Dec 2025, 19:05', 'Built in Pinemere'],
  'The Christmas Tree': ['two', '25 Dec 2025, 07:05', 'Collected 25 Dec 2025, 07:05', 'Sent by Hiền, from Phố của Mẹ'],
  'The Northern Lights': ['three', ...UNDATED],
  'The Railway': ['four', '1 Jan 2026, 06:59', 'Collected 1 Jan 2026, 06:59', 'Came by post from 圣诞小镇'],
  'The Ski Lodge': ['five', ...UNDATED],
  'The Christmas Express': ['six', '24 Dec 2026, 12:00', 'Collected 24 Dec 2026, 12:00', 'Built in Emberpool'],
};

test('a saved collection opens with every stamp and its date, and the next one is saved with all of them', async (t) => {
  knowing('camera', 'build', 'postcard');
  shelf.set('atbc.album', ALBUM);
  shelf.set('atbc.dates', DATES);
  const v = await visit(t);
  await begin(v); // bare snow, so that every stamp in the binder comes from the saved collection
  const { binder } = await v.part('collection'),
    { pick } = await v.part('hold');
  pick('binder');

  // Leaf through it, and take out every stamp there is.
  const shown = {};
  for (;;) {
    for (const li of document.querySelectorAll('#binder li.got')) {
      binder.hold(+li.dataset.k);
      const [name, , ...notes] = binder.held.words.children.map((e) => e.textContent);
      shown[name] = [li.querySelector('img').src.split('#')[1], li.querySelector('time')?.textContent ?? '', ...notes];
      binder.drop(true);
    }
    if (!binder.can(1)) break;
    binder.go(1);
  }
  assert.deepEqual(shown, SHOWS);

  (await v.part('hold')).down();
  await v.wait(0);
  const { build } = await v.part('building'),
    plot = v.game.town.land.kind.indexOf('flat');
  build(plot, 0);
  build(plot, 3);
  const [album, dates] = ['album', 'dates'].map((k) => JSON.parse(shelf.get(`atbc.${k}`)));
  assert.ok('chapel' in album);
  assert.deepEqual({ ...album, ...JSON.parse(ALBUM) }, album);
  assert.deepEqual({ ...dates, ...JSON.parse(DATES) }, dates);
});
