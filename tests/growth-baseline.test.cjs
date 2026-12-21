'use strict';
const test = require('node:test');
const { baseline, runFoundations: run } = require('./growth-harness.cjs');

test('Growth catalog, discovery thresholds, XP curve and rarity budgets', () => run(() => {
  assert.deepEqual(Object.keys(SKILLS).sort(), Object.keys(ref.skills).sort());
  assert.deepEqual(Object.keys(ACTIONS).sort(), Object.keys(ref.activities).sort());
  const c = fixture();
  assert.equal(c.skills.length, 10);
  for (const [id, skill] of Object.entries(ref.skills)) {
    assert.equal(SKILLS[id].name, skill.name);
    assert.equal(SKILLS[id].rarity, skill.rarity);
    assert.equal(getDiscoveryThreshold(c, id), skill.threshold);
    c.declinedSkills[id] = { timesDeclined: 1 };
    assert.equal(getDiscoveryThreshold(c, id), skill.threshold / 2);
  }
  ref.xp.forEach((xp, i) => assert.equal(skillXPRequired(i + 1), xp, 'level ' + (i + 1)));
  for (const [rarity, values] of Object.entries(ref.budgets)) {
    SKILLS.running.rarity = rarity;
    [1, 50, 75, 100].forEach((level, i) =>
      close(skillBudget({ id: 'running', level }), values[i], rarity + ' ' + level));
  }
}));

for (const id of Object.keys(baseline.activities)) {
  test(id + ' — partial cycle, stamina, fatigue, discovery, XP and attribute effort', () => run(id => {
    const expected = ref.activities[id];
    const minutes = expected.duration / 60;
    const c = fixture();
    c.resources.Stamina = 50;
    c.fatigue = 5;
    const profile = actionProfile(c, id);
    for (const key of ['name', 'location', 'duration', 'staminaCost', 'recoveryRate']) {
      assert.equal(profile[key], expected[key], key);
    }
    assert.ok(startAction(c, id));
    const net = expected.recoveryRate * minutes - expected.staminaCost;
    advanceSimulation(c, expected.duration / 2);
    close(c.resources.Stamina, 50 + net / 2);
    assert.equal(c.actionStatistics[id].completedCycles, 0);
    assert.equal(Object.keys(c.discoveryProgress).length, 0);
    advanceSimulation(c, expected.duration / 2);
    close(c.resources.Stamina, 50 + net);
    close(c.fatigue, 5 + expected.fatiguePerHour * minutes / 60);
    assert.equal(c.actionStatistics[id].completedCycles, 1);
    close(c.actionStatistics[id].totalWorldSeconds, expected.duration);
    for (const skill of Object.keys(ref.skills)) {
      close(c.discoveryProgress[skill] ?? 0, (expected.discoveryPerMinute[skill] ?? 0) * minutes, skill);
    }
    for (const [name, source] of Object.entries(c.attributeSources)) {
      close(source.effort, (expected.attributeEffortPerMinute[name] ?? 0) * minutes, name);
    }

    // Isolate raw proficiency from action bonuses and discovery.
    const trained = fixture(Object.keys(ref.skills));
    processGrowth(trained, id, expected.duration);
    for (const skill of trained.skills) {
      const rate = expected.xpPerMinute[skill.id] ?? 0;
      close(skill.experience, rate * minutes, skill.id);
      close(skill.familiarity[id] ?? 0, rate ? minutes : 0);
    }
    close(familiarityMultiplier(id, 300), .5);
    close(familiarityMultiplier(id, 1e7), expected.familiarityFloor);
  }, id));
}

