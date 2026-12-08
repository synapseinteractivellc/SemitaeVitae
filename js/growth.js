'use strict';

// Attribute growth is kept separate from how character values are presented.
// Each activity contributes to only the attributes listed in this table.
const GROWTH_RATES = {
  swordPractice: {
    Strength: 1,
    Agility: 0.6,
    Reaction: 0.6,
    Endurance: 0.5,
    Focus: 0.4
  },
  unarmedPractice: {
    Strength: 0.8,
    Vitality: 0.5,
    Agility: 1,
    Reaction: 0.8,
    Control: 0.5
  },
  running: {
    Endurance: 1,
    Vitality: 0.7,
    Agility: 0.5,
    Willpower: 0.5
  },
  gatherBranches: {
    Perception: 1,
    Strength: 0.3,
    Wisdom: 0.4,
    Intelligence: 0.3
  },
  meditation: {
    Focus: 1,
    Control: 1,
    Willpower: 0.7,
    Resistance: 0.6,
    Wisdom: 0.5,
    Intelligence: 0.4
  }
};

// Each threshold represents one of the first three natural attribute gains.
const NATURAL_THRESHOLDS = [200, 2400, 9000];

// Practiced activities have a higher minimum familiarity than occasional activities.
const PRACTICE_ACTIVITIES = new Set([
  'swordPractice',
  'unarmedPractice',
  'running',
  'meditation'
]);

const growthToasts = [];

function familiarityFloor(activityId) {
  return PRACTICE_ACTIVITIES.has(activityId) ? 0.2 : 0.001;
}

function familiarityMultiplier(activityId, familiarMinutes) {
  const elapsedPractice = Math.max(0, familiarMinutes);
  const reducedMultiplier = 1 / (1 + elapsedPractice / 300);

  return Math.max(familiarityFloor(activityId), reducedMultiplier);
}

function growthEffort(activityId, attributeName, minutes, modifier) {
  const activityRate = GROWTH_RATES[activityId]?.[attributeName] ?? 0;
  return activityRate * minutes * modifier;
}

function growthSkillXP(activityId, skillId, minutes, familiarity, modifier) {
  const discoveryRate = ACTION_DISCOVERY_RATES[activityId]?.[skillId] ?? 0;
  const familiarityModifier = familiarityMultiplier(activityId, familiarity);

  return discoveryRate * minutes * familiarityModifier * modifier;
}

function initializeGrowth(character) {
  character.freePoints ??= 2;

  character.attributeSources ??= Object.fromEntries(
    Object.keys(character.attributes).map(attributeName => [
      attributeName,
      {
        innate: 10,
        natural: 0,
        racial: 0,
        class: 0,
        effort: 0
      }
    ])
  );

  character.pendingRefinements ??= [];

  for (const skill of character.skills.filter(Boolean)) {
    skill.familiarity ??= {};
    skill.refinements ??= [];
    skill.experience ??= 0;
  }
}

function growthEvent(character, title, message, addToJournal = false) {
  addSystemLog(character, message);
  growthToasts.push({ title, message, journal: addToJournal });

  if (addToJournal) {
    character.history.push({
      type: 'growth',
      title,
      description: message,
      age: character.age,
      worldTime: character.elapsedWorldTime
    });
  }
}

function allocateGrowthPoint(character, attributeName) {
  const source = character.attributeSources[attributeName];

  if (!source || character.freePoints < 1) {
    return false;
  }

  character.freePoints--;
  source.racial++;
  character.attributes[attributeName]++;

  growthEvent(
    character,
    `${attributeName} +1`,
    `${attributeName} increased through racial allocation.`,
    true
  );

  return true;
}

function skillXPRequired(level) {
  return Math.ceil(50 * Math.pow(level, 1.1));
}

function skillBudget(skill) {
  const rarityIndex = SKILL_RARITIES.indexOf(SKILLS[skill.id].rarity);
  const baseBudgets = [0, 5, 15, 35, 75, 150, 300, 600];
  const levelWeights = [0.1, 0.2, 0.35, 0.65, 1.25, 2.5, 5, 10];

  return baseBudgets[rarityIndex] + skill.level * levelWeights[rarityIndex];
}

function refinementOptions(character, skill) {
  const options = ['Balanced'];
  const familiarity = skill.familiarity || {};
  const totalFamiliarity = Object.values(familiarity).reduce(
    (total, minutes) => total + minutes,
    0
  );

  // A skill gains additional refinement choices after broad or deep practice.
  if (totalFamiliarity >= 100) {
    options.push('Focused');
  }
  if (Object.keys(familiarity).length >= 2) {
    options.push('Versatile');
  }

  return options;
}

function resolveRefinement(character, choice) {
  const skillId = character.pendingRefinements[0];
  const skill = character.skills.find(candidate => candidate?.id === skillId);

  if (!skill || !refinementOptions(character, skill).includes(choice)) {
    return false;
  }

  skill.refinements.push({
    level: skill.level,
    choice,
    worldTime: character.elapsedWorldTime
  });

  character.pendingRefinements.shift();
  growthEvent(
    character,
    `${SKILLS[skillId].name}: ${choice}`,
    `${SKILLS[skillId].name} reached level ${skill.level} and was refined through ${choice.toLowerCase()} development.`,
    true
  );

  return true;
}

