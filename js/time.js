'use strict';

// World time configuration.
const WORLD_TIME_SCALE = 10;
const WORLD_DAY_SECONDS = 86400;
const WORLD_START_TIME = 8 * 3600;

// Time Bank configuration.
// All banked time is measured in real-world seconds.
const TIME_BANK_CAPACITY = 24 * 3600;
const TIME_SPEED_OPTIONS = [1, 2, 5, 10];

let timeSpeed = 1;
let lastUpdateTime = performance.now();
let offlineStartedAt = null;

// Initialize time-related fields for new and existing characters.
function initializeTime(character) {
  character.elapsedWorldTime ??= 0;
  character.timeBank ??= 0;
  character.lastSavedAt ??= Date.now();

  character.timeBank = Math.max(
    0,
    Math.min(TIME_BANK_CAPACITY, character.timeBank),
  );

  timeSpeed = 1;
  offlineStartedAt = null;

  resetSimulationClock();
}

// Format a duration as HH:MM:SS.
function formatDuration(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const remainingSeconds = totalSeconds % 60;

  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

// Retrieve the current in-world day and time.
function getWorldClock(elapsedWorldTime) {
  const worldSeconds = WORLD_START_TIME + elapsedWorldTime;

  return {
    day: Math.floor(worldSeconds / WORLD_DAY_SECONDS) + 1,
    time: formatDuration(
      worldSeconds % WORLD_DAY_SECONDS,
    ).slice(0, 5),
  };
}

// Format world time for the System Log and Journal.
function formatWorldTime(worldSeconds) {
  const clock = getWorldClock(worldSeconds);

  return `Day ${clock.day} · ${clock.time}`;
}

// Add offline time to the Time Bank.
function accumulateOfflineTime(character, offlineSeconds) {
  const previousBalance = character.timeBank;

  character.timeBank = Math.min(
    TIME_BANK_CAPACITY,
    previousBalance + Math.max(0, offlineSeconds),
  );

  return character.timeBank - previousBalance;
}

// Change the selected acceleration rate.
function setTimeSpeed(character, speed) {
  if (!TIME_SPEED_OPTIONS.includes(speed)) {
    return false;
  }

  if (speed > 1 && character.timeBank <= 0) {
    return false;
  }

  timeSpeed = speed;

  return true;
}

// Reset the real-time simulation reference.
function resetSimulationClock() {
  lastUpdateTime = performance.now();
}

// Convert real-world time into simulation time,
// consuming only the additional accelerated time.
function calculateWorldSeconds(character, realSeconds) {
  const requestedBonus = realSeconds * (timeSpeed - 1);

  const availableBonus = Math.min(
    character.timeBank,
    requestedBonus,
  );

  character.timeBank = Math.max(
    0,
    character.timeBank - availableBonus,
  );

  if (timeSpeed > 1 && character.timeBank <= 0) {
    timeSpeed = 1;

    addSystemLog(
      character,
      'Time Bank depleted. Normal speed restored.',
    );
  }

  return (realSeconds + availableBonus) * WORLD_TIME_SCALE;
}

// Advance world time and charge only the acceleration actually used.
function updateSimulation(character) {
  const currentTime = performance.now();

  const realSeconds = Math.max(
    0,
    (currentTime - lastUpdateTime) / 1000,
  );

  lastUpdateTime = currentTime;

  if (
    !character
    || document.hidden
    || hasPendingDiscovery(character)
  ) {
    return;
  }

  const selectedSpeed = timeSpeed;

  // Determine how much real time can be accelerated.
  const acceleratedRealSeconds = selectedSpeed > 1
    ? Math.min(
        realSeconds,
        character.timeBank / (selectedSpeed - 1),
      )
    : 0;

  if (acceleratedRealSeconds > 0) {
    const requestedWorldSeconds =
      acceleratedRealSeconds
      * selectedSpeed
      * WORLD_TIME_SCALE;

    const processedWorldSeconds = advanceSimulation(
      character,
      requestedWorldSeconds,
    );

    const processedRealSeconds =
      processedWorldSeconds
      / WORLD_TIME_SCALE
      / selectedSpeed;

    const bankCost =
      processedRealSeconds * (selectedSpeed - 1);

    character.timeBank = Math.max(
      0,
      character.timeBank - bankCost,
    );
  }

  // Restore normal speed when the bank is exhausted.
  if (
    selectedSpeed > 1
    && character.timeBank <= RESOURCE_EPSILON
  ) {
    character.timeBank = 0;
    timeSpeed = 1;

    addSystemLog(
      character,
      'Time Bank depleted. Normal speed restored.',
    );
  }

  // Do not advance any additional time during a notification.
  if (hasPendingDiscovery(character)) {
    return;
  }

  // Process any remaining real time at normal speed.
  const normalRealSeconds =
    realSeconds - acceleratedRealSeconds;

  if (normalRealSeconds > 0) {
    advanceSimulation(
      character,
      normalRealSeconds * WORLD_TIME_SCALE,
    );
  }
}