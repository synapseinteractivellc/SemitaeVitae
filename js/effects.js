'use strict';

const REFINEMENT_SHARES = [[1], [.5, .5], [.2, .4, .4]];

function calculateSkillEffects(skill) {
  const profile = SKILL_EFFECTS[skill.id];
  const budget = skillBudget(skill);
  const inherentBudget = budget * profile.inherentShare;
  const refinableBudget = budget - inherentBudget;
  const choices = (skill.refinements || []).filter(r => r.level === 50 || r.level === 75).slice(0, 2);
  const shares = REFINEMENT_SHARES[choices.length];
  const distributions = [profile.original, ...choices.map(record =>
    refinementDefinitions(skill.id).find(option => record.refinementId ? option.id === record.refinementId : option.name === record.choice)?.weights ?? profile.original)];
  const benefits = [];
  const inherent = {}, specialization = {};

  function allocate(target, weights, amount) {
    const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    if (!(total > 0) || Object.values(weights).some(w => !Number.isFinite(w) || w < 0)) {
      throw new Error('Invalid skill distribution for ' + skill.id);
    }
    for (const [key, weight] of Object.entries(weights)) {
      target[key] = (target[key] ?? 0) + amount * weight / total;
    }
  }
  if (!(profile.inherentShare >= 0 && profile.inherentShare <= 1)) throw new Error('Invalid inherent share');
  allocate(inherent, profile.inherent, inherentBudget);
  distributions.forEach((weights, index) => allocate(specialization, weights, refinableBudget * shares[index]));
  for (const [section, points] of Object.entries({ inherent, specialization })) {
    for (const [key, value] of Object.entries(points)) {
      const effect = profile.bindings[key];
      if (effect && value > 0) benefits.push({ section, ...effect, percent: value * effect.rate });
    }
  }
  return { budget, inherentBudget, refinableBudget, shares, inherent, specialization, benefits };
}

// The simulation queries each profile several times per cycle.
const effectCache = new WeakMap();
function skillEffects(skill) {
  const key = JSON.stringify([skill.id, SKILLS[skill.id].rarity, skill.level, (skill.refinements || []).map(r => [r.level, r.refinementId ?? r.choice])]);
  if (effectCache.get(skill)?.key !== key) effectCache.set(skill, { key, result: calculateSkillEffects(skill) });
  return effectCache.get(skill).result;
}

function contextualBenefits(character, actionId) {
  const totals = { speed: 0, efficiency: 0, training: 0, recovery: 0 };
  for (const skill of character.skills) {
    if (!skill) continue;
    for (const effect of skillEffects(skill).benefits) {
      if (effect.actions.includes(actionId)) totals[effect.stat] = (totals[effect.stat] ?? 0) + effect.percent / 100;
    }
  }
  return totals;
}
