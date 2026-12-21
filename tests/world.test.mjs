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

test('Gwendon contains Into the Wilds sites and canonical offerings', () => {
  const files = readSources(projectFile('content'));
  const w = world(files);
  assert.equal(w.location('gwendon').data.parent, null);
  assert.equal(w.children('gwendon').length, 21);
  assert.ok(!w.location('exampleAnnex'));
  const sites = { swordPractice: 'martialYard', unarmedPractice: 'martialYard',
    running: 'exerciseYard', gatherBranches: 'woodlands', meditation: 'yourHome', resting: 'yourHome',
    mineIronOre: 'ironMine', breakStone: 'ironMine', carryMaterials: 'ironMine',
    smeltIronOre: 'blacksmith', forgeIronNails: 'blacksmith', forgeIronDagger: 'blacksmith',
    forgeIronSword: 'blacksmith', liftWeights: 'exerciseYard', physicalExercise: 'exerciseYard',
    fellTree: 'loggingGrounds', collectDeadwood: 'woodlands', sawLogs: 'carpentersWorkshop',
    carveToolHandle: 'carpentersWorkshop', carveWoodenStaff: 'carpentersWorkshop',
    gatherMedicinalHerbs: 'woodlandTrails', prepareMedicinalHerbs: 'herbalist',
    gatherWildBerries: 'woodlands', gatherMushrooms: 'woodlands', gatherEdibleRoots: 'woodlands',
    fishRiver: 'riverbank', exploreWoodlandTrails: 'woodlandTrails',
    swimLaps: 'riverbank', silentMovement: 'woodlandTrails', sprintDrills: 'exerciseYard',
    stretching: 'exerciseYard', controlledBreathing: 'exerciseYard', practiceFootwork: 'martialYard',
    spearPractice: 'martialYard', axePractice: 'martialYard', daggerPractice: 'martialYard',
    shieldPractice: 'martialYard', staffPractice: 'martialYard', defensiveForms: 'martialYard',
    rapidStrikes: 'martialYard', thrustingDrills: 'martialYard', combinedWeaponDrill: 'martialYard',
    bowPractice: 'archeryRange', throwingPractice: 'archeryRange', precisionShooting: 'archeryRange',
    climbTrainingWall: 'obstacleCourse', practiceBalance: 'obstacleCourse', practiceJumps: 'obstacleCourse',
    completeObstacleCourse: 'obstacleCourse', forgeIronSpear: 'blacksmith', forgeIronAxe: 'blacksmith',
    forgeThrowingKnife: 'blacksmith', craftWoodenBow: 'carpentersWorkshop', craftWoodenShield: 'carpentersWorkshop',
    craftWoodenArrows: 'carpentersWorkshop', craftWoodenShaft: 'carpentersWorkshop' };
  for (const subject of ['History','NaturalWorld','MagicalTheory','Anatomy','CraftingTheory','System']) {
    for (const mode of ['read','study','visualize']) sites[mode + subject] = 'library';
  }
  for (const id of ['senseAmbientMana','senseInternalMana','manipulateMana','maintainManaFlow',
    'infuseStone','infuseIron','infuseWood','manaRecovery']) sites[id] = 'magesWorkshop';
  for (const id of ['introspection','contemplateSoul','examineSpiritualPhenomena','practiceRitualForms',
    'prepareRitualSpace']) sites[id] = 'temple';
  Object.assign(sites, { mentalRehearsal:'library', listenSurroundings:'woodlandTrails',
    localizeSounds:'woodlandTrails', examineItem:'gwendon' });
  assert.equal(w.offering('templeMeditation').locationId,'temple');
  const additions = {
    farmlands: 'harvestWheat harvestVegetables harvestFiberCrops tendFields millWheat',
    huntingGrounds: 'searchAnimalTracks examineAnimalTracks followAnimalTrails huntWildRabbit huntPheasant huntDeer trapWildRabbit trapPheasant',
    tannery: 'skinWildRabbit skinDeer skinAnimal tanHide craftLeatherGloves craftLeatherBoots craftLeatherArmor',
    tailorsWorkshop: 'spinThread weaveCloth sewClothShirt sewClothTrousers craftPaddedArmor',
    tavern: 'butcherWildRabbit butcherPheasant butcherDeer butcherAnimal bakeBread cookFish roastMeat cookVegetableStew makeBerryPreserve cookHeartyStew',
    herbalist: 'prepareMinorHealingSalve prepareMinorStaminaPotion prepareMinorManaPotion prepareMinorFocusPotion',
    ironMine: 'mineCopperOre searchGemstones',
    blacksmith: 'smeltCopperOre',
    jewelersWorkshop: 'polishGemstone craftCopperRing craftCopperPendant craftGemstoneRing craftGemstonePendant',
    magesWorkshop: 'runeInscription magicalBinding gemstoneEnchantment',
  };
  for (const [site, ids] of Object.entries(additions)) for (const id of ids.split(' ')) sites[id] = site;
  assert.deepEqual(Object.keys(w.activities).sort(), Object.keys(sites).sort());
  for (const [id, locationId] of Object.entries(sites)) {
    assert.equal(w.offering(id).locationId, locationId);
    assert.equal(w.offering(id).id, id);
  }
  assert.equal(compile(files).filter(r => r.type === 'skill').length, 53);
});

test('local contributions replace both channels independently and never mutate shared defaults', () => {
  const w = world(sampleWorld());
  const local = w.offering('annexLaps');
  assert.ok(Object.isFrozen(local) && Object.isFrozen(local.discovery));
  assert.deepEqual({ ...local.discovery }, { footwork: 3 });
  assert.deepEqual({ ...local.experience }, { running: 7 });
  assert.equal(Object.keys(w.activities).length, 141);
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
  assert.equal(w.children('gwendon').length, 21);
  assert.ok(w.children('trainingYard').some(p => p.id === 'exampleAnnex'));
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
