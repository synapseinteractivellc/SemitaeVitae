import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readSources } from '../tools/compiler.mjs';

export const projectFile = path => fileURLToPath(new URL('../' + path, import.meta.url));

// Only this in-memory copy is admitted to a test manifest.
export function sampleWorld(edit = () => {}) {
  const files = readSources(projectFile('content'));
  const module = JSON.parse(readFileSync(projectFile('tests/fixtures/world/annex.json')));
  module.purpose = 'game';
  edit(module.definitions[0], module);
  files.set('world/annex.json', JSON.stringify(module));
  const manifest = JSON.parse(files.get('release.json'));
  manifest.include.push({ type: module.type, id: module.definitions[0].id });
  files.set('release.json', JSON.stringify(manifest));
  return files;
}
