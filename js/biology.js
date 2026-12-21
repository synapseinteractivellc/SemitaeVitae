'use strict';

// Unless otherwise noted, values in this module use world time in seconds.

// Higher biological tiers recover from fatigue more efficiently.
const BIO_TIERS = {
  Red: 1,
  Orange: 0.75,
  Yellow: 0.5,
  Green: 0.25,
  Blue: 0,
  Indigo: 0,
  Violet: 0,
  White: 0,
  Divinity: 0
};

// Minimum world-time spent asleep to receive the "Well Rested" bonus.
const RESTED_HOURS = {
  Red: 12,
  Orange: 12,
  Yellow: 12,
  Green: 12,
  Blue: 24,
  Indigo: 48,
  Violet: 72,
  White: 120,
  Divinity: 168
};

// Fatigue is measured per hour. Negative values remove fatigue.
const FATIGUE_RATES = {
  intense: 3.5,
  strenuous: 2.25,
  moderate: 1.5,
  light: 1,
  sedentary: 0.75,
  idle: 0.5,
  resting: -0.5,
  meditation: -0.15,
  sleeping: -4.5
};

// Sleeping advances world time more quickly than normal simulation.
const SLEEP_SPEED = 96;

let beforeSleep = null;

function initializeBiology(character) {
  character.fatigue ??= 0;
  character.sleepHistory ??= [];
  character.wellRested ??= null;
  character.recoveryActivity ??= 'resting';
  character.recoveryThreshold ??= 100;
  character.autoSleep ??= false;
  character.sleepThreshold ??= 90;
  character.sleepMode ??='full';
  character.devView ??= false;
}

function biologicalFactor(character) {
  const endurance =
    Math.max(
      10,
      character.attributes.Endurance +
        (character.equipmentBonuses?.Endurance || 0)
    );

  const raceTier = BIO_TIERS[character.raceTier] ?? 1;
  return raceTier / (1 + 0.005 * (endurance - 10));
}

// Fatigue reduces action effectiveness in several stages.
function fatigueEffect(character) {
  const fatigue = character.fatigue || 0;

  if (fatigue <= 16) {
    return 1;
  }
  if (fatigue <= 18) {
    return 1 - (fatigue - 16) * 0.05;
  }
  if (fatigue <= 24) {
    return 0.9 - (fatigue - 18) * 0.4 / 6;
  }

  return Math.max(0.1, 0.5 - (fatigue - 24) * 0.4 / 12);
}

function fatigueStatus(character) {
  const fatigue = character.fatigue || 0;

  if (fatigue >= 36) {
    return 'Exhausted';
  }
  if (fatigue >= 24) {
    return 'Fatigued';
  }
  if (fatigue >= 18) {
    return 'Tired';
  }
  if (fatigue > 16) {
    return 'Weary';
  }

  return 'Normal';
}

function fullSleep(character) {
  const raceTier = BIO_TIERS[character.raceTier] ?? 1;
  return 28800 * Math.max(0.25, raceTier);
}

function sleepCap(character) {
  return Math.max(fullSleep(character), 36000 * biologicalFactor(character));
}

// Returns the sleep allowance remaining within the previous world day.
function sleepAllowance(character) {
  const now = character.elapsedWorldTime;
  const cutoff = now - 86400;

  character.sleepHistory =
    character.sleepHistory.filter(sleep => sleep.end > cutoff);

  const sleepWithinPeriod = character.sleepHistory.reduce((total, sleep) => {
    const elapsedSinceCutoff =
      Math.max(0, sleep.end - Math.max(sleep.start, cutoff));

    return total + elapsedSinceCutoff;
  }, 0);

  return Math.max(0, sleepCap(character) - sleepWithinPeriod);
}

function restedBonus(character) {
  const restedState = character.wellRested;

  if (!restedState) {
    return 0;
  }

  const elapsedFraction =
    (character.elapsedWorldTime - restedState.start) /
    restedState.duration;

  const remainingFraction =
    1 - elapsedFraction;

  return (
    restedState.strength *
    Math.max(0, Math.min(1, remainingFraction / 0.75))
  );
}

function updateFatigue(character, activityTag, worldSeconds) {
  const baseRate = FATIGUE_RATES[activityTag] ?? 1;
  const factor = biologicalFactor(character);

  let adjustedRate;
  if (baseRate >= 0) {
    adjustedRate = baseRate * factor;
  } else if (activityTag === 'sleeping') {
    adjustedRate =
      baseRate / Math.max(0.0001, factor || 0.25);
  } else {
    adjustedRate = baseRate;
  }

  const fatigueChange = adjustedRate * worldSeconds / 3600;
  character.fatigue =
    Math.max(0, Math.min(36, character.fatigue + fatigueChange));
}

function sleepReason(character) {
  if (hasPendingDiscovery(character) || growthBlocked(character)) {
    return 'Resolve the System notification first.';
  }
  if (activeAction?.id === 'sleeping') {
    return 'Already sleeping.';
  }
  if (sleepAllowance(character) < 1) {
    return 'No sleep allowance remaining.';
  }

  const raceTier = BIO_TIERS[character.raceTier] ?? 1;
  const isFullyRecovered =
    raceTier > 0 &&
    character.fatigue <= 1e-8 &&
    character.resources.Stamina >=
      MAX_STAMINA - RESOURCE_EPSILON &&
    ['Mana', 'Focus'].every(key =>
      character.resources[key] >= RESOURCE_DEFINITIONS[key].maximum - RESOURCE_EPSILON);

  if (isFullyRecovered) {
    return 'Already fully recovered.';
  }

  return '';
}

