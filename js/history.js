'use strict';

// Maximum number of retained System Log messages.
const SYSTEM_LOG_LIMIT = 50;

// Record an event in the character's recent System Log.
function addSystemLog(character, message, type = 'info') {
  character.systemLog ??= [];

  character.systemLog.push({
    worldTime: character.elapsedWorldTime,
    message,
    type,
  });

  // Retain only the most recent messages.
  if (character.systemLog.length > SYSTEM_LOG_LIMIT) {
    character.systemLog.splice(
      0,
      character.systemLog.length - SYSTEM_LOG_LIMIT,
    );
  }
}

// Format elapsed world time for display in historical records.
function formatWorldTime(worldSeconds) {
  const totalMinutes = Math.floor(worldSeconds / 60);

  const day = Math.floor(totalMinutes / 1440) + 1;
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;

  const time = [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
  ].join(':');

  return `Day ${day} · ${time}`;
}

// Narrative descriptions of significant character milestones.
const JOURNAL_MILESTONES = {
  awakening: {
    title: 'Awakening',
    description:
      'The System recognized your potential. Your journey begins.',
  },

  firstSteps: {
    title: 'First Steps',
    description:
      'You completed your first activity, taking the first step toward defining your own path.',
  },
};