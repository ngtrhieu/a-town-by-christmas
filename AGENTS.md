# Agent guide

A Town by Christmas is a public browser game. `main` is production: every merge deploys to
https://ngtrhieu.github.io/a-town-by-christmas/ for real players.

## How a change ships

1. Branch from `main` and open a pull request. Never push to or merge into `main`; it is protected, and the owner merges.
2. CI must pass: `npm test` (rules, land, railway, links, song), `npm run check` (every file the page loads loads) and `npm run test:e2e` (a real browser builds a town, makes the link and opens it).
3. The owner plays the Vercel preview linked on the pull request, then merges. GitHub Pages deploys `main` after CI passes again.

Run before you push: `npm ci && npm test && npm run check && npx playwright install chromium && npm run test:e2e`.

## Rules that protect players

- **Every link already sent must keep opening the same town.** The town lives in the link after `#` (`t=`, `w=`, `v=`, `x=`, `y=`), and so do the message and the name. Never change how an old link decodes; a new format gets a new letter. The live site stays at its github.io address.
- **Nothing a player writes is sent to a server.** The card text travels only in the link.
- **English, Chinese and Vietnamese are equals.** New words need all three in `js/words.js`.
- **No runtime libraries, no build step yet.** The page runs as written; `npm run build` only gathers files into `_site/`. Dev tools (Playwright) are dev dependencies only.
- Keep each pull request to one change, and put no game change into a tooling pull request.
