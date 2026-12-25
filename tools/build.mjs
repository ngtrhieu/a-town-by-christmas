// Gathers what players get into _site/: the same folder goes to GitHub Pages and to every Vercel preview.
// Today that is a copy, since the game runs as written. A real build step (TypeScript, bundling) replaces this file.
import { rm, mkdir, cp } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = join(root, '_site');
const SITE = ['index.html', 'style.css', 'icon.svg', 'og.jpg', '.nojekyll', 'LICENSE', 'js', 'docs'];

await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const f of SITE) await cp(join(root, f), join(out, f), { recursive: true });
console.log(`_site/: ${SITE.join(', ')}`);
