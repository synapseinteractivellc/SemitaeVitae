import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { bundle, compile, readSources } from '../tools/compiler.mjs';
import { inspectContent } from '../tools/diagnostics.mjs';
import harness from './growth-harness.cjs';
import { sampleSkills } from './skill-sample.mjs';
import { sampleWorld, projectFile } from './world-sample.mjs';
import { syntheticSources, inventory, workloads } from './scale-workloads.mjs';

const read = path => readFileSync(projectFile(path), 'utf8');
const prod = readSources(projectFile('content'));
const ids = rows => Array.from(rows, row => row.id).sort();
const offerings = rows => Array.from(rows, row => row.offeringId).sort();
function indexes(files) {
  return runInNewContext([read('js/content/catalog.js'), bundle(compile(files)),
    read('js/content/world.js'), '({catalog:SemitaeContent,world:WORLD})'].join('\n'));
}
function edit(files, path, change) {
  const doc = JSON.parse(files.get(path));
  change(doc.definitions);
  files.set(path, JSON.stringify(doc));
}

test('derived groups match independent scans of the full small workload', () => {
  const files = syntheticSources('small');
  const records = compile(files);
  const { catalog, world } = indexes(files);
  const skills = records.filter(r => r.type === 'skill');
  const activities = records.filter(r => r.type === 'activity');
  const locations = records.filter(r => r.type === 'location');
  for (const r of records) {
    assert.equal(catalog.get(r.type, r.id).name, r.name);
    if (r.type === 'classification') {
      assert.deepEqual(ids(catalog.byPrimary(r.id)), ids(skills.filter(s => s.data.classification.primary === r.id)));
      assert.deepEqual(ids(catalog.bySecondary(r.id)), ids(skills.filter(s => s.data.classification.secondary?.includes(r.id))));
    }
    if (r.type === 'effect') assert.deepEqual(ids(catalog.byEffect(r.id)), ids(skills.filter(s => s.data.effects.includes(r.id))));
    if (r.type === 'rarity') assert.deepEqual(ids(catalog.byRarity(r.id)), ids(skills.filter(s => s.data.rarity === r.id)));
    if (r.type === 'tag') for (const type of ['skill', 'activity', 'location']) {
      assert.deepEqual(ids(catalog.byTag(type, r.id)), ids(records.filter(s => s.type === type && s.data.tags?.includes(r.id))));
    }
  }
  const all = locations.flatMap(p => p.data.offerings);
  const targets = list => list.filter(x => x.discovery || x.experience).map(x => x.skill.id).sort();
  const effective = o => targets(o.overrides?.contributions ?? activities.find(a => a.id === o.activity.id).data.contributions);
  for (const p of locations) {
    assert.deepEqual(ids(world.children(p.id)), ids(locations.filter(other => other.data.parent?.id === p.id)));
    assert.deepEqual(offerings(world.offeringsAt(p.id)), ids(p.data.offerings));
    assert.deepEqual(ids(world.activitiesAt(p.id)), [...new Set(p.data.offerings.map(o => o.activity.id))].sort());
    for (const o of p.data.offerings) assert.deepEqual(ids(world.skillsForOffering(o.id)), effective(o));
  }
  for (const a of activities) {
    assert.deepEqual(ids(world.skillsForActivity(a.id)), targets(a.data.contributions));
    assert.deepEqual(ids(world.locationsForActivity(a.id)), ids(locations.filter(p => p.data.offerings.some(o => o.activity.id === a.id))));
    assert.deepEqual(offerings(world.offeringsForActivity(a.id)), ids(all.filter(o => o.activity.id === a.id)));
    assert.deepEqual(ids(catalog.contextualSkills(a.id)), ids(skills.filter(s => s.data.contexts.some(link => link.activityId === a.id))));
  }
  for (const s of skills) {
    assert.deepEqual(ids(world.activitiesForSkill(s.id)), ids(activities.filter(a => targets(a.data.contributions).includes(s.id))));
    assert.deepEqual(offerings(world.offeringsForSkill(s.id)), ids(all.filter(o => effective(o).includes(s.id))));
  }
  assert.throws(() => catalog.byPrimary('physical').pop(), /read only|delete property/i);
  assert.throws(() => world.activitiesAt('trainingYard').push(null), /extensible/);
  assert.equal(catalog.byPrimary('missing').length, 0);
  assert.equal(world.skillsForOffering('missing').length, 0);
});

