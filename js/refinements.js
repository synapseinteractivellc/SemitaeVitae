'use strict';

function refinementDefinitions(id) {
  return [{ id: 'balanced', name: 'Balanced', weights: SKILL_EFFECTS[id].original }, ...REFINEMENTS[id]];
}

function refinementRule(option, level) {
  return option.requirements?.[level] ?? option.rule;
}

function refinementDiscovered(character, skill, option) {
  return !option.exceptional || !!character.discoveredRefinements?.[skill.id]?.includes(option.id ?? option.name);
}

function refinementOptions(character, skill) {
  if (!breakthroughReady(character, skill)) return [];
  return refinementDefinitions(skill.id).filter(option => {
    if (!refinementDiscovered(character, skill, option)) return false;
    const rule = refinementRule(option, skill.level);
    return rule ? evaluateRequirement(character, rule, skill) : !option.exceptional;
  }).map(option => option.name);
}

function resolveRefinement(character, id, choice) {
  const skill = character.skills.find(item => item?.id === id);
  if (!skill || !refinementOptions(character, skill).includes(choice)) return false;
  const paths = breakthroughPaths(skill).filter(path =>
    evaluateRequirement(character, path.rule, skill)).map(path => path.name);
  const refinementId = refinementDefinitions(id).find(option => option.name === choice).id;
  const record = { level: skill.level, refinementId, choice, worldTime: character.elapsedWorldTime };
  skill.refinements.push(record);
  rememberSkill(character, skill);
  (skill.breakthroughHistory ??= []).push({ ...skill.breakthrough, resolvedAt: record.worldTime, paths, refinementId, choice });
  delete skill.breakthrough;
  character.pendingRefinements = character.pendingRefinements.filter(item => item !== id);
  growthEvent(character, SKILLS[id].name + ': ' + choice,
    `Level ${skill.level} breakthrough completed through ${paths.join(' / ')}. ${choice} refinement selected.`, true);
  return true;
}
