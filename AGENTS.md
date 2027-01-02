# Agent guide

For anyone changing the game, person or agent.

A Town by Christmas is a public browser game. `main` is production: every merge deploys to
https://ngtrhieu.github.io/a-town-by-christmas/ for real players.

## How a change ships

1. Branch from `main` and open a pull request. Never push to or merge into `main`; it is protected, and the owner merges.
2. CI must pass: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run check`, `npm run test:same` and `npm run test:e2e`.
3. The owner plays the Vercel preview linked on the pull request, then merges. GitHub Pages deploys `main` after CI passes again.

Keep each pull request to one change, and put no game change into a tooling pull request.

## Running and testing

Needs Node 22.18 or newer: the unit tests import the files in `src/` as they are.

```sh
npm ci             # once; it also turns on the check before every push

npm start          # play it at http://localhost:4224; refresh the page to see a change
npm run typecheck  # the types (a second)
npm run lint       # likely mistakes, with oxlint (a second)
npm run format     # lays the code out, with Prettier
npm test           # the rules, the land, the railway, the links, the song and each part of the game (half a minute)
npm run check      # builds _site/: every file the page loads is there, every module loads, and no edition leads to another

npx playwright install chromium   # once, before the two browser tests; not needed when CHROME_PATH names a Chrome already installed

npm run test:same  # the links already sent open the same towns in Chromium as in Node
npm run test:e2e   # a real browser makes the one trip that matters: build a town, send it, open it
```

Stop `npm start`, and anything else on port 4224, before a browser test: it plays whatever is already served there instead of your build.

`git push` runs the lint and the format check first, from `.githooks/pre-push`, and stops if either fails. Don't get round it with `--no-verify`.

Run the rest yourself before you push: the types, and the four tests. If one can't run where you work, say so in the pull request: CI runs them all.

### Which test a change needs

- **A unit test, in `test/`, proves that something works and keeps it from breaking.** Every feature and every fix gets one. `tools/fake-page.mjs` tries one part of the game on its own, and `tools/visit.mjs` opens the whole page, one visit after another: a reload, a link that arrives, storage that is blocked.
- **The browser test, in `e2e/`, makes sure that a player can still get from one end of the game to the other.** It is one journey: build a town, come back to it, finish it, sign it, send it, and open it somewhere else. It must not be used to prove a single feature: change it only when the journey itself changes.
- **`browser/` asks Chromium what the unit tests ask Node**, and only what a browser could answer differently: whether a link opens the same town there, and which files a page really downloads.
- What only a real browser can show, such as how something looks or whether words fit on a small phone, is looked at on the Vercel preview.

## What must not break

- **Links already sent.** Every `x=` and `y=` link must keep opening the same town, with the same name and card. The town lives in the link after `#` (`x=` or `y=`, one letter for each edition), and so do the name (`n=`) and the card (`m=`). The three oldest letters, `t=`, `w=` and `v=`, all from the first hours, are no longer opened, by the owner's decision: they count as broken links.
  - Never change how an old link decodes, or what its edition builds from the same taps. A new format or a new rule gets a new letter, never one of the old three.
  - **What a link builds may not depend on the browser.** Only `+ - * /` and `Math.sqrt` give the same bits everywhere: each browser rounds `Math.sin`, `Math.cos`, `Math.atan2`, `Math.hypot` and `**` in its own way, and one last digit has moved a river and made a whole link unreadable. In `src/shared/grid.ts`, `src/shared/land.ts`, `src/shared/town.ts`, `src/shared/rail.ts` and `src/editions/christmas/rules.ts`, use `src/shared/exact.ts` instead: lint refuses the others there. Drawing, sound and movement decide nothing, and may use them. When plots are sorted by a distance or an angle, compare it rounded and let the lower number win a tie, as `least` in `src/shared/land.ts` does.
  - Towns with such a tie are the one exception to the rule above: by the owner's decision (#52) they were settled on the lower number, for `x=` and `y=` too.
  - Never reorder or resize the lists a town's name is picked from: the link holds only a number.
  - Never edit a test's expected result for an old link to make it pass.
  - The live site stays at its github.io address.
