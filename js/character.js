'use strict';

const ATTRIBUTE_GROUPS = {
  Physical: ['Vitality', 'Endurance', 'Strength', 'Agility', 'Perception', 'Reaction'],
  Mental: ['Resistance', 'Willpower', 'Intelligence', 'Wisdom', 'Control', 'Focus'],
};
const RESOURCE_DEFINITIONS = {
  Health: { maximum: 110, color: '#d87575' },
  Stamina: { maximum: MAX_STAMINA, color: '#82bc91' },
  Mana: { maximum: 80, color: '#7ca9df', passive: .0025, dedicated: .01, sleep: .00375 },
  Focus: { maximum: 100, color: '#c3a1e2', passive: .0015, dedicated: .015, sleep: .0075 },
};

function createCharacter(name) {
  const attributeNames = Object.values(ATTRIBUTE_GROUPS).flat();
  return {
    locationId: STARTING_LOCATION, name, age: 16, race: 'Human', raceTier: 'Red', raceLevel: 1, class: null,
    attributes: Object.fromEntries(attributeNames.map((name) => [name, 10])),
    recentItems: [], skillOrder: [],
    inventory: {}, selections: {}, examinations: {}, manaThreshold: 100, focusThreshold: 100,
    skills: Array(10).fill(null), discoveryProgress: {}, declinedSkills: {}, pendingDiscoveries: [],
    resources: Object.fromEntries(Object.entries(RESOURCE_DEFINITIONS).map(([id, def]) => [id, def.maximum])),
    elapsedWorldTime: 0, timeBank: 0, manualPause: false, lastSavedAt: Date.now(),
    firstSteps: null, autoRecovery: true, actionStatistics: {}, systemLog: [], history: [{ type: 'awakening', age: 16, worldTime: 0 }],
  };
}
