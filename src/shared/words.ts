// What the game says whatever the edition, in three languages, and how anything is said at all. What only one edition says is in its own folder, and comes in as its `Voice`.
// The English is the key, so the code reads as it always did, and whatever has no translation is still said.
// What people write themselves is theirs, and so are the names of towns: neither is ever translated.
export const LANGS: Record<Lang, string> = { en: 'en', zh: 'zh-Hans', vi: 'vi' };
import type { Town } from './town.ts';
import { editionOf, playing } from './edition.ts';
import type { Three } from './about.ts';

export type Lang = 'en' | 'zh' | 'vi';
// What fills the {blanks} of a line: words, numbers, or a line of its own.
export type Vars = Record<string, string | number | Said>;
export interface Said {
  key: string;
  vars?: Vars;
}

// What an edition says in its own way. `lines` go before the words below, by the same keys.
export interface Voice {
  lines: Record<string, [en: string, zh: string, vi: string]>;
  ribbon?: Record<Lang, string>; // under the logo, if it has a name of its own
  tally: Record<Lang, Tally>;
  ways: Record<Lang, (name: string) => string[]>;
  ideas: Record<Lang, (name: string, souls: number) => [any: string[], only: Record<string, string>]>;
  holds: Record<string, string[]>; // which wonders it takes to say each of `only`; `crowd` takes more than one soul
  cheers: Record<Lang, string[]>;
  quips: Record<Lang, Record<string, string[]>>;
  opening: Record<Lang, string>;
}
let voice: Voice | null = null; // of the town on the stand: until there is one, that of the edition the page is for
const own = () => voice ?? playing()?.voice;
const TONGUES: Lang[] = ['en', 'zh', 'vi'];
// Gives whether the words on the page have to be said again.
export function voiced(next: Voice) {
  const other = next !== own();
  voice = next;
  return other;
}
export const ribbon = () => own()?.ribbon?.[lang] ?? null;
// The edition first, and then what they all say. late.ts speaks before there is one.
const sayingOf = (key: string, l: Lang) => own()?.lines[key]?.[TONGUES.indexOf(l)] ?? WORDS[l][key];
export const inTongue = (said: Three) => said[TONGUES.indexOf(lang)]; // what an about.ts says

