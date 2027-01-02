// A rule of our own for oxlint, turned on for src/ in .oxlintrc.json. It keeps the editions apart, so that one can be added or changed without breaking another:
//   - src/shared/ imports only from shared/;
//   - src/editions/<id>/ imports only from shared/ and from its own folder;
//   - an edition's about.ts imports nothing;
//   - src/boot.ts, and anything else beside it, imports only from shared/, and boot.ts the about.ts of every edition.
// Every way to import counts: import, export … from, import(), and both kinds of import for a type.
import { posix } from 'node:path';

const edition = (path) => /^editions\/([^/]+)\//.exec(path)?.[1];

// What is wrong with `from` importing `to`, both as paths inside src/, or nothing.
export function wrong(from, to) {
  const own = edition(from),
    theirs = edition(to);
  if (own && from === `editions/${own}/about.ts`)
    return 'about.ts is read before anything is fetched, so it imports nothing.';
  if (to.startsWith('shared/')) return;
  if (own)
    return own === theirs ? undefined : `The edition "${own}" may import only from shared/ and from its own folder.`;
  if (from.startsWith('shared/')) return 'What every edition shares may import only from shared/, and know no edition.';
  if (from === 'boot.ts' && theirs && to === `editions/${theirs}/about.ts`) return;
  return theirs ? 'Only boot.ts may import from an edition out here, and only its about.ts.' : 'Import from shared/.';
}

const apart = {
  create(context) {
    const from = context.filename.replaceAll('\\', '/').split('/src/').at(-1);
    const look = (node, source) => {
      if (!source) return; // export without from
      const name = source.value ?? source.literal?.value;
      const message =
        typeof name !== 'string'
          ? 'Only the name of a file can be checked here.'
          : wrong(from, name.startsWith('.') ? posix.join(posix.dirname(from), name.split(/[?#]/)[0]) : name);
      if (message) context.report({ node, message });
    };
    return {
      ImportDeclaration: (node) => look(node, node.source),
      ExportNamedDeclaration: (node) => look(node, node.source),
      ExportAllDeclaration: (node) => look(node, node.source),
      ImportExpression: (node) => look(node, node.source),
      TSImportType: (node) => look(node, node.source ?? node.argument),
    };
  },
};

export default { meta: { name: 'editions' }, rules: { apart } };
