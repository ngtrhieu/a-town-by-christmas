// The editions of the game: what each one is called inside, where it is kept, and which of them a new game begins with.
// Christmas is the first. Its rules are in town.ts and its words in words.ts, where they have always been; A Village by Midnight has files of its own, in editions/village/.
import { LATEST, VILLAGE } from './town.ts';
import { trying, tryVillage } from './trying.ts';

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

// Whether the village is being tried is asked before anything else is fetched, so it has a file of its own.
export { trying, tryVillage };
// The edition that a new game begins with.
export const front = (): Edition => (trying() ? TET : CHRISTMAS);