- **Players' stamp collections.** They exist only in each player's browser, in `localStorage` under `atbc.album` (pictures) and `atbc.dates` (when, and from whom), by the wonder's `id` in its edition's `about.ts`. Never rename or remove an `id`, or either key: a stamp whose `id` is unknown is dropped, and lost for good at the next save.

## Tutorials

The camera, build and postcard tutorials each have a version in `src/shared/learned.ts`. Raise it only when what a lesson asks the player to do changes: everybody is then taught that whole tutorial again. Wording and translation fixes leave it alone.

A Vercel preview has a "Test" tab at the left edge of the screen that clears them, to go through them again, and that turns the village on and off. It is `src/shared/preview.ts`, and `tools/build.mjs` leaves it out of every build where `VERCEL_ENV` is not `preview`: it must never reach players.

## A Village by Midnight is not finished

The second edition is in `main`, and no player may meet any of it yet. `trying()` in `src/shared/trying.ts` is its only switch, and it needs both a Vercel preview build and a press of "Try A Village by Midnight" in the "Test" tab.

- Put anything new that belongs to the village, or that waits for its launch, behind `trying()`, or in the village's own `Edition` (`src/editions/village/index.ts`), which is only asked once there is a village on the stand. With the switch off, the game must be exactly what it was.
- Players who only see Christmas must not download the village. `src/boot.ts` picks the edition before anything of it is fetched, and puts that one on the page and no other. All that a page knows about the editions it does not play is in their `about.ts`. `npm run check` fails if anything one edition loads leads into another's folder, and `test/boot.test.mjs` and `browser/editions.spec.mjs` if anything is asked for.
- Never add another way in: no address, no setting, no link. `test/trying.test.mjs` and `npm run check` fail if the published page has one.
- Its links (`z=`) are not yet sent by players, so its rules may still change. That ends on the day it is launched.

## What stays on the player's device

- **Everything, except the link they send.** No analytics, no accounts, no server of ours. The page fetches its own files and fonts from Google Fonts, and nothing else.
- **Card text is never sent to any service**, and neither is a town's own name. This includes font requests: ask Google Fonts for the letters of a text (`text=`) only when the words are the game's own. For what a player wrote, load the whole face, as `fetchName` in `src/shared/words.ts` does.

## Three languages

English, Chinese (Simplified) and Vietnamese are equals, and every new line of text goes into all three: in `src/shared/words.ts` if every edition says it, and otherwise in the words of the edition that does (`src/editions/christmas/words.ts`, `src/editions/village/villagewords.ts`).

- What the game says is looked up by its English text: add it to both `ZH` and `VI`. `npm test` catches most missing lines, not all.
- Nothing about Christmas goes into `src/shared/words.ts`, except what `index.html` says. An edition's own words go before the shared ones, by the same English text.
- What people say, and the messages and addresses the dice throw, are written afresh in each language rather than translated. Write something a native speaker would say.

## TypeScript, and no libraries

The game is written in TypeScript, in `src/`. `npm run build` checks the types, takes them off, and puts one plain module for each file into `_site/js/`, beside the page and its pictures. GitHub Pages and the Vercel previews serve `_site/`. A type error stops the build. TypeScript and Playwright are dev dependencies and never reach players: the game itself has no libraries.

- Types only: nothing in `src/` may need more than having its types taken off, since Node runs the same files in the tests. So no `enum`, no `namespace` with code in it, no parameter properties. `npm run typecheck` says so if one slips in.
- Import a module by its real name, `./town.ts`, and a type with `import type`.
- Declare a class's fields with `declare`. Without it, `gfx: Renderer;` is a real field that starts as `undefined`.
- Fix a type error rather than silence it: no `@ts-ignore`, and no `any` where a real type will do.

## The parts of the game