const ZH: Record<string, string> = {
  // the editions
  'This one comes from a newer edition. It needs a connection the first time.':
    '这是更新的版本里建的，第一次打开需要联网。',
  // the page
  'A Town by Christmas': '圣诞小镇',
  'Somebody finished this town by Christmas. Shake it away, and you have twenty-four days to build your own.':
    '这座小镇已经有人建好了。摇一摇雪花球，从头开始，用圣诞节前的二十四天建一座你自己的小镇。',
  'Shake it.': '摇一摇。',
  'Grab it and drag hard, back and forth, three times.': '抓住它，用力来回拖动三次。',
  'Shake your phone, or drag hard back and forth, three times.': '摇摇手机，或者用力来回拖动三次。',
  'Tap the button, or drag hard back and forth, three times.': '点一下按钮，或者用力来回拖动三次。',
  'or start without shaking': '或者点这里直接开始',
  'Watch it go up': '看看它是怎么建成的',
  'Watch it go up again': '再看一遍它是怎么建成的',
  'Build another town': '再建一座小镇',
  'Skip to the finished town': '跳过，直接看成品',
  'House': '房子',
  'Pine': '松树',
  'Ice': '冰',
  'Light': '灯',
  'Track': '铁轨',
  'Undo': '撤销',
  'Take back the last thing': '撤销上一步',
  'What to build': '建什么',
  'Material': '材料',
  'Language': '语言',
  'On the table': '桌上的东西',
  'Write the postcard': '写明信片',
  'Read the postcard': '读明信片',
  'Open the stamp binder': '打开集邮册',
  'Rename the town': '给小镇换个名字',
  'Shake the globe': '摇雪花球',
  'Sound: {v}': '声音：{v}',
  'high': '大',
  'low': '小',
  'off': '关',
  'Turn on the sound': '打开声音',
  'No sound? Tap here': '没有声音？点这里',
  'A snow globe. Use the arrow keys to choose a plot, 1 to 5 to choose what to build, Space to build it and Backspace to take it back.':
    '一个雪花球。用方向键选地块，按 1 到 5 选材料，空格键建造，退格键撤销。',
  'This snow globe needs WebGL2, which this browser does not offer. Try a recent Chrome, Edge, Firefox or Safari.':
    '这个雪花球需要 WebGL2，而当前浏览器不支持。请试试新版的 Chrome、Edge、Firefox 或 Safari。',
  // a link that cannot be read
  'A town was sent to you, but it did not come through. The link is damaged, or part of it is missing.':
    '有人送了你一座小镇，但没能寄到。链接坏了，或者少了一截。',
  'Build your own town': '建一座自己的小镇',
  'That town did not come through.': '那座小镇没能寄到。',
  // the village's own files, fetched only for whoever is to see one
  'One moment, it is on its way.': '请稍等，马上就到。',
  'This one did not get here. It needs a connection the first time: check yours, and try again.':
    '没能送到。第一次打开需要联网，请检查一下网络，再试一次。',
  'Try again': '再试一次',
  // your own town, kept from one visit to the next
  'New town': '新小镇',
  'Start a new town? This one will be gone.': '要重新建一座吗？现在这座小镇就没有了。',
  'Start a new town': '建一座新的',
  'Keep this one': '留着这座',
  'Back to your town': '回到自己的小镇',
  'Welcome back! {town} is just as you left it.': '欢迎回来！{town} 还是你离开时的样子。',
  // the days
  '{town}, population {n}': '{town}，人口 {n}',
  'Nobody lives in {town} yet': '{town} 还没有人住',
  'Pinch or scroll to lean in. You can hear them.': '放大凑近看看，还能听见镇上的声音呢。',
  'Tap your material again to empty your hand, then touch things.': '再点一下选中的材料就能取消，然后到处点点看。',
  'The binder on the table has a riddle for every stamp.': '没灵感就翻翻桌上的集邮册，每张邮票都有一条谜语提示。',
  'Name of the town': '小镇的名字',
  'Another name': '换一个名字',
  'Done': '完成',
  'Nothing in your hand. Touch anything.': '已取消选择材料，现在随便点点看吧。',
  'It does not want one of those. Try another spot, or another material.': '这里建不了这个，换个地方或换种材料试试。',
  'New in your binder: {n} of {of}': '集邮册新添一张：{n} / {of}',
  'You have built this before': '这个你以前建过',
  // how many builds are left
  'Last build': '最后一次',
  '{n} left': '还剩 {n} 次',
  'Last build, make it count.': '最后一次，好好建！',
  // the lessons
  'Drag with one finger to turn the globe.': '单指滑动，转动雪花球。',
  'Drag to turn the globe.': '拖动鼠标，转动雪花球。',
  'Spread two fingers to lean in.': '双指张开，放大画面。',
  'Scroll up to lean in.': '向上滚动滚轮，放大画面。',
  'Slide two fingers together to look around.': '双指一起滑动，移动视角。',
  'Hold the middle button, or Shift, and drag to look around.': '按住鼠标中键或 Shift 键拖动，移动视角。',
  'Pinch to step back again.': '双指捏合，缩小画面。',
  'Scroll down to step back again.': '向下滚动滚轮，缩小画面。',
  'Pick something to build. Anything!': '选一样来建，什么都行！',
  'The rest is yours to find out. Have fun!': '剩下的就等你去发现啦，玩得开心！',
  'Tap anybody, or anything, and it answers!': '随便点点镇上的人和东西试试！',
  'Skip': '跳过',
  '{i} of {n}': '{i} / {n}',
  'Tap your postcard to write it!': '点一下明信片来写！',
  'Who is it for? Write it here!': '写给谁？写在这里！',
  'Tap the message to change it!': '点一下这段话就能改！',
  'Roll the dice, or write your own!': '点骰子换一段，或者自己写！',
  'And sign it with your name!': '签上你的名字！',
  'Stamp it here and share it!': '点这里贴邮票，然后分享！',
  'Tap the corner to turn it back!': '点这个角，翻回去！',
  // the card and the binder
  '{town}, with love from {from}': '{town}，{from} 送你的礼物',
  'Your postcard is on the table. Tap it to write it and share it.': '明信片就在桌上。点一下，写好就能分享。',
  'Your postcard is stamped and ready to go.': '明信片贴好邮票，可以寄出了。',
  'The postcard and the stamps are yours to keep.': '明信片和邮票都送给你，留作纪念。',
  'Share it': '分享',
  'Somebody': '有人',
  '{from} built this town for {to}.': '{from} 为 {to} 建了这座小镇。',
  '{from} built this town, and sent it to you.': '{from} 建了这座小镇，寄给了你。',
  'Posted! Tap the stamp to share it again.': '寄出啦！点邮票可以再分享一次。',
  'Stamped! Tap the stamp again to share it.': '贴好了！再点一下邮票就能分享。',
  'Posted! The link is copied.': '寄出啦！链接已复制。',
  'Posted! Copy the link from the address bar.': '寄出啦！请从地址栏复制链接。',
  'Link copied. Share it to {to}.': '链接已复制，快分享给{to}吧。',
  'your loved ones': '你爱的人',
  'Copy the link from the address bar.': '请从地址栏复制链接。',
  'A town for you': '送你一座小镇',
  'Somebody built you a town: {town}': '有人为你建了一座小镇：{town}',
  '{from} built you a town: {town}': '{from} 为你建了一座小镇：{town}',
  'Your postcard': '你的明信片',
  'Another picture': '换一张图',
  'Turn the card over to the message': '翻到写字的一面',
  'Turn the card over to the picture': '翻到图画的一面',
  'To': '收件人',
  'Who is it for?': '写给谁？',
  'Address': '地址',
  'Send it somewhere else': '换一个地址',
  'Message': '留言',
  'Write something else for me': '帮我换一段话',
  'From': '寄件人',
  'Your name': '你的名字',
  'PLACE STAMP HERE': '在此贴邮票',
  'Stamp it and post it: makes a link to send': '贴上邮票寄出：会生成一个可以发送的链接',
  'Share the link again': '再次分享链接',
  'Put the card down': '放下明信片',
  'Put the binder down': '放下集邮册',
  'The back of the card': '明信片背面',
  'To {to}, {way}. {msg} {from}': '致 {to}，{way}。{msg} {from}',
  'you': '你',
  'You': '你',
  'Greetings from {town}': '来自 {town} 的问候',
  'New stamps: {n}': '新邮票：{n} 张',
  'Your binder has {n} of {of}': '集邮册已有 {n} / {of}',
  'Collected before the binder kept dates': '很早就收集到了，当时还没记日期',
  'Collected {when}': '收集于 {when}',
  'Sent by {from}, from {town}': '{from} 从 {town} 寄来',
  'Came by post from {town}': '从 {town} 寄来',
  'Built in {town}': '建于 {town}',
  'Stamp binder': '集邮册',
  'Stamps': '集邮册',
  'Stamps of {town}': '{town} 的邮票',
  'Stamps from {town}': '来自 {town} 的邮票',
  'Turn to the next page': '下一页',
  'Turn back a page': '上一页',
  'Pages {a} and {b} of {n}': '第 {a}、{b} 页，共 {n} 页',
  'Page {a} of {n}': '第 {a} 页，共 {n} 页',
};
// Said the way somebody would say it there and then, rather than as the English has it. The cards avoid "I" and "you", because in Vietnamese those depend on who is writing to whom.
const VI: Record<string, string> = {
  // the editions
  'This one comes from a newer edition. It needs a connection the first time.':
    'Món quà này đến từ phiên bản mới hơn. Lần đầu mở cần có mạng.',
  // how many builds are left
  'Last build': 'Lượt cuối',
  '{n} left': 'Còn {n} lượt',
  'Last build, make it count.': 'Lượt cuối rồi, chơi lớn đi!',
  // a link that cannot be read
  'A town was sent to you, but it did not come through. The link is damaged, or part of it is missing.':
    'Có người gửi tặng bạn một thị trấn, nhưng nó không tới nơi. Liên kết bị hỏng hoặc bị thiếu mất một phần.',
  'Build your own town': 'Xây thị trấn của riêng bạn',
  'That town did not come through.': 'Thị trấn đó không tới nơi.',
  'One moment, it is on its way.': 'Sắp tới rồi, đợi chút nhé.',
  'This one did not get here. It needs a connection the first time: check yours, and try again.':
    'Món quà này chưa tới được. Lần đầu mở cần có mạng, bạn kiểm tra kết nối rồi thử lại nhé.',
  'Try again': 'Thử lại',
  // your own town, kept from one visit to the next
  'New town': 'Thị trấn mới',
  'Start a new town? This one will be gone.': 'Xây thị trấn mới nhé? Thị trấn này sẽ mất luôn đó.',
  'Start a new town': 'Xây thị trấn mới',
  'Keep this one': 'Giữ thị trấn này',
  'Back to your town': 'Về thị trấn của bạn',
  'Welcome back! {town} is just as you left it.': 'Mừng bạn trở lại! {town} vẫn y như lúc bạn rời đi.',
  'A Town by Christmas': 'Thị trấn Giáng sinh',
  'Somebody finished this town by Christmas. Shake it away, and you have twenty-four days to build your own.':
    'Thị trấn này đã có người xây xong. Hãy lắc quả cầu để bắt đầu lại từ đầu, rồi tự xây thị trấn của bạn trong 24 ngày trước Giáng sinh.',
  'Shake it.': 'Lắc quả cầu!',
  'Grab it and drag hard, back and forth, three times.': 'Nhấn giữ quả cầu rồi kéo qua kéo lại thật mạnh ba lần.',
  'Shake your phone, or drag hard back and forth, three times.':
    'Lắc điện thoại, hoặc vuốt qua vuốt lại thật mạnh ba lần.',
  'Tap the button, or drag hard back and forth, three times.':
    'Bấm nút bên dưới, hoặc vuốt qua vuốt lại thật mạnh ba lần.',
  'or start without shaking': 'hoặc bấm vào đây để chơi luôn',
  'Watch it go up': 'Xem lại quá trình xây',
  'Watch it go up again': 'Xem lại quá trình xây',
  'Build another town': 'Xây thị trấn mới',
  'Skip to the finished town': 'Bỏ qua, xem kết quả',
  'House': 'Nhà',
  'Pine': 'Cây thông',
  'Ice': 'Băng',
  'Light': 'Đèn',
  'Track': 'Đường ray',
  'Undo': 'Hoàn tác',
  'Take back the last thing': 'Hoàn tác lượt xây vừa rồi',
  'What to build': 'Chọn thứ muốn xây',
  'Material': 'Vật liệu',
  'Language': 'Ngôn ngữ',
  'On the table': 'Đồ vật trên bàn',
  'Write the postcard': 'Viết bưu thiếp',
  'Read the postcard': 'Đọc bưu thiếp',
  'Open the stamp binder': 'Mở sổ tem',
  'Rename the town': 'Đổi tên thị trấn',
  'Shake the globe': 'Lắc quả cầu tuyết',
  'Sound: {v}': 'Âm lượng: {v}',
  'high': 'lớn',
  'low': 'nhỏ',
  'off': 'tắt',
  'Turn on the sound': 'Bật tiếng',
  'No sound? Tap here': 'Không nghe thấy gì? Bấm vào đây',
  'A snow globe. Use the arrow keys to choose a plot, 1 to 5 to choose what to build, Space to build it and Backspace to take it back.':
    'Quả cầu tuyết. Dùng phím mũi tên để chọn ô đất, phím 1 đến 5 để chọn vật liệu, phím cách để xây và Backspace để hoàn tác.',
  'This snow globe needs WebGL2, which this browser does not offer. Try a recent Chrome, Edge, Firefox or Safari.':
    'Trình duyệt này không hỗ trợ WebGL2 nên không chạy được trò chơi. Hãy thử bản mới của Chrome, Edge, Firefox hoặc Safari.',
  '{town}, population {n}': '{town}, {n} cư dân',
  'Nobody lives in {town} yet': '{town} vẫn chưa có người ở',
  'Pinch or scroll to lean in. You can hear them.':
    'Phóng to để nhìn gần hơn. Bạn còn nghe được cả tiếng mọi người trong thị trấn nữa.',
  'Tap your material again to empty your hand, then touch things.':
    'Bấm lại vào vật liệu đang chọn để bỏ chọn, rồi thử bấm vào mọi thứ xem sao.',
  'The binder on the table has a riddle for every stamp.':
    'Bí ý tưởng thì mở sổ tem trên bàn, mỗi con tem có một câu đố gợi ý.',
  'Name of the town': 'Tên thị trấn',
  'Another name': 'Gợi ý tên khác',
  'Done': 'Xong',
  'Nothing in your hand. Touch anything.': 'Đã bỏ chọn vật liệu. Giờ thử bấm vào bất cứ thứ gì xem.',
  'It does not want one of those. Try another spot, or another material.':
    'Không xây thứ này ở đây được. Thử chỗ khác hoặc đổi vật liệu nhé.',
  'New in your binder: {n} of {of}': 'Tem mới! Sổ tem đã có {n}/{of}',
  'You have built this before': 'Bạn từng xây công trình này rồi',
  'Drag with one finger to turn the globe.': 'Vuốt bằng một ngón tay để xoay quả cầu.',
  'Drag to turn the globe.': 'Kéo chuột để xoay quả cầu.',
  'Spread two fingers to lean in.': 'Tách hai ngón tay ra để phóng to.',
  'Scroll up to lean in.': 'Lăn chuột lên để phóng to.',
  'Slide two fingers together to look around.': 'Vuốt bằng hai ngón tay để di chuyển góc nhìn.',
  'Hold the middle button, or Shift, and drag to look around.':
    'Giữ nút giữa chuột hoặc phím Shift rồi kéo để di chuyển góc nhìn.',
  'Pinch to step back again.': 'Chụm hai ngón tay lại để thu nhỏ.',
  'Scroll down to step back again.': 'Lăn chuột xuống để thu nhỏ.',
  'Pick something to build. Anything!': 'Chọn một thứ để xây, thứ nào cũng được!',
  'The rest is yours to find out. Have fun!': 'Còn lại bạn tự khám phá nhé. Chơi vui!',
  'Tap anybody, or anything, and it answers!': 'Thử bấm vào người hay đồ vật bất kỳ xem!',
  'Skip': 'Bỏ qua',
  '{i} of {n}': '{i}/{n}',
  'Tap your postcard to write it!': 'Bấm vào tấm bưu thiếp để viết!',
  'Who is it for? Write it here!': 'Gửi cho ai? Ghi tên ở đây!',
  'Tap the message to change it!': 'Bấm vào lời nhắn để sửa!',
  'Roll the dice, or write your own!': 'Bấm xúc xắc để đổi, hoặc tự viết!',
  'And sign it with your name!': 'Ký tên bạn ở đây!',
  'Stamp it here and share it!': 'Bấm vào đây để dán tem và chia sẻ!',
  'Tap the corner to turn it back!': 'Bấm vào góc này để lật lại!',
  '{town}, with love from {from}': '{town}, món quà từ {from}',
  'Your postcard is on the table. Tap it to write it and share it.':
    'Bưu thiếp của bạn ở trên bàn. Bấm vào để viết rồi gửi đi nhé.',
  'Your postcard is stamped and ready to go.': 'Bưu thiếp đã dán tem, sẵn sàng gửi đi.',
  'The postcard and the stamps are yours to keep.': 'Bưu thiếp và bộ tem này là quà dành cho bạn.',
  'Share it': 'Chia sẻ',
  'Somebody': 'Có người',
  '{from} built this town for {to}.': '{from} đã xây thị trấn này để tặng {to}.',
  '{from} built this town, and sent it to you.': '{from} đã xây thị trấn này để tặng bạn.',
  'Posted! Tap the stamp to share it again.': 'Đã gửi! Bấm con tem để chia sẻ lại.',
  'Stamped! Tap the stamp again to share it.': 'Đã dán tem! Bấm lần nữa để chia sẻ.',
  'Posted! The link is copied.': 'Xong! Đã sao chép liên kết.',
  'Posted! Copy the link from the address bar.': 'Xong! Hãy sao chép liên kết trên thanh địa chỉ.',
  'Link copied. Share it to {to}.': 'Đã sao chép liên kết. Gửi cho {to} nhé!',
  'your loved ones': 'người thân yêu',
  'Copy the link from the address bar.': 'Hãy sao chép liên kết trên thanh địa chỉ.',
  'A town for you': 'Tặng bạn một thị trấn',
  'Somebody built you a town: {town}': 'Có người đã xây tặng bạn thị trấn {town}',
  '{from} built you a town: {town}': '{from} đã xây tặng bạn thị trấn {town}',
  'Your postcard': 'Bưu thiếp của bạn',
  'Another picture': 'Đổi ảnh khác',
  'Turn the card over to the message': 'Lật sang mặt lời nhắn',
  'Turn the card over to the picture': 'Lật sang mặt ảnh',
  'To': 'Người nhận',
  'Who is it for?': 'Tên người nhận',
  'Address': 'Địa chỉ',
  'Send it somewhere else': 'Gợi ý địa chỉ khác',
  'Message': 'Lời nhắn',
  'Write something else for me': 'Gợi ý lời nhắn khác',
  'From': 'Người gửi',
  'Your name': 'Tên của bạn',
  'PLACE STAMP HERE': 'DÁN TEM TẠI ĐÂY',
  'Stamp it and post it: makes a link to send': 'Dán tem và gửi: tạo liên kết để chia sẻ',
  'Share the link again': 'Chia sẻ lại liên kết',
  'Put the card down': 'Đặt bưu thiếp xuống bàn',
  'Put the binder down': 'Đặt sổ tem xuống bàn',
  'The back of the card': 'Mặt sau của bưu thiếp',
  'To {to}, {way}. {msg} {from}': 'Gửi {to}, {way}. {msg} {from}',
  'you': 'bạn',
  'You': 'Bạn',
  'Greetings from {town}': 'Thương gửi từ {town}',
  'New stamps: {n}': 'Có thêm {n} tem mới',
  'Your binder has {n} of {of}': 'Sổ tem đã có {n}/{of}',
  'Collected before the binder kept dates': 'Tem có từ trước, hồi đó sổ chưa ghi ngày',
  'Collected {when}': 'Có tem này từ {when}',
  'Sent by {from}, from {town}': '{from} gửi tặng, từ thị trấn {town}',
  'Came by post from {town}': 'Quà gửi từ thị trấn {town}',
  'Built in {town}': 'Xây ở thị trấn {town}',
  'Stamp binder': 'Sổ tem',
  'Stamps': 'Sổ Tem',
  'Stamps of {town}': 'Bộ tem {town}',
  'Stamps from {town}': 'Bộ tem từ {town}',
  'Turn to the next page': 'Trang sau',
  'Turn back a page': 'Trang trước',
  'Pages {a} and {b} of {n}': 'Trang {a} và {b}, tổng cộng {n} trang',
  'Page {a} of {n}': 'Trang {a}, tổng cộng {n} trang',
};
export const WORDS: Record<Lang, Record<string, string>> = { en: {}, zh: ZH, vi: VI };

