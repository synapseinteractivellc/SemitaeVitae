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