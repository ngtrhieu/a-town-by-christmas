// Only on a Vercel preview: tools/build.mjs leaves this file out of every other build, so it never reaches players.
// A tab at the edge of the screen that forgets the finished tutorials, to go through them again on a phone. For whoever tests the game, so in English only.
import { TUTORIALS, forget, knows } from './learned.ts';
import type { Tutorial } from './learned.ts';
import { forget as leave } from './keep.ts';

const box = document.createElement('details');
box.id = 'preview';
box.innerHTML = `<style>
#preview { position: fixed; z-index: 99; left: 0; top: 42%; max-width: 230px; border-radius: 0 10px 10px 0; background: #14262bee; color: #fff; font: 14px/1.4 system-ui, sans-serif; }
#preview summary { padding: 12px 8px; font-size: 12px; cursor: pointer; list-style: none; }
#preview summary::-webkit-details-marker { display: none; }
#preview div { padding: 0 10px 10px; }
#preview p { margin: 0 0 8px; }
#preview button { display: block; width: 100%; min-height: 44px; margin-top: 8px; padding: 6px 10px; border: 0; border-radius: 8px; background: #fff; color: #14262b; font: inherit; }
</style>
<summary>Test</summary>
<div><p></p><button type="button">Clear tutorials</button><button type="button">Clear tutorials and my town</button></div>`;
const [tutorials, both] = box.querySelectorAll('button');
box.ontoggle = () => {
  box.querySelector('p')!.textContent = (Object.keys(TUTORIALS) as Tutorial[])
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
document.body.append(box);
