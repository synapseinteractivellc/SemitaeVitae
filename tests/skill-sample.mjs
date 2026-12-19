import { readFileSync } from 'node:fs';
import { readSources } from '../tools/compiler.mjs';
import { projectFile } from './world-sample.mjs';

export function sampleSkills(edit = () => {}) {
  const files = readSources(projectFile('content'));
  const module = JSON.parse(readFileSync(projectFile('tests/fixtures/skills/exampleStride.json')));
  module.purpose = 'game';
  const skill = module.definitions[0];
  edit(skill.data, module);
  files.set('skills/exampleStride.json', JSON.stringify(module));
  const ref = { type: 'skill', id: skill.id };
  const manifest = JSON.parse(files.get('release.json'));
  manifest.include.push(ref);
  files.set('release.json', JSON.stringify(manifest));
  const path = 'activities/growth.json';
  const activities = JSON.parse(files.get(path));
  for (const [id, discovery, experience] of [['running', 3, 0], ['swordPractice', 0, 7]]) {
    const activity = activities.definitions.find(a => a.id === id);
    activity.data.contributions.push({ skill: ref, discovery, experience });
  }
  files.set(path, JSON.stringify(activities));
  return files;
}
