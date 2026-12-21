import { test } from 'node:test';
import { bundle, compile } from '../tools/compiler.mjs';
import { sampleWorld } from './world-sample.mjs';
import { sampleSkills } from './skill-sample.mjs';
import harness from './growth-harness.cjs';

const scenario = (name, fn, files) => test(name, () =>
  harness.run(fn, undefined, files && bundle(compile(files))));

scenario('all Growth state, narrative and development survive a round trip', () => {
  const c = fixture(['running', 'basicSwordsmanship', 'footwork']);
  c.locationId = 'trainingYard';
  c.resources = { Health: 63, Mana: 12.45, Stamina: 77.75, Focus: 49.25 };
  c.devView = true;
  c.timeBank = 4321.75;
  setTimeSpeed(c, 0);
  c.elapsedWorldTime = 20000;
  c.sleepHistory = [{ start: 10, end: 15000 }];
  c.wellRested = { start: 15000, duration: 21000, strength: .1 };
  c.autoSleep = true;
  c.sleepThreshold = 70;
  c.sleepMode = 'fatigue';
  c.autoRecovery = false;
  c.recoveryActivity = 'meditation';
  c.recoveryThreshold = 65;
  c.fatigue = 2.5;
  devSetNatural(c, 'Strength', 3);
  allocateGrowthPoint(c, 'Agility');
  processGrowth(c, 'running', 15);
  devSetSkillLevel(c, c.skills[1], 50);
  devSetDedication(c.skills[1], 599.75);
  queueSkillDiscovery(c, 'scavenge');
  declineSkillDiscovery(c);
  setRediscoveryEnabled(c, 'scavenge', false);
  processSkillDiscovery(c, 'meditation', 30);
  queueSkillDiscovery(c, 'observation');
  const raw = encodeSave(c, c.lastSavedAt);
  const loaded = decodeSave(raw);
  assert.deepEqual(loaded.character, c);
  initializeTime(loaded.character);
  initializeSkills(loaded.character);
  initializeGrowth(loaded.character);
  initializeBiology(loaded.character);
  applySession(loaded.session);
  assert.equal(timeSpeed, 0);
  assert.equal(encodeSave(loaded.character, c.lastSavedAt), raw);
  const doc = JSON.parse(raw);
  assert.ok(!('history' in doc.state || 'skillHistory' in doc.state || 'actionStatistics' in doc.state));
  assert.deepEqual(doc.presentation.journal, c.history);
  assert.deepEqual(doc.accomplishments.skillHistory, c.skillHistory);
});

scenario('permanent records outlive possession, narrative and repeated reloads', () => {
  const c = fixture(['running']);
  const skill = c.skills[0];
  skill.ancestry = [{ id: 'footwork' }];
  for (const level of [50, 75]) {
    devSetSkillLevel(c, skill, level);
    devSetDedication(skill, level === 50 ? 600 : 1800);
    assert.ok(resolveRefinement(c, skill.id, 'Sprint'));
  }
  c.elapsedWorldTime = 789;
  c.history.push({ type: 'growth', title: 'Running Lv. 100', description: 'Untrusted', worldTime: 7, age: 16 });
  devSetSkillLevel(c, skill, 100);
  assert.equal(c.skillHistory.running.mastery.worldTime, 789);
  assert.ok(contextualBenefits(c, 'running').efficiency > 0);
  const raw = encodeSave(c, 42);
  assert.ok(!raw.includes('"choice"'));
  const owned = decodeSave(raw).character;
  assert.deepEqual(owned.skills, c.skills);
  assert.deepEqual(owned.skillHistory, JSON.parse(JSON.stringify(c.skillHistory)));
  assert.equal(owned.skillHistory.running.mastery.ancestry[0].id, 'footwork');
  owned.skills[0] = null; // fixture only, no gameplay operation
  owned.history = [];
  owned.systemLog = [];
  const loaded = decodeSave(encodeSave(owned, 43)).character;
  initializeGrowth(loaded);
  assert.ok(evaluateRequirement(loaded, allRequirements(
    { type: 'highestSkillLevel', skillId: 'running', min: 100 },
    { type: 'historicalRefinement', skillId: 'running', level: 75, choice: 'sprint' },
    { type: 'mastery', skillId: 'running' })));
  assert.equal(evaluateRequirement(loaded, { type: 'skill', skillId: 'running' }), false);
  assert.equal(evaluateRequirement(loaded, { type: 'refinement', skillId: 'running', choice: 'sprint' }), false);
  assert.deepEqual(contextualBenefits(loaded, 'running'), { speed: 0, training: 0, efficiency: 0, recovery: 0 });
  assert.equal(loaded.history.length, 0);
});

