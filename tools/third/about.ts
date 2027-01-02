// The smallest edition there can be. test/third.test.mjs and tools/third.mjs put it beside the others, in a copy of the game, to make sure that
// another one can be added without touching them. It is in no build that reaches anybody.
export const about = {
  id: 'third',
  title: ['Third', '第三', 'Thứ ba'],
  letters: { h: 90 },
  latest: 90,
  released: true,
  slot: '.third',
  postmark: { year: '2028', hour: '' },
  stamps: [['moon', 'The Moon', '月亮', 'Mặt trăng']],
} as const;
