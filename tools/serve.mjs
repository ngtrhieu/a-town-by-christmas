// A tiny static server. With a folder, such as _site, it serves that folder as it is.
// Without one it is for working on the game: it builds _site/ again every time the page is opened, so a change shows after a refresh.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, sep, resolve } from 'node:path';
import { build, out } from './build.mjs';

const given = process.argv[2],
  root = resolve(given ?? out) + sep;
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};
let building = Promise.resolve(); // one at a time
const fresh = () =>
  (building = building
    .catch(() => {})
    .then(() => build({ draft: true }))
    .then((ok) => {
      if (!ok)
        console.error('There are type errors above. The page is served all the same, but npm run build would fail.');
    }));
const port = Number(process.env.PORT) || 4224;

if (!given)
  await fresh().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '');
  const file = join(root, path || 'index.html');
  try {
    if (!file.startsWith(root) || path.split(sep).some((p) => p.startsWith('.'))) throw new Error('no');
    if (!given && file === join(root, 'index.html')) await fresh();
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': types[extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
