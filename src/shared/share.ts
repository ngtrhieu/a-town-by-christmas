// The link: making it, and handing it to whoever is to send it.
import { encode } from './link.ts';
import { t, lang, ways, CODES, opening } from './words.ts';
import { taught } from './lessons.ts';
import { finished } from './learned.ts';
import { $, play, still, game, beat } from './game.ts';
import { coach } from './lessons.ts';
import { pick } from './hold.ts';
import { ink, post } from './postcard.ts';
import { snack } from './screen.ts';
import { deal } from './dice.ts';

type How = 'shared' | 'kept' | 'copied' | 'bar'; // what became of a link
// The link: into the phone's own share sheet, or onto the clipboard. Browsers only allow either in the same moment as a tap.
function link(): () => Promise<How> {
  const url =
      `${location.origin}${location.pathname}?lang=${CODES[lang]}` +
      encode(game.town, {
        ...game.message,
        way: game.message.way || ways(game.town)[0],
        msg: game.message.msg || (lang === 'en' ? '' : opening()),
      }),
    bar = (): How => {
      history.replaceState(null, '', url);
      return 'bar';
    };
  if (navigator.share && matchMedia('(pointer: coarse)').matches)
    return () =>
      navigator
        .share({
          title: t('A town for you'),
          text: t(game.message.from ? '{from} built you a town: {town}' : 'Somebody built you a town: {town}', {
            from: game.message.from,
            town: game.town.name,
          }),
          url,
        })
        .then(
          (): How => 'shared',
          (e): How =>
            e.name === 'AbortError' ? 'kept' : e.name === 'NotAllowedError' && !game.posted ? 'kept' : bar(),
        );
  const copied = Promise.resolve(navigator.clipboard?.writeText(url)).then(
    () => !!navigator.clipboard,
    () => false,
  );
  return () => copied.then((ok) => (ok ? 'copied' : bar()));
}
const NOTES = {
  shared: 'Posted! Tap the stamp to share it again.',
  kept: 'Stamped! Tap the stamp again to share it.',
  copied: 'Posted! The link is copied.',
  bar: 'Posted! Copy the link from the address bar.',
};
export function offerShare() {
  // the first time, the card comes up with its lessons, so that there is a chance to sign it; after that it simply goes
  if (game.taught.write || game.message.from) share();
  else pick('card');
}
async function share() {
  // from the last screen: the card as it is now, and stamped if it was not
  const ours = game.town,
    hand = (deal(), link());
  if (!game.posted) play('thup', 1);
  const how = await hand();
  if (game.town !== ours) return;
  post(NOTES[how]);
  snack(how);
}
async function send() {
  const w = $('write').classList,
    ours = game.town;
  if (w.contains('landing')) return;
  if (coach.on && $('to').value.trim() && $('from').value.trim()) finished(taught('postcard')); // the stamp is its last lesson, and may be there before the others are ticked off
  coach.stop(true);
  ink();
  const hand = link();
  if (!game.posted) {
    const mine = ++game.posting;
    w.add('stuck', 'landing');
    play('page', 0.7);
    await beat(430);
    if (mine !== game.posting) return;
    play('clank', 0.35);
    await beat(170);
    if (mine !== game.posting) return;
    w.add('posted');
    await beat(200);
    play('thup', 1);
    if (!still) navigator.vibrate?.(30);
    await beat(300);
    if (mine !== game.posting) return;
  }
  const how = await hand();
  if (game.town !== ours) return;
  post(NOTES[how]);
  snack(how);
}

export function setUpShare() {
  $('postage').onclick = send;
}
