'use strict';
// Growth tuning is intentionally separate from character presentation.
const NATURAL_THRESHOLDS=[200,2400,9000];
// Familiarity is measured in world minutes, with activity-specific floors.
function familiarityFloor(id) { return ACTIONS[id]?.familiarityFloor ?? 0; }
function familiarityMultiplier(id,minutes){return Math.max(familiarityFloor(id),1/(1+Math.max(0,minutes)/300));}
function growthEffort(id,name,minutes,modifier){return (ACTIONS[id]?.effort[name]??0)*minutes*modifier;}
function growthSkillXP(id,skillId,minutes,familiarity,modifier,action=ACTIONS[id]){return (action?.experience[skillId]??0)*minutes*familiarityMultiplier(id,familiarity)*modifier;}
const growthToasts=[];
function initializeGrowth(c) {
  c.freePoints ??= 2;
  c.attributeSources ??= Object.fromEntries(Object.keys(c.attributes).map(name =>
    [name, { innate: 10, natural: 0, racial: 0, class: 0, effort: 0 }]));
  c.pendingRefinements ??= [];
  c.skillHistory ??= {};
  c.skillEvents ??= [];
  c.discoveredRefinements ??= {};
  for (const skill of c.skills.filter(Boolean)) {
    skill.familiarity ??= {};
    skill.refinements ??= [];
    skill.experience ??= 0;
    if (skill.level === 100) {
      skill.experience = 0;
      delete skill.breakthrough;
    }
    if ([50, 75].includes(skill.level) && !skill.breakthrough &&
        !skill.refinements.some(record => record.level === skill.level)) {
      skill.breakthrough = { level: skill.level, effort: 0, reachedAt: c.elapsedWorldTime, announced: false };
    }
    rememberSkill(c, skill);
  }
}
function growthEvent(c,title,message,journal=false){addSystemLog(c,message);growthToasts.push({title,message,journal});if(journal)c.history.push({type:'growth',title,description:message,age:c.age,worldTime:c.elapsedWorldTime});}
function allocateGrowthPoint(c,n){if(!c.attributeSources[n]||c.freePoints<1)return false;c.freePoints--;c.attributeSources[n].racial++;c.attributes[n]++;growthEvent(c,`${n} +1`,`${n} increased through racial allocation.`,true);return true;}
function skillXPRequired(level){return Math.ceil(50*Math.pow(level,1.1));}
function skillBudget(skill) {
  const { baseBudget, perLevel } = RARITY_PROFILES.get(SKILLS[skill.id].rarity);
  return baseBudget + skill.level * perLevel;
}
function processGrowth(c, id, seconds, training = 0, action = ACTIONS[id], attributeBonus = 0) {
  if (!c.attributeSources || !c.skillHistory) initializeGrowth(c);
  const minutes = seconds / 60;
  for (const name of Object.keys(action?.effort || {})) {
    const source = c.attributeSources[name];
    if (source.natural >= NATURAL_THRESHOLDS.length) continue;
    source.effort += growthEffort(id, name, minutes, 1 + training + attributeBonus);
    while (source.natural < NATURAL_THRESHOLDS.length && source.effort >= NATURAL_THRESHOLDS[source.natural]) {
      source.effort -= NATURAL_THRESHOLDS[source.natural];
      source.natural++;
      c.attributes[name]++;
      const capped = source.natural === NATURAL_THRESHOLDS.length;
      if (capped) source.maxedAt = c.elapsedWorldTime;
      const limit = capped ? ' You feel as though you have reached the limits of what you can naturally achieve in your current form.' : '';
      growthEvent(c, `${name} +1`, `Your efforts during ${ACTIONS[id].name} increased your ${name} by 1.${limit}`, true);
    }
  }

  for (const skill of c.skills) {
    if (!skill || skill.level >= 100 || !action?.experience[skill.id] || !canLearn(c, action, skill.id)) continue;
    const previous = skill.familiarity[id] || 0;
    skill.familiarity[id] = previous + minutes;
    if (skillBlocked(skill)) {
      accumulateDedication(c, skill, minutes, 1 + training);
      continue;
    }
    skill.experience += growthSkillXP(id, skill.id, minutes, previous, 1 + training, action);
    while (skill.level < 100 && skill.experience >= skillXPRequired(skill.level)) {
      skill.experience -= skillXPRequired(skill.level);
      skill.level++;
      rememberSkill(c, skill);
      if (skill.level === 100) {
        skill.experience = 0;
        break;
      }
      if (skill.level === 50 || skill.level === 75) {
        beginBreakthrough(c, skill);
        checkBreakthrough(c, skill);
        break;
      }
      const name = SKILLS[skill.id].name;
      growthEvent(c, `${name} Lv. ${skill.level}`, `${name} reached level ${skill.level}.`);
    }
  }
}
