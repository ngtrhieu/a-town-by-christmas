// Plays the game without drawing the globe. In software that takes nearly all the time there is, from the other tests too,
// so this is for every test that does not look at it. The game hands out its `dbg` before the first frame: any later,
// and a finished town has been drawn once for each of its stamps before a test gets a word in.
export const undrawn = (page) =>
  page.addInitScript(() => {
    let dbg;
    Object.defineProperty(globalThis, 'dbg', {
      configurable: true,
      get: () => dbg,
      set: (d) => {
        d.gfx.draw = () => {};
        dbg = d;
      },
    });
  });
