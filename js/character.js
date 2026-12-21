'use strict';

const ATTRIBUTE_GROUPS = {
  Physical: ['Vitality', 'Endurance', 'Strength', 'Agility', 'Perception', 'Reaction'],
  Mental: ['Resistance', 'Willpower', 'Intelligence', 'Wisdom', 'Control', 'Focus'],
};
const RESOURCE_DEFINITIONS = {
  Health: { maximum: 110, color: '#d87575' },
  Stamina: { maximum: MAX_STAMINA, color: '#82bc91' },
  Mana: { maximum: 80, color: '#7ca9df' },
};

function createCharacter(name) {
  const attributeNames = Object.values(ATTRIBUTE_GROUPS).flat();
  return {
    locationId: STARTING_LOCATION, name, age: 16, race: 'Human', raceTier: 'Red', raceLevel: 1, class: null,
    attributes: Object.fromEntries(attributeNames.map((name) => [name, 10])),
    inventory: {}, selections: {},
    skills: Array(10).fill(null), discoveryProgress: {}, declinedSkills: {}, pendingDiscoveries: [],
    resources: { Health: 110, Stamina: 100, Mana: 80 },
    elapsedWorldTime: 0, timeBank: 0, manualPause: false, lastSavedAt: Date.now(),
    firstSteps: null, autoRecovery: true, actionStatistics: {}, systemLog: [], history: [{ type: 'awakening', age: 16, worldTime: 0 }],
  };
}