const page = typeof document !== 'undefined';
export const CODES: Record<Lang, string> = { en: 'en', zh: 'zh', vi: 'vn' }; // as links have it: ?lang=vn
export const asked = (search: string) => {
  const l = new URLSearchParams(search).get('lang')?.slice(0, 2).toLowerCase();
  return (Object.keys(LANGS) as Lang[]).find((k) => k === l || CODES[k] === l);
};
const first = (): Lang => {
  // what the link asks for, or what was chosen last time, or else what the browser is in
  if (!page) return 'en';
  const l = asked(location.search);
  if (l) return l;
  try {
    const was = JSON.parse(localStorage.getItem('atbc.lang')!);
    if (LANGS[was as Lang]) return was;
  } catch {
    /* private window */
  }
  return (
    (navigator.languages ?? [navigator.language])
      .map((l) => l.slice(0, 2).toLowerCase() as Lang)
      .find((l) => LANGS[l]) ?? 'en'
  );
};
export let lang = first();
export const missed = new Set<string>(); // for the tests: said in English for want of a translation
export function t(key: string, vars?: Vars | null): string {
  // `vars` may hold phrases of their own, as say() makes them
  const said = sayingOf(key, lang);
  if (lang !== 'en' && key && said === undefined) missed.add(key);
  return (said ?? key).replace(/\{(\w+)\}/g, (_, k) => {
    const v = vars?.[k];
    return (v as Said)?.key ? t((v as Said).key, (v as Said).vars) : ((v ?? '') as string);
  });
}
export const say = (key: string, vars?: Vars): Said => ({ key, vars });

