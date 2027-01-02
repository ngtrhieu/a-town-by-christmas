// Everything the game says, in three languages. The English is the key, so the code reads as it always did, and whatever has no translation is still said.
// What people write themselves is theirs, and so are the names of towns: neither is ever translated.
export const LANGS: Record<Lang, string> = { en: 'en', zh: 'zh-Hans', vi: 'vi' };
import type { Town } from './town.ts';
import { village as guest } from './guest.ts';

export type Lang = 'en' | 'zh' | 'vi';
// What fills the {blanks} of a line: words, numbers, or a line of its own.
export type Vars = Record<string, string | number | Said>;
export interface Said {
  key: string;
  vars?: Vars;
}

// What another edition says in place of Christmas's own words, by the same keys.
export interface Voice {
  lines: Record<string, [en: string, zh: string, vi: string]>;
  ribbon: Record<Lang, string>; // under the logo
  tally: Record<Lang, Tally>;
  ways: Record<Lang, (name: string) => string[]>;
  ideas: Record<Lang, (name: string, souls: number) => [any: string[], only: Record<string, string>]>;
  holds: Record<string, string[]>; // which wonders it takes to say each of `only`
  cheers: Record<Lang, string[]>;
  quips: Record<Lang, Record<string, string[]>>;
  opening: Record<Lang, string>;
}
let voice: Voice | null = null; // of the edition on the stand: nothing for Christmas
const TONGUES: Lang[] = ['en', 'zh', 'vi'];
// Gives whether the words on the page have to be said again.
export function voiced(village: boolean) {
  const next = village ? guest().words.VILLAGE_VOICE : null,
    other = next !== voice;
  voice = next;
  return other;
}
export const ribbon = () => voice?.ribbon[lang] ?? null;
const sayingOf = (key: string, l: Lang) => voice?.lines[key]?.[TONGUES.indexOf(l)] ?? WORDS[l][key];

