// The postcard in your hand: both sides of it, what is written on it, and its stamp.
import { Pinch } from './pinch.ts';
import { brush, drawBack, drawStamp, postmark, hand } from './card.ts';
import { t, say, put, lang, ways, OPENING, DEFAULT_MSG, DEFAULT_WAY } from './words.ts';
import { $, play, still, gfx, world, game, whose } from './game.ts';
import { view, eye } from './camera.ts';
import { front } from './pictures.ts';
import { deal, readdress, reshuffle } from './dice.ts';

export function openCard() {
  // yours lands ready to be written on; one that came by post can only be read
  const came = !!game.gift;
  deal();
  $('card').classList.toggle('received', came);
  view.want = 1;
  for (const k of ['to', 'from', 'msg', 'way'] as const) {
    $(k).value = game.message[k] ?? DEFAULT_WAY;
    $(k).disabled = came;
  }
  backside();
  if (!came) {
    ink();
    post(game.posted);
  }
  if (came)
    brush(game.message)?.then(
      (more) => more && game.gift && game.held === 'card' && drawBack($('back'), whose(), game.message, game.stamps),
    ); // still on its way when the card was picked up
  turn('front');
  setTimeout(() => game.held === 'card' && game.face === 'front' && !game.turned && turn('back'), came ? 1900 : 900);
  game.turned = false;
}
export function backside() {
  // everything on it that is printed, which goes with the language, and not what is written
  const came = !!game.gift;
  $('way').placeholder = ways(game.town)[0];
  $('msg').placeholder = OPENING[lang];
  drawBack($('back'), whose(), game.message, game.stamps, !came);
  if (!came) postage();
  if (came)
    put(
      $('back'),
      'To {to}, {way}. {msg} {from}',
      {
        to: game.message.to || say('you'),
        way: (game.message.way || DEFAULT_WAY).replace('\n', ', '),
        msg: game.message.msg || DEFAULT_MSG,
        from: game.message.from,
      },
      'aria-label',
    );
  else put($('back'), 'The back of the card', null, 'aria-label');
}
export const WRITE = 'Your postcard is on the table. Tap it to write it and share it.';
export function ink() {
  // what is written, and how small it has to be to fit
  game.message = {
    ...game.message,
    to: $('to').value.trim(),
    from: $('from').value.trim(),
    msg: $('msg').value.trim(),
    way: $('way').value.trim() || ways(game.town)[0],
  };
  const size: Record<string, unknown> = hand({ ...game.message, msg: game.message.msg || OPENING[lang] });
  for (const k of ['to', 'from', 'msg', 'way'])
    $('write').style.setProperty(`--${k}`, ((size[k] as number) / 18) as unknown as string);
  brush(game.message)?.then((more) => more && game.held === 'card' && !game.gift && ink());
}
export function turn(next: string) {
  const over = next !== game.face;
  if (over) {
    play('page', 0.6);
    loupe.reset();
  }
  const was = document.activeElement?.closest?.('.side');
  game.face = next;
  const f = front(game.message.pic);
  f.src ??= f.toDataURL('image/jpeg', 0.92);
  $('front').src = f.src;
  put($('front'), 'Greetings from {town}', { town: whose().name }, 'alt');
  gfx.draw(world.scene({ yaw: eye().yaw }), eye()); // the pictures were taken on the visible canvas, so put the view back
  const back = next === 'back';
  $('leaf').classList.toggle('over', back);
  $('picture').inert = back;
  $('write').inert = !back;
  if (was && over && game.held === 'card') $(back ? 'write' : 'picture').focus({ preventScroll: true }); // Tab goes on from the top of this side
}
function postage() {
  // the stamp and its postmark lie on the card, so that one can be tapped and the other can land
  const s = $('postage').firstChild as HTMLCanvasElement,
    m = $('mark');
  s.width = 300;
  s.height = 372;
  if (game.stamps[0]) drawStamp(s.getContext('2d')!, game.stamps[0].pic, 16, 16, 268, 340, t('NOËL 24'));
  m.width = 560;
  m.height = 260;
  postmark(m.getContext('2d')!, 420, 130, 104, game.town.name);
}
// Before it is posted the corner is empty. A tap sticks the stamp on, the postmark comes down on it, and only then is there a link to send.
export function post(note: string) {
  game.posted = note;
  game.posting++;
  for (const k of ['stuck', 'posted']) $('write').classList.toggle(k, !!note);
  $('write').classList.remove('landing');
  put($('pencil'), note);
  if (!game.gift) put($('cue'), note ? 'Your postcard is stamped and ready to go.' : WRITE);
  put($('postage'), note ? 'Share the link again' : 'Stamp it and post it: makes a link to send', null, 'aria-label');
}
// Two fingers bring the card closer, by making it larger rather than stretching it, so that the writing stays sharp. Not while somebody is writing: it is close already.
export const loupe = new Pinch($('card'), {
  thing: () => ($('card').dataset.near || $('card').classList.contains('down') ? null : $('flip')),
  show: (el, z, x, y, b, now) => {
    const s = el.style,
      whole = z === 1;
    if (whole && !now && !still) {
      const was = el.getBoundingClientRect();
      el.animate(
        [
          { translate: `${was.x + was.width / 2 - b.x}px ${was.y + was.height / 2 - b.y}px`, scale: was.width / b.w },
          { translate: '0 0', scale: 1 },
        ],
        { duration: 280, easing: 'ease-out' },
      );
    }
    s.transition = whole ? '' : 'none';
    s.width = whole ? '' : `${b.w * z}px`;
    s.margin = whole ? '' : `${(-b.h * (z - 1)) / 2}px ${(-b.w * (z - 1)) / 2}px`;
    s.translate = whole ? '' : `${x}px ${y}px`;
    $('card').classList.toggle('close', !whole);
  },
});
// The keyboard may push the page up without telling the page so: what is left to see begins `seen` from the top.
const peep = () => {
  const v = globalThis.visualViewport;
  if (v && v.scale < 1.01) $('card').style.setProperty('--seen', `${v.offsetTop}px`);
};

