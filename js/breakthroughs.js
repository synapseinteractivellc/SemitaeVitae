'use strict';
function dedicationTarget(skill) {
  return RARITY_PROFILES.get(SKILLS[skill.id].rarity).dedication?.[skill.level];
}
function breakthroughPaths(skill) {
  const min = dedicationTarget(skill);
  const paths = SKILLS[skill.id].insights[skill.level] ?? [];
  if (min === undefined) return paths;
  return [{
    name: 'Dedication', description: `${min} effective training minutes`,
    rule: { type: 'dedication', min },
  }, ...paths];
}
function skillBlocked(s){return !!s.breakthrough && s.breakthrough.level===s.level;}
function breakthroughReady(c,s){return skillBlocked(s)&&breakthroughPaths(s).some(p=>evaluateRequirement(c,p.rule,s));}
function beginBreakthrough(c,s){s.breakthrough={level:s.level,effort:0,reachedAt:c.elapsedWorldTime,announced:false};s.experience=0;growthEvent(c,`${SKILLS[s.id].name}: Barrier reached`,`Level ${s.level} reached. Further advancement requires a breakthrough.`,true);}
function checkBreakthrough(c,s){if(breakthroughReady(c,s)&&!s.breakthrough.announced){s.breakthrough.announced=true;growthEvent(c,`${SKILLS[s.id].name}: Breakthrough available`,'A path to further advancement has been revealed.',false);}}
function accumulateDedication(c,s,minutes,modifier){s.breakthrough.effort+=Math.max(0,minutes*modifier);checkBreakthrough(c,s);}
// Compatibility with existing simulation callers: barriers never pause the world.
function growthBlocked(){return false;}
