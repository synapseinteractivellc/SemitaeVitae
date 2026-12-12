'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const read = name => readFileSync(join(__dirname, '..', name), 'utf8');
const source = [...read('game.html').matchAll(/script src="(js\/[^"]+)"/g)]
  .map(match => match[1]).filter(name => !['js/game.js', 'js/site.js'].includes(name)).map(read).join('\n');

function scenario(name, run) {
  test(name, () => {
    const context = { assert, structuredClone, performance: { now: () => 0 } };
    runInNewContext(source + '\n(' + run.toString() + ')()', context);
  });
}

scenario('all ordinary combinations conserve points at every rarity', () => {
  for (const id of Object.keys(SKILLS)) {
    for (const rarity of SKILL_RARITIES) {
      SKILLS[id].rarity = rarity;
      for (const first of refinementDefinitions(id)) {
        for (const second of refinementDefinitions(id)) {
          const skill = { id, level: 100, refinements: [] };
          const base = calculateSkillEffects(skill);
          for (const [level, choice] of [[50, first.name], [75, second.name]]) {
            skill.refinements.push({ level, choice });
            const result = calculateSkillEffects(skill);
            assert.deepEqual(result.inherent, base.inherent);
            const total = [...Object.values(result.inherent), ...Object.values(result.specialization)]
              .reduce((sum, value) => sum + value, 0);
            assert.ok(Math.abs(total - skillBudget(skill)) < 1e-9);
          }
        }
      }
    }
  }
});

scenario('unrefined activity rates, repeated choices and pending milestones', () => {
  const c = { skills: Object.keys(SKILLS).map(id => ({ id, level: 50 })) };
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10);
  for (const [id, training, efficiency, speed, recovery] of [
    ['swordPractice', .9, 2, 0, 0], ['unarmedPractice', .9, 2, 0, 0], ['running', .4, 2.2, 0, 0],
    ['gatherBranches', .5, .3, .7, 0], ['meditation', 1.3, 0, 0, .4],
  ]) {
    const result = contextualBenefits(c, id);
    [training, efficiency, speed, recovery].forEach((rate, i) =>
      close(result[['training','efficiency','speed','recovery'][i]], rate * .05));
  }
  const skill = c.skills[0];
  skill.breakthrough = { level: 50 };
  const accuracy = () => skillEffects(skill).specialization.accuracy / skillEffects(skill).refinableBudget;
  close(accuracy(), .25);
  skill.refinements = [{ level: 50, choice: 'Precision' }];
  close(accuracy(), .35);
  skill.level = skill.breakthrough.level = 75;
  close(accuracy(), .35);
  skill.refinements.push({ level: 75, choice: 'Precision' });
  close(accuracy(), .41);
  skill.refinements[1].choice = 'Power';
  close(accuracy(), .27);
  close(contextualBenefits(c, 'swordPractice').training, .06);
});

scenario('discovery, rediscovery, slot limits, natural growth and permanent sources', () => {
  const c = { history: [], attributes: { Strength: 10 }, elapsedWorldTime: 0, skills: [null] };
  initializeSkills(c);
  initializeGrowth(c);
  processSkillDiscovery(c, 'swordPractice', 600);
  assert.ok(declineSkillDiscovery(c));
  processSkillDiscovery(c, 'swordPractice', 300);
  assert.ok(acceptSkillDiscovery(c));
  assert.equal(getAvailableSkillSlots(c), 0);
  assert.equal(acquireSkill(c, 'running'), false);
  c.attributes.Strength += 50;
  const rule = { type: 'attribute', attribute: 'Strength', min: 12 };
  assert.ok(allocateGrowthPoint(c, 'Strength'));
  assert.ok(!evaluateRequirement(c, rule));
  c.attributeSources.Strength.natural = 1;
  assert.ok(evaluateRequirement(c, rule));
  assert.ok(!evaluateRequirement(c, { type: 'natural', attribute: 'Strength', min: 2 }));
});

scenario('earned breakthroughs, independent XP, familiarity, mastery and archived qualifications', () => {
  const c = { history: [], age: 16, elapsedWorldTime: 123, attributes: { Endurance: 10, Vitality: 10, Agility: 10, Willpower: 10 } };
  initializeSkills(c);
  initializeGrowth(c);
  acquireSkill(c, 'running');
  acquireSkill(c, 'conditioning');
  const [skill, other] = c.skills;
  for (const [level, effort] of [[49, 600], [74, 1800]]) {
    devSetSkillLevel(c, skill, level);
    skill.experience = skillXPRequired(level) - .01;
    processGrowth(c, 'running', 120);
    assert.ok(skillBlocked(skill));
    assert.ok(!resolveRefinement(c, 'running', 'Sprint'));
    const xp = other.experience;
    devSetDedication(skill, effort - 2);
    processGrowth(c, 'running', 120);
    assert.ok(other.experience > xp);
    assert.equal(skill.breakthrough.effort, effort);
    assert.ok(resolveRefinement(c, 'running', 'Sprint'));
    assert.ok(!resolveRefinement(c, 'running', 'Distance'));
  }
  assert.equal(other.familiarity.running, 8);
  assert.ok(other.experience < 30);
  assert.equal(familiarityMultiplier('running', 99999), .2);
  assert.equal(familiarityMultiplier('gatherBranches', 9999999), .001);
  devSetSkillLevel(c, skill, 99);
  skill.ancestry = [{ id: 'ancestor' }];
  skill.experience = skillXPRequired(99) - 1;
  processGrowth(c, 'running', 120);
  processGrowth(c, 'running', 12000);
  assert.equal(c.attributeSources.Endurance.natural, 1);
  assert.equal(skill.level, 100);
  assert.equal(skill.experience, 0);
  assert.equal(skillBudget(skill), 10);
  skill.ancestry[0].id = 'changed';
  const saved = JSON.parse(JSON.stringify(c));
  initializeGrowth(saved);
  initializeGrowth(saved);
  assert.equal(saved.history.filter(event => event.title?.includes('Mastered')).length, 1);
  assert.equal(saved.systemLog.filter(event => event.message.includes('mastered')).length, 1);
  assert.equal(growthToasts.filter(event => event.title.includes('Mastered')).length, 1);
  const mastery = saved.skillHistory.running.mastery;
  assert.equal(mastery.refinements.length, 2);
  assert.equal(mastery.ancestry[0].id, 'ancestor');
  assert.equal(mastery.worldTime, 123);
  const rule = type => ({ type, skillId: 'running', min: 100, choice: 'Sprint' });
  assert.ok(evaluateRequirement(saved, rule('refinement')));
  saved.skills[0] = null;
  assert.ok(!evaluateRequirement(saved, anyRequirement(rule('skill'), rule('skillLevel'), rule('refinement'))));
  assert.ok(evaluateRequirement(saved, allRequirements(rule('highestSkillLevel'), rule('mastery'),
    anyRequirement(rule('skill'), rule('historicalRefinement')))));
  saved.skillEvents.push({ type: 'merger', inputIds: ['running'], resultId: 'sample' });
  assert.ok(evaluateRequirement(saved, { type: 'merger', inputId: 'running' }));
  assert.ok(!evaluateRequirement(saved, { type: 'evolution', inputId: 'running' }));
});

