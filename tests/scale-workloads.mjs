import assert from 'node:assert/strict';
import { readSources } from '../tools/compiler.mjs';
import { projectFile } from './world-sample.mjs';

export const workloads = {
  small: [100, 250, 25, 1000, 250],
  medium: [500, 1500, 150, 10000, 2500],
  large: [1000, 5000, 500, 50000, 10000],
};

// Count explicit edges, never their derived inverses. Registry references and
// qualification predicates are separate from these world and training links.
export function inventory(records) {
  let relationships = 0, qualifications = 0, leaves = 0;
  const counts = { skill: 0, activity: 0, location: 0 };
  function countLeaves(rule) {
    if (rule.rules) rule.rules.forEach(countLeaves);
    else leaves++;
  }
  function root(rule) {
    if (rule) { qualifications++; countLeaves(rule); }
  }
  for (const { type, data } of records) {
    if (!Object.hasOwn(counts, type)) continue;
    counts[type]++;
    relationships += (data.contributions?.length ?? 0) + (data.contexts?.length ?? 0) + Number(!!data.parent);
    for (const o of data.offerings ?? []) relationships += 1 + (o.overrides?.contributions?.length ?? 0);
    root(data.requirement);
    for (const c of data.contributions ?? []) root(c.learning);
    for (const o of data.offerings ?? []) for (const c of o.overrides?.contributions ?? []) root(c.learning);
    for (const item of Object.values(data.insights ?? {}).flat()) {
      root(item.rule);
      root(item.hintRule);
    }
    for (const option of data.refinements ?? []) Object.values(option.requirements ?? {}).forEach(root);
  }
  return { ...counts, relationships, qualifications, leaves };
}

export function syntheticSources(size) {
  const [skills, activities, locations, edges, roots] = workloads[size];
  const files = readSources(projectFile('content'));
  const manifest = JSON.parse(files.get('release.json'));
  // Production now exceeds 25 places. In the small in-memory fixture only,
  // omit empty leaves, duplicate meadow offerings and secondary training links
  // for the synthetic site and its links within the original fixed budgets.
  if (size === 'small') {
    const keep = d => !['generalStore','outskirts','villageSquare','deepWoodlands','woodlandMeadows'].includes(d.id);
    manifest.include = manifest.include.filter(d => d.type !== 'location' || keep(d));
    for (const [file, text] of files) {
      const mod = JSON.parse(text);
      if (mod.type === 'location') mod.definitions = mod.definitions.filter(keep);
      else if (mod.type === 'activity' && file !== 'activities/growth.json') {
        for (const { data } of mod.definitions) data.contributions = data.contributions.slice(0, 1);
      } else continue;
      files.set(file, JSON.stringify(mod));
    }
  }
  const originals = [];
  for (const [file, text] of files) {
    if (file === 'release.json') continue;
    const { type, definitions } = JSON.parse(text);
    originals.push(...definitions.map(d => ({ ...d, type })));
  }
  const initial = inventory(originals);
  const base = originals.find(r => r.type === 'skill' && r.id === 'scavenge');
  const ns = skills - initial.skill, na = activities - initial.activity, nl = locations - initial.location;
  const skillId = i => 'syntheticSkill' + (i % ns);
  const activityId = i => 'syntheticActivity' + (i % na);
  const siteId = i => 'syntheticPlace' + i;
  const definition = (id, data) => ({ id, name: id, status: 'active', data });
  const sites = Array.from({ length: nl }, (_, i) => definition(siteId(i), {
    description: 'Isolated benchmark site', available: true, order: 100 + i, offerings: [],
    parent: { type: 'location', id: i ? siteId(Math.floor((i - 1) / 6)) : 'gwendon' },
  }));
  const training = Array.from({ length: na }, (_, i) => definition(activityId(i), {
    description: 'Isolated benchmark activity', durationSeconds: 60, staminaCost: 1,
    exertion: 'light', fatigueTag: 'light', familiarityFloor: 0.2, contributions: [],
    attributeEffort: [{ attribute: 'Strength', perMinute: 1 }],
  }));
  const abilities = Array.from({ length: ns }, (_, i) => definition(skillId(i), {
    ...base.data, order: i + 200, classification: { primary: 'physical', secondary: ['survival'] },
    tags: ['movement', 'speed'], insights: {},
    // The fixture has one target activity. Copy one binding per effect.
    contexts: [...new Map(base.data.contexts.map(link => [link.effectId, link])).values()]
      .map(link => ({ ...link, activityId: activityId(i) })),
  }));
  const contribution = i => ({ skill: { type: 'skill', id: skillId(i) },
    discovery: i % 3 === 0 ? 0 : 3, experience: i % 3 === 1 ? 0 : 7 });
  for (let i = 0; i < na; i++) {
    const o = { id: 'syntheticOffering' + i, activity: { type: 'activity', id: activityId(i) } };
    if (i % 10 === 0) o.overrides = { contributions: [contribution(i + 1)] };
    sites[i % nl].data.offerings.push(o);
  }
  const groups = { skill: abilities, activity: training, location: sites };
  const added = Object.entries(groups).flatMap(([type, rows]) => rows.map(d => ({ ...d, type })));
  const remaining = edges - initial.relationships - inventory(added).relationships;
  for (let i = 0; i < remaining; i++) {
    training[i % na].data.contributions.push(contribution(i % na + Math.floor(i / na)));
  }
  for (let i = 0; i < roots - initial.qualifications; i++) {
    const paths = abilities[i % ns].data.insights[50] ??= [];
    paths.push({ name: 'Path ' + i, hint: 'Benchmark only', rule: { type: 'all', rules: [
      { type: 'attribute', attribute: 'Strength', min: 10 },
      { type: 'any', rules: [
        { type: 'skill', skillId: skillId(i) },
        { type: 'activityCount', activityId: activityId(i), min: 1 },
      ] },
    ] } });
  }
  const result = inventory([...originals, ...added]);
  assert.deepEqual([result.skill, result.activity, result.location, result.relationships, result.qualifications], workloads[size]);
  // Never write these modules, the test manifest or its bundle to disk.
  for (const [type, rows] of Object.entries(groups)) {
    for (let i = 0; i < rows.length; i += 100) {
      const module = { schemaVersion: 1, purpose: 'synthetic', type, definitions: rows.slice(i, i + 100) };
      for (const { id } of module.definitions) manifest.include.push({ type, id });
      files.set('synthetic/' + type + i + '.json', JSON.stringify({ ...module, purpose: 'game' }));
    }
  }
  files.set('release.json', JSON.stringify(manifest));
  return files;
}
