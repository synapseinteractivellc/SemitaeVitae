'use strict';

// Declined skills require less effort to rediscover.
const REDISCOVERY_MULTIPLIER = 0.5;

// Discovery contributions per completed world minute.
const ACTION_DISCOVERY_RATES = {
  swordPractice: {
    basicSwordsmanship: 10,
    footwork: 10,
    conditioning: 6,
    observation: 2,
    concentration: 3,
  },

  unarmedPractice: {
    unarmedCombat: 10,
    footwork: 8,
    conditioning: 6,
    concentration: 2,
  },

  running: {
    running: 10,
    conditioning: 10,
    footwork: 4,
  },

  gatherBranches: {
    gathering: 10,
    observation: 10,
  },

  meditation: {
    meditation: 10,
    concentration: 10,
    manaSense: 10,
  },
};

// Determine whether a System notification is awaiting a decision.
function hasPendingDiscovery(character) {
  return (character?.pendingDiscoveries?.length ?? 0) > 0;
}

// Retrieve the next skill awaiting a decision.
function getPendingDiscovery(character) {
  return character.pendingDiscoveries[0] ?? null;
}

// Calculate the discovery threshold for a particular character.
function getDiscoveryThreshold(character, skillId) {
  const definition = SKILLS[skillId];

  const previouslyDeclined =
    Boolean(character.declinedSkills[skillId]);

  return definition.discoveryThreshold
    * (previouslyDeclined ? REDISCOVERY_MULTIPLIER : 1);
}

// Record a skill discovery and queue its System notification.
function queueSkillDiscovery(character, skillId) {
  if (
    hasSkill(character, skillId)
    || character.pendingDiscoveries.includes(skillId)
  ) {
    return;
  }

  character.pendingDiscoveries.push(skillId);

  addSystemLog(
    character,
    `Skill discovered: ${SKILLS[skillId].name}.`,
  );
}

// Process discovery contributions from a completed action cycle.
function processSkillDiscovery(
  character,
  actionId,
  worldSeconds,
) {
  const discoveryRates = ACTION_DISCOVERY_RATES[actionId];

  if (!discoveryRates) {
    return;
  }

  const worldMinutes = worldSeconds / 60;

  Object.entries(discoveryRates).forEach(
    ([skillId, rate]) => {
      if (
        hasSkill(character, skillId)
        || character.pendingDiscoveries.includes(skillId)
      ) {
        return;
      }

      character.discoveryProgress[skillId] ??= 0;

      character.discoveryProgress[skillId] +=
        rate * worldMinutes;

      const threshold = getDiscoveryThreshold(
        character,
        skillId,
      );

      if (
        character.discoveryProgress[skillId]
        >= threshold
      ) {
        queueSkillDiscovery(character, skillId);
      }
    },
  );
}

// Accept the current System skill offer.
function acceptSkillDiscovery(character) {
  const skillId = getPendingDiscovery(character);

  if (!skillId || !acquireSkill(character, skillId)) {
    return false;
  }

  character.pendingDiscoveries.shift();

  return true;
}

// Decline the current offer without permanently losing the skill.
function declineSkillDiscovery(character) {
  const skillId = getPendingDiscovery(character);

  if (!skillId) {
    return false;
  }

  const previousRecord =
    character.declinedSkills[skillId];

  character.declinedSkills[skillId] = {
    timesDeclined:
      (previousRecord?.timesDeclined ?? 0) + 1,

    firstDeclinedAt:
      previousRecord?.firstDeclinedAt
      ?? character.elapsedWorldTime,

    lastDeclinedAt: character.elapsedWorldTime,
  };

  // Further relevant activity is required for rediscovery.
  character.discoveryProgress[skillId] = 0;

  character.pendingDiscoveries.shift();

  addSystemLog(
    character,
    `Skill declined: ${SKILLS[skillId].name}.`,
  );

  return true;
}