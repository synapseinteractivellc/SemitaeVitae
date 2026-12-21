import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bundle, compile, readSources } from '../tools/compiler.mjs';
import { projectFile } from './world-sample.mjs';
import { sampleSkills } from './skill-sample.mjs';
import harness from './growth-harness.cjs';

const demo = bundle(compile(sampleSkills()));
const scenario = (name, fn) => test(name, () => harness.run(fn, undefined, demo));

test('the independent skill cannot enter production as demonstration content', () => {
  assert.throws(() => compile(sampleSkills((_, m) => { m.purpose = 'demonstration'; })), /Excluded from production/);
  const prod = readSources(projectFile('content'));
  const data = compile(prod);
  assert.equal(data.filter(d => d.type === 'skill').length, 34);
  assert.ok(!bundle(data).includes('exampleStride'));
  assert.equal(demo, bundle(compile(new Map([...sampleSkills()].reverse()))));
  prod.delete('skills/running.json');
  assert.throws(() => compile(prod), /Unknown reference skill:running/);
});

scenario('discovery only and XP only activities are independent in both directions', () => {
  const c = fixture();
  processSkillDiscovery(c, 'swordPractice', 60);
  assert.equal(c.discoveryProgress.exampleStride, undefined);
  processSkillDiscovery(c, 'running', 60);
  assert.equal(c.discoveryProgress.exampleStride, 3);
  processSkillDiscovery(c, 'running', 60);
  assert.equal(getPendingDiscovery(c), 'exampleStride');
  assert.ok(acceptSkillDiscovery(c));
  const skill = c.skills[0];
  processGrowth(c, 'running', 60);
  assert.equal(skill.experience, 0);
  assert.equal(skill.familiarity.running, undefined);
  processGrowth(c, 'swordPractice', 60);
  assert.equal(skill.experience, 7);
});

scenario('authored insight requires a current skill plus either a count or archived mastery', () => {
  const c = fixture(['exampleStride']);
  const s = c.skills[0];
  devSetSkillLevel(c, s, 50);
  c.actionStatistics.running = { completedCycles: 3 };
  assert.equal(breakthroughReady(c, s), false);
  acquireSkill(c, 'running');
  assert.equal(breakthroughReady(c, s), true);
  c.actionStatistics.running.completedCycles--;
  assert.equal(breakthroughReady(c, s), false);
  c.skillHistory.footwork = { mastery: { skillId: 'footwork' } };
  assert.equal(breakthroughReady(c, s), true);
  assert.ok(resolveRefinement(c, s.id, 'Steady Pace'));
  close(skillEffects(s).specialization.efficiency, 1.875);
  assert.deepEqual(s.breakthroughHistory[0].paths, ['Field Practice']);
});

scenario('exceptional discovery and nested qualifications are independent at both gates', () => {
  const c = fixture(['exampleStride']);
  const s = c.skills[0];
  devSetSkillLevel(c, s, 50);
  devSetDedication(s, 600);
  c.discoveredRefinements.exampleStride = ['swift'];
  assert.equal(resolveRefinement(c, s.id, 'Swift Pace'), false);
  acquireSkill(c, 'running');
  assert.equal(resolveRefinement(c, s.id, 'Swift Pace'), false);
  devSetNatural(c, 'Agility', 1);
  assert.ok(refinementOptions(c, s).includes('Swift Pace'));
  devSetNatural(c, 'Agility', 0);
  devSetPermanent(c, 'Strength', 12);
  assert.ok(refinementOptions(c, s).includes('Swift Pace'));
  c.discoveredRefinements.exampleStride = [];
  assert.equal(resolveRefinement(c, s.id, 'Swift Pace'), false);
  c.discoveredRefinements.exampleStride.push('swift');
  assert.ok(resolveRefinement(c, s.id, 'Swift Pace'));
  close(contextualBenefits(c, 'running').speed, .01875);
  close(contextualBenefits(c, 'swordPractice').speed, 0);
  devSetSkillLevel(c, s, 75);
  devSetDedication(s, 1800);
  devSetPermanent(c, 'Strength', 10);
  assert.deepEqual(refinementOptions(c, s), ['Balanced', 'Swift Pace']);
  assert.ok(resolveRefinement(c, s.id, 'Swift Pace'));
  devSetSkillLevel(c, s, 100);
  const history = c.skillHistory[s.id];
  assert.equal(history.mastery.refinements[1].refinementId, 'swift');
  c.skills[0] = null;
  assert.ok(evaluateRequirement(c, { type: 'historicalRefinement', skillId: s.id, choice: 'swift' }));
  assert.equal(contextualBenefits(c, 'running').speed, 0);
});

for (const [name, change, reason] of [
  ['missing protected share', d => delete d.allocation.inherentShare, /allocation\/inherentShare.*required/],
  ['invalid distribution', d => d.allocation.original.speed = 0.7, /allocation\/original.*sum/],
  ['missing binding', d => d.contexts.pop(), /allocation\/original\/speed.*context/],
  ['duplicate option ID', d => d.refinements[1].id = 'steady', /refinements\/1\/id.*Duplicate/],
  ['reserved name', d => d.refinements[1].name = 'Balanced', /refinements\/1\/name.*reserved/],
  ['unknown effect', d => d.refinements[1].weights = { imaginary: 1 }, /weights\/imaginary.*effect:imaginary/],
  ['exceptional without rules', d => delete d.refinements[1].requirements, /requirements.*qualifications/],
  ['missing second gate', d => delete d.refinements[0].requirements[75], /requirements\/75.*required/],
  ['invalid nested branch', d => d.refinements[1].requirements[50].rules[1].rules[1].attribute = 'Ghost',
    /requirements\/50\/rules\/1\/rules\/1\/attribute.*Ghost/],
  ['invalid hint', d => d.insights[50][0].hintRule = { type: 'unknown' }, /hintRule\/type.*unknown/],
  ['unknown choice', d => d.refinements[1].requirements[75].choice = 'missing', /choice.*Unknown refinement/],
]) {
  test('reject ' + name, () => {
    assert.throws(() => compile(sampleSkills(change)), error => {
      assert.match(error.message, /skills\/exampleStride.json.*skill:exampleStride/);
      assert.match(error.message, reason);
      return true;
    });
  });
}
