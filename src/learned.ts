// Which of the three tutorials somebody has finished, kept on this device so that nobody is taught the same thing in every town.
// Where nothing can be stored, it is only remembered until the page is loaded again.

// Raise a number and everybody is taught that whole tutorial again. Do so only when what a lesson asks the player to do has changed:
// not for new wording, and not for a better translation.
// The camera is the same in every edition. Building and the postcard are taught again in the village, where there are other things to build and to write.
export const TUTORIALS = { camera: 1, build: 1, postcard: 1, 'build.village': 1, 'postcard.village': 1 };
export type Tutorial = keyof typeof TUTORIALS;
export const AWAY = 30 * 24 * 60 * 60 * 1000; // away for this long, and it is all forgotten

type Learned = Partial<Record<Tutorial, number>> & { at: number }; // the version of each that was finished, and when the game was last opened
const KEY = 'atbc.learned',
  NAMES = Object.keys(TUTORIALS) as Tutorial[];
let mine: Learned = { at: 0 };

function load(): Partial<Learned> | null {
  try {
    return JSON.parse(localStorage.getItem(KEY)!);
  } catch {
    return null; // nothing can be read, or not by us
  }
}
// Another tab may have finished one since, and what could not be saved is still known here.
function gather(now: number) {
  const next: Learned = { at: now };
  for (const was of [load(), mine])
    if (typeof was?.at === 'number' && now - was.at < AWAY)
      for (const t of NAMES) if (was[t] === TUTORIALS[t]) next[t] = TUTORIALS[t];
  mine = next;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(mine));
  } catch {
    /* private window, or full: then it is known until the page is loaded again */
  }
}
export function visit(now = Date.now()) {
  gather(now);
  save();
} // whenever the game is opened, or comes back into view
export function finished(what: Tutorial, now = Date.now()) {
  gather(now);
  mine[what] = TUTORIALS[what];
  save();
}
export function forget() {
  mine = { at: 0 };
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* then there was nothing */
  }
}
export const knows = (what: Tutorial) => mine[what] === TUTORIALS[what];
