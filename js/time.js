'use strict';

// World time configuration.
const WORLD_TIME_SCALE = 10;
const WORLD_DAY_SECONDS = 86400;
const WORLD_START_TIME = 8 * 3600;
const TIME_BANK_CAPACITY = 24 * 3600;
const TIME_SPEED_OPTIONS = [0, 1, 2, 5, 10, 100];

let timeSpeed = 1;
let lastUpdateTime = performance.now();
let offlineStartedAt = null;

function initializeTime(character) {
  character.elapsedWorldTime ??= 0;
  character.timeBank ??= 0;
  character.lastSavedAt ??= Date.now();
  character.timeBank = Math.max(0, Math.min(TIME_BANK_CAPACITY, character.timeBank));
  // Manual pause persists across reloads; acceleration does not.
  character.manualPause ??= false;
  timeSpeed = character.manualPause ? 0 : 1;
  offlineStartedAt = null;
  resetSimulationClock();
}

function formatDuration(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const remainingSeconds = totalSeconds % 60;
  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, '0')).join(':');
}

function getWorldClock(elapsedWorldTime) {
  const worldSeconds = WORLD_START_TIME + elapsedWorldTime;
  return {
    day: Math.floor(worldSeconds / WORLD_DAY_SECONDS) + 1,
    time: formatDuration(worldSeconds % WORLD_DAY_SECONDS).slice(0, 5),
  };
}

function formatWorldTime(worldSeconds) {
  const clock = getWorldClock(worldSeconds);
  return `Day ${clock.day} · ${clock.time}`;
}

function accumulateOfflineTime(character, offlineSeconds) {
  const previousBalance = character.timeBank;
  character.timeBank = Math.min(TIME_BANK_CAPACITY, previousBalance + Math.max(0, offlineSeconds));
  return character.timeBank - previousBalance;
}

function setTimeSpeed(character, speed) {
  if ((speed === 100 && !character.devView) || !TIME_SPEED_OPTIONS.includes(speed) || (hasPendingDiscovery(character) || growthBlocked(character))) return false;
  if (speed > 1 && character.timeBank <= 0) return false;
  timeSpeed = speed;
  character.manualPause = speed === 0;
  resetSimulationClock();
  return true;
}

function resetSimulationClock() {
  lastUpdateTime = performance.now();
}

// While paused, duration labels show the normal-speed equivalent.
function getDisplayTimeSpeed() {
  return timeSpeed || 1;
}

// Charge only the accelerated time actually processed before an interruption.
function updateSimulation(character) {
  const currentTime = performance.now();
  const realSeconds = Math.max(0, (currentTime - lastUpdateTime) / 1000);
  lastUpdateTime = currentTime;

  if (!character || document.hidden || timeSpeed === 0 || (hasPendingDiscovery(character) || growthBlocked(character))) return;

  if (activeAction?.id === "sleeping") { advanceSleep(character, realSeconds * WORLD_TIME_SCALE * SLEEP_SPEED); return; }
  const selectedSpeed = timeSpeed;
  const acceleratedRealSeconds = selectedSpeed > 1
    ? Math.min(realSeconds, character.timeBank / (selectedSpeed - 1)) : 0;

  if (acceleratedRealSeconds > 0) {
    const requestedWorldSeconds = acceleratedRealSeconds * selectedSpeed * WORLD_TIME_SCALE;
    const processedWorldSeconds = advanceSimulation(character, requestedWorldSeconds);
    const processedRealSeconds = processedWorldSeconds / WORLD_TIME_SCALE / selectedSpeed;
    const bankCost = processedRealSeconds * (selectedSpeed - 1);
    character.timeBank = Math.max(0, character.timeBank - bankCost);
  }

  if (selectedSpeed > 1 && character.timeBank <= RESOURCE_EPSILON) {
    character.timeBank = 0;
    timeSpeed = 1;
    addSystemLog(character, 'Time Bank depleted. Normal speed restored.');
  }

  if (activeAction?.id === "sleeping" || hasPendingDiscovery(character) || growthBlocked(character)) return;
  const normalRealSeconds = realSeconds - acceleratedRealSeconds;
  if (normalRealSeconds > 0) advanceSimulation(character, normalRealSeconds * WORLD_TIME_SCALE);
}