function sleepSession(duration, elapsed = 0) {
  return {
    id: 'sleeping', elapsed, completedCycles: 0,
    profile: { name: 'Sleeping', location: 'Recovery', duration, staminaCost: 0, recoveryRate: 4 }
  };
}

function beginSleep(character, requestedSeconds) {
  if (
    sleepReason(character) ||
    !Number.isFinite(requestedSeconds) ||
    requestedSeconds <= 0
  ) {
    return false;
  }

  const duration =
    Math.min(requestedSeconds, sleepAllowance(character));

  // Preserve the previous action so it can resume after waking.
  beforeSleep = {
    active: activeAction,
    suspended: suspendedAction
  };

  activeAction = sleepSession(duration);

  suspendedAction = null;
  actionStatus = 'Sleeping · no Time Bank cost';
  addSystemLog(character, 'Began sleeping.');

  return true;
}

function finishSleep(character) {
  const sleepingAction = activeAction;

  if (sleepingAction?.id !== 'sleeping') {
    return;
  }

  const sleepRatio =
    Math.min(1, sleepingAction.elapsed / fullSleep(character));

  const sleptWhileFatiguedClear =
    character.fatigue <= 1e-8 &&
    sleepRatio >= 0.5;

  if (sleptWhileFatiguedClear) {
    const strength = 0.2 * sleepRatio;
    const duration =
      (RESTED_HOURS[character.raceTier] ?? 12) *
      3600 *
      sleepRatio;

    if (strength >= restedBonus(character)) {
      character.wellRested = {
        start: character.elapsedWorldTime,
        strength,
        duration
      };
      addSystemLog(character, 'Well Rested acquired.');
    }
  }

  activeAction = beforeSleep?.active || null;
  suspendedAction = beforeSleep?.suspended || null;
  beforeSleep = null;
  actionStatus = 'Awake.';
  if (suspendedAction && character.autoRecovery === false) {
    stopAction('Automatic recovery disabled.', character);
    return;
  }

  if (activeAction && activeAction.elapsed === 0) {
    activeAction.profile =
      actionProfile(character, activeAction.id, activeAction.offeringId);
  }
}

function advanceSleep(character, seconds) {
  const sleepingAction = activeAction;

  if (sleepingAction?.id !== 'sleeping') {
    return 0;
  }

  const availableSleep =
    sleepAllowance(character);
  const elapsedWorldSeconds = Math.min(
    seconds,
    sleepingAction.profile.duration - sleepingAction.elapsed,
    availableSleep
  );

  if (elapsedWorldSeconds > 0) {
    const startTime = character.elapsedWorldTime;

    character.elapsedWorldTime += elapsedWorldSeconds;
    sleepingAction.elapsed += elapsedWorldSeconds;
    updateFatigue(character, 'sleeping', elapsedWorldSeconds);
    advanceMentalResources(character, elapsedWorldSeconds, null, true);

    character.resources.Stamina =
      Math.min(
        MAX_STAMINA,
        character.resources.Stamina +
          4 * elapsedWorldSeconds / 60
      );

    // Merge adjacent sleep periods in the 24-hour allowance history.
    const lastSleep = character.sleepHistory.at(-1);
    if (
      lastSleep &&
      Math.abs(lastSleep.end - startTime) < 1e-6
    ) {
      lastSleep.end = character.elapsedWorldTime;
    } else {
      character.sleepHistory.push({
        start: startTime,
        end: character.elapsedWorldTime
      });
    }
  }

  const sleepFinished =
    sleepingAction.elapsed >=
      sleepingAction.profile.duration - 1e-6;
  const noSleepRemaining =
    elapsedWorldSeconds <= 0 ||
    sleepAllowance(character) <= 1e-6;

  if (sleepFinished || noSleepRemaining) {
    finishSleep(character);
  }

  return elapsedWorldSeconds;
}

// Automatic Full sleep waits until enough allowance is available.
// Manual naps are still allowed while that allowance is insufficient.
function autoSleepWaiting(character) {
  return (
    character.autoSleep &&
    character.sleepMode === 'full' &&
    fatigueEffect(character) * 100 <=
      character.sleepThreshold + 1e-8 &&
    sleepAllowance(character) < fullSleep(character)
  );
}

function maybeAutoSleep(character) {
  if (autoSleepWaiting(character)) {
    return false;
  }

  if (
    !character.autoSleep ||
    fatigueEffect(character) * 100 >
      character.sleepThreshold + 1e-8 ||
    sleepReason(character)
  ) {
    return false;
  }

  let duration;
  if (character.sleepMode === 'fatigue') {
    const biologicalMultiplier =
      Math.max(
        0.0001,
        biologicalFactor(character) || 0.25
      );

    duration =
      character.fatigue /
      4.5 *
      biologicalMultiplier *
      3600;
  } else {
    duration = fullSleep(character);
  }

  return beginSleep(character, duration);
}
