// Gathers what players get into _site/: the same folder goes to GitHub Pages and to every Vercel preview.
// The game is written in TypeScript, in src/. Here its types are checked and taken off again, which leaves one plain
// module in _site/js/ for each file in src/. Nothing is bundled or rewritten. A type error stops the build.
import { rm, mkdir, cp, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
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
  // The panel for testing (src/preview.ts) goes only into a Vercel preview, where Vercel sets VERCEL_ENV to that; everywhere else, a production build on Vercel too, it is left out altogether.
  // So is everything that only its switch turns on (src/edition.ts): without `data-testing` on the page there is no way to the village, and no sw.js.
  if (process.env.VERCEL_ENV === 'preview') {
    const page = join(out, 'index.html'),
      html = await readFile(page, 'utf8');
    await writeFile(
      page,
      html
        .replace('<html lang="en">', '<html lang="en" data-testing>')
        .replace('</body>', '<script type="module" src="js/preview.js"></script>\n</body>'),
    );
    if (!draft) await worker();
  } else await rm(join(out, 'js/preview.js'), { force: true });
  return code === 0;
}

// The copy that is kept for playing offline, src/offline.ts.
async function worker() {
  const files = [];
  for (const f of [
    'index.html',
    'style.css',
    'icon.svg',
    ...(await readdir(join(out, 'js'))).sort().map((f) => `js/${f}`),
  ])
    if (/\.(html|css|svg|js)$/.test(f)) files.push(f);
  const hash = createHash('sha256'),
    sw = await readFile(join(root, 'tools/sw.js'), 'utf8');
  for (const f of files) hash.update(f).update(await readFile(join(out, f)));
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
          .replace('[/* {{files}} */]', JSON.stringify(['./', ...files.filter((f) => f !== 'index.html')])),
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