export function setUpPostcard() {
  $('leaf').onclick = (e) => {
    if ((e.target as Element).closest('.tick')) {
      (document.activeElement as HTMLElement | null)?.blur();
      delete $('card').dataset.near;
    } else if ((e.target as Element).closest('.seal')) {
      if (!still)
        (e.target as Element)
          .closest('.seal')!
          .animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 450, easing: 'ease-out' });
      if ((e.target as Element).closest('.small')) readdress();
      else reshuffle();
    } else if ((e.target as Element).closest('.corner') || (e.target as Element).closest('#picture') || game.gift) {
      game.turned = true;
      turn(game.face === 'back' ? 'front' : 'back');
    }
  };
  for (const k of ['gesturestart', 'touchmove'])
    document.addEventListener(
      k,
      (e) => {
        if (game.held && (k !== 'touchmove' || (e as TouchEvent).touches.length > 1) && e.cancelable)
          e.preventDefault();
      },
      { passive: false },
    ); // or else Safari zooms the whole page
  for (const k of ['resize', 'scroll']) globalThis.visualViewport?.addEventListener(k, peep);
  $('card').addEventListener('mousedown', (e) => {
    if ((e.target as Element).closest('.tools')) e.preventDefault();
  }); // the die and the tick leave the keyboard where it is
  $('write').addEventListener('focusin', (e) => {
    if ((e.target as Element).matches('input, textarea')) {
      loupe.reset(true);
      $('card').dataset.near = (e.target as Element).id;
    }
  });
  $('write').addEventListener('focusout', (e) => {
    if (!(e.relatedTarget as Element | null)?.closest('#write input, #write textarea, .tools'))
      delete $('card').dataset.near;
  });
  $('write').oninput = () => {
    ink();
    if (game.posted || $('write').classList.contains('landing')) post('');
  };
  $('write').onsubmit = (e) => e.preventDefault();
}