function growthBlocked(character) {
  return Boolean(character?.pendingRefinements?.length);
}

function processGrowth(character, activityId, seconds, training = 0) {
  initializeGrowth(character);
  const minutes = seconds / 60;

  // Natural attribute growth uses effort thresholds rather than a flat gain.
  for (const [attributeName, rate] of Object.entries(GROWTH_RATES[activityId] || {})) {
    const source = character.attributeSources[attributeName];

    if (source.natural >= 3) {
      continue;
    }

    source.effort += growthEffort(
      activityId,
      attributeName,
      minutes,
      1 + training
    );

    while (
      source.natural < 3 &&
      source.effort >= NATURAL_THRESHOLDS[source.natural]
    ) {
      source.effort -= NATURAL_THRESHOLDS[source.natural];
      source.natural++;
      character.attributes[attributeName]++;

      if (source.natural === 3) {
        source.maxedAt = character.elapsedWorldTime;
      }

      const reachedNaturalLimit = source.natural === 3
        ? ' You feel as though you have reached the limits of what you can naturally achieve in your current form.'
        : '';

      growthEvent(
        character,
        `${attributeName} +1`,
        `Your efforts during ${ACTIONS[activityId].name} increased your ${attributeName} by 1.${reachedNaturalLimit}`,
        true
      );
    }
  }

  // Skill XP fades less familiar skills in gradually, with activity-specific floors.
  for (const skill of character.skills.filter(Boolean)) {
    const discoveryRate = ACTION_DISCOVERY_RATES[activityId]?.[skill.id];

    if (!discoveryRate || skill.level >= 100) {
      continue;
    }

    const previousFamiliarity = skill.familiarity[activityId] || 0;
    skill.familiarity[activityId] = previousFamiliarity + minutes;
    skill.experience += growthSkillXP(
      activityId,
      skill.id,
      minutes,
      previousFamiliarity,
      1 + training
    );

    while (skill.level < 100 && skill.experience >= skillXPRequired(skill.level)) {
      skill.experience -= skillXPRequired(skill.level);
      skill.level++;

      // Refinements pause progression until the player makes a choice.
      if (skill.level === 50 || skill.level === 75) {
        skill.experience = 0;
        character.pendingRefinements.push(skill.id);
        break;
      }

      growthEvent(
        character,
        `${SKILLS[skill.id].name} Lv. ${skill.level}`,
        `${SKILLS[skill.id].name} reached level ${skill.level}.`,
        skill.level === 100
      );

      if (skill.level === 100) {
        skill.experience = 0;
      }
    }
  }
}

// Relevant skills reduce exertion; they do not modify global attributes.
function growthEfficiency(character, activityId) {
  let bonus = 0;

  for (const skill of character.skills.filter(Boolean)) {
    const discoveryRate = ACTION_DISCOVERY_RATES[activityId]?.[skill.id];

    if (discoveryRate) {
      bonus += (
        skillBudget(skill) / 100 *
        (discoveryRate / 10) *
        0.5
      );
    }
  }

  return Math.min(0.5, bonus);
}

// Each skill has a separate effect budget, and only effects for the current
// activity are applied.
const CONTEXT_EFFECTS = {
  basicSwordsmanship: {
    swordPractice: {
      training: 0.6,
      efficiency: 0.4
    }
  },
  unarmedCombat: {
    unarmedPractice: {
      training: 0.6,
      efficiency: 0.4
    }
  },
  footwork: {
    swordPractice: { efficiency: 0.6 },
    unarmedPractice: { efficiency: 0.6 },
    running: { efficiency: 0.6 }
  },
  conditioning: {
    swordPractice: { efficiency: 1 },
    unarmedPractice: { efficiency: 1 },
    running: { efficiency: 1 }
  },
  running: {
    running: {
      efficiency: 0.6,
      training: 0.4
    }
  },
  gathering: {
    gatherBranches: {
      speed: 0.7,
      efficiency: 0.3
    }
  },
  observation: {
    gatherBranches: { training: 0.5 }
  },
  meditation: {
    meditation: {
      training: 0.6,
      recovery: 0.4
    }
  },
  concentration: {
    meditation: { training: 0.7 },
    swordPractice: { training: 0.3 },
    unarmedPractice: { training: 0.3 }
  },
  manaSense: {}
};

function contextualBenefits(character, activityId) {
  const benefits = {
    speed: 0,
    efficiency: 0,
    training: 0,
    recovery: 0
  };

  for (const skill of character.skills.filter(Boolean)) {
    const activityEffects =
      CONTEXT_EFFECTS[skill.id]?.[activityId] || {};

    for (const [effectName, weight] of Object.entries(activityEffects)) {
      benefits[effectName] +=
        skillBudget(skill) / 100 * weight;
    }
  }

  return benefits;
}