test('all skill allocations, repeated and mixed refinements, contextual benefit scopes', () => run(() => {
  for (const [id, expected] of Object.entries(ref.skills)) {
    const c = fixture([id]);
    const skill = c.skills[0];
    skill.level = 100;
    for (const action of Object.keys(ref.activities)) {
      const benefits = contextualBenefits(c, action);
      for (const stat of ['speed', 'efficiency', 'training', 'recovery']) {
        close(benefits[stat], expected.level100Benefits[action]?.[stat] ?? 0, [id, action, stat].join('/'));
      }
    }
    const choices = Object.keys(expected.choices);
    assert.deepEqual(refinementDefinitions(id).map(r => r.name), choices);
    function check(records, shares) {
      skill.refinements = records.map((choice, i) => ({ level: i ? 75 : 50, choice }));
      const result = skillEffects(skill);
      const protectedPoints = 10 * expected.inherentShare;
      close(result.inherentBudget, protectedPoints, id);
      close(result.refinableBudget, 10 - protectedPoints, id);
      for (const [key, weight] of Object.entries(expected.inherent)) {
        close(result.inherent[key], protectedPoints * weight, id + '/' + key);
      }
      const weights = [expected.original, ...records.map(name => expected.choices[name])];
      for (const key of new Set(weights.flatMap(profile => Object.keys(profile)))) {
        const fraction = weights.reduce((sum, profile, i) => sum + shares[i] * (profile[key] ?? 0), 0);
        close(result.specialization[key], (10 - protectedPoints) * fraction, [id, ...records, key].join('/'));
      }
    }
    check([], [1]);
    for (const first of choices) {
      check([first], [.5, .5]);
      for (const second of choices) check([first, second], [.2, .4, .4]);
    }
  }
}));

test('all Common gates require completed effort and a permanent selection', () => run(() => {
  for (const id of Object.keys(ref.skills)) {
    const c = fixture([id]);
    const skill = c.skills[0];
    for (const level of [50, 75]) {
      devSetSkillLevel(c, skill, level);
      skill.breakthrough.effort = ref.dedication[level] - .01;
      assert.equal(breakthroughReady(c, skill), false);
      assert.equal(resolveRefinement(c, id, 'Balanced'), false);
      skill.breakthrough.effort = ref.dedication[level];
      assert.ok(breakthroughReady(c, skill));
      assert.ok(skillBlocked(skill));
      assert.equal(skill.refinements.length, level === 50 ? 0 : 1);
      assert.ok(resolveRefinement(c, id, 'Balanced'));
      assert.equal(resolveRefinement(c, id, 'Balanced'), false);
    }
  }
}));

test('combined training modifies XP, effort and dedication but leaves discovery unchanged', () => run(() => {
  const c = fixture(['basicSwordsmanship', 'footwork']);
  const [sword, footwork] = c.skills;
  devSetSkillLevel(c, sword, 50);
  assert.ok(startAction(c, 'swordPractice'));
  advanceSimulation(c, 60);
  close(sword.breakthrough.effort, 1.03);
  close(footwork.experience, 10.3);
  close(c.attributeSources.Strength.effort, 1.03);
  close(c.discoveryProgress.conditioning, 6);
  close(c.resources.Stamina, 100 - 1.7 / 1.0206 + .1);
}));

test('refined Gathering changes real duration while credit uses the nominal cycle', () => run(() => {
  const c = fixture(['gathering']);
  const skill = c.skills[0];
  devSetSkillLevel(c, skill, 50);
  devSetDedication(skill, 600);
  assert.ok(resolveRefinement(c, skill.id, 'Quick Collection'));
  const profile = actionProfile(c, 'gatherBranches');
  close(profile.duration, 30 / 1.037);
  close(profile.staminaCost, .5 / 1.013);
  assert.ok(startAction(c, 'gatherBranches'));
  advanceSimulation(c, profile.duration);
  close(skill.experience, 5);
  close(skill.familiarity.gatherBranches, .5);
  close(c.discoveryProgress.observation, 5);
  close(c.attributeSources.Perception.effort, .5);
}));

test('Conditioning specializations trade martial against running efficiency', () => run(() => {
  const c = fixture(['conditioning']);
  const skill = c.skills[0];
  for (const level of [50, 75]) {
    devSetSkillLevel(c, skill, level);
    devSetDedication(skill, ref.dedication[level]);
    assert.ok(resolveRefinement(c, skill.id, 'Martial Endurance'));
  }
  close(contextualBenefits(c, 'swordPractice').efficiency, .093);
  close(contextualBenefits(c, 'unarmedPractice').efficiency, .093);
  close(contextualBenefits(c, 'running').efficiency, .057);
  close(contextualBenefits(c, 'gatherBranches').efficiency, 0);
}));