// Put words somewhere and remember where, so that they can be said again in another language.
// `where`: 'text', 'serif' (text that may hold somebody's name) or the name of an attribute.
type Line = [key: string, vars?: Vars | null];
const said = new Map<Node, Record<string, Line>>();
export function put(e: Node, key: string, vars?: Vars | null, where = 'text') {
  if (!said.has(e)) said.set(e, {});
  said.get(e)![where] = [key, vars];
  write(e, where, key, vars);
}
function write(e: Node, where: string, key: string, vars?: Vars | null) {
  const s = t(key, vars);
  if (where !== 'text' && where !== 'serif') {
    (e as Element).setAttribute(where, s);
    return;
  }
  if (e.nodeType === 3) e.nodeValue = e.nodeValue!.replace(/\S(.*\S)?/s, () => s);
  else e.textContent = s;
  if (where === 'serif') {
    const odd = VIET.test(s) && lang !== 'vi';
    (e as HTMLElement).style.fontFamily = odd ? PRINT.vi : '';
    if (odd) fetchFont('vi');
  }
}
export function gather(root: ParentNode) {
  // what is on the page to begin with
  const walk = document.createTreeWalker(root, 4);
  for (let n; (n = walk.nextNode());) {
    const key = n.nodeValue!.trim();
    if (key in ZH) said.set(n, { text: [key] });
  }
  for (const a of ['aria-label', 'placeholder', 'data-say'])
    for (const e of root.querySelectorAll(`[${a}]`))
      if (e.getAttribute(a)! in ZH) said.set(e, { ...said.get(e), [a]: [e.getAttribute(a)!] });
}
export function speak(l: Lang) {
  lang = l;
  document.documentElement.lang = LANGS[l];
  document.title = t('A Town by Christmas');
  for (const [e, all] of said) for (const where in all) write(e, where, ...all[where]);
}

