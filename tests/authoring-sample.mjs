import { readSources, parse } from '../tools/compiler.mjs';
import { gameSources, planReview } from '../tools/authoring.mjs';
import { projectFile } from './world-sample.mjs';

// Fixed test inputs only. No production build mode accepts demonstrations.
export function exampleDrafts() {
  const files = gameSources();
  const selection = [];
  for (const [name, text] of readSources(projectFile('authoring/templates'))) {
    const path = 'authoring/templates/' + name;
    const module = parse(path, text);
    if (module.purpose !== 'demonstration' || files.has(path)) throw new Error(path + ' | Expected isolated demonstration');
    for (const [index, item] of module.definitions.entries()) {
      if (item.status !== 'draft') throw new Error(path + ' | /definitions/' + index + '/status | Expected draft');
      selection.push(module.type + ':' + item.id);
    }
    files.set(path, JSON.stringify({ ...module, purpose: 'game' }));
  }
  return { files, selection };
}

export function exampleReview() {
  const { files, selection } = exampleDrafts();
  return planReview(files, selection);
}