scenario('legacy mastery retains original time and produces no new notification', () => {
  const c = { history: [{ type: 'growth', title: 'Running Lv. 100', worldTime: 1, age: 16 }],
    attributes: {}, skills: [{ id: 'running', level: 100 }], elapsedWorldTime: 50 };
  initializeGrowth(c);
  assert.equal(c.skillHistory.running.mastery.worldTime, 1);
  assert.equal(c.history.length, 1);
  assert.equal(growthToasts.length, 0);
});

scenario('exceptional choices require both discovery and qualification', () => {
  const c = { history: [], attributes: {}, elapsedWorldTime: 0 };
  initializeSkills(c);
  initializeGrowth(c);
  acquireSkill(c, 'gathering');
  const skill = c.skills[0];
  devSetSkillLevel(c, skill, 50);
  devSetDedication(skill, 600);
  REFINEMENTS.gathering.push({ name: 'Test', exceptional: true, rule: { type: 'skill', skillId: 'running' }, weights: { extra: 1 } });
  assert.ok(!resolveRefinement(c, skill.id, 'Test'));
  acquireSkill(c, 'running');
  assert.ok(!refinementOptions(c, skill).includes('Test'));
  c.discoveredRefinements.gathering = ['Test'];
  assert.ok(resolveRefinement(c, skill.id, 'Test'));
  assert.equal(skillEffects(skill).specialization.extra, 2);
  assert.equal(contextualBenefits(c, 'gatherBranches').speed, .0175);
});

scenario('accelerated time, bank depletion, recovery, fatigue and sleep', () => {
  const c = { history: [], attributes: { Endurance: 10, Vitality: 10, Agility: 10, Willpower: 10 }, raceTier: 'Red', resources: { Stamina: 5 } };
  initializeSkills(c);
  initializeGrowth(c);
  initializeTime(c);
  initializeBiology(c);
  globalThis.document = { hidden: false };
  accumulateOfflineTime(c, 9);
  assert.ok(setTimeSpeed(c, 10));
  performance.now = () => 1000;
  updateSimulation(c);
  assert.equal(c.timeBank, 0);
  assert.equal(c.elapsedWorldTime, 100);
  assert.equal(timeSpeed, 1);
  c.recoveryThreshold = 10;
  assert.ok(startAction(c, 'running'));
  advanceSimulation(c, 120);
  assert.equal(activeAction.id, 'resting');
  advanceSimulation(c, 240);
  assert.equal(activeAction.id, 'running');
  c.fatigue = 10;
  assert.ok(beginSleep(c, 3600));
  advanceSleep(c, 3600);
  assert.ok(c.fatigue < 10);
  assert.equal(activeAction.id, 'running');
});

scenario('ordinary insight paths unlock only qualified choices at each milestone', () => {
  const c = { history: [], attributes: { Strength: 10, Reaction: 10, Endurance: 10 }, elapsedWorldTime: 0 };
  initializeSkills(c);
  initializeGrowth(c);
  acquireSkill(c, 'basicSwordsmanship');
  acquireSkill(c, 'footwork');
  const [skill, footwork] = c.skills;
  devSetSkillLevel(c, skill, 50);
  devSetSkillLevel(c, footwork, 25);
  assert.deepEqual(refinementOptions(c, skill), ['Balanced', 'Precision']);
  assert.ok(resolveRefinement(c, skill.id, 'Precision'));
  devSetSkillLevel(c, skill, 75);
  assert.ok(!breakthroughReady(c, skill));
  devSetPermanent(c, 'Strength', 30);
  devSetNatural(c, 'Reaction', 3);
  assert.deepEqual(refinementOptions(c, skill), ['Balanced', 'Power']);
  devSetNatural(c, 'Endurance', 3);
  devSetSkillLevel(c, footwork, 50);
  assert.deepEqual(refinementOptions(c, skill), ['Balanced', 'Precision', 'Power', 'Defensive']);
  assert.ok(resolveRefinement(c, skill.id, 'Precision'));
  assert.equal(c.skillHistory.basicSwordsmanship.refinements.length, 2);
});
