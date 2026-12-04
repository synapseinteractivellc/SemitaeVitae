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