// ---------- letters to write them with ----------
// The printed letters have no ắ or ợ, and half a word in each looks broken, so Vietnamese is printed in a face of its own.
const VIET = /[\u0100-\u1fff]/;
export const KAI = 'LXGW WenKai TC',
  PRINT = {
    en: `"Averia Serif Libre", "Noto Serif SC", "${KAI}", "Kaiti SC", "KaiTi", Georgia, serif`,
    vi: '"Lora", Georgia, "Noto Serif", serif',
  };
export const typeface = (text: string) => (VIET.test(text) ? PRINT.vi : PRINT.en);
export const SIGN: Partial<Record<Lang, string>> = {
  zh: '"ZCOOL KuaiLe", "LXGW WenKai TC", sans-serif',
  vi: '"Baloo 2", "Arial Rounded MT Bold", sans-serif',
}; // for the title, and the front of the binder
export const signed = (text: string) => (/[\u2e80-\u9fff\uf900-\ufaff]/.test(text) ? SIGN.zh : SIGN.vi); // for a name somebody wrote
export const LOGO: Record<Lang, ([text: string, y: number, size: number] | null)[]> = {
  en: [
    ['A Town', 34, 92],
    ['by', 160, 50],
    ['Christmas', 244, 88],
  ],
  zh: [['圣诞', 36, 132], null, ['小镇', 206, 132]],
  vi: [['Thị Trấn', 62, 92], null, ['Giáng Sinh', 226, 80]],
};
const sheets: Record<string, Promise<unknown>> = {},
  css = (q: string) =>
    (sheets[q] ??= new Promise((done, fail) =>
      document.head.append(
        Object.assign(document.createElement('link'), {
          rel: 'stylesheet',
          href: `https://fonts.googleapis.com/css2?${q}&display=swap`,
          onload: done,
          onerror: fail,
        }),
      ),
    ));
