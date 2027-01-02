// What the page says while the files of its edition are on their way, and when they don't get here: boot.ts asks for it, and nothing else of the game may be
// there yet. What index.html says stays as it is underneath, for page.ts to find.
import { home, here, reopen } from './about.ts';
import { put } from './words.ts';

const PATIENCE = 10000;
let box: HTMLElement | null = null,
  failed = false; // with no connection that is known before this file is even here to wait
function show(key: string) {
  const title = document.getElementById('title')!;
  if (!box) {
    box = document.createElement('div');
    box.id = 'late';
    box.append(document.createElement('p'), document.createElement('div'));
    box.children[1].className = 'row';
    title.append(box);
  }
  title.classList.add('late');
  put(box.children[0], key);
}
function offer(key: string, act: () => void) {
  const b = document.createElement('button');
  b.type = 'button';
  put(b, key);
  b.onclick = act;
  box!.children[1].append(b);
  return b;
}
// A browser may not ask twice for a file that failed, so trying again opens the page again.
const again = () => {
  if (!box!.querySelector('button')) offer('Try again', () => location.reload()).className = 'primary';
};
function leave() {
  box?.remove();
  box = null;
  document.getElementById('title')!.classList.remove('late');
}

// Nothing on the page answers yet, so it says what it is waiting for, and never stays like that.
export function wait(entry: HTMLElement) {
  if (failed || entry.dataset.here !== undefined) return;
  show('One moment, it is on its way.');
  const late = setTimeout(() => box && again(), PATIENCE);
  entry.addEventListener('load', () => {
    clearTimeout(late);
    leave();
  });
}
export function missing() {
  failed = true;
  show('This one did not get here. It needs a connection the first time: check yours, and try again.');
  again();
  const own = home();
  if (own && own !== here()) offer('Back to your town', () => reopen(own)).className = 'quiet';
}
