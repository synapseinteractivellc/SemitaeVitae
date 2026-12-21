import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import Ajv from 'ajv';
import { checkRegistries } from './registries.mjs';
import { parseTree, getLocation, findNodeAtLocation, printParseErrorCode } from 'jsonc-parser';

const schema = JSON.parse(readFileSync(new URL('../schemas/content.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv({ strict: true, allErrors: true, ownProperties: true });
ajv.addSchema(schema, 'content');
const key = ref => ref.type + ':' + ref.id;

function fail(file, definition, path, message) {
  throw new Error(file + ' | ' + definition + ' | ' + (path || '/') + ' | ' + message);
}

// JSON.parse alone silently keeps the last value of a repeated property.
export function parse(file, text) {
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

function resolveRecord(records, status, reject, type, id, path) {
  const label = type + ':' + id;
  const target = records.get(label);
  if (!target) reject(path, 'Unknown reference ' + label);
  if (status === 'active' && target.record.status !== 'active') {
    reject(path, label + ' is ' + target.record.status + ', expected active');
  }
  return target.record;
}

function checkRelationships(records) {
  const parents = new Map();
  const selections = new Map();
  const offerings = new Map();
  for (const [source, { file, prefix, record }] of records) {
    const reject = (path, message) => fail(file, source, prefix + '/data/' + path, message);
    function resolve(ref, type, path) {
      if (ref.type !== type) reject(path + '/type', 'Expected ' + type + ', received ' + ref.type);
      resolveRecord(records, record.status, reject, type, ref.id, path + '/id');
    }
    function checkContributions(contributions, base) {
      const skills = new Set();
      contributions.forEach(({ skill }, i) => {
        const path = base + '/' + i + '/skill';
        resolve(skill, 'skill', path);
        if (skills.has(skill.id)) reject(path + '/id', 'Duplicate contribution to ' + key(skill));
        skills.add(skill.id);
      });
    }
    const data = record.data;
    if (record.type === 'wildlife') {
      if (!!data.methods.length !== !!data.carcass) reject('carcass', 'Only available wildlife must specify a carcass');
      if (data.carcass) resolveRecord(records, record.status, reject, 'item', data.carcass, 'carcass');
    }
    if (record.type === 'item' && data.rarity) {
      resolveRecord(records, record.status, reject, 'rarity', data.rarity, 'rarity');
    }
    if (record.type === 'location' && data.travel) {
      if (record.id === data.travel.from) reject('travel/from', 'Travel must connect distinct locations');
      resolveRecord(records, record.status, reject, 'location', data.travel.from, 'travel/from');
    }
    if (record.type === 'activity') {
      if (data.selection) {
        const { id, name, subject, focus } = data.selection;
        if (!selections.has(id)) selections.set(id, { name, pairs: new Set() });
        const group = selections.get(id);
        if (group.name !== name) reject('selection/name', 'Inconsistent activity name for ' + id);
        const pair = JSON.stringify([subject, focus]);
        if (group.pairs.has(pair)) reject('selection/focus', 'Duplicate configuration for ' + id + ' ' + pair);
        group.pairs.add(pair);
      }
      if (data.output) resolveRecord(records, record.status, reject, 'item', data.output.item, 'output/item');
      if (data.wildlife) {
        const target = resolveRecord(records, record.status, reject, 'wildlife', data.wildlife, 'wildlife');
        if (!target.data.methods.includes(data.selection.id)) reject('wildlife', 'Unavailable target for ' + data.selection.id);
        if (data.selection.subject !== target.name) reject('selection/subject', 'Expected ' + target.name);
        if (data.output.item !== target.data.carcass || data.output.quantity !== 1) {
          reject('output', 'Expected one ' + target.data.carcass);
        }
      } else if (['huntWildlife', 'trapWildlife'].includes(data.selection?.id)) {
        reject('wildlife', 'Missing wildlife target');
      }
      const products = new Set([data.output?.item]);
      data.additionalOutputs?.forEach(({ item }, i) => {
        const path = 'additionalOutputs/' + i + '/item';
        resolveRecord(records, record.status, reject, 'item', item, path);
        if (products.has(item)) reject(path, 'Duplicate output ' + item);
        products.add(item);
      });
      const ingredients = new Set();
      data.inputs?.forEach(({ item }, i) => {
        const path = 'inputs/' + i + '/item';
        resolveRecord(records, record.status, reject, 'item', item, path);
        if (ingredients.has(item)) reject(path, 'Duplicate ingredient ' + item);
        if (products.has(item)) reject(path, 'Input and output must differ');
        ingredients.add(item);
      });
      if (data.inputs && data.successChance !== undefined) reject('successChance', 'Random outcomes require input-free gathering');
      checkContributions(data.contributions, 'contributions');
      const attributes = new Set();
      data.attributeEffort.forEach(({ attribute }, i) => {
        const path = 'attributeEffort/' + i + '/attribute';
        resolveRecord(records, record.status, reject, 'attribute', attribute, path);
        if (attributes.has(attribute)) reject(path, 'Duplicate attribute effort for ' + attribute);
        attributes.add(attribute);
      });
    }
    if (record.type === 'location') {
      if (data.parent) {
        resolve(data.parent, 'location', 'parent');
        parents.set(source, key(data.parent));
      }
      data.offerings.forEach(({ id, activity, overrides }, i) => {
        const path = 'offerings/' + i;
        resolve(activity, 'activity', path + '/activity');
        if (overrides?.contributions) checkContributions(overrides.contributions, path + '/overrides/contributions');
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
export function compile(sources, origins = undefined) {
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
      // Growth's permanent attribute keys use their original capitalisation.
      if (module.type !== 'attribute') validate('id', entry.id, file, label, prefix + '/id');
      validate(module.type, entry.data, file, label, prefix + '/data');
      if (records.has(label)) fail(file, label, prefix + '/id', 'Duplicate ID, first in ' + records.get(label).file);
      records.set(label, { file, prefix, record: { type: module.type, ...entry } });
    });
  }
  checkRelationships(records);
  checkRegistries(records, fail, resolveRecord);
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
  origins?.clear();
  return [...included].sort().map(label => {
    const { file, prefix, record } = records.get(label);
    origins?.set(label, { file, prefix });
    return record;
  });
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