export const kai = () => css(`family=${KAI.replace(/ /g, '+')}`);
// Everything a language needs before it can be drawn in a picture; on the page the browser sees to that itself.
export function fetchFont(l = lang): Promise<unknown> {
  if (l === 'en' || !page) return Promise.resolve();
  const signs = [...LOGO[l].filter(Boolean).map((x) => x![0]), WORDS[l].Stamps, own()?.ribbon?.[l] ?? ''].join(''),
    only = [...new Set(signs)].join('');
  const drawn =
    ['Greetings from', 'where every day of Advent built something', 'NOËL 24', 'You', '24 DEC']
      .map((k) => sayingOf(k, l))
      .join('') +
    JSON.stringify(
      (own() ? [1, 2] : []).map((n) =>
        (Object.values(tally(l)) as ((...n: number[]) => string)[]).map((f) => f(n, n, n, n, n)),
      ),
    );
  return Promise.all(
    l === 'zh'
      ? [
          kai().then(() => document.fonts.load(`20px "${KAI}"`, drawn)),
          css('family=Noto+Serif+SC:wght@400;700').then(() =>
            Promise.all([400, 700].map((w) => document.fonts.load(`${w} 20px "Noto Serif SC"`, drawn))),
          ),
          css(`family=ZCOOL+KuaiLe&text=${encodeURIComponent(only)}`).then(() =>
            document.fonts.load('20px "ZCOOL KuaiLe"', only),
          ),
        ]
      : [
          css('family=Lora:wght@400;700').then(() =>
            Promise.all([400, 700].map((w) => document.fonts.load(`${w} 20px Lora`, drawn))),
          ),
          document.fonts.load('20px Mynerve', drawn),
          css(`family=Baloo+2:wght@800&text=${encodeURIComponent(only)}`).then(() =>
            document.fonts.load('800 20px "Baloo 2"', only),
          ),
        ].map((p) => p.catch(() => {})),
  ).catch(() => {});
}

