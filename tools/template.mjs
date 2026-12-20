import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { parse, readSources } from './compiler.mjs';

export function template(name) {
  const files = readSources(fileURLToPath(new URL('../authoring/templates/', import.meta.url)));
  const modules = new Map([...files].map(([path, text]) => [path, parse(path, text)]));
  const skill = modules.get('skill.json').definitions[0].data;
  const location = modules.get('location.json').definitions[0].data;
  switch (name) {
    case 'skill': case 'location': case 'activity': return modules.get(name + '.json');
    case 'ordinary': return skill.refinements.find(option => !option.exceptional);
    case 'exceptional': return skill.refinements.find(option => option.exceptional);
    case 'qualification': return skill.insights[50][0].rule;
    case 'offering': return location.offerings.find(o => o.overrides);
    default: throw new Error('Choose skill, activity, location, ordinary, exceptional, qualification or offering.');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(template(process.argv[2]), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
