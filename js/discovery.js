'use strict';

// Declined skills require less effort to rediscover.
const REDISCOVERY_MULTIPLIER = 0.5;
const AUTOMATIC_DECLINE_LIMIT = 2;

// Discovery contributions per completed world minute.
const ACTION_DISCOVERY_RATES = {
  swordPractice: { basicSwordsmanship: 10, footwork: 10, conditioning: 6, observation: 2, concentration: 3 },
  unarmedPractice: { unarmedCombat: 10, footwork: 8, conditioning: 6, concentration: 2 },
  running: { running: 10, conditioning: 10, footwork: 4 },
  gatherBranches: { gathering: 10, observation: 10 },
  meditation: { meditation: 10, concentration: 10, manaSense: 10 },
};

function hasPendingDiscovery(character) {
  return (character?.pendingDiscoveries?.length ?? 0) > 0;
}

function getPendingDiscovery(character) {
  return character.pendingDiscoveries[0] ?? null;
}

// Older saves default to automatic rediscovery only after one decline.
function isRediscoveryEnabled(character, skillId) {
  const record = character.declinedSkills[skillId];
  return !record || (record.rediscoveryEnabled ?? (record.timesDeclined < AUTOMATIC_DECLINE_LIMIT));
}

// Changing interest never grants a skill or adds discovery points.
function setRediscoveryEnabled(character, skillId, enabled) {
  const record = character.declinedSkills[skillId];
  if (!record || hasPendingDiscovery(character)) return false;
  record.rediscoveryEnabled = Boolean(enabled);
  return true;
}

function getDiscoveryThreshold(character, skillId) {
  return SKILLS[skillId].discoveryThreshold
    * (character.declinedSkills[skillId] ? REDISCOVERY_MULTIPLIER : 1);
}

function queueSkillDiscovery(character, skillId) {
  if (hasSkill(character, skillId) || character.pendingDiscoveries.includes(skillId)
      || !isRediscoveryEnabled(character, skillId)) return;

  character.pendingDiscoveries.push(skillId);

  // Only the original discovery is logged; rediscovery has its own dialog.
  if (!character.declinedSkills[skillId]) {
    addSystemLog(character, `Skill discovered: ${SKILLS[skillId].name}.`);
  }
}

// Disabled rediscovery preserves existing progress but earns no new points.
function processSkillDiscovery(character, actionId, worldSeconds) {
  processGrowth(character, actionId, worldSeconds);
  const discoveryRates = ACTION_DISCOVERY_RATES[actionId];
  if (!discoveryRates || worldSeconds <= 0) return;

  const worldMinutes = worldSeconds / 60;
  Object.entries(discoveryRates).forEach(([skillId, rate]) => {
    if (hasSkill(character, skillId) || character.pendingDiscoveries.includes(skillId)
        || !isRediscoveryEnabled(character, skillId)) return;

    character.discoveryProgress[skillId] ??= 0;
    character.discoveryProgress[skillId] += rate * worldMinutes;
    if (character.discoveryProgress[skillId] >= getDiscoveryThreshold(character, skillId)) {
      queueSkillDiscovery(character, skillId);
    }
  });
}

function acceptSkillDiscovery(character) {
  const skillId = getPendingDiscovery(character);
  if (!skillId || !acquireSkill(character, skillId)) return false;
  character.pendingDiscoveries.shift();
  return true;
}

function declineSkillDiscovery(character) {
  const skillId = getPendingDiscovery(character);
  if (!skillId) return false;

  const previousRecord = character.declinedSkills[skillId];
  const timesDeclined = (previousRecord?.timesDeclined ?? 0) + 1;
  character.declinedSkills[skillId] = {
    timesDeclined,
    firstDeclinedAt: previousRecord?.firstDeclinedAt ?? character.elapsedWorldTime,
    lastDeclinedAt: character.elapsedWorldTime,
    rediscoveryEnabled: timesDeclined < AUTOMATIC_DECLINE_LIMIT,
  };

  character.discoveryProgress[skillId] = 0;
  character.pendingDiscoveries.shift();
  addSystemLog(character, `Skill declined: ${SKILLS[skillId].name}.`);
  return true;
}