test('fatigued meditation halves the penalty and applies training only to owned progression', () => run(() => {
  const c = fixture(['meditation']);
  devSetSkillLevel(c, c.skills[0], 10);
  c.fatigue = 24.005;
  c.resources.Stamina = 50;
  assert.ok(startAction(c, 'meditation'));
  advanceSimulation(c, 120);
  close(c.fatigue, 24);
  close(c.resources.Stamina, 51.004);
  close(c.skills[0].experience, 15.09);
  close(c.attributeSources.Focus.effort, 1.509);
  close(c.discoveryProgress.manaSense, 15);
}));

test('natural thresholds consume effort independently of allocated points and stop at +3', () => run(() => {
  const c = fixture();
  assert.ok(allocateGrowthPoint(c, 'Strength'));
  const a = c.attributeSources.Strength;
  for (const [index, threshold] of [200, 2400, 9000].entries()) {
    processGrowth(c, 'swordPractice', (threshold - 1) * 60);
    assert.equal(a.natural, index);
    processGrowth(c, 'swordPractice', 60);
    assert.equal(a.natural, index + 1);
    assert.equal(a.effort, 0);
  }
  processGrowth(c, 'swordPractice', 60000);
  assert.equal(c.attributes.Strength, 14);
  assert.equal(a.effort, 0);
  assert.equal(c.freePoints, 1);
}));

test('accelerated discovery interrupts the clock and charges only processed bonus time', () => run(() => {
  const c = fixture();
  accumulateOfflineTime(c, 100000);
  assert.equal(c.timeBank, 86400);
  assert.ok(startAction(c, 'swordPractice'));
  assert.ok(setTimeSpeed(c, 10));
  tick(c, 10);
  assert.equal(c.elapsedWorldTime, 600);
  assert.equal(c.timeBank, 86346);
  assert.equal(getPendingDiscovery(c), 'basicSwordsmanship');
  tick(c, 5);
  assert.equal(c.elapsedWorldTime, 600);
  assert.equal(c.timeBank, 86346);
  assert.ok(declineSkillDiscovery(c));
  tick(c, 3);
  assert.equal(getPendingDiscovery(c), 'basicSwordsmanship');
  assert.ok(declineSkillDiscovery(c));
  assert.equal(isRediscoveryEnabled(c, 'basicSwordsmanship'), false);
  tick(c, 3);
  assert.equal(c.discoveryProgress.basicSwordsmanship, 0);
  assert.ok(setTimeSpeed(c, 0));
  tick(c, 10);
  assert.equal(c.elapsedWorldTime, 1200);
}));

test('fatigue bands, automatic sleep, rolling allowance and Well Rested decay', () => run(() => {
  const c = fixture();
  for (const [fatigue, effect] of [[16, 1], [17, .95], [18, .9], [21, .7], [24, .5], [30, .3], [36, .1]]) {
    c.fatigue = fatigue;
    close(fatigueEffect(c), effect);
  }
  c.fatigue = 18;
  c.autoSleep = true;
  c.timeBank = 900;
  assert.ok(startAction(c, 'running'));
  assert.ok(setTimeSpeed(c, 5));
  tick(c, 1);
  assert.equal(activeAction.id, 'sleeping');
  tick(c, 30);
  assert.equal(activeAction.id, 'running');
  assert.equal(c.timeBank, 900);
  assert.equal(c.elapsedWorldTime, 28800);
  assert.equal(c.fatigue, 0);
  assert.equal(sleepAllowance(c), 7200);
  close(restedBonus(c), .2);
  close(activeAction.profile.staminaCost, 3.2);
  c.elapsedWorldTime += 27000;
  close(restedBonus(c), .1);
  c.elapsedWorldTime += 16200;
  close(restedBonus(c), 0);
}));
