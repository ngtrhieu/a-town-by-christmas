// Gathers what players get into _site/: the same folder goes to GitHub Pages and to every Vercel preview.
// The game is written in TypeScript, in src/. Here its types are checked and taken off again, which leaves one plain
// module in _site/js/ for each file in src/. Nothing is bundled or rewritten. A type error stops the build.
import { rm, mkdir, cp, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join, resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
export const out = join(root, '_site');
const SITE = ['index.html', 'style.css', 'icon.svg', 'og.jpg', '.nojekyll', 'LICENSE', 'docs'];
const TSC = join(root, 'node_modules/typescript/bin/tsc');

// Gives true if the types are right. `draft` is for working on the game: a type error is reported, and the page is made all the same.
export async function build({ draft = false } = {}) {
  if (!existsSync(TSC)) throw new Error('TypeScript is not installed: run npm ci first');
  if (!draft) await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const f of SITE) await cp(join(root, f), join(out, f), { recursive: true });
  const code = await new Promise((done, fail) =>
    spawn(process.execPath, [TSC, '-p', root, ...(draft ? ['--noEmitOnError', 'false'] : [])], { stdio: 'inherit' })
      .on('error', fail)
      .on('close', done),
  );
  await preload();
  // The panel for testing (src/shared/preview.ts) goes only into a Vercel preview, where Vercel sets VERCEL_ENV to that; everywhere else, a production build on Vercel too, it is left out altogether.
  // So is everything that only its switch turns on (src/shared/trying.ts): without `data-testing` on the page there is no way to the village, and no sw.js.
  if (process.env.VERCEL_ENV === 'preview') {
    const page = join(out, 'index.html'),
      html = await readFile(page, 'utf8');
    await writeFile(
      page,
      html
        .replace('<html lang="en">', '<html lang="en" data-testing>')
        .replace('</body>', '<script type="module" src="js/shared/preview.js"></script>\n</body>'),
    );
    if (!draft) await worker();
  } else await rm(join(out, 'js/shared/preview.js'), { force: true });
  return code === 0;
}

// A module and everything it imports, but not what it only fetches later with import().
async function graph(...entries) {
  const files = new Set(entries.map((f) => join(out, f)));
  for (const file of files)
    for (const [, name] of (await readFile(file, 'utf8')).matchAll(
      /^(?:import|export)\b(?:[^;'"]*?\bfrom)?\s*['"](\.[^'"]+)['"]/gm,
    ))
      files.add(resolve(dirname(file), name));
  return [...files].map((f) => relative(out, f).split(sep).join('/'));
}
// A browser finds out what a module imports only when it has it, so a long chain of them is slow to arrive. The page names what boot.js imports, and
// boot.js what each edition does, so that everything is asked for in two rounds.
async function preload() {
  const files = {},
    boot = join(out, 'js/boot.js'),
    page = join(out, 'index.html');
  for (const id of (await readdir(join(out, 'js/editions'))).sort())
    files[id] = await graph(`js/editions/${id}/main.js`);
  await fill(boot, "JSON.parse('{}')", JSON.stringify(files));
  const first = (await graph('js/boot.js')).slice(1),
    tag = '<script type="module" src="js/boot.js"></script>';
  await fill(page, tag, first.map((f) => `<link rel="modulepreload" href="${f}">\n`).join('') + tag);
}
async function fill(file, hole, text) {
  const was = await readFile(file, 'utf8');
  if (was.split(hole).length !== 2) throw new Error(`${relative(out, file)} should have ${hole} in it, once`);
  await writeFile(
    file,
    was.replace(hole, () => text),
  );
}

// The copy that is kept for playing offline, src/shared/offline.ts.
async function worker() {
  const files = [];
  for (const f of [
    'index.html',
    'style.css',
    'icon.svg',
    ...(await readdir(join(out, 'js'), { recursive: true })).map((f) => `js/${f.split(sep).join('/')}`).sort(),
  ])
    if (/\.(html|css|svg|js)$/.test(f)) files.push(f);
  const hash = createHash('sha256'),
    sw = await readFile(join(root, 'tools/sw.js'), 'utf8');
  // What is in an edition's folder is kept only once somebody opens that edition. Its about.ts is for every page.
  const shared = {},
    editions = {};
  for (const f of files) {
    const text = await readFile(join(out, f)),
      id = /^js\/editions\/([^/]+)\/(?!about\.js$)/.exec(f)?.[1];
    hash.update(f).update(text);
    if (f !== 'index.html')
      (id ? (editions[id] ??= {}) : shared)[f] = createHash('sha256').update(text).digest('hex').slice(0, 12);
  }
  hash.update(sw);
  // OFFLINE=off is the way back: a worker that throws every copy away and then itself, for whoever has one already.
  await writeFile(
    join(out, 'sw.js'),
    process.env.OFFLINE === 'off'
      ? `addEventListener('install', () => skipWaiting());
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('atbc-')).map((k) => caches.delete(k)))).then(() => registration.unregister())));
`
      : sw
          .replace('{{version}}', hash.digest('hex').slice(0, 12))
          .replace("'{{shared}}'", () => JSON.stringify(shared))
          .replace("'{{editions}}'", () => JSON.stringify(editions)),
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (!(await build())) throw new Error('not built: fix the type errors above');
    console.log(`_site/: ${SITE.join(', ')}, js`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
