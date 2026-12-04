'use strict';

// Stamina recovered per world minute, based on activity.
const STAMINA_RECOVERY = {
  strenuous: 0.1,
  light: 0.5,
  idle: 1.0,
  resting: 2.5,
  sleeping: 4.0,
};

// All action durations are measured in world seconds.
const ACTIONS = {
  swordPractice: {
    name: 'Practice Swordsmanship',
    description: 'Practice fundamental strikes with a wooden training sword.',
    location: 'Training Yard',
    duration: 60,
    staminaCost: 1.7,
    exertion: 'strenuous',
  },

  unarmedPractice: {
    name: 'Practice Unarmed Strikes',
    description: 'Develop familiarity with unarmed fighting.',
    location: 'Training Yard',
    duration: 60,
    staminaCost: 1.5,
    exertion: 'strenuous',
  },

  running: {
    name: 'Run Laps',
    description: 'Build physical endurance around the training yard.',
    location: 'Training Yard',
    duration: 120,
    staminaCost: 4.0,
    exertion: 'strenuous',
  },

  gatherBranches: {
    name: 'Gather Fallen Branches',
    description: 'Search the forest floor for usable wood.',
    location: 'Woodlands',
    duration: 30,
    staminaCost: 0.5,
    exertion: 'light',
  },

  meditation: {
    name: 'Meditate',
    description: 'Quiet your thoughts and focus your mind.',
    location: 'Your Home',
    duration: 120,
    staminaCost: 0,
    exertion: 'light',
  },

  resting: {
    name: 'Rest',
    description: 'Allow your body to recover from exertion.',
    location: 'Your Home',
    duration: 60,
    staminaCost: 0,
    exertion: 'resting',
  },
};

// Retrieve all actions available at a given location.
function getLocationActions(locationName) {
  return Object.entries(ACTIONS).filter(
    ([actionId, action]) => action.location === locationName,
  );
}

// Action engine configuration.
const GAME_UPDATE_INTERVAL = 100;
const MAX_STAMINA = 100;

// Small tolerance for fractional resource calculations.
const RESOURCE_EPSILON = 0.000001;

// The current activity session.
let activeAction = null;
let actionStatus = '';

// Determine whether the character can begin an action cycle.
function canPerformAction(character, action) {
  return character.resources.Stamina + RESOURCE_EPSILON
    >= action.staminaCost;
}

// Begin a new activity session.
function startAction(character, actionId) {
  if (hasPendingDiscovery(character)) {
    return false;
  }
  const action = ACTIONS[actionId];

  if (!action) {
    return false;
  }

  // Do not restart an already active action.
  if (activeAction?.id === actionId) {
    return true;
  }

  if (!canPerformAction(character, action)) {
    actionStatus = 'Insufficient stamina.';
    return false;
  }

  // Record the previous session before switching activities.
  if (activeAction) {
    stopAction('Switched activity.', character);
  }

  activeAction = {
    id: actionId,
    elapsed: 0,
    completedCycles: 0,
  };

  actionStatus = '';

  addSystemLog(character, `Started: ${action.name}.`);

  return true;
}

// Stop an activity and record its session summary.
function stopAction(reason = '', character = null) {
  if (activeAction && character) {
    const action = ACTIONS[activeAction.id];
    const cycles = activeAction.completedCycles;

    addSystemLog(
      character,
      `${action.name} ended. ${cycles} cycles completed. ${reason}`.trim(),
    );
  }

  activeAction = null;
  actionStatus = reason;
}

// Recover stamina according to the character's current activity.
// Recovery rates are defined per world minute.
function regenerateStamina(character, worldSeconds, exertion) {
  const recoveryRate = STAMINA_RECOVERY[exertion];
  const recoveredStamina = recoveryRate * worldSeconds / 60;

  character.resources.Stamina = Math.min(
    MAX_STAMINA,
    character.resources.Stamina + recoveredStamina,
  );
}

// Retrieve or initialize lifetime statistics for an action.
function getActionStatistics(character, actionId) {
  character.actionStatistics ??= {};

  character.actionStatistics[actionId] ??= {
    completedCycles: 0,
    totalWorldSeconds: 0,
  };

  return character.actionStatistics[actionId];
}

// Record a completed action cycle.
function recordActionCompletion(character, actionId) {
  const statistics = getActionStatistics(character, actionId);

  statistics.completedCycles += 1;

  // Record the character's first completed activity.
  if (!character.history.some(
    (entry) => entry.type === 'firstSteps',
  )) {
    character.history.push({
      type: 'firstSteps',
      age: character.age,
      worldTime: character.elapsedWorldTime,
      actionId,
    });
  }
}

// Advance the simulation and return the world time actually processed.
function advanceSimulation(character, worldSeconds) {
  if (
    !character
    || worldSeconds <= 0
    || hasPendingDiscovery(character)
  ) {
    return 0;
  }

  const startingWorldTime = character.elapsedWorldTime;

  let remainingTime = worldSeconds;

  while (remainingTime > RESOURCE_EPSILON) {

    // Idle characters recover stamina slowly.
    if (!activeAction) {
      regenerateStamina(
        character,
        remainingTime,
        'idle',
      );

      character.elapsedWorldTime += remainingTime;

      break;
    }

    const action = ACTIONS[activeAction.id];

    const timeUntilCompletion =
      action.duration - activeAction.elapsed;

    const timeToProcess = Math.min(
      remainingTime,
      timeUntilCompletion,
    );

    // Consume stamina proportionally throughout the cycle.
    const staminaConsumed =
      action.staminaCost * timeToProcess / action.duration;

    character.resources.Stamina = Math.max(
      0,
      character.resources.Stamina - staminaConsumed,
    );

    regenerateStamina(
      character,
      timeToProcess,
      action.exertion,
    );

    activeAction.elapsed += timeToProcess;
    character.elapsedWorldTime += timeToProcess;
    remainingTime -= timeToProcess;

    const statistics = getActionStatistics(
      character,
      activeAction.id,
    );

    statistics.totalWorldSeconds += timeToProcess;

    if (
      activeAction.elapsed + RESOURCE_EPSILON
      < action.duration
    ) {
      continue;
    }

    // Complete the current action cycle.
    const completedActionId = activeAction.id;

    activeAction.completedCycles += 1;
    activeAction.elapsed = 0;

    recordActionCompletion(
      character,
      completedActionId,
    );

    // Evaluate skills associated with the completed activity.
    processSkillDiscovery(
      character,
      completedActionId,
      action.duration,
    );

    // Future hooks:
    // - Material rewards
    // - Skill experience
    // - Natural attribute growth

    if (!canPerformAction(character, action)) {
      stopAction('Insufficient stamina.', character);
    }

    // A System notification interrupts further simulation.
    if (hasPendingDiscovery(character)) {
      break;
    }
  }

  return character.elapsedWorldTime - startingWorldTime;
}
