'use strict';

// Skill rarity hierarchy, ordered from lowest to highest.
const SKILL_RARITIES = [
  'Common',
  'Uncommon',
  'Scarce',
  'Rare',
  'Epic',
  'Legendary',
  'Mythic',
  'Pinnacle',
];

// Skill definitions use permanent IDs.
// Names and descriptions may change without breaking saved characters.
const SKILLS = {
  basicSwordsmanship: {
    name: 'Basic Swordsmanship',
    rarity: 'Common',
    description:
      'An understanding of fundamental sword strikes and weapon handling.',
    tags: ['martial', 'weapon', 'sword'],
    discoveryThreshold: 100,
  },

  unarmedCombat: {
    name: 'Unarmed Combat',
    rarity: 'Common',
    description:
      'An understanding of how to use your own body as a weapon.',
    tags: ['martial', 'unarmed'],
    discoveryThreshold: 100,
  },

  footwork: {
    name: 'Footwork',
    rarity: 'Common',
    description:
      'The ability to maintain balance, positioning and control while moving.',
    tags: ['martial', 'movement'],
    discoveryThreshold: 300,
  },

  running: {
    name: 'Running',
    rarity: 'Common',
    description:
      'An understanding of efficient stride, breathing and sustained movement.',
    tags: ['physical', 'movement'],
    discoveryThreshold: 100,
  },

  conditioning: {
    name: 'Conditioning',
    rarity: 'Common',
    description:
      'The ability to sustain physical exertion more efficiently.',
    tags: ['physical', 'endurance'],
    discoveryThreshold: 450,
  },

  gathering: {
    name: 'Gathering',
    rarity: 'Common',
    description:
      'The ability to recognize and collect useful natural resources.',
    tags: ['survival', 'acquisition'],
    discoveryThreshold: 150,
  },

  observation: {
    name: 'Observation',
    rarity: 'Common',
    description:
      'The ability to notice meaningful details that others might overlook.',
    tags: ['awareness', 'knowledge'],
    discoveryThreshold: 400,
  },

  meditation: {
    name: 'Meditation',
    rarity: 'Common',
    description:
      'The ability to quiet the mind and establish inner equilibrium.',
    tags: ['mental', 'recovery'],
    discoveryThreshold: 200,
  },

  concentration: {
    name: 'Concentration',
    rarity: 'Common',
    description:
      'The ability to maintain deliberate attention despite distractions.',
    tags: ['mental', 'discipline'],
    discoveryThreshold: 600,
  },

  manaSense: {
    name: 'Mana Sense',
    rarity: 'Common',
    description:
      'The ability to perceive the subtle presence and movement of mana.',
    tags: ['magical', 'awareness'],
    discoveryThreshold: 900,
  },
};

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