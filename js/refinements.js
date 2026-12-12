'use strict';

// Ordinary options redistribute existing traits. Exceptional definitions
// must also specify a discovery ID (name by default) and a qualification.
function focusPair(first, second) {
  return [
    { name: first[0], weights: { [first[1]]: .8, [second[1]]: .2 } },
    { name: second[0], weights: { [first[1]]: .2, [second[1]]: .8 } },
  ];
}
const REFINEMENTS = {
  basicSwordsmanship: [
    { name: 'Precision', rule: level => ({ type: 'skillLevel', skillId: 'footwork', min: level === 50 ? 25 : 50 }),
      weights: { accuracy: .45, strikePower: .1, parry: .1, criticalChance: .35 } },
    { name: 'Power', rule: level => attributeInsight('Strength', level === 50 ? 2 : 3, level === 50 ? 20 : 30),
      weights: { accuracy: .1, strikePower: .65, parry: .15, criticalChance: .1 } },
    { name: 'Defensive', rule: level => allRequirements(...['Reaction', 'Endurance'].map(name =>
      attributeInsight(name, level === 50 ? 2 : 3, level === 50 ? 20 : 30))),
      weights: { accuracy: .2, strikePower: .1, parry: .6, criticalChance: .1 } },
  ],
  unarmedCombat: [
    { name: 'Precision', weights: { accuracy: .6, strikePower: .2, defense: .2 } },
    { name: 'Power', weights: { accuracy: .15, strikePower: .7, defense: .15 } },
    { name: 'Guard', weights: { accuracy: .2, strikePower: .2, defense: .6 } },
  ],
  footwork: focusPair(['Balance', 'balance'], ['Evasion', 'evasion']),
  running: focusPair(['Sprint', 'sprint'], ['Distance', 'distance']),
  conditioning: focusPair(['Martial Endurance', 'practiceEfficiency'], ['Distance Endurance', 'runningEfficiency']),
  gathering: [
    { name: 'Quick Collection', weights: { speed: .975, efficiency: .025 } },
    { name: 'Economy of Motion', weights: { speed: .5, efficiency: .5 } },
  ],
  observation: focusPair(['Detection', 'detection'], ['Appraisal', 'appraisal']),
  meditation: focusPair(['Clarity', 'clarity'], ['Composure', 'composure']),
  concentration: focusPair(['Attention', 'attention'], ['Persistence', 'persistence']),
  manaSense: focusPair(['Range', 'range'], ['Resolution', 'resolution']),
};

function refinementDefinitions(id) {
  return [{ name: 'Balanced', weights: SKILL_EFFECTS[id].original }, ...REFINEMENTS[id]];
}

function refinementRule(option, level) {
  return typeof option.rule === 'function' ? option.rule(level) : option.rule;
}

function refinementOptions(character, skill) {
  if (!breakthroughReady(character, skill)) return [];
  return refinementDefinitions(skill.id).filter(option => {
    if (option.exceptional && !character.discoveredRefinements?.[skill.id]?.includes(option.discoveryId ?? option.name)) return false;
    const rule = refinementRule(option, skill.level);
    return rule ? evaluateRequirement(character, rule, skill) : !option.exceptional;
  }).map(option => option.name);
}

function resolveRefinement(character, id, choice) {
  const skill = character.skills.find(item => item?.id === id);
  if (!skill || !refinementOptions(character, skill).includes(choice)) return false;
  const paths = breakthroughPaths(skill).filter(path =>
    evaluateRequirement(character, path.rule, skill)).map(path => path.name);
  const record = { level: skill.level, choice, worldTime: character.elapsedWorldTime };
  skill.refinements.push(record);
  rememberSkill(character, skill);
  (skill.breakthroughHistory ??= []).push({ ...skill.breakthrough, resolvedAt: record.worldTime, paths, choice });
  delete skill.breakthrough;
  character.pendingRefinements = character.pendingRefinements.filter(item => item !== id);
  growthEvent(character, SKILLS[id].name + ': ' + choice,
    `Level ${skill.level} breakthrough completed through ${paths.join(' / ')}. ${choice} refinement selected.`, true);
  return true;
}
