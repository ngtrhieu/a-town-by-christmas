// What every part of the game shares: the page, the globe that is drawn on it, and where the game is now.
// It imports none of the other parts that share it, so all of them can start from here.
import { play as sound } from './sounds.ts';
import type { openLink } from './link.ts';
import { DAYS } from './town.ts';
import * as song from './song.ts';
import { editionOf } from './edition.ts';
import { voiced, speak, lang } from './words.ts';
import type { Renderer, Camera } from './render.ts';
import type { World } from './world.ts';
import type { Town, Tap } from './town.ts';
import type { Card } from './link.ts';
import type { CheerMemo } from './cheer.ts';

// What the page is made of: every id in index.html that is not just an HTMLElement.
interface Ids {
  globe: HTMLCanvasElement;
  logo: HTMLCanvasElement;
  cover: HTMLCanvasElement;
  back: HTMLCanvasElement;
  mark: HTMLCanvasElement;
  front: HTMLImageElement;
  begin: HTMLButtonElement;
  undo: HTMLButtonElement;
  motion: HTMLButtonElement;
  binder: HTMLDialogElement;
  naming: HTMLDialogElement;
  restart: HTMLDialogElement;
  card: HTMLDialogElement;
  called: HTMLInputElement;
  to: HTMLInputElement;
  from: HTMLInputElement;
  way: HTMLTextAreaElement;
  msg: HTMLTextAreaElement;
  write: HTMLFormElement;
}
export type State = 'title' | 'shaken' | 'play' | 'moment' | 'finale' | 'replay' | 'card';
export type Point = [x: number, y: number];
export type Held = 'card' | 'binder';
export type Message = Card & { pic: number };
export interface Post {
  id: string;
  pic: HTMLCanvasElement;
} // a stamp that lies on the card
export type Dealt = { name: string; msg: string; way: string };
export interface Show {
  at: number;
  bar: number;
  build: Tap[] | null;
  then?: () => void;
}
export interface Taught {
  look?: boolean;
  build?: boolean;
  pick?: boolean;
  write?: boolean; // the card has been up for as long as its lessons take to begin
  card?: boolean;
}

export const $ = <K extends string>(id: K) => document.getElementById(id) as K extends keyof Ids ? Ids[K] : HTMLElement;
export const play = (...a: Parameters<typeof sound>) => song.soon(() => sound(...a));
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canvas = $('globe');
export const wide = () => innerWidth > 760 && innerWidth > innerHeight;
export const low = () => innerHeight < 740; // a short phone: a smaller globe leaves the table free
export const beat = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms));

// What is kept on this device: each under its own name, and nothing at all where nothing can be stored.
export const store = {
  get<T>(k: string, d: T): T {
    try {
      return JSON.parse(localStorage.getItem('atbc.' + k)!) ?? d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem('atbc.' + k, JSON.stringify(v));
      return true;
    } catch {
      return false; /* private window, or full */
    }
  },
};

// The globe itself: page.ts puts it here once, before anything else happens.
export let gfx: Renderer, world: World;
export function stand(renderer: Renderer, globe: World) {
  gfx = renderer;
  world = globe;
}

// Everything here is changed by more than one part of the game. What only one part changes stays in its own file.
interface Game {
  state: State;
  town: Town;
  mat: number; // what is in your hand to build with, or -1
  gift: ReturnType<typeof openLink>['gift']; // what came by post, while it is on the stand
  lost: ReturnType<typeof openLink>['lost']; // a link that could not be read
  sent: Town | null; // the whole town that came by post, whatever stage of rebuilding this one is at
  cam: Camera | null; // the eye, as of the last frame
  held: Held | null;
  show: Show | null; // the town playing its arrangement, or building itself
  moment: { t: number; next: number; yaw: number; pitch: number } | null; // the turn under the fireworks
  // the pictures
  film: string[]; // still to be taken, one at a time, between two frames: a whole town of them at once is more than a phone can take
  after: (() => void) | null; // what happens when the last of them is
  stamps: Post[];
  pics: Record<string, HTMLCanvasElement>;
  fronts: Record<number, HTMLCanvasElement & { src?: string }>;
  // the postcard
  message: Message;
  face: string;
  turned: boolean; // by hand, so it does not turn by itself
  posted: string;
  posting: number;
  dealt: Dealt | null; // what the dice wrote last, and for a town of which name
  // what has been said in this town
  taught: Taught;
  told: string; // who has said that there are two builds a day
  cheered: CheerMemo;
}
let town: Town = undefined!; // page.ts puts one on the stand before the first frame
// The page, its words and its music are those of whatever edition the town on the stand belongs to.
export const turned: { then: (() => void) | null } = { then: null }; // what is drawn rather than written, in language.ts
export function stage(next: Town) {
  const { id, tune, voice } = editionOf(next);
  document.body.dataset.edition = id;
  song.tune(tune);
  if (!voiced(voice)) return;
  speak(lang);
  turned.then?.();
}
export const game: Game = {
  state: 'title',
  get town() {
    return town;
  },
  set town(next) {
    town = next;
    stage(next);
  },
  mat: 0,
  gift: null, // page.ts opens the link, once every edition it needs is here
  lost: false,
  sent: null,
  cam: null,
  held: null,
  show: null,
  moment: null,
  film: [],
  after: null,
  stamps: [],
  pics: {},
  fronts: {},
  message: { to: '', from: '', msg: '', pic: 0 },
  face: 'front',
  turned: false,
  posted: '',
  posting: 0,
  dealt: null,
  taught: {},
  told: '',
  cheered: {},
};
export const whose = () => (game.gift ? game.sent! : game.town);
export const left = () => DAYS * game.town.per - game.town.taps.length; // builds
