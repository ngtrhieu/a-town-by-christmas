// The editions of the game: what each one is called inside, where it is kept, and which of them a new game begins with.
// Christmas is the first. Its rules are in town.ts and its words in words.ts, where they have always been; A Village by Midnight has files of its own.
import { LATEST, VILLAGE } from './town.ts';

export interface Edition {
  id: 'christmas' | 'village';
  rules: number; // the edition number that a new one is made with, in town.ts
  finale: string; // the wonder that comes with the last build
  slot: string; // what comes after the names of what is kept on this device
  year: string; // on the postmark, whatever year it is opened in
  hour: string;
}
export const CHRISTMAS: Edition = {
  id: 'christmas',
  rules: LATEST,
  finale: 'sleigh',
  slot: '',
  year: '2026',
  hour: '',
};
export const TET: Edition = {
  id: 'village',
  rules: VILLAGE,
  finale: 'vmidnight',
  slot: '.village',
  year: '2027',
  hour: '00:00',
};
export const EDITIONS = [CHRISTMAS, TET];
export const editionOf = (town: { edition: number }) => (town.edition === VILLAGE ? TET : CHRISTMAS);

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
// The edition that a new game begins with.
export const front = (): Edition => (trying() ? TET : CHRISTMAS);
