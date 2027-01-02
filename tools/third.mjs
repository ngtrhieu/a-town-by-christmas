// Another edition can be added without touching shared/ or the editions that are there: a folder, and a line in src/boot.ts. This adds the small one in
// tools/third/ to a copy of the game. `node tools/third.mjs` builds that copy and checks it as npm run check does; test/third.test.mjs opens it.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)),
  PARTS = ['src', 'tools', 'docs', 'index.html', 'style.css', 'icon.svg', 'og.jpg', '.nojekyll', 'LICENSE'];

// Gives the folder of the copy. Whoever asked for it removes it.
export function third() {
  const dir = mkdtempSync(join(tmpdir(), 'third-'));
  for (const f of [...PARTS, 'package.json', 'tsconfig.json']) cpSync(join(root, f), join(dir, f), { recursive: true });
  cpSync(join(root, 'tools/third'), join(dir, 'src/editions/third'), { recursive: true });
  if (existsSync(join(root, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  const boot = join(dir, 'src/boot.ts'),
    was = readFileSync(boot, 'utf8'),
    now = was
      .replace('import { choose', "import { about as third } from './editions/third/about.ts';\nimport { choose")
      .replace(/const EDITIONS = \[(.*)\];/, 'const EDITIONS = [$1, third];');
  if (now.split('third').length !== 4) throw new Error('src/boot.ts does not list the editions as it did');
  writeFileSync(boot, now);
  return dir;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = third(),
    run = (...args) => spawnSync(process.execPath, args, { cwd: dir, stdio: 'inherit' }).status === 0;
  const fine =
    run('tools/build.mjs') &&
    run('--experimental-vm-modules', '--disable-warning=ExperimentalWarning', 'tools/check.mjs') &&
    existsSync(join(dir, '_site/js/editions/third/main.js'));
  rmSync(dir, { recursive: true, force: true });
  console.log(fine ? 'ok: a third edition builds beside the others' : 'a third edition does not build');
  process.exit(fine ? 0 : 1);
}
