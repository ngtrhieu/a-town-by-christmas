// A Village by Midnight is not finished, and no player is to meet it. Trying it takes both of these: a page that tools/build.mjs marked as one for
// testing, which only a Vercel preview is, and the button in the "Test" panel there (preview.ts). Everything that comes with the village asks here
// first: its links, its half of the binder, playing offline, and the year on the postmark. Without it the game is the one that is live.
const SWITCH = 'atbc.village';
// It is asked once for each time the page is opened, so that a press of the button in another tab does not bring a village to a page that has not fetched one.
let tried: boolean | undefined;
export const trying = () => (tried ??= switched());
function switched(): boolean {
  if (typeof document === 'undefined' || document.documentElement?.dataset?.testing === undefined) return false;
  try {
    return localStorage.getItem(SWITCH) === 'on';
  } catch {
    return false;
  }
}
export function tryVillage(on: boolean) {
  try {
    if (on) localStorage.setItem(SWITCH, 'on');
    else localStorage.removeItem(SWITCH);
  } catch {
    /* then it cannot be tried here */
  }
}