scenario('action counters and unique facts stay compact across 100000 completions', () => {
  const c = fixture(['scavenge']);
  recordActionCompletion(c, 'running');
  const size = encodeSave(c, 10).length;
  for (let i = 1; i < 100000; i++) recordActionCompletion(c, 'running');
  assert.equal(c.history.length, 3);
  assert.ok(encodeSave(c, 10).length - size < 10);
  c.history = [];
  for (let i = 0; i < 100; i++) {
    addSystemLog(c, 'Test');
    devSetSkillLevel(c, c.skills[0], 50);
    devSetDedication(c.skills[0], 600);
    c.elapsedWorldTime++;
    assert.ok(resolveRefinement(c, 'scavenge', 'Balanced'));
  }
  assert.equal(c.skillHistory.scavenge.refinements.length, 1);
  assert.equal(c.systemLog.length, SYSTEM_LOG_LIMIT);
  const loaded = decodeSave(encodeSave(c, 11)).character;
  recordActionCompletion(loaded, 'running');
  assert.equal(loaded.history.some(e => e.type === 'firstSteps'), false);
  assert.ok(evaluateRequirement(loaded, { type: 'activityCount', activityId: 'running', min: 100001 }));
});

scenario('local cycle, automatic recovery and nested sleep resume exactly', () => {
  const c = fixture();
  c.locationId = 'exampleAnnex';
  c.resources.Stamina = 1;
  c.recoveryThreshold = 25;
  startAction(c, 'running', 'annexLaps');
  advanceSimulation(c, 23.25);
  const first = encodeSave(c, 10);
  const { state, session } = JSON.parse(first);
  assert.doesNotMatch(JSON.stringify({ state, session }), /Practice Annex|Run Laps|contributions|attributeEffort|"profile"/);
  const copy = decodeSave(first);
  applySession(copy.session);
  assert.equal(activeAction.elapsed, 23.25);
  assert.equal(activeAction.profile.locationId, 'exampleAnnex');
  advanceSimulation(copy.character, 49);
  assert.equal(activeAction.id, 'resting');
  assert.equal(suspendedAction.offeringId, 'annexLaps');
  assert.ok(beginSleep(copy.character, 120));
  advanceSleep(copy.character, 31.5);
  const checkpoint = encodeSave(copy.character, 11);
  function finish(actor) {
    advanceSleep(actor, 88.5);
    assert.equal(activeAction.elapsed, 12.25);
    advanceSimulation(actor, 420);
    assert.equal(activeAction.offeringId, 'annexLaps');
    assert.equal(activeAction.profile.duration, 60);
    return encodeSave(actor, 12);
  }
  const expected = finish(copy.character);
  const resumed = decodeSave(checkpoint);
  applySession(resumed.session);
  assert.equal(activeAction.elapsed, 31.5);
  assert.equal(beforeSleep.suspended.completedCycles, 1);
  assert.equal(finish(resumed.character), expected);
}, sampleWorld());

scenario('an expiring Well Rested bonus does not reprice an interrupted lap', () => {
  const c = fixture();
  c.wellRested = { start: 0, duration: 60, strength: .2 };
  startAction(c, 'running');
  advanceSimulation(c, 90);
  const saved = decodeSave(encodeSave(c, 10));
  applySession(saved.session);
  assert.equal(restedBonus(saved.character), 0);
  assert.equal(activeAction.profile.staminaCost, 3.2);
  advanceSimulation(saved.character, 30);
  assert.equal(activeAction.profile.staminaCost, 4);
  close(saved.character.resources.Stamina, 97);
});

scenario('discovered exceptional facts persist independently of qualification and selection', () => {
  const c = fixture(['exampleStride']);
  const s = c.skills[0];
  devSetSkillLevel(c, s, 50);
  devSetDedication(s, 600);
  c.discoveredRefinements.exampleStride = ['swift'];
  const restored = decodeSave(encodeSave(c, 8)).character;
  assert.deepEqual(restored.discoveredRefinements.exampleStride, ['swift']);
  assert.equal(resolveRefinement(restored, s.id, 'Swift Pace'), false);
  acquireSkill(restored, 'running');
  devSetNatural(restored, 'Agility', 1);
  assert.ok(resolveRefinement(restored, s.id, 'Swift Pace'));
  const loaded = decodeSave(encodeSave(restored, 9)).character;
  assert.equal(loaded.skills[0].refinements[0].refinementId, 'swift');
}, sampleSkills());

