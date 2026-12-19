'use strict';

// Index immutable catalog records once. Character slots hold only development state.
const RARITY_PROFILES = new Map(SemitaeContent.list('rarity')
  .sort((a, b) => a.data.rank - b.data.rank).map(r => [r.name, r.data]));
const SKILL_RARITIES = [...RARITY_PROFILES.keys()];
const SKILLS = Object.create(null);
const SKILL_EFFECTS = Object.create(null);
const REFINEMENTS = Object.create(null);

for (const { id, name, data } of SemitaeContent.list('skill').sort((a, b) => a.data.order - b.data.order)) {
  const rarity = SemitaeContent.get('rarity', data.rarity).name;
  SKILLS[id] = { ...data, name, rarity };
  REFINEMENTS[id] = [...data.refinements];
  const bindings = Object.create(null);
  for (const { effectId, activityId, rate } of data.contexts) {
    const stat = SemitaeContent.get('effect', effectId).data.handler;
    const binding = bindings[effectId] ??= { stat, actions: [], rate };
    binding.actions.push(activityId);
  }
  // The compiler sorts JSON keys. Preserve authored benefit order on cards.
  const ordered = weights => Object.fromEntries(data.effects
    .filter(key => Object.hasOwn(weights, key)).map(key => [key, weights[key]]));
  const { inherentShare, inherent, original } = data.allocation;
  SKILL_EFFECTS[id] = { inherentShare, inherent: ordered(inherent), original: ordered(original), bindings };
}

// Initialize skill-related character data.
// Existing characters retain their original skill slots.
function initializeSkills(character) {
  character.skills ??= Array(10).fill(null);
  character.discoveryProgress ??= {};
  character.declinedSkills ??= {};
  character.pendingDiscoveries ??= [];
}

// Determine whether a character already possesses a skill.
function hasSkill(character, skillId) {
  return character.skills.some(
    (skill) => skill?.id === skillId,
  );
}

// Count occupied general skill slots.
function getOccupiedSkillSlots(character) {
  return character.skills.filter(Boolean).length;
}

// Count available general skill slots.
function getAvailableSkillSlots(character) {
  return character.skills.length
    - getOccupiedSkillSlots(character);
}

// Add a discovered skill to the first available slot.
function acquireSkill(character, skillId) {
  const definition = SKILLS[skillId];

  if (!definition || hasSkill(character, skillId)) {
    return false;
  }

  const availableSlot = character.skills.indexOf(null);

  if (availableSlot === -1) {
    return false;
  }

  character.skills[availableSlot] = {
    id: skillId,
    level: 1,
    experience: 0,
    acquiredAt: character.elapsedWorldTime,
    ancestry: [],
    familiarity: {}, refinements: [],
  };

  rememberSkill(character, character.skills[availableSlot]);
  delete character.discoveryProgress[skillId];
  delete character.declinedSkills[skillId];

  addSystemLog(
    character,
    `Skill acquired: ${definition.name}.`,
  );

  character.history.push({
    type: 'skillAcquired',
    skillId,
    age: character.age,
    worldTime: character.elapsedWorldTime,
  });

  return true;
}