// And what a name needs that somebody wrote, or null if the letters are all at hand. Whole faces, which come in slices: asking for the letters alone would tell the name to whoever serves them.
export function fetchName(name: string) {
  const text = name + name.toUpperCase(),
    load = (q: string, font: string) => css(q).then(() => document.fonts.load(font, text));
  if (!/[^A-Za-z '’.!-]/.test(name)) return null;
  return Promise.all(
    [
      ...(/[\u2e80-\uffef]/.test(name)
        ? [
            load('family=ZCOOL+KuaiLe', '20px "ZCOOL KuaiLe"'),
            kai().then(() => document.fonts.load(`700 20px "${KAI}"`, text)),
          ]
        : []),
      load('family=Baloo+2:wght@800', '800 20px "Baloo 2"'),
      ...(VIET.test(name) ? [load('family=Lora:wght@400;700', '700 20px Lora')] : []),
    ].map((p) => p.catch(() => {})),
  );
}

// ---------- the small print on the card ----------
export interface Tally {
  front: (wonders: number, souls: number) => string;
  made: (h: number, p: number, i: number, l: number, r: number) => string;
  found: (n: number, of: number) => string;
}
export const tally = (l = lang): Tally => own()!.tally[l];

// ---------- something to write, for those who never know what to write ----------
// The dice throw what is in the language of the moment. What they threw is then yours, and stays as it is.
export const opening = (l = lang) => own()!.opening[l];
export const usualMsg = () => own()!.opening.en;
export const usualWay = () => own()!.ways.en('')[0];
export const ways = (town: Town, l = lang) => editionOf(town).voice.ways[l](town.name);
export function ideas(town: Town, l = lang) {
  const { ideas, holds } = editionOf(town).voice,
    [any, only] = ideas[l](town.name, town.population),
    said = (k: string) => (k === 'crowd' ? town.population > 1 : holds[k]?.some((id) => town.look.wonders.has(id)));
  return [
    ...any,
    ...Object.keys(only)
      .filter(said)
      .map((k) => only[k]),
  ];
}
export const cheers = () => own()!.cheers[lang];
const LIKE: Record<string, string> = { lift: 'ski', cable: 'ski' },
  ALONE = new Set(['dog', 'train', 'sleigh', 'shake', 'home', 'market', 'bath', 'school', 'fire']),
  lately: string[] = [];
export function quip(does: string, l = lang) {
  // nothing anybody has said just now
  const k = LIKE[does] ?? does,
    all = own()!.quips[l],
    theirs = all[k];
  if (!theirs) return '';
  const from = !ALONE.has(k) && Math.random() < 0.25 ? all.any : theirs,
    fresh = from.filter((x) => !lately.includes(x)),
    s = (fresh.length ? fresh : from)[Math.floor(Math.random() * (fresh.length || from.length))];
  lately.push(s);
  if (lately.length > 12) lately.shift();
  return s;
}
export const canned = (town: Town, text: string) =>
  (Object.keys(LANGS) as Lang[]).some((l) => ideas(town, l).includes(text)); // thrown by the dice, in whatever language