test('saved IDs resolve against renamed skill, refinement, activity and relocated site', () => {
  const files = sampleWorld();
  const raw = harness.run(() => {
    const c = fixture(['running']);
    c.locationId = 'exampleAnnex';
    devSetSkillLevel(c, c.skills[0], 50);
    devSetDedication(c.skills[0], 600);
    assert.ok(resolveRefinement(c, 'running', 'Sprint'));
    startAction(c, 'running', 'annexLaps');
    advanceSimulation(c, 4);
    return encodeSave(c, 100);
  }, undefined, bundle(compile(files)));
  function edit(path, id, change) {
    const module = JSON.parse(files.get(path));
    change(module.definitions.find(item => item.id === id));
    files.set(path, JSON.stringify(module));
  }
  edit('world/annex.json', 'exampleAnnex', d => {
    d.name = 'Relocated';
    d.data.parent.id = 'trainingYard';
  });
  edit('skills/running.json', 'running', d => {
    d.name = 'Renamed Skill';
    d.data.refinements.find(r => r.id === 'sprint').name = 'Renamed Sprint';
  });
  edit('activities/growth.json', 'running', d => { d.name = 'Renamed Laps'; });
  harness.run(raw => {
    const { character: c, session } = decodeSave(raw);
    assert.equal(WORLD.location(c.locationId).data.parent.id, 'trainingYard');
    assert.equal(SKILLS[c.skills[0].id].name, 'Renamed Skill');
    assert.equal(c.skills[0].refinements[0].choice, 'Renamed Sprint');
    assert.equal(c.skillHistory.running.refinements[0].choice, 'Renamed Sprint');
    assert.equal(session.active.profile.name, 'Renamed Laps');
    assert.equal(session.active.profile.location, 'Relocated');
    assert.equal(session.active.offeringId, 'annexLaps');
    assert.equal(session.active.elapsed, 4);
  }, raw, bundle(compile(files)));
});

scenario('malformed, incompatible and internally inconsistent saves fail before live state changes', () => {
  const c = fixture(['running']);
  startAction(c, 'running');
  advanceSimulation(c, 4);
  const raw = encodeSave(c, 4);
  for (const invalid of ['{', 'null', '[]', '{"__proto__":{}}']) assert.throws(() => decodeSave(invalid));
  for (const change of [
    d => d.schema++, d => delete d.accomplishments, d => d.state.name = '<bad>',
    d => d.state.equipmentBonuses = {}, d => d.state.skills[0].effects = {},
    d => d.state.resources.Mana = -1, d => d.state.fatigue = 37, d => d.state.timeBank = 1e10,
    d => d.state.locationId = 'lost', d => d.state.skills[1] = d.state.skills[0],
    d => d.state.skills[0].level = 101, d => d.state.skills[0].id = 'lost',
    d => d.state.skills[0].refinements.push({ level: 50, refinementId: 'missing' }),
    d => d.state.attributeSources.Strength.natural = 2, d => d.state.pendingDiscoveries.push('running'),
    d => d.state.discoveredRefinements.running = ['unknown'],
    d => d.accomplishments.actionStatistics.running.completedCycles = -1,
    d => delete d.accomplishments.skillHistory.running,
    d => d.accomplishments.skillHistory.running.highestLevel = 100,
    d => d.presentation.journal[0].age = '<bad>', d => d.presentation.systemLog = [null],
    d => d.session.active.offeringId = 'resting', d => d.session.active.elapsed = 120,
    d => d.session.suspended = d.session.active, d => d.session.sleep = { elapsed: 1, duration: 0 },
  ]) {
    const doc = JSON.parse(raw);
    change(doc);
    assert.throws(() => decodeSave(JSON.stringify(doc)), /Invalid save|Incompatible/, change.toString());
  }
  assert.equal(encodeSave(c, 4), raw);
  c.timeBank = NaN;
  assert.throws(() => encodeSave(c, 5), /Invalid number/);
});
