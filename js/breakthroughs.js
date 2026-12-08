'use strict';
// Higher rarities intentionally have no default until their tuning is approved.
const DEDICATION_REQUIREMENTS={Common:{50:600,75:1800}};
const BREAKTHROUGH_INSIGHTS={basicSwordsmanship:{
  50:[{name:'Physical Insight',description:'Strength and Reaction: natural +2 or permanent 20 each.',rule:allRequirements(attributeInsight('Strength',2,20),attributeInsight('Reaction',2,20))},{name:'Complementary Insight',description:'Footwork level 25.',rule:{type:'skillLevel',skillId:'footwork',min:25}}],
  75:[{name:'Physical Insight',description:'Strength and Reaction: natural +3 or permanent 30 each.',rule:allRequirements(attributeInsight('Strength',3,30),attributeInsight('Reaction',3,30))},{name:'Complementary Insight',description:'Footwork level 50.',rule:{type:'skillLevel',skillId:'footwork',min:50}}]
}};
function breakthroughPaths(s) {
  const min=DEDICATION_REQUIREMENTS[SKILLS[s.id].rarity]?.[s.level];
  return [...(min===undefined?[]:[{name:'Dedication',description:`${min} effective training minutes`,rule:{type:'dedication',min}}]),...(BREAKTHROUGH_INSIGHTS[s.id]?.[s.level]||[])];
}
function skillBlocked(s){return !!s.breakthrough && s.breakthrough.level===s.level;}
function breakthroughReady(c,s){return skillBlocked(s)&&breakthroughPaths(s).some(p=>evaluateRequirement(c,p.rule,s));}
function beginBreakthrough(c,s){s.breakthrough={level:s.level,effort:0,reachedAt:c.elapsedWorldTime,announced:false};s.experience=0;growthEvent(c,`${SKILLS[s.id].name}: Barrier reached`,`Level ${s.level} reached. Further advancement requires a breakthrough.`,true);}
function checkBreakthrough(c,s){if(breakthroughReady(c,s)&&!s.breakthrough.announced){s.breakthrough.announced=true;growthEvent(c,`${SKILLS[s.id].name}: Breakthrough available`,'A path to further advancement has been revealed.',false);}}
function accumulateDedication(c,s,minutes,modifier){s.breakthrough.effort+=Math.max(0,minutes*modifier);checkBreakthrough(c,s);}
// Compatibility with existing simulation callers: barriers never pause the world.
function growthBlocked(){return false;}
