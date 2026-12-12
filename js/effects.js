'use strict';

// Each point buys a share of a skill's proficiency or specialization.
// Conversion rates retain the original activity percentages. An effect
// with no activity binding is reserved and cannot modify simulation.
const practice = ['swordPractice', 'unarmedPractice'];
const physical = [...practice, 'running'];
function binding(stat, actions, rate = 1) {
  return { stat, actions, rate };
}
const SKILL_EFFECTS = {
  basicSwordsmanship: {
    inherentShare: .5, inherent: { training: .6, efficiency: .4 },
    original: { accuracy: .25, strikePower: .25, parry: .25, criticalChance: .25 },
    bindings: {
      training: binding('training', ['swordPractice'], 2),
      efficiency: binding('efficiency', ['swordPractice'], 2),
    },
  },
  unarmedCombat: {
    inherentShare: .5, inherent: { training: .6, efficiency: .4 },
    original: { accuracy: .3, strikePower: .4, defense: .3 },
    bindings: {
      training: binding('training', ['unarmedPractice'], 2),
      efficiency: binding('efficiency', ['unarmedPractice'], 2),
    },
  },
  footwork: {
    inherentShare: .6, inherent: { efficiency: 1 },
    original: { balance: .5, evasion: .5 },
    bindings: { efficiency: binding('efficiency', physical) },
  },
  running: {
    inherentShare: .5, inherent: { efficiency: .6, training: .4 },
    original: { sprint: .5, distance: .5 },
    bindings: { efficiency: binding('efficiency', ['running'], 2), training: binding('training', ['running'], 2) },
  },
  conditioning: {
    inherentShare: .5, inherent: { efficiency: 1 },
    original: { practiceEfficiency: .5, runningEfficiency: .5 },
    bindings: {
      efficiency: binding('efficiency', physical),
      practiceEfficiency: binding('efficiency', practice, 2),
      runningEfficiency: binding('efficiency', ['running'], 2),
    },
  },
  gathering: {
    inherentShare: .2, inherent: { efficiency: 1 },
    original: { speed: .875, efficiency: .125 },
    bindings: { speed: binding('speed', ['gatherBranches']), efficiency: binding('efficiency', ['gatherBranches']) },
  },
  observation: {
    inherentShare: .5, inherent: { training: 1 },
    original: { detection: .5, appraisal: .5 },
    bindings: { training: binding('training', ['gatherBranches']) },
  },
  meditation: {
    inherentShare: .5, inherent: { training: .6, recovery: .4 },
    original: { clarity: .5, composure: .5 },
    bindings: { training: binding('training', ['meditation'], 2), recovery: binding('recovery', ['meditation'], 2) },
  },
  concentration: {
    inherentShare: .5, inherent: { training: .7, practiceFocus: .3 },
    original: { attention: .5, persistence: .5 },
    bindings: {
      training: binding('training', ['meditation'], 2),
      practiceFocus: binding('training', practice, 2),
    },
  },
  manaSense: {
    inherentShare: .5, inherent: { sensitivity: 1 },
    original: { range: .5, resolution: .5 }, bindings: {},
  },
};

const REFINEMENT_SHARES = [[1], [.5, .5], [.2, .4, .4]];

function calculateSkillEffects(skill) {
  const profile = SKILL_EFFECTS[skill.id];
  const budget = skillBudget(skill);
  const inherentBudget = budget * profile.inherentShare;
  const refinableBudget = budget - inherentBudget;
  const choices = (skill.refinements || []).filter(r => r.level === 50 || r.level === 75).slice(0, 2);
  const shares = REFINEMENT_SHARES[choices.length];
  const distributions = [profile.original, ...choices.map(record =>
    refinementDefinitions(skill.id).find(option => option.name === record.choice)?.weights ?? profile.original)];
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
  const key = [skill.id, SKILLS[skill.id].rarity, skill.level, ...(skill.refinements || []).map(r => r.choice)].join('|');
  if (effectCache.get(skill)?.key !== key) effectCache.set(skill, { key, result: calculateSkillEffects(skill) });
  return effectCache.get(skill).result;
}

function contextualBenefits(character, actionId) {
  const totals = { speed: 0, efficiency: 0, training: 0, recovery: 0 };
  for (const skill of character.skills) {
    if (!skill) continue;
    for (const effect of skillEffects(skill).benefits) {
      if (effect.actions.includes(actionId)) totals[effect.stat] += effect.percent / 100;
    }
  }
  return totals;
}
