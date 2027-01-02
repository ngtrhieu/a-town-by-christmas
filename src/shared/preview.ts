// Only on a Vercel preview: tools/build.mjs leaves this file out of every other build, so it never reaches players.
// A tab at the edge of the screen. It forgets the finished tutorials, to go through them again on a phone, and it has the only switch there is for
// A Village by Midnight, which is not finished (trying.ts). For whoever tests the game, so in English only.
import { TUTORIALS, forget, knows } from './learned.ts';
import type { Tutorial } from './learned.ts';
import { forget as leave, save } from './keep.ts';
import { here, reopen } from './about.ts';
import { game } from './game.ts';
import { trying, tryVillage } from './trying.ts';
import { Town, dream } from './town.ts';

const box = document.createElement('details');
box.id = 'preview';
box.innerHTML = `<style>
#preview { position: fixed; z-index: 99; left: 0; top: 42%; max-width: 230px; border-radius: 0 10px 10px 0; background: #14262bee; color: #fff; font: 14px/1.4 system-ui, sans-serif; }
#preview summary { padding: 12px 8px; font-size: 12px; cursor: pointer; list-style: none; }
#preview summary::-webkit-details-marker { display: none; }
#preview div { padding: 0 10px 10px; }
#preview p { margin: 0 0 8px; }
#preview hr { margin: 12px 0 4px; border: 0; border-top: 1px solid #fff5; }
#preview[open] { max-height: 56vh; overflow-y: auto; }
#preview button { display: block; width: 100%; min-height: 44px; margin-top: 8px; padding: 6px 10px; border: 0; border-radius: 8px; background: #fff; color: #14262b; font: inherit; }
</style>
<summary>Test</summary>
<div><p></p><button type="button">Clear tutorials</button><button type="button">Clear tutorials and my town</button><hr><button type="button" data-play></button><button type="button" data-skip="6">Build three days (or hours) for me</button><button type="button" data-skip="99">Show one that is finished</button></div>`;
const [tutorials, both] = box.querySelectorAll('button');
box.ontoggle = () => {
  // there is no town yet while the village is on its way
  box.querySelector('p')!.textContent = (Object.keys(TUTORIALS) as Tutorial[])
    .filter((what) => !what.includes('.') || Object.values(game.town?.holiday.lessons ?? {}).includes(what))
    .map((what) => `${knows(what) ? '✓' : '✗'} ${what}`)
    .join('  ');
};
tutorials.onclick = () => {
  forget();
  location.reload();
};
both.onclick = () => {
  forget();
  leave();
  location.reload();
};
const other = box.querySelector<HTMLElement>('[data-play]')!;
const on = trying();
other.textContent = on ? 'Back to A Town by Christmas' : 'Try A Village by Midnight';
other.onclick = () => {
  tryVillage(!on);
  if (!on && location.hash.startsWith('#z='))
    location.reload(); // a village that was sent, and could not be opened until now
  else location.href = location.pathname + location.search; // without any link that was opened
};
for (const b of box.querySelectorAll<HTMLElement>('[data-skip]'))
  b.onclick = () => {
    if (!game.town) return; // the village is still on its way
    // Anything that can be built, anywhere that it can: a place to look around from, and not a town anybody would be proud of.
    const all = +b.dataset.skip! > 48,
      seed = Math.floor(Math.random() * 65536),
      own = game.gift ? new Town(seed, [], here().latest) : game.town,
      town = all ? dream(seed, own.edition) : own;
    for (let k = all ? 0 : +b.dataset.skip!; k > 0 && !town.done;) {
      const cell = Math.floor(Math.random() * town.cells.length),
        mat = Math.floor(Math.random() * 5);
      if (town.place(cell, mat)) k--;
    }
    save(town, { to: '', from: '', msg: '' }, false);
    reopen(here());
  };
document.body.append(box);
