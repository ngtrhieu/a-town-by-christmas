// What an edition of the game is made of. Everything that differs between Christmas and another holiday is asked of this, and nothing in shared/ knows
// which one it is talking to: each edition fills it in, in its own index.ts, and puts itself on the list with `register`. A page has one of them.
// What has to be known about the others as well is in about.ts.
import { arrive, here } from './about.ts';
import type { About } from './about.ts';
import type { Grid, Rand, V2 } from './grid.ts';
import type { Act, Actor, Life } from './life.ts';
import type { Tutorial } from './learned.ts';
import type { Builder } from './mesh.ts';
import type { Ctx, Side } from './models.ts';
import type { Shot } from './photo.ts';
import type { Light } from './render.ts';
import type { Tune } from './song.ts';
import type { Survey, Tap, Thing, Town, Wonder } from './town.ts';
import type { Lang, Vars, Voice } from './words.ts';
import type { World } from './world.ts';

export type Line = [key: string, vars: Vars]; // something to say, and what fills its blanks
// Open plots that are played on.
export interface Grounds {
  play: V2[];
  fetch: V2[];
  clear: Set<number>;
} // a plot and the side the house is on, two plots, and which plots to clear
export type Hints = Record<number, string | ((land: Town['land']) => string)>; // by how many builds there are

export interface Edition extends About {
  finale: string; // the wonder that comes with the last build
  way: string; // the address on a card that was written without one
  rules: Rules;
  voice: Voice; // what it says, before what words.ts has for every edition
  hints: Hints;
  lessons: { build: Tutorial; postcard: Tutorial };
  clock: Clock;
  tune: Tune;
  card: CardLook;
  scene: Scene;
  photos?: Photos;
  // Who is about: each of them by a name that stays the same for as long as it has the same thing to do. `roads` is where people walk: what is taken is not.
  populate(life: Life, town: Town, add: (key: string, make: () => Act) => void, roads: boolean[]): void;
}

// What is built of what, and what comes of it. What a link opens depends on this, so see "Links already sent" in AGENTS.md.
export interface Rules {
  wonders: Wonder[];
  after(town: Town, cell: number, mat: number): Thing | null; // what a plot would become, or null if it cannot take any more
  why(town: Town, cell: number, mat: number): string | null; // why something may not be built here, in words for the builder
  survey(town: Town): Survey; // the town as a whole: what each plot looks like next to its neighbours
  population(town: Town): number;
  numbered: boolean; // whether each thing remembers how many of the same had been built before it
  // The name it is born with is a number in the link, below `names`.
  names: number;
  call(x: number, lang: number): number; // one of them, for x from 0 to 1
  recall(x: number, was: number, lang: number): number; // another one
  syllables(called: number): string[]; // in two lines
  nameOf(called: number): string;
  // For a town nobody planned: what is sure to be built there, the first of it after `start` builds and then one in every so many.
  plan(town: Town, sketch: Sketch): { start: number; every: number };
}
export interface Sketch {
  r: Rand;
  grid: Grid;
  line: number[]; // plots to leave alone: the track, to begin with
  halt: number; // where it stops
  todo: Tap[]; // in this order
}
// The days, or the hours, and how they are told.
export interface Clock {
  date(town: Town, playing: boolean): Line;
  left(more: number): Line; // how many builds are left, in the corner
  brief(more: number): Line; // and as it floats up after one
  light(town: Town): number; // how far the light has come, from 0 to 1, while it is being built
  dark(town: Town): boolean; // behind the words on the page
  lamps(town: Town): number; // how many are lit on the stand
}
// The colours of the big letters on the card.
export interface CardLook {
  snow: boolean; // on top of them
  back: string;
  rays: string;
  flecks: string; // red, green and blue
  edge: string;
  word: string;
}
// How its stamps are photographed.
export interface Photos {
  first: string[]; // the wonders that are photographed before the others, in this order
  poses: Record<string, Pose>; // those that are more than something standing on a plot
  hold?(world: World): () => void; // for as long as a picture takes, and how to let go again
}
export interface Pose {
  sky?: boolean; // up in the air, and not on its plot
  rails?: boolean; // the track is part of it
  plain?: boolean; // one that nothing was added to, if there is one
  sparks?: boolean; // with what is flying about
  who?: string[]; // whom it is about
  near?: boolean; // only those of them who are beside it
  home?: boolean; // and the plot as well
  times?: number[]; // moments to try, each of them put in the globe by `at`
  at?(world: World, time: number): void;
  from?(m: number[], out: number): Partial<Shot>; // where to stand, for what stands like this and is out there
  worse?(m: number[]): number; // how much is wrong with it there
}
// The globe, and what is around the town in it.
export interface Scene {
  light(dusk: number): Light;
  starry(light: Light | undefined, dusk: number): boolean; // dark enough for a shooting star
  moon: boolean; // without one there are more stars to see, and more of them fall
  flurries: boolean; // whether it may snow, and the northern lights may visit
  petals: number[][] | null; // what falls instead of snow
  field: boolean; // the ground: a field rather than snow
  dust: number[]; // what comes off a roof that is touched
  fireworks?(town: Town): V2 | null; // over where, if nobody built any
  rim(b: Builder, r: Rand, x: number, z: number, y: number, full: boolean, size: number): void; // what grows around the edge
  bulb(b: Builder, lit: boolean, i: number): void; // on the stand
  tracks(b: Builder, town: Town): void;
  beside(town: Town, plot: number): unknown; // what the track there looks different for: when it changes, all of it is laid again
  car?(i: number, express: boolean): [key: string, draw: (b: Builder) => void]; // the engine, and then what it pulls
  grounds(town: Town, was: Grounds | null, lanes: V2[]): Grounds; // open plots that are played on
  woods: boolean; // whether the forest creeps in on plots that stay empty
  aim?(town: Town, plot: number): V2 | null; // what a thing on the hill looks towards, when it is not simply the valley
  runs?(town: Town): V2[][]; // ways down the mountain that have to stay clear
  others?(world: World, town: Town): Actor[]; // who is about and is not a person in the street
  trail?(world: World): void; // what one of them leaves in the air, at every step
  crowd: number; // people in the street for every home
  folk(k: number): [key: string, draw: (b: Builder) => void];
  patches?(town: Town): (x: number, z: number) => number; // where the ground makes way for what is cut into it, and how far
  cut?(kind: string | undefined): boolean; // whether this is what is cut into a hill
  side?(town: Town, plot: number, side: number): Partial<Side>; // what else a model is told of its neighbour
  borders?(b: Builder, ctx: Ctx, here: string, seed: number): void; // what two neighbours share
}

export const EDITIONS: Edition[] = []; // those whose files are here: one on a page, more only in the tests
const ruled = new Map<number, Edition>();
export function register(edition: Edition) {
  EDITIONS.push(edition);
  arrive(edition);
  for (const rules of Object.values(edition.letters)) ruled.set(rules, edition);
}
export function editionOf({ edition }: { edition: number }): Edition {
  const found = ruled.get(edition);
  if (!found) throw new Error(`nobody has the rules of edition ${edition}: its index.ts is not on the page`);
  return found;
}
export const playing = (): Edition | undefined => EDITIONS.find((e) => e.id === here()?.id); // the one this page is for, once it is here
export const wonder = (id: string) => {
  for (const { rules } of EDITIONS) for (const w of rules.wonders) if (w.id === id) return w;
};
export const tongue = (lang: Lang) => ['en', 'zh', 'vi'].indexOf(lang); // the language a town was named in, as a number
