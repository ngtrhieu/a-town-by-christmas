// Which tutorials are finished, kept on the device from one visit to the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHRISTMAS_VOICE } from '../src/editions/christmas/words.ts';

const DAY = 24 * 60 * 60 * 1000,
  NOW = Date.UTC(2026, 11, 24),
  KEY = 'atbc.learned';
const shelf = new Map(),
  works = {
    getItem: (k) => shelf.get(k) ?? null,
    setItem: (k, v) => shelf.set(k, v),
    removeItem: (k) => shelf.delete(k),
  },
  use = (storage) => Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...storage });
test.beforeEach(() => {
  use({ value: works });
  shelf.clear();
});
let pages = 0;
const load = async (now) => {
    const page = await import(`../src/shared/learned.ts?${pages++}`); // each its own memory, as after a reload
    page.visit(now);
    return page;
  },
  known = ({ knows, TUTORIALS }) => Object.keys(TUTORIALS).filter((t) => knows(t));

test('each tutorial is remembered by itself, from one visit to the next', async () => {
  const first = await load(NOW);
  assert.deepEqual(known(first), []);
  first.finished('camera', NOW);
  assert.deepEqual(known(first), ['camera']);
  const second = await load(NOW + DAY);
  assert.deepEqual(known(second), ['camera']);
  second.finished('postcard', NOW + DAY);
  assert.deepEqual(known(await load(NOW + 2 * DAY)), ['camera', 'postcard']);
});

test('another version of a tutorial replays that one and no other', async () => {
  const { TUTORIALS } = await load(NOW);
  shelf.set(KEY, JSON.stringify({ ...TUTORIALS, build: TUTORIALS.build - 1, at: NOW }));
  assert.deepEqual(
    known(await load(NOW)),
    Object.keys(TUTORIALS).filter((what) => what !== 'build'),
  );
});

test('after 30 days away everything is forgotten, and stays forgotten', async () => {
  (await load(NOW)).finished('camera', NOW);
  assert.deepEqual(known(await load(NOW + 30 * DAY - 1)), ['camera'], 'a visit is enough to remember');
  assert.deepEqual(known(await load(NOW + 59 * DAY)), ['camera'], 'counted from the last visit');
  assert.deepEqual(known(await load(NOW + 89 * DAY)), []);
  assert.deepEqual(known(await load(NOW + 90 * DAY)), []);
});

test('a page left open in the background for 30 days forgets as well', async () => {
  const page = await load(NOW);
  page.finished('build', NOW);
  page.visit(NOW + 29 * DAY);
  assert.deepEqual(known(page), ['build']);
  page.visit(NOW + 59 * DAY);
  assert.deepEqual(known(page), []);
});

test('it can all be forgotten at once', async () => {
  const page = await load(NOW);
  page.finished('camera', NOW);
  page.forget();
  assert.deepEqual(known(page), []);
  assert.deepEqual(known(await load(NOW)), []);
});

test('two tabs do not undo what the other has learned', async () => {
  const one = await load(NOW),
    two = await load(NOW);
  one.finished('camera', NOW);
  two.finished('build', NOW);
  assert.deepEqual(known(await load(NOW)), ['camera', 'build']);
});

test('without storage, or with a full one, it is remembered until the page is loaded again', async () => {
  const no = () => {
    throw new Error('no');
  };
  for (const storage of [{ get: no }, { value: { getItem: no, setItem: no } }, { value: { ...works, setItem: no } }]) {
    use(storage);
    const page = await load(NOW);
    page.finished('camera', NOW);
    page.visit(NOW + DAY);
    assert.deepEqual(known(page), ['camera']);
    assert.deepEqual(known(await load(NOW + DAY)), []);
  }
});

test('anything else under that key counts as nothing learned', async () => {
  for (const text of ['', '{', 'null', '7', '[]', '{"camera":1}', '{"camera":1,"at":"today"}']) {
    shelf.set(KEY, text);
    assert.deepEqual(known(await load(NOW)), [], text);
  }
});

test('hints and riddles match the rules, in every language', () => {
  for (const [en, vi, zh] of [
    [
      'Put two lamps side by side, and the second becomes something to go with the first. Most wonders do the same.',
      'Đặt hai ngọn đèn sát nhau, cái sau sẽ hoá thành thứ đi kèm với cái trước. Phần lớn kỳ quan cũng vậy.',
      '两盏灯挨着放，后放的那盏会变成跟它配套的东西。大多数奇观也是这样。',
    ],
    [
      'A chapel next to a pond changes its calling.',
      'Nhà nguyện mà sát bên ao băng thì sẽ đổi nghề.',
      '小教堂旁边有个池塘，它就改行了。',
    ],
    [
      'Run the track through a house. The train will stop.',
      'Cho đường ray chạy xuyên qua một ngôi nhà, tàu sẽ dừng lại.',
      '让铁轨穿过房子，火车就会停下来。',
    ],
    [
      'Three ponds together are begging for it.',
      'Ba ao băng nằm liền nhau, không ra trượt thì phí.',
      '三个池塘连在一起，就等着你了。',
    ],
    [
      'A house that would rather live up a pine.',
      'Ngôi nhà này thích ở trên cao để ngắm rừng.',
      '一座宁愿住到松树上的房子。',
    ],
    [
      'Raise the track, then tuck a house underneath.',
      'Nâng đường ray lên trước, rồi nhét một ngôi nhà vào bên dưới.',
      '先把铁轨架高，再在下面塞一座房子。',
    ],
  ]) {
    assert.deepEqual(CHRISTMAS_VOICE.lines[en], [en, zh, vi]);
  }
});
