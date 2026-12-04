'use strict';

// Number of world seconds passing per real-world second.
const WORLD_TIME_SCALE = 10;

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
let lastUpdateTime = performance.now();

// Determine whether the character can begin an action cycle.
function canPerformAction(character, action) {
  return character.resources.Stamina + RESOURCE_EPSILON
    >= action.staminaCost;
}

// Begin a new activity session.
function startAction(character, actionId) {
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

// Advance the character's simulation by the supplied world time.
function advanceSimulation(character, worldSeconds) {
  if (!character || worldSeconds <= 0) {
    return;
  }

  character.elapsedWorldTime += worldSeconds;

  let remainingTime = worldSeconds;

  while (remainingTime > RESOURCE_EPSILON) {

    // Idle characters recover stamina slowly.
    if (!activeAction) {
      regenerateStamina(character, remainingTime, 'idle');
      break;
    }

    const action = ACTIONS[activeAction.id];

    // Determine how much time remains in the current cycle.
    const timeUntilCompletion =
      action.duration - activeAction.elapsed;

    const timeToProcess = Math.min(
      remainingTime,
      timeUntilCompletion,
    );

    // Apply recovery appropriate to the current activity.
    regenerateStamina(
      character,
      timeToProcess,
      action.exertion,
    );

    activeAction.elapsed += timeToProcess;
    remainingTime -= timeToProcess;

    // Track all time devoted to this activity,
    // including partially completed cycles.
    const statistics = getActionStatistics(
      character,
      activeAction.id,
    );

    statistics.totalWorldSeconds += timeToProcess;

    // The current action cycle has not finished yet.
    if (activeAction.elapsed + RESOURCE_EPSILON < action.duration) {
      continue;
    }

    // Consume stamina when the action cycle completes.
    character.resources.Stamina = Math.max(
      0,
      character.resources.Stamina - action.staminaCost,
    );

    activeAction.completedCycles += 1;
    activeAction.elapsed = 0;
    recordActionCompletion(character, activeAction.id);

    // Future hooks:
    // - Material rewards
    // - Skill discovery
    // - Skill experience
    // - Natural attribute growth

    // Check whether another cycle can begin.
    if (!canPerformAction(character, action)) {
      const completedCycles = activeAction.completedCycles;

      stopAction('Insufficient stamina.', character);
    }
  }
}

// Reset the simulation clock without advancing world time.
function resetSimulationClock() {
  lastUpdateTime = performance.now();
}

// Convert elapsed real time into world time.
function updateSimulation(character) {
  const currentTime = performance.now();

  const realSeconds =
    (currentTime - lastUpdateTime) / 1000;

  lastUpdateTime = currentTime;

  if (!character || document.hidden) {
    return;
  }

  const worldSeconds = realSeconds * WORLD_TIME_SCALE;

  advanceSimulation(character, worldSeconds);
}