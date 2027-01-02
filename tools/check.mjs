// Everything the page loads must load. Without running the game (it needs a browser), this checks that:
//   - every file index.html and style.css point at is there,
//   - every module parses, every import finds its file, and every name imported is exported; what is fetched later, with import(), is there as well,
//   - the panel for testing is not in it.
// It looks at the built site, _site/, which is what players get: build it first, as npm run check does.
//
//   node --experimental-vm-modules --disable-warning=ExperimentalWarning tools/check.mjs [site folder]
import vm from 'node:vm';
import { readFile, readdir, access } from 'node:fs/promises';
import { resolve, dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] ?? fileURLToPath(new URL('../_site', import.meta.url)));
const SITE = 'https://ngtrhieu.github.io/a-town-by-christmas/';
const problems = [];
const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );
const local = (ref) => ref && !/^(#|[a-z]+:|\/\/)/i.test(ref);

async function files(from, refs) {
  for (const ref of refs) {
    const path = ref.startsWith(SITE) ? ref.slice(SITE.length) : ref;
    if (!local(path)) continue;
    const file = join(root, decodeURI(path.split(/[?#]/)[0]));
    if (!(await exists(file))) problems.push(`${from} points at ${ref}, which is missing`);
  }
}

const html = await readFile(join(root, 'index.html'), 'utf8');
await files('index.html', [
  ...[...html.matchAll(/\s(?:src|href)="([^"]+)"/g)].map((m) => m[1]),
  ...[...html.matchAll(/\scontent="([^"]+)"/g)].map((m) => m[1]).filter((r) => r.startsWith(SITE)), // og:image and the like
]);
const css = await readFile(join(root, 'style.css'), 'utf8');
await files(
  'style.css',
  [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]),
);

const scripts = (await readdir(join(root, 'js'), { recursive: true }))
  .filter((f) => f.endsWith('.js'))
  .map((f) => `js/${f.split(sep).join('/')}`);

// What boot.js asks for ahead of time has to be there. tools/build.mjs writes the list.
const ahead = JSON.parse(
  (await readFile(join(root, 'js/boot.js'), 'utf8')).match(/const FILES = (\{.*\});/)?.[1] ?? '{}',
);
if (!Object.values(ahead).length) problems.push('js/boot.js does not say what each edition begins with');
for (const [id, list] of Object.entries(ahead)) {
  if (!list.includes(`js/editions/${id}/main.js`)) problems.push(`js/boot.js does not ask for the main.js of ${id}`);
  await files('js/boot.js', list);
}

// Playing offline: what the service worker keeps has to be everything the page loads, or a page opened with no connection stops halfway.
// What only one edition needs is listed under that edition, and kept once it is opened.
const testing = process.env.VERCEL_ENV === 'preview',
  sw = await readFile(join(root, 'sw.js'), 'utf8').catch(() => '');
if (testing && !sw) problems.push('there is no sw.js');
else if (sw.includes('const SHARED')) {
  const list = (name) => JSON.parse(sw.match(new RegExp(`const ${name} = (\\{.*\\});`))?.[1] ?? '{}'),
    editions = list('EDITIONS'),
    shared = Object.keys(list('SHARED')),
    kept = ['./', ...shared, ...Object.values(editions).flatMap((files) => Object.keys(files))];
  for (const [id, files] of Object.entries(editions))
    for (const f of Object.keys(files))
      if (!f.startsWith(`js/editions/${id}/`)) problems.push(`sw.js keeps ${f} for ${id}`);
  for (const f of shared)
    if (/^js\/editions\/.*(?<!\/about\.js)$/.test(f)) problems.push(`sw.js keeps ${f} for everybody`);
  if (!/const VERSION = '[0-9a-f]{12}'/.test(sw)) problems.push('sw.js has no version');
  for (const f of ['./', 'style.css', ...scripts]) if (!kept.includes(f)) problems.push(`sw.js does not keep ${f}`);
  await files('sw.js', kept);
}

// Modules: linking resolves every import and every imported name, and runs nothing.
const modules = new Map();
async function load(file) {
  if (!modules.has(file)) {
    modules.set(
      file,
      (async () => {
        const source = await readFile(file, 'utf8').catch(() => null);
        if (source === null) throw new Error(`${relative(root, file)} is missing`);
        return new vm.SourceTextModule(source, { identifier: file });
      })(),
    );
  }
  return modules.get(file);
}
const entries = [...html.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)].map((m) => join(root, m[1]));
if (!entries.length) problems.push('index.html loads no module script');
const all = scripts.map((f) => join(root, f));
for (const file of new Set([...entries, ...all])) {
  try {
    const mod = await load(file);
    if (mod.status === 'unlinked')
      await mod.link((spec, ref) => {
        if (!spec.startsWith('.'))
          throw new Error(`${relative(root, ref.identifier)} imports "${spec}", and the game has no libraries`);
        return load(resolve(dirname(ref.identifier), spec));
      });
    // Linking doesn't look at import(), and a file missing there would only be noticed by whoever needs it.
    for (const [, spec] of (await readFile(file, 'utf8')).matchAll(/\bimport\(\s*([^)]*?)\s*\)/g)) {
      const name = /^(['"])(\.{1,2}\/[^'"]+)\1,?$/.exec(spec)?.[2];
      if (!name)
        problems.push(`${relative(root, file)} has import(${spec}), and only the name of a file can be checked`);
      else if (!(await exists(resolve(dirname(file), name))))
        problems.push(`${relative(root, file)} fetches ${name}, which is missing`);
    }
  } catch (e) {
    problems.push(`${relative(root, file)}: ${e.message}`);
  }
}

// Whoever opens one edition never downloads another: nothing that its main.js leads to, by whatever kind of import, is in another's folder. boot.js, which
// is there for all of them, has the about.js of each and nothing else. And what boot.js asks for ahead of time is exactly what comes at once.
const editions = (await readdir(join(root, 'js/editions'))).sort();
async function reach(entry, later) {
  const seen = new Set([entry]);
  for (const f of seen) {
    const source = await readFile(join(root, f), 'utf8').catch(() => '');
    const names = [...source.matchAll(/^(?:import|export)\b(?:[^;'"]*?\bfrom)?\s*['"](\.[^'"]+)['"]/gm)];
    if (later) names.push(...source.matchAll(/\bimport\(\s*['"](\.[^'"]+)['"]/g));
    for (const [, name] of names)
      seen.add(
        relative(root, resolve(root, dirname(f), name))
          .split(sep)
          .join('/'),
      );
  }
  return [...seen];
}
if (editions.join() !== Object.keys(ahead).sort().join())
  problems.push(`js/boot.js knows ${Object.keys(ahead).join(', ')}, and there are ${editions.join(', ')}`);
for (const id of editions) {
  const main = `js/editions/${id}/main.js`;
  for (const f of await reach(main, true))
    if (f.startsWith('js/editions/') && !f.startsWith(`js/editions/${id}/`))
      problems.push(`whoever plays ${id} would download ${f}`);
  if ((await reach(main)).sort().join() !== [...(ahead[id] ?? [])].sort().join())
    problems.push(`js/boot.js does not ask for just what ${id} begins with`);
}
for (const f of await reach('js/boot.js', true))
  if (f.startsWith('js/editions/') && !f.endsWith('/about.js')) problems.push(`js/boot.js would download ${f}`);

// The panel for testing (src/shared/preview.ts), and what only its switch turns on, are for Vercel previews alone.
if (!testing) {
  if (html.includes('preview.js') || (await exists(join(root, 'js/shared/preview.js'))))
    problems.push('the panel for testing, js/shared/preview.js, would reach players');
  if (/<html[^>]*data-testing/.test(html))
    problems.push('the page is marked for testing, so players could open the village');
  if (sw) problems.push('sw.js, for playing offline, would reach players');
}

if (problems.length) {
  console.error(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`ok: index.html, style.css and ${modules.size} modules all load`);
