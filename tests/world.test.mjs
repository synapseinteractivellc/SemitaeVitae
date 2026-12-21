import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { bundle, compile, readSources } from '../tools/compiler.mjs';
import { projectFile, sampleWorld } from './world-sample.mjs';

const source = file => readFileSync(projectFile(file), 'utf8');
function world(files) {
  return runInNewContext([source('js/content/catalog.js'), bundle(compile(files)),
    source('js/content/world.js'), 'WORLD'].join('\n'));
}

test('Gwendon contains the Living Woodland sites and canonical offerings', () => {
  const files = readSources(projectFile('content'));
  const w = world(files);
  assert.equal(w.location('gwendon').data.parent, null);
  assert.equal(w.children('gwendon').length, 14);
  assert.ok(!w.location('exampleAnnex'));
  const sites = { swordPractice: 'trainingYard', unarmedPractice: 'trainingYard',
    running: 'trainingYard', gatherBranches: 'woodlands', meditation: 'yourHome', resting: 'yourHome',
    mineIronOre: 'ironMine', breakStone: 'ironMine', carryMaterials: 'ironMine',
    smeltIronOre: 'blacksmith', forgeIronNails: 'blacksmith', forgeIronDagger: 'blacksmith',
    forgeIronSword: 'blacksmith', liftWeights: 'trainingYard', physicalExercise: 'trainingYard',
    fellTree: 'loggingGrounds', collectDeadwood: 'woodlands', sawLogs: 'carpentersWorkshop',
    carveToolHandle: 'carpentersWorkshop', carveWoodenStaff: 'carpentersWorkshop',
    gatherMedicinalHerbs: 'woodlandTrails', prepareMedicinalHerbs: 'herbalist',
    gatherWildBerries: 'woodlands', gatherMushrooms: 'woodlands', gatherEdibleRoots: 'woodlands',
    fishRiver: 'riverbank', exploreWoodlandTrails: 'woodlandTrails' };
  assert.deepEqual(Object.keys(w.activities).sort(), Object.keys(sites).sort());
  for (const [id, locationId] of Object.entries(sites)) {
    assert.equal(w.offering(id).locationId, locationId);
    assert.equal(w.offering(id).id, id);
  }
  assert.equal(compile(files).filter(r => r.type === 'skill').length, 21);
});

test('local contributions replace both channels independently and never mutate shared defaults', () => {
  const w = world(sampleWorld());
  const local = w.offering('annexLaps');
  assert.ok(Object.isFrozen(local) && Object.isFrozen(local.discovery));
  assert.deepEqual({ ...local.discovery }, { footwork: 3 });
  assert.deepEqual({ ...local.experience }, { running: 7 });
  assert.equal(Object.keys(w.activities).length, 27);
  for (const a of [w.activities.running, w.offering('running'), w.offering('annexDefault')]) {
    assert.deepEqual([a.duration, a.staminaCost, a.discovery.running, a.experience.running], [120, 4, 10, 10]);
  }
});

test('adding or moving an independent file leaves both parents and activity sources intact', () => {
  const files = sampleWorld(place => {
    place.name = 'Renamed Annex';
    place.data.parent.id = 'trainingYard';
  });
  for (const [name, text] of readSources(projectFile('content'))) {
    if (name !== 'release.json') assert.equal(files.get(name), text);
  }
  const w = world(files);
  assert.equal(w.children('gwendon').length, 14);
  assert.equal(w.children('trainingYard')[0].id, 'exampleAnnex');
  assert.equal(w.offering('annexLaps').location, 'Renamed Annex');
  assert.equal(w.offering('annexLaps').locationId, 'exampleAnnex');
});

test('demo purpose remains excluded even with explicit manifest entry', () => {
  assert.throws(() => compile(sampleWorld((_, m) => { m.purpose = 'demonstration'; })), /Excluded from production/);
});

test('availability must be authored, even when the parent is available', () => {
  assert.throws(() => compile(sampleWorld(place => delete place.data.available)),
    /world\/annex.json.*exampleAnnex.*available/);
});

for (const [reason, change] of [
  [/missingAttribute/, effort => { effort[0].attribute = 'missingAttribute'; }],
  [/Duplicate attribute effort/, effort => effort.push(effort[0])],
]) {
  test('validate activity effort ' + reason, () => {
    const files = readSources(projectFile('content'));
    const path = 'activities/growth.json';
    const module = JSON.parse(files.get(path));
    change(module.definitions[0].data.attributeEffort);
    files.set(path, JSON.stringify(module));
    assert.throws(() => compile(files), error => {
      assert.match(error.message, /activities\/growth.json.*swordPractice.*attributeEffort/);
      assert.match(error.message, reason);
      return true;
    });
  });
}

for (const [name, edit, reason] of [
  ['unknown local skill', o => o.contributions[0].skill.id = 'missingSkill', /contributions\/0\/skill\/id.*missingSkill/],
  ['duplicate skill', o => o.contributions.push(o.contributions[0]), /Duplicate contribution/],
  ['negative cost', o => o.staminaCost = -1, /staminaCost/],
  ['unknown tuning field', o => o.difficulty = 2, /difficulty/],
  ['incomplete XP entry', o => delete o.contributions[0].experience, /experience/],
]) {
  test('reject ' + name, () => {
    const files = sampleWorld(place => edit(place.data.offerings[0].overrides));
    assert.throws(() => compile(files), error => {
      assert.match(error.message, /world\/annex.json.*exampleAnnex.*offerings\/0\/overrides/);
      assert.match(error.message, reason);
      return true;
    });
  });
}
