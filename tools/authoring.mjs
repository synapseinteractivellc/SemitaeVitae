import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { compile, readSources } from './compiler.mjs';
import { inspectContent } from './diagnostics.mjs';

export function gameSources() {
  return readSources(fileURLToPath(new URL('../content/', import.meta.url)));
}

// Validate before transforming any text. Only explicitly named definitions
// participate in a trial release. Nothing here writes a file or grants approval.
export function planReview(sources, selection) {
  compile(sources);
  const files = new Map(sources);
  const release = JSON.parse(files.get('release.json'));
  const additions = [];
  const pending = [];
  const remaining = new Set(selection);
  if (remaining.size !== selection.length) throw new Error('Duplicate review selection');
  for (const [file, text] of sources) {
    if (file === 'release.json') continue;
    const module = JSON.parse(text);
    let changed = false;
    for (const [i, definition] of module.definitions.entries()) {
      const { type } = module;
      const { id, status } = definition;
      const key = type + ':' + id;
      if (status !== 'active') pending.push({ file, key, status });
      if (!remaining.delete(key) || status === 'active') continue;
      const ref = { type, id };
      additions.push({ file, path: '/definitions/' + i + '/status', status, ref });
      definition.status = 'active';
      release.include.push(ref);
      changed = true;
    }
    if (changed) files.set(file, JSON.stringify(module));
  }
  if (remaining.size) throw new Error('Unknown review selection ' + [...remaining].join(', ') + '. Use type:id from content/.');
  files.set('release.json', JSON.stringify(release));
  const records = compile(files);
  return { files, records, pending, additions };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const selection = process.argv.slice(2);
    const flag = selection.indexOf('--inspect');
    let target;
    if (flag !== -1) {
      target = selection.splice(flag, 2)[1]?.split(':');
      if (target?.length !== 2) throw new Error('Use --inspect type:id after the review selection');
    }
    const { pending, additions, files } = planReview(gameSources(), selection);
    console.log(JSON.stringify({
      mode: 'Read-only proposal. Drafts still require design approval.',
      pending, proposedChanges: additions, manifestEntries: additions.map(item => item.ref),
      inspection: target ? inspectContent(files, ...target) : undefined,
    }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