const ZH: Record<string, string> = {
  // the editions
  'Christmas': '圣诞',
  'Tết': '新年',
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
  'The village is on its way.': '小村正在路上，马上就到。',
  'The village did not get here. Check your connection, and try again.': '小村没能送到。请检查一下网络，再试一次。',
  'Try again': '再试一次',
  // your own town, kept from one visit to the next
  'New town': '新小镇',
  'Start a new town? This one will be gone.': '要重新建一座吗？现在这座小镇就没有了。',
  'Start a new town': '建一座新的',
  'Keep this one': '留着这座',
  'Back to your town': '回到自己的小镇',
  'Welcome back! {town} is just as you left it.': '欢迎回来！{town} 还是你离开时的样子。',
  // the days
  'Christmas Eve': '平安夜',
  'December {n}': '12月{n}日',
  'December {n}, evening': '12月{n}日，傍晚',
  '{town}, population {n}': '{town}，人口 {n}',
  'Nobody lives in {town} yet': '{town} 还没有人住',
  'Tap the snow to build.': '点一下雪地就能建造。',
  'Five things to build with, and nobody has tried all of it. Go on.': '只有五种材料，却能搭出数不清的东西。快试试吧！',
  'The mountain and the river turn everything into something else.': '试试在山上和河上建造，结果会大不一样。',
  'The mountain turns everything into something else.': '试试在山上建造，结果会大不一样。',
  'The river turns everything into something else.': '试试在河上建造，结果会大不一样。',
  'Level ground from side to side. Plenty of room for a railway.': '到处都是平地，正好修一条铁路。',
  'A loop of track brings a train. So does track from edge to mountain.':
    '铁轨围成一圈，就会有火车。从边缘铺到山脚也行。',
  'A loop of track brings a train. So does track from edge to edge.':
    '铁轨围成一圈，就会有火车。从一边铺到另一边也行。',
  'Pinch or scroll to lean in. You can hear them.': '放大凑近看看，还能听见镇上的声音呢。',
  'Tap your material again to empty your hand, then touch things.': '再点一下选中的材料就能取消，然后到处点点看。',
  'The binder on the table has a riddle for every stamp.': '没灵感就翻翻桌上的集邮册，每张邮票都有一条谜语提示。',
  'Want your own name for the town? Tap the plate on the stand.': '想给小镇取个自己的名字？点一下底座上的铭牌。',
  'Name of the town': '小镇的名字',
  'Another name': '换一个名字',
  'Done': '完成',
  'Put two lamps side by side, and the second becomes something to go with the first. Most wonders do the same.':
    '两盏灯挨着放，后放的那盏会变成跟它配套的东西。大多数奇观也是这样。',
  'Neighbours matter too. The busier the town, the more they get up to.': '谁和谁做邻居也很重要。小镇越大就越热闹。',
  'One week left.': '离圣诞节只剩一周了。',
  'Two days left.': '离圣诞节只剩两天了。',
  'Christmas Eve. Two more. Make them good ones.': '平安夜到了！还能再建两次，好好选吧。',
  'Nothing in your hand. Touch anything.': '已取消选择材料，现在随便点点看吧。',
  'It does not want one of those. Try another spot, or another material.': '这里建不了这个，换个地方或换种材料试试。',
  'The railway bridge needs the river to itself.': '这里已经有铁路桥了，不能再建别的。',
  'No digging. Track goes up to the mountain, not under it.': '铁轨不能铺在山上，铺到山脚就行。',
  'A railway bridge needs an empty stretch of river.': '铁路桥只能建在空着的河段上。',
  'Not across the ice. Lay the track first, then the ice.': '冰上不能铺铁轨。先铺铁轨，再加冰。',
  'New in your binder: {n} of {of}': '集邮册新添一张：{n} / {of}',
  'You have built this before': '这个你以前建过',
  // how many builds are left
  '{n} builds left': '还能建 {n} 次',
  'Last build': '最后一次',
  '{n} left': '还剩 {n} 次',
  'Last build, make it count.': '最后一次，好好建！',
  'Merry Christmas!': '圣诞快乐！',
  'Every day you get two builds, morning and evening. Christmas Eve is the last.':
    '每天能建两次，早上一次，晚上一次。平安夜是最后一天。',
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
  'Now tap the snow. Anywhere you like!': '点一下雪地，哪里都行！',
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
  'Merry Christmas from {town}': '{town} 祝你圣诞快乐',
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
  'Greetings from': '圣诞问候，来自',
  'where every day of Advent built something': '每过一天，就多一点惊喜的地方',
  'NOËL 24': '圣诞 24',
  '24 DEC': '12.24',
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
  // the wonders
  'The Clock Tower': '钟楼',
  'Keep adding storeys until somebody asks the time.': '一层一层往上盖，直到有人来问几点了。',
  'The Old Fir': '老冷杉',
  'Pine upon pine upon pine.': '松树上加松树，再加松树。',
  'The Christmas Tree': '圣诞树',
  'A pine is only a tree until it is lit.': '没点亮之前，松树只是一棵树。',
  'The Chapel': '小教堂',
  'Put a light on top of a house.': '在房子顶上放一盏灯。',
  'The Winter Garden': '冬日花房',
  'Plant something green in a house.': '在房子里种点绿色的东西。',
  'The Igloo': '冰屋',
  'What if the house were ice?': '要是房子是冰做的呢？',
  'The Treehouse': '树屋',
  'A house that would rather live up a pine.': '一座宁愿住到松树上的房子。',
  'The Snowman': '雪人',
  'He needs twigs for arms, so begin with a tree.': '他要用树枝当胳膊，所以先从树开始。',
  'The Fishing Hut': '冰钓小屋',
  'Someone will live on the ice for a good trout.': '为了一条好鳟鱼，有人愿意住在冰上。',
  'The Frozen Ship': '冰封的船',
  'Timber on the water, then the water froze.': '木头到了水上，然后水结了冰。',
  'The Ice Palace': '冰宫',
  'Ice is a perfectly good foundation for more ice.': '冰，正好用来给更多的冰打地基。',
  'The Northern Lights': '北极光',
  'Shine a light on ice and look up.': '用灯照着冰，再抬头看。',
  'The Flying House': '飞屋',
  'Something warm beneath a house makes it restless.': '房子底下有了热气，就坐不住了。',
  'The Bonfire': '篝火',
  'Feed a pine to the flame.': '给火苗添一棵松树。',
  'The Hot Spring': '温泉',
  'Ice, meet fire. Somebody will want a bath.': '冰遇上火，就有人想泡澡了。',
  'The Carousel': '旋转木马',
  'So many lights that they start to spin.': '灯太多了，多得转了起来。',
  'The Lighthouse': '灯塔',
  'A chapel next to a pond changes its calling.': '小教堂旁边有个池塘，它就改行了。',
  'The Penguins': '企鹅',
  'An igloo with a pond next door gets visitors.': '冰屋旁边有池塘，就会有客人来。',
  'The Skating Rink': '溜冰场',
  'Three ponds together are begging for it.': '三个池塘连在一起，就等着你了。',
  'The Reindeer': '驯鹿',
  'They only trust a real forest: three plots of pine.': '它们只信得过真正的森林：三块松树地。',
  'The Christmas Market': '圣诞集市',
  'Leave an empty plot with houses on three sides.': '留一块空地，三面都是房子。',
  'The Railway': '铁路',
  'Lay track in a loop, or from one way out of the world to another.':
    '把铁轨铺成一圈，或者从世界的一个出口通到另一个。',
  'The Fireworks': '烟花',
  'Three lamps side by side. Stand back.': '三盏灯并排放。站远点。',
  'The Sleigh': '圣诞雪橇',
  'Finish the twenty-fourth day.': '完成第二十四天。',
  'The Ski Lodge': '滑雪小屋',
  'A house with its feet in the mountain.': '一座把脚踩在山里的房子。',
  'The Grand Hotel': '大饭店',
  'The lodge is full. Add a floor. It is full again.': '小屋客满了，加盖一层，又满了。',
  'The Observatory': '天文台',
  'Up there, a light in the house is for looking at stars.': '在那么高的地方，屋里的灯是用来看星星的。',
  'The Yeti': '雪怪',
  'Make a snowman where the air is thin.': '在空气稀薄的地方堆个雪人。',
  'The Ski Lift': '登山缆椅',
  'A light on the mountain, so people can find the way up.': '在山上点盏灯，好让人找到上山的路。',
  'The Cable Car': '缆车',
  'More light, bigger cabins, warmer knees.': '灯更多，车厢更大，膝盖更暖和。',
  'The Toboggan Run': '雪橇滑道',
  'Ice, on a slope. You can see where this is going.': '斜坡上铺冰，你知道接下来会怎样。',
  'The Ski Jump': '跳台滑雪',
  'If the run is not frightening enough, ice it twice.': '滑道还不够吓人？那就再铺一层冰。',
  'The Ark': '方舟',
  'A ship, on a mountain? Somebody trusted the wrong forecast.': '船在山上？有人信错了天气预报。',
  'The Watermill': '水车磨坊',
  'A house that lets the river do the work.': '让河水替它干活的房子。',
  'The Covered Bridge': '廊桥',
  'Timber across the river, and more timber over that.': '木头横跨河面，上面再盖上木头。',
  'The Bridge of Houses': '桥上人家',
  'Rents are lower in the middle of a bridge.': '住在桥中间，房租便宜些。',
  'The Houseboat': '船屋',
  'Give the mill a garden and it drifts away.': '给磨坊一座花园，它就漂走了。',
  'The Skating Canal': '溜冰河道',
  'Freeze the river.': '让河结冰。',
  'The River of Lanterns': '河灯',
  'Set a light on the water and let it go.': '在水面放一盏灯，随它漂去。',
  'The Swan Boat': '天鹅船',
  'A second light on the river, for two.': '河上的第二盏灯，给两个人。',
  'The Station': '火车站',
  'Run the track through a house. The train will stop.': '让铁轨穿过房子，火车就会停下来。',
  'The Tunnel of Lights': '灯光隧道',
  'Light the line.': '点亮铁路。',
  'The Ice Arch': '冰拱门',
  'Track first, then ice. Mind your hat.': '先铺铁轨，再加冰。当心帽子。',
  'The Mountain Tunnel': '山间隧道',
  'Bring the railway to the foot of the mountain.': '把铁路修到山脚下。',
  'The Railway Bridge': '铁路桥',
  'The railway does not get its feet wet.': '铁路可不想弄湿脚。',
  'The Crossing': '铁轨交叉口',
  'Two lines, one plot, four ways out.': '两条线，一块地，四个出口。',
  'The Round Trip': '环游一圈',
  'Bring the railway back to where it began.': '让铁路回到它出发的地方。',
  'The Christmas Express': '圣诞特快',
  'The Viaduct': '高架铁路',
  'Lay track on track, and up it goes.': '铁轨上再铺一层，火车就上了桥。',
  'The Shops Under the Arches': '桥洞小店',
  'Raise the track, then tuck a house underneath.': '先把铁轨架高，再在下面塞一座房子。',
  'The Station in the Sky': '空中车站',
  'Raise the track, and the platform goes with it.': '铁轨升高，站台也跟着升高。',
  'The Treetop Line': '树梢线',
  'Raise the track among the trees.': '让铁轨从树梢间穿过。',
  'The Frozen Falls': '冰瀑布',
  'Pour ice from the raised railway.': '从高架铁路上浇下冰来。',
  'The Flyover': '立体交叉',
  'Where two lines cross, lift one over the other.': '两条线相交的地方，让一条从另一条上面过去。',
  'Three layers of track. The last one is gold.': '铺三层铁轨，最后一层是金的。',
};
// Said the way somebody would say it there and then, rather than as the English has it. The cards avoid "I" and "you", because in Vietnamese those depend on who is writing to whom.
const VI: Record<string, string> = {
  // the editions
  'Christmas': 'Giáng sinh',
  'Tết': 'Tết',
  'This one comes from a newer edition. It needs a connection the first time.':
    'Món quà này đến từ phiên bản mới hơn. Lần đầu mở cần có mạng.',
  // how many builds are left
  '{n} builds left': 'Còn {n} lượt xây',
  'Last build': 'Lượt cuối',
  '{n} left': 'Còn {n} lượt',
  'Last build, make it count.': 'Lượt cuối rồi, chơi lớn đi!',
  'Merry Christmas!': 'Giáng sinh vui vẻ!',
  'Every day you get two builds, morning and evening. Christmas Eve is the last.':
    'Mỗi ngày bạn có hai lượt xây, sáng và tối. Đêm Giáng sinh là ngày cuối.',
  // a link that cannot be read
  'A town was sent to you, but it did not come through. The link is damaged, or part of it is missing.':
    'Có người gửi tặng bạn một thị trấn, nhưng nó không tới nơi. Liên kết bị hỏng hoặc bị thiếu mất một phần.',
  'Build your own town': 'Xây thị trấn của riêng bạn',
  'That town did not come through.': 'Thị trấn đó không tới nơi.',
  'The village is on its way.': 'Ngôi làng đang trên đường tới, đợi chút nhé.',
  'The village did not get here. Check your connection, and try again.':
    'Ngôi làng chưa tới được. Bạn kiểm tra mạng rồi thử lại nhé.',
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
  'Christmas Eve': 'Đêm Giáng sinh',
  'December {n}': 'Ngày {n} tháng 12',
  'December {n}, evening': 'Tối {n} tháng 12',
  '{town}, population {n}': '{town}, {n} cư dân',
  'Nobody lives in {town} yet': '{town} vẫn chưa có người ở',
  'Tap the snow to build.': 'Bấm vào nền tuyết để xây.',
  'Five things to build with, and nobody has tried all of it. Go on.':
    'Chỉ năm loại vật liệu mà ghép ra được vô số thứ. Cứ thử đi!',
  'The mountain and the river turn everything into something else.':
    'Thử xây trên núi và trên sông xem, kết quả sẽ khác hẳn.',
  'The mountain turns everything into something else.': 'Thử xây trên núi xem, kết quả sẽ khác hẳn.',
  'The river turns everything into something else.': 'Thử xây trên sông xem, kết quả sẽ khác hẳn.',
  'Level ground from side to side. Plenty of room for a railway.': 'Chỗ nào cũng là đất bằng, tha hồ làm đường ray.',
  'A loop of track brings a train. So does track from edge to mountain.':
    'Nối đường ray thành vòng kín thì sẽ có tàu chạy. Nối từ rìa vào tới chân núi cũng được.',
  'A loop of track brings a train. So does track from edge to edge.':
    'Nối đường ray thành vòng kín thì sẽ có tàu chạy. Nối từ rìa này sang rìa kia cũng được.',
  'Pinch or scroll to lean in. You can hear them.':
    'Phóng to để nhìn gần hơn. Bạn còn nghe được cả tiếng mọi người trong thị trấn nữa.',
  'Tap your material again to empty your hand, then touch things.':
    'Bấm lại vào vật liệu đang chọn để bỏ chọn, rồi thử bấm vào mọi thứ xem sao.',
  'The binder on the table has a riddle for every stamp.':
    'Bí ý tưởng thì mở sổ tem trên bàn, mỗi con tem có một câu đố gợi ý.',
  'Want your own name for the town? Tap the plate on the stand.':
    'Muốn tự đặt tên cho thị trấn? Bấm vào bảng tên dưới quả cầu nhé.',
  'Name of the town': 'Tên thị trấn',
  'Another name': 'Gợi ý tên khác',
  'Done': 'Xong',
  'Put two lamps side by side, and the second becomes something to go with the first. Most wonders do the same.':
    'Đặt hai ngọn đèn sát nhau, cái sau sẽ hoá thành thứ đi kèm với cái trước. Phần lớn kỳ quan cũng vậy.',
  'Neighbours matter too. The busier the town, the more they get up to.':
    'Xây gì cạnh nhau cũng quan trọng đấy. Thị trấn càng đông thì càng nhộn nhịp.',
  'One week left.': 'Chỉ còn một tuần nữa là Giáng sinh.',
  'Two days left.': 'Chỉ còn hai ngày nữa là Giáng sinh.',
  'Christmas Eve. Two more. Make them good ones.': 'Đêm Giáng sinh rồi! Còn hai lượt xây cuối cùng, chọn thật ưng nhé.',
  'Nothing in your hand. Touch anything.': 'Đã bỏ chọn vật liệu. Giờ thử bấm vào bất cứ thứ gì xem.',
  'It does not want one of those. Try another spot, or another material.':
    'Không xây thứ này ở đây được. Thử chỗ khác hoặc đổi vật liệu nhé.',
  'The railway bridge needs the river to itself.': 'Chỗ này đã có cầu đường sắt, không xây thêm gì được nữa.',
  'No digging. Track goes up to the mountain, not under it.':
    'Không đặt đường ray trên núi được. Chỉ cần nối tới chân núi thôi.',
  'A railway bridge needs an empty stretch of river.': 'Cầu đường sắt chỉ xây được ở khúc sông còn trống.',
  'Not across the ice. Lay the track first, then the ice.':
    'Không đặt đường ray lên băng được. Hãy đặt đường ray trước, rồi mới thêm băng.',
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
  'Now tap the snow. Anywhere you like!': 'Giờ bấm vào nền tuyết, chỗ nào cũng được!',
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
  'Merry Christmas from {town}': '{town} chúc bạn Giáng sinh vui vẻ',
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
  'Greetings from': 'Thương gửi từ',
  'where every day of Advent built something': 'nơi mỗi ngày đều có thêm một điều mới',
  'NOËL 24': 'NOEL 24',
  '24 DEC': '24.12',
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
  'The Clock Tower': 'Tháp đồng hồ',
  'Keep adding storeys until somebody asks the time.':
    'Cứ xây chồng thêm tầng, đến khi có người ngước lên hỏi mấy giờ rồi.',
  'The Old Fir': 'Cây thông cổ thụ',
  'Pine upon pine upon pine.': 'Thông chồng lên thông, rồi lại thêm thông.',
  'The Christmas Tree': 'Cây thông Noel',
  'A pine is only a tree until it is lit.': 'Cây thông nào cũng chỉ là cây thông, cho tới khi được lên đèn.',
  'The Chapel': 'Nhà nguyện',
  'Put a light on top of a house.': 'Đặt một ngọn đèn lên nóc nhà.',
  'The Winter Garden': 'Nhà kính mùa đông',
  'Plant something green in a house.': 'Trồng thêm cây xanh vào trong nhà.',
  'The Igloo': 'Lều tuyết',
  'What if the house were ice?': 'Nếu xây nhà bằng băng thì sao nhỉ?',
  'The Treehouse': 'Nhà trên cây',
  'A house that would rather live up a pine.': 'Ngôi nhà này thích ở trên cao để ngắm rừng.',
  'The Snowman': 'Người tuyết',
  'He needs twigs for arms, so begin with a tree.': 'Cậu ấy cần cành cây làm tay, nên hãy bắt đầu từ một cây thông.',
  'The Fishing Hut': 'Chòi câu cá',
  'Someone will live on the ice for a good trout.': 'Có người mê câu cá đến mức dựng nhà ngay trên mặt băng.',
  'The Frozen Ship': 'Con tàu mắc kẹt',
  'Timber on the water, then the water froze.': 'Gỗ thì ở trên nước, mà nước thì đóng băng mất rồi.',
  'The Ice Palace': 'Lâu đài băng',
  'Ice is a perfectly good foundation for more ice.': 'Muốn có lâu đài bằng băng thì cứ chồng băng lên băng.',
  'The Northern Lights': 'Cực quang',
  'Shine a light on ice and look up.': 'Chiếu đèn xuống mặt băng, rồi ngẩng lên nhìn trời.',
  'The Flying House': 'Ngôi nhà bay',
  'Something warm beneath a house makes it restless.': 'Bên dưới có hơi nóng, thế là ngôi nhà cứ đòi bay lên.',
  'The Bonfire': 'Lửa trại',
  'Feed a pine to the flame.': 'Lửa muốn cháy to thì phải thêm củi thông.',
  'The Hot Spring': 'Suối nước nóng',
  'Ice, meet fire. Somebody will want a bath.': 'Băng gặp lửa thì thành nước ấm. Kiểu gì cũng có người muốn ngâm mình.',
  'The Carousel': 'Vòng quay ngựa gỗ',
  'So many lights that they start to spin.': 'Đèn chồng lên đèn, nhiều đến mức quay tít.',
  'The Lighthouse': 'Ngọn hải đăng',
  'A chapel next to a pond changes its calling.': 'Nhà nguyện mà sát bên ao băng thì sẽ đổi nghề.',
  'The Penguins': 'Chim cánh cụt',
  'An igloo with a pond next door gets visitors.': 'Lều tuyết có ao băng bên cạnh thì sẽ có khách tới chơi.',
  'The Skating Rink': 'Sân trượt băng',
  'Three ponds together are begging for it.': 'Ba ao băng nằm liền nhau, không ra trượt thì phí.',
  'The Reindeer': 'Tuần lộc',
  'They only trust a real forest: three plots of pine.': 'Chúng chỉ chịu ra khi có rừng thật: ba ô toàn cây thông.',
  'The Christmas Market': 'Chợ Giáng sinh',
  'Leave an empty plot with houses on three sides.': 'Chừa một ô trống, ba phía xung quanh đều là nhà.',
  'The Railway': 'Đường sắt',
  'Lay track in a loop, or from one way out of the world to another.':
    'Nối đường ray thành vòng kín, hoặc từ lối ra này tới lối ra khác.',
  'The Fireworks': 'Pháo hoa',
  'Three lamps side by side. Stand back.': 'Ba ngọn đèn đứng cạnh nhau. Nhớ lùi ra xa!',
  'The Sleigh': 'Xe tuần lộc của ông già Noel',
  'Finish the twenty-fourth day.': 'Xây xong ngày thứ hai mươi bốn.',
  'The Ski Lodge': 'Nhà nghỉ trượt tuyết',
  'A house with its feet in the mountain.': 'Dựng một ngôi nhà ngay trên núi.',
  'The Grand Hotel': 'Khách sạn trên núi',
  'The lodge is full. Add a floor. It is full again.': 'Nhà nghỉ hết phòng thì xây thêm tầng. Rồi lại hết phòng.',
  'The Observatory': 'Đài thiên văn',
  'Up there, a light in the house is for looking at stars.':
    'Nhà ở trên núi mà thắp đèn thì chỉ có thể là để ngắm sao.',
  'The Yeti': 'Người tuyết Yeti',
  'Make a snowman where the air is thin.': 'Thử đắp người tuyết ở tít trên núi cao xem.',
  'The Ski Lift': 'Ghế cáp lên núi',
  'A light on the mountain, so people can find the way up.': 'Đặt một ngọn đèn trên núi để mọi người biết lối lên.',
  'The Cable Car': 'Cáp treo',
  'More light, bigger cabins, warmer knees.': 'Thêm đèn nữa là có hẳn cabin kín, khỏi lo lạnh chân.',
  'The Toboggan Run': 'Máng trượt tuyết',
  'Ice, on a slope. You can see where this is going.':
    'Phủ băng lên sườn núi. Chuyện gì xảy ra tiếp thì ai cũng đoán được.',
  'The Ski Jump': 'Dốc nhảy trượt tuyết',
  'If the run is not frightening enough, ice it twice.': 'Máng trượt chưa đủ sợ à? Phủ thêm lớp băng nữa đi.',
  'The Ark': 'Con tàu Noah',
  'A ship, on a mountain? Somebody trusted the wrong forecast.':
    'Tàu mà lại ở trên núi? Chắc có người tin nhầm dự báo thời tiết.',
  'The Watermill': 'Cối xay nước',
  'A house that lets the river do the work.': 'Ngôi nhà này để dòng sông làm việc thay mình.',
  'The Covered Bridge': 'Cầu có mái che',
  'Timber across the river, and more timber over that.': 'Bắc gỗ qua sông, rồi thêm gỗ nữa để làm mái.',
  'The Bridge of Houses': 'Cầu có nhà ở',
  'Rents are lower in the middle of a bridge.': 'Nghe nói thuê nhà ở giữa cầu thì rẻ hơn.',
  'The Houseboat': 'Nhà thuyền',
  'Give the mill a garden and it drifts away.': 'Trồng cây cho cối xay nước, thế là nó trôi đi luôn.',
  'The Skating Canal': 'Kênh trượt băng',
  'Freeze the river.': 'Làm cho dòng sông đóng băng.',
  'The River of Lanterns': 'Sông hoa đăng',
  'Set a light on the water and let it go.': 'Thả một ngọn đèn xuống sông cho nó trôi đi.',
  'The Swan Boat': 'Thuyền thiên nga',
  'A second light on the river, for two.': 'Thêm ngọn đèn thứ hai trên sông, cho hai người ngồi chung.',
  'The Station': 'Nhà ga',
  'Run the track through a house. The train will stop.': 'Cho đường ray chạy xuyên qua một ngôi nhà, tàu sẽ dừng lại.',
  'The Tunnel of Lights': 'Đường hầm ánh sáng',
  'Light the line.': 'Thắp đèn cho đường ray.',
  'The Ice Arch': 'Cổng băng',
  'Track first, then ice. Mind your hat.': 'Đặt đường ray trước, thêm băng sau. Coi chừng rơi mũ!',
  'The Mountain Tunnel': 'Hầm xuyên núi',
  'Bring the railway to the foot of the mountain.': 'Nối đường ray tới tận chân núi.',
  'The Railway Bridge': 'Cầu đường sắt',
  'The railway does not get its feet wet.': 'Tàu hỏa muốn qua sông mà không bị ướt.',
  'The Crossing': 'Ngã tư đường ray',
  'Two lines, one plot, four ways out.': 'Hai đường ray, một ô đất, bốn ngả đi.',
  'The Round Trip': 'Chuyến tàu vòng quanh',
  'Bring the railway back to where it began.': 'Cho đường ray chạy một vòng rồi về lại chỗ cũ.',
  'The Christmas Express': 'Tàu tốc hành Giáng sinh',
  'The Viaduct': 'Cầu cạn',
  'Lay track on track, and up it goes.': 'Đặt thêm một lớp đường ray, tàu sẽ chạy trên cao.',
  'The Shops Under the Arches': 'Tiệm dưới gầm cầu',
  'Raise the track, then tuck a house underneath.': 'Nâng đường ray lên trước, rồi nhét một ngôi nhà vào bên dưới.',
  'The Station in the Sky': 'Nhà ga trên cao',
  'Raise the track, and the platform goes with it.': 'Nâng đường ray lên, sân ga cũng lên theo.',
  'The Treetop Line': 'Chuyến tàu trên ngọn cây',
  'Raise the track among the trees.': 'Nâng đường ray lên giữa hàng cây.',
  'The Frozen Falls': 'Thác băng',
  'Pour ice from the raised railway.': 'Đổ băng xuống từ đường ray trên cao.',
  'The Flyover': 'Cầu vượt',
  'Where two lines cross, lift one over the other.': 'Ở chỗ hai đường ray cắt nhau, cho một đường vượt lên trên.',
  'Three layers of track. The last one is gold.': 'Ba lớp đường ray, lớp cuối cùng bằng vàng.',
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
  const signs = [...LOGO[l].filter(Boolean).map((x) => x![0]), WORDS[l].Stamps, voice?.ribbon[l] ?? ''].join(''),
    only = [...new Set(signs)].join('');
  const drawn =
    ['Greetings from', 'where every day of Advent built something', 'NOËL 24', 'You', '24 DEC']
      .map((k) => sayingOf(k, l))
      .join('') +
    JSON.stringify(
      [1, 2].map((n) => (Object.values(tally(l)) as ((...n: number[]) => string)[]).map((f) => f(n, n, n, n, n))),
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
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export interface Tally {
  front: (wonders: number, souls: number) => string;
  made: (h: number, p: number, i: number, l: number, r: number) => string;
  found: (n: number, of: number) => string;
}
export const tally = (l = lang): Tally => (voice?.tally ?? TALLY)[l];
export const TALLY: Record<Lang, Tally> = {
  en: {
    front: (w, s) => `${plural(w, 'wonder')}, ${plural(s, 'soul')}, 24 days`,
    made: (h, p, i, l, r) =>
      `Made of ${plural(h, 'house')}, ${plural(p, 'pine')}, ${plural(i, 'piece')} of ice, ${plural(l, 'light')}${r ? ` and ${plural(r, 'length')} of track` : ''}.`,
    found: (n, of) => `${n} of ${of} wonders found. Silent Night arranged by the town.`,
  },
  zh: {
    front: (w, s) => `${w} 处奇观，${s} 位居民，24 天`,
    made: (h, p, i, l, r) => `用了 ${h} 座房子、${p} 棵松树、${i} 块冰、${l} 盏灯${r ? `和 ${r} 段铁轨` : ''}。`,
    found: (n, of) => `找到 ${n} / ${of} 处奇观。《平安夜》由全镇编曲。`,
  },
  vi: {
    front: (w, s) => `${w} kỳ quan, ${s} cư dân, 24 ngày`,
    made: (h, p, i, l, r) =>
      `Xây từ ${h} ngôi nhà, ${p} cây thông, ${i} khối băng, ${l} ngọn đèn${r ? ` và ${r} đoạn đường ray` : ''}.`,
    found: (n, of) => `Đã tìm thấy ${n}/${of} kỳ quan. Cả thị trấn cùng hát “Đêm thánh vô cùng”.`,
  },
};

// ---------- something to write, for those who never know what to write ----------
// The dice throw what is in the language of the moment. What they threw is then yours, and stays as it is.
export const DEFAULT_MSG = 'I built you a town for Christmas. Come and visit whenever you like. Bring a scarf.';
export const OPENING = {
  en: DEFAULT_MSG,
  zh: '我为你建了一座圣诞小镇。随时来玩，记得带围巾。',
  vi: 'Một thị trấn Giáng sinh xây riêng để tặng đây. Rảnh thì ghé chơi nhé, nhớ quàng khăn kẻo lạnh.',
};
export const opening = (l = lang) => (voice?.opening ?? OPENING)[l];
export const usualMsg = () => voice?.opening.en ?? DEFAULT_MSG;
export const usualWay = () => voice?.ways.en('')[0] ?? DEFAULT_WAY;
// Where it is going, if you would rather not say: anywhere a sleigh can find.
export const DEFAULT_WAY = 'wherever you are tonight\nby sleigh';
const WAYS: Record<Lang, (name: string) => string[]> = {
  // the first is what it says until somebody changes it
  en: (name) => [
    DEFAULT_WAY,
    'the warm end of the sofa\nby reindeer',
    'the house with the lights on\ndown the chimney, please',
    'somewhere under a blanket\nby very small train',
    'the kitchen, near the biscuits\nby snowball',
    `two hills over from ${name}\nby ski`,
    'the chair by the window\nby robin',
    'wherever the kettle is\nurgent',
    'your pillow\nbefore midnight',
    'the far side of the snow\nby owl, signed for',
    'the top of the stairs\nmind the presents',
    'exactly where you are\nno rush',
    'the last mince pie\nby hand',
    'under the tree, left side\nby toboggan',
    'the queue for hot chocolate\nby hand, do not spill',
    'your warmest coat\nleft pocket',
    'the last train home\nwindow seat',
    'the quiet end of the party\nby secret tunnel',
    'behind the pile of socks\nby brave volunteer',
    'the office, if you must\nplease go home',
    "Grandma's table\nbefore the pudding",
    'the front doorstep\nknock twice, then hide',
    'the top bunk\nby paper aeroplane',
    'a snowdrift near you\nby snowplough',
    'wherever there is cake\nby express sleigh',
    'the airport, gate 24\nrunning',
    'the other side of the world\nby slow balloon',
    `next door to ${name}\nby wheelbarrow`,
  ],
  zh: (name) => [
    '今晚你所在的地方\n雪橇专送',
    '火锅店靠窗那一桌\n趁热送到',
    '还亮着灯的那扇窗\n敲三下就好',
    '被窝里\n请勿吵醒',
    '回家的末班地铁上\n祝你有座',
    '公司楼下\n催你早点下班',
    '暖气片旁边\n和猫挤一挤',
    `${name} 北边第二座山\n滑雪送达`,
    '小区门口的快递柜\n取件码：圣诞快乐',
    '奶茶店门口\n七分糖，去冰',
    '你的枕头底下\n午夜前送到',
    '冰箱旁边\n假装是来喝水的',
    '朋友圈找不到的地方\n驯鹿认得路',
    '爸妈家的沙发上\n连同水果一起',
    '阳台上晾衣服的地方\n小心别弄湿',
    '便利店的关东煮旁边\n多加萝卜',
    '书桌左边第二个抽屉\n别让老师看见',
    '奶奶家的厨房\n饺子出锅前送到',
    '沙发和猫之间\n如果还有空位',
    '机场二十四号登机口\n跑着送来',
    '高铁靠窗的座位\n到站请叫醒',
    '衣柜里最厚的那件外套\n右边口袋',
    '楼下那棵挂灯的树\n左数第三根树枝',
    '世界的另一头\n热气球慢递',
    '你家门口\n敲两下就躲起来',
    '有蛋糕的地方\n加急中的加急',
    `${name} 隔壁\n走路五分钟`,
    '星星最亮的那个方向\n由雪人转交',
  ],
  vi: (name) => [
    'bất cứ nơi đâu đêm nay\ngiao bằng xe tuần lộc',
    'cuối hẻm, nhà có đèn nháy\nhỏi ai cũng biết',
    'quán cà phê quen\nbàn trong góc, cạnh cửa sổ',
    'đang kẹt xe trước nhà thờ\ntuần lộc cũng kẹt luôn',
    'trong chăn ấm\ngọi mãi chưa chịu dậy',
    'nhà không có ống khói\nxin để ngoài cửa',
    'gần nồi lẩu đang sôi\ngiao trước khi hết đồ nhúng',
    `${name}, rẽ trái ở cây thông\nquá thì quay lại`,
    'bàn làm việc bừa bộn nhất\ngiao xong nhắc về sớm',
    'ban công có dây đèn\nném nhẹ bằng bóng tuyết',
    'nhà ba mẹ\ngiao đúng giờ cơm',
    'dưới gốc cây thông\ncấm mở trước nửa đêm',
    'chỗ nào có wifi\ngiao hỏa tốc',
    'xứ không có tuyết\ngói kỹ kẻo tan',
    'ghế đá trước nhà thờ\nnhìn thấy hang đá là tới',
    'quán trà đá đầu ngõ\ngửi cô chủ quán giữ giùm',
    'phòng trọ tầng ba\nthang máy hỏng, chịu khó leo',
    'sau lưng con mèo\nnhẹ tay kẻo nó dậy',
    'ngăn bàn bên trái\nđừng để cô giáo thấy',
    'nhà bà ngoại\nnhớ ở lại ăn cơm',
    'trạm xe buýt cuối tuyến\ntuần lộc đón tận nơi',
    'túi áo khoác dày nhất\nbên phải, cạnh gói khăn giấy',
    'cửa ra máy bay số 24\nvừa chạy vừa giao',
    'bên kia bán cầu\nđi khinh khí cầu cho thong thả',
    'trước cửa nhà\ngõ hai tiếng rồi trốn',
    'chỗ nào có bánh kem\ngiao gấp kẻo hết',
    `sát vách ${name}\nđi bộ năm phút`,
    'dưới ngôi sao sáng nhất\nnhờ người tuyết chuyển',
  ],
};
// Each language has its own, written for the people who speak it: they are not translations of one another, and need not be as many.
const IDEAS: Record<Lang, (name: string, souls: number) => [any: string[], only: Record<string, string>]> = {
  // for anybody, and then what only some towns can say
  en: (name, souls) => [
    [
      'The snow is deep, the cocoa is hot, and nobody can find the other glove. Wish you were here.',
      `${name} is open for Christmas. Turn up whenever you like. Somebody will put the kettle on.`,
      'I made you somewhere to go when it all gets too loud. Shake gently.',
      'A whole town, and not one parking space. Merry Christmas.',
      `It took twenty-four days to build ${name}, and I thought of you on most of them.`,
      'Hold this up to your ear. Those are the carol singers.',
      `If you get lost in ${name}, follow the music.`,
      'No deadlines here. Only snow. Come and do nothing with me.',
      'Merry Christmas! Please do not feed the snowmen.',
      'I would have sent socks, but the town was more fun to make.',
      'Everyone here has a scarf, a lamp and an opinion about gravy. You would fit right in.',
      'I have checked the whole town twice. The only thing missing is you.',
      'Put your feet up. The snow will do the rest.',
      'It is always the day before Christmas in here. Come back whenever you need one.',
      'The post office is shut, so I am sending the whole town instead.',
      'May your lights untangle on the first try. Merry Christmas!',
      'If it starts to snow, that was me.',
      'Thank you for this year. I could not have wished for better company.',
      'Keep this somewhere warm. It has plenty of cold of its own.',
      'There is a light on in every window, and one of them is for you.',
      'Somebody has eaten the carrot we left for the reindeer. Nobody is saying who.',
      'I miss you. There, I said it, and in front of the whole town.',
      `${name}: small, snowy, and very pleased to see you.`,
      `They wanted to name a street after you in ${name}. There are no streets. They are looking into it.`,
      'Wishing you a slow morning, a full teapot and nowhere to be.',
      'No batteries, no instructions, no returns. Merry Christmas!',
      'Next year, let us do this in person.',
      'Here is to old friends, new snow and second helpings.',
      'Sleep in. Santa has a key.',
      'The best thing about snow is who you share it with. So here is some.',
    ],
    {
      crowd: `All ${souls} people of ${name} wish you a merry Christmas. I had to ask them one by one.`,
      train: `The train goes through ${name} again tonight. I saved you the seat by the window.`,
      fire: 'The fire is lit, and there is a place beside it for you.',
      ski: 'The slopes are open. Nobody here can ski either.',
      bath: 'The hot spring is lovely. Getting out of it is the problem.',
    },
  ],
  zh: (name, souls) => [
    [
      '平安夜，记得吃苹果。愿你往后的每一天都平平安安。',
      '圣诞快乐！今天不聊工作，不聊体重，只聊雪。',
      `${name} 下雪了。第一个想告诉的人就是你。`,
      '这一年辛苦啦。剩下的几天，请对自己好一点。',
      '天冷了，多穿点。这句话不是我妈让我说的。',
      '本来想堆个雪人寄给你，怕路上化了，就改寄一座小镇。',
      `累了就来 ${name} 坐坐。这里不用打卡，也没有人催你。`,
      '愿你有热汤喝，有人惦记，有懒觉可以睡。圣诞快乐！',
      '好久不见。等雪停了，一起吃顿火锅吧。',
      '轻轻摇一摇，烦恼就会和雪一起落下来。',
      '圣诞老人说他今年太忙，这份礼物就由我来送了。',
      '新的一年，愿你想见的人都能见到，想去的地方都能去成。',
      '把手机放下，先看五分钟雪。看完了，再来找我聊天。',
      '听说许愿要趁下雪。我许过了，和你有关。',
      '今年的雪是我亲手下的，请慢慢看。',
      '祝你圣诞快乐！烤鸡归你，鸡腿归我。',
      '想你了。就这么简单，不用急着回。',
      '外面再冷，这里的灯一直给你亮着。',
      `欢迎来到 ${name}！本镇特产：雪、歌声，还有想你。`,
      '谢谢你陪我走过这一年。明年也请多多关照。',
      '建这座小镇花了二十四天，挑这句话花了二十五天。',
      '今晚不许加班。圣诞老人说的。',
      '愿你的围巾够暖，热可可够甜，假期够长。',
      '雪花没有两片一样的，朋友也是。你是最特别的那一片。',
      '小镇不大，但给你留了最好的位置。',
      '没什么大事，就是想祝你圣诞快乐。',
      '都说礼物不在贵，在心意。所以我建了一座镇。',
      '要是睡不着，就来这里数雪花。',
      '愿烦恼像雪人一样，太阳一出来就没了。',
      '明年圣诞，我们当面说快乐。',
    ],
    {
      crowd: `${name} 一共 ${souls} 口人，今晚都在祝你圣诞快乐。`,
      train: `今晚有一班火车经过 ${name}，不用抢票，直接上车。`,
      fire: '篝火点好了，就差你和几串烤棉花糖。',
      ski: '来滑雪吧！我负责摔，你负责笑。',
      bath: '外面下着雪，里面泡着温泉。这才叫过节。',
    },
  ],
  vi: (name, souls) => [
    [
      'Giáng sinh an lành nhé! Mong năm mới bớt lo, bớt mệt, còn lại cứ nhiều niềm vui.',
      'Ở nhà không có tuyết nên đành gửi tặng cả một quả cầu đầy tuyết.',
      'Noel này đừng ở nhà một mình. Buồn thì cứ ghé thị trấn này chơi.',
      `${name} đang có tuyết rơi. Tự nhiên nhớ nên viết vài dòng.`,
      'Năm nay ông già Noel bận quá, nhờ chuyển giúp món quà này.',
      'Trời lạnh rồi, nhớ mặc ấm, ăn đủ bữa và ngủ sớm nha.',
      'Cả năm vất vả rồi. Đêm nay cho phép không làm gì hết, chỉ ngồi ngắm tuyết thôi.',
      'Chúc một mùa Noel ấm áp bên những người mình thương.',
      'Giáng sinh vui vẻ! Quà thì chưa có, nhưng có hẳn một thị trấn đây.',
      `Đường tới ${name} dễ lắm: không kẹt xe, không đèn đỏ, cứ lắc nhẹ là tới.`,
      'Lâu quá không gặp. Noel này hẹn nhau một bữa đi!',
      'Xây mất hai mươi bốn ngày đó, nên nhớ ngắm cho kỹ rồi hãy khen.',
      'Chúc đêm nay ngủ ngon, sáng mai thức dậy có quà.',
      'Cầm quả cầu này lên lắc một cái, coi như vừa đi chơi tuyết về.',
      'Có người nhắn: nhớ nghỉ ngơi, đừng ôm máy tính tới nửa đêm.',
      'Noel năm nay không cần quà to, chỉ cần gặp được nhau là vui rồi.',
      `Đặc sản ${name}: tuyết, trà gừng và những cái ôm thật chặt.`,
      'Nghe nói ước lúc tuyết rơi thì linh lắm. Ước đi, tuyết để đây lo.',
      'Chúc Giáng sinh ấm áp, ví dày lên và deadline mỏng đi.',
      'Quả cầu nhỏ thôi nhưng chỗ cho người thương thì lúc nào cũng còn.',
      'Lâu lâu gửi một tấm thiệp cho đỡ nhớ.',
      'Cảm ơn vì đã ở bên suốt một năm qua. Sang năm lại tiếp tục nhé!',
      'Đêm Noel mà chưa ngủ à? Thôi vào đây ngồi ngắm tuyết một lát.',
      'Không biết tặng gì nên xây luôn một thị trấn. Đừng hỏi hết bao nhiêu tiền.',
      'Thị trấn này không có còi xe, chỉ có tiếng chuông và tiếng hát.',
      'Mong mọi điều lo lắng đều tan nhanh như tuyết gặp nắng.',
      'Chúc Giáng sinh vui như hồi còn bé, háo hức chờ quà đến quên cả ngủ.',
      'Ăn gà rán chưa? Noel mà không có gà rán là thiếu lắm đấy.',
      'Tuyết ở đây rơi cả năm, nhưng đẹp nhất là lúc có người cùng ngắm.',
      'Hẹn rồi đấy nhé: Noel năm sau gặp nhau ngoài đời, không gặp qua thiệp nữa.',
    ],
    {
      crowd: `Cả ${souls} người ở ${name} cùng gửi lời chúc Giáng sinh. Ồn ào mà vui lắm!`,
      train: `Tàu về ${name} tối nay vẫn còn chỗ, khỏi lo hết vé.`,
      fire: 'Lửa trại nhóm xong rồi, chỉ thiếu người nướng khoai cùng thôi.',
      ski: 'Lên núi trượt tuyết không? Không biết trượt thì ngồi cáp treo ngắm cảnh cũng được.',
      bath: 'Trời thì lạnh, suối thì nóng. Ngâm mình một lát là quên hết deadline.',
    },
  ],
};
export const ways = (town: Town, l = lang) => (town.village ? guest().words.VILLAGE_VOICE.ways : WAYS)[l](town.name);
export function ideas(town: Town, l = lang) {
  const own = town.village ? guest().words.VILLAGE_VOICE : null,
    [any, only] = (own?.ideas ?? IDEAS)[l](town.name, town.population),
    has = (...ids: string[]) => ids.some((id) => town.look.wonders.has(id));
  const holds: Record<string, boolean> = {
    crowd: town.population > 1,
    train: has('railway'),
    fire: has('bonfire'),
    ski: has('skilift', 'cablecar', 'lodge', 'hotel'),
    bath: has('spring'),
  };
  if (own) for (const k in own.holds) holds[k] = has(...own.holds[k]);
  return [
    ...any,
    ...Object.keys(only)
      .filter((k) => holds[k])
      .map((k) => only[k]),
  ];
}
// Said out loud, in a bubble: short, and to do with whatever they are up to. `any` goes with everything but the last few.
// What floats up now and then in place of the number of builds left ({n}). Each language has lines of its own rather than translations.
// Short enough to read at a glance, and to fit on one line of a small phone: npm test knows how short.
export const CHEERS: Record<Lang, string[]> = {
  en: [
    '{n} left. Cocoa break?',
    '{n} left. Forgot the log cake?',
    '{n} left. The snow is settling in.',
    "{n} to go. Someone's humming carols.",
    "{n} left. The kettle's on.",
    "{n} left. Santa's checking his list.",
    '{n} to go. Smells like gingerbread.',
    '{n} left. Mind the reindeer.',
    "{n} left. The postman's running late.",
    '{n} left. Hang one more wreath?',
    'Jingle all the way.',
    'Snowman approves.',
    'Lights on, chimney warm.',
    'Bells in the distance.',
    'Fresh snow overnight.',
    'Elves are impressed.',
    'Cosy little town.',
    'Sleigh bells soon.',
    'Stockings are hung.',
    'Almost Christmas Eve.',
  ],
  zh: [
    '还剩 {n} 次，来杯热可可？',
    '还剩 {n} 次，树根蛋糕呢？',
    '还剩 {n} 次，稳住！',
    '还剩 {n} 次，再挂个花环？',
    '还剩 {n} 次，不慌。',
    '雪下得正好。',
    '有人在哼圣诞歌。',
    '麋鹿已经在排队了。',
    '邻居都看呆了。',
    '小镇越来越像样了。',
    '冷得想吃火锅。',
    '圣诞老人在查名单。',
    '烟花在等着呢。',
    '平安夜快到了。',
  ],
  vi: [
    'Còn {n} lượt. Nghỉ tay uống trà gừng?',
    'Còn {n} lượt. Quên bánh khúc cây rồi à?',
    'Còn {n} lượt, ông già Noel đang đếm.',
    'Còn {n} lượt. Thêm cây thông nữa?',
    'Còn {n} lượt, từ từ thôi.',
    'Tuyết rơi êm quá ha.',
    'Phố nhỏ mà có võ.',
    'Tuần lộc đang xếp hàng.',
    'Ai đó vừa hát Jingle Bells.',
    'Lạnh thế này phải có nồi lẩu.',
    'Hàng xóm khen nức nở.',
    'Chuông nhà thờ ngân xa.',
    'Đẹp quá, chụp hình liền!',
  ],
};
export const cheers = () => (voice?.cheers ?? CHEERS)[lang];
export const QUIPS: Record<Lang, Record<string, string[]>> = {
  en: {
    any: ['Merry Christmas!', 'Woo!', 'Yay!', 'Hello!', 'So much snow!', 'Best day ever!'],
    walk: [
      'Hello there!',
      'Lovely weather!',
      'Mind the ice!',
      'Is that cocoa I smell?',
      'Good to see you!',
      'Happy holidays!',
      'Nice scarf!',
      'Off to the shops!',
    ],
    fight: ['Got you!', 'Missed me!', 'Incoming!', 'Right on the hat!', 'No fair!', 'Take cover!'],
    doors: ['Trick or... no, wrong day!', 'Any biscuits?', 'Next house!', 'Wait for me!', 'Knock knock!'],
    chase: ["Can't catch me!", 'You are it!', 'Faster!', 'I am so dizzy!'],
    dance: ['And around we go!', 'Hold hands!', 'Wheee!', 'One more time!'],
    carol: ['Fa la la la la!', 'La la laaa!', 'All together now!', 'Silent night...', 'Ahem. From the top!'],
    lighter: ['Let there be light!', 'One more lamp to go!', 'Good evening!'],
    ski: ['Wahoo!', 'Coming through!', 'Which one is the brake?', 'Pizza! Pizza!', 'Again!'],
    sled: ['Wheee!', 'Lean left!', 'Hold on tight!', 'Out of the way!'],
    jump: ['I can fly!', 'Geronimo!', 'Do not look down!', 'Ten out of ten!'],
    skate: ['Look, no hands!', 'Whoops!', 'Watch me spin!', 'I meant to do that!'],
    wait: ['Here it comes!', 'Is this the queue?', 'Window seat, please!', 'All aboard!', 'Two minutes late!'],
    play: ['Higher! Higher!', 'My turn!', 'Watch this!', 'Whoo!', 'Push me!', 'Again, again!'],
    fetch: ['Fetch!', 'Good dog!', 'Go get it!', 'Bring it back!', 'Who is a good dog?'],
    porter: [
      'Special delivery!',
      'Do not shake it!',
      'Is it for me?',
      'Heavy!',
      'No peeking!',
      'I cannot see a thing!',
    ],
    dog: ['Woof!', 'Woof woof!', 'Ball!', 'Again! Again!', '*wags*'],
    train: ['Choo choo!', 'All aboard!', 'Full steam ahead!'],
    sleigh: ['Ho ho ho!', 'Merry Christmas to all!', 'On, Dancer!'],
    shake: ['Whoa!', 'Earthquake!', 'Hold on!', 'Not again!', 'My hat!'],
    home: ['Come in, it is open!', 'Who is there?', 'Kettle is on!', 'Mind the step!', 'Coming!'],
    market: ['Hot chestnuts!', 'Fresh gingerbread!', 'Two for one!', 'Try one!'],
    ride: ['Whoo!', 'Yeah!', 'Again!', 'I can see my house!'],
    bath: ['Ahhh...', 'Five more minutes!', 'Lovely and warm!'],
    fire: ['Marshmallow?', 'Toasty!', 'Come and get warm!', 'Tell us a story!'],
    school: ['Shhh!', 'No homework!', 'Is it the holidays yet?'],
  },
  zh: {
    any: ['圣诞快乐！', '哇！', '耶！', '你好呀！', '好大的雪！', '太开心啦！'],
    walk: [
      '你好！',
      '今天真冷啊！',
      '小心路滑！',
      '好香，谁家在煮东西？',
      '吃了吗？',
      '节日快乐！',
      '围巾真好看！',
      '买年货去！',
    ],
    fight: ['打中啦！', '没打着！', '看招！', '哎哟，我的帽子！', '不算不算！', '快躲开！'],
    doors: ['有糖吃吗？', '下一家！', '等等我！', '有人在家吗？'],
    chase: ['来追我呀！', '抓到你了！', '再快点！', '头好晕！'],
    dance: ['转圈圈！', '手拉手！', '再来一次！', '一二三，跳！'],
    carol: ['啦啦啦！', '叮叮当，叮叮当！', '大家一起唱！', '平安夜……', '咳咳，重新来！'],
    lighter: ['点灯啦！', '还差一盏！', '晚上好！'],
    ski: ['呜呼！', '让一让！', '怎么刹车啊！', '再滑一次！'],
    sled: ['冲呀！', '往左往左！', '抓紧了！', '快让开！'],
    jump: ['我会飞啦！', '别往下看！', '满分！', '三，二，一！'],
    skate: ['看我转圈！', '哎呀！', '我是故意摔的！', '不用扶！'],
    wait: ['车来了！', '是在这里排队吗？', '我要靠窗！', '上车啦！', '晚点两分钟！'],
    play: ['再高一点！', '轮到我了！', '快看我！', '推我一把！', '还要玩！'],
    fetch: ['去捡！', '好狗狗！', '快去快去！', '叼回来！', '真乖！'],
    porter: ['送礼物啦！', '别摇！', '是给我的吗？', '好重呀！', '不许偷看！', '看不见路啦！'],
    dog: ['汪！', '汪汪！', '球球！', '再来再来！', '（摇尾巴）'],
    train: ['呜呜！', '上车啦！', '全速前进！'],
    sleigh: ['吼吼吼！', '圣诞快乐！', '驾！'],
    shake: ['哇啊！', '地震啦！', '抓稳了！', '又来了！', '我的帽子！'],
    home: ['请进，门没锁！', '谁呀？', '来喝杯热茶！', '来啦来啦！'],
    market: ['糖炒栗子！', '刚出炉的姜饼！', '买一送一！', '尝一个吧！'],
    ride: ['哇哦！', '好耶！', '再来一次！', '看到我家了！'],
    bath: ['好舒服……', '再泡五分钟！', '真暖和！'],
    fire: ['来颗棉花糖？', '好暖和！', '过来烤烤火！', '讲个故事吧！'],
    school: ['嘘！', '没有作业！', '放假了吗？'],
  },
  vi: {
    any: ['Giáng sinh vui vẻ!', 'Hú hú!', 'Yeah!', 'Xin chào!', 'Tuyết nhiều quá!', 'Vui ghê!'],
    walk: [
      'Chào nha!',
      'Lạnh ghê!',
      'Coi chừng trơn!',
      'Mùi gì thơm thế?',
      'Lâu quá không gặp!',
      'Noel vui vẻ!',
      'Khăn đẹp đấy!',
      'Đi mua quà đây!',
    ],
    fight: ['Trúng rồi!', 'Hụt rồi!', 'Đỡ nè!', 'Ui, cái mũ!', 'Ăn gian!', 'Núp mau!'],
    doors: ['Có kẹo không ạ?', 'Nhà tiếp theo!', 'Chờ với!', 'Có ai ở nhà không?'],
    chase: ['Đố bắt được!', 'Bắt được rồi!', 'Nhanh lên!', 'Chóng mặt quá!'],
    dance: ['Xoay nào!', 'Nắm tay nhau nào!', 'Thêm vòng nữa!', 'Hai, ba, nhảy!'],
    carol: ['Là lá la!', 'Đêm thánh vô cùng...', 'Cùng hát nào!', 'E hèm, hát lại nhé!'],
    lighter: ['Lên đèn thôi!', 'Còn một ngọn nữa!', 'Chào buổi tối!'],
    ski: ['Ú hu!', 'Tránh đường!', 'Phanh ở đâu vậy?', 'Trượt nữa đi!'],
    sled: ['Lao tới!', 'Nghiêng trái!', 'Bám chặt vào!', 'Tránh ra nào!'],
    jump: ['Bay nè!', 'Đừng nhìn xuống!', 'Mười điểm!', 'Ba, hai, một!'],
    skate: ['Coi xoay nè!', 'Úi!', 'Cố tình ngã đó!', 'Khỏi cần đỡ!'],
    wait: ['Tàu tới rồi!', 'Xếp hàng ở đây hả?', 'Cho ghế cửa sổ nhé!', 'Lên tàu thôi!', 'Trễ hai phút rồi!'],
    play: ['Cao nữa đi!', 'Tới lượt mình!', 'Nhìn nè!', 'Đẩy với!', 'Chơi nữa!'],
    fetch: ['Nhặt đi!', 'Giỏi quá!', 'Chạy lẹ lên!', 'Mang về đây!', 'Cún ngoan ghê!'],
    porter: ['Giao quà đây!', 'Đừng lắc nha!', 'Cho mình hả?', 'Nặng quá!', 'Cấm nhìn trộm!', 'Không thấy đường!'],
    dog: ['Gâu!', 'Gâu gâu!', 'Bóng! Bóng!', 'Ném nữa đi!', '(vẫy đuôi)'],
    train: ['Tu tu!', 'Xình xịch!', 'Lên tàu thôi!'],
    sleigh: ['Hô hô hô!', 'Giáng sinh an lành!', 'Bay nào!'],
    shake: ['Ối!', 'Động đất!', 'Bám chắc vào!', 'Lại nữa hả?', 'Cái mũ của tôi!'],
    home: ['Vào đi, cửa mở mà!', 'Ai đó?', 'Vào uống trà nóng nè!', 'Ra liền!'],
    market: ['Hạt dẻ nóng đây!', 'Bánh gừng mới ra lò!', 'Mua một tặng một!', 'Ăn thử đi!'],
    ride: ['Hú!', 'Đã quá!', 'Đi nữa đi!', 'Thấy nhà mình kìa!'],
    bath: ['Đã quá...', 'Năm phút nữa thôi!', 'Ấm ghê!'],
    fire: ['Ăn khoai nướng không?', 'Ấm quá!', 'Lại đây sưởi nè!', 'Kể chuyện đi!'],
    school: ['Suỵt!', 'Khỏi làm bài tập!', 'Nghỉ lễ chưa vậy?'],
  },
};
const LIKE: Record<string, string> = { lift: 'ski', cable: 'ski' },
  ALONE = new Set(['dog', 'train', 'sleigh', 'shake', 'home', 'market', 'bath', 'school', 'fire']),
  lately: string[] = [];
export function quip(does: string, l = lang) {
  // nothing anybody has said just now
  const k = LIKE[does] ?? does,
    all = (voice?.quips ?? QUIPS)[l],
    own = all[k];
  if (!own) return '';
  const from = !ALONE.has(k) && Math.random() < 0.25 ? all.any : own,
    fresh = from.filter((x) => !lately.includes(x)),
    s = (fresh.length ? fresh : from)[Math.floor(Math.random() * (fresh.length || from.length))];
  lately.push(s);
  if (lately.length > 12) lately.shift();
  return s;
}
export const canned = (town: Town, text: string) =>
  (Object.keys(LANGS) as Lang[]).some((l) => ideas(town, l).includes(text)); // thrown by the dice, in whatever language