README.md says what each file in `src/` is for. `page.ts` only opens the page; put a change in the part it belongs to.

- **Each edition keeps to its own folder.** `src/shared/` imports only from `shared/`; a file in `src/editions/<id>/` only from `shared/` and its own folder; `src/boot.ts` only from `shared/` and each edition's `about.ts`; and `about.ts` imports nothing. `npm run lint` refuses anything else (`tools/lint-editions.mjs`), types too.
- **One page, one edition.** An edition is never swapped for another on an open page: the page opens again, with a link of the other one or with its name after the address (`#christmas`, `#village`), which opens your own town of that edition. `src/shared/about.ts` does this, and knows what every `about.ts` says: ask it, and not `Edition`, for whatever may concern an edition that is not on the page.
- **Another edition is a folder and a line in `src/boot.ts`**, and nothing in `shared/` or the other editions changes for it. `tools/third/` is the smallest one there can be: `npm run check` builds it beside the others in a copy of the game, and `test/third.test.mjs` opens it.

- **Shared code never asks which edition it is playing.** What differs between editions is a field or a hook of `Edition`, in `src/shared/edition.ts`, asked of the town: `town.holiday.clock.date(town)`. Each edition answers it in its own `index.ts`. So no `if` about Christmas or the village in `shared/`: add a field to `Edition`, and an answer to every edition. What a plot looks like, what a tap does there and what an animal answers are tables in `shared/` (`MODELS`, `REACT`, `INDOORS`, `ANSWER`) that know no edition: each edition adds its own, and borrows none of another's (`test/apart.test.mjs`). `test/edition.test.mjs` plays an edition that `shared/` has never heard of.
- What more than one part changes is in `game`, in `src/shared/game.ts`. What only one part changes stays in that part.
- The parts import each other in circles. That works only while none of them uses another one as it is being read: do so inside a function. `test/table.test.mjs` loads each of them first, and fails if one breaks this.
- Listen for taps and keys in the part's `setUp...` function. `page.ts` calls those in an order that matters.
- A part is tested on its own with `tools/fake-page.mjs`, which reads `index.html` into a small stand-in for the browser.

## Lint and layout

Prettier decides the layout (`.prettierrc.json`), so don't argue with it by hand. It leaves `index.html` alone, because the game looks for the first and last child of some elements and a space between tags would be one.

- **Never delete a variable just because nothing reads it.** If its value came from a random generator (`r()`, `q()`, `rng`), every number drawn after it changes, and so do towns already sent. Keep the call.
- Some tests read the source as text (`test/words.test.mjs`). When you change how they look for something, make sure that they still find all of it.

## Commit messages

Write a plain sentence about what a player sees, not about the code. For example:

- `Speech stays inside its bubble in Safari`
- `Open a shared link in the language it was sent in`

When players see no difference, say in the same plain way what changes for whoever works on the game.

## Show visual changes

When an issue or pull request changes what players see, attach pictures of the running game to it: screenshots, and a GIF when it moves (a `.webm` or `.mp4` recording also works).

1. Take them with Playwright, from the change as built. `e2e/smoke.spec.mjs` shows how to open the game and drive it, and `playwright.config.mjs` has the flags WebGL2 needs without a graphics card.
2. Look at each one: it must show the change. Add a "before" when the difference is hard to see.
3. Keep them out of the commit, and attach them, each with a one-line caption saying what to look for. With `gh` 2.99 or newer:

```sh
gh pr comment 12 --attach ./lamp.png --body 'The lamp by the river now lights the snow around it.

![The lamp by the river at night](./lamp.png)'
```

`gh pr create` and `gh issue comment` take `--attach` too. Any other GitHub tool will do, for the pull request as well as the pictures.

If you can't attach pictures where you work, say in the pull request what to look for on the Vercel preview instead. That is normal in a workflow or a cloud session: `--attach` needs a person's token, and GitHub refuses uploads from most GitHub App tokens ([cli/cli#14309](https://github.com/cli/cli/issues/14309)).
