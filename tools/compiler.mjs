import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import Ajv from 'ajv';
import { parseTree, getLocation, findNodeAtLocation, printParseErrorCode } from 'jsonc-parser';

const schema = JSON.parse(readFileSync(new URL('../schemas/content.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv({ strict: true, allErrors: true, ownProperties: true });
ajv.addSchema(schema, 'content');
const key = ref => ref.type + ':' + ref.id;

function fail(file, definition, path, message) {
  throw new Error(file + ' | ' + definition + ' | ' + (path || '/') + ' | ' + message);
}

// JSON.parse alone silently keeps the last value of a repeated property.
function parse(file, text) {
  const errors = [];
  const tree = parseTree(text, errors, { disallowComments: true, allowTrailingComma: false });
  function report(offset, reason) {
    const parts = getLocation(text, offset).path;
    const index = parts[0] === 'definitions' ? parts[1] : undefined;
    const id = index === undefined ? undefined : findNodeAtLocation(tree, ['definitions', index, 'id'])?.value;
    const lines = text.slice(0, offset).split('\n');
    fail(file, id ?? (index === undefined ? 'document' : 'definition #' + index),
      '/' + parts.join('/'), reason + ' at line ' + lines.length + ', column ' + (lines.at(-1).length + 1));
  }
  if (errors.length) {
    const { offset, error } = errors[0];
    report(offset, printParseErrorCode(error).replace(/([a-z])([A-Z])/g, '$1 $2'));
  }
  function visit(node) {
    if (node.type === 'object') {
      const seen = new Set();
      for (const prop of node.children) {
        const [name, value] = prop.children;
        if (seen.has(name.value)) report(value.offset, 'Duplicate property ' + name.value);
        seen.add(name.value);
        visit(value);
      }
    } else if (node.type === 'array') {
      node.children.forEach(visit);
    }
  }
  visit(tree);
  return JSON.parse(text);
}

function validate(kind, value, file, definition, prefix = '') {
  const check = ajv.getSchema('content#/definitions/' + kind);
  if (check(value)) return;
  const issue = check.errors.find(e => e.params.additionalProperty || e.params.missingProperty)
    ?? check.errors.find(e => e.keyword !== 'type' || e.params.type !== 'null') ?? check.errors[0];
  const field = issue.params.additionalProperty ?? issue.params.missingProperty;
  const path = prefix + issue.instancePath + (field === undefined ? '' : '/' + field);
  const options = issue.params.allowedValues ?? issue.params.allowedValue;
  fail(file, definition, path, issue.message + (options === undefined ? '' : ' ' + JSON.stringify(options)));
}

export function readSources(root) {
  const sources = new Map();
  function walk(relative) {
    const absolute = join(root, relative);
    const info = lstatSync(absolute);
    if (info.isSymbolicLink()) fail(relative, 'document', '/', 'Symbolic links are not allowed');
    if (info.isDirectory()) {
      for (const child of readdirSync(absolute).sort()) walk(relative ? relative + '/' + child : child);
    } else if (relative.endsWith('.json')) {
      let text;
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(absolute));
      } catch (error) {
        fail(relative, 'document', '/', error.message);
      }
      sources.set(relative, text);
    } else {
      fail(relative, 'document', '/', 'Expected a .json content file');
    }
  }
  walk('');
  return sources;
}

function checkRelationships(records) {
  const parents = new Map();
  const offerings = new Map();
  for (const [source, { file, prefix, record }] of records) {
    const reject = (path, message) => fail(file, source, prefix + '/data/' + path, message);
    function resolve(ref, type, path) {
      if (ref.type !== type) reject(path + '/type', 'Expected ' + type + ', received ' + ref.type);
      const target = records.get(key(ref));
      if (!target) reject(path + '/id', 'Unknown reference ' + key(ref));
      if (record.status === 'active' && target.record.status !== 'active') {
        reject(path + '/id', key(ref) + ' is ' + target.record.status + ', expected active');
      }
    }
    const data = record.data;
    if (record.type === 'activity') {
      const skills = new Set();
      data.contributions.forEach(({ skill }, i) => {
        const path = 'contributions/' + i + '/skill';
        resolve(skill, 'skill', path);
        if (skills.has(skill.id)) reject(path + '/id', 'Duplicate contribution to ' + key(skill));
        skills.add(skill.id);
      });
    }
    if (record.type === 'location') {
      if (data.parent) {
        resolve(data.parent, 'location', 'parent');
        parents.set(source, key(data.parent));
      }
      data.offerings.forEach(({ id, activity }, i) => {
        const path = 'offerings/' + i;
        resolve(activity, 'activity', path + '/activity');
        if (offerings.has(id)) reject(path + '/id', 'Duplicate offering ' + id + ' in ' + offerings.get(id));
        offerings.set(id, source);
      });
    }
  }

  // Only containment must be acyclic. Walk each parent chain at most once.
  const checked = new Set();
  for (const start of parents.keys()) {
    const chain = new Set();
    let current = start;
    while (parents.has(current) && !checked.has(current)) {
      if (chain.has(current)) {
        const { file, prefix } = records.get(current);
        fail(file, current, prefix + '/data/parent/id', 'Containment cycle through ' + [...chain].join(' -> '));
      }
      chain.add(current);
      current = parents.get(current);
    }
    for (const id of chain) checked.add(id);
  }
}

// The release list and active status must agree. Test fixtures run in memory
// and have no build or CLI switch to include non-game content.
export function compile(sources) {
  const manifest = 'release.json';
  if (!sources.has(manifest)) fail(manifest, 'release', '/', 'Missing release manifest');
  const release = parse(manifest, sources.get(manifest));
  validate('release', release, manifest, 'release');
  const records = new Map();
  for (const file of [...sources.keys()].sort()) {
    if (file === manifest) continue;
    const module = parse(file, sources.get(file));
    validate('module', module, file, 'module');
    if (module.purpose !== 'game') fail(file, 'module', '/purpose', 'Excluded from production: ' + module.purpose);
    module.definitions.forEach((entry, index) => {
      const prefix = '/definitions/' + index;
      const label = module.type + ':' + (entry.id ?? '#' + index);
      validate('definition', entry, file, label, prefix);
      validate(module.type, entry.data, file, label, prefix + '/data');
      if (records.has(label)) fail(file, label, prefix + '/id', 'Duplicate ID, first in ' + records.get(label).file);
      records.set(label, { file, prefix, record: { type: module.type, ...entry } });
    });
  }
  checkRelationships(records);
  const included = new Set();
  release.include.forEach((ref, i) => {
    const label = key(ref);
    const reject = reason => fail(manifest, label, '/include/' + i, reason);
    if (included.has(label)) reject('Duplicate release entry');
    const target = records.get(label);
    if (!target) reject('Unknown release reference');
    if (target.record.status !== 'active') reject('Cannot publish ' + target.record.status + ' from ' + target.file);
    included.add(label);
  });
  for (const [label, { file, prefix, record }] of records) {
    if (record.status === 'active' && !included.has(label)) {
      fail(file, label, prefix + '/status', 'Active definition missing from release.json');
    }
  }
  return [...included].sort().map(label => records.get(label).record);
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  }
  return value;
}

export function bundle(records) {
  const json = JSON.stringify(canonical(records)).replaceAll('<', '\\u003c');
  return '// Generated by npm run content:build. Edit content sources instead.\n' +
    'const SemitaeContent = createContentCatalog(1, ' + json + ');\n';
}
