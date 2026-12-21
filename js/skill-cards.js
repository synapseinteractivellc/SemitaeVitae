'use strict';

const BENEFIT_LABELS = {
  focusEfficiency: 'Focus efficiency', manaEfficiency: 'Mana efficiency',
  capability: 'identification capability', depth: 'information depth',
  attributeTraining: 'attribute training effectiveness', efficiency: 'stamina efficiency', training: 'training effectiveness',
  success: 'gathering success', speed: 'action speed', recovery: 'stamina recovery',
};
function benefitText(effects, section) {
  return effects.benefits.filter(effect => effect.section === section).map(effect => {
    const activities = effect.actions.map(id => escapeContent(ACTIONS[id].name)).join(', ');
    const amount = Number(effect.percent.toFixed(4));
    if (effect.stat === 'capability' || effect.stat === 'depth') {
      return '+' + Number((effect.percent / 100).toFixed(6)) + ' ' + BENEFIT_LABELS[effect.stat] + ' per examination';
    }
    return `+${amount}${effect.stat === 'success' ? ' percentage points of' : '%'} ${BENEFIT_LABELS[effect.stat]} · ${activities}`;
  }).join('<br>');
}

function reservedFocus(skill, effects) {
  const profile = SKILL_EFFECTS[skill.id];
  const inactive = Object.entries(effects.specialization).filter(([key, value]) =>
    !profile.bindings[key] && value > 0);
  if (!inactive.length) return '';
  const favored = [], reduced = [], unchanged = [];
  for (const [key, points] of inactive) {
    const difference = points - effects.refinableBudget * (profile.original[key] ?? 0);
    const names = Math.abs(difference) < 1e-9 ? unchanged : difference > 0 ? favored : reduced;
    names.push(key.replace(/[A-Z]/g, letter => ' ' + letter.toLowerCase()));
  }
  const focus = [
    favored.length && 'More emphasis on ' + favored.join(', '),
    reduced.length && 'Less emphasis on ' + reduced.join(', '),
    unchanged.length && 'Standard emphasis on ' + unchanged.join(', '),
  ].filter(Boolean);
  return 'Future effects (inactive) · ' + focus.join(' · ');
}

function specializationText(skill, effects) {
  return [benefitText(effects, 'specialization'), reservedFocus(skill, effects)].filter(Boolean).join('<br>');
}

function skillStatus(skill) {
  if (skill.level === 100) return 'Mastered';
  if (!skillBlocked(skill)) return '';
  return breakthroughReady(character, skill) ? 'Breakthrough available' : 'Breakthrough required';
}

function developmentPath(skill) {
  return [50, 75, 100].map((level, index) => {
    const choice = skill.refinements.find(record => record.level === level)?.choice;
    const complete = choice || (level === 100 && skill.level === 100);
    const current = skill.level === level && skillBlocked(skill);
    const state = complete ? 'Completed' : current ? skillStatus(skill) : 'Locked';
    const label = choice || ['First breakthrough', 'Second breakthrough', 'Mastery'][index];
    const style = complete ? 'complete' : current ? 'current' : 'muted';
    return `<li class="${style}">Lv. ${level} · ${escapeContent(label)} <small>${state}</small></li>`;
  }).join('');
}

function choiceButtons(skill, choices) {
  if (!choices.length) return '';
  return '<p>Choose a permanent refinement. Each option shows the resulting specialization.</p>' +
    choices.map(choice => {
      const preview = calculateSkillEffects({ ...skill, refinements: [...skill.refinements, { level: skill.level, choice }] });
      return `<button type="button" data-refine="${skill.id}" data-choice="${escapeContent(choice)}">
        <strong>${escapeContent(choice)}</strong><br>${specializationText(skill, preview)}</button>`;
    }).join('');
}

function dedicationText(skill) {
  const target = dedicationTarget(skill);
  if (!target) return '';
  const display = Math.min(target, Math.floor(skill.breakthrough.effort));
  return `Dedication · ${display} / ${target} effective minutes`;
}

function breakthroughHints(skill, choices) {
  const paths = breakthroughPaths(skill).filter(path => path.hint &&
    (!path.hintRule || evaluateRequirement(character, path.hintRule, skill)));
  const options = REFINEMENTS[skill.id].filter(option => option.hint &&
    refinementDiscovered(character, skill, option) && !choices.includes(option.name));
  return [...paths, ...options].map(item => `<p class="muted">${escapeContent(item.hint)}</p>`).join('');
}

function breakthroughPanel(skill) {
  if (!skillBlocked(skill)) return '';
  const choices = refinementOptions(character, skill);
  return `<section class="skill-breakthrough"><h4>Breakthrough</h4>
    <p data-effort>${dedicationText(skill)}</p>
    <div data-hints>${breakthroughHints(skill, choices)}</div>
    <div data-options="${escapeContent(JSON.stringify(choices))}">${choiceButtons(skill, choices)}</div></section>`;
}

function xpText(skill) {
  if (skill.level === 100) return 'XP complete';
  return `XP · ${Math.floor(skill.experience)} / ${skillXPRequired(skill.level)}`;
}

function renderSkillCard(skill, slotNumber) {
  const definition = SKILLS[skill.id];
  const effects = skillEffects(skill);
  const open = document.querySelector(`details[data-skill="${skill.id}"]`)?.open;
  const max = skillXPRequired(skill.level);
  return `<details class="tile skill-acquired" data-skill="${skill.id}" ${open ? 'open' : ''}>
    <summary>
      <span class="skill-heading"><strong>${escapeContent(definition.name)}</strong>
        <span class="skill-rarity">Slot ${slotNumber} · ${escapeContent(definition.rarity)} · Level ${skill.level}</span></span>
      <span class="skill-description">${escapeContent(definition.description)}</span>
      <span class="skill-heading"><span data-xp>${xpText(skill)}</span><strong class="current" data-status>${skillStatus(skill)}</strong></span>
      <progress aria-label="${escapeContent(definition.name)} experience" max="${max}" value="${skill.level === 100 ? max : skill.experience}"></progress>
    </summary>
    <h4>Inherent Benefits</h4><p>${benefitText(effects, 'inherent') || 'No active benefits yet.'}</p>
    <h4>Specialization</h4><p>${specializationText(skill, effects)}</p>
    <h4>Path of Development</h4><ul>${developmentPath(skill)}</ul>
    ${breakthroughPanel(skill)}
  </details>`;
}

function updateSkillCard(skill) {
  const card = document.querySelector(`details[data-skill="${skill.id}"]`);
  if (!card) return;
  const xp = card.querySelector('[data-xp]');
  if (xp.textContent !== xpText(skill)) xp.textContent = xpText(skill);
  const bar = card.querySelector('progress');
  if (skill.level < 100 && bar.value !== skill.experience) bar.value = skill.experience;
  if (!skillBlocked(skill)) return;
  const effort = card.querySelector('[data-effort]');
  if (effort.textContent !== dedicationText(skill)) effort.textContent = dedicationText(skill);
  const options = card.querySelector('[data-options]');
  const choices = refinementOptions(character, skill);
  const hints = card.querySelector('[data-hints]');
  const html = breakthroughHints(skill, choices);
  if (hints.innerHTML !== html) hints.innerHTML = html;
  if (options.dataset.options !== JSON.stringify(choices)) {
    options.dataset.options = JSON.stringify(choices);
    options.innerHTML = choiceButtons(skill, choices);
    card.querySelector('[data-status]').textContent = skillStatus(skill);
    card.querySelector('ul').innerHTML = developmentPath(skill);
  }
}
