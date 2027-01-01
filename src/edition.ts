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

// Which edition the main page opens. tools/build.mjs writes it on the page: the village on a Vercel preview, and Christmas everywhere else, until
// the day the village is launched (#42). `?edition=` asks for either of them by name.
const page = typeof document !== 'undefined' && !!document.documentElement;
export function front(): Edition {
  if (!page) return CHRISTMAS;
  const asked = new URLSearchParams(location.search).get('edition');
  return EDITIONS.find((e) => e.id === (asked ?? document.documentElement.dataset?.front)) ?? CHRISTMAS;
}
// Whether anybody here can have met the village: until it is launched, its half of the binder is not to be seen on the live site.
export const both = () => front() === TET || (page && !!document.documentElement.dataset?.front);
