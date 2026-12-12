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
// Keep accomplishments independent of the currently equipped skill slots.
function rememberSkill(character, skill) {
  const archive = character.skillHistory ??= {};
  const entry = archive[skill.id] ??= { highestLevel: 0, refinements: [] };
  entry.highestLevel = Math.max(entry.highestLevel, skill.level);
  for (const record of skill.refinements ?? []) {
    if (!entry.refinements.some(old => old.level === record.level &&
        old.choice === record.choice && old.worldTime === record.worldTime)) {
      entry.refinements.push({ ...record });
    }
  }
  if (skill.level !== 100 || entry.mastery) return;

  const definition = SKILLS[skill.id];
  const title = definition.name + ' Mastered';
  const previous = character.history.find(event => event.type === 'growth' &&
    (event.title === definition.name + ' Lv. 100' || event.title === title));
  entry.mastery = {
    skillId: skill.id, rarity: definition.rarity,
    age: previous?.age ?? character.age, worldTime: previous?.worldTime ?? character.elapsedWorldTime,
    refinements: structuredClone(skill.refinements ?? []),
    ancestry: structuredClone(skill.ancestry ?? []),
  };
  const message = `You have mastered ${definition.name} at level 100.`;
  if (previous) {
    // Upgrade the original level milestone without replaying the notification.
    previous.title = title;
    previous.description = message;
  } else {
    growthEvent(character, title, message, true);
  }
}
