// The dice: they write the card, for whoever does not know what to say.
import { pictures } from './card.ts';
import { lang, canned, ideas, ways } from './words.ts';
import { $, play, game } from './game.ts';
import { ink, turn, post } from './postcard.ts';
import type { Town } from './town.ts';

type Deck = string[] & { set?: string; of?: Town; thrown?: string[] };
let deck: Deck = [];
function another(own: string): string {
  // something else to say, and nothing twice until all of it has been said
  const all = ideas(game.town),
    set = `${game.town.name} ${lang}`;
  if (!deck.length || deck.set !== set) {
    deck = [
      ...deck.filter((x) => deck.of === game.town && !deck.thrown!.includes(x)),
      ...ideas(game.town).sort(() => Math.random() - 0.5),
    ];
    Object.assign(deck, { set, of: game.town, thrown: all });
  }
  if (own && !canned(game.town, own) && !deck.includes(own)) deck.splice(-2, 0, own); // what you wrote yourself comes round again
  const next = deck.pop()!;
  return next === own ? (deck.pop() ?? all.find((x) => x !== own)!) : next;
}
export function deal() {
  // nobody has to start from an empty card: the dice go first
  if (game.dealt || game.gift) return;
  const all = ways(game.town);
  game.dealt = { name: game.town.name, msg: another(''), way: all[Math.floor(Math.random() * all.length)] };
  game.message.msg ||= game.dealt.msg;
  game.message.way ||= game.dealt.way;
}
export function redeal() {
  // the town has another name now, and so it has in what the dice wrote
  if (!game.dealt) return;
  for (const k of ['msg', 'way'] as const)
    if (game.message[k] === game.dealt[k])
      game.message[k] = game.dealt[k] = game.dealt[k].replaceAll(game.dealt.name, game.town.name);
  game.dealt.name = game.town.name;
}
export function readdress() {
  deal();
  play('page', 0.5);
  const all = ways(game.town),
    next = all[(all.indexOf($('way').value.trim()) + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length];
  $('way').value = game.dealt!.way = next;
  ink();
  post('');
} // the small seal: another way to get there
export function reshuffle() {
  // the seal: another picture on the front, other words on the back
  play('page', 0.6);
  if (game.face === 'front') {
    const n = pictures(game.town);
    let k = game.message.pic;
    while (k === game.message.pic) k = Math.floor(Math.random() * n);
    game.message.pic = k;
    game.turned = true;
    post('');
    turn('front');
    return;
  }
  deal();
  $('msg').value = game.dealt!.msg = another($('msg').value.trim());
  ink();
  post('');
}