test('add, rename, reclassify and retarget without editing an index', () => {
  const files = sampleSkills(data => { data.classification.secondary = ['mental']; });
  const before = indexes(files);
  assert.ok(before.catalog.bySecondary('mental').some(s => s.id === 'exampleStride'));
  assert.ok(before.catalog.requiredBy('skill', 'running').some(s => s.id === 'exampleStride'));
  assert.equal(before.catalog.requiredBy('skill', 'running').filter(s => s.id === 'exampleStride').length, 1);
  assert.deepEqual(ids(before.world.activitiesForSkill('exampleStride')), ['running', 'swordPractice']);
  edit(files, 'skills/exampleStride.json', ([s]) => {
    s.name = 'Renamed';
    s.data.classification = { primary: 'mental', secondary: ['physical'] };
    s.data.tags = ['speed'];
    s.data.contexts.forEach(link => { link.activityId = 'resting'; });
    s.data.insights = {};
    s.data.refinements[1].requirements[50].rules[0].skillId = 'observation';
  });
  edit(files, 'activities/growth.json', rows => {
    const link = rows.find(r => r.id === 'running').data.contributions.pop();
    rows.find(r => r.id === 'resting').data.contributions.push(link);
  });
  const { catalog, world } = indexes(files);
  const contains = rows => rows.some(s => s.id === 'exampleStride');
  assert.equal(catalog.get('skill', 'exampleStride').name, 'Renamed');
  assert.ok(!contains(catalog.bySecondary('mental')) && contains(catalog.byPrimary('mental')));
  assert.ok(!contains(catalog.byTag('skill', 'movement')) && contains(catalog.byTag('skill', 'speed')));
  assert.ok(!contains(catalog.contextualSkills('running')) && contains(catalog.contextualSkills('resting')));
  assert.ok(!contains(catalog.requiredBy('skill', 'running')) && contains(catalog.requiredBy('skill', 'observation')));
  assert.deepEqual(ids(world.activitiesForSkill('exampleStride')), ['resting', 'swordPractice']);
  assert.deepEqual(offerings(world.offeringsForSkill('exampleStride')), ['resting', 'swordPractice']);
});

test('relocation and local contribution replacement rebuild both directions', () => {
  const first = indexes(sampleWorld()).world;
  assert.equal(first.activitiesAt('exampleAnnex').length, 1);
  assert.equal(first.offeringsAt('exampleAnnex').length, 2);
  assert.deepEqual(ids(first.skillsForOffering('annexLaps')), ['footwork', 'running']);
  const { world } = indexes(sampleWorld(place => {
    place.data.parent.id = 'woodlands';
    place.name = 'Relocated';
    place.data.offerings[0].overrides.contributions = [];
    place.data.offerings[1].activity.id = 'meditation';
  }));
  assert.equal(world.children('woodlands')[0].name, 'Relocated');
  assert.ok(!ids(world.children('gwendon')).includes('exampleAnnex'));
  assert.deepEqual(ids(world.skillsForOffering('annexLaps')), []);
  assert.ok(!offerings(world.offeringsForSkill('running')).includes('annexLaps'));
  assert.ok(ids(world.skillsForActivity('running')).includes('running'));
  assert.deepEqual(ids(world.locationsForActivity('meditation')), ['exampleAnnex', 'temple', 'yourHome']);
});

test('source-aware diagnostics explain failed and passing branches with actual values', () => {
  const report = inspectContent(prod, 'skill', 'basicSwordsmanship');
  assert.equal(report.subject.file, 'skills/basicSwordsmanship.json');
  const root = report.conditions[0];
  const leaf = root.branches[0].branches[1];
  assert.equal(root.passed, false);
  assert.equal(leaf.condition.attribute, 'Strength');
  assert.equal(leaf.condition.min, 20);
  assert.equal(leaf.actual, 10);
  assert.equal(leaf.path, '/definitions/0/data/insights/50/0/rule/rules/0/rules/1');
  const raw = harness.run(() => {
    const c = fixture(['basicSwordsmanship']);
    devSetSkillLevel(c, c.skills[0], 50);
    devSetDedication(c.skills[0], 601);
    devSetNatural(c, 'Strength', 2);
    devSetNatural(c, 'Reaction', 2);
    return encodeSave(c, 1);
  });
  const saved = inspectContent(prod, 'skill', 'basicSwordsmanship', raw);
  assert.equal(saved.conditions[0].passed, true);
  assert.equal(saved.conditions[0].branches[0].branches[1].passed, false);
  assert.equal(saved.dedication[0].passed, true);
  assert.equal(saved.dedication[1].passed, false);
  const local = inspectContent(sampleWorld(), 'offering', 'annexLaps').offering;
  assert.equal(local.location.file, 'world/annex.json');
  assert.equal(local.activity.file, 'activities/growth.json');
  assert.equal(local.experience.running, 7);
  assert.equal(local.discovery.footwork, 3);
  const classification = inspectContent(prod, 'classification', 'martial');
  assert.ok(classification.secondary.some(item => item.key === 'skill:footwork' && item.file === 'skills/footwork.json'));
  assert.equal(inspectContent(prod, 'location', 'gwendon').parent, null);
  assert.throws(() => inspectContent(prod, 'location', 'ghost'), /location:ghost.*release.json/);
  assert.throws(() => inspectContent(sampleWorld(p => { p.data.offerings[0].activity.id = 'ghost'; }), 'location', 'exampleAnnex'),
    /world\/annex.json.*location:exampleAnnex.*offerings\/0\/activity\/id.*activity:ghost/);
});

test('scalability fixtures use exact workloads and leave the production bundle unchanged', () => {
  for (const [size, expected] of Object.entries(workloads)) {
    const counts = inventory(compile(syntheticSources(size)));
    assert.deepEqual([counts.skill, counts.activity, counts.location, counts.relationships, counts.qualifications], expected);
  }
  const output = read('js/generated/content.bundle.js');
  assert.equal(bundle(compile(readSources(projectFile('content')))), output);
  assert.doesNotMatch(output, /syntheticSkill|syntheticActivity|syntheticPlace|syntheticOffering/);
});